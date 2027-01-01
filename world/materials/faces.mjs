import { clamp, mix, shade } from "./raster.mjs";

// A portrait is painted into UV space. Span is half the eye separation.
// The optional relief pass leaves the whites and pupils to the moving eye meshes.
export function portrait(base, [cx, span, eyes, nose, lips], {
  expression = 0, open = false, older = false, relief = false, brow = eyes - .52 * span,
} = {}) {
  const ink = mix(0x1d1018, base, older ? .47 : .12);
  const blush = mix(base, 0xc93c36, .36);
  const lip = mix(base, 0x961e2b, .64);
  const glint = mix(base, 0xffecc2, .32);
  return (u, v, g) => {
    const x = (u - cx) / span, w = Math.abs(x), e = w - 1;
    const y = (v - eyes) / span, n = (v - nose) / span;
    const cheek = clamp(1 - (e - .2) ** 2 - ((n + .24) * 1.43) ** 2);
    let c = mix(base, blush, cheek * .86);
    if (w > 1.63 + .16 * y || y > 2.6) c = shade(c, -13);
    if (w < .14 && y > -.16 && n < -.19) c = mix(c, glint, .55);
    if (w < .39 && n > -.18 && n < .081) {
      c = n < -.034 ? glint : shade(base, -29);
      if (Math.abs(w - .27) < .099 && n > -.022) c = ink;
    }
    // Tapered eyebrows and the shadow below the lid.
    const arch = (v - brow) / span - .48 * (e - .04) ** 2 - expression * .13 * e;
    if (Math.abs(arch) < .093 - .15 * e * e && Math.abs(e) < .643) c = ink;
    if (Math.abs(e) < .6 && Math.abs(y) < .26 - .65 * e * e) c = shade(c, -25);
    if (!relief) {
      const lid = y + .061 * e;
      const gap = .156 - .75 * e * e;
      if (gap > 0 && Math.abs(lid) < gap + .04) {
        c = lid < -gap ? ink : 0xf1dfc8;
        if (e * e + lid * lid < .026) c = 0x42211d;
        if (e * e + lid * lid < .012) c = 0x191017;
        if ((e + .052) ** 2 + (lid + .068) ** 2 < .0022) c = 0xfff5d9;
      }
    }
    if (older && Math.abs(e) < .49 && Math.abs(y - .362 + .45 * e * e) < .032) c = shade(c, -26);
    const m = (v - lips) / span + expression * .31 * x * x;
    const width = open ? .46 : .68;
    const height = (open ? .34 : .142) * (1 - (w / width) ** 2);
    if (Math.abs(m) < height) {
      c = m < 0 ? lip : mix(lip, glint, .45);
      if (Math.abs(m) < height * (open ? .74 : .24)) c = 0x4c161c;
      if (open && m < -.28 * height && m > -.67 * height) c = 0xf6e1be;
    }
    if (w < .32 && Math.abs(m - .35) < .052) c = glint;
    return shade(c, 11 * g);
  };
}
