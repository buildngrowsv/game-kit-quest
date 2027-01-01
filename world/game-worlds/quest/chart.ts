// All distances are metres. Positions are pier tips. Local +Z points out to sea.
export const harbours = [
  { id: "home", name: "port", x: 0, z: 68, yaw: Math.PI, colour: "#ffd393" },
  { id: "reef", name: "reef", x: -76, z: -8, yaw: Math.PI / 2, colour: "#78ffe6" },
  { id: "grove", name: "grove", x: 0, z: -76, yaw: 0, colour: "#ffadc5" },
  { id: "kiln", name: "kiln", x: 76, z: -8, yaw: -Math.PI / 2, colour: "#ff9964" },
  { id: "deep", name: "deep", x: 0, z: -5, yaw: 0, colour: "#fae9be" },
] as const;
export const family = ["Pell", "Mio", "Sola"] as const;
export const guardians = ["ray", "moth", "crab", "whale"] as const;
export const moves = ["slash", "parry", "pierce"] as const;
export const tells = ["spark", "surge", "shell"] as const;
export const bit = (port: number) => port >= 1 && port <= 3 ? 1 << (port - 1) : 0;
export const count = (mask: number) => (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
export const turn = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export type Position = { x: number; z: number };
export type Helm = Position & {
  course: number; heading: number; speed: number; rudder: number; assist: boolean; sail: boolean;
};
export const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.z - b.z);
export const bearing = (a: Position, b: Position) => Math.atan2(b.x - a.x, a.z - b.z);
export function at(port: number, side: number, outward: number) {
  const pier = harbours[port];
  const c = Math.cos(pier.yaw), s = Math.sin(pier.yaw);
  return { x: pier.x + c * side + s * outward, z: pier.z - s * side + c * outward };
}

export const anchorages = harbours.map((_, i) => at(i, 0, i === 4 ? 12 : 6.2));
export function nearest(boat: Position) {
  let best = -1, d = Infinity;
  for (let i = 0; i < harbours.length; i++) {
    const r = distance(boat, harbours[i]);
    if (r < d && r <= (i === 4 ? 17 : 13)) { best = i; d = r; }
  }
  return best;
}

// The outer shoals guide a hull back around the headlands. A circular belfry
// exclusion also gives the rudder a working turning basin under assisted sail.
const tower = harbours[4];
const land = harbours.slice(0, 4).map((_, i) => at(i, 0, -24));
export function constrain(p: Position, padding: number) {
  const radius = Math.hypot(p.x, p.z);
  if (radius > 86) { p.x *= 86 / radius; p.z *= 86 / radius; }
  function push(centre: Position, limit: number) {
    const d = distance(p, centre);
    if (d >= limit) return;
    const angle = bearing(centre, p);
    p.x = centre.x + Math.sin(angle) * limit;
    p.z = centre.z - Math.cos(angle) * limit;
  }
  push(tower, 5.8 + padding);
  for (let i = 0; i < land.length; i++) {
    push(land[i], 21.75 + padding);
    push(harbours[i], 2.35 + padding);
  }
}
export function wind(t: number, seed: number, p: Position) {
  const angle = 0.85 * Math.sin(t * 0.095 + seed * 0.13) - 0.68;
  const gust = Math.sin(p.x * 0.09 + p.z * 0.055 - t * 0.83);
  const lee = Math.min(1, ...land.map(point => distance(p, point) / 41));
  return { angle, power: (0.88 + gust * 0.12) * lee };
}
export function sail(boat: Helm, helm: number, air: ReturnType<typeof wind>, dt: number) {
  if (helm) boat.assist = false;
  const target = anchorages[boat.course];
  let steer = helm;
  let drive = 1;
  if (boat.assist) {
    let desired = bearing(boat, target);
    const gap = distance(boat, target);
    const toTower = distance(boat, tower);
    const offset = turn(bearing(boat, tower) - desired);
    // Choose the nearer tangent when the straight course crosses the tower.
    if (gap > 6 && Math.cos(offset) > 0 && toTower * Math.cos(offset) < gap &&
        Math.abs(Math.sin(offset)) * toTower < 13) {
      desired = bearing(boat, tower) - (offset < 0 ? -1 : 1) * Math.asin(Math.min(1, 13 / toTower));
    }
    const delta = turn(desired - boat.heading);
    steer = clamp(delta * 2.6, -1, 1);
    drive = clamp(1 - Math.abs(delta) * 0.82, 0, 1) * clamp(gap / 11, 0.26, 1);
    if (gap < 2.25) boat.assist = boat.sail = false;
  }
  boat.rudder += (steer - boat.rudder) * (1 - Math.exp(-dt * 7));
  boat.heading = turn(boat.heading + boat.rudder * dt * (1.64 - boat.speed * 0.036));
  const trim = 0.74 + 0.22 * Math.cos(boat.heading - air.angle);
  const speed = boat.sail ? drive * (5.4 + 8.2 * trim * air.power) : 0;
  boat.speed += (speed - boat.speed) * (1 - Math.exp(-dt * (speed > boat.speed ? 1.05 : 2.85)));
  if (boat.speed < 0.02 && !boat.sail) boat.speed = 0;
  const drift = air.power * Math.sin(air.angle - boat.heading) * (boat.assist ? 0.025 : 0.085);
  boat.x += Math.sin(boat.heading + drift) * boat.speed * dt;
  boat.z -= Math.cos(boat.heading + drift) * boat.speed * dt;
  const x = boat.x, z = boat.z;
  constrain(boat, 1.8);
  if (Math.hypot(x - boat.x, z - boat.z) > dt * 0.5) boat.speed *= 0.81;
}
