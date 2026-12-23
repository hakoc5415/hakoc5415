// The running track: 24 bars at 132 BPM, written as data and rendered twice in a row, so the second pass loops without a seam.
export const BPM = 132, BARS = 24, bar = 240 / BPM, b = 60 / BPM;
function avenue() {
  return { id: 'avenue', end: BARS * 2 * bar, play: (k) => {
    const D = 146.83, roots = [0, 0, -4, -2, 0, 0, 3, -2], hz = (s, o = 1) => D * o * 2 ** (s / 12);
    const A = [[[0, 0, .5], [.75, 0, .25], [1, 3, .5], [1.75, 5, .25], [2, 7, 1], [3, 5, .5], [3.5, 3, .5]], [[0, 5, .75], [.75, 3, .25], [1, 0, 1], [2.5, -2, .5], [3, 0, 1]], [[0, 8, .75], [.75, 7, .25], [1, 5, .5], [1.5, 7, .5], [2, 3, 1], [3, 5, 1]], [[0, 5, .5], [.5, 7, .5], [1, 10, 1], [2, 7, 2]]];
    const B = [[[0, 12, 1], [1, 10, .5], [1.5, 12, .5], [2, 15, 1], [3, 14, .5], [3.5, 12, .5]], [[0, 10, 1.5], [1.5, 7, .5], [2, 12, 2]], [[0, 15, 1], [1, 17, .5], [1.5, 15, .5], [2, 14, 1], [3, 10, 1]], [[0, 14, 1], [1, 12, .5], [1.5, 10, .5], [2, 12, 2]]];
    const lead = (at, T, voice, o, v) => T.forEach((m, i) => m.forEach(([q, s, d]) => voice(at + i * bar + q * b, hz(s, o), d * b, v)));
    for (let pass = 0; pass < 2; pass++) { const z = pass * BARS * bar;
      for (let i = 0; i < BARS; i++) { const t = z + i * bar, r = roots[i % 8], brk = i === 15, big = i >= 16;
        if (!brk) for (let q = 0; q < 4; q++) { k.taiko(t + q * b, q % 2 ? .24 : .52, q % 2 ? 1.5 : 1); if (q % 2) { k.clap(t + q * b, .20); } }
        if (!brk) for (const q of [.75, 1.5, 2.75, 3.5]) k.taiko(t + q * b, .15, 2.1);
        if (brk) for (let q = 0; q < 16; q++) k.taiko(t + q * b / 4, .10 + q * .022, 1.9 - q * .05);
        for (let e = 0; e < 16; e++) k.tick(t + e * b / 4, e % 4 === 2 ? .11 : .035);
        for (let e = 0; e < 8; e++) k.bass(t + e * b / 2, hz(r, e % 8 === 7 ? 1 : .5), b * .40, e % 2 ? .20 : .28);
        k.choir(t, big ? [hz(r), hz(r + 7), hz(r, 2)] : [hz(r), hz(r + 7)], bar, big ? .075 : .045);
        if (i % 2 === 0 && !brk) k.horn(t, hz(r, .5), b * .5, .20), k.horn(t + .75 * b, hz(r, .5), b * .25, .16);
      }
      lead(z + 0, A, k.fiddle, 2, .07); lead(z + 4 * bar, A, k.fiddle, 2, .08); lead(z + 8 * bar, B, k.horn, 1, .15); lead(z + 12 * bar, B.slice(0, 3), k.fiddle, 1, .09); lead(z + 16 * bar, B, k.fiddle, 2, .10); lead(z + 16 * bar, B, k.horn, 1, .16); lead(z + 20 * bar, A, k.horn, 1, .17); lead(z + 20 * bar, A, k.fiddle, 2, .09);
    } } };
}
export const SONGS = { avenue: avenue() };
