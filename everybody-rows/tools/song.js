// The music of the journey: one piece per wave, written straight from the wave's own list of beats, so it can only ever go boom, boom, RO.
// One tune travels through all nine places and changes its clothes: fiddle at sea, electric piano in the mall, a music box for the King ...
// The big drum and the crowd's shout are not in here: the game places them on the very same beats while you play.
import { CHAPTERS, FIRST, TUNES } from '../src/journey.js';
import { makeWave } from '../src/row.js';
const D = 146.83, hz = (s, o = 1) => D * o * 2 ** (s / 12);
// the travelling tune, eight beats: [beat, semitones above D, length]
const MINOR = [[0, 0, 1.5], [1.5, 3, .5], [2, 7, 2], [4, 10, 1.5], [5.5, 12, .5], [6, 7, 2]], ANSWER = [[0, 12, 1.5], [1.5, 10, .5], [2, 7, 2], [4, 5, 1.5], [5.5, 3, .5], [6, 0, 2]], up = (t) => t.map(([b, s, l]) => [b, { 3: 4, 10: 9 }[s] ?? s, l]), MAJOR = up(MINOR), MAJOR2 = up(ANSWER);
// how each place plays: chords (root per bar of four beats), the RO itself, what goes on between, the tune, its opening, the big one
const PLACES = {
  voyage: { roots: [0, 0, 3, -2], tune: MINOR, answer: ANSWER,
    ro: (k, t, r, d, h) => { k.choir(t, [hz(r, .5), hz(r), hz(r + 7)], d, .15 + .03 * h); k.horn(t, hz(r, .5), d * .9, .17); k.horn(t, hz(r + 7, .5), d * .9, .11); },
    beat: (k, t, q, b, h) => { if (q % 1 === 0) k.shaker(t, .035 + .02 * h); if (q % 2 === 1.5) k.tick(t, .02); }, lead: (k, t, f, d, h) => k.fiddle(t, f, d, .04 + .025 * h), open: (k, t, f, d) => { k.fiddle(t, f, d, .055); k.choir(t, [hz(0, .5), hz(7, .5)], d, .06); } },
  mall: { room: 1.2, wet: .16, roots: [0, -3, 5, 7], tune: MAJOR, answer: MAJOR2,
    ro: (k, t, r, d) => { for (const s of [0, 4, 7, 12]) k.brass(t, hz(r + s), Math.min(d, .34), .042); k.ep(t, hz(r, .5), d, .16); k.clank(t, .10); },
    beat: (k, t, q, b, h, r) => { if (q % 1 === .5) k.snap(t, .16); k.tick(t, q % 1 ? .035 : .018); const w = [0, 7, 9, 12][Math.floor(q * 2) % 4]; if (q % 1 === 0) k.pluck(t, hz(r + w, .5), .26, .20, .25); if (q % 2 === 1.5) for (const s of [4, 7, 11]) k.ep(t, hz(r + s), .18, .05); }, lead: (k, t, f, d) => k.ep(t, f * 2, d, .075), open: (k, t, f, d) => { k.ep(t, f * 2, d, .10); k.snap(t + d * .5, .12); } },
  king: { room: 2.6, wet: .30, roots: [0, 5, -3, 7], tune: MAJOR, answer: MAJOR2,
    ro: (k, t, r, d, h) => { for (const s of [0, 4, 7]) k.pluck(t, hz(r + s), .3, .15, .35, 0, s / 14 - .25); k.horn(t, hz(r, .5), d * .9, .08 + .10 * h); k.choir(t, [hz(r, .5), hz(r + 4), hz(r + 7)], d, .05 + .09 * h); },
    beat: (k, t, q, b, h, r) => { k.pluck(t, hz(r + [0, 7, 4, 7][Math.floor(q * 2) % 4], q % 1 ? 1 : .5), .22, .07 + .05 * h, .3); if (h > .5 && q % 1 === 0) k.snare(t, .03); }, lead: (k, t, f, d) => k.bell(t, f * 4, 1.5, .035), open: (k, t, f) => k.bell(t, f * 4, 2.2, .055) },
  storting: { room: 2.2, wet: .26, roots: [0, 7, 3, -2], tune: MINOR, answer: ANSWER,
    ro: (k, t, r, d, h) => { for (const s of [0, 7, 12]) k.brass(t, hz(r + s, .5), d * .9, .055); [0, 3, 7, 12].forEach((s, i) => k.pluck(t + i * .012, hz(r + s, 2), .5, .10, .95)); k.choir(t, [hz(r, .5), hz(r + 7)], d, .07 + .05 * h); },
    beat: (k, t, q, b, h, r) => { const a = [0, 7, 3, 12, 7, 15, 12, 7][Math.floor(q * 4) % 8]; k.pluck(t, hz(r + a, 2), .16, .055, .95, 0, .3); k.pluck(t + b * .25, hz(r + [12, 3, 15, 7][Math.floor(q * 2) % 4], 2), .14, .045, .95, 0, -.3); if (q % 1 === 0) k.fiddle(t, hz(r, .5), b * .45, .05); }, lead: (k, t, f, d) => { k.fiddle(t, f * 2, d, .035); k.fiddle(t, f, d, .03); }, open: (k, t, f, d) => { k.pluck(t, f * 2, d, .16, .95); k.pluck(t, f, d, .12, .95); k.pluck(t, f / 2, d, .10, .9); } },
  square: { room: 1.5, wet: .18, roots: [0, 0, 3, -2], tune: MINOR, answer: ANSWER,
    ro: (k, t, r, d, h) => { k.choir(t, [hz(r, .5), hz(r), hz(r + 7)], d, .10 + .03 * h); for (const s of [0, 7, 12, 15]) k.brass(t, hz(r + s, .5), d * .8, .05); k.horn(t, hz(r, .5), d * .9, .13); },
    beat: (k, t, q, b, h, r) => { if (q % 1 === 0) k.kick(t, .22); if (q % 2 === 1) k.clap(t, .09); k.tick(t, q % 1 ? .05 : .025); if (q % 1 === .5) k.bass(t, hz(r, .25), b * .3, .15); }, lead: (k, t, f, d, h) => { k.brass(t, f, d * .9, .030 + .015 * h); k.fiddle(t, f * 2, d, .02); }, open: (k, t, f, d) => { k.brass(t, f, d * .9, .06); k.snap(t, .10); } },
  stadium: { room: 2.8, wet: .28, roots: [0, -2, 5, 0], tune: MINOR, answer: ANSWER,
    ro: (k, t, r, d) => { for (const s of [0, 7, 12]) { k.pluck(t, hz(r + s, .5), d, .15, .8, 5, -.6); k.pluck(t + .006, hz(r + s, .5) * 1.004, d, .15, .8, 5, .6); } k.organ(t, [hz(r), hz(r + 7)], d, .07); k.crash(t, .05, .8); },
    beat: (k, t, q, b, h, r) => { if (q % 2 === 0 || q % 2 === .5) k.kick(t, .30); if (q % 2 === 1) { k.snare(t, .15); k.clap(t, .12); } k.tick(t, .035); k.pluck(t, hz(r, .5), b * .40, .07, .6, 4, q % 1 ? .4 : -.4); }, lead: (k, t, f, d) => { k.pluck(t, f * 2, d, .085, .9, 6, .15); k.organ(t, [f], d, .03); }, open: (k, t, f, d) => { k.organ(t, [f, f / 2], d, .10); k.kick(t, .2); } },
  aurora: { room: 4.5, wet: .5, roots: [0, 2, -3, 0], tune: up(MINOR), answer: MAJOR2,
    ro: (k, t, r, d, h) => { k.choir(t, [hz(r, .5), hz(r + 7), hz(r + 14)], d * 1.6, .13); k.horn(t, hz(r, .5), d, .10); for (const [i, s] of [12, 19, 24, 31].entries()) k.bell(t + i * .05, hz(r + s, 1), 2.4, .024 + .008 * h); },
    beat: (k, t, q, b, h, r) => { if (q % 4 === 0) k.pad(t, [hz(r, .5), hz(r + 7, .5), hz(r + 14)], b * 4.2, .035); if (q % 1 === .5) k.bell(t, hz([12, 19, 16, 26, 23, 14, 19, 28][Math.floor(q) % 8], 2), 1.8, .010 + .006 * h); }, lead: (k, t, f, d) => { k.flute(t, f * 2, d, .055); k.flute(t, f, d, .03); }, open: (k, t, f, d) => { k.flute(t, f * 2, d, .08); k.pad(t, [hz(0, .5), hz(7, .5)], d * 1.3, .03); } },
  parade: { room: 1.8, wet: .22, roots: [0, 5, 7, 0], tune: MAJOR, answer: MAJOR2,
    ro: (k, t, r, d) => { for (const s of [0, 4, 7, 12, 16]) k.brass(t, hz(r + s, .5), d * .85, .05); k.brass(t, hz(r, .25), d * .8, .10); k.crash(t, .07, .9); },
    beat: (k, t, q, b, h, r) => { k.snare(t, q % 1 ? .05 : .09); if (q % 1 === .5) { k.snare(t + b * .25, .04); k.brass(t, hz(r + 7, .5), .10, .035); k.brass(t, hz(r + 4), .10, .025); } if (q % 1 === 0) { k.kick(t, .18); k.brass(t, hz(r + (q % 2 ? -5 : 0), .25), b * .36, .10); } }, lead: (k, t, f, d) => { k.flute(t, f * 4, d * .92, .038); k.brass(t, f * 2, d * .9, .028); }, open: (k, t, f, d) => { k.brass(t, f * 2, d * .9, .055); k.brass(t, f, d * .9, .05); k.roll(t, d, .05); } },
  valhalla: { room: 4, wet: .36, roots: [0, 0, 1, -2], tune: MINOR, answer: ANSWER,
    ro: (k, t, r, d, h) => { k.choir(t, [hz(r, .25), hz(r, .5), hz(r + 7, .5), hz(r)], d * 1.2, .20 + .03 * h); k.horn(t, hz(r, .25), d, .22); k.horn(t, hz(r + 7, .5), d, .14); k.taiko(t, .28, .55); },
    beat: (k, t, q, b, h, r) => { if (q % 4 === 0) k.throat(t, hz(r, .25), b * 3.9, .10); if (q % 2 === 1 || q % 2 === 1.5) k.taiko(t, .09, 1.5); if (q % 1 === .5) k.pluck(t, hz(r + 7, .5), b * .4, .06, .5); }, lead: (k, t, f, d) => { k.horn(t, f, d, .10); k.fiddle(t, f, d, .03); }, open: (k, t, f, d) => { k.horn(t, f / 2, d, .20); k.throat(t, hz(0, .25), d, .12); } },
};
function wave(i, hard) {
  const w = makeWave(i, hard), b = 60 / w.bpm, P = PLACES[w.C.id], n = w.C.bpm.length, heat = n > 1 ? w.j / (n - 1) : 1, minor = P.tune === MINOR ? 3 : 4;
  return { id: 'w' + w.tune, end: w.beats * b, room: P.room, wet: P.wet, play: (k) => {
    const root = (q) => P.roots[((Math.floor((q - w.pre) / 4) % 4) + 4) % 4];
    if (w.pre) { for (const [q, s, l] of P.tune) P.open(k, q * b, hz(s), l * b); k.roll?.((w.pre - 1) * b, b, .03); }
    for (const x of w.notes) { const t = x.b * b, r = root(x.b), sp = x.b < w.a || x.b >= w.c ? 1 : .5; if (x.type === 'big' || x.type === 'still') continue; if (x.type === 'drum') { if (x.b < w.c) k.bass(t, hz(r, .5), sp * b * .55, .22); continue; } if (x.type === 'rush') { P.ro(k, t, r, 1.6 * b, heat); k.roll?.(t, x.len * b, .045); for (let q = 0; q < x.len; q += .5) { k.bass(t + q * b, hz(r + [0, 0, 3, 3, 5, 5, 7, 7, 10, 10, 12][Math.round(q * 2)], .5), b * .3, .20 + .02 * q); if (q % 1 === 0) k.taiko(t + q * b, .12 + .03 * q, 1.3); } P.ro(k, t + x.len * b, r + 12, .5 * b, heat); continue; } const d = (x.len || sp * 1.1) * b; P.ro(k, t, r, d, heat); k.bass(t, hz(r, .25), d * .9, .28); }
    const g0 = w.k < 2 ? w.a : w.pre; for (let q = g0; q < w.c; q += .5) P.beat(k, q * b, q - w.pre, b, heat, root(q));
    if (i > 0 || hard) for (let q = w.a, j = 0; q < w.c; q += 8, j++) for (const [at, s, d] of j % 2 ? P.answer : P.tune) if (q + at < w.c) P.lead(k, (q + at) * b, hz(s), d * b * .96, heat);
    // the held breath, the big one, and home again
    const h = w.c * b, t = w.big * b; k.throat(h, hz(0, .25), 1.7 * b, .05); k.taiko(t, .7, .75); k.crash(t, .10, 2); k.choir(t, [hz(0, .5), hz(7, .5), hz(0), hz(minor), hz(7)], 3.2 * b, .16); for (const s of [0, 7, 12]) k.horn(t, hz(s, .5), 2.4 * b, .16); P.ro(k, t, 0, 2.4 * b, 1); [0, minor, 7, 12, 12 + minor, 19].forEach((s, j) => P.lead(k, t + (1 + j / 4) * b, hz(s), b * .3, 1));
    // while everybody looks: the tune as a march, horns in front, bells on top
    if (w.tail && w.tail < 9) { const T = (q) => (w.big + 4 + q) * b; for (const [q, s, l] of P.tune) if (q < 4) { P.lead(k, T(q), hz(s), Math.min(l, 4 - q) * b * .95, 1); k.horn(T(q), hz(s, .5), Math.min(l, 4 - q) * b * .9, .10); } [0, 7].forEach((r, j) => { k.choir(T(j * 2), [hz(r, .5), hz(r + (j ? 4 : minor)), hz(r + 7)], 2 * b, .11); k.bass(T(j * 2), hz(r, .25), 1.7 * b, .26); k.taiko(T(j * 2), .36, .9); }); k.taiko(T(4), .55, .75); k.crash(T(4), .08, 2); k.choir(T(4), [hz(0, .5), hz(7, .5), hz(0), hz(minor), hz(7)], b, .15); for (const s of [0, 7, 12]) k.horn(T(4), hz(s, .5), b * .95, .15); }
    else if (w.tail) { const z = w.big + 4, T = (q) => (z + q) * b; k.roll?.((z - 1) * b, b, .05); for (const [q, s, l] of P.tune) { k.horn(T(q), hz(s), l * b * .95, .15); k.horn(T(q), hz(s, .5), l * b * .95, .10); k.bell(T(q), hz(s, 4), 1.6, .035); } [0, 5, 7, 0].forEach((r, j) => { k.choir(T(j * 2), [hz(r, .5), hz(r + 4), hz(r + 7)], 2 * b, .12); k.bass(T(j * 2), hz(r, .25), 1.7 * b, .26); k.taiko(T(j * 2), .34, .9); for (const q of [.5, 1, 1.5, 1.75]) k.snare(T(j * 2 + q), .035); }); k.taiko(T(8), .6, .75); k.crash(T(8), .09, 2.4); k.choir(T(8), [hz(0, .5), hz(7, .5), hz(0), hz(4), hz(7), hz(12)], 2 * b, .16); for (const s of [0, 4, 7, 12]) k.horn(T(8), hz(s), 1.9 * b, .11); k.bass(T(8), hz(0, .25), 1.9 * b, .28); }
  } };
}
export const SONGS = Object.fromEntries(Array.from({ length: TUNES * 2 }, (_, i) => wave(i % TUNES, i >= TUNES)).map((w) => [w.id, w])); void CHAPTERS; void FIRST;
