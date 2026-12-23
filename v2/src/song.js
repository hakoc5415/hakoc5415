// Two original pieces, written as data. tools/render-audio.mjs turns them into
// the files in assets/, so phones never synthesise anything while playing. The
// player's own drum and the crowd's "RO!" are layered on top live: miss a beat
// and that part of the music is really missing.

// ---------- charts ----------
function fjord() {
  const bpm = 100, b = 60 / bpm, bar = 4 * b;
  const notes = [];
  const put = (from, count, pat) => {
    for (let i = 0; i < count; i++) for (const p of pat) {
      const [beat, hold] = Array.isArray(p) ? p : [p, 0];
      notes.push({ t: (from + i) * bar + beat * b, d: hold * b });
    }
  };
  put(2, 4, [0, 2]);
  put(6, 3, [0, 2, 3]);
  put(9, 1, [0, 2]);
  put(10, 2, [[0, 2], 3]);
  put(12, 4, [0, 1, 2, 3]);
  put(16, 2, [[0, 3]]);
  put(18, 4, [0, 1, 1.5, 2, 3]);
  put(22, 4, [0, 0.5, 1, 2, 2.5, 3]);
  put(26, 1, [[0, 3]]);
  put(27, 1, [0]);
  return {
    id: 'fjord', bpm, beat: b, start: 0, end: 27 * bar + 2.6, notes,
    turn: 16 * bar, // sun goes under, northern lights come up
    play: (k) => {
      const D = 146.83;
      const roots = { A: [0, -2, 3, 0], B: [0, 3, 5, -2] };
      const A = [
        [[0, 7, 1.5], [1.5, 5, .5], [2, 3, 1], [3, 0, 1]],
        [[0, 2, 1.5], [1.5, 3, .5], [2, 5, 2]],
        [[0, 7, 1.5], [1.5, 10, .5], [2, 12, 1], [3, 7, 1]],
        [[0, 5, 1], [1, 2, 1], [2, 0, 2]]];
      const B = [
        [[0, 12, .5], [.5, 14, .5], [1, 15, 1], [2, 14, .5], [2.5, 12, .5], [3, 10, 1]],
        [[0, 7, .5], [.5, 10, .5], [1, 12, 1], [2, 10, 1], [3, 7, 1]],
        [[0, 12, .5], [.5, 14, .5], [1, 15, 1], [2, 17, 1], [3, 15, .5], [3.5, 14, .5]],
        [[0, 12, 1], [1, 10, .5], [1.5, 14, .5], [2, 12, 2]]];
      const lead = (from, theme, voice, oct, vol) => theme.forEach((m, i) =>
        m.forEach(([bt, s, d]) => voice((from + i) * bar + bt * b, D * oct * 2 ** (s / 12), d * b, vol)));
      const bed = (from, set, vol, bass) => roots[set].forEach((r, i) => {
        const t = (from + i) * bar, f = D * 2 ** (r / 12);
        k.choir(t, [f, f * 1.498, f * 2], bar, vol);
        if (bass) for (let e = 0; e < 8; e++) k.bass(t + e * b / 2, f / 2, b * .42, e % 4 ? .16 : .26);
      });
      for (let i = 0; i < 28; i++) {
        const t = i * bar, calm = i === 16 || i === 17 || i === 26;
        k.taiko(t, .5, 1);
        if (calm) continue;
        k.taiko(t + 2 * b, .4, 1.12);
        if (i >= 6) { k.taiko(t + 1.5 * b, .2, 1.5); k.tick(t + b, .1); k.tick(t + 3 * b, .1); }
        if (i >= 12) for (let e = 0; e < 8; e++) k.tick(t + e * b / 2, e % 2 ? .1 : .05);
        if (i >= 18) { k.taiko(t + 3 * b, .28, 1.35); k.taiko(t + 3.5 * b, .22, 1.6); }
      }
      k.choir(0, [D / 2, D * .749], 2 * bar, .1);
      bed(2, 'A', .07, false); lead(2, A, k.horn, 1, .2);
      bed(6, 'A', .08, true); lead(6, A, k.horn, 1, .22);
      roots.B.slice(0, 2).forEach((r, i) => k.choir((10 + i) * bar, [D * 2 ** (r / 12), D * 3 * 2 ** (r / 12) / 2], bar, .12));
      lead(10, B.slice(0, 2), k.fiddle, 1, .09);
      bed(12, 'B', .08, true); lead(12, B, k.fiddle, 2, .1); lead(12, B, k.horn, .5, .12);
      k.choir(16 * bar, [D, D * 1.498, D * 2, D * 2.997], 2 * bar, .17);
      lead(16, A.slice(0, 2), k.fiddle, 2, .06);
      bed(18, 'B', .09, true); lead(18, B, k.fiddle, 2, .11); lead(18, A, k.horn, 1, .15);
      bed(22, 'B', .11, true); lead(22, B, k.fiddle, 2, .12); lead(22, B, k.horn, 1, .2);
      k.choir(26 * bar, [D, D * 1.498, D * 2, D * 2.378], bar, .2);
      k.taiko(27 * bar, .8, .8); k.choir(27 * bar, [D / 2, D, D * 1.498, D * 2], 2.2, .16);
    },
  };
}

