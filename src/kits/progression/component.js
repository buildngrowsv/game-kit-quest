// Genflick progression 1.0 • Portable, deterministic rules. No DOM or persistence side effects.
(function () {
  "use strict";

  const MAX = 999999;
  const SAVE_BYTES = 32768;
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const validKey = key => typeof key === "string" && /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(key)
    && !own(Object.prototype, key) && key !== "prototype";
  const count = (n, min = 0, max = MAX) => Number.isSafeInteger(n) && n >= min && n <= max;
  const record = v => v !== null && typeof v === "object" && !Array.isArray(v)
    && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
  const table = (v, check, max = 256) => record(v) && Object.keys(v).length <= max
    && Object.entries(v).every(([key, value]) => validKey(key) && check(value, key));
  const entries = v => Object.entries(v);
  const unique = a => new Set(a).size === a.length;
  const clone = v => JSON.parse(JSON.stringify(v));
  const freeze = v => {
    if (v && typeof v === "object" && !Object.isFrozen(v)) {
      for (const child of Object.values(v)) freeze(child);
      Object.freeze(v);
    }
    return v;
  };

  // A single bounded JSON boundary for creator rules, transfer files and host reads.
  function safeJson(value, limit = SAVE_BYTES) {
    let nodes = 0, remaining = limit;
    const textFits = text => (remaining -= text.length) >= 0 && !/[\0\uD800-\uDFFF]/u.test(text);
    function scan(v, depth) {
      if (++nodes > 16000 || --remaining < 0 || depth > 24) return false;
      if (v === null || typeof v === "boolean") return true;
      if (typeof v === "number") return Number.isFinite(v);
      if (typeof v === "string") return textFits(v);
      const list = Array.isArray(v);
      if (list ? v.length > 8192 : !record(v)) return false;
      const serializer = Object.getOwnPropertyDescriptor(v, "toJSON");
      if (serializer && (!own(serializer, "value") || typeof serializer.value === "function")) return false;
      let index = 0;
      for (const k in v) {
        if (!own(v, k)) continue;
        if (list ? k !== String(index++) : k.length > 256 || !textFits(k)
          || ["__proto__", "constructor", "prototype"].includes(k)) return false;
        const field = Object.getOwnPropertyDescriptor(v, k);
        if (!field || !own(field, "value") || !scan(field.value, depth + 1)) return false;
      }
      return !list || index === v.length;
    }
    try {
      return scan(value, 0) && new TextEncoder().encode(JSON.stringify(value)).length <= limit;
    } catch {
      return false;
    }
  }

  // Key order can change when JSON crosses a storage boundary. FNV-1a detects
  // accidental damage only. It is never proof of an earned item or ranked score.
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function canonical(v) {
    if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
    if (record(v)) return "{" + Object.keys(v).sort().map(k =>
      JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
    return JSON.stringify(v);
  }
  const checksum = data => hash(canonical(data)).toString(16).padStart(8, "0");

  // Mulberry32. Zero is a valid seed. Room generation and encounters each get
  // an independent stream so rendering a preview can never reroll a drop.
  const advance = n => (n + 0x6d2b79f5) >>> 0;
  function sample(n) {
    let t = Math.imul(n ^ n >>> 15, n | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  function stream(seed, id, purpose) {
    let n = hash(seed + "/" + id + "/" + purpose);
    return () => sample(n = advance(n));
  }
  function shuffled(a, random) {
    const out = a.slice();
    for (let i = out.length - 1; i > 0; --i) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function terrain(room, seed) {
    const { id, width, height } = room;
    const random = stream(seed, id, "map");
    const rows = Array.from({ length: height }, () => Array(width).fill("#"));
    const spawn = { x: 1, y: 1 + Math.floor(random() * (height - 2)) };
    const exit = { x: width - 2, y: 1 + Math.floor(random() * (height - 2)) };
    const points = [];
    function carve(x, y) {
      if (x <= 0 || y <= 0 || x >= width - 1 || y >= height - 1 || rows[y][x] === ".") return;
      rows[y][x] = ".";
      if ((x !== spawn.x || y !== spawn.y) && (x !== exit.x || y !== exit.y)) points.push({ x, y });
    }
    // A winding spine crosses the room first. Grow chambers from it. No
    // rejection sampling, isolated walkable islands or disconnected exits.
    let y = spawn.y;
    for (let x = 1; x <= exit.x; x++) {
      carve(x, y);
      const target = x === exit.x ? exit.y : 1 + Math.floor(random() * (height - 2));
      while (y !== target) {
        y += Math.sign(target - y);
        carve(x, y);
      }
    }
    for (const point of shuffled(points, random)) {
      const radius = random() < 0.22 ? 2 : 1;
      if (random() < 0.48) continue;
      for (let dx = -radius; dx <= radius; ++dx) {
        for (let dy = -radius; dy <= radius; ++dy) {
          if (Math.abs(dx) + Math.abs(dy) <= radius) carve(point.x + dx, point.y + dy);
        }
      }
    }
    return freeze({ id, width, height, tiles: rows.map(row => row.join("")), spawn, exit, points: shuffled(points, random) });
  }
  function path(world, from, to) {
    const isFloor = p => p && Number.isInteger(p.x) && Number.isInteger(p.y) && world.tiles[p.y]?.[p.x] === ".";
    if (!world || !isFloor(from) || !isFloor(to)) return [];
    const key = p => p.y * world.width + p.x;
    const queue = [{ x: from.x, y: from.y }];
    const parent = new Map([[key(from), null]]);
    for (let i = 0; i < queue.length; ++i) {
      const current = queue[i];
      if (key(current) === key(to)) {
        const route = [];
        for (let p = current; p; p = parent.get(key(p))) route.push(p);
        return route.reverse();
      }
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const next = { x: current.x + dx, y: current.y + dy };
        if (isFloor(next) && !parent.has(key(next))) {
          parent.set(key(next), current);
          queue.push(next);
        }
      }
    }
    return [];
  }

  const fields = ["coins", "points", "score"];
  const statsTable = v => table(v, n => Number.isFinite(n) && Math.abs(n) <= MAX);
  function validBag(bag, items) {
    return table(bag, (n, id) => own(items, id) && count(n));
  }
  function validBundle(bundle, items) {
    return record(bundle) && Object.keys(bundle).every(key => key === "items"
      ? validBag(bundle.items, items) : fields.includes(key) && count(bundle[key]));
  }
  function rules(raw) {
    if (!safeJson(raw, 262144) || !record(raw)) return { error: "config" };
    const data = {
      id: "journey", mode: "expedition", seed: 1, rooms: [{ id: "home", next: [] }],
      coins: 0, points: 0, inventory: {}, items: {}, skills: {}, shops: {}, quests: {}, loot: {}, bosses: {},
      ...clone(raw)
    };
    const { id, mode, seed, rooms, items, skills, loot, inventory, shops, bosses, quests } = data;
    if (!validKey(id) || !["expedition", "survival", "quest"].includes(mode) || !count(seed, 0, 0xffffffff)) return { error: "identity" };
    if (!Array.isArray(rooms) || !rooms.length || rooms.length > 256 || !rooms.every(r => record(r) && validKey(r.id))
      || !unique(rooms.map(r => r.id))) return { error: "rooms" };
    const byId = Object.fromEntries(rooms.map(r => [r.id, r]));
    data.start ??= rooms[0].id;
    const known = k => validKey(k) && own(byId, k);
    if (!known(data.start)) return { error: "start" };
    for (const r of rooms) {
      r.next ??= [];
      r.width ??= 13;
      r.height ??= 9;
      if (!Array.isArray(r.next) || !unique(r.next) || !r.next.every(known)
        || !count(r.width, 7, 41) || !count(r.height, 7, 41) || !count(r.budget ?? 5)) return { error: "room/" + r.id };
    }
    const reachable = new Set([data.start]);
    for (const key of reachable) for (const next of byId[key].next) reachable.add(next);
    const missing = rooms.find(r => !reachable.has(r.id));
    if (missing) return { error: "unreachable/" + missing.id };
    if (!table(items, v => record(v) && (!own(v, "slot") || validKey(v.slot)) && statsTable(v.stats ?? {}))) return { error: "items" };
    if (!validBag(inventory, items) || !count(data.coins) || !count(data.points)) return { error: "initial" };
    if (!table(skills, v => record(v) && count(v.cost ?? 1) && count(v.max ?? 1, 1) && statsTable(v.stats ?? {}))) return { error: "skills" };
    if (!table(loot, rows => Array.isArray(rows) && rows.length && rows.length <= 256 && rows.every(v => record(v)
      && count(v.weight ?? 1, 1) && (own(v, "item") ? validKey(v.item) && own(items, v.item) && !own(v, "coins")
        && count(v.min ?? 1, 1) && count(v.max ?? v.min ?? 1, v.min ?? 1) : count(v.coins, 1))))) return { error: "loot" };
    if (!table(quests, q => record(q) && validBag(q.requires ?? {}, items) && validBundle(q.reward ?? {}, items))) return { error: "quests" };
    if (!table(shops, shop => table(shop, (v, k) => own(items, k) && record(v)
      && count(v.price) && count(v.stock ?? MAX)))) return { error: "shops" };
    if (!table(bosses, a => Array.isArray(a) && a.length <= 32 && a.every((v, i) =>
      Number.isFinite(v) && v > 0 && v < (i ? a[i - 1] : 1)))) return { error: "bosses" };
    return { data: freeze(data), byId };
  }

  function create(raw = {}) {
    const { data, byId } = rules(raw);
    if (!data) return null;
    const { id, mode, start, items, skills, loot, quests, shops, bosses } = data;
    const worlds = new Map();
    const known = (source, key) => validKey(key) && own(source, key);
    function fresh(seed, old) {
      const s = {
        seed, rng: seed, mode, room: start, visited: [start], cleared: [], inventory: { ...data.inventory },
        equipment: {}, skills: {}, coins: data.coins, points: data.points, quests: {}, npcs: {}, purchased: {},
        steps: 0, score: 0, status: "playing", best: old?.best ?? 0, wins: old?.wins ?? 0,
        attempts: (old?.attempts ?? 0) + 1
      };
      if (old && mode !== "expedition") s.skills = old.skills;
      if (old && mode === "quest") {
        for (const k of ["visited", "cleared", "inventory", "equipment", "coins", "points", "quests", "npcs", "purchased"]) s[k] = old[k];
      }
      return freeze(s);
    }
    let state = fresh(data.seed);
    const stateKeys = Object.keys(state);
    const active = () => state.status === "playing";
    const update = patch => {
      if (!active()) return false;
      state = freeze({ ...state, ...patch });
      return true;
    };
    function currentWorld(key = state.room) {
      if (!known(byId, key)) return null;
      if (!worlds.has(key)) {
        if (worlds.size >= 8) worlds.delete(worlds.keys().next().value);
        worlds.set(key, terrain(byId[key], state.seed));
      }
      return worlds.get(key);
    }
    function encounters(pool, key = state.room) {
      const world = currentWorld(key);
      if (!world || !Array.isArray(pool) || pool.length > 256
        || !pool.every(v => record(v) && validKey(v.id) && count(v.cost, 1))) return [];
      let budget = byId[key].budget ?? 5;
      const random = stream(state.seed, key, "encounters");
      const group = [];
      for (const point of world.points) {
        const choices = pool.filter(v => v.cost <= budget);
        if (!choices.length || group.length >= 256) break;
        const foe = choices[Math.floor(random() * choices.length)];
        group.push({ id: foe.id, cost: foe.cost, ...point });
        budget -= foe.cost;
      }
      return group;
    }

    function random() {
      const rng = advance(state.rng);
      update({ rng });
      return sample(rng);
    }
    function stats() {
      const result = {};
      function apply(values, rank) {
        for (const [k, v] of entries(values ?? {})) result[k] = (result[k] || 0) + v * rank;
      }
      for (const item of Object.values(state.equipment)) apply(items[item].stats, 1);
      for (const [key, rank] of entries(state.skills)) apply(skills[key].stats, rank);
      return result;
    }
    // Pay first, then award. Validate both halves before committing anything.
    // Spending the last copy automatically releases its slot.
    function exchange(cost, grant, patch = {}) {
      if (!active() || !validBundle(cost, items) || !validBundle(grant, items)) return false;
      const inventory = { ...state.inventory }, equipment = { ...state.equipment };
      for (const key of fields) {
        const left = state[key] - (cost[key] ?? 0);
        if (left < 0 || !count(left + (grant[key] ?? 0))) return false;
        patch[key] = left + (grant[key] ?? 0);
      }
      for (const [bag, sign] of [[cost.items ?? {}, -1], [grant.items ?? {}, 1]]) {
        for (const [key, n] of entries(bag)) {
          const total = (inventory[key] || 0) + n * sign;
          if (!count(total)) return false;
          if (total) inventory[key] = total;
          else delete inventory[key];
        }
      }
      for (const [slot, item] of entries(equipment)) if (!inventory[item]) delete equipment[slot];
      return update({ ...patch, inventory, equipment });
    }
    function roll(key) {
      if (!active() || !known(loot, key)) return null;
      const rows = loot[key];
      let rng = advance(state.rng);
      let draw = sample(rng) * rows.reduce((sum, row) => sum + (row.weight ?? 1), 0);
      const row = rows.find(r => (draw -= r.weight ?? 1) < 0);
      let reward;
      if (row.item) {
        const min = row.min ?? 1;
        const n = min + Math.floor(sample(rng = advance(rng)) * ((row.max ?? min) - min + 1));
        reward = { items: { [row.item]: n } };
      } else reward = { coins: row.coins };
      return exchange({}, reward, { rng }) ? reward : null;
    }
    function stock(shop, item) {
      return known(shops, shop) && known(shops[shop], item)
        ? (shops[shop][item].stock ?? MAX) - (state.purchased[shop]?.[item] ?? 0) : 0;
    }

    function validState(s) {
      const rooms = a => Array.isArray(a) && a.length <= data.rooms.length && unique(a) && a.every(k => known(byId, k));
      if (!record(s) || Object.keys(s).length !== stateKeys.length || !stateKeys.every(k => own(s, k))
        || s.mode !== mode || !count(s.seed, 0, 0xffffffff) || !count(s.rng, 0, 0xffffffff)
        || ![...fields, "best", "steps"].every(k => count(s[k]))
        || !count(s.attempts, 1, Number.MAX_SAFE_INTEGER) || !count(s.wins, 0, s.attempts)
        || !["playing", "win", "loss"].includes(s.status)
        || (s.status === "win" ? !s.wins : s.wins >= s.attempts)
        || (s.status !== "playing" && s.best < s.score)
        || !rooms(s.visited) || !rooms(s.cleared) || s.visited[0] !== start || !s.visited.includes(s.room)
        || !s.cleared.every(k => s.visited.includes(k))
        || (mode !== "quest" && s.visited.length > s.steps + 1)
        || !s.visited.every((k, i) => !i || s.visited.slice(0, i).some(r => byId[r].next.includes(k)))) return false;
      return validBag(s.inventory, items)
        && table(s.equipment, (item, slot) => known(items, item) && items[item].slot === slot && s.inventory[item] > 0)
        && table(s.skills, (rank, skill) => known(skills, skill) && count(rank, 1, skills[skill].max ?? 1))
        && table(s.quests, (v, key) => known(quests, key) && ["active", "done"].includes(v))
        && table(s.npcs, validKey)
        && table(s.purchased, (v, shop) => known(shops, shop) && table(v, (n, item) =>
          known(shops[shop], item) && count(n, 1, shops[shop][item].stock ?? MAX)));
    }

    // v1 used a list of inventory pairs. v2 indexes stacks by ID. Keep the
    // writer for portable v1 exports so upgrades can be exercised both ways.
    function pack(extra = {}, version = 2) {
      if (![1, 2].includes(version) || !safeJson(extra, SAVE_BYTES / 2)) return null;
      const body = { version, id, state: clone(state), extra: clone(extra) };
      if (version === 1) body.state.inventory = entries(body.state.inventory);
      if (!safeJson(body)) return null;
      const packet = { ...body, checksum: checksum(body) };
      return safeJson(packet) ? packet : null;
    }
    function restore(input, validateExtra) {
      const fail = reason => ({ ok: false, reason });
      try {
        if (typeof input === "string" && input.length > SAVE_BYTES) return fail("size");
        const value = typeof input === "string" ? JSON.parse(input) : input;
        if (!record(value) || !safeJson(value) || !record(value.state) || !own(value, "extra")
          || !safeJson(value.extra, SAVE_BYTES / 2) || Object.keys(value).length !== 5) return fail("format");
        if (value.id !== id) return fail("game");
        if (value.version !== 1 && value.version !== 2) return fail("version");
        const { checksum: expected, ...body } = clone(value);
        if (checksum(body) !== expected) return fail("checksum");
        const candidate = body.state;
        if (body.version === 1) {
          const pairs = candidate.inventory;
          if (!Array.isArray(pairs) || pairs.length > 256
            || !pairs.every(pair => Array.isArray(pair) && pair.length === 2 && validKey(pair[0]))
            || !unique(pairs.map(pair => pair[0]))) return fail("inventory");
          candidate.inventory = Object.fromEntries(pairs);
        }
        if (!validState(candidate)) return fail("state");
        if (validateExtra !== undefined && validateExtra(freeze(body.extra), freeze(candidate)) !== true) return fail("extra");
        worlds.clear();
        state = freeze(candidate);
        return { ok: true, extra: clone(body.extra) };
      } catch {
        return fail("format");
      }
    }

    return Object.freeze({
      get state() { return state; },
      random,
      pick(a) { return Array.isArray(a) && a.length ? a[Math.floor(random() * a.length)] : undefined; },
      shuffle(a) { return Array.isArray(a) ? shuffled(a, random) : []; },
      next: () => byId[state.room].next.slice(),
      move(key) {
        if (!byId[state.room].next.includes(key) || state.steps >= MAX) return false;
        const visited = state.visited.includes(key) ? state.visited : [...state.visited, key];
        return update({ room: key, steps: state.steps + 1, visited });
      },
      clear(key = state.room) {
        return state.visited.includes(key) && !state.cleared.includes(key) && update({ cleared: [...state.cleared, key] });
      },
      world: currentWorld,
      walkable: (x, y, key) => Number.isInteger(x) && Number.isInteger(y) && currentWorld(key)?.tiles[y]?.[x] === ".",
      path(from, to, key) { return path(currentWorld(key), from, to); },
      encounters,
      count: item => known(items, item) ? state.inventory[item] ?? 0 : 0,
      add: (item, n = 1) => known(items, item) && count(n, 1) && exchange({}, { items: { [item]: n } }),
      use: (item, n = 1) => known(items, item) && count(n, 1) && exchange({ items: { [item]: n } }, {}),
      grant: reward => exchange({}, reward),
      spend: cost => exchange(cost, {}),
      equip(item) {
        if (!known(items, item) || !items[item].slot || !state.inventory[item]) return false;
        return update({ equipment: { ...state.equipment, [items[item].slot]: item } });
      },
      unequip(slot) {
        if (!known(state.equipment, slot)) return false;
        const equipment = { ...state.equipment };
        delete equipment[slot];
        return update({ equipment });
      },
      learn(key) {
        if (!known(skills, key)) return false;
        const rank = (state.skills[key] ?? 0) + 1;
        if (rank > (skills[key].max ?? 1)) return false;
        return exchange({ points: skills[key].cost ?? 1 }, {}, { skills: { ...state.skills, [key]: rank } });
      },
      stats, roll, stock,
      buy(shop, item) {
        if (stock(shop, item) <= 0) return false;
        const purchases = state.purchased[shop] ?? {};
        const purchased = { ...state.purchased, [shop]: { ...purchases, [item]: (purchases[item] ?? 0) + 1 } };
        return exchange({ coins: shops[shop][item].price }, { items: { [item]: 1 } }, { purchased });
      },
      accept(key) {
        return known(quests, key) && !state.quests[key] && update({ quests: { ...state.quests, [key]: "active" } });
      },
      complete(key) {
        if (!known(quests, key) || state.quests[key] !== "active") return false;
        const q = quests[key];
        return exchange({ items: q.requires ?? {} }, q.reward ?? {}, { quests: { ...state.quests, [key]: "done" } });
      },
      talk(key, value) {
        if (!validKey(key) || !validKey(value) || (!own(state.npcs, key) && Object.keys(state.npcs).length >= 256)) return false;
        return update({ npcs: { ...state.npcs, [key]: value } });
      },
      phase(key, hp, total) {
        if (!known(bosses, key) || !Number.isFinite(hp) || !Number.isFinite(total) || total <= 0) return 0;
        return 1 + bosses[key].filter(threshold => hp / total <= threshold).length;
      },
      finish(status) {
        if (status !== "win" && status !== "loss") return false;
        return update({ status, best: Math.max(state.best, state.score), wins: state.wins + (status === "win" ? 1 : 0) });
      },
      summary() {
        const { status, score, best, wins, attempts, steps, cleared, seed } = state;
        return { status, score, best, wins, attempts, steps, cleared: cleared.length, seed };
      },
      reset(seed = state.seed) {
        if (!count(seed, 0, 0xffffffff) || state.attempts === Number.MAX_SAFE_INTEGER) return state;
        worlds.clear();
        state = fresh(seed, state);
        return state;
      },
      pack, restore
    });
  }
  globalThis.GenflickKit.components.progression = Object.freeze({
    version: "1.0.0", create,
    validate: config => rules(config).error ?? null
  });
})();
