import { crc32, deflateSync } from "node:zlib";

// Draw new demo art directly from slot names. The same symbol stays
// identifiable when a game crops the shot, reflects it or switches cameras.
const backgrounds = new Set(["lobby", "garden", "ballroom", "lift", "heistHorizon", "harbor", "storm", "dawn", "coast"]);
const palette = ["#F69A36", "#5AC2B8", "#E8516A", "#89A8FF", "#E7D23B", "#AD87E4", "#69C478"];

function chunk(type, data) {
  const bytes = Buffer.concat([Buffer.from(type), data]);
  const header = Buffer.alloc(4);
  header.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(bytes));
  return Buffer.concat([header, bytes, checksum]);
}

function color(hex) {
  return Buffer.from(hex.slice(1), "hex");
}

export function art(key, index) {
  const sky = backgrounds.has(key);
  const width = sky ? 480 : 160;
  const height = sky ? 300 : 160;
  const stride = width * 4 + 1;
  const pixels = Buffer.alloc(stride * height);
  const accent = color(palette[index % palette.length]);
  const shade = color("#19243E");
  const light = color("#FFF0C7");
  const rim = color("#5B7096");

  function paint(x, y, rgb, alpha = 255) {
    const at = y * stride + 1 + x * 4;
    pixels.set(rgb, at);
    pixels[at + 3] = alpha;
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const v = y / height;
      if (sky) {
        const horizon = 0.57 + 0.06 * Math.sin(u * 12 + index);
        const tower = 0.21 + 0.28 * Math.abs(Math.cos(Math.floor(u * 13) + index));
        const window = x % 37 < 18 && y % 27 < 11;
        const sun = (u - 0.66) ** 2 + ((v - 0.27) * 0.625) ** 2 < 0.009;
        if (v > horizon) paint(x, y, y % 16 === 0 ? rim : shade);
        else if (v > tower && Math.abs(u - 0.66) > 0.13) paint(x, y, window ? accent : shade);
        else if (sun) paint(x, y, light);
        else paint(x, y, accent.map(value => Math.round(value * (0.4 + v * 0.8))));
        continue;
      }
      const dx = u - 0.5;
      const dy = v - 0.5;
      const radius = Math.hypot(dx, dy);
      if (key === "koi") {
        if ((dx / 0.43) ** 2 + (dy / 0.22) ** 2 < 1) {
          paint(x, y, dx > 0.18 && Math.hypot(dx - 0.25, dy + 0.08) < 0.03 ? shade :
            Math.sin(dx * 22 + dy * 5) > 0.6 ? light : accent);
        }
      } else if (/^(guest|mira|heistSilk|heistBolt|ferryman)$/.test(key)) {
        if (Math.hypot(dx, dy + 0.2) < 0.16) paint(x, y, light);
        else if (dy > -0.04 && Math.abs(dx) < 0.16 + dy * 0.3) paint(x, y, accent);
      } else if (radius < 0.45) {
        const spokes = 3 + index;
        const border = radius > 0.4 || radius < 0.08;
        const point = Math.cos(Math.atan2(dy, dx) * spokes) > 0.3;
        paint(x, y, border ? light : point ? accent : shade);
      }
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const bytes = Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", header), chunk("IDAT", deflateSync(pixels)), chunk("IEND", Buffer.alloc(0)),
  ]);
  return "data:image/png;base64," + bytes.toString("base64");
}
