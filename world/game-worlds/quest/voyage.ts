import type { WalkTarget } from "./footpath";
import type { WorldContext, WorldState } from "../../src/lib/game-studio/worlds/contract";
import { bit, count, moves, nearest, type Helm } from "./chart";

export type Page = "sea" | "pier" | "walk" | "interview" | "lamps" | "signal" | "forge" | "inn" |
  "fight" | "lost" | "offer" | "choice" | "ending";
export type Ending = "" | "raised" | "quiet" | "choir";
export type Rules = ReturnType<typeof readRules>;
export function readRules({config, seed}: Pick<WorldContext, "config" | "seed">) {
  return {
    seed, mother: config.relationship === "mother", key: config.keepsake === "key",
    answer: config.answerCue === "bells" ? "bells" as const : "choir" as const,
    strike: Number(config.strikePower), enemy: Number(config.enemyPower), whale: Number(config.guardianHealth),
    coins: Number(config.startingCoins), hints: !!config.guidance,
  };
}

export interface Journey extends Helm {
  page: Page; port: number; time: number; started: boolean;
  hp: number; tea: number; coins: number; points: number; power: number; life: number;
  blade: boolean; cloak: boolean; interviewed: number; returned: number; sold: number;
  lamps: number[]; signal: number; enemyHp: number; turn: number; ending: Ending;
  guidance: boolean; contrast: boolean; reduced: boolean; larger: boolean;
}
export function fresh(rules: Rules): Journey {
  return {
    page: "sea", port: 0, course: 1, x: 1.6, z: 56, heading: -0.938, speed: 0, rudder: 0,
    assist: false, sail: false, time: 0, started: false, hp: 100, tea: 1,
    coins: rules.coins, points: 0, power: 0, life: 0, blade: false, cloak: false,
    interviewed: 0, returned: 0, sold: 0, lamps: [2, 5, 0], signal: 0,
    enemyHp: 0, turn: 0, ending: "", guidance: rules.hints, contrast: false,
    reduced: typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
    larger: false,
  };
}
export const settled = (s: Journey) => s.returned | s.sold;
export const maxLife = (s: Journey) => 100 + s.life * 18 + (s.returned & 2 ? 25 : 0);
export const power = (s: Journey, rules: Rules) => rules.strike + (s.returned & 1 ? 4 : 0) +
  (s.blade ? 9 : 0) + s.power * 3 + (s.signal === 3 ? 5 : 0);
export const armour = (s: Journey) => (s.cloak ? 7 : 0) + (s.returned & 4 ? 4 : 0);
export const enemyMax = (s: Journey, r: Rules) => [0, 60, 78, 96, r.whale][s.port];
export const phase = (s: Journey, r: Rules) => s.port !== 4 ? 0 :
  s.enemyHp <= r.whale * 0.34 ? 2 : s.enemyHp <= r.whale * 0.67 ? 1 : 0;
export const tell = (s: Journey, r: Rules) =>
  ((r.seed % 3 + 3) + s.port - 1 + s.turn + phase(s, r)) % 3;
export const token = (i: number, r: Rules) => i === 1 ? (r.key ? "key" : "compass") : i === 2 ? "kite" : "cup";
export const canSing = (s: Journey) => s.returned === 7;
export const openDoor = (s: Journey, rules: Rules) =>
  rules.key && !!(s.returned & 1) && (s.ending === "raised" || s.ending === "choir");
export const rescue = (s: Journey) => s.lamps.every(l => l === 7);
export const recommended = (s: Journey) =>
  s.ending ? 0 : [1, 2, 3].find(i => !(settled(s) & bit(i))) ?? (rescue(s) && s.signal < 3 ? 0 : 4);

