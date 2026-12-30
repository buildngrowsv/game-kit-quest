(function () {
  "use strict";

  // The Bell Below • 1.0.0. Rules, stage, copy. This file also runs in the offline edition.
  const shores = [
    { id: "reef", friend: "Pell", item: "compass", guardian: "ray", hp: 60, gift: "power" },
    { id: "grove", friend: "Mio", item: "kite", guardian: "moth", hp: 78, gift: "life" },
    { id: "kiln", friend: "Sola", item: "cup", guardian: "crab", hp: 96, gift: "armor" }
  ];
  const islands = ["port", "reef", "grove", "kiln", "deep"];
  const chart = { reef:[.18,.32], grove:[.45,.21], kiln:[.78,.37], deep:[.68,.76], port:[.28,.76] };
  const beacons = ["kiln", "grove", "reef"];
  const endings = ["quiet", "ring", "choir"];
  const actions = ["slash", "parry", "pierce"];
  const tells = ["spark", "surge", "shell"];
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const integer = (value, low, high) => Number.isInteger(value) && low <= value && value <= high;
  const colors = { ink: "#102234", gold: "#ffd68a", cream: "#fff1cf", tide: "#77dccb" };

  globalThis.GenflickKit.mount = function (ctx) {
    const { root, config, components, services } = ctx;
    const locale = ctx.locale;
    const column = languages.indexOf(locale);
    const t = key => copy[key][column];
    const number = value => value.toLocaleString(locale);
    const event = (name, data = {}) => ctx.emit(name, data);
    const gear = { blade: { price: 7, stock: 1 }, cloak: { price: 6, stock: 1 } };
    const maxTea = 6;

    function newCampaign() {
      return components.progression.create({
        id: "quest", mode: "quest", seed: ctx.seed, start: "port",
        coins: config.startingCoins, inventory: { tea: 1 },
        rooms: islands.map(id => ({ id, next: id === "port" ? islands.slice(1) : ["port"] })),
        items: {
          tea: {}, compass: {}, kite: {}, cup: {}, lantern: { slot: "charm", stats: { power: 5 } },
          blade: { slot: "hand", stats: { power: 9 } },
          cloak: { slot: "body", stats: { armor: 7 } }
        },
        skills: {
          power: { cost: 1, max: 3, stats: { power: 3 } },
          life: { cost: 1, max: 3, stats: { life: 18 } }
        },
        shops: { smith: gear, inn: { tea: { price: 2, stock: maxTea } } },
        quests: {
          ...Object.fromEntries(shores.map(s => [
            s.id, { requires: { [s.item]: 1 }, reward: { coins: 2, points: 1, score: 100 } }
          ])),
          rescue: { reward: { items: { lantern: 1 }, score: 150 } }
        },
        bosses: { whale: [0.67, 0.34] }
      });
    }
    const fresh = () => ({ v: 2, hp: 100, fight: null, ending: null, lamps: [2, 5, 0] });
    let p = newCampaign(), extra = fresh();
    const state = () => p.state;
    const room = () => state().room;
    const shore = () => shores.find(s => s.id === room());
    const cleared = id => state().cleared.includes(id);
    const settled = id => state().quests[id] === "done";
    const count = () => shores.filter(s => settled(s.id)).length;
    const ally = (s, data = state()) => data.npcs[s.friend] === "ally";
    const friends = () => shores.filter(s => ally(s)).length;
    const lights = () => extra.lamps.filter(mask => mask === 7).length;
    const beaconIndex = () => ({ kiln:1, grove:2, home:3 }[state().npcs.Luma] || 0);
    const strength = () => config.strikePower + (p.stats().power || 0) + (ally(shores[0]) ? 5 : 0);
    const armor = () => (p.stats().armor || 0) + (ally(shores[2]) ? 5 : 0);
    const health = (run = p) => 100 + (run.stats().life || 0) + (ally(shores[1], run.state) ? 30 : 0);
    const enemyMax = () => shore()?.hp || config.guardianHealth;
    const enemy = () => shore()?.guardian || "whale";
    const gift = { power: 5, life: 30, armor: 5 };
    const boost = (key, value) => t(key) + " +" + number(value);
    const atom = (a, b) => a + "  ·  " + b;
    const ratio = (a, b) => "\u2066" + number(a) + "/" + number(b) + "\u2069";
    const returnLabel = s => atom(t("give") + " · " + s.friend, boost(s.gift, gift[s.gift]));
    const npcText = s => s.id === "reef" && settled("rescue") && state().npcs.Pell === "sold" ? t("reefSoldHome") :
      t(s.id + (ally(s) ? "Ally" : settled(s.id) ? "Sold" : "Ask"));
    const currentPage = () => extra.ending ? "ending" : extra.fight ? "fight" :
      room() === "deep" && cleared("deep") ? "fate" : "walk";

    // The service stores only complete decisions. An interrupted animation restores the prior beat.
    const slot = "quest";
    let alive = true, started = false, writing = false, nextWrite = null;
    let protect = false, imported = null;
    function unpack(raw) {
      const candidate = newCampaign();
      try {
        const parsed = candidate.restore(raw, (x, st) => {
          if (!x || ![1, 2].includes(x.v) || !integer(x.hp, 1, 200) || !islands.includes(st.room)) return false;
          const lamps = x.v === 1 ? fresh().lamps : x.lamps;
          if (!Array.isArray(lamps) || lamps.length !== 3 || !lamps.every(n => integer(n, 0, 7))) return false;
          const ready = lamps.every(n => n === 7);
          const rescued = st.quests.rescue === "done";
          if (![undefined, "kiln", "grove", "home"].includes(st.npcs.Luma) ||
              (!ready && st.npcs.Luma) || (ready !== !!st.quests.rescue) ||
              rescued !== (st.npcs.Luma === "home") || rescued !== (st.equipment.charm === "lantern") ||
              (st.inventory.lantern || 0) !== (rescued ? 1 : 0)) return false;
          const complete = shores.every(s => st.quests[s.id] === "done");
          if (st.room === "deep" && !complete) return false;
          for (const s of shores) {
            const bond = st.npcs[s.friend];
            const done = st.quests[s.id] === "done";
            const won = st.cleared.includes(s.id);
            if (![undefined, "met", "ally", "sold"].includes(bond) ||
                done !== (bond === "ally" || bond === "sold") ||
                (done && !won) || (won && !st.quests[s.id]) ||
                (st.inventory[s.item] || 0) !== (won && !done ? 1 : 0)) return false;
          }
          if (x.fight !== null) {
            const s = shores.find(f => f.id === st.room);
            if (st.room === "port" || st.cleared.includes(st.room) || (s && !st.quests[s.id]) ||
                !integer(x.fight.foe, 1, s?.hp || 220) || !integer(x.fight.turn, 0, 9999)) return false;
          }
          if (st.cleared.includes("deep") && (!complete || st.room !== "deep")) return false;
          if (x.ending === "choir" && !shores.every(s => ally(s, st))) return false;
          return x.ending === null ? st.status === "playing" :
            endings.includes(x.ending) && st.status === "win" && st.cleared.includes("deep");
        });
        if (!parsed.ok) return null;
        const x = parsed.extra;
        if (x.hp > health(candidate)) return null;
        return {
          p: candidate, extra: {
            v: 2, hp: x.hp, ending: x.ending, lamps: x.v === 1 ? fresh().lamps : x.lamps.slice(),
            fight: x.fight && { turn: x.fight.turn, foe: Math.min(x.fight.foe,
              shores.find(s => s.id === candidate.state.room)?.hp || config.guardianHealth) }
          }
        };
      } catch {
        return null;
      }
    }
    function status(key) {
      if (alive) saving.textContent = t(key);
    }
    function persist() {
      if (protect) return;
      nextWrite = p.pack(extra);
      if (!writing) void flush();
    }
    async function flush() {
      writing = true;
      status("saving");
      let ok = false;
      while (alive && nextWrite) {
        const snapshot = nextWrite;
        nextWrite = null;
        try { ok = await services.save(slot, snapshot) === true; }
        catch { ok = false; }
      }
      writing = false;
      if (alive && !protect) status(ok ? "saved" : "offline");
    }
    function checkpoint(reason) {
      persist();
      event("checkpoint", { reason, object: room(), step: count(), score: state().score });
    }
    function resume(run) {
      p = run.p;
      extra = run.extra;
      fx = null;
      report = "";
      drawer = null;
      imported = null;
      moveTo(.31, true, 1);
      change(currentPage());
    }
    async function boot() {
      let stored;
      try {
        const reading = services.load(slot);
        prepareAudio();
        stored = await reading;
      }
      catch { protect = true; }
      if (!alive) return;
      const previous = stored != null && unpack(stored);
      if (stored != null && !previous) protect = true;
      status(protect ? "invalid" : previous ? "saved" : "unsaved");
      if (previous) resume(previous);
      else change("walk");
      paint(0);
      event("ready", { object: room(), step: count(), seed: state().seed });
      if (previous) event("resume", { object: room(), step: count() });
    }

    // A turn opens at sword distance. Counters, clashes, interruption and damage are all
    // resolved by the same shared 60 Hz combat world. No elapsed-time input deadline.
    const phase = () => room() === "deep" ? p.phase("whale", extra.fight.foe, enemyMax()) : 1;
    function signal() {
      const turn = extra.fight.turn, place = islands.indexOf(room()) - 1;
      return (turn + place + phase() - 1 + (turn > 2 ? state().seed % 3 : 0)) % 3;
    }
    function beginFight() {
      if (extra.fight || cleared(room()) || room() === "port") return;
      extra.fight = { foe: enemyMax(), turn: 0 };
      report = "";
      change("fight");
      checkpoint("encounter");
    }
    function order(index) {
      if (fx || !extra.fight) return;
      const cue = signal(), attack = actions[index], intent = tells[cue];
      const blow = config.enemyPower + (phase() - 1) * 4 + islands.indexOf(room()) * 2;
      const strike = (startup, damage, unblockable = false) => ({
        startup, active: 3, recovery: 16, damage, unblockable, cost: 0, guardCost: 8,
        stun: 31, blockStun: 6, chip: 0, push: 0, lunge: 0, reach: 2.5, hitStop: 3
      });
      const world = components.combat.create({
        seed: state().seed, arena: { radius: 4 }, parry: 12,
        fighters: [
          { id: "hero", team: 0, x: -0.86, z: 0, face: 0, hp: extra.hp, maxHp: health(),
            moves: ["slash", "counter", "pierce"], defense: Math.max(0.35, 1 - armor() * 0.04) },
          { id: "foe", team: 1, x: 0.86, z: 0, face: Math.PI, hp: extra.fight.foe, maxHp: enemyMax(),
            moves: tells }
        ],
        moves: {
          slash: strike(13, strength()), counter: strike(6, strength()), pierce: strike(23, strength() + 4, true),
          spark: strike(18, blow, true), surge: strike(8, blow), shell: strike(7, blow, true)
        }
      });
      fx = { world, attack, intent, cue, time: 0, particles: [], parried: false };
      event("choice", { object: attack, reason: intent, step: extra.fight.turn });
      sound("swing");
      render();
    }
    function advance() {
      const { world, attack, intent, cue } = fx;
      const tick = world.tick;
      const hero = attack === "parry"
        ? { guard: tick < 16, move: tick === 16 && fx.parried ? "counter" : undefined }
        : { move: tick === 0 ? attack : undefined };
      const foe = cue === 2 ? { guard: tick < 26, move: tick === 26 ? intent : undefined }
        : { move: tick === 0 ? intent : undefined };
      const events = world.step({ hero, foe });
      for (const e of events) {
        if (e.type === "parry" && e.target === "hero") fx.parried = true;
        if (["hit", "break", "block", "parry"].includes(e.type)) {
          event("choice", { object: e.target, reason: e.type, step: extra.fight.turn,
            move: e.move, damage: e.damage, tick: world.tick });
          fx.particles.push({ at: world.tick, target: e.target });
          sound(e.type === "hit" ? "hit" : "metal");
        }
      }
      if (world.tick < 53) return;
      const hp = world.get("hero").hp, foeHp = world.get("foe").hp;
      const dealt = extra.fight.foe - foeHp, taken = extra.hp - hp;
      const reason = tells[cue];
      report = (dealt ? t("dealt") + " −" + number(dealt) : t("miss")) +
        (taken ? "  ·  " + t("life") + " −" + number(taken) : "");
      fx = null;
      if (hp <= 0) {
        extra.fight = null;
        extra.hp = health();
        report = atom(t(reason), t(actions[cue]));
        sound("loss");
        change("loss");
        event("loss", { object: enemy(), reason, step: count() });
        checkpoint("rescue");
      } else if (foeHp <= 0) {
        extra.fight = null;
        extra.hp = Math.ceil(hp);
        if (p.clear(room()) && shore()) p.add(shore().item);
        sound("gain");
        change(shore() ? "offer" : "fate");
        checkpoint("victory");
      } else {
        extra.hp = Math.ceil(hp);
        extra.fight = { foe: Math.ceil(foeHp), turn: extra.fight.turn + 1 };
        change("fight");
        persist();
      }
    }
    function travel(id) {
      if (id === "deep" && count() !== 3) return;
      if (!p.move(id)) return;
      extra.fight = null;
      if (shore() && !state().quests[id]) p.accept(id);
      moveTo(.32, true, 1);
      report = "";
      change("walk");
      sound("sea");
      checkpoint("travel");
    }
    function settle(s, bond) {
      if (!p.complete(s.id)) return;
      p.talk(s.friend, bond);
      if (bond === "sold") p.grant({ coins: 6 });
      if (ally(s) && s.gift === "life") extra.hp += 30;
      sound("gain");
      if (pos > .49) moveTo(.635, false, -1);
      else approach(.48);
      change("friend");
      checkpoint(bond);
    }
    function finish(ending) {
      if (!cleared("deep") || (ending === "choir" && friends() !== 3)) return;
      if (!p.finish("win")) return;
      extra.ending = ending;
      sound("gain");
      change("ending");
      checkpoint("ending");
      event("win", { object: ending, step: friends(), score: state().score });
    }
    function flip(i) {
      const loc = shores.indexOf(shore());
      if (extra.lamps[loc] === 7) return;
      extra.lamps[loc] ^= [3, 7, 6][i];
      if (extra.lamps[loc] === 7) {
        p.grant({ points: 1, items: { tea: 1 }, score: 25 });
        if (lights() === 3) p.accept("rescue");
        sound("gain");
        checkpoint("lamps");
      } else persist();
      render();
    }
    function sendLight(id) {
      if (lights() !== 3 || settled("rescue")) return;
      const index = beaconIndex();
      if (beacons[index] !== id) {
        sound("loss");
        report = t("wrong");
        render();
        return;
      }
      report = "";
      if (index === 2) {
        if (!p.complete("rescue")) return;
        p.talk("Luma", "home");
        p.equip("lantern");
        sound("gain");
      } else {
        p.talk("Luma", id);
        sound("metal");
      }
      checkpoint("beacon");
      render();
    }
    function drink() {
      if (extra.hp < health() && p.use("tea")) {
        extra.hp = Math.min(health(), extra.hp + 45);
        sound("gain");
        persist();
        render();
      }
    }

    // Input targets are real DOM buttons. Both the stage and the action strip invoke one command.
    let page = "boot", drawer = null, report = "", fx = null, shortcuts = [], back = null;
    let mute = false, high = false, big = false, hints = config.guidance;
    let reduced = ctx.reducedMotion ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pos = 0.3, destination = pos, facing = 1, arrival = 1, elapsed = 0, audio = null, frame = 0;
    let focusOrigin = "", lastFrame = 0, paintTime = 0;
    // Opening the device can block Chrome's first pointer or key event. Prepare it
    // alongside the initial save read. Leave it silent until the player acts.
    function prepareAudio() {
      if (!globalThis.AudioContext || audio) return;
      try {
        audio = new AudioContext({ sampleRate: 48000, latencyHint: "interactive" });
        if (audio.state === "running") void audio.suspend().catch(() => {});
      } catch { /* Some devices only permit context creation during a gesture. */ }
    }
    function sound(id) {
      if (mute || !globalThis.AudioContext || ctx.paused) return;
      try {
        audio ||= new AudioContext();
        if (audio.state === "suspended") void audio.resume().catch(() => {});
        const [from, to, duration, level, type] = {
          ui: [720, 385, .06, .035, "sine"], swing: [210, 44, .19, .05, "triangle"],
          sea: [128, 360, .44, .035, "sine"], gain: [475, 1350, .35, .055, "sine"],
          metal: [1750, 1080, .23, .055, "triangle"], loss: [140, 40, .6, .08, "triangle"],
          hit: [120, 35, .23, .115, "triangle"]
        }[id];
        const at = audio.currentTime, source = audio.createOscillator(), gain = audio.createGain();
        source.type = type;
        source.frequency.setValueAtTime(from, at);
        source.frequency.exponentialRampToValueAtTime(to, at + duration);
        gain.gain.setValueAtTime(.0001, at);
        gain.gain.exponentialRampToValueAtTime(level, at + .007);
        gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
        source.connect(gain).connect(audio.destination);
        source.start(at);
        source.stop(at + duration);
      } catch { /* Playing without Web Audio has the same controls and visible feedback. */ }
    }
    function moveTo(x, snap = false, look) {
      facing = x > pos ? 1 : -1;
      arrival = look ?? facing;
      destination = x;
      if (snap || reduced) pos = x;
      if (pos === destination) facing = arrival;
    }
    function approach(pin) {
      // Leave enough space for the cape, sword and the resident on a narrow pier.
      const stand = pin === .16 ? .287 : pin === .48 ? .35 : room() === "port" ? .89 : .635;
      moveTo(stand, false, pin < stand ? -1 : 1);
    }
    const make = (kind, parent, cls = "", text) => {
      const element = document.createElement(kind);
      if (cls) element.className = cls;
      if (text !== undefined) element.textContent = text;
      if (parent) parent.append(element);
      return element;
    };
    const shell = make("main", root, "bell");
    shell.dir = locale === "ar" ? "rtl" : "ltr";
    shell.lang = locale;
    shell.tabIndex = -1;
    shell.setAttribute("aria-label", t("title"));
    make("style", shell, "", theme);
    const hud = make("header", shell);
    const stage = make("div", shell, "stage");
    const canvas = make("canvas", stage);
    canvas.setAttribute("aria-hidden", "true");
    const g = canvas.getContext("2d", { alpha: false });
    const emblem = new Image();
    if (ctx.assets.crest) emblem.src = ctx.assets.crest;
    const markers = make("div", stage, "pins");
    const panel = make("section", shell, "panel");
    const story = make("div", panel, "story");
    story.setAttribute("aria-live", "polite");
    story.setAttribute("aria-atomic", "true");
    const buttons = make("nav", panel, "choices");
    const voyage = make("footer", shell);
    const sheet = make("section", shell, "sheet");
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    const saving = make("span", null, "saveStatus");
    saving.setAttribute("role", "status");
    status("loading");

    const icons = {
      pause: "M7 5v14M17 5v14", play: "M6 4l13 8-13 8Z",
      sound: "M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 4q7 8 0 16",
      mute: "M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m0-5-5 5",
      book: "M12 6C9 4 6 4 2 4v15q5-1 10 1 5-2 10-1V4c-4 0-7 0-10 2Zm0 0v14",
      port: "M12 8v13M4 12H1q2 8 11 9 9-1 11-9h-3M7 10h10M9 5a3 3 0 1 1 6 0 3 3 0 1 1-6 0",
      life: "M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z",
      coins: "M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0ZM12 6l4 6-4 6-4-6Z",
      star: "m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z",
      back: "M20 12H4l7-7m-7 7 7 7", close: "m5 5 14 14M19 5 5 19",
      sail: "M3 16h18l-4 5H7ZM10 2v11H3ZM14 6v7h6Z",
      slash: "M5 19 16 8M7 14l-3 3 3 3 3-3M4 12l8 8m-3-8 8-9 5-1-1 5-9 8",
      parry: "M12 2 3 6q0 11 9 16 9-5 9-16Zm-5 9 4 4 6-7",
      pierce: "M3 21 17 7M9 19l-4-4M12 8 22 2 16 12Z",
      tea: "M3 9h14v4q0 7-7 7t-7-7Zm14 1h2q5 3-2 6M7 6C9 4 5 4 7 2m5 4c2-2-2-2 0-4",
      light: "M9 3h6M6 7h12l-1 11H7Zm2 14h8m-4-10v3",
      person: "M8 7a4 4 0 1 1 8 0 4 4 0 1 1-8 0M4 21q0-7 8-7t8 7",
      check: "M3 12 9 18 21 6", lock: "M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3",
      bell: "M4 17q2-2 2-6 0-7 6-7t6 7q0 4 2 6ZM10 20q2 3 4 0M12 2v2"
    };
    function icon(node, id) {
      const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
      const path = document.createElementNS(ns, "path");
      path.setAttribute("d", icons[id]);
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      svg.append(path);
      node.append(svg);
    }
    function button(parent, id, label, action, pict, compact = false, disabled = false) {
      const el = make("button", parent, compact ? "compact" : "");
      el.type = "button";
      el.dataset.action = id;
      el.disabled = disabled;
      el.title = label;
      el.setAttribute("aria-label", label);
      if (pict) icon(el, pict);
      if (!compact) make("span", el, "", label);
      el.onclick = () => {
        if (el.disabled || !alive || !el.isConnected || el.closest("[inert]")) return;
        if (!started && !drawer && parent !== hud) {
          started = true;
          event("start", { object: room(), seed: state().seed });
        }
        if (parent !== markers && id !== "sound" && id !== "mute") sound("ui");
        if (parent === buttons && !fx && !(page === "fight" && actions.includes(id)))
          event("choice", { object: id, reason: page, step: count() });
        action();
      };
      return el;
    }
    function option(id, label, action, pict, disabled = false, pin) {
      const b = button(buttons, id, label, action, pict, false, disabled);
      shortcuts.push(b);
      const num = make("kbd", null, "", number(shortcuts.length));
      num.setAttribute("aria-hidden", "true");
      b.prepend(num);
      if (pin != null) {
        const hot = button(markers, "pin-" + id, label, () => b.click(), pict, true, disabled);
        hot.style.left = (Array.isArray(pin) ? pin[0] : pin) * 100 + "%";
        if (Array.isArray(pin)) {
          hot.style.top = pin[1] * 100 + "%";
          hot.classList.add("chartPin");
          hot.append(make("span", null, "chartName", label));
        }
        hot.tabIndex = -1;
        if (typeof pin === "number") b.dataset.pier = String(pin);
      }
      return b;
    }
    function goBack(action, label = t("back")) {
      back = button(buttons, "back", label, action, "back");
      back.classList.add("secondary");
    }
    function describe(title, text, caption) {
      if (caption) make("small", story, "", caption);
      make("h1", story, "", title);
      if (text) make("p", story, "", text);
    }
    function drawHud() {
      hud.replaceChildren();
      voyage.replaceChildren();
      for (const [id, value, symbol] of [["lamps", lights(), "light"], ["allies", friends(), "person"],
        ["points", state().points, "star"]]) {
        const metric = make("span", voyage, "stat");
        metric.title = t(id);
        icon(metric, symbol);
        make("span", metric, "metric", t(id));
        make("span", metric, "", id === "points" ? number(value) : ratio(value, 3));
      }
      const location = make("div", hud, "location");
      icon(location, "bell");
      make("span", location, "", t(extra.ending && extra.ending !== "ring" ? "port" : room()));
      for (const [key, value] of [["life", ratio(extra.hp, health())], ["coins", number(state().coins)]]) {
        const total = make("span", hud, "stat " + key);
        total.title = t(key);
        make("span", total, "sr", t(key));
        icon(total, key);
        make("b", total, "", value);
      }
      if (room() !== "port" && !fx && !extra.fight && !cleared("deep"))
        button(hud, "home", t("port"), () => travel("port"), "port", true);
      button(hud, "book", t("book"), () => show("book"), "book", true);
      button(hud, "sound", t(mute ? "unmute" : "mute"), () => {
        mute = !mute;
        sound("ui");
        drawHud();
        hud.querySelector('[data-action="sound"]').focus({ preventScroll: true });
      }, mute ? "mute" : "sound", true);
      button(hud, "pause", t("pause"), () => show("pause"), "pause", true);
    }
    function change(next) {
      page = next;
      render();
    }
    function render() {
      const focused = document.activeElement?.dataset?.action;
      const scroll = panel.scrollTop;
      const same = shell.dataset.page === page;
      shell.dataset.page = page;
      shortcuts = [];
      back = null;
      markers.replaceChildren();
      buttons.replaceChildren();
      story.replaceChildren();
      drawHud();
      const s = shore();
      const home = () => travel("port");
      const walk = () => change("walk");
      const at = (pin, action) => () => { approach(pin); action(); };
      const book = () => show("book");
      const full = extra.hp >= health();
      const coins = n => number(n) + " " + t("coins");
      switch (page) {
        case "walk":
          if (room() === "port") {
            describe(t("title"), t(count() === 3 ? "ready" : count() ? "more" : "welcome"),
              atom("Ira", t("keepsakes") + " " + ratio(count(), 3)));
            option("sail", t("sail"), at(.8, () => change("map")), "sail", false, .8);
            option("inn", atom("Ira", t("inn")), at(.48, () => {
              if (!state().npcs.Ira) { p.talk("Ira", "met"); persist(); }
              change("inn");
            }), "tea", false, .48);
            option("smith", atom("Nao", t("smith")), at(.16, () => {
              if (!state().npcs.Nao) { p.talk("Nao", "met"); persist(); }
              change("smith");
            }), "slash", false, .16);
            if (lights() || state().npcs.Pell) {
              option("rescue", atom("Luma", ratio(lights(), 3)), () => {
                report = ""; change("rescue");
              }, settled("rescue") ? "check" : "light");
            }
          } else if (s) {
            describe(atom(s.friend, t(s.item)), npcText(s), t(room()));
            if (settled(room())) option("return", t("port"), home, "port", false, .8);
            else option("face", cleared(room()) ? t("decide") : t(s.guardian),
              at(.8, () => cleared(room()) ? change("offer") : beginFight()), cleared(room()) ? "star" : "slash", false, .8);
            option("meet", s.friend + (!state().npcs[s.friend] ? " · " + t("tea") + " +1" : ""), at(.48, () => {
              if (!state().npcs[s.friend]) {
                p.talk(s.friend, "met"); p.add("tea"); checkpoint("meet");
              }
              change("friend");
            }), "person", false, .48);
            option("lamps", t("lamps"), at(.16, () => change("lamps")), "light", false, .16);
            if (!settled(room())) goBack(home, t("port"));
          } else {
            describe(t("whale"), t("truth"), t("deep"));
            option("face", t("battle"), beginFight, "slash", false, .74);
            goBack(home, t("port"));
          }
          break;
        case "map":
          describe(t("sail"), count() === 3 ? t("ready") : t("map"), atom(t("keepsakes"), ratio(count(), 3)));
          for (const dest of p.next()) {
            const locked = dest === "deep" && count() < 3;
            option(dest, t(dest), () => travel(dest),
              locked ? "lock" : settled(dest) ? "check" : dest === "deep" ? "bell" : "sail", locked, chart[dest]);
          }
          goBack(walk);
          break;
        case "inn":
          describe(atom("Ira", t("inn")), t(friends() ? "iraAlly" : count() ? "iraSold" : "ira"),
            atom(t("points"), number(state().points)));
          option("rest", t("rest"), () => {
            extra.hp = health(); sound("gain"); checkpoint("rest"); render();
          }, "life", full);
          option("buyTea", atom(t("tea") + " +45", p.stock("inn", "tea") ? coins(2) : t("empty")), () => {
            if (p.buy("inn", "tea")) { checkpoint("tea"); render(); }
          }, "tea", state().coins < 2 || !p.stock("inn", "tea"));
          for (const skill of ["power", "life"]) {
            const rank = state().skills[skill] || 0, amount = skill === "power" ? 3 : 18;
            option("learn-" + skill, atom(boost(skill, amount), ratio(rank, 3)), () => {
              if (!p.learn(skill)) return;
              if (skill === "life") extra.hp += amount;
              sound("gain"); checkpoint(skill); render();
            }, "star", !state().points || rank >= 3);
          }
          goBack(walk);
          break;
        case "smith":
          describe(atom("Nao", t("smith")), t(count() > friends() ? "naoSold" : "nao"),
            atom(t("power") + " " + number(strength()), t("armor") + " " + number(armor())));
          for (const [item, spec] of Object.entries(gear)) {
            const bonus = item === "blade" ? boost("power", 9) : boost("armor", 7);
            option(item, atom(t(item) + " · " + bonus, p.count(item) ? t("equipped") : coins(spec.price)), () => {
              if (p.buy("smith", item)) {
                p.equip(item); sound("metal"); checkpoint(item); render();
              }
            }, item === "blade" ? "slash" : "parry", p.count(item) > 0 || state().coins < spec.price);
          }
          goBack(walk);
          break;
        case "friend":
          describe(s.friend, settled(room()) || settled("rescue") ? npcText(s) :
            t(s.id === "reef" ? "rescueHint" : s.id + "Clue"), atom(t(s.item), t(room())));
          if (!settled(room())) {
            if (cleared(room())) option("decide", t("decide"), () => change("offer"), "star");
            else option("face", t(s.guardian), beginFight, "slash");
            option("lamps", t("lamps"), () => change("lamps"), "light");
          } else {
            option("return", t("port"), home, "sail");
            option("ledger", t("book"), book, "book");
          }
          goBack(walk);
          break;
        case "rescue": {
          const done = settled("rescue");
          describe(atom("Luma", done ? t("lantern") : t("lamps")), done ? t("found") :
            lights() === 3 ? t("riddle") : t("rescueHint"), done ? boost("power", 5) :
            atom(lights() === 3 ? report || t("sail") : t("lamps"), ratio(lights() === 3 ? beaconIndex() : lights(), 3)));
          if (done) option("ledger", t("book"), book, "book");
          else if (lights() !== 3) option("sail", t("sail"), () => change("map"), "sail");
          else for (const target of shores) {
            const lit = beacons.indexOf(target.id) < beaconIndex();
            option("signal-" + target.id, t(target.id), () => sendLight(target.id),
              lit ? "check" : "light", lit, chart[target.id]);
          }
          goBack(walk);
          break;
        }
        case "lamps": {
          const mask = extra.lamps[shores.indexOf(s)];
          describe(t("lamps"), mask === 7 ? t("solved") + " " + t(settled("rescue") ? "found" : "rescueHint") : t("flip"), t(room()));
          for (let i = 0; i < 3; i++) {
            const lit = !!(mask & (1 << i));
            const lamp = option("lamp" + i, t(lit ? "on" : "off"), () => flip(i), "light", mask === 7);
            lamp.setAttribute("aria-pressed", String(lit));
            lamp.setAttribute("aria-label", t("lamps") + " " + number(i + 1) + " · " + lamp.title);
          }
          goBack(walk);
          break;
        }
        case "fight": {
          const cue = signal();
          const hp = ratio(extra.fight.foe, enemyMax());
          const hint = hints ? (shell.dir === "rtl" ? "  ←  " : "  →  ") + t(actions[cue]) : "";
          describe(t(tells[cue]) + hint, report || t("tutorial"),
            atom(t(enemy()) + "  " + hp, room() === "deep" ? atom(t("phase"), number(phase())) : t(room())));
          actions.forEach((act, i) => option(act, t(act), () => order(i), act, !!fx));
          option("tea", atom(t("tea") + " +45", "×" + number(p.count("tea"))), drink, "tea", !!fx || full || !p.count("tea"));
          goBack(() => show("retreat"), t("retreat"));
          back.disabled = !!fx;
          break;
        }
        case "loss":
          describe(t("loss"), t("rescued"), report);
          option("retry", t("retry"), beginFight, "slash");
          option("return", t("port"), home, "sail");
          break;
        case "offer":
          describe(t(s.item), t("offer"), s.friend);
          option("ally", returnLabel(s), () => settle(s, "ally"), "person");
          option("sell", atom(t("trade"), "+" + coins(6)), () => settle(s, "sold"), "coins");
          goBack(walk);
          break;
        case "fate":
          describe(t("fate"), t("last"), atom(t("allies"), ratio(friends(), 3)));
          for (const end of endings) {
            const locked = end === "choir" && friends() !== 3;
            option(end, t(end), () => finish(end), locked ? "lock" : "bell", locked);
          }
          break;
        case "ending":
          describe(t(extra.ending), t(extra.ending + "End") + (settled("rescue") ? " " + t("found") : ""),
            atom(t("allies"), ratio(friends(), 3)));
          option("ledger", t("book"), book, "book");
          option("again", t("restart"), () => show("restart"), "sail");
          break;
      }
      if (page === "fight") {
        if (hints) shortcuts[signal()].classList.add("mainAction");
      } else if (!["offer", "fate", "lamps", "rescue"].includes(page)) {
        buttons.querySelector("button:not(:disabled):not([aria-pressed])")?.classList.add("mainAction");
      }
      panel.scrollTop = same ? scroll : 0;
      if (drawer || hud.inert || !document.hasFocus()) return;
      const target = same && focused ? Array.from(shell.querySelectorAll("button")).find(b =>
        b.dataset.action === focused && !b.disabled) : null;
      (target || shell).focus({ preventScroll: true });
    }


    function portable() {
      return JSON.stringify({ format: "genflick.kit.progress", version: 2, kitId: "quest",
        slots: [{ slot, value: p.pack(extra) }] });
    }
    function readPortable(raw) {
      if (!raw || raw.length > 32768) return null;
      try {
        const value = JSON.parse(raw);
        if (value?.format !== "genflick.kit.progress") return unpack(value);
        if (value.kitId !== "quest") return null;
        if (value.version === 1) return unpack(value.slots?.quest);
        if (value.version === 2 && Array.isArray(value.slots) &&
            value.slots.length === 1 && value.slots[0]?.slot === slot)
          return unpack(value.slots[0].value);
      } catch { return null; }
      return null;
    }
    function close() {
      drawer = null;
      imported = null;
      sheet.hidden = true;
      [stage, hud, panel].forEach(node => { node.inert = false; });
      const target = Array.from(shell.querySelectorAll("button")).find(b =>
        b.dataset.action === focusOrigin && !b.disabled && !sheet.contains(b));
      (target || shell).focus({ preventScroll: true });
      event("resume", { object: room() });
    }
    function show(which, preserve) {
      if (!drawer) {
        focusOrigin = document.activeElement?.dataset?.action;
        event("pause", { object: room() });
      }
      const previousScroll = sheet.firstElementChild?.scrollTop;
      drawer = which;
      [stage, hud, panel].forEach(node => { node.inert = true; });
      sheet.hidden = false;
      sheet.replaceChildren();
      sheet.setAttribute("aria-label", t(which));
      const card = make("div", sheet, "card");
      const row = make("div", card, "row");
      make("h2", row, "", t(which));
      const exit = button(row, "close", t("back"), close, "close", true);
      const note = text => make("p", card, "", text);
      const group = () => make("div", card, "stack");
      const headline = label => make("h3", card, "", label);
      if (which === "pause") {
        const tools = group();
        button(tools, "continue", t("continue"), close, "play").classList.add("mainAction");
        button(tools, "openBook", t("book"), () => show("book"), "book");
        for (const [key, active, toggle] of [
          ["mute", mute, () => { mute = !mute; drawHud(); }],
          ["reduce", reduced, () => { reduced = !reduced; }],
          ["guidance", hints, () => { hints = !hints; render(); }],
          ["contrast", high, () => { high = !high; shell.classList.toggle("high", high); }],
          ["larger", big, () => { big = !big; shell.classList.toggle("large", big); }]
        ]) {
          const b = button(tools, key, atom(t(key), t(active ? "on" : "off")), () => {
            toggle(); show("pause", key);
          });
          b.setAttribute("aria-pressed", String(active));
        }
        headline(t("progress"));
        card.append(saving);
        const saves = group();
        button(saves, "save", t("save"), () => protect ? show("overwrite") : persist());
        button(saves, "export", t("export"), () => show("export"));
        button(saves, "import", t("import"), () => show("import"));
        button(saves, "restart", t("restart"), () => show("restart"));
      } else if (which === "book") {
        note(t("welcome"));
        headline(atom(t("keepsakes"), ratio(count(), 3)) + "  ·  " + atom(t("allies"), ratio(friends(), 3)));
        for (const [idx, s] of shores.entries()) {
          const progress = ally(s) ? t("allies") : settled(s.id) ? t("sold") :
            cleared(s.id) ? t("decide") : t(s.guardian);
          headline(atom(t(s.id), s.friend));
          note(atom(t(s.item), progress) + (extra.lamps[idx] === 7 ? "  ·  " + t("lamps") + " ✓" : ""));
          if (state().visited.includes(s.id)) note(npcText(s));
        }
        headline(atom("Luma", ratio(lights(), 3)));
        note(t(settled("rescue") ? "found" : "rescueHint"));
        headline(t("power") + " " + number(strength()) + " · " + t("armor") + " " + number(armor()) +
          " · " + t("points") + " " + number(state().points));
        note([t("tea") + " × " + number(p.count("tea")),
          ...Object.values(state().equipment).map(t), ...shores.filter(s => p.count(s.item)).map(s => t(s.item))].join("  ·  "));
        if (p.count("tea") && extra.hp < health() && !fx && !extra.ending)
          button(card, "drink", t("tea") + " +45", () => { drink(); close(); }, "tea");
        headline(t("battle"));
        note(t("tutorial"));
        tells.forEach((cue, i) => note(t(cue) + (shell.dir === "rtl" ? "  ←  " : "  →  ") + t(actions[i])));
        note(t("controls"));
        button(card, "continue", t("continue"), close, "play");
      } else if (which === "export" || which === "import") {
        const reading = which === "import";
        note(t(reading ? "paste" : "copy"));
        const field = make("textarea", card);
        field.setAttribute("aria-label", t(which));
        field.dir = "ltr";
        field.maxLength = 32768;
        field.spellcheck = false;
        field.autocomplete = "off";
        field.readOnly = !reading;
        if (!reading) field.value = portable();
        const result = make("p", card);
        result.setAttribute("role", "alert");
        const groupNode = group();
        button(groupNode, "transfer", t(reading ? "import" : "select"), () => {
          if (!reading) { field.focus(); field.select(); return; }
          imported = readPortable(field.value);
          if (imported) show("overwrite");
          else { result.textContent = t("invalid"); field.focus(); }
        });
        button(groupNode, "cancel", t("back"), () => show("pause"));
      } else {
        const retreat = which === "retreat";
        note(t(retreat ? "withdraw" : "replace"));
        if (imported) note(atom(t(imported.p.state.room), ratio(
          shores.filter(s => imported.p.state.quests[s.id] === "done").length, 3)));
        const controls = group();
        button(controls, "cancel", t("back"), close);
        button(controls, "confirm", t(which), () => {
          const candidate = imported;
          close();
          if (retreat) { travel("port"); return; }
          protect = false;
          if (which === "restart") {
            resume({ p: newCampaign(), extra: fresh() });
            event("restart", { object: "port" });
          } else if (candidate) {
            resume(candidate);
            event("resume", { object: room(), reason: "import" });
          }
          checkpoint(candidate ? "import" : which);
        });
      }
      const keep = preserve && Array.from(card.querySelectorAll("button")).find(b => b.dataset.action === preserve);
      if (keep) card.scrollTop = previousScroll;
      (keep || card.querySelector("textarea") || exit).focus({ preventScroll: true });
    }
    function keydown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || page === "boot" || e.defaultPrevented || ctx.paused ||
          (e.target instanceof Element && e.target !== document.body && !shell.contains(e.target))) return;
      const code = e.code;
      if (drawer) {
        if (code === "Escape" || (code === "KeyP" && !sheet.querySelector("textarea"))) {
          e.preventDefault();
          if (!e.repeat) close();
        } else if (code === "Tab") {
          const items = [...sheet.querySelectorAll("button:not(:disabled),textarea")];
          const first = items[0], last = items[items.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
        return;
      }
      const trigger = command => {
        e.preventDefault();
        if (!e.repeat) command();
      };
      const digit = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(code);
      if (digit >= 0) trigger(() => shortcuts[digit]?.click());
      else if (code === "Enter" || code === "Space") {
        const focused = document.activeElement;
        trigger(() => (focused?.tagName === "BUTTON" && shell.contains(focused) ?
          focused : shortcuts.find(b => !b.disabled))?.click());
      } else if (code === "ArrowLeft" || code === "ArrowRight") {
        if (page === "walk") {
          const direction = code === "ArrowRight" ? 1 : -1;
          const spots = shortcuts.filter(b => b.dataset.pier)
            .sort((a, b) => direction * (Number(a.dataset.pier) - Number(b.dataset.pier)));
          const from = Number(document.activeElement?.dataset?.pier ?? destination);
          const spot = spots.find(b => direction * (Number(b.dataset.pier) - from) > .01) || spots[0];
          if (spot) {
            trigger(() => {
              approach(Number(spot.dataset.pier));
              spot.focus();
            });
            return;
          }
        }
        const items = [...buttons.querySelectorAll("button:not(:disabled)")];
        const i = items.indexOf(document.activeElement);
        const delta = (code === "ArrowRight") === (shell.dir === "ltr") ? 1 : -1;
        trigger(() => items[i === -1 ? 0 : (i + delta + items.length) % items.length]?.focus());
      } else if (code === "KeyJ") trigger(() => show("book"));
      else if (code === "KeyM") trigger(() => hud.querySelector('[data-action="sound"]').click());
      else if (code === "Escape" && back && !back.disabled) trigger(() => back.click());
      else if (code === "KeyP" || code === "Escape") trigger(() => show("pause"));
    }
    function visibility() {
      if (document.hidden && page !== "boot" && !drawer) show("pause");
    }
    // Hit the landmark itself, its floating marker or the labeled action below it.
    // A tap on unoccupied planks moves the courier without committing a decision.
    canvas.addEventListener("click", e => {
      if (page !== "walk" || drawer || ctx.paused) return;
      const x = e.offsetX / canvas.clientWidth;
      const y = e.offsetY / canvas.clientHeight;
      const spot = shortcuts.find(b => b.dataset.pier && Math.abs(x - Number(b.dataset.pier)) < .11);
      if (spot && y >= .42 && y <= .81) spot.click();
      else if (y >= .56) moveTo(clamp(x, .05, .95));
    });
    function syncMotion(event) { reduced = !!event.detail.reducedMotion; }
    const observer = new ResizeObserver(() => paint(elapsed));
    observer.observe(stage);
    window.addEventListener("keydown", keydown);
    window.addEventListener("genflickkitmotion", syncMotion);
    document.addEventListener("visibilitychange", visibility);
    function loop(now) {
      const dt = clamp(now - (lastFrame || now), 0, 75) / 1000;
      lastFrame = now;
      if (!alive) return;
      if (!drawer) {
        elapsed += dt;
        pos += reduced ? destination - pos : clamp(destination - pos, -dt * .85, dt * .85);
        if (Math.abs(destination - pos) < .001) facing = arrival;
        if (fx) {
          fx.time = Math.min(5, fx.time + dt * 60);
          while (fx && fx.time >= 1) { fx.time--; advance(); }
        }
        if (now - paintTime >= (fx ? 0 : reduced ? 200 : 30)) {
          paintTime = now;
          paint(elapsed);
        }
      }
      frame = requestAnimationFrame(loop);
    }
    drawHud();
    describe(t("title"), t("loading"));
    sheet.hidden = true;
    hud.inert = true;
    void boot().then(() => { hud.inert = false; });
    frame = requestAnimationFrame(loop);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("genflickkitmotion", syncMotion);
      document.removeEventListener("visibilitychange", visibility);
      if (audio) void audio.close().catch(() => {});
      shell.remove();
    };


    // Hand-drawn silhouettes in local coordinates. The boardwalk is the contact plane.
    function paint(time) {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      const dpi = Math.min(devicePixelRatio || 1, 2, 2350 / w, 1536 / h);
      const width = Math.round(w * dpi), height = Math.round(h * dpi);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      g.setTransform(dpi, 0, 0, dpi, 0, 0);
      g.lineJoin = "round";
      g.lineCap = "round";
      const { sin, cos, PI } = Math;
      const { ink, gold, cream, tide } = colors;
      const k = reduced ? 0 : time, fight = !!extra.fight, ending = extra.ending;
      const place = ending === "ring" ? "deep" : ending ? "port" : room();
      const palette = {
        port: ["#527ba1", "#ffc697", "#ff9062", "#be6559", "#5d5366", "#416879", "#143953"],
        reef: ["#267699", "#acdcd3", "#ffe7ab", "#52919a", "#346481", "#3aadb1", "#124164"],
        grove: ["#7d6b9a", "#ffb6a9", "#f68c9d", "#b25d83", "#544f7c", "#677694", "#243957"],
        kiln: ["#443c68", "#d76655", "#ffab54", "#914156", "#472e4c", "#993c3d", "#312039"],
        deep: ["#12152e", "#31578a", "#60a8c1", "#35487c", "#1b3158", "#246985", "#111c3b"]
      }[place];
      const horizon = h * .56, floor = h * .8, unit = Math.min(w / 760, h / 360);
      const heroUnit = Math.min(w / 525, h / 280);
      const spin = k * 1.7;
      const noise = i => {
        const x = sin((i + (state().seed % 1537)) * 437.7567 + 34.6) * 12532.39;
        return x - Math.floor(x);
      };
      function rect(x, y, a, b, fill) {
        g.fillStyle = fill;
        g.fillRect(x, y, a, b);
      }
      function shape(path, fill, stroke, weight = 1) {
        const pth = new Path2D(path);
        if (fill) { g.fillStyle = fill; g.fill(pth); }
        if (stroke) { g.strokeStyle = stroke; g.lineWidth = weight; g.stroke(pth); }
      }
      function line(points, color, weight = 1, fill) {
        g.beginPath();
        for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
        if (fill) { g.fillStyle = fill; g.fill(); }
        if (color) { g.strokeStyle = color; g.lineWidth = weight; g.stroke(); }
      }
      function oval(x, y, rx, ry, fill, angle = 0) {
        g.fillStyle = fill;
        g.beginPath(); g.ellipse(x, y, rx, ry, angle, 0, PI * 2); g.fill();
      }
      function inset(x, y, scale, flip, fn) {
        g.save(); g.translate(x, y); g.scale(scale * flip, scale); fn(); g.restore();
      }
      function gradient(a, b, stops) {
        const grad = g.createLinearGradient(0, a, 0, b);
        stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), c));
        return grad;
      }
      function haze(x, y, radius, color) {
        const grad = g.createRadialGradient(x, y, 0, x, y, radius);
        grad.addColorStop(0, color);
        grad.addColorStop(1, color.slice(0, 7) + "00");
        rect(x - radius, y - radius, 2 * radius, 2 * radius, grad);
      }
      const dark = place === "deep", sunX = w * (fight ? .51 : .665), sunY = h * .314;
      const sun = Math.min(h * .176, w * .155);
      rect(0, 0, w, horizon + 1, gradient(0, horizon, palette.slice(0, 3)));
      haze(sunX, sunY, sun * 2.55, dark ? "#8cf6ff7d" : "#ffde749f");
      oval(sunX, sunY, sun, sun, dark ? "#b0ede9" : "#fff0bf");
      if (dark) oval(sunX + sun * .3, sunY - sun * .2, sun * .88, sun * .88, "#305780");
      for (let i = 0; i < 41; i++) {
        const x = ((noise(i) * 1.42 + k * .003 * (1 + i % 3)) % 1.42 - .21) * w;
        const y = (.08 + noise(i + 47) * .42) * h;
        oval(x, y, w * (.02 + noise(i + 342) * .13), noise(i * 5) * h * .009, dark ? "#8bcde222" : "#ffe4bc5a");
      }
      for (let i = 0; i < 27; i++) {
        const x = w * noise(435 + i), y = h * noise(242 + i) * .36;
        const r = .36 + .26 * sin(2 * k + i);
        oval(x, y, 1.2 * r, 2.6 * r, "#fff9de");
      }
      // Mountain ridges and lighthouse, then compact reflected streaks.
      for (let row = 0; row < 2; row++) {
        const c = palette[3 + row];
        for (let i = -1; i <= 12; i++) {
          const x = w * (i / 11 + row * .034);
          const r = h * (.13 + noise(60 * row + i) * .25) * (.24 + Math.abs(x / w - .57) * 1.7) * (row ? .62 : 1);
          const a = w / 6;
          line([x-a, horizon, x-.38*a, horizon-.59*r, x-.24*a, horizon-.55*r, x, horizon-r,
            x+.14*a, horizon-.85*r, x+.5*a, horizon-.32*r, x+.85*a, horizon, x-a, horizon], null, 0, c);
        }
      }
      inset(w * .596, horizon, unit * .67, 1, () => {
        shape("M-65 0l35-16 28-5 17 5L62 0M-12-16l6-77H6l7 77", palette[4]);
        rect(-10, -101, 20, 17, ink);
        rect(-7, -99, 14, 10, gold);
        shape("M-13-100L0-115 13-100", ink);
        rect(-1, -123, 2, 10, ink);
        haze(1, -96, 30, "#ffeb9cd4");
      });
      rect(0, horizon, w, h - horizon, gradient(horizon, h, palette.slice(5)));
      for (let i = 0; i < 191; i++) {
        const pY = noise(i + 123);
        const ww = (.004 + noise(i + 780) * .071) * w, y = horizon + pY * (h - horizon);
        const x = noise(i + 340) * w + sin(spin * .56 + i) * ww * .28;
        rect(x, y, ww, .5 + pY * 2, Math.abs(x - sunX) < sun * (.34 + noise(i)) ?
          dark ? "#98ebeb8f" : "#ffd68cb3" : i % 2 ? "#9adbd839" : "#132c493b");
      }
      for (let i = 0; i < 6; i++) {
        const x = ((.33 + .037 * i + k * .018) % 1.25 - .13) * w;
        const y = (.18 + .024 * i + .04 * sin(i * 8 + k * .4)) * h;
        const dy = sin(k * 3.5 + i * .7) * 3.5;
        inset(x, y, unit * (.65 + noise(i) * .5), 1, () => {
          line([-10, dy, -6, -2, 0, 2, 4, -2, 9, dy - 1], ink, 1.75);
        });
      }
      function lamp(x, y, on = true) {
        if (on) haze(x, y, 29, "#ffab43a6");
        rect(x - 6, y - 9, 12, 18, ink);
        rect(x - 8, y - 9, 16, 3, ink);
        rect(x - 4, y - 5, 8, 10, on ? gold : "#466077");
        if (on) rect(x - 2, y - 4, 3, 7, "#ffffdc");
        rect(x - 4, y + 8, 8, 2, "#c57744");
      }
      if (page === "map" || (page === "rescue" && lights() === 3 && !settled("rescue"))) {
        // A nautical chart uses the same normalized coordinates as the real travel buttons.
        const radio = page === "rescue";
        rect(0, 0, w, h, gradient(0, h, ["#22516a","#143e58","#112940"]));
        for (let i = 0; i < 20; i++) {
          const x = w * i / 19, y = h * i / 12;
          line([x,0,x,h], "#87dcd41a"); line([0,y,w,y], "#87dcd41a");
        }
        for (let j = 0; j < 48; j++) {
          const x = noise(j+31) * w + sin(spin+j)*4, y = noise(j+116) * h;
          inset(x, y, unit, 1, () => shape("M-16 0q4 7 8 0q4 7 8 0q4 7 8 0", null, "#97dbc75a", 1.4));
        }
        const route = radio ? beacons.slice(0, beaconIndex()) : islands.slice(1);
        for (const [i, dest] of route.entries()) {
          const [u, v] = chart[radio && i ? route[i-1] : "port"];
          const [x, y] = chart[dest];
          const active = radio || (dest === "deep" ? count() === 3 : !settled(dest));
          g.save(); g.lineWidth = active ? 2 : 1;
          g.setLineDash([6,7]); g.lineDashOffset = -k * 10;
          g.strokeStyle = active ? "#ffe7a6bd" : "#acddd88a";
          g.beginPath(); g.moveTo(w*u, h*v);
          g.quadraticCurveTo((u+x)*w*.5 + 21*unit,(v+y)*h*.5+58*unit,x*w,y*h);
          g.stroke(); g.restore();
        }
        for (const [i, id] of islands.entries()) {
          const [u,v] = chart[id];
          if (id === "deep" && radio) continue;
          inset(w*u, h*v, Math.min(w/630,h/305), 1, () => {
            const fill = ["#f2be77","#5cd4be","#f38f9b","#eb7055","#78a6d9"][i];
            haze(0,4,83,fill+"44");
            for (let j = 2; j >= 0; j--) {
              const vertices = [];
              for (let v = 0; v < 26; v++) {
                const r = .77 + .37 * noise(i*26+v);
                const rad = v*PI/13;
                vertices.push(r*(53+j*12)*cos(rad), r*(30+j*10)*sin(rad));
              }
              line([...vertices, vertices[0],vertices[1]], fill+(j ? "72" : "ff"), 1.7, j ? null : fill+"98");
            }
            if (id === "port") inset(0, 12, .55 / unit, 1, () => ferry(0, 0));
            else if (id === "grove") tree(34,3,.29,true);
            else if (id === "kiln") house(32,8,.31,1);
            else if (id === "reef") shape("M-53 6L-41-26-36-10-25-35-15 5Z", tide);
            else shape("M-53 0Q-40-30-20 0T45 5", null, "#d9faf8", 3);
            if (shores.some(s => s.id === id)) {
              const lit = extra.lamps[i-1] === 7;
              lamp(-38, -13, lit);
            }
          });
        }
        return;
      }
      function house(x, y, size, type) {
        inset(x, y, size, type === 1 ? -1 : 1, () => {
          const red = type === 1 ? "#983e38" : "#235169";
          const roof = type === 1 ? "#e16a3d" : "#488788";
          rect(-37, -93, 17, 52, "#652e31"); rect(-41, -93, 24, 6, ink);
          for (let n = 0; n < 5; n++) {
            const a = (k * 17 + 14 * n) % 70;
            oval(-30 - a * .45 + sin(a / 11) * 5, -96 - a, 5 + a * .16, 6 + a * .08, "#ffe6c134");
          }
          rect(-55, -66, 105, 72, "#925242");
          rect(-49, -60, 90, 62, "#fec27f");
          shape("M-53-59L-4-115 48-61Z", "#f8a75e");
          for (let n = -49; n <= 40; n += 11) rect(n, -59, 2, 58, "#b16445");
          rect(-51, -56, 92, 10, "#be6947");
          rect(-48, -45, 96, 10, ink);
          shape("M-70-51L-18-117 6-122 61-56 45-54-1-100-39-55Z", red, ink, 5);
          shape("M-69-62Q-48-70-17-124L8-129Q45-70 66-66L64-58Q41-56 2-117L-14-114Q-40-61-69-56Z", roof);
          shape("M-67-64Q-48-71-17-124L7-129Q54-63 65-68", null, "#ffbf73", 3);
          oval(-2, -74, 11, 11, ink);
          oval(-2, -74, 8, 8, gold);
          line([-2,-82,-2,-66], red, 2); line([-10,-74,6,-74], red, 2);
          rect(-18, -46, 30, 51, ink);
          rect(-15, -42, 21, 42, "#473039");
          for (const x0 of [-41, 16]) {
            rect(x0, -34, 20, 25, ink);
            rect(x0 + 3, -31, 14, 19, "#ffe187");
            rect(x0 + 9, -31, 2, 21, "#653839");
          }
          rect(-57, -53, 110, 7, ink);
          for (let i = 0; i < 9; i++)
            rect(i * 12 - 56, -50, 12, 10 + (i % 2) * 3, i % 2 ? cream : roof);
          rect(40, -54, 7, 60, ink);
          rect(-53, -54, 7, 60, ink);
          line([45,-44,65,-44,65,-31], ink, 3);
          lamp(65, -26);
        });
      }
      function ferry(x, y) {
        inset(x, y + Math.sin(spin) * 2, unit, 1, () => {
          line([-89, -23, 9, -176, 87, -27], ink, 2);
          rect(6, -194, 5, 184, ink);
          shape("M8-190q-17 2-48-6l13 13-15 8q28 1 50 0", "#eb5940");
          shape("M0-163Q-71-116-78-49L0-59Z", "#ffe0a5", "#bd7349", 2);
          shape("M17-156L16-50 78-42Q66-105 17-156Z", "#ba4639", ink, 2);
          shape("M21-144L22-56 70-50Q62-96 21-144Z", "#e36f42");
          if (emblem.naturalWidth) g.drawImage(emblem, -55, -113, 51, 51);
          else line([-28,-106,-10,-88,-28,-70,-46,-88,-28,-106], "#aa443c", 5);
          shape("M-103-37Q-21-18 105-38L69-4Q1 9-74-6Z", ink);
          shape("M-96-31Q-7-13 94-32L83-23Q15-9-86-23Z", "#e7733d");
          for (let j = -3; j <= 3; j++) oval(j * 18, -11, 3, 3, gold);
          lamp(82, -42);
        });
      }
      function tree(x, y, r, fruit) {
        inset(x, y, r, 1, () => {
          shape("M-36 0Q-3-18-6-61L-52-96-8-76-26-146 7-94 39-131 17-80Q24-57 9-31L31 0Z", "#322a42");
          for (let i = 0; i < 29; i++) {
            const x0 = 131 * noise(20 + i) - 66, y0 = -102 - 47 * noise(80 + i) + .25 * Math.abs(x0);
            oval(x0, y0, 16 + 10 * noise(i), 9 + noise(i + 2) * 14, fruit ? ["#78275a","#bf4464","#f98a78"][i % 3] : "#234352", -.3);
            if (i % 4 === 0) oval(x0 + 5, y0 + 18, 4, 5, gold);
          }
        });
      }
      if (place === "port") {
        house(w * .13, floor, unit * 1.26, 0);
        house(w * .41, floor, unit * 1.12, 1);
        ferry(w * .8, floor - unit * 8);
        inset(w * .13, floor, unit, 1, () => {
          shape("M25-170Q137-103 219-150", null, ink, 1.8);
          for (let j = 0; j < 9; j++) {
            const x = 35 + j * 21, y = -170 + 130 * (j + .5) / 10 - 112 * ((j + .5) / 10) ** 2;
            line([x-6,y,x+6,y,x+2,y+15], null, 0, [gold, "#e74d3c", tide][j % 3]);
          }
        });
      } else if (place === "grove") {
        tree(w * .03, floor, unit * 1.33, true);
        tree(w * .92, floor, unit * 1.45, true);
        tree(w * .28, floor, unit * .84, true);
      } else if (place === "kiln") {
        for (const i of [0, 1, 2, 3]) {
          const x = w * [.03, .24, .34, .92][i];
          inset(x, floor, unit * [1.4, .8, 1, 1.26][i], 1, () => {
            shape("M-53 0Q-55-68-19-95L-13-168 12-168 18-96Q48-69 50 0Z", "#35283d");
            rect(-17, -174, 34, 8, "#682c39");
            for (let a = 0; a < 3; a++) rect(-14 + a * 11, -94, 6, 24, "#eb673d");
            oval(0, -10, 26, 40, "#ef5c2e"); oval(0, -4, 19, 32, gold);
            haze(0, -24, 69, "#ff7735b1");
          });
        }
      } else if (place === "reef") {
        inset(w * .22, floor, unit, 1, () => {
          shape("M-119 0L-135-108-159-152-121-132-117-181-89-152-90-76-44-111-51-160-34-144-18-105-74-44-12 0", "#285269");
          shape("M-42-4Q-66-69-54-94L-47-77-24-98-31-72-48-56-28-42-16-67-2-73-18-25 23-3", "#f78664");
        });
        house(w * .91, floor, unit * .85, 0);
      } else {
        for (const x of [.05, .18, .9, .98]) inset(w * x, floor, unit, 1, () => {
          const ht = 123 + 96 * noise(x);
          rect(-16, -ht, 32, ht, "#142440"); rect(-18, -ht, 36, 5, tide);
          rect(-6, 10 - ht, 3, ht, "#263e5f");
          lamp(0, -ht - 9);
        });
      }
      if (fight) rect(0, 0, w, h, "#15173748");
      // Pier with iron pins, uneven ends, pilings and reflected hanging lights.
      rect(0, floor, w, 19 * unit, "#192435");
      for (let i = 0; i < 34; i++) {
        const x = i * w / 33, r = w / 33;
        if (i % 4 === 1) {
          rect(x, floor + 8 * unit, r * .6, h, ink);
          rect(x + 2, floor + unit * 20, r * .13, h, "#305164");
          line([x, floor + 55 * unit, x + r * 2, floor + 11 * unit], ink, 7 * unit);
        }
        rect(x, floor, r - 1, unit * (5 + noise(i) * 4), i % 2 ? "#aa5c3c" : "#8f4936");
        rect(x, floor, r - 1, unit * 2, gold);
        if (i % 4 === 3) inset(x, floor + unit * 30, unit * .65, 1, () => lamp(0, 0));
      }
      const island = shore();
      if (island && !fight) {
        const mask = extra.lamps[shores.indexOf(island)];
        inset(w * .16, floor, unit * 1.15, 1, () => {
          rect(-37, -68, 6, 68, ink); rect(31, -68, 6, 68, ink);
          rect(-45, -66, 90, 6, ink); rect(-40, -70, 80, 4, "#aa443c");
          for (let i = 0; i < 3; i++) {
            rect((i - 1) * 23, -62, 1, 22, ink);
            lamp((i - 1) * 23, -36, !!(mask & (1 << i)));
          }
        });
      }


      const active = id => fx?.world.get(id);
      const lunge = f => !f || reduced ? 0 : f.phase === "active" ? 1 :
        f.phase === "startup" ? -.12 + .4 * f.progress : f.phase === "recovery" ? (1 - f.progress) * 1.3 : 0;
      function courier(x, y, scale, name, direction) {
        const me = name === "hero", f = me && active("hero");
        const moving = me && !fight && Math.abs(pos - destination) > .001;
        const bounce = moving ? sin(k * 18) : 0;
        const coat = { hero: "#ea4938", Ira: "#ffd88d", Nao: "#408fa3", Mio: "#dd85a7", Pell: "#51b8a7", Sola: "#ef853a", Luma: "#a5ecfa" }[name];
        inset(x, y, scale, direction, () => {
          oval(0, 1, 22, 4, "#0b172aa6");
          line([-5,-24,-8+bounce*9,-4,-3+bounce*9,-3], ink, 7);
          line([5,-25,9-bounce*9,-4,15-bounce*9,-3], ink, 7);
          g.translate(0, -Math.abs(bounce) * 4 + sin(spin * 1.4 + (me ? 1 : 0)) * 1.1);
          g.rotate((f?.phase === "stun" && !reduced ? -.24 : 0) + (moving ? .09 : 0));
          if (me) {
            const wing = p.count("cloak") ? "#67d6c7" : "#ce3630";
            line([-9,-49,-42,-41+sin(spin*2)*6,-58,-46+sin(spin*2)*9,-50,-35,-59,-31,-34,-30,-8,-40], null, 0, wing);
          }
          shape("M-19-17Q-14-45-8-49H10L18-17Z", coat, ink, 3);
          shape("M-9-43L-5-23 12-17H-17Z", "#19233982");
          rect(-13,-32,26,5,ink); rect(-1,-32,6,5,gold);
          oval(0, -59, 16, 17, ink);
          oval(4,-56,11,11,["Mio","Ira","hero"].includes(name) ? "#efab77" : "#b2654e");
          oval(10,-58,1.75,2.75,ink);
          if (me) {
            shape("M-15-48Q-31-68-8-83L14-77 21-61Q4-70-8-55L-8-48Z", coat, ink, 2);
            shape("M-16-48L13-50 11-41-6-40Z", "#ffaa49");
            shape("M-16-70L-7-82 13-76", null, "#ff9b58", 3);
          } else if (name === "Pell" || name === "Ira") {
            shape("M-26-63L-7-78 9-76 25-65Z", coat, ink, 2);
            line([-25,-63,22,-65], ink, 3);
          } else {
            oval(-7,-70,11,11,ink);
            shape("M-14-66Q-4-80 17-65L13-60 4-62-9-55Z", name === "Nao" ? "#aabdc3" : ink);
            line([-14,-63,13,-66],coat,5);
          }
          if (me) {
            const armed = p.count("blade") > 0;
            g.save();
            g.translate(12, -35);
            g.rotate(!fight ? 2.47 : f?.guard ? -.12 : f?.phase === "startup" ? -.38 :
              f?.phase === "active" ? 1.52 : f?.phase === "recovery" ? 1.7 : .67);
            shape("M-4-6L-3-39 0-50 5-40 4-6Z", armed ? gold : "#ddfcff", ink, 2);
            rect(-7,-8,16,4, armed ? tide : "#b7794e");
            oval(0,0,5,5,cream);
            g.restore();
            if (f?.guard) {
              shape("M15-59L37-57Q45-31 20-19Q9-39 15-59", "#358da6", tide, 3);
              line([24,-51,28,-42,23,-33,19,-42,24,-51], gold, 2);
            }
            if (settled("rescue")) inset(-12,-28,.61,1,() => lamp(0,0));
          }
          if (f?.flash && !reduced) haze(0, -45, 49, "#fffcebde");
        });
      }
      function creature(x, y, scale, id) {
        const f = active("foe"), wave = sin(k * 3);
        inset(x, y, scale, 1, () => {
          oval(0, -4, 49, 5, "#11172b75");
          g.translate(0, -60 + wave * 4);
          if (f?.phase === "stun" && !reduced) g.rotate(.21);
          const deep = id === "whale", shell = id === "crab", moth = id === "moth";
          const c = deep ? "#395795" : shell ? "#ad3638" : moth ? "#ab4477" : "#27729a";
          if (deep) {
            shape("M-93 0Q-73-65 2-36T87-36Q72-73 109-89Q126-58 106-40Q135-53 153-27Q124 0 93-18Q65 31-24 44Q-79 42-93 0Z", c, ink, 4);
            shape("M-90 8Q-47 32 23 16T90-21Q32 58-55 39Z", "#74c6c6");
            shape("M-68-23Q-86-44-67-69Q-72-47-41-40L-33-59-22-38", gold, ink, 3);
            shape("M4 5Q-1 48-43 70Q15 71 36 4", "#477fa9", ink, 3);
            for (let j = 0; j < 4; j++) {
              const u = j * 9;
              line([-80+u,19,-62+u,33,-44+u,39], "#305e81", 2);
            }
            inset(-46, 48, .87, 1, () => {
              g.rotate(wave * .14);
              shape("M0-9V7M-25 43Q-17 32-16 18Q0-6 16 18Q17 32 25 43Z", gold, ink, 3);
              oval(0,43,25,5,ink); oval(0,48,6,6,gold);
              haze(0,24,40,"#ffba4477");
            });
          } else if (shell) {
            for (const sign of [-1, 1]) inset(0, 0, 1, sign, () => {
              for (let j = 0; j < 3; j++) line([18,9,44+j*9,12+j*5,36+j*6,51+j*3], ink, 7);
              g.rotate(wave * .06);
              shape("M23 8Q84 22 86-47L63-31 51-59Q26-33 52-12L19-2Z", "#ec5841", ink, 4);
            });
            shape("M-44 11Q-52-26-25-44L0-33 23-49Q53-9 42 13L6 32Z", c, ink, 4);
            shape("M-37-8L-25-39-6-27 22-44 37-17", null, gold, 3);
          } else {
            for (const sign of [-1,1]) inset(0, 0, 1, sign, () => {
              g.rotate(wave * (moth ? .36 : .14));
              shape(moth ? "M6 7Q9-51 84-64Q82 2 46 11Q64 53 26 51L3 15Z" :
                "M-15-6Q37-19 87-63Q81 6 23 19L0 18Z", c, ink, 4);
              shape("M11-4L66-40Q52-8 11 5Z", moth ? gold : tide);
              if (moth) oval(33,23,9,12,"#ec9279");
            });
            shape("M-25 4Q-10-31 22-20L31 9Q7 43-19 23Z", ink);
            shape(moth ? "M-8-13l-16-38M7-11L22-46" : "M14 11Q69 57 92 25", null, ink, 4);
          }
          const x0 = deep ? -58 : -10;
          oval(x0, -3, 11, 11, ink); oval(x0-1, -3, 6, 6, gold); oval(x0-3,-4,2.5,4,ink);
          if (f?.guard) shape("M-55-46Q-98 3-54 43", null, gold, 7);
          if (f?.flash && !reduced) haze(-10, 0, 87, "#fff8d9ee");
        });
      }
      if (fight || dark) {
        const distance = Math.min(w * .39, h * .85);
        const heroX = w / 2 - distance * .5 + lunge(active("hero")) * distance * .42;
        const foeX = w / 2 + distance * .46 - lunge(active("foe")) * distance * .35;
        const scale = Math.min(w / 480, h / 280);
        if (dark || fight) {
          creature(fight ? foeX : w * .69, floor - scale * (dark ? 48 : 3),
            scale * (dark ? .86 : 1), enemy());
        }
        courier(fight ? heroX : w * .28, floor, scale * 1.27, "hero", 1);
        if (fight) {
          for (const [id, x, hp, max] of [["hero", w*.26, extra.hp, health()], ["foe", w*.74, extra.fight.foe, enemyMax()]]) {
            const value = active(id)?.hp ?? hp;
            rect(x - .155*w - 2, .1*h - 2, .31*w + 4, 11, ink);
            rect(x - .155*w, .1*h, .31*w * value / max, 7, id === "hero" ? tide : "#ff9c66");
          }
          if (fx && !reduced) for (const particle of fx.particles) {
            const age = (fx.world.tick - particle.at) / 18;
            if (age > 1) continue;
            inset(particle.target === "hero" ? heroX : foeX - scale * 35, floor - scale * 57, scale, 1, () => {
              for (let i = 0; i < 13; i++) {
                const a = i * 2.4, r = (20 + noise(i) * 42) * age;
                line([r*cos(a), r*sin(a), (r+20*(1-age))*cos(a), (r+20*(1-age))*sin(a)], i%2 ? gold : cream, 3);
              }
            });
          }
        }
      } else {
        if (place === "port") {
          courier(.17*w, floor, unit * .84, "Nao", 1);
          courier(.475*w, floor, unit * .9, "Ira", -1);
          shores.forEach((s, i) => {
            if (ally(s)) courier((.555 + i * .063)*w, floor, unit * .78, s.friend, -1);
          });
          if (settled("rescue")) courier(.739*w, floor, unit * .72, "Luma", -1);
        } else if (island) {
          courier(.49*w, floor, heroUnit * .84, island.friend, pos < .49 ? -1 : 1);
          if (!cleared(place)) creature(.8*w, floor, unit, enemy());
          else if (ally(island)) ferry(.8*w, floor);
          else inset(.8*w, floor, unit, 1, () => {
            rect(-7,-79,14,79,ink); lamp(0,-85,!settled(place));
          });
        }
        courier(pos*w, floor, heroUnit, "hero", facing);
      }
      for (let i = 0; i < (ending === "choir" ? 80 : 26); i++) {
        const x = w * ((noise(18+i) + k * .012) % 1);
        const y = (.88 - ((noise(i+97) + k * .037) % 1) * .79) * h;
        const rad = .6 + .85 * (1 + sin(2*k+i));
        if (ending === "choir") inset(x, y, unit * .55, 1, () => lamp(0,0));
        else oval(x, y, rad, rad * 1.3, "#fff8c6c5");
      }
      rect(0, floor + 5, w, h - floor, gradient(floor, h, ["#101e3400", "#101e3470"]));
    }
  };


  const theme = `
    .bell{--bg:#101e31;--fg:#fff3d9;--muted:#bedaeb;--accent:#ffcd80;--action:#1d344c;
      --size:clamp(15px,1.3vw,19px);position:relative;isolation:isolate;display:grid;width:100%;height:100%;
      grid-template-rows:auto minmax(0,1fr) auto auto;overflow:hidden;color:var(--fg);background:var(--bg);
      font:var(--size)/1.4 system-ui,sans-serif;outline:0;touch-action:manipulation;color-scheme:dark}
    .bell *{box-sizing:border-box}
    .bell.high{--bg:#030612;--fg:white;--accent:#ffe66f;--muted:white;--action:#12273a}
    .bell.large{--size:clamp(19px,1.8vw,25px)}
    .bell [hidden]{display:none!important}
    .bell header,.bell .row,.bell .stat,.bell .location{display:flex;align-items:center;gap:.4em}
    .bell header{padding:5px clamp(6px,2.7vw,52px);gap:clamp(3px,.8vw,14px);border-bottom:1px solid #ffe1a547}
    .bell .location{margin-inline-end:auto;font:700 1.15em/1.1 Georgia,serif;min-width:0;overflow-wrap:anywhere}
    .bell .location svg{color:var(--accent)}
    .bell footer{display:flex;align-items:center;justify-content:center;gap:clamp(16px,4vw,58px);color:var(--muted);
      height:38px;background:#0d1a2b;border-top:1px solid #8ab2ca26;font-size:.86em}
    .bell footer svg{color:var(--accent)}
    .bell .stat{font-size:.9em;font-variant-numeric:tabular-nums;white-space:nowrap}
    .bell .life svg{color:#ff907b;fill:#ff907b}
    .bell .coins svg{color:var(--accent)}
    .bell svg{display:block;width:1.3em;height:1.3em;stroke:currentColor;stroke-width:1.9;fill:none;stroke-linecap:round;stroke-linejoin:round;flex:none}
    .bell .stage{position:relative;overflow:hidden;min-height:0}
    .bell canvas,.bell .pins{position:absolute;inset:0;width:100%;height:100%}
    .bell .pins{pointer-events:none}
    .bell button,.bell textarea{font:inherit;color:inherit}
    .bell button{position:relative;cursor:pointer;min-height:46px;min-width:0;display:flex;align-items:center;
      justify-content:center;padding:.69em .85em;gap:.56em;font-size:.91em;line-height:1.22;font-weight:660;
      overflow-wrap:anywhere;border:1px solid #98bad12e;border-radius:11px;background:var(--action);box-shadow:inset 0 1px #ffffff0d}
    .bell button span{min-width:0}
    .bell button.compact{border-color:transparent;background:none;box-shadow:none;width:44px;height:44px;min-height:44px;flex:none;padding:0;font-size:1em}
    .bell button.mainAction,.bell button[aria-pressed=true]{background:var(--accent);color:#182437}
    .bell button.secondary{background:none;border-color:transparent;color:var(--muted);box-shadow:none}
    .bell button:disabled{cursor:default;background:#192939;color:#a6b6c5}
    .bell .pins button{pointer-events:auto;position:absolute;top:23%;transform:translate(-50%,-50%);
      border-radius:50%;color:var(--accent);background:#112338ee;border:2px solid var(--accent);box-shadow:0 3px 8px #06132173}
    .bell .pins button:after{content:"";position:absolute;top:100%;border:6px solid transparent;border-top:9px solid var(--accent)}
    .bell .pins .chartName{position:absolute;top:calc(100% + 8px);font-size:.81em;white-space:normal;
      width:max-content;max-width:25vw;background:#102234f5;border-radius:6px;padding:3px 7px;color:#fff3d9}
    .bell .pins button:disabled{color:#bdccdf;border-color:#bdccdf}
    .bell button:focus-visible,.bell textarea:focus-visible{outline:3px solid #79ecf4;outline-offset:2px;z-index:1}
    .bell button:active:not(:disabled){filter:brightness(.88)}
    @media (hover:hover){.bell button:hover:not(:disabled){border-color:var(--accent);filter:brightness(1.14)}}
    .bell .panel{display:grid;grid-template-columns:minmax(0,.93fr) minmax(0,1fr);align-items:center;
      gap:clamp(16px,4vw,70px);padding:clamp(14px,3vh,34px) clamp(18px,4.5vw,94px);
      padding-bottom:max(16px,env(safe-area-inset-bottom));border-top:1px solid #ffdf9f55;min-height:24vh;max-height:48vh;
      overflow:auto;overscroll-behavior:contain}
    .bell .story{min-width:0;overflow-wrap:anywhere}
    .bell h1,.bell h2,.bell h3,.bell p{margin:0;overflow-wrap:anywhere}
    .bell h1,.bell h2{font:500 clamp(1.55em,3vw,2.55em)/1.12 Georgia,serif;letter-spacing:-.025em;text-wrap:balance}
    .bell h3{font-weight:650;color:var(--accent);font-size:1em;margin-top:1.25em}
    .bell small{display:block;font-size:.76em;color:var(--accent);font-weight:720;line-height:1.2;letter-spacing:.065em;
      margin-bottom:.55em;text-transform:uppercase}
    .bell[dir=rtl] *{letter-spacing:normal}
    .bell p,.bell .saveStatus{display:block;margin-top:.55em;color:var(--muted);max-width:56ch}
    .bell .choices,.bell .stack{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    .bell .choices button:first-child:nth-last-child(odd){grid-column:1/-1}
    .bell[data-page="fight"] .choices,.bell[data-page="lamps"] .choices{grid-template-columns:repeat(6,minmax(0,1fr))}
    .bell[data-page="fight"] .choices button:nth-child(n),.bell[data-page="lamps"] .choices button:nth-child(n){grid-column:span 2}
    .bell[data-page="fight"] .choices button:nth-child(n+4){grid-column:span 3}
    .bell[data-page="lamps"] .choices button:last-child{grid-column:span 6}
    .bell kbd{font:600 .8em/1.1 system-ui;border:1px solid currentColor;border-radius:4px;padding:2px 4px;opacity:.75}
    .bell .sheet{position:absolute;inset:0;z-index:5;display:grid;place-items:center;padding:12px;background:#071628bc}
    .bell .card{width:min(100%,510px);max-height:100%;overflow:auto;padding:clamp(18px,3vw,32px);background:var(--bg);
      border:1px solid #ffdc9680;box-shadow:0 14px 45px #07132077;border-radius:18px;overscroll-behavior:contain}
    .bell .sheet{grid-template-rows:minmax(0,1fr)}
    .bell .row{justify-content:space-between}
    .bell .stack,.bell textarea,.bell .card>button{margin-top:1em}
    .bell textarea{width:100%;height:24vh;background:#071424;padding:10px;border-radius:8px;resize:none;font:16px/1.4 monospace}
    .bell .sr{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
    @media (max-width:780px) and (min-height:501px),(max-width:540px){
      .bell .panel{grid-template-columns:minmax(0,1fr);gap:14px;min-height:0;max-height:51vh;padding:17px 14px max(14px,env(safe-area-inset-bottom))}
      .bell h1{font-size:1.73em}.bell .choices,.bell .stack{gap:7px}
      .bell .choices button{padding:.6em .5em}
    }
    @media (max-width:600px){
      .bell .location svg,.bell kbd{display:none}.bell header{padding:4px 6px;gap:3px}
      .bell .location{font-size:.97em}.bell .stat{font-size:.78em;gap:3px}.bell .stat svg{width:1em}
      .bell .panel button{font-size:.9em}.bell .pins button{top:37%}
      .bell[data-page="fight"] .choices button:nth-child(-n+3){flex-direction:column;gap:4px}
      .bell .metric{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
    }
    @media (max-width:380px){.bell header{flex-wrap:wrap}.bell .location{font-size:.86em}.bell .location span{max-width:6em}}
    @media (max-height:500px) and (min-width:541px){
      .bell{--size:14px;grid-template-columns: .84fr 1.16fr;grid-template-rows:auto minmax(0,1fr) auto}
      .bell header,.bell footer{grid-column:1/-1}
      .bell header{padding:0 9px}
      .bell .panel{display:flex;flex-direction:column;justify-content:safe center;align-items:stretch;
        gap:9px;min-height:0;padding:10px;max-height:none;border:0}
      .bell .choices{gap:5px}.bell .choices button{min-height:44px;padding:.4em .5em}
      .bell .choices>button>svg{display:none}
      .bell h1{font-size:1.38em}.bell p{margin-top:.24em;line-height:1.27}.bell small{margin-bottom:.25em}
      .bell kbd{display:none}.bell .pins button{top:28%}
      .bell .pins .chartName{max-width:11.5vw;font-size:.86em;top:calc(100% + 3px);padding:2px}
      .bell .pins .chartPin[data-action=pin-deep] .chartName{top:48%;right:calc(100% + 6px);transform:translateY(-50%)}
      .bell[data-page="map"] .choices,.bell[data-page="inn"] .choices{grid-template-columns:repeat(6,minmax(0,1fr))}
      .bell[data-page="map"] .choices button:nth-child(n),.bell[data-page="inn"] .choices button:nth-child(n){grid-column:span 2}
      .bell[data-page="map"] .choices button:nth-child(n+4),.bell[data-page="inn"] .choices button:nth-child(n+4){grid-column:span 3}
      .bell footer{height:34px}
    }
    @media (max-height:365px){
      .bell footer{height:28px}.bell .story{line-height:1.15}.bell .panel{gap:6px;padding:7px 10px}
      .bell .panel small{letter-spacing:0;font-size:.73em}
    }
    @media (pointer:coarse){.bell kbd{display:none}}
    @media (prefers-contrast:more){.bell button:not(:disabled){border-color:currentColor}.bell p{color:white}}
  `;

  // Every message follows this locale order, including screen-reader labels.
  const languages = ["en","de","es","fr","it","pt-BR","nl","pl","tr","ar","id","ja","ko","th","vi","zh-TW"];
  const copy = {
    reefSoldHome: ["You brought Luma home. Thank you. Without my compass, I’ll stay here.","Du hast Luma heimgebracht. Danke. Ohne meinen Kompass bleibe ich hier.","Trajiste a Luma a casa. Gracias. Sin mi brújula me quedo aquí.","Tu as ramené Luma. Merci. Sans ma boussole, je reste ici.","Hai riportato a casa Luma. Grazie. Senza la mia bussola resto qui.","Você trouxe Luma de volta. Obrigado. Sem minha bússola, fico aqui.","Je hebt Luma thuisgebracht. Bedankt. Zonder kompas blijf ik hier.","Dzięki tobie Luma wróciła do domu. Dziękuję. Bez kompasu zostanę tutaj.","Luma’yı eve getirdin. Sağ ol. Pusulam olmadan burada kalacağım.","شكرًا لإعادة لوما إلى البيت. سأبقى هنا من دون بوصلة.","Terima kasih sudah membawa Luma pulang. Tanpa kompas, aku tetap di sini.","ルマを連れ帰ってくれてありがとう。羅針盤がないから、僕はここに残るよ。","루마를 데려와 줘서 고마워요. 나침반이 없으니 전 여기 남을게요.","ขอบคุณที่พาลูมากลับบ้าน ถ้าไม่มีเข็มทิศ ฉันคงต้องอยู่ที่นี่","Cảm ơn bạn đã đưa Luma về. Mất la bàn rồi, tôi đành ở lại đây.","謝謝你帶露瑪回家。沒了羅盤，我只能留在這裡。"],
    groveClue: ["I sewed Luma’s sail from kite silk. Our lamps must be the second to call her.","Lumas Segel ist aus Drachenseide. Unsere Lichter müssen sie als Zweite rufen.","Cosí la vela de Luma con seda de cometa. Nuestras luces deben llamarla en segundo lugar.","J’ai cousu la voile de Luma en soie de cerf-volant. Nos feux doivent l’appeler en deuxième.","Ho cucito la vela di Luma con la seta degli aquiloni. Il nostro segnale deve essere il secondo.","Fiz a vela de Luma com seda de pipa. Nossa luz deve ser o segundo sinal.","Ik naaide Luma’s zeil van vliegerzijde. Onze lichten moeten haar als tweede roepen.","Żagiel Lumy jest z jedwabiu na latawce. Nasze lampy mają dać drugi sygnał.","Luma’nın yelkenini uçurtma ipeğinden diktim. İkinci işareti bizim lambalar vermeli.","خِطت شراع لوما من حرير الطائرات الورقية. على مصابيحنا إرسال الإشارة الثانية.","Layar Luma kujahit dari sutra layangan. Pelita kami harus memberi isyarat kedua.","凧の絹でルマの帆を縫ったの。ここの灯りで二番目の合図を送ってね。","연을 만드는 비단으로 루마의 돛을 지었어요. 우리 등불로 두 번째 신호를 보내세요.","ฉันเย็บใบเรือของลูมาจากผ้าไหมทำว่าว ไฟของเราต้องส่งสัญญาณเป็นลำดับที่สอง","Tôi khâu buồm cho Luma bằng lụa làm diều. Đèn của chúng ta phải phát tín hiệu thứ hai.","我用做風箏的絲綢縫了露瑪的帆。這裡的燈要第二個發信號。"],
    kilnClue: ["Luma knows the color of my fire. Light the kilns first, the glass of the reef last.","Luma kennt die Farbe meines Feuers. Erst die Öfen, zuletzt das Glas am Riff.","Luma conoce el color de mi fuego. Primero los hornos, al final el cristal del arrecife.","Luma connaît la couleur de mon feu. Les fours d’abord, le verre du récif en dernier.","Luma conosce il colore del mio fuoco. Prima i forni, per ultimo il vetro dello scoglio.","Luma conhece a cor do meu fogo. Primeiro os fornos, por último o vidro do recife.","Luma kent de kleur van mijn vuur. Eerst de ovens, als laatste het glas op het rif.","Luma zna kolor mojego ognia. Najpierw piece, na końcu szkło na rafie.","Luma ateşimin rengini tanır. Önce fırınları, en son resifteki camı yak.","تعرف لوما لون ناري. أضئ الأفران أولًا وزجاج الشعاب أخيرًا.","Luma kenal warna apiku. Nyalakan tungku dulu, kaca di karang terakhir.","ルマは私の炎の色を知ってる。最初は窯、最後に岩礁のガラスを光らせて。","루마는 내 불빛을 알아봐요. 가마를 먼저, 암초의 유리를 마지막에 밝혀요.","ลูมาจำสีเปลวไฟของฉันได้ จุดไฟที่เตาก่อน แล้วค่อยให้แสงแก้วที่แนวปะการังเป็นแสงสุดท้าย","Luma biết màu lửa của tôi. Thắp lò trước, để ánh thủy tinh ở rạn san hô sau cùng.","露瑪認得我的火光。先點亮窯火，最後再讓礁岩上的琉璃發光。"],
    title: ["The Bell Below","Die versunkene Glocke","La campana sumergida","La cloche engloutie","La campana sommersa","O sino submerso","De verzonken klok","Zatopiony dzwon","Batık Çan","الجرس الغارق","Lonceng Terendam","海底の鐘","물속의 종","ระฆังใต้สมุทร","Chuông dưới đáy biển","海底之鐘"],
    port: ["Emberport","Gluthafen","Puerto Brasa","Port-Braise","Porto Brace","Porto Brasa","Gloedhaven","Port Żaru","Köz Limanı","ميناء الجمر","Teluk Bara","熾火の港","잿불 항구","ท่าเรือถ่านไฟ","Cảng Than Hồng","餘燼港"],
    reef: ["Needle Reef","Nadelriff","Arrecife Aguja","Récif des Aiguilles","Scoglio degli Aghi","Recife da Agulha","Naaldrif","Rafa Igieł","İğne Resifi","شعاب الإبر","Karang Jarum","針の岩礁","바늘 암초","แนวปะการังเข็ม","Rạn Kim","針尖礁"],
    grove: ["Kite Grove","Drachenhain","Bosque de Cometas","Bois des Cerfs-volants","Bosco degli Aquiloni","Bosque das Pipas","Vliegerbos","Gaj Latawców","Uçurtma Korusu","بستان الطائرات","Hutan Layang","凧の森","연 숲","ป่าว่าว","Rừng Diều","風箏林"],
    kiln: ["Cinder Kilns","Glutöfen","Hornos de Ceniza","Fours de Cendre","Fornaci di Cenere","Fornos de Cinzas","Asovens","Piece Popiołu","Kül Fırınları","أفران الرماد","Tungku Abu","灰の窯","재의 가마","เตาเถ้าถ่าน","Lò Tro","灰燼窯"],
    deep: ["The Hollow","Die Tiefe","La Fosa","La Fosse","La Fossa","A Fossa","De Diepte","Głębia","Derinlik","الهاوية","Palung","海溝","심해","ร่องสมุทร","Vực sâu","深淵"],
    sail: ["Set sail","Ablegen","Zarpar","Embarquer","Salpa","Zarpar","Uitvaren","Wypłyń","Yelken aç","أبحر","Berlayar","出航","출항","ออกเรือ","Ra khơi","啟航"],
    inn: ["Rest & train","Rast und Training","Descanso y práctica","Repos et pratique","Riposo e pratica","Descanso e treino","Rust en training","Odpoczynek i trening","Dinlen ve çalış","استراحة وتدريب","Istirahat dan latihan","休息と修練","휴식과 훈련","พักและฝึก","Nghỉ và tập luyện","休息與修練"],
    smith: ["Forge","Schmiede","Forja","Fonderie","Fucina","Forja","Smidse","Kuźnia","Demirci","الحدادة","Pandai besi","鍛冶場","대장간","โรงตีเหล็ก","Lò rèn","鍛造坊"],
    lamps: ["Tide lamps","Gezeitenlichter","Faroles de marea","Feux de marée","Luci di marea","Lampiões da maré","Getijdenlichten","Latarnie pływów","Gelgit fenerleri","فوانيس المد","Pelita pasang","潮の灯火","밀물 등불","โคมกระแสน้ำ","Đèn thủy triều","潮汐燈"],
    tea: ["Tea","Tee","Té","Thé","Tè","Chá","Thee","Herbata","Çay","شاي","Teh","お茶","차","ชา","Trà","茶"],
    blade: ["Sunblade","Sonnenklinge","Hoja solar","Lame solaire","Lama solare","Lâmina solar","Zonnezwaard","Słoneczne ostrze","Güneş kılıcı","نصل الشمس","Pedang surya","太陽の剣","태양 검","ดาบสุริยะ","Kiếm mặt trời","日光刃"],
    cloak: ["Scale cloak","Schuppenmantel","Capa de escamas","Cape d’écailles","Manto di scaglie","Capa de escamas","Schubbenmantel","Płaszcz łuskowy","Pullu pelerin","عباءة الحراشف","Jubah sisik","鱗の外套","비늘 망토","ผ้าคลุมเกล็ด","Áo choàng vảy","鱗甲披風"],
    compass: ["Compass","Kompass","Brújula","Boussole","Bussola","Bússola","Kompas","Kompas","Pusula","بوصلة","Kompas","羅針盤","나침반","เข็มทิศ","La bàn","羅盤"],
    kite: ["Kite","Drache","Cometa","Cerf-volant","Aquilone","Pipa","Vlieger","Latawiec","Uçurtma","طائرة ورقية","Layang-layang","凧","연","ว่าว","Diều","風箏"],
    cup: ["Cup","Becher","Taza","Tasse","Tazza","Xícara","Beker","Kubek","Fincan","كوب","Cangkir","カップ","찻잔","ถ้วย","Tách","茶杯"],
    ray: ["Glass ray","Glasrochen","Raya de cristal","Raie de verre","Razza di vetro","Arraia de vidro","Glasrog","Szklana płaszczka","Cam vatoz","شفنين زجاجي","Pari kaca","硝子のエイ","유리 가오리","กระเบนแก้ว","Cá đuối thủy tinh","琉璃魟"],
    moth: ["Silk moth","Seidenfalter","Polilla de seda","Papillon de soie","Falena di seta","Mariposa de seda","Zijdemot","Ćma jedwabna","İpek güvesi","عثة الحرير","Ngengat sutra","絹の蛾","비단 나방","ผีเสื้อไหม","Bướm tằm","絲蛾"],
    crab: ["Iron crab","Eisenkrabbe","Cangrejo de hierro","Crabe de fer","Granchio di ferro","Caranguejo de ferro","IJzerkrab","Żelazny krab","Demir yengeç","سلطعون حديدي","Kepiting besi","鉄のカニ","무쇠 게","ปูเหล็ก","Cua sắt","鐵甲蟹"],
    whale: ["Bell whale","Glockenwal","Ballena campana","Baleine à cloche","Balena campana","Baleia do sino","Klokwalvis","Wieloryb z dzwonem","Çan balinası","حوت الجرس","Paus lonceng","鐘のクジラ","종고래","วาฬระฆัง","Cá voi mang chuông","鐘鯨"],
    life: ["Health","Leben","Salud","Santé","Salute","Vida","Leven","Zdrowie","Can","الصحة","Nyawa","体力","체력","พลังชีวิต","Máu","生命"],
    coins: ["Coins","Münzen","Monedas","Pièces","Monete","Moedas","Munten","Monety","Para","عملات","Koin","コイン","동전","เหรียญ","Xu","金幣"],
    power: ["Attack","Angriff","Ataque","Attaque","Attacco","Ataque","Aanval","Atak","Saldırı","الهجوم","Serangan","攻撃","공격","โจมตี","Tấn công","攻擊"],
    armor: ["Armor","Rüstung","Armadura","Armure","Armatura","Armadura","Pantser","Pancerz","Zırh","الدرع","Zirah","防御","방어","เกราะ","Giáp","防禦"],
    points: ["Skill points","Lernpunkte","Puntos de habilidad","Points de talent","Punti abilità","Pontos de habilidade","Talentpunten","Punkty umiejętności","Beceri puanı","نقاط المهارة","Poin keahlian","技能ポイント","기술 점수","แต้มทักษะ","Điểm kỹ năng","技能點"],
    keepsakes: ["Keepsakes","Andenken","Recuerdos","Souvenirs","Ricordi","Lembranças","Aandenkens","Pamiątki","Hatıralar","التذكارات","Kenang-kenangan","形見","기념품","ของที่ระลึก","Kỷ vật","信物"],
    allies: ["Allies","Verbündete","Aliados","Alliés","Alleati","Aliados","Bondgenoten","Sojusznicy","Dostlar","الحلفاء","Sekutu","仲間","동료","พันธมิตร","Đồng minh","盟友"],
    give: ["Return","Zurückgeben","Devolver","Rendre","Restituisci","Devolver","Teruggeven","Oddaj","Geri ver","أعد التذكار","Kembalikan","返す","돌려주기","คืนให้","Trả lại","歸還"],
    trade: ["Sell","Verkaufen","Vender","Vendre","Vendi","Vender","Verkopen","Sprzedaj","Sat","بع","Jual","売る","판매","ขาย","Bán","出售"],
    sold: ["Sold","Verkauft","Vendido","Vendu","Venduto","Vendido","Verkocht","Sprzedano","Satıldı","بيع","Terjual","売却済み","판매됨","ขายแล้ว","Đã bán","已售出"],
    decide: ["Decide","Entscheiden","Decidir","Choisir","Decidi","Decidir","Kiezen","Wybierz","Karar ver","اختر","Pilih","選ぶ","선택","เลือก","Chọn","決定"],
    empty: ["Sold out","Ausverkauft","Agotado","Épuisé","Esaurito","Esgotado","Uitverkocht","Wyprzedano","Tükendi","نفد","Habis","売り切れ","품절","หมดแล้ว","Hết hàng","售罄"],
    equipped: ["Equipped","Angelegt","Equipado","Équipé","In uso","Em uso","In gebruik","Założono","Kuşanıldı","مجهّز","Terpasang","装備中","장착 중","สวมอยู่","Đã trang bị","已裝備"],
    rest: ["Rest free","Gratis ausruhen","Descansar gratis","Repos gratuit","Riposo gratis","Descansar grátis","Gratis rusten","Darmowy odpoczynek","Ücretsiz dinlen","استرح مجانًا","Istirahat gratis","無料で休む","무료 휴식","พักฟรี","Nghỉ miễn phí","免費休息"],
    on: ["On","An","Sí","Oui","Sì","Sim","Aan","Wł.","Açık","تشغيل","Aktif","オン","켬","เปิด","Bật","開啟"],
    off: ["Off","Aus","No","Non","No","Não","Uit","Wył.","Kapalı","إيقاف","Mati","オフ","끔","ปิด","Tắt","關閉"],
    back: ["Back","Zurück","Volver","Retour","Indietro","Voltar","Terug","Wróć","Geri","رجوع","Kembali","戻る","뒤로","กลับ","Quay lại","返回"],
    book: ["Journal","Logbuch","Diario","Carnet","Diario","Diário","Logboek","Dziennik","Günlük","السجل","Jurnal","航海日誌","일지","บันทึก","Nhật ký","航海日誌"],
    pause: ["Pause","Spielpause","Pausa","En pause","Pausa","Pausa","Pauze","Pauza","Duraklat","إيقاف مؤقت","Jeda","一時停止","일시 정지","หยุดชั่วคราว","Tạm dừng","暫停"],
    continue: ["Resume","Weiter","Continuar","Reprendre","Riprendi","Continuar","Doorgaan","Wznów","Devam et","تابع","Lanjut","再開","계속","เล่นต่อ","Tiếp tục","繼續"],
    mute: ["Mute","Stummschalten","Silenciar","Couper le son","Silenzia","Silenciar","Geluid uit","Wycisz","Sesi kapat","اكتم الصوت","Bisukan","消音","음소거","ปิดเสียง","Tắt âm","靜音"],
    unmute: ["Unmute","Ton an","Activar sonido","Activer le son","Attiva audio","Ativar som","Geluid aan","Włącz dźwięk","Sesi aç","فعّل الصوت","Aktifkan suara","音を出す","소리 켜기","เปิดเสียง","Bật âm","開啟音效"],
    reduce: ["Less motion","Weniger Bewegung","Menos movimiento","Réduire les animations","Meno movimento","Menos movimento","Minder beweging","Ogranicz ruch","Az hareket","حركة أقل","Kurangi gerakan","動きを減らす","동작 줄이기","ลดการเคลื่อนไหว","Giảm chuyển động","減少動態效果"],
    contrast: ["High contrast","Hoher Kontrast","Alto contraste","Contraste élevé","Contrasto alto","Alto contraste","Hoog contrast","Wysoki kontrast","Yüksek kontrast","تباين عالٍ","Kontras tinggi","高コントラスト","고대비","ความต่างสีสูง","Tương phản cao","高對比"],
    larger: ["Large text","Große Schrift","Texto grande","Grand texte","Testo grande","Texto grande","Grote tekst","Duży tekst","Büyük yazı","خط كبير","Teks besar","文字を大きく","큰 글씨","ตัวอักษรใหญ่","Chữ lớn","大字體"],
    battle: ["Face the guardian","Wächter stellen","Enfrentar al guardián","Affronter le gardien","Affronta il guardiano","Enfrentar o guardião","Trotseer de wachter","Zmierz się ze strażnikiem","Muhafızla savaş","واجه الحارس","Hadapi penjaga","守り手に挑む","수호자에 도전","สู้กับผู้พิทักษ์","Đấu với hộ vệ","挑戰守衛"],
    phase: ["Phase","Stufe","Fase","Étape","Fase","Fase","Fase","Faza","Evre","المرحلة","Fase","段階","단계","ช่วง","Giai đoạn","階段"],
    slash: ["Slash","Hieb","Corte","Taillade","Taglio","Corte","Houw","Cięcie","Kes","شقّ","Tebas","斬る","베기","ฟัน","Chém","斬擊"],
    parry: ["Parry","Parade","Desvío","Parade","Parata","Aparar","Pareer","Parada","Savuştur","صدّ","Tangkis","弾く","쳐내기","ปัดป้อง","Đỡ","格擋"],
    pierce: ["Pierce","Stich","Estocada","Estoc","Affondo","Estocada","Steek","Pchnięcie","Del","طعن","Tusuk","突く","찌르기","แทง","Đâm","刺穿"],
    spark: ["Flash","Blitz","Destello","Éclair","Lampo","Clarão","Flits","Błysk","Parıltı","وميض","Kilatan","閃光","섬광","แสงวาบ","Chớp","閃光"],
    surge: ["Surge","Woge","Oleada","Vague","Ondata","Onda","Golf","Fala","Dalga","موجة","Gelombang","大波","파도","คลื่น","Sóng","浪湧"],
    shell: ["Shell","Panzer","Coraza","Carapace","Guscio","Casco","Schild","Skorupa","Kabuk","صدفة","Cangkang","甲羅","껍질","กระดอง","Mai","硬殼"],
    dealt: ["Hit","Treffer","Impacto","Coup","Colpo","Acerto","Raak","Trafienie","İsabet","إصابة","Kena","命中","명중","โจมตีโดน","Đánh trúng","命中"],
    miss: ["No hit","Verfehlt","Sin impacto","Coup manqué","Mancato","Errou","Mis","Pudło","Iska","إخفاق","Meleset","空振り","빗나감","พลาด","Trượt","落空"],
    loss: ["Washed ashore","Angespült","A la deriva","Sur la grève","Alla deriva","Na areia","Aangespoeld","Na brzegu","Karaya vurdun","على الشاطئ","Terdampar","岸に漂着","해변에 밀려왔다","ถูกซัดขึ้นฝั่ง","Dạt vào bờ","漂上岸"],
    retry: ["Retry","Erneut","Reintentar","Réessayer","Riprova","Tentar de novo","Opnieuw","Spróbuj ponownie","Tekrar dene","حاول مجددًا","Coba lagi","再挑戦","다시 도전","ลองอีกครั้ง","Thử lại","重試"],
    tutorial: ["Read the tell. The journal shows each counter. Tea heals without costing a turn.","Achte auf die Zeichen. Das Logbuch zeigt die Konter. Tee heilt ohne Zugverlust.","Mira la señal y busca la respuesta en el diario. El té cura sin gastar turno.","Observe le signal. Le carnet donne les ripostes. Le thé soigne sans utiliser de tour.","Guarda il segnale. Il diario mostra le contromosse. Il tè cura senza usare un turno.","Observe o sinal. O diário mostra como reagir. O chá cura sem gastar turno.","Lees het teken. In het logboek staan de tegenzetten. Thee geneest zonder beurtverlies.","Obserwuj sygnał. Kontry znajdziesz w dzienniku. Herbata leczy bez straty tury.","İşareti izle. Karşı hamleler günlükte. Çay içmek sıra harcamadan iyileştirir.","راقب الإشارة. يوضح السجل الردود. الشاي يشفيك دون استهلاك دور.","Baca tandanya. Jurnal berisi jurus balasan. Teh memulihkan nyawa tanpa memakai giliran.","予兆を見よう。対処法は日誌にある。お茶で回復しても手番は減らない。","징조를 읽고 일지에서 대응법을 확인하세요. 차는 턴 소모 없이 회복시켜요.","ดูสัญญาณและอ่านวิธีรับมือในบันทึก ดื่มชาฟื้นพลังได้โดยไม่เสียตา","Xem dấu hiệu và cách đáp trả trong nhật ký. Uống trà hồi máu mà không mất lượt.","留意徵兆，日誌裡有對策。喝茶能恢復生命，不消耗回合。"],
    rescued: ["Ira pulled you out. Try again at full health. Your supplies stay spent.","Ira hat dich gerettet. Du hast wieder volle Kraft. Verbrauchte Vorräte bleiben weg.","Ira te rescató. Vuelves con salud plena. No recuperas lo que usaste.","Ira t’a sauvé la vie. Ta santé est rétablie. Les réserves utilisées sont perdues.","Ira ti ha salvato. Riparti in piena salute. Le scorte usate sono perse.","Ira salvou você. Tente de novo com vida cheia. Os itens usados não voltam.","Ira heeft je gered. Je hebt weer alle levenspunten. Verbruikte spullen blijven weg.","Ira ratuje ci życie. Wracasz w pełni sił. Zużyte zapasy nie wrócą.","Ira seni kurtardı. Canın tamamen doldu. Kullandığın malzemeler geri gelmez.","أنقذتك إيرا. حاول مجددًا بصحة كاملة. لن تعود المؤن المستهلكة.","Ira menyelamatkanmu. Coba lagi dengan nyawa penuh. Bekal yang dipakai tak kembali.","イラに助けられた。体力全快で再挑戦できる。使った物は戻らない。","이라가 구해 줬어요. 체력이 가득 찼지만 소모한 물건은 돌아오지 않아요.","ไอราช่วยคุณไว้ ลองใหม่ด้วยพลังเต็ม ของที่ใช้ไปจะไม่คืนมา","Ira đã cứu bạn. Thử lại với đầy máu. Vật phẩm đã dùng sẽ không trở lại.","伊拉救了你。你可以滿血再戰，已用掉的物品不會歸還。"],
    retreat: ["Retreat","Rückzug","Retirarse","Fuir","Ritirata","Recuar","Vluchten","Odwrót","Geri çekil","انسحب","Mundur","撤退","후퇴","ถอย","Rút lui","撤退"],
    withdraw: ["Sail home? Your opponent will recover. You keep your wounds.","Zurück zum Hafen? Dein Gegner erholt sich. Deine Wunden bleiben.","¿Volver al puerto? Tu rival se curará. Tus heridas seguirán ahí.","Rentrer au port ? L’adversaire guérira. Tes blessures resteront.","Torni al porto? Il nemico guarirà. Le tue ferite resteranno.","Voltar ao porto? Seu rival vai se curar. Suas feridas permanecem.","Terug naar de haven? Je tegenstander herstelt. Je wonden blijven.","Wracasz do portu? Przeciwnik się wyleczy. Twoje rany zostaną.","Limana dönülsün mü? Rakibin iyileşecek, yaraların kalacak.","هل تعود للميناء؟ سيتعافى خصمك وستبقى جراحك.","Kembali ke pelabuhan? Lawan akan pulih. Lukamu tetap ada.","港へ戻る？ 相手は回復するが、自分の傷は残る。","항구로 갈까요? 상대는 회복하지만 내 상처는 남아요.","กลับท่าเรือไหม? ศัตรูจะหายดี แต่คุณยังบาดเจ็บ","Về cảng? Đối thủ sẽ hồi phục. Bạn vẫn bị thương.","要回港嗎？對手會恢復，你的傷勢仍在。"],
    progress: ["Progress","Spielstand","Progreso","Progression","Progressi","Progresso","Voortgang","Postęp","İlerleme","التقدم","Kemajuan","進行状況","진행 상황","ความคืบหน้า","Tiến trình","進度"],
    loading: ["Loading…","Lädt…","Cargando…","Chargement…","Caricamento…","Carregando…","Laden…","Wczytywanie…","Yükleniyor…","جارٍ التحميل…","Memuat…","読み込み中…","불러오는 중…","กำลังโหลด…","Đang tải…","載入中…"],
    unsaved: ["No save yet","Noch kein Spielstand","Sin partida guardada","Aucune sauvegarde","Nessun salvataggio","Sem dados salvos","Nog niets opgeslagen","Brak zapisu","Henüz kayıt yok","لا يوجد حفظ بعد","Belum ada simpanan","保存なし","저장 기록 없음","ยังไม่ได้บันทึก","Chưa có bản lưu","尚無存檔"],
    saving: ["Saving…","Speichert…","Guardando…","Enregistrement…","Salvataggio…","Salvando…","Opslaan…","Zapisywanie…","Kaydediliyor…","جارٍ الحفظ…","Menyimpan…","保存中…","저장 중…","กำลังบันทึก…","Đang lưu…","儲存中…"],
    saved: ["Checkpoint saved. Export before closing offline.","Gespeichert. Offline vor dem Schließen exportieren.","Guardado. Sin conexión, exporta antes de salir.","Enregistré. Hors ligne, exporte avant de quitter.","Salvato. Se giochi offline, esporta prima di uscire.","Salvo. Sem conexão, exporte antes de sair.","Opgeslagen. Exporteer voor je offline afsluit.","Zapisano. Bez sieci wyeksportuj przed wyjściem.","Kaydedildi. Çevrimdışı çıkmadan önce dışa aktar.","تم الحفظ. صدّر قبل الخروج دون اتصال.","Tersimpan. Saat luring, ekspor sebelum keluar.","保存済み。オフライン時は終了前に書き出そう。","저장됐어요. 오프라인에서는 종료 전에 내보내세요.","บันทึกแล้ว ถ้าออฟไลน์ให้ส่งออกก่อนปิด","Đã lưu. Khi ngoại tuyến, hãy xuất trước khi thoát.","已存檔。離線時請在關閉前匯出。"],
    offline: ["Save failed. Export a copy.","Speichern fehlgeschlagen. Kopie exportieren.","Error al guardar. Exporta una copia.","Échec de la sauvegarde. Exporte une copie.","Salvataggio fallito. Esporta una copia.","Falha ao salvar. Exporte uma cópia.","Opslaan mislukt. Exporteer een kopie.","Błąd zapisu. Wyeksportuj kopię.","Kayıt başarısız. Bir kopyayı dışa aktar.","تعذّر الحفظ. صدّر نسخة.","Gagal menyimpan. Ekspor salinan.","保存失敗。コピーを書き出そう。","저장 실패. 사본을 내보내세요.","บันทึกไม่สำเร็จ โปรดส่งออกสำเนา","Lưu lỗi. Hãy xuất bản sao.","儲存失敗，請匯出副本。"],
    invalid: ["Invalid save. Current game intact.","Ungültiger Spielstand. Spiel unverändert.","Partida no válida. La actual sigue intacta.","Sauvegarde invalide. Partie intacte.","Salvataggio non valido. Partita invariata.","Dados inválidos. Jogo atual intacto.","Ongeldig bestand. Je spel is ongewijzigd.","Błędny zapis. Gra bez zmian.","Geçersiz kayıt. Oyun değişmedi.","حفظ غير صالح. لعبتك لم تتغير.","Data tidak valid. Permainan tetap utuh.","無効なデータ。現在の旅はそのまま。","잘못된 저장 기록이에요. 현재 게임은 그대로예요.","ข้อมูลไม่ถูกต้อง เกมปัจจุบันไม่เปลี่ยน","Bản lưu không hợp lệ. Trò chơi vẫn nguyên vẹn.","存檔無效，目前進度未變。"],
    save: ["Save now","Jetzt speichern","Guardar ahora","Enregistrer","Salva ora","Salvar agora","Nu opslaan","Zapisz teraz","Şimdi kaydet","احفظ الآن","Simpan sekarang","今すぐ保存","지금 저장","บันทึกตอนนี้","Lưu ngay","立即儲存"],
    export: ["Export","Exportieren","Exportar","Exporter","Esporta","Exportar","Exporteren","Eksportuj","Dışa aktar","تصدير","Ekspor","書き出す","내보내기","ส่งออก","Xuất","匯出"],
    import: ["Import","Importieren","Importar","Importer","Importa","Importar","Importeren","Importuj","İçe aktar","استيراد","Impor","読み込む","가져오기","นำเข้า","Nhập","匯入"],
    select: ["Select all","Alles auswählen","Seleccionar todo","Tout sélectionner","Seleziona tutto","Selecionar tudo","Alles selecteren","Zaznacz wszystko","Tümünü seç","تحديد الكل","Pilih semua","すべて選択","모두 선택","เลือกทั้งหมด","Chọn tất cả","全選"],
    copy: ["Copy this text to keep your journey.","Kopiere den Text, um deine Reise zu sichern.","Copia este texto para conservar tu viaje.","Copie ce texte pour garder ton voyage.","Copia il testo per conservare il viaggio.","Copie o texto para guardar sua jornada.","Kopieer deze tekst om je reis te bewaren.","Skopiuj tekst, aby zachować podróż.","Yolculuğunu saklamak için bu metni kopyala.","انسخ النص للاحتفاظ بالرحلة.","Salin teks ini untuk menyimpan perjalananmu.","旅の記録を残すにはこの文章をコピー。","여정을 보관하려면 글을 복사하세요.","คัดลอกข้อความนี้เพื่อเก็บการเดินทางไว้","Sao chép nội dung để giữ hành trình.","複製這段文字以保留旅程。"],
    paste: ["Paste your saved text to check it.","Füge deinen Text zur Prüfung ein.","Pega el texto guardado para comprobarlo.","Colle ta sauvegarde pour la vérifier.","Incolla il testo salvato per verificarlo.","Cole o texto salvo para verificar.","Plak je opgeslagen tekst ter controle.","Wklej zapisany tekst do sprawdzenia.","Kontrol etmek için kayıt metnini yapıştır.","ألصق النص المحفوظ للتحقق منه.","Tempel teks simpanan untuk diperiksa.","保存した文章を貼り付けて確認。","저장한 글을 붙여 넣어 확인하세요.","วางข้อความที่บันทึกไว้เพื่อตรวจสอบ","Dán nội dung đã lưu để kiểm tra.","貼上存檔文字以檢查。"],
    restart: ["New journey","Neue Reise","Nuevo viaje","Nouveau voyage","Nuovo viaggio","Nova jornada","Nieuwe reis","Nowa podróż","Yeni yolculuk","رحلة جديدة","Perjalanan baru","新しい旅","새 여정","เริ่มเดินทางใหม่","Hành trình mới","新旅程"],
    overwrite: ["Replace save","Spielstand ersetzen","Reemplazar partida","Écraser la partie","Sostituisci partita","Substituir jogo","Spel vervangen","Zastąp zapis","Kaydı değiştir","استبدال الحفظ","Ganti simpanan","上書き","저장 기록 교체","แทนที่ข้อมูล","Thay bản lưu","覆蓋存檔"],
    replace: ["Replace this journey? Export first to keep it.","Reise ersetzen? Zum Behalten zuerst exportieren.","¿Reemplazar el viaje? Expórtalo antes para conservarlo.","Remplacer ce voyage ? Exporte-le d’abord pour le garder.","Sostituire il viaggio? Prima esportalo per conservarlo.","Substituir a jornada? Exporte antes para guardá-la.","Reis vervangen? Exporteer hem eerst om hem te bewaren.","Zastąpić podróż? Aby ją zachować, najpierw ją wyeksportuj.","Yolculuk değiştirilsin mi? Saklamak için önce dışa aktar.","هل تستبدل الرحلة؟ صدّرها أولًا للاحتفاظ بها.","Ganti perjalanan? Ekspor dulu untuk menyimpannya.","旅を置き換える？ 残す場合は先に書き出そう。","여정을 바꿀까요? 보관하려면 먼저 내보내세요.","แทนที่การเดินทางนี้ไหม? ส่งออกก่อนหากต้องการเก็บไว้","Thay hành trình này? Hãy xuất trước nếu muốn giữ lại.","要取代旅程嗎？如要保留請先匯出。"],
    welcome: ["Each toll steals a name. Sail for three keepsakes before I forget yours.","Jeder Glockenschlag raubt einen Namen. Hol drei Andenken, ehe ich deinen vergesse.","Cada campanada roba un nombre. Busca tres recuerdos antes de que olvide el tuyo.","Chaque coup vole un nom. Retrouve trois souvenirs avant que j’oublie le tien.","Ogni rintocco ruba un nome. Trova tre ricordi prima che dimentichi il tuo.","Cada badalada rouba um nome. Busque três lembranças antes que eu esqueça o seu.","Elke slag steelt een naam. Haal drie aandenkens voor ik jouw naam vergeet.","Każde uderzenie kradnie imię. Znajdź trzy pamiątki, nim zapomnę twoje.","Her çan sesi bir isim çalıyor. Seninkini unutmadan üç hatırayı bul.","كل دقة تسرق اسمًا. أبحر لجمع ثلاثة تذكارات قبل أن أنسى اسمك.","Setiap dentang mencuri nama. Cari tiga kenang-kenangan sebelum namamu kulupakan.","鐘が鳴るたび名前が消える。君の名を忘れる前に形見を三つ探して。","종이 울릴 때마다 이름이 사라져. 네 이름을 잊기 전에 기념품 셋을 찾아 줘.","ระฆังแต่ละครั้งขโมยหนึ่งชื่อ ออกเรือหาของที่ระลึกสามชิ้นก่อนฉันลืมชื่อเธอ","Mỗi hồi chuông cướp một cái tên. Tìm ba kỷ vật trước khi tôi quên tên bạn.","鐘聲每響一次就偷走一個名字。趁我還記得你，出海找回三件信物吧。"],
    more: ["The sea took another name. Train here, then find the missing keepsakes.","Das Meer nahm noch einen Namen. Trainiere hier und suche weiter.","El mar se llevó otro nombre. Entrena aquí y sigue buscando.","La mer a pris un autre nom. Entraîne-toi ici et poursuis tes recherches.","Il mare ha preso un altro nome. Allenati qui e continua la ricerca.","O mar levou outro nome. Treine aqui e continue a busca.","De zee nam nog een naam. Train hier en zoek verder.","Morze zabrało kolejne imię. Ćwicz tutaj i szukaj dalej.","Deniz bir isim daha aldı. Burada çalış ve aramayı sürdür.","أخذ البحر اسمًا آخر. تدرّب هنا وتابع البحث.","Laut mengambil satu nama lagi. Berlatih di sini lalu lanjutkan pencarian.","また海に名前を奪われた。修練して捜索を続けて。","바다가 또 이름을 앗아 갔어. 여기서 훈련하고 계속 찾아봐.","ทะเลเอาไปอีกชื่อแล้ว ฝึกที่นี่แล้วหาต่อ","Biển lại lấy một cái tên. Hãy tập ở đây rồi tìm tiếp.","大海又奪走一個名字。先來修練，再繼續找吧。"],
    ready: ["The bell is calling. Sail into the Hollow.","Die Glocke ruft. Fahr in die Tiefe.","La campana llama. Navega hacia la Fosa.","La cloche appelle. Cap sur la Fosse.","La campana chiama. Salpa verso la Fossa.","O sino chama. Navegue até a Fossa.","De klok roept. Vaar naar de Diepte.","Dzwon wzywa. Płyń na Głębię.","Çan çağırıyor. Derinliğe yelken aç.","الجرس ينادي. أبحر نحو الهاوية.","Lonceng memanggil. Berlayarlah ke Palung.","鐘が呼んでいる。海溝へ出航しよう。","종이 불러. 심해로 떠나자.","ระฆังเรียกแล้ว ออกเรือไปร่องสมุทร","Chuông gọi rồi. Ra khơi đến Vực sâu.","鐘聲正在呼喚。向深淵啟航吧。"],
    map: ["Visit any shore. Settle all three keepsakes to open the Hollow.","Wähle ein Ufer. Entscheide über alle drei Andenken, um die Tiefe zu öffnen.","Elige una costa. Decide el destino de los tres recuerdos para abrir la Fosa.","Choisis une rive. Décide du sort des trois souvenirs pour ouvrir la Fosse.","Scegli una costa. Decidi la sorte dei tre ricordi per aprire la Fossa.","Escolha uma costa. Decida o destino das três lembranças para abrir a Fossa.","Kies een kust. Beslis over de drie aandenkens om de Diepte te openen.","Wybierz brzeg. Zdecyduj o losie trzech pamiątek, by otworzyć Głębię.","Bir kıyı seç. Derinliği açmak için üç hatıranın kaderini belirle.","اختر أي شاطئ. حدّد مصير التذكارات الثلاثة لفتح الهاوية.","Pilih pantai. Tentukan nasib tiga kenang-kenangan untuk membuka Palung.","好きな岸へ。形見三つの行方を決めると海溝が開く。","어느 해안이든 좋아요. 기념품 셋의 운명을 정하면 심해가 열려요.","เลือกฝั่งใดก็ได้ ตัดสินชะตาของทั้งสามชิ้นเพื่อเปิดทางไปร่องสมุทร","Chọn một bờ biển. Quyết định số phận ba kỷ vật để mở Vực sâu.","任選一處海岸。決定三件信物的去向即可開啟深淵。"],
    flip: ["Light all three. Each tap also flips adjacent lamps.","Entzünde alle drei. Jedes Antippen schaltet auch die Nachbarlichter um.","Enciende los tres. Cada toque también cambia los faroles vecinos.","Allume les trois feux. Chaque geste inverse aussi les feux voisins.","Accendile tutte e tre. Ogni tocco inverte anche le luci vicine.","Acenda os três. Cada toque também inverte os lampiões vizinhos.","Steek ze alle drie aan. Elke tik schakelt ook de buren om.","Zapal wszystkie trzy. Dotyk przełącza też sąsiednie latarnie.","Üçünü de yak. Her dokunuş yan fenerleri de değiştirir.","أضئ الثلاثة. كل لمسة تعكس حالة الفوانيس المجاورة أيضًا.","Nyalakan ketiganya. Tiap ketukan juga membalik pelita di sebelahnya.","三つとも灯そう。押すと隣の灯りも反転する。","세 등불을 다 켜세요. 누르면 양옆 등불도 바뀌어요.","จุดให้ครบสามดวง ทุกครั้งที่แตะโคมข้างเคียงจะสลับด้วย","Thắp cả ba đèn. Mỗi lần chạm cũng đảo trạng thái đèn bên cạnh.","點亮三盞燈。每次輕觸也會切換相鄰的燈。"],
    solved: ["All lit! +1 skill point and +1 tea.","Alle leuchten! +1 Lernpunkt und +1 Tee.","¡Todos encendidos! +1 punto y +1 té.","Tous allumés ! +1 point et +1 thé.","Tutte accese! +1 punto e +1 tè.","Todos acesos! +1 ponto e +1 chá.","Alles brandt! +1 punt en +1 thee.","Wszystkie świecą! +1 punkt i +1 herbata.","Hepsi yandı! +1 puan ve +1 çay.","أضاءت كلها! نقطة مهارة وكوب شاي إضافيان.","Semua menyala! +1 poin dan +1 teh.","全点灯！ 技能ポイントとお茶を一つずつ獲得。","모두 켰어요! 기술 점수 +1, 차 +1.","ติดครบแล้ว! แต้มทักษะ +1 ชา +1","Đã sáng hết! +1 điểm và +1 trà.","全亮了！技能點和茶各加一。"],
    offer: ["Both choices give 2 coins and a skill point. Returning earns trust. Sales are final.","Beides bringt 2 Münzen und einen Lernpunkt. Rückgabe schafft Vertrauen. Verkauf ist endgültig.","Ambas opciones dan 2 monedas y un punto. Devolver da confianza. La venta es definitiva.","Chaque choix rapporte 2 pièces et un point. Rendre inspire confiance. Vente définitive.","Ottieni sempre 2 monete e un punto. Restituisci per avere fiducia. Vendita definitiva.","As duas opções dão 2 moedas e um ponto. Devolver gera confiança. A venda é definitiva.","Beide keuzes geven 2 munten en een punt. Teruggeven wint vertrouwen. Verkoop is definitief.","Obie opcje dają 2 monety i punkt. Zwrot budzi zaufanie. Sprzedaż jest ostateczna.","İki seçenek de 2 para ve bir puan verir. İade güven kazandırır. Satış kesindir.","تحصل على عملتين ونقطة في الحالتين. الإعادة تكسب الثقة والبيع نهائي.","Keduanya memberi 2 koin dan satu poin. Kembalikan untuk meraih kepercayaan. Penjualan final.","どちらもコイン2枚と1ポイント。返すと信頼を得る。売却は取り消せない。","어느 쪽이든 동전 2개와 1점을 받아요. 돌려주면 신뢰를 얻어요. 판매는 취소할 수 없어요.","ทั้งสองทางให้ 2 เหรียญกับ 1 แต้ม การคืนสร้างความไว้ใจ ขายแล้วเอาคืนไม่ได้","Cả hai cách đều cho 2 xu và 1 điểm. Trả lại để có lòng tin. Bán rồi không thể lấy lại.","兩種選擇都有兩枚金幣和一點技能點。歸還可贏得信任，出售後無法取回。"],
    ira: ["I write names on every cup. Two coins for tea. One point per lesson.","Auf jedem Becher steht ein Name. Tee kostet zwei Münzen, Unterricht einen Punkt.","Escribo nombres en cada taza. El té cuesta dos monedas y cada clase un punto.","Un nom sur chaque tasse. Le thé coûte deux pièces, la leçon un point.","Un nome per tazza. Due monete per il tè, un punto per lezione.","Escrevo nomes nas xícaras. Duas moedas por chá, um ponto por aula.","Op elke beker staat een naam. Twee munten voor thee, één punt per les.","Na każdym kubku piszę imię. Herbata za dwie monety, lekcja za punkt.","Her fincana bir isim yazıyorum. Çay iki para, ders bir puan.","أكتب اسمًا على كل كوب. الشاي بعملتين والدرس بنقطة.","Kutulis nama di tiap cangkir. Teh dua koin, latihan satu poin.","カップに名前を書くの。お茶はコイン2枚、修練は1ポイント。","잔마다 이름을 써. 차는 동전 두 개, 훈련은 1점이야.","ฉันเขียนชื่อบนทุกถ้วย ชาสองเหรียญ ฝึกครั้งละแต้ม","Tôi ghi tên lên từng tách. Trà hai xu, mỗi buổi tập một điểm.","我在每個杯子寫下名字。茶要兩枚金幣，修練一次要一點。"],
    iraAlly: ["A friend came to help. One point per lesson.","Wir haben Hilfe. Jede Lektion kostet einen Punkt.","Tenemos ayuda. Un punto por clase.","On nous aide. Un point par leçon.","Abbiamo aiuto. Un punto per lezione.","Recebemos ajuda. Um ponto por aula.","We krijgen hulp. Eén punt per les.","Mamy pomoc. Punkt za lekcję.","Yardım geldi. Her ders bir puan.","وصلت المساعدة. كل درس بنقطة.","Ada yang membantu. Satu poin tiap latihan.","助っ人が来たよ。修練は1ポイント。","도와줄 사람이 왔어. 훈련은 1점이야.","มีคนมาช่วยแล้ว ฝึกครั้งละแต้ม","Có người đến giúp. Mỗi buổi tập một điểm.","有人來幫忙了。修練一次要一點。"],
    iraSold: ["One more cup without a name. One point per lesson.","Noch ein namenloser Becher. Ein Punkt pro Lektion.","Otra taza sin nombre. Un punto por clase.","Encore une tasse sans nom. Un point par leçon.","Altra tazza senza nome. Un punto per lezione.","Outra xícara sem nome. Um ponto por aula.","Nog een beker zonder naam. Eén punt per les.","Kolejny kubek bez imienia. Punkt za lekcję.","Bir isimsiz fincan daha. Her ders bir puan.","كوب آخر بلا اسم. كل درس بنقطة.","Satu cangkir lagi tanpa nama. Satu poin tiap latihan.","また名のないカップ。修練は1ポイント。","또 이름 없는 잔이네. 훈련은 1점이야.","อีกถ้วยที่ไร้ชื่อ ฝึกครั้งละแต้ม","Thêm một tách vô danh. Mỗi buổi tập một điểm.","又一個無名杯。修練一次要一點。"],
    nao: ["I fit every piece I sell. Trade a keepsake for six extra coins.","Ich passe alles an. Ein Andenken bringt sechs Münzen extra.","Ajusto todo lo que vendo. Te doy seis monedas extra por un recuerdo.","J’ajuste chaque pièce vendue. Un souvenir vaut six pièces de plus.","Adatto tutto ciò che vendo. Sei monete extra per un ricordo.","Ajusto tudo que vendo. Dou seis moedas extras por uma lembrança.","Ik pas alles aan. Een aandenken levert zes extra munten op.","Dopasuję każdy zakup. Za pamiątkę dam sześć monet ekstra.","Her parçayı sana uyarlarım. Bir hatıra için altı para fazla veririm.","أضبط كل قطعة لك. أدفع ست عملات إضافية للتذكار.","Kupasangkan tiap barang. Kenang-kenangan bernilai enam koin tambahan.","買った物は装備しておく。形見を売ればコイン6枚を上乗せだ。","산 건 바로 장착해 줘. 기념품을 팔면 동전 여섯 개를 더 줄게.","ซื้อแล้วสวมให้เลย รับอีกหกเหรียญเมื่อขายของที่ระลึก","Tôi sẽ trang bị đồ bạn mua. Bán kỷ vật được thêm sáu xu.","買來的裝備我會幫你穿上。賣掉信物可多得六枚金幣。"],
    naoSold: ["I melted the metal down. I wish I could melt the names away.","Das Metall ist geschmolzen. Die Namen sind geblieben.","Fundí el metal. Ojalá pudiera fundir los nombres.","J’ai fondu le métal. Si je pouvais faire fondre les noms…","Ho fuso il metallo. Vorrei poter fondere i nomi.","Derreti o metal. Queria poder derreter os nomes.","Het metaal is gesmolten. Kon ik de namen maar smelten.","Metal da się stopić. Szkoda, że imion nie.","Madeni erittim. Keşke isimleri de eritebilsem.","أذبت المعدن. ليتني أستطيع إذابة الأسماء.","Logamnya sudah kulebur. Andai nama juga bisa kulebur.","金属は溶かせた。名前まで溶かせたらな。","금속은 녹였어. 이름도 녹일 수 있으면 좋겠어.","ฉันหลอมโลหะแล้ว อยากหลอมชื่อได้บ้าง","Tôi đã nung chảy kim loại. Ước gì có thể nung chảy cả những cái tên.","金屬熔化了。要是名字也能熔化就好了。"],
    reefAsk: ["The ray took my compass. Its needle points to my sister, even under the sea.","Der Rochen hat meinen Kompass. Er zeigt auf meine Schwester, sogar unter Wasser.","La raya se llevó mi brújula. Señala a mi hermana, incluso bajo el mar.","La raie a pris ma boussole. Elle indique où est ma sœur, même sous la mer.","La razza ha preso la bussola. L’ago indica mia sorella, anche sott’acqua.","A arraia levou minha bússola. A agulha aponta para minha irmã, até no fundo do mar.","De rog nam mijn kompas. De naald wijst naar mijn zus, zelfs onder zee.","Płaszczka zabrała kompas. Wskazuje moją siostrę nawet pod wodą.","Vatoz pusulamı aldı. İbre deniz altında bile kız kardeşimi gösterir.","أخذ الشفنين بوصلتي. تشير إبرتها إلى أختي حتى تحت البحر.","Pari membawa kompasku. Jarumnya menunjuk adikku, bahkan di bawah laut.","エイに羅針盤を奪われた。海の底でも針は妹を指すんだ。","가오리가 내 나침반을 가져갔어. 바닷속에서도 동생을 가리키는데.","กระเบนเอาเข็มทิศฉันไป มันชี้หาน้องสาวแม้อยู่ใต้ทะเล","Cá đuối lấy la bàn của tôi. Kim vẫn chỉ về em gái tôi cả dưới biển.","魟魚奪走了羅盤。即使在海底，指針也會指向妹妹。"],
    reefAlly: ["It points to the bell. I’ll guide your blade.","Er zeigt zur Glocke. Ich führe deine Klinge.","Señala la campana. Guiaré tu espada.","Elle pointe vers la cloche. Je guiderai ta lame.","Punta alla campana. Guiderò la tua lama.","Aponta para o sino. Vou guiar sua lâmina.","Hij wijst naar de klok. Ik leid je zwaard.","Wskazuje dzwon. Poprowadzę twoje ostrze.","Çanı gösteriyor. Kılıcına yön vereceğim.","تشير إلى الجرس. سأوجّه نصلك.","Arahnya ke lonceng. Akan kupandu pedangmu.","鐘を指している。君の剣を導こう。","종을 가리켜. 네 검을 이끌어 줄게.","มันชี้ไปที่ระฆัง ฉันจะนำทางดาบเธอ","Kim chỉ về phía chuông. Tôi sẽ dẫn đường cho kiếm của bạn.","它指向鐘。我會引導你的劍。"],
    reefSold: ["Without a bearing I can’t go after her. Sail alone.","Ohne Richtung kann ich ihr nicht folgen. Fahr allein.","Sin rumbo no puedo buscarla. Navega sin mí.","Sans cap, impossible de la chercher. Pars sans moi.","Senza rotta non posso cercarla. Parti senza di me.","Sem rumo, não posso procurá-la. Vá sem mim.","Zonder koers kan ik haar niet volgen. Vaar alleen.","Bez kursu jej nie znajdę. Płyń beze mnie.","Yönümü bilmeden onu arayamam. Yalnız git.","لا أستطيع البحث عنها دون اتجاه. أبحر وحدك.","Tanpa arah aku tak bisa mencarinya. Pergilah sendiri.","方角が分からず妹を探せない。一人で行って。","방향을 모르니 찾을 수 없어. 혼자 가.","ไม่รู้ทิศก็หาน้องไม่ได้ ไปคนเดียวเถอะ","Không biết hướng thì sao tìm em? Bạn đi một mình nhé.","沒了方向就找不到她。你自己走吧。"],
    groveAsk: ["The moth stole my kite. My father wrote our names on its tail.","Der Falter hat meinen Drachen. Vater schrieb unsere Namen auf den Schwanz.","La polilla robó mi cometa. Papá escribió nuestros nombres en la cola.","Le papillon a pris mon cerf-volant. Papa a écrit nos noms sur sa queue.","La falena ha rubato l’aquilone. Papà scrisse i nostri nomi sulla coda.","A mariposa roubou minha pipa. Papai escreveu nossos nomes na rabiola.","De mot stal mijn vlieger. Vader schreef onze namen op de staart.","Ćma skradła latawiec. Tata wypisał nasze imiona na ogonie.","Güve uçurtmamı çaldı. Babam kuyruğuna isimlerimizi yazmıştı.","سرقت العثة طائرتي الورقية. كتب أبي أسماءنا على ذيلها.","Ngengat mencuri layang-layangku. Ayah menulis nama kami di ekornya.","蛾が凧を盗んだ。しっぽに父が家族の名前を書いてくれたの。","나방이 내 연을 훔쳤어. 아버지가 꼬리에 가족의 이름을 썼거든.","ผีเสื้อขโมยว่าวไป พ่อเขียนชื่อพวกเราไว้ที่หาง","Bướm cắp mất diều. Cha đã viết tên chúng tôi trên đuôi diều.","絲蛾偷走我的風箏。爸爸在尾巴寫上全家的名字。"],
    groveAlly: ["I can read them! Take the red thread. It binds wounds.","Ich kann sie lesen! Der rote Faden schließt Wunden.","¡Puedo leerlos! Toma el hilo rojo. Cierra las heridas.","Je les lis ! Prends le fil rouge. Il referme les plaies.","Li leggo! Prendi il filo rosso. Chiude le ferite.","Consigo ler! Leve o fio vermelho. Ele fecha feridas.","Ik kan ze lezen! Neem de rode draad. Die sluit wonden.","Widzę je! Weź czerwoną nić. Zamyka rany.","Okuyabiliyorum! Kırmızı ipi al. Yaraları kapatır.","أستطيع قراءتها! خذ الخيط الأحمر لتضميد الجراح.","Bisa kubaca! Ambil benang merah ini untuk menutup luka.","読める！ 赤い糸をあげる。傷をふさぐよ。","읽을 수 있어! 이 붉은 실로 상처를 꿰매.","ฉันอ่านออกแล้ว! เอาด้ายแดงไว้เย็บแผลสิ","Đọc được rồi! Lấy chỉ đỏ này khâu vết thương đi.","我看得懂了！帶上紅線，能縫合傷口。"],
    groveSold: ["Our names are gone. I’ll tie a black ribbon for each.","Die Namen sind fort. Für jeden knote ich ein schwarzes Band.","Perdí los nombres. Ataré una cinta negra por cada uno.","Les noms ont disparu. Je nouerai un ruban noir pour chacun.","I nomi sono spariti. Annoderò un nastro nero per ciascuno.","Os nomes sumiram. Vou amarrar uma fita preta para cada um.","De namen zijn weg. Voor elke naam knoop ik een zwart lint.","Imiona zniknęły. Za każde zawiążę czarną wstążkę.","İsimler gitti. Her biri için siyah bir kurdele bağlayacağım.","ضاعت أسماؤنا. سأربط شريطًا أسود لكل اسم.","Nama kami hilang. Akan kuikat pita hitam untuk masing-masing.","名前が消えた。人数分の黒いリボンを結ぶよ。","이름이 사라졌어. 하나씩 검은 리본을 묶을게.","ชื่อหายไปแล้ว ฉันจะผูกโบดำให้แต่ละชื่อ","Tên biến mất rồi. Tôi sẽ buộc một dải đen cho mỗi tên.","名字都消失了。我要為每個名字繫上黑絲帶。"],
    kilnAsk: ["The crab guards a cup I fired for a child. I’ve forgotten which child.","Die Krabbe bewacht einen Becher. Für welches Kind habe ich ihn gebrannt?","El cangrejo guarda una taza que hice para un niño. ¿Para quién era?","Le crabe garde une tasse faite pour un enfant. J’ai oublié lequel.","Il granchio custodisce una tazza che feci per un bimbo. Non ricordo per chi.","O caranguejo guarda uma xícara que fiz para uma criança. Esqueci qual.","De krab bewaakt een beker die ik voor een kind bakte. Welk kind ook alweer?","Krab pilnuje kubka dla dziecka. Tylko dla którego?","Yengeç bir çocuğa yaptığım fincanı koruyor. Hangi çocuktu, unuttum.","يحرس السلطعون كوبًا صنعته لطفل. نسيت أي طفل.","Kepiting menjaga cangkir buatanku untuk seorang anak. Aku lupa anak yang mana.","カニが守るカップは子供のために焼いた。誰の子だっけ。","게가 지키는 잔은 아이에게 주려고 구웠어. 누구였더라?","ปูเฝ้าถ้วยที่ฉันเผาให้เด็กคนหนึ่ง ฉันลืมว่าใคร","Cua giữ chiếc tách tôi nung cho một đứa bé. Tôi quên mất là ai.","螃蟹守著我給孩子燒的杯子。忘了是哪個孩子。"],
    kilnAlly: ["My daughter’s teeth left these marks! Take my armor.","Die Zahnspuren meiner Tochter! Nimm meine Rüstung.","¡Son las marcas de los dientes de mi hija! Toma mi armadura.","Les traces de dents de ma fille ! Prends mon armure.","I segni dei denti di mia figlia! Prendi la mia armatura.","Marcas dos dentes da minha filha! Leve minha armadura.","Tandafdrukken van mijn dochter! Neem mijn pantser.","Ślady zębów mojej córki! Weź mój pancerz.","Kızımın diş izleri! Zırhımı al.","هذه آثار أسنان ابنتي! خذ درعي.","Bekas gigi putriku! Ambil zirahku.","娘の歯形だ！ この鎧を持っていって。","우리 딸의 이 자국이야! 내 갑옷을 가져가.","รอยฟันลูกสาวฉัน! เอาเกราะไปสิ","Dấu răng của con gái tôi! Hãy lấy giáp của tôi.","是女兒的齒痕！帶上我的盔甲。"],
    kilnSold: ["I’ll fire another cup. It won’t have those tiny teeth marks.","Ich brenne einen neuen Becher. Die kleinen Zahnspuren fehlen dann.","Haré otra taza. No tendrá esas pequeñas mordidas.","Je referai une tasse. Elle n’aura pas ces petites morsures.","Farò un’altra tazza. Non avrà quei piccoli morsi.","Farei outra xícara. Não terá aquelas mordidinhas.","Ik bak een nieuwe beker. Die mist die kleine tandafdrukken.","Wypalę nowy kubek. Nie będzie na nim tych małych śladów.","Yeni bir fincan yaparım. O küçük diş izleri olmayacak.","سأصنع كوبًا آخر. لن يحمل آثار تلك الأسنان الصغيرة.","Kubuat cangkir baru. Bekas gigitan kecil itu takkan ada.","また焼くよ。あの小さな歯形はもう付かないね。","다시 구울게. 그 작은 이 자국은 없겠지.","ฉันจะเผาถ้วยใหม่ แต่จะไม่มีรอยฟันเล็ก ๆ นั่น","Tôi sẽ nung tách khác. Sẽ không còn dấu răng bé xíu đó.","我會再燒一只杯子，但不會有那些小齒痕了。"],
    truth: ["The whale carries a drowned town. Each toll lends a living name to someone below. Free the bell from its chains.","Der Wal trägt eine versunkene Stadt. Jeder Schlag leiht den Toten einen Namen der Lebenden. Befreie die Glocke.","La ballena lleva un pueblo hundido. Cada toque presta un nombre vivo a los ahogados. Libera la campana.","La baleine porte une ville engloutie. Chaque coup prête un nom vivant aux noyés. Libère la cloche.","La balena porta una città sommersa. Ogni rintocco presta un nome vivo agli annegati. Libera la campana.","A baleia carrega uma cidade submersa. Cada toque empresta um nome vivo aos afogados. Solte o sino.","De walvis draagt een verzonken stad. Elke slag leent de verdronkenen een levende naam. Bevrijd de klok.","Wieloryb dźwiga zatopione miasto. Każde uderzenie pożycza topielcom imię żywego. Uwolnij dzwon.","Balina batık bir kasaba taşıyor. Her çan sesi boğulanlara yaşayan birinin adını ödünç veriyor. Çanı kurtar.","يحمل الحوت بلدة غارقة. كل دقة تعير الغرقى اسم حيّ. حرّر الجرس من قيوده.","Paus membawa kota tenggelam. Tiap dentang meminjamkan nama orang hidup kepada yang tenggelam. Bebaskan lonceng.","クジラは沈んだ町を運ぶ。鐘が鳴るたび、生者の名を溺れた人に貸す。鐘の鎖を解こう。","고래는 가라앉은 마을을 싣고 있어요. 종이 울릴 때마다 산 자의 이름을 익사자에게 빌려줘요. 종을 풀어 주세요.","วาฬแบกเมืองที่จมน้ำ ทุกครั้งที่ระฆังดัง คนตายจะยืมชื่อคนเป็น ปลดโซ่ระฆังสิ","Cá voi chở một thị trấn chìm. Mỗi hồi chuông cho người chết đuối mượn tên người sống. Hãy tháo xích chuông.","鯨魚背著沉沒的小鎮。每次鐘響都把活人的名字借給溺水者。解開鐘上的鎖鏈吧。"],
    fate: ["The last toll","Der letzte Schlag","La última campanada","Le dernier coup","L’ultimo rintocco","A última badalada","De laatste slag","Ostatnie uderzenie","Son çan sesi","الدقة الأخيرة","Dentang terakhir","最後の鐘","마지막 종소리","เสียงสุดท้าย","Hồi chuông cuối","最後一響"],
    last: ["Silence saves the harbor. Ring for the drowned, or unite three allies to sing for both shores.","Stille rettet den Hafen. Läute für die Toten oder sing mit drei Freunden für beide Ufer.","El silencio salva el puerto. Toca por los ahogados o reúne a tres aliados para cantar por ambas orillas.","Le silence sauve le port. Sonne pour les noyés ou chante avec trois alliés pour les deux rives.","Il silenzio salva il porto. Suona per gli annegati o canta con tre alleati per entrambe le rive.","O silêncio salva o porto. Toque pelos afogados ou cante com três aliados pelas duas margens.","Stilte redt de haven. Luid voor de verdronkenen of zing met drie bondgenoten voor beide oevers.","Cisza ocali port. Zadzwoń dla topielców lub zaśpiewaj z trójką sojuszników dla obu brzegów.","Sessizlik limanı kurtarır. Boğulanlar için çal ya da üç dostla iki kıyı için söyle.","الصمت ينقذ الميناء. دق للغرقى أو غنّ مع ثلاثة حلفاء للشاطئين.","Sunyi menyelamatkan pelabuhan. Bunyikan demi korban atau bernyanyi bersama tiga sekutu untuk kedua pantai.","静寂は港を救う。沈んだ人のために鳴らすか、仲間三人と両岸のために歌おう。","침묵은 항구를 구해요. 익사자를 위해 울리거나 동료 셋과 양쪽을 위해 노래하세요.","ความเงียบช่วยท่าเรือ ตีระฆังให้ผู้จมน้ำ หรือร้องเพลงกับเพื่อนสามคนเพื่อทั้งสองฝั่ง","Im lặng cứu cảng. Rung chuông cho người chết đuối hoặc hát cùng ba đồng minh cho cả hai bờ.","沉默能救港口。為溺水者敲鐘，或與三位盟友為兩岸歌唱。"],
    quiet: ["Silence the bell","Glocke zum Schweigen bringen","Silenciar la campana","Faire taire la cloche","Ferma la campana","Calar o sino","Stil de klok","Ucisz dzwon","Çanı sustur","أسكت الجرس","Diamkan lonceng","鐘を止める","종 멈추기","หยุดระฆัง","Ngừng chuông","讓鐘沉默"],
    ring: ["Ring for the drowned","Für die Toten läuten","Tocar por los ahogados","Sonner pour les noyés","Suona per gli annegati","Tocar pelos afogados","Luid voor de verdronkenen","Zadzwoń dla topielców","Boğulanlar için çal","دقّ للغرقى","Bunyikan demi korban","沈んだ人に鳴らす","익사자를 위해 울리기","ตีให้ผู้จมน้ำ","Rung cho người chết đuối","為溺水者敲鐘"],
    choir: ["Sing together","Gemeinsam singen","Cantar en grupo","Chanter ensemble","Cantate insieme","Cantar em grupo","Zing samen","Zaśpiewajcie razem","Birlikte söyle","غنّوا معًا","Bernyanyi bersama","一緒に歌う","함께 노래하기","ร้องเพลงด้วยกัน","Cùng hát","一起歌唱"],
    quietEnd: ["The harbor keeps its names. Under the pier, a small hand writes a question in the sand.","Der Hafen behält seine Namen. Unter dem Steg schreibt eine kleine Hand eine Frage in den Sand.","El puerto conserva sus nombres. Bajo el muelle, una manita escribe una pregunta en la arena.","Le port garde ses noms. Sous la jetée, une petite main trace une question dans le sable.","Il porto conserva i nomi. Sotto il molo una manina scrive una domanda sulla sabbia.","O porto mantém os nomes. Sob o cais, uma mãozinha escreve uma pergunta na areia.","De haven houdt haar namen. Onder de steiger schrijft een kleine hand een vraag in het zand.","Port zachowuje imiona. Pod pomostem mała dłoń pisze pytanie na piasku.","Liman isimlerini koruyor. İskele altında küçük bir el kuma bir soru yazıyor.","يحتفظ الميناء بأسمائه. تحت الرصيف تكتب يد صغيرة سؤالًا في الرمل.","Pelabuhan mempertahankan namanya. Di bawah dermaga, tangan kecil menulis pertanyaan di pasir.","港に名前が残る。桟橋の下で小さな手が砂に問いを書く。","항구는 이름을 지켜요. 부두 밑에서 작은 손이 모래에 질문을 써요.","ท่าเรือรักษาชื่อไว้ได้ ใต้สะพานมีมือเล็ก ๆ เขียนคำถามบนทราย","Cảng giữ được tên. Dưới cầu tàu, một bàn tay nhỏ viết câu hỏi trên cát.","港口保住了名字。碼頭下，一隻小手在沙上寫下問題。"],
    ringEnd: ["Voices rise from the deep. Ira sets out a cup for you and asks your name.","Stimmen steigen aus der Tiefe. Ira reicht dir einen Becher und fragt nach deinem Namen.","Suben voces de la fosa. Ira te sirve una taza y te pregunta cómo te llamas.","Des voix remontent de la fosse. Ira te tend une tasse et te demande ton nom.","Le voci salgono dalla fossa. Ira ti porge una tazza e ti chiede il nome.","Vozes sobem da fossa. Ira põe uma xícara na mesa e pergunta seu nome.","Stemmen stijgen uit de diepte. Ira zet een beker neer en vraagt je naam.","Z głębi dobiegają głosy. Ira podaje ci kubek i pyta o imię.","Derinlikten sesler yükseliyor. Ira sana bir fincan uzatıp adını soruyor.","تعلو أصوات من الأعماق. تضع إيرا كوبًا لك وتسألك عن اسمك.","Suara naik dari palung. Ira menyodorkan cangkir dan menanyakan namamu.","海溝から声が響く。イラがカップを置き、君の名を尋ねる。","심해에서 목소리가 들려요. 이라가 찻잔을 건네며 이름을 물어요.","เสียงลอยขึ้นจากร่องสมุทร ไอราวางถ้วยให้แล้วถามชื่อคุณ","Tiếng người vọng từ vực sâu. Ira đặt tách xuống và hỏi tên bạn.","深淵傳來人聲。伊拉替你放好杯子，問你叫什麼名字。"],
    choirEnd: ["Three friends call out the names. The whale answers with its own. At dawn, two towns share breakfast.","Drei Freunde rufen die Namen. Der Wal antwortet mit seinem eigenen. Morgens frühstücken zwei Städte zusammen.","Tres amigos gritan los nombres. La ballena responde con el suyo. Al alba, dos pueblos desayunan juntos.","Trois amis crient les noms. La baleine répond avec le sien. À l’aube, les deux villes déjeunent ensemble.","Tre amici gridano i nomi. La balena risponde col suo. All’alba due città fanno colazione insieme.","Três amigos gritam os nomes. A baleia responde com o dela. Ao amanhecer, duas cidades tomam café juntas.","Drie vrienden roepen de namen. De walvis antwoordt met zijn eigen naam. Bij dageraad ontbijten twee steden samen.","Trójka przyjaciół wykrzykuje imiona. Wieloryb odpowiada swoim. O świcie dwa miasta jedzą razem śniadanie.","Üç dost isimleri haykırıyor. Balina kendi adıyla yanıtlıyor. Şafakta iki kasaba birlikte kahvaltı ediyor.","ينادي ثلاثة أصدقاء بالأسماء. يرد الحوت باسمه. مع الفجر تفطر البلدتان معًا.","Tiga teman menyerukan nama. Paus membalas dengan namanya. Saat fajar, dua kota sarapan bersama.","三人が名前を呼ぶ。クジラも自分の名で応える。夜明け、二つの町が共に朝食をとる。","친구 셋이 이름을 불러요. 고래도 제 이름으로 대답해요. 새벽에 두 마을이 함께 아침을 먹어요.","เพื่อนสามคนขานชื่อ วาฬตอบด้วยชื่อของมัน ยามเช้าทั้งสองเมืองกินข้าวด้วยกัน","Ba người bạn gọi tên. Cá voi đáp lại bằng tên mình. Bình minh lên, hai thị trấn ăn sáng cùng nhau.","三位朋友呼喚那些名字。鯨魚用自己的名字回應。天亮時，兩座小鎮共進早餐。"],
    lantern: ["Luma’s lantern","Lumas Laterne","Farol de Luma","Lanterne de Luma","Lanterna di Luma","Lanterna de Luma","Luma’s lantaarn","Latarnia Lumy","Luma’nın feneri","فانوس لوما","Lentera Luma","ルマの灯り","루마의 등불","โคมของลูมา","Đèn của Luma","露瑪的提燈"],
    rescueHint: ["Pell’s sister Luma is adrift. Light all three shores, then signal from the harbor.","Pells Schwester Luma treibt im Meer. Entzünde alle drei Uferlichter und sende ein Signal vom Hafen.","Luma, hermana de Pell, está a la deriva. Ilumina las tres costas y envía señales desde el puerto.","Luma, la sœur de Pell, dérive. Éclaire les trois rives puis envoie un signal du port.","Luma, sorella di Pell, è alla deriva. Illumina le tre coste e invia segnali dal porto.","Luma, irmã de Pell, está à deriva. Ilumine as três costas e envie sinais do porto.","Luma, de zus van Pell, drijft rond. Verlicht de drie kusten en sein vanuit de haven.","Luma, siostra Pella, dryfuje. Rozświetl trzy brzegi, potem nadaj sygnał z portu.","Pell’in kardeşi Luma sürükleniyor. Üç kıyıyı aydınlat ve limandan işaret ver.","لوما أخت بيل تائهة في البحر. أضئ الشواطئ الثلاثة ثم أرسل إشارة من الميناء.","Luma, adik Pell, hanyut. Terangi tiga pantai lalu kirim sinyal dari pelabuhan.","ペルの妹ルマが漂流中。三つの岸を灯し、港から合図しよう。","펠의 동생 루마가 표류 중이에요. 세 해안을 밝히고 항구에서 신호를 보내세요.","ลูมาน้องสาวของเพลล์ลอยอยู่กลางทะเล จุดไฟทั้งสามฝั่งแล้วส่งสัญญาณจากท่าเรือ","Luma, em gái Pell, đang trôi dạt. Thắp đèn ở ba bờ rồi phát tín hiệu từ cảng.","佩爾的妹妹露瑪在海上漂流。點亮三處海岸，再從港口發出信號。"],
    riddle: ["Guide Luma home. Signal first from fire, then silk, then glass.","Lots Luma heim. Gib Signale von Feuer, dann Seide, dann Glas.","Guía a Luma. Envía señales desde el fuego, luego la seda y al final el cristal.","Guide Luma. Envoie les signaux depuis le feu, puis la soie et enfin le verre.","Guida Luma. Invia segnali dal fuoco, poi dalla seta e infine dal vetro.","Guie Luma. Envie sinais do fogo, depois da seda e por fim do vidro.","Leid Luma naar huis. Sein eerst vanuit vuur, dan zijde, dan glas.","Poprowadź Lumę. Ślij sygnał z ognia, potem z jedwabiu i ze szkła.","Luma’ya yol göster. Önce ateşten, sonra ipekten, sonra camdan işaret ver.","أرشد لوما. أرسل إشارة من النار ثم الحرير ثم الزجاج.","Pandu Luma. Beri sinyal dari api, lalu sutra, lalu kaca.","ルマを導こう。火、絹、硝子の順に合図を送って。","루마를 이끌어요. 불, 비단, 유리 순으로 신호를 보내세요.","นำทางลูมา ส่งสัญญาณจากไฟ ตามด้วยไหม แล้วจึงแก้ว","Dẫn Luma về. Phát tín hiệu từ lửa, rồi tơ, rồi thủy tinh.","引導露瑪回家。依序從火、絲、琉璃之地發出信號。"],
    wrong: ["No answer. Try another shore.","Keine Antwort. Versuch ein anderes Ufer.","Sin respuesta. Prueba otra costa.","Pas de réponse. Essaie une autre rive.","Nessuna risposta. Prova un’altra costa.","Sem resposta. Tente outra costa.","Geen antwoord. Probeer een andere kust.","Brak odpowiedzi. Spróbuj z innego brzegu.","Yanıt yok. Başka bir kıyıyı dene.","لا جواب. جرّب شاطئًا آخر.","Tak ada jawaban. Coba pantai lain.","応答なし。別の岸を試そう。","응답이 없어요. 다른 해안을 시도해 보세요.","ไม่มีการตอบ ลองฝั่งอื่น","Không có hồi đáp. Thử bờ khác.","沒有回應。試試其他海岸。"],
    found: ["Luma steps onto the pier. Pell lets go of the rope at last.","Luma betritt den Steg. Endlich lässt Pell das Seil los.","Luma pisa el muelle. Pell por fin suelta la cuerda.","Luma pose le pied sur la jetée. Pell lâche enfin la corde.","Luma sale sul molo. Pell lascia finalmente la corda.","Luma pisa no cais. Pell enfim solta a corda.","Luma stapt de steiger op. Pell laat eindelijk het touw los.","Luma wchodzi na pomost. Pell wreszcie puszcza linę.","Luma iskeleye çıkıyor. Pell sonunda ipi bırakıyor.","تخطو لوما على الرصيف. يترك بيل الحبل أخيرًا.","Luma menginjak dermaga. Pell akhirnya melepas tali.","ルマが桟橋に降りる。ペルはようやく綱を放した。","루마가 부두에 올라요. 펠은 드디어 밧줄을 놓아요.","ลูมาก้าวขึ้นท่าเรือ เพลล์ปล่อยเชือกได้เสียที","Luma bước lên cầu tàu. Cuối cùng Pell cũng buông dây.","露瑪踏上碼頭。佩爾終於鬆開了繩索。"],
    guidance: ["Show counter hints", "Kontertipps anzeigen", "Mostrar pistas de contraataque", "Afficher les ripostes", "Mostra contromosse", "Mostrar dicas de contra-ataque", "Toon tegenzetten", "Pokazuj kontry", "Karşı hamle ipuçları", "إظهار تلميحات الرد", "Tampilkan petunjuk balasan", "対処法を表示", "대응 힌트 표시", "แสดงวิธีรับมือ", "Hiện gợi ý phản đòn", "顯示應對提示"],
    controls: ["Tap an emblem or action. Use 1–4 or arrows and Enter. J opens the journal, P pauses, M toggles sound, Esc goes back.","Tippe auf ein Symbol oder eine Aktion. Nutze 1–4 oder Pfeile und Eingabe. J Logbuch, P Pause, M Ton, Esc zurück.","Toca un símbolo o acción. Usa 1–4 o flechas e Intro. J diario, P pausa, M sonido, Esc volver.","Touche un symbole ou une action. Utilise 1–4 ou les flèches et Entrée. J carnet, P pause, M son, Échap retour.","Tocca un simbolo o un’azione. Usa 1–4 o frecce e Invio. J diario, P pausa, M audio, Esc indietro.","Toque num símbolo ou ação. Use 1–4 ou setas e Enter. J diário, P pausa, M som, Esc voltar.","Tik op een symbool of actie. Gebruik 1–4 of de pijlen en Enter. J logboek, P pauze, M geluid, Esc terug.","Dotknij symbolu lub akcji. Użyj 1–4 albo strzałek i Enter. J dziennik, P pauza, M dźwięk, Esc wstecz.","Simgeye veya eyleme dokun. 1–4 ya da yön tuşları ve Enter. J günlük, P duraklat, M ses, Esc geri.","المس رمزًا أو إجراءً. استخدم 1–4 أو الأسهم وEnter. السجل J والتوقف P والصوت M والرجوع Esc.","Ketuk lambang atau aksi. Gunakan 1–4 atau panah dan Enter. J jurnal, P jeda, M suara, Esc kembali.","印か行動をタップ。1〜4または矢印とEnterで選択。Jで日誌、Pで一時停止、Mで音、Escで戻る。","표식이나 행동을 누르세요. 1~4 또는 방향키와 Enter로 선택해요. J 일지, P 일시 정지, M 소리, Esc 뒤로.","แตะสัญลักษณ์หรือการกระทำ ใช้ 1–4 หรือลูกศรและ Enter กด J ดูบันทึก P หยุด M เสียง Esc กลับ","Chạm biểu tượng hoặc hành động. Dùng 1–4 hoặc phím mũi tên và Enter. J nhật ký, P tạm dừng, M âm thanh, Esc quay lại.","輕觸標記或動作。按 1–4 或方向鍵與 Enter 選擇。J 日誌、P 暫停、M 音效、Esc 返回。"]
  };
})();
