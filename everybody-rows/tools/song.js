// The RO's music: one piece per wave, written straight from the wave's own list of beats, so it can only ever go boom, boom, RO.
// The big drum and the crowd's shout are not in here: the game places them on the very same beats while you play.
import { BPMS, makeWave, BIG, BEATS } from '../src/row.js';
const D = 146.83, hz = (s, o = 1) => D * o * 2 ** (s / 12);
const ROOTS = [[0, 0, 3, -2], [0, -4, 3, -2], [0, 5, 3, -2]];
const TUNES = [   // [beat, semitones above D, length], over eight beats: long notes that never get between the drum and the RO
  [[0, 0, 2], [2, 3, 2], [4, 7, 2], [6, 5, 2]], [[0, 7, 2], [2, 10, 2], [4, 12, 2], [6, 7, 2]], [[0, 0, 2], [2, 7, 2], [4, 10, 2], [6, 5, 2]]];
function wave(i) {
  const w = makeWave(i), b = 60 / BPMS[i], th = i % 3, R = ROOTS[th], heat = i / 11;
  return { id: 'w' + i, end: BEATS * b, play: (k) => {
    const root = (q) => R[Math.floor(q / 4) % 4];
    for (const n of w.notes) { const t = n.b * b, r = root(n.b), sp = n.b < w.a || n.b >= w.c ? 1 : .5; if (n.type === 'big') continue;
      if (n.type === 'drum') { if (n.b < w.c) k.bass(t, hz(r, .5), sp * b * .55, .26); continue; }
      const d = (n.len || sp * 1.1) * b; k.choir(t, [hz(r, .5), hz(r), hz(r + 7)], d, .15 + .03 * heat); k.horn(t, hz(r, .5), d * .9, .17); k.horn(t, hz(r + 7, .5), d * .9, .11); k.bass(t, hz(r, .25), d * .9, .30); }
    if (i > 0) for (let q = w.a; q < w.c; q += 8) for (const [at, s, d] of TUNES[th]) if (q + at < w.c) k.fiddle((q + at) * b, hz(s, 1), d * b * .96, .035 + .025 * heat);
    const t = BIG * b; k.taiko(t, .7, .75); k.choir(t, [hz(0, .5), hz(7, .5), hz(0), hz(3), hz(7)], 3.2 * b, .17); for (const s of [0, 7, 12]) k.horn(t, hz(s, .5), 2.4 * b, .17); [0, 3, 7, 12, 15, 19].forEach((s, j) => k.fiddle(t + (1 + j / 4) * b, hz(s, 1), b * .3, .06));
  } };
}
export const SONGS = Object.fromEntries(BPMS.map((_, i) => ['w' + i, wave(i)]));
