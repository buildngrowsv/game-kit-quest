export const game = "quest";

export function measure({ spans }, { rows, tick, assert }) {
  return rows(spans).map(({ from, to, bins }) => {
    assert(typeof from === "string" && typeof to === "string");
    let count = 0;
    let max = -1;
    for (const bin of rows(bins)) {
      const [tenths, n] = rows(bin, 2, 2);
      max = tick(tenths, max + 1);
      count = tick(count + tick(n, 1));
    }
    const at = index => {
      let end = 0;
      for (const [tenths, n] of bins) {
        end += n;
        if (index < end) return tenths;
      }
    };
    const medianMs = (at(Math.floor((count - 1) / 2)) + at(Math.floor(count / 2))) / 20;
    return { from, to, count, medianMs, maxMs: max / 10 };
  });
}