// Build revisions already have distinct host slots. A carried checkpoint forks
// the voyage at the exact prior decision, retaining the previous edition in it.
const integer = (v: number, max: number) => Number.isInteger(v) && v >= 0 && v <= max;
export function decode(raw: unknown, rules: Rules): Journey | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Journey;
  const base = fresh(rules);
  for (const k of Object.keys(base) as (keyof Journey)[]) {
    if (!Object.hasOwn(s, k) || typeof s[k] !== typeof base[k]) return null;
  }
  if (!["sea","pier","walk","interview","lamps","signal","forge","inn","fight","lost","offer","choice","ending"].includes(s.page) ||
    !["","raised","quiet","choir"].includes(s.ending) ||
    !integer(s.port, 4) || !integer(s.course, 4) || !integer(s.signal, 3) ||
    ![s.interviewed,s.returned,s.sold].every(mask => integer(mask, 7)) || (s.returned & s.sold) ||
    (settled(s) & ~s.interviewed) || !Array.isArray(s.lamps) || s.lamps.length !== 3 ||
    !s.lamps.every(k => integer(k, 7)) || (s.signal > 0 && !rescue(s)) ||
    !integer(s.power, 3) || !integer(s.life, 3) || !integer(s.tea, 6) ||
    !integer(s.coins, 36) || !integer(s.points, 6) ||
    s.points + s.power + s.life !== count(settled(s)) + s.lamps.filter(k => k === 7).length ||
    !integer(s.hp, maxLife(s)) || (s.hp === 0) !== (s.page === "lost") ||
    !integer(s.enemyHp, enemyMax(s, rules)) || !integer(s.turn, 100) ||
    ![s.x,s.z,s.heading,s.time,s.speed,s.rudder].every(Number.isFinite) ||
    Math.hypot(s.x,s.z) > 87 || Math.abs(s.heading) > Math.PI || s.time < 0 ||
    Math.abs(s.rudder) > 1 || s.speed < 0 || s.speed > 14) return null;
  if ((s.page === "fight" || s.page === "lost") &&
    (!s.port || (settled(s) & bit(s.port)) || !s.enemyHp || !!s.ending ||
      (s.port === 4 ? settled(s) !== 7 : !(s.interviewed & bit(s.port))))) return null;
  if (["interview","offer","lamps"].includes(s.page) && !bit(s.port)) return null;
  if (s.page === "offer" && ((settled(s) & bit(s.port)) || !(s.interviewed & bit(s.port)))) return null;
  if (["forge","inn","signal"].includes(s.page) && s.port !== 0) return null;
  if (s.page==="walk"&&s.port===4) return null;
  if ((s.page === "choice" || s.page === "ending") && s.port !== 4) return null;
  if ((s.page === "choice" || s.ending) && settled(s) !== 7) return null;
  if ((s.page === "ending" && !s.ending) || (s.ending === "choir" && !canSing(s))) return null;
  const clean = Object.fromEntries(Object.keys(base).map(k => [k, s[k as keyof Journey]])) as unknown as Journey;
  return { ...clean, lamps: [...s.lamps] };
}

export function openBook(raw: WorldState | null, rules: Rules) {
  const edition = JSON.stringify(rules);
  const compatible = raw?.id === "quest" && raw.version === 1;
  const old = compatible && typeof raw.edition === "string" && raw.edition.length < 512 ? raw.edition : "";
  const same = old === edition;
  const priorState = decode(raw?.journey, rules);
  const returnPoint = decode(raw?.decision, rules);
  const decision = returnPoint?.page === "choice" && !returnPoint.ending ? returnPoint : null;
  const previous = same ? raw?.previous : raw;
  const retained = previous && typeof previous === "object" ? previous as WorldState : null;
  const source = retained?.id === "quest" && retained.version === 1 &&
    typeof retained.edition === "string" && retained.edition.length < 512 ? retained : null;
  const backup = source && decode(source.journey, rules);
  // Do not nest old saves or arbitrary user properties into a new edition.
  const archive = backup && source ? {id:"quest",version:1,edition:source.edition,journey:backup,
    decision:decode(source.decision, rules)} : null;
  const state = old && priorState ? { ...(!same && priorState.ending && decision ? decision : priorState) } : fresh(rules);
  return { state, decision, archive, edition };
}
export function checkpoint(book: ReturnType<typeof openBook>): WorldState {
  return { id: "quest", version: 1, edition: book.edition, journey: { ...book.state, lamps:[...book.state.lamps] },
    decision: book.decision, previous: book.archive };
}

