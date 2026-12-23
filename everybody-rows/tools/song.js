// The RO's music: one piece per wave, each a little faster. Slow and wide, then marching, then everything, then a held breath, then the big one.
// The drum itself and every "RO!" are not in here. The player and the crowd add those live.
import { BPMS, phases, BIG, BEATS } from '../src/row.js';
const D = 146.83, hz = (s, o = 1) => D * o * 2 ** (s / 12);
const ROOTS = [[0, 0, 3, -2], [0, -4, 3, -2], [0, 5, 3, -2]];
const TUNES = [   // [beat, semitones above D, length], over eight beats
  [[0, 0, 1], [1, 3, .5], [1.5, 5, .5], [2, 7, 1.5], [3.5, 5, .5], [4, 3, 1], [5, 5, .5], [5.5, 3, .5], [6, 0, 2]],
  [[0, 7, 1], [1, 7, .5], [1.5, 10, .5], [2, 12, 1], [3, 10, 1], [4, 8, .75], [4.75, 7, .25], [5, 5, 1], [6, 7, 2]],
  [[0, 0, .75], [.75, 2, .25], [1, 3, 1], [2, 7, 1], [3, 5, 1], [4, 10, 1], [5, 7, .5], [5.5, 5, .5], [6, 5, .5], [6.5, 3, .5], [7, 2, 1]]];
function wave(i) {
  const b = 60 / BPMS[i], [A, B, C] = phases(i), th = i % 3, R = ROOTS[th], heat = i / 11;
  return { id: 'w' + i, end: BEATS * b, play: (k) => {
    const root = (q) => R[Math.floor(q / 4) % 4], tune = (at, voice, o, v, until) => TUNES[th].forEach(([q, s, d]) => { if (at + q < until) voice((at + q) * b, hz(s, o), d * b * .95, v); });
    k.horn(0, hz(0, .5), 1.6 * b, .20); k.horn(1.6 * b, hz(7, .5), 1.8 * b, .17);                                                     // the call
    for (let q = 0; q < A; q += 4) k.choir(q * b, [hz(root(q), .5), hz(root(q) + 7, .5)], 4 * b, .085);
    for (let q = A; q < B; q += 4) { k.choir(q * b, [hz(root(q), .5), hz(root(q) + 7, .5), hz(root(q))], 4 * b, .075); for (let e = 0; e < 4; e++) { k.bass((q + e) * b, hz(root(q), .5), b * .7, .24); k.tick((q + e + .5) * b, .06); } }
    if (B - A >= 8) tune(A, k.horn, .5, .15, B);
    for (let q = B; q < C; q += 4) { const r = root(q); k.choir(q * b, [hz(r, .5), hz(r), hz(r + 7)], 4 * b, .085 + .02 * heat); for (let e = 0; e < 8; e++) k.bass((q + e / 2) * b, hz(r, e === 7 ? 1 : .5), b * .40, e % 2 ? .19 : .28); for (let e = 0; e < 16; e++) k.tick((q + e / 4) * b, e % 4 === 2 ? .12 : .04); for (const e of [1, 3]) k.clap((q + e) * b, .20); for (const e of [.75, 1.5, 2.75, 3.5]) k.taiko((q + e) * b, .13 + .05 * heat, 2.0); }
    for (let q = B; q < C; q += 8) { tune(q, k.horn, 1, .16, C); tune(q, k.fiddle, 2, .055 + .03 * heat, C); }
    k.choir(C * b, [hz(0, .25), hz(0, .5)], (BIG - C) * b, .035); if (i < 4) for (let q = C; q < BIG; q++) k.taiko(q * b, .10, .62);      // hush: only a pulse
    const t = BIG * b; k.taiko(t, .7, .75); k.choir(t, [hz(0, .5), hz(7, .5), hz(0), hz(3), hz(7)], 3.4 * b, .15); for (const s of [0, 7, 12]) k.horn(t, hz(s, .5), 2.6 * b, .15);
    [0, 3, 7, 12, 15, 19].forEach((s, j) => k.fiddle(t + (1 + j / 4) * b, hz(s, 1), b * .3, .07)); for (let e = 0; e < 4; e++) k.taiko(t + (3 + e / 4) * b, .16 + e * .05, 1.7 - e * .15);
  } };
}
export const SONGS = Object.fromEntries(BPMS.map((_, i) => ['w' + i, wave(i)]));
