// Genflick combat 1.0.0 • a deterministic 60 Hz world. No DOM, clocks, assets or match rules.
// Coordinates are meters on XZ. Y is altitude, yaw is radians, sectors use full degrees.
// See authoring.html for inputs, event semantics, animation and snapshot contracts.
(function () {
  'use strict';
  const HZ = 60, PI = Math.PI, maxBodies = 64, maxMoves = 96;
  const { abs, atan2, cos, sin, hypot, max, min, round } = Math;
  const clamp = (n, a, b) => max(a, min(n, b));
  const finite = (n, fallback) => Number.isFinite(n) ? n : fallback;
  const num = (n, fallback, low = 0, high = 1e6) => clamp(finite(n, fallback), low, high);
  const ticks = (n, fallback, low = 0) => round(num(n, fallback, low, 3600));
  const validKey = s => typeof s === 'string' && s.length > 0 && s.length <= 96;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const copy = o => JSON.parse(JSON.stringify(o));
  const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
  const heading = (a, b) => atan2(b.z - a.z, b.x - a.x);
  const wrap = a => atan2(sin(a), cos(a));
  const ease = a => a * a * (3 - 2 * a);
  const total = m => m.startup + m.active + m.recovery;
  const types = ['pressure', 'duelist', 'counter', 'brute', 'skirmisher', 'dummy'];

  function defaults() {
    const light = {
      startup: 8, active: 4, recovery: 13, damage: 9, cost: 10, guardCost: 18, chip: 0,
      stun: 13, blockStun: 5, hitStop: 3, push: 1.45, reach: 1.12, arc: 20,
      radius: .13, height: 1.35, lunge: .15, chain: 9, unblockable: false,
      parryable: true, interrupt: true, targets: 1
    };
    return {
      light,
      heavy: { ...light, startup: 19, active: 6, recovery: 21, damage: 21, cost: 24,
        guardCost: 41, chip: 2, stun: 19, blockStun: 8, hitStop: 5, push: 4,
        reach: 1.32, arc: 62, height: 1.04, lunge: .32, chain: 5 },
      special: { ...light, startup: 26, active: 8, recovery: 26, damage: 29, cost: 38,
        guardCost: 62, chip: 4, stun: 24, blockStun: 11, hitStop: 6, push: 5.6,
        reach: 1.62, arc: 142, radius: .19, height: 1.19, lunge: .48, chain: 0, targets: 4 }
    };
  }

  function moveSet(raw) {
    const base = defaults(), out = Object.create(null);
    for (const key of new Set([...Object.keys(base), ...Object.keys(raw || {})])) {
      if (Object.keys(out).length >= maxMoves) break;
      if (!validKey(key) || ['null', '__proto__', 'prototype', 'constructor'].includes(key)) continue;
      const m = own(base, key) ? base[key] : base.light;
      const v = raw && own(raw, key) && raw[key] || {};
      const spec = { ...m };
      for (const field of ['damage', 'cost', 'guardCost', 'chip', 'push', 'reach', 'radius', 'height', 'lunge']) {
        spec[field] = num(v[field], m[field]);
      }
      for (const field of ['startup', 'active', 'recovery', 'stun', 'blockStun', 'hitStop', 'chain']) {
        spec[field] = ticks(v[field], m[field], field === 'active' ? 1 : 0);
      }
      spec.chain = min(spec.chain, spec.recovery);
      spec.arc = num(v.arc, m.arc, 0, 360);
      spec.targets = round(num(v.targets, m.targets, 1, maxBodies));
      spec.unblockable = v.unblockable === true;
      spec.parryable = v.parryable !== false;
      spec.interrupt = v.interrupt !== false;
      out[key] = spec;
    }
    return out;
  }

  function options(raw) {
    const a = raw.arena || {};
    return {
      arena: {
        x: num(a.x, 0, -1e6), z: num(a.z, 0, -1e6), radius: num(a.radius, 0),
        minX: num(a.minX, -1e6, -1e6), maxX: num(a.maxX, 1e6, -1e6),
        minZ: num(a.minZ, -1e6, -1e6), maxZ: num(a.maxZ, 1e6, -1e6)
      },
      buffer: ticks(raw.buffer, 10), parry: ticks(raw.parry, 8),
      dodgeCost: num(raw.dodgeCost, 22), dodgeFrames: ticks(raw.dodgeFrames, 19, 1),
      dodgeSpeed: num(raw.dodgeSpeed, 7.2), hitStopScale: num(raw.hitStopScale, 1, 0, 10),
      maxCombo: ticks(raw.maxCombo, 3, 1), guardArc: num(raw.guardArc, 145, 0, 360)
    };
  }

  // Separate random stream per opponent so a new patrol across the map doesn't
  // change a duel already in progress. Both the stream and the plan survive save.
  function stream(seed, id) {
    for (let i = 0; i < id.length; i++) seed = Math.imul(seed ^ id.charCodeAt(i), 16777619);
    return seed >>> 0;
  }
  function roll(f) {
    f.rng = (Math.imul(1664525, f.rng) + 1013904223) >>> 0;
    return f.rng / 4294967296;
  }

  function fighter(spec, moves, seed) {
    const id = spec.id;
    const team = validKey(spec.team) || Number.isFinite(spec.team) ? spec.team : id;
    const maxHp = num(spec.maxHp, max(100, finite(spec.hp, 100)), .01);
    const maxStamina = num(spec.maxStamina, max(100, finite(spec.stamina, 100)), 1);
    const arsenal = Array.isArray(spec.moves) ? spec.moves : ['light', 'heavy', 'special'];
    return {
      id, team, maxHp, maxStamina, hazard: spec.hazard === true,
      superArmor: spec.superArmor === true, hitGrace: ticks(spec.hitGrace, 0),
      hp: num(spec.hp, maxHp, 0, maxHp),
      stamina: num(spec.stamina, maxStamina, 0, maxStamina),
      x: num(spec.x, 0, -1e6), z: num(spec.z, 0, -1e6), y: 0,
      vx: 0, vy: 0, vz: 0, grounded: true, recoilX: 0, recoilZ: 0,
      face: finite(spec.face, 0), radius: num(spec.radius, .4, .001),
      height: num(spec.height, 1.8, .001), speed: num(spec.speed, 3.1),
      regen: num(spec.regen, 19), damageScale: num(spec.damageScale, 1),
      defense: num(spec.defense, 1), moves: [...new Set(arsenal.filter(k => validKey(k) && own(moves, k)))],
      lock: spec.lock !== false, target: validKey(spec.target) ? spec.target : null,
      ai: types.includes(spec.ai) ? spec.ai : null, difficulty: num(spec.difficulty, .5, 0, 1),
      perception: num(spec.perception, 12), phase: spec.hp <= 0 ? 'down' : 'idle',
      move: null, frame: 0, progress: 0, guard: false, guardAge: 0, parryReady: false,
      stun: 0, blockStun: 0, dodge: 0, dodgeX: 0, dodgeZ: 0, counter: 0,
      invulnerable: 0, combo: 0, flash: 0, confirmed: false, burst: false, walk: 0,
      cover: 0, stride: 0, recover: 0, parryLock: 0, contacts: [], reason: 'ready',
      buffer: null, rng: stream(seed, id), decision: 'wait', think: 0,
      cooldown: 17, advance: 0, lateral: 0, defend: false, readX: 0, readZ: 0,
      cameraX: finite(spec.x, 0), cameraZ: finite(spec.z, 0), yaw: finite(spec.face, 0), range: 0
    };
  }

  function hurt(f) {
    const inset = min(f.radius, f.height / 2);
    return { x: f.x, z: f.z, minY: f.y + inset, maxY: f.y + f.height - inset, radius: f.radius };
  }
  function volume(f, m) {
    return { x: f.x, y: f.y + m.height, z: f.z, face: f.face, reach: m.reach,
      arc: m.arc, radius: m.radius, active: f.phase === 'active' };
  }

  // A rounded sector (a capsule at zero degrees) against an upright capsule.
  // Project onto the nearer radial edge outside the cone. The vertical distance
  // is measured against the spine so a jumping body can clear a low sweep.
  function contact(s, h) {
    const dx = h.x - s.x, dz = h.z - s.z, r = s.radius + h.radius;
    const d = hypot(dx, dz), half = s.arc * PI / 360;
    if (d > s.reach + r) return 'range';
    const delta = wrap(atan2(dz, dx) - s.face);
    const angle = s.face + clamp(delta, -half, half);
    const along = clamp(d * cos(max(0, abs(delta) - half)), 0, s.reach);
    const x = s.x + along * cos(angle), z = s.z + along * sin(angle);
    const gap = hypot(h.x - x, h.z - z);
    if (gap > r) return 'angle';
    const y = clamp(s.y, h.minY, h.maxY);
    if (hypot(gap, y - s.y) > r) return 'height';
    const k = min(1, h.radius / max(.000001, hypot(gap, s.y - y)));
    return { x: h.x + (x - h.x) * k, y: y + (s.y - y) * k, z: h.z + (z - h.z) * k };
  }

  function create(setup = {}) {
    let rules = options(setup), seed = finite(setup.seed, 1) >>> 0;
    const ground = typeof setup.ground === 'function' ? setup.ground : () => 0;
    const visible = typeof setup.visible === 'function' ? setup.visible : () => true;
    const constrain = typeof setup.constrain === 'function' ? setup.constrain : null;
    const byId = new Map();
    const w = {
      tick: 0, freeze: 0, fighters: [], moves: moveSet(setup.moves), events: [],
      get: id => byId.get(id), add, remove, nearest, step, inspect, camera, snapshot, restore
    };

    function add(spec) {
      if (!spec || !validKey(spec.id) || byId.has(spec.id) || byId.size >= maxBodies) return null;
      const f = fighter(spec, w.moves, seed);
      w.fighters.push(f);
      byId.set(f.id, f);
      bound(f);
      f.y = finite(ground(f.x, f.z, f), 0);
      return f;
    }

    function remove(id) {
      const f = byId.get(id);
      if (!f) return false;
      w.fighters.splice(w.fighters.indexOf(f), 1);
      byId.delete(id);
      for (const other of w.fighters) if (other.target === id) other.target = null;
      return true;
    }

    function canSee(f, g) {
      return g && !g.hazard && g.hp > 0 && f.team !== g.team &&
        (!f.ai || distance(f, g) <= f.perception) && visible(f, g);
    }

    function nearest(id) {
      const f = byId.get(id);
      if (!f) return null;
      let best = null, range = Infinity;
      for (const g of w.fighters) {
        if (g.hp <= 0 || g.team === f.team) continue;
        const d = distance(f, g);
        if (d < range && canSee(f, g)) { best = g; range = d; }
      }
      return best;
    }

    function event(type, f, target, reason, extra) {
      w.events.push({ type, tick: w.tick, actor: f.id, target: target || null,
        move: f.move, reason, damage: 0, ...extra });
    }

    function select(f, input) {
      const old = f.target;
      if (input.target === null || validKey(input.target)) {
        f.target = input.target;
        f.lock = input.target !== null;
      }
      if (input.cycle) {
        const list = w.fighters.filter(g => canSee(f, g));
        f.lock = true;
        f.target = list.length ? list[(list.indexOf(byId.get(f.target)) + 1) % list.length].id : null;
      }
      if (!canSee(f, byId.get(f.target))) f.target = f.lock ? nearest(f.id)?.id || null : null;
      if (old !== f.target) event('lock', f, f.target, f.target ? 'acquire' : 'release');
    }

    // AI samples prior poses at a limited cadence. It never reads another
    // fighter's controller, pending action or the positions for the next tick.
    function control(f) {
      const g = byId.get(f.target);
      if (f.ai === 'dummy' || !g) {
        f.decision = 'wait'; f.think = 0;
        return {};
      }
      const skill = f.difficulty, pressure = f.ai === 'pressure', patient = f.ai === 'counter';
      const brute = f.ai === 'brute', kite = f.ai === 'skirmisher';
      let move = null, dodge = false;
      if (--f.think <= 0) {
        f.think = round(17 - 10 * skill + roll(f) * 5);
        const d = distance(f, g), a = heading(f, g);
        f.readX = cos(a); f.readZ = sin(a);
        const usable = f.moves.filter(k => w.moves[k] && w.moves[k].cost <= f.stamina);
        const limit = m => m.reach + m.radius + g.radius + m.lunge;
        const range = max(f.radius + g.radius, ...usable.map(k => limit(w.moves[k])));
        const ready = usable.filter(k => d <= limit(w.moves[k]) - .04);
        const tired = !usable.length || f.stamina < f.maxStamina * .17;
        const telegraph = g.phase === 'startup' && d < limit(w.moves[g.move]) + .3;
        const chance = (patient ? .48 : brute ? .03 : pressure ? .07 : .23) + skill * .37;
        const punish = g.phase === 'recovery' || f.counter > 0;
        const safe = !f.stun && !f.dodge && !f.move && !f.blockStun;
        const follow = f.move && f.confirmed && f.combo < rules.maxCombo &&
          total(w.moves[f.move]) - f.frame <= w.moves[f.move].chain + rules.buffer;
        f.defend = false;
        f.advance = 0; f.lateral = 0;
        if (safe && telegraph && roll(f) < chance) {
          dodge = (kite || (!patient && !brute && roll(f) < .24)) && f.stamina >= rules.dodgeCost;
          f.defend = !dodge;
          f.decision = dodge ? 'evade' : 'guard';
          if (dodge) f.lateral = roll(f) < .5 ? -1 : 1;
        } else if (ready.length && ((safe && (!f.cooldown || punish)) || (follow && roll(f) < chance + .2))) {
          const heavy = brute || g.guard || (!punish && roll(f) < .3);
          ready.sort((i, j) => heavy ? w.moves[j].guardCost - w.moves[i].guardCost :
            w.moves[i].startup - w.moves[j].startup);
          move = roll(f) < .73 ? ready[0] : ready[Math.floor(roll(f) * ready.length)];
          f.decision = punish ? 'punish' : 'attack';
          f.cooldown = total(w.moves[move]) + round((pressure ? 16 : patient ? 43 : 28) *
            (1.35 - skill) + roll(f) * 13);
        } else if (tired || (kite && d < range * .9 && f.cooldown > 12)) {
          f.advance = d < range + .7 ? -.88 : 0;
          f.decision = 'recover';
        } else if (d > range * (pressure ? .54 : brute ? .84 : .77) || (!ready.length && usable.length)) {
          f.advance = (brute ? .51 : patient ? .57 : .75) + .19 * skill;
          f.lateral = brute || pressure ? 0 : (roll(f) - .5) * .57;
          f.decision = 'close';
        } else {
          f.lateral = (roll(f) < .5 ? -1 : 1) * (pressure || brute ? .21 : .68);
          f.advance = patient ? -.19 : pressure ? .35 : 0;
          f.decision = 'circle';
        }
        event('decision', f, f.target, f.decision, { move, distance: d });
      }
      return { x: f.advance * f.readX - f.lateral * f.readZ,
        z: f.advance * f.readZ + f.lateral * f.readX, guard: f.defend, move, dodge };
    }

    function queue(f, input) {
      const kind = input.dodge ? 'dodge' : input.jump ? 'jump' : input.move ? 'attack' : '';
      if (!kind) return;
      if (kind === 'attack' && !f.moves.includes(input.move)) {
        f.reason = 'unknown';
        event('reject', f, f.target, f.reason, { move: validKey(input.move) ? input.move : null });
        return;
      }
      f.buffer = { kind, move: kind === 'attack' ? input.move : null,
        x: finite(input.x, 0), z: finite(input.z, 0), left: rules.buffer };
    }

    function clearMove(f) {
      f.move = null; f.frame = 0; f.progress = 0; f.confirmed = false;
      f.burst = false; f.combo = 0; f.contacts = [];
    }

    function act(f) {
      const q = f.buffer;
      if (!q) return;
      const m = w.moves[f.move];
      const follow = m && f.confirmed && f.combo < rules.maxCombo && total(m) - f.frame <= m.chain;
      const cost = q.kind === 'attack' ? w.moves[q.move].cost : q.kind === 'dodge' ? rules.dodgeCost : 0;
      const busy = f.stun || f.blockStun || f.dodge || (m && !follow) || (q.kind !== 'attack' && !f.grounded);
      if (busy || f.stamina < cost) {
        if (--q.left < 0) {
          f.reason = busy ? 'busy' : 'stamina';
          event('reject', f, f.target, f.reason, { move: q.move });
          f.buffer = null;
        }
        return;
      }
      f.buffer = null;
      f.stamina -= cost;
      if (cost) f.recover = 24;
      const combo = follow ? f.combo + 1 : 1;
      clearMove(f);
      f.guard = false;
      f.guardAge = 0;
      f.reason = q.kind;
      if (q.kind === 'dodge') {
        const len = hypot(q.x, q.z);
        f.dodgeX = len > .05 ? q.x / len : -cos(f.face);
        f.dodgeZ = len > .05 ? q.z / len : -sin(f.face);
        f.dodge = rules.dodgeFrames;
        f.invulnerable = max(f.invulnerable, 1, round(rules.dodgeFrames * .69));
      } else if (q.kind === 'jump') {
        f.grounded = false; f.vy = 5.8;
      } else {
        f.move = q.move; f.combo = combo; f.burst = f.counter > 0; f.counter = 0;
      }
      event(q.kind, f, f.target, f.burst ? 'counter' : follow ? 'chain' : 'input',
        { frame: 0, counter: f.burst, combo: f.combo, cost });
    }

    function phase(f, moves = w.moves) {
      if (f.hp <= 0) return 'down';
      if (f.stun) return 'stun';
      if (f.dodge) return 'dodge';
      if (f.move) {
        const m = moves[f.move];
        return f.frame < m.startup ? 'startup' : f.frame < m.startup + m.active ? 'active' : 'recovery';
      }
      return f.guard ? 'guard' : hypot(f.vx, f.vz) > .12 ? 'move' : 'idle';
    }

    function advance(f, input) {
      for (const key of ['stun', 'blockStun', 'counter', 'dodge', 'invulnerable', 'flash',
        'recover', 'parryLock', 'cooldown']) if (f[key] > 0) f[key]--;
      if (f.move && ++f.frame >= total(w.moves[f.move])) clearMove(f);
      const x = finite(input.x, 0), z = finite(input.z, 0), len = hypot(x, z);
      const g = byId.get(f.target);
      if (!f.stun && !f.move && !f.dodge) {
        if (Number.isFinite(input.face)) f.face = input.face;
        else if (g) f.face = heading(f, g);
        else if (len > .01) f.face = atan2(z, x);
      }
      if (!f.recover && !f.stun && !f.move && !f.dodge) {
        f.stamina = min(f.maxStamina, f.stamina + f.regen * (f.guard ? .15 : 1) / HZ);
      }
      act(f);
      const guard = (input.guard || f.blockStun) && !f.stun && !f.move && !f.dodge && f.grounded && f.stamina > 0;
      if (guard && !f.guard) {
        f.parryReady = !f.parryLock;
        f.parryLock = max(24, rules.parry * 2 + 1);
      }
      f.guard = Boolean(guard);
      f.guardAge = guard ? f.guardAge + 1 : 0;
      f.cover += (Number(f.guard) - f.cover) * .32;
      const speed = f.speed * (f.move || f.stun || f.dodge ? 0 : f.guard ? .4 : 1) / max(1, len);
      const blend = f.stun || f.move || f.dodge ? .65 : !f.grounded ? .12 : len ? .31 : .45;
      f.vx += (speed * x - f.vx) * blend;
      f.vz += (speed * z - f.vz) * blend;
      const velocity = hypot(f.vx, f.vz);
      f.walk += (min(1, velocity / max(.001, f.speed * .75)) - f.walk) * .23;
      f.stride += (f.vx * cos(f.face) + f.vz * sin(f.face) < 0 ? -1 : 1) * velocity * 5.65 / HZ;
      f.x += (f.vx + f.recoilX) / HZ;
      f.z += (f.vz + f.recoilZ) / HZ;
      f.recoilX *= .87; f.recoilZ *= .87;
      if (f.dodge) {
        const d = rules.dodgeSpeed / HZ * (2 * f.dodge - 1) / rules.dodgeFrames;
        f.x += f.dodgeX * d; f.z += f.dodgeZ * d;
      }
      if (f.move) {
        const m = w.moves[f.move], n = m.startup + 1;
        if (f.frame < n) {
          const slide = (ease((f.frame + 1) / n) - ease(f.frame / n)) * m.lunge;
          f.x += slide * cos(f.face); f.z += slide * sin(f.face);
        }
        f.progress = f.frame / max(1, total(m) - 1);
      }
      if (!f.grounded) {
        f.vy -= 16 / HZ; f.y += f.vy / HZ;
      }
      f.phase = phase(f);
    }

    function bound(f) {
      const a = rules.arena, r = f.radius;
      if (a.radius) {
        const scale = min(1, max(0, a.radius - r) / max(.000001, distance(f, a)));
        f.x = a.x + (f.x - a.x) * scale; f.z = a.z + (f.z - a.z) * scale;
      } else {
        f.x = a.maxX - a.minX < 2 * r ? (a.minX + a.maxX) / 2 : clamp(f.x, a.minX + r, a.maxX - r);
        f.z = a.maxZ - a.minZ < 2 * r ? (a.minZ + a.maxZ) / 2 : clamp(f.z, a.minZ + r, a.maxZ - r);
      }
    }

    function settle(previous) {
      const list = w.fighters;
      for (let pass = 0; pass < 4; pass++) {
        let overlap = false;
        for (let i = 0; i < list.length; i++) {
          const a = list[i];
          if (a.hp <= 0 || a.hazard) continue;
          for (let j = i + 1; j < list.length; j++) {
            const b = list[j];
            if (b.hp <= 0 || b.hazard || b.y >= a.y + a.height || a.y >= b.y + b.height) continue;
            const size = a.radius + b.radius, dx = b.x - a.x, dz = b.z - a.z;
            if (abs(dx) >= size || abs(dz) >= size) continue;
            const d = hypot(dx, dz);
            if (d >= size - .00001) continue;
            const push = (size - d) * .5;
            const x = d ? dx / d * push : push, z = d ? dz / d * push : 0;
            a.x -= x; a.z -= z; b.x += x; b.z += z;
            overlap = true;
          }
        }
        for (const f of list) if (f.hp > 0) bound(f);
        if (!overlap) break;
      }
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        if (f.hp <= 0) continue;
        if (constrain) {
          constrain(f, previous[i].x, previous[i].z);
          bound(f);
        }
        const floor = finite(ground(f.x, f.z, f), 0);
        if (f.grounded || f.y <= floor) {
          f.y = floor; f.vy = 0; f.grounded = true;
        }
        const g = byId.get(f.target) || f;
        f.cameraX += ((f.x + g.x) / 2 - f.cameraX) * .16;
        f.cameraZ += ((f.z + g.z) / 2 - f.cameraZ) * .16;
        f.yaw += wrap((g === f ? f.face : heading(f, g)) - f.yaw) * .12;
        f.range += (distance(f, g) - f.range) * .16;
      }
    }

    // Decide every eligible contact on the same pose before interrupting either
    // side. Two simultaneous hits can trade. Guard, grace and stamina are spent
    // in stable fighter order, and a wide weapon can touch each opponent once.
    function gather(f, contacts) {
      if (f.phase !== 'active') return;
      const m = w.moves[f.move];
      if (f.contacts.length >= m.targets) return;
      const s = volume(f, m), candidates = [];
      let reason = 'noTarget', best = Infinity;
      for (const g of w.fighters) {
        if (g.hp <= 0 || g.hazard || f.team === g.team || f.contacts.includes(g.id)) continue;
        const d = distance(f, g);
        const p = contact(s, hurt(g));
        const fail = typeof p === 'string' ? p : visible(f, g) ? '' : 'obstacle';
        if (fail) {
          if (d < best) { best = d; reason = fail; }
          continue;
        }
        candidates.push({ g, d, p });
      }
      candidates.sort((a, b) => Number(b.g.id === f.target) - Number(a.g.id === f.target) || a.d - b.d);
      for (const { g, p } of candidates) {
        f.contacts.push(g.id);
        const actor = { move: f.move, frame: f.frame, counter: f.burst, combo: f.combo };
        contacts.push({ f, g, m, actor, p });
        if (f.contacts.length >= m.targets) break;
      }
      if (!f.contacts.length && f.frame === m.startup + m.active - 1) {
        f.reason = reason;
        event('miss', f, f.target, reason, { frame: f.frame, counter: f.burst, combo: f.combo });
      }
    }

    function interrupt(f, stun) {
      clearMove(f);
      f.guard = false; f.guardAge = 0; f.blockStun = 0; f.dodge = 0;
      f.stun = max(f.stun, stun);
      f.counter = 0;
    }

    function resolve({ f, g, m, actor, p }) {
      if (g.hp <= 0) return;
      const report = (type, reason, damage = 0) => {
        f.reason = reason;
        event(type, f, g.id, reason, { ...p, ...actor, damage });
      };
      if (g.invulnerable) {
        report('evade', g.dodge ? 'dodge' : 'grace');
        return;
      }
      const front = abs(wrap(heading(g, f) - g.face)) <= rules.guardArc * PI / 360;
      const covered = g.guard && !m.unblockable && front;
      const parry = covered && m.parryable && g.parryReady && g.guardAge <= rules.parry;
      const broken = covered && !parry && g.stamina <= m.guardCost;
      const blocked = covered && !parry && !broken;
      w.freeze = max(w.freeze, round(m.hitStop * rules.hitStopScale * (blocked ? .6 : 1)));
      const angle = heading(f, g);
      if (parry) {
        interrupt(f, 23);
        f.recoilX -= cos(angle) * 1.65; f.recoilZ -= sin(angle) * 1.65;
        g.parryReady = false;
        g.counter = 34;
        g.stamina = min(g.maxStamina, g.stamina + 16);
        report('parry', 'parry');
        return;
      }
      const power = blocked ? m.chip : m.damage * (actor.counter ? 1.5 : 1);
      const damage = min(g.hp, max(0, round(power * f.damageScale * g.defense)));
      g.hp -= damage;
      const push = m.push * (blocked ? .4 : 1);
      g.recoilX += cos(angle) * push; g.recoilZ += sin(angle) * push;
      if (covered) {
        g.stamina = max(0, g.stamina - m.guardCost);
        g.recover = broken ? 42 : 28;
      }
      if (blocked) {
        g.blockStun = max(g.blockStun, m.blockStun);
        report('block', 'guard', damage);
      } else {
        if (f.move === actor.move) f.confirmed = true;
        if (broken || (!g.superArmor && m.interrupt)) interrupt(g, broken ? max(29, m.stun) : m.stun);
        g.flash = 7;
        g.invulnerable = g.hitGrace;
        report(broken ? 'break' : 'hit', broken ? 'break' : actor.counter ? 'counter' :
          !front && !m.unblockable ? 'flank' : m.unblockable ? 'unblockable' : 'hit', damage);
      }
      if (g.hp <= 0) {
        interrupt(g, 0); g.buffer = null; g.invulnerable = 0;
        g.vx = g.vy = g.vz = 0; g.reason = 'down';
        event('down', g, f.id, broken ? 'break' : blocked ? 'chip' : actor.counter ? 'counter' : 'hit',
          { ...actor, ...p, damage });
      }
    }

    function step(inputs = {}) {
      w.tick++;
      w.events = [];
      const list = w.fighters;
      const supplied = f => own(inputs, f.id) && inputs[f.id] || null;
      if (w.freeze > 0) {
        w.freeze--;
        for (const f of list) {
          const input = supplied(f);
          if (input && f.hp > 0) { select(f, input); queue(f, input); }
        }
        return w.events;
      }
      const commands = [], previous = [];
      for (const f of list) {
        if (constrain) previous.push({ x: f.x, z: f.z });
        if (f.hp <= 0) { f.phase = 'down'; commands.push(null); continue; }
        select(f, supplied(f) || {});
        commands.push(supplied(f) || (f.ai ? control(f) : {}));
      }
      for (let i = 0; i < list.length; i++) {
        const f = list[i], input = commands[i];
        if (input) { queue(f, input); advance(f, input); }
      }
      settle(previous);
      const contacts = [];
      for (const f of list) gather(f, contacts);
      for (const c of contacts) resolve(c);
      for (const f of list) f.phase = phase(f);
      return w.events;
    }

    function camera(id) {
      const f = byId.get(id);
      return f ? { x: f.cameraX, z: f.cameraZ, yaw: f.yaw, distance: f.range } : null;
    }

    function inspect(id) {
      const f = byId.get(id);
      if (!f) return null;
      const m = w.moves[f.move];
      return {
        tick: w.tick, phase: f.phase, frame: f.frame, move: f.move,
        windows: { startup: m?.startup || 0, active: m?.active || 0, recovery: m?.recovery || 0 },
        hurt: hurt(f), strike: m ? volume(f, m) : null,
        buffer: f.buffer && { ...f.buffer }, decision: f.decision, target: f.target, reason: f.reason,
        stamina: f.stamina, counter: f.counter, guardAge: f.guardAge, freeze: w.freeze
      };
    }

    function snapshot() {
      return copy({ version: 1, seed, rules, moves: w.moves, tick: w.tick, freeze: w.freeze, fighters: w.fighters });
    }

    // Accept only inert snapshots. Reconstruct the known fields before swapping
    // anything live. Arbitrary save keys and per-renderer attachments stay out.
    function readFighter(raw, moves, nextSeed) {
      if (!raw || !validKey(raw.id) || !Array.isArray(raw.moves) || raw.moves.length > maxMoves ||
          !Array.isArray(raw.contacts) || raw.contacts.length > maxBodies || !raw.contacts.every(validKey)) return null;
      const f = fighter(raw, moves, nextSeed);
      if (f.moves.length !== raw.moves.length || f.team !== raw.team || f.ai !== raw.ai ||
          f.target !== raw.target || (raw.move !== null && !f.moves.includes(raw.move))) return null;
      for (const key of Object.keys(f)) {
        const v = raw[key];
        if (typeof f[key] === 'number') {
          if (!Number.isFinite(v) || abs(v) > 1e12) return null;
          f[key] = v;
        } else if (typeof f[key] === 'boolean') {
          if (typeof v !== 'boolean') return null;
          f[key] = v;
        } else if (typeof f[key] === 'string') {
          if (!validKey(v)) return null;
          f[key] = v;
        }
      }
      for (const field of ['frame', 'guardAge', 'stun', 'blockStun', 'dodge', 'counter', 'invulnerable',
        'combo', 'flash', 'recover', 'parryLock', 'cooldown', 'think', 'hitGrace', 'rng']) {
        if (!Number.isSafeInteger(f[field]) || f[field] < 0) return null;
      }
      f.move = raw.move;
      if (f.maxHp <= 0 || f.hp < 0 || f.hp > f.maxHp || f.maxStamina <= 0 || f.stamina < 0 ||
          f.stamina > f.maxStamina || f.radius <= 0 || f.height <= 0 || f.speed < 0 || f.regen < 0 ||
          f.damageScale < 0 || f.defense < 0 || f.difficulty < 0 || f.difficulty > 1 ||
          f.walk < 0 || f.walk > 1 || f.cover < 0 || f.cover > 1 || f.progress < 0 || f.progress > 1 ||
          (raw.move ? f.frame >= total(moves[raw.move]) : f.frame !== 0) ||
          f.phase !== phase(f, moves)) return null;
      f.contacts = raw.contacts.slice();
      if (raw.buffer !== null) {
        const q = raw.buffer;
        if (!q || !['jump', 'attack', 'dodge'].includes(q.kind) || !Number.isFinite(q.x) ||
            !Number.isFinite(q.z) || !Number.isInteger(q.left) || q.left < 0 || q.left > 3600 ||
            (q.kind === 'attack' ? !f.moves.includes(q.move) : q.move !== null)) return null;
        f.buffer = { kind: q.kind, move: q.move, x: q.x, z: q.z, left: q.left };
      }
      return f;
    }

    // Input may come through a JSON store that returns keys in a new order.
    function sameFields(value, template) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
      const fields = Object.keys(template);
      return Object.keys(value).length === fields.length && fields.every(k => own(value, k) &&
        (typeof template[k] === 'object' ? sameFields(value[k], template[k]) : value[k] === template[k]));
    }

    function restore(saved) {
      if (!saved || saved.version !== 1 || !Number.isSafeInteger(saved.tick) || saved.tick < 0 ||
          !Number.isInteger(saved.freeze) || saved.freeze < 0 || saved.freeze > 36000 ||
          !Number.isInteger(saved.seed) || saved.seed < 0 || saved.seed > 0xffffffff || !saved.rules || !saved.moves ||
          Object.keys(saved.moves).length > maxMoves || !Array.isArray(saved.fighters) ||
          saved.fighters.length > maxBodies) return false;
      const moves = moveSet(saved.moves), nextRules = options(saved.rules), next = [], ids = new Set();
      if (!sameFields(saved.rules, nextRules) || !sameFields(saved.moves, moves)) return false;
      for (const raw of saved.fighters) {
        const f = readFighter(raw, moves, saved.seed);
        if (!f || ids.has(f.id)) return false;
        next.push(f); ids.add(f.id);
      }
      seed = saved.seed >>> 0; rules = nextRules;
      w.tick = saved.tick; w.freeze = saved.freeze; w.events = []; w.moves = moves;
      byId.clear(); w.fighters = next;
      for (const f of next) byId.set(f.id, f);
      return true;
    }

    for (const spec of setup.fighters || []) add(spec);
    return w;
  }

  globalThis.GenflickKit.components.combat = Object.freeze({ hz: HZ, create, defaults });
})();