export type Effect = "cloth" | "answer" | "call" | "clash" | "undertow" | "toll" | "crossing";
export function act(s: Journey, r: Rules, id: string, near: WalkTarget): Effect | null {
  if(s.page==="walk"&&id!=="back"&&id!==near)return null;
  const mask = bit(s.port);
  const fight = () => {
    s.page = "fight"; s.enemyHp = enemyMax(s, r); s.turn = 0;
    return "undertow" as const;
  };
  const rest = () => { s.hp = maxLife(s); };
  switch (s.page) {
    case "sea": {
      if (id === "sail" || id === "stop") {
        s.sail = id === "sail"; s.assist = false;
        return "cloth";
      }
      if (id === "course") { s.sail = s.assist = true; return "call"; }
      if (id === "listen") return "call";
      if (id === "moor") {
        const i = nearest(s);
        if (i < 0) return null;
        s.port = i; s.page = "pier"; s.sail = s.assist = false; s.speed = s.rudder = 0;
        s.course = i;
        return i === 4 ? "toll" : i === 0 && (s.returned || s.ending) ? "answer" : "cloth";
      }
      break;
    }
    case "walk":
    case "pier": {
      if(id==="walk"&&s.port!==4){s.page="walk";return "cloth";}
      if (id === "sail") {
        s.page = "sea"; s.course = recommended(s);
        if (s.course === s.port) s.course = s.port === 0 ? 1 : 0;
        return "cloth";
      }
      if (s.port === 0) {
        if (id === "forge" || id === "inn" || id === "signal") s.page = id;
        if (id === "listen") return "answer";
      } else if (s.port === 4) {
        if (id === "fight" && settled(s) === 7 && !s.ending) return fight();
        if (id === "ending" && s.ending) { s.page = "ending"; return "answer"; }
      } else if (id === "interview") {
        if (!(s.interviewed & mask)) s.tea = Math.min(6, s.tea + 1);
        s.interviewed |= mask;
        s.page = "interview";
        return "call";
      } else if (id === "lamps") s.page = "lamps";
      else if (id === "fight" && (s.interviewed & mask) && !(settled(s) & mask)) return fight();
      break;
    }
    case "interview":
      if (id === "fight" && !(settled(s) & mask)) return fight();
      if (id === "lamps") s.page = "lamps";
      break;
    case "lamps": {
      const index = ["lamp0","lamp1","lamp2"].indexOf(id);
      const i = s.port - 1;
      if (index >= 0 && s.lamps[i] !== 7) {
        s.lamps[i] ^= [3,7,6][index];
        if (s.lamps[i] === 7) { s.points++; s.tea = Math.min(6, s.tea + 1); }
        return "call";
      }
      break;
    }
    case "signal": {
      const note = ["reef","grove","kiln"].indexOf(id);
      if (note >= 0 && rescue(s) && s.signal < 3) {
        if (note === 2 - s.signal) s.signal++;
        return s.signal === 3 ? "answer" : "call";
      }
      break;
    }
    case "forge":
      if (id === "blade" && !s.blade && s.coins >= 7) { s.coins -= 7; s.blade = true; }
      if (id === "cloak" && !s.cloak && s.coins >= 6) { s.coins -= 6; s.cloak = true; }
      break;
    case "inn":
      if (id === "rest") rest();
      if (id === "tea" && s.tea < 6 && s.coins >= 2) { s.coins -= 2; s.tea++; }
      if (id === "power" && s.points && s.power < 3) { s.points--; s.power++; }
      if (id === "life" && s.points && s.life < 3) { s.points--; s.life++; s.hp += 18; }
      break;
    case "lost":
      rest();
      if (id === "retry") return fight();
      s.page = "pier";
      break;
    case "fight": {
      if (id === "tea" && s.tea > 0 && s.hp < maxLife(s)) {
        s.hp = Math.min(maxLife(s), s.hp + 45); s.tea--;
        return null;
      }
      if (id === "retreat") { s.page = "pier"; s.enemyHp = 0; return "cloth"; }
      const move = moves.findIndex(k => k === id);
      if (move < 0) return null;
      if (move === tell(s, r)) {
        const damage = power(s, r) + [0, Math.ceil(power(s, r) * 0.65), 4][move];
        s.enemyHp = Math.max(0, s.enemyHp - damage);
      } else {
        const force = r.enemy + 2 * s.port + phase(s, r) * 4;
        s.hp = Math.max(0, s.hp - Math.round(force * (1 - armour(s) * 0.04)));
      }
      s.turn++;
      if (!s.hp) s.page = "lost";
      if (!s.enemyHp) s.page = s.port === 4 ? "choice" : "offer";
      return "clash";
    }
    case "offer":
      if (id === "give" || id === "trade") {
        if (id === "give") {
          s.returned |= mask;
          if (mask === 2) s.hp += 25;
        } else s.sold |= mask;
        s.coins += id === "give" ? 2 : 8; s.points++; s.page = "interview";
        return id === "give" ? "answer" : "cloth";
      }
      break;
    case "choice":
      if (id === "raised" || id === "quiet" || (id === "choir" && canSing(s))) {
        s.ending = id; s.page = "ending";
        return id === "quiet" ? "cloth" : id === "raised" ? "toll" : "answer";
      }
      break;
    case "ending":
      if (id === "sail") { s.page = "sea"; s.course = 0; }
      break;
  }
  if (id === "back" && ["walk","interview","lamps","inn","forge","signal","ending"].includes(s.page)) s.page = "pier";
  return null;
}
