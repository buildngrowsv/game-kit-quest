import { CLEAR, paint, sheet, line, polygon, oval, shade, noise, mix, clamp, tau, rgb } from "./raster.mjs";
import { portrait } from "./faces.mjs";
import { wood, stone, weave, leather, skin, metal, scales } from "./surfaces.mjs";

function crest() {
  // The applique shares the sail's cloth vertices. Negative space must stay transparent.
  const badge = paint(() => CLEAR, 224, 288);
  const red = 0x9b2d25, teal = 0x103f46, gold = 0xffdc88;
  oval(badge, teal, .5,.47,.456,.354);
  oval(badge, CLEAR, .5,.47,.416,.323);
  oval(badge, red, .5,.266,.076,.06);
  oval(badge, CLEAR, .5,.266,.036,.027);
  oval(badge, red, .5,.647,.069,.054);
  polygon(badge, teal, [[.213,.609],[.297,.537],[.339,.367],[.402,.311],[.5,.29],[.598,.311],
    [.661,.367],[.703,.537],[.787,.609],[.787,.649],[.213,.649]]);
  for (const s of [-1,1]) {
    line(badge, red, .018, [[.5+s*.33,.391],[.5+s*.37,.346],[.5+s*.428,.317]]);
    line(badge, red, .018, [[.5+s*.338,.473],[.5+s*.46,.473]]);
    line(badge, red, .018, [[.5+s*.15,.804],[.5+s*.082,.86],[.5,.89]]);
  }
  line(badge, gold, .019, [[.277,.598],[.723,.598]]);
  polygon(badge, gold, [[.469,.457],[.5,.328],[.531,.457],[.5,.55]]);
  line(badge, red, .013, [[.5,.389],[.5,.457]]);
  return badge;
}

function whitecaps(u,v,g) {
  // A linear mask. Two distorted contours break up long white wake ribbons.
  const swell = noise(u,v,5,8);
  const foam = noise(u+.13*swell, v+.09*swell, 15,22);
  const froth = noise(u+foam*.06, v, 47,63) + .17*g;
  const curl = clamp(1 - 9*Math.abs(foam + .19*froth));
  const bubbles = clamp(1 - 8*Math.abs(froth));
  const value = 16 + 172*curl + (74 + 102*swell)*bubbles + 16*g;
  return rgb(value,value,value);
}

function nacre(u,v,g) {
  const flow = v + .17 * noise(u,v,4,6) + .038 * noise(u,v,13);
  const pearl = mix(0x89b5b2,0xf6cfca,.5+.5*Math.cos(tau*7*flow));
  return shade(pearl,22*Math.cos(tau*31*flow)+21*g);
}

function quayFaces() {
  // Mesh registration order follows the UV sheet. Eyes and eyebrows use separate geometry.
  const cast = [
    [0xc08868,266,66,184,272,330], [0xbb8059,260,65,188,276,329], [0xb4715c,258,64,188,276,332],
    [0xdca180,270,66,191,287,343], [0x834d37,265,71,185,280,339], [0xda9b70,266,68,187,281,338],
  ];
  return sheet(cast.map(([base,...marks], i) => portrait(base, marks.map(n => n/512),
    { relief:true, older:i===2, expression:i===0 ? .08 : .37 })), 3, 160);
}

export const materials = {
  crest, quayFaces,
  gneiss: () => paint(stone(0x777e88,0x3e4c52)),
  patina: () => paint(metal(0xc58844,0x27766a)),
  whitecaps: () => paint(whitecaps),
  linen: () => paint(weave(0xc7ae94)),
  cedar: () => paint(wood(0x835033)),
  nacre: () => paint(nacre),
  oilskin: () => paint(weave(0xd3a469)),
  saddlery: () => paint(leather(0x92583b)),
  // Ray and moth above crab and whale. Keep these close to the local dye levels.
  tideskin: () => sheet([scales(0x669aa4,0xd3ece0,0x418486), weave(0xd3b58b),
    metal(0xcf774a,0x89372a), stone(0x597f95,0xb7e3ea)]),
  // The weather shader samples staves directly as normalized bytes.
  staves: () => sheet([wood(0xac886b), stone(0xe7deca,0x9b856d,.69),
    stone(0x838182,0x534d4f), weave(0xb9ad99)]),
  quayCloth: () => sheet([weave(0xc1b09e), leather(0x7d422a), skin(0xd49471), weave(0xba925e,32)]),
};