function stadium() {
  const bpm = 126, b = 60 / bpm, bar = 4 * b;
  const notes = [], cues = [];
  // The thunderclap: silence, two drum hits, RO!, each time a little sooner.
  let t = 1.7, gap = 2.3;
  while (gap > .5) { notes.push({ t, d: 0 }); cues.push([t, Math.min(gap * .17, .3)]); t += gap; gap *= .875; }
  const drop = t; // first downbeat of the full band
  const put = (from, count, pat) => {
    for (let i = 0; i < count; i++) for (const p of pat) {
      const [beat, hold] = Array.isArray(p) ? p : [p, 0];
      notes.push({ t: drop + (from + i) * bar + beat * b, d: hold * b });
    }
  };
  put(0, 4, [0, 2]);
  put(4, 3, [0, 1, 2]);
  put(7, 1, [0, 1, [2, 1.5]]);
  put(8, 4, [0, 1, 1.5, 2, 3]);
  put(12, 2, [[0, 3]]);
  put(14, 2, [0, 1, 2, 3]);
  put(16, 4, [0, .5, 1, 2, 3]);
  put(20, 3, [0, 1, 1.5, 2, 3]);
  put(23, 1, [[0, 3]]);
  put(24, 1, [0]);
  return {
    id: 'stadium', bpm, beat: b, start: drop, end: drop + 24 * bar + 2.6, notes, turn: drop,
    play: (k) => {
      const A = 220, roots = [0, -4, 3, -2];
      const T = [
        [[0, 7, 1], [1, 7, .5], [1.5, 10, .5], [2, 12, 1], [3, 10, 1]],
        [[0, 7, 1.5], [1.5, 5, .5], [2, 3, 2]],
        [[0, 3, 1], [1, 5, .5], [1.5, 7, .5], [2, 10, 1], [3, 7, 1]],
        [[0, 5, 1], [1, 3, 1], [2, 0, 2]]];
      cues.forEach(([at, g]) => { k.taiko(at - g * 2, .45, 1.2); k.taiko(at - g, .5, 1.2); k.clap(at, .3); k.taiko(at, .55, .85); });
      k.choir(0, [A / 4, A / 2], drop, .05);
      for (let i = 0; i < 24; i++) {
        const at = drop + i * bar, calm = i === 12 || i === 13 || i === 23, r = roots[i % 4];
        const f = A * 2 ** (r / 12);
        k.choir(at, [f / 2, f * .749, f], bar, calm ? .17 : .08);
        if (calm) { k.taiko(at, .5, .9); continue; }
        for (let q = 0; q < 4; q++) { k.taiko(at + q * b, q % 2 ? .3 : .5, q % 2 ? 1.4 : .95); if (q % 2) k.clap(at + q * b, .22); }
        if (i >= 4) for (let e = 0; e < 8; e++) { k.tick(at + e * b / 2, e % 2 ? .1 : .05); k.bass(at + e * b / 2, f / 4, b * .42, e % 2 ? .18 : .26); }
      }
      const lead = (from, voice, oct, vol) => T.forEach((m, i) =>
        m.forEach(([bt, s, d]) => voice(drop + (from + i) * bar + bt * b, A * oct * 2 ** (s / 12), d * b, vol)));
      lead(0, k.horn, .5, .22); lead(4, k.horn, .5, .22);
      lead(8, k.horn, 1, .2); lead(8, k.fiddle, 2, .06);
      lead(16, k.horn, 1, .22); lead(16, k.fiddle, 2, .09);
      lead(20, k.horn, 1, .22); lead(20, k.fiddle, 2, .1);
      k.taiko(drop + 24 * bar, .8, .8); k.clap(drop + 24 * bar, .3);
      k.choir(drop + 24 * bar, [A / 2, A * .749, A, A * 1.189], 2.2, .15);
    },
  };
}
export const SONGS = { fjord: fjord(), stadium: stadium() };
