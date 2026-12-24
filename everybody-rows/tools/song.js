// The music of the journey: one piece per wave, written straight from the wave's own list of beats, so it can only ever go boom, boom, RO.
// Played on what the north had: lyre, tagelharpa and Hardanger fiddle, willow flute, jaw harp, goat's horn, frame drums, bones and a voice from
// deep in the throat. Every place has its own mode, its own tune and its own way of moving. All tunes were made for this game.
// The big drum and the crowd's shout are not in here: the game places them on the very same beats while you play.
import { CHAPTERS, FIRST, TUNES } from '../src/journey.js';
import { makeWave } from '../src/row.js';
const D = 146.83, hz = (s, o = 1) => D * o * 2 ** (s / 12);
// how each place plays. roots: per bar of four beats. tune, answer: eight beats each, [beat, semitones above D, length].
// ro: under the RO. beat: every half beat, q counts beats, r is the root, h goes from 0 to 1 through the waves of a place. lead: the tune. open: the tune
// alone, while the story is told
const at = (list, q, per = 2) => list[((Math.floor(q * per) % list.length) + list.length) % list.length], strum = (k, t, r, steps, d, v, o = 1) => steps.forEach((s, i) => k.lyre(t + i * .013, hz(r + s, o), d, v, (i / steps.length - .5) * .6));
const PLACES = {
  // rowing out: a rolling lyre, a fiddle that looks back at the land, a horn far over the water
  voyage: { room: 2.6, wet: .26, minor: 3, roots: [0, 0, -2, 3], tune: [[0, 7, 1.5], [1.5, 9, .5], [2, 10, 1], [3, 9, 1], [4, 7, 1.5], [5.5, 5, .5], [6, 3, 1], [7, 2, 1]], answer: [[0, 0, 1.5], [1.5, 2, .5], [2, 3, 1], [3, 5, 1], [4, 7, 2.5], [6.5, 5, .5], [7, 3, .5], [7.5, 2, .5]],
    ro: (k, t, r, d, h) => { strum(k, t, r, [0, 7, 12, 15], .9, .20); k.goat(t, hz(r), d * .9, .07 + .02 * h); },
    beat: (k, t, q, b, h, r) => { k.lyre(t, hz(r + at([0, 7, 12, 7, 14, 12, 7, 12], q)), b * .9, .17, q % 1 ? .25 : -.25); if (q % 2 === 1) k.skin(t, .05 + .03 * h); if (h > .4 && q % 2 === 1.5) k.bones(t, .025); if (q % 8 === 0) k.goat(t, hz(r + 7), b * 3, .05, 1); },
    lead: (k, t, f, d, h) => k.bow(t, f * 2, d, .055 + .015 * h, hz(0)), open: (k, t, f, d) => { k.bow(t, f * 2, d, .07, hz(0)); k.lyre(t, f, d, .14); } },
  // a shopping centre full of people who should not be sitting there: jaw harp and a cheeky flute
  mall: { room: 1.2, wet: .16, minor: 4, roots: [0, 0, 5, -2], tune: [[0, 12, .5], [.5, 14, .5], [1, 16, .5], [1.5, 14, .5], [2, 12, 1], [3, 7, 1], [4, 9, .5], [4.5, 12, .5], [5, 14, 1], [6, 12, 1.5]], answer: [[0, 16, .5], [.5, 19, .5], [1, 16, 1], [2, 14, .5], [2.5, 12, .5], [3, 9, 1], [4, 7, .5], [4.5, 9, .5], [5, 12, .5], [5.5, 9, .5], [6, 7, 1.5]],
    ro: (k, t, r, d) => { strum(k, t, r, [0, 7, 12, 16, 19], .5, .17); k.jaw(t, hz(r, 1), d, .16, 12); k.bones(t, .06); },
    beat: (k, t, q, b, h, r) => { k.jaw(t, hz(r, 1), b * .42, q % 1 ? .085 : .13, at([8, 10, 9, 12, 8, 10, 7, 9], q)); if (q % 1 === .5) k.bones(t, .035); if (q % 2 === 1) k.skin(t, .07, 1.3); if (q % 2 === .5) k.lyre(t, hz(r + 16), .3, .10, .4); },
    lead: (k, t, f, d) => k.willow(t, f * 2, d * .8, .055), open: (k, t, f, d) => { k.willow(t, f * 2, d * .85, .075); k.jaw(t, hz(0, 1), Math.min(d, .5), .10, 9); } },
  // on tiptoe through the King's garden at night
  king: { room: 2.8, wet: .30, minor: 3, roots: [0, 0, 5, 7], tune: [[0, 0, .5], [1, 3, .5], [2, 2, .5], [3, -1, .5], [4, 0, .5], [5, 7, .5], [5.5, 8, .5], [6, 7, 1.5]], answer: [[0, 12, .5], [1, 11, .5], [2, 8, .5], [3, 7, .5], [4, 5, .5], [4.5, 3, .5], [5, 2, .5], [6, 0, 1.5]],
    ro: (k, t, r, d, h) => { strum(k, t, r, [0, 7, 12, 15], .8, .17); k.bow(t, hz(r), d * .9, .05 + .04 * h, hz(r + 7)); },
    beat: (k, t, q, b, h, r) => { if (q % 1 === 0) k.lyre(t, hz(r + at([0, 7, 3, 7], q, 1)), .30, .17, -.2); else if (h > .3) k.lyre(t, hz(r + 12), .16, .07, .3); if (q % 4 === 3.5) k.bones(t, .03); if (q % 2 === 1) k.skin(t, .03 + .05 * h, 1.4); },
    lead: (k, t, f, d, h) => { k.lyre(t, f * 4, d * 1.6, .15, .15); k.willow(t, f * 4, d, .016 + .02 * h); }, open: (k, t, f, d) => { k.lyre(t, f * 4, d * 2, .20, .1); k.lyre(t + .01, f * 2, d * 2, .10, -.1); } },
  // a wedding march for a hundred and sixty-nine members of parliament, on the Hardanger fiddle
  storting: { room: 2.2, wet: .24, minor: 4, roots: [0, 7, 0, 2], tune: [[0, 7, 1], [1, 6, .5], [1.5, 7, .5], [2, 9, 1], [3, 7, 1], [4, 4, 1], [5, 6, .5], [5.5, 4, .5], [6, 2, 1], [7, 0, 1]], answer: [[0, 4, .75], [.75, 6, .25], [1, 7, 1], [2, 11, 1], [3, 9, .5], [3.5, 7, .5], [4, 6, 1], [5, 4, .5], [5.5, 2, .5], [6, 0, 1.5]],
    ro: (k, t, r, d, h) => { k.bow(t, hz(r, 2), d * .9, .055, hz(r + 7, 2)); k.bow(t, hz(r), d * .9, .05, hz(r + 7)); strum(k, t, r, [0, 7, 12, 16], .6, .14); void h; },
    beat: (k, t, q, b, h, r) => { if (q % 1 === 0) { k.lyre(t, hz(r + at([0, 7], q, 1)), .4, .17, -.25); k.skin(t, q % 2 ? .04 : .07, .9); } else k.lyre(t, hz(r + at([12, 16], q, 1)), .3, .11, .3); if (h > .5 && q % 2 === 1.5) k.bones(t, .03); },
    lead: (k, t, f, d) => k.bow(t, f * 2, d, .062, hz(7, 2), .3), open: (k, t, f, d) => { k.bow(t, f * 2, d, .08, hz(7, 2), .3); k.lyre(t, f, d, .10); } },
  // Vikings on Times Square: heavy feet, a growling bow, a horn between the houses
  square: { room: 1.6, wet: .18, minor: 3, roots: [0, 0, 3, -2], tune: [[0, 0, 1], [1, 0, .5], [1.5, 3, .5], [2, 5, 1], [3, 3, 1], [4, 7, 1.5], [5.5, 5, .5], [6, 3, 1], [7, -2, 1]], answer: [[0, 12, 1], [1, 10, .5], [1.5, 12, .5], [2, 7, 2], [4, 5, 1], [5, 3, .5], [5.5, 5, .5], [6, 0, 1.5]],
    ro: (k, t, r, d, h) => { k.goat(t, hz(r), d * .9, .09 + .02 * h); k.goat(t, hz(r + 7), d * .9, .07); strum(k, t, r, [0, 7, 12], .6, .17); },
    beat: (k, t, q, b, h, r) => { k.bow(t, hz(r), b * (q % 2 === 0 ? .46 : .22), q % 1 ? .045 : .062, hz(r + 7), .8); k.skin(t, q % 2 === 0 ? .13 : q % 1 ? .05 : .09, q % 2 === 1 ? 1.35 : .85); if (q % 1 === .5) k.bones(t, .03); if (h > .4) k.skin(t + b * .25, .035, 1.6); },
    lead: (k, t, f, d) => { k.goat(t, f * 2, d * .92, .058); k.bow(t, f * 2, d, .035, 0, .6); }, open: (k, t, f, d) => { k.goat(t, f * 2, d * .92, .085); k.skin(t, .10); } },
  // a stadium the night Norway wins: war horns and galloping drums
  stadium: { room: 2.8, wet: .26, minor: 3, roots: [0, 0, -2, 5], tune: [[0, 0, .5], [.5, 0, .5], [1, 7, 1], [2, 5, .5], [2.5, 7, .5], [3, 10, 1], [4, 12, 1.5], [5.5, 10, .5], [6, 7, 1.5]], answer: [[0, 12, .5], [.5, 12, .5], [1, 15, 1], [2, 14, .5], [2.5, 12, .5], [3, 10, 1], [4, 7, 1], [5, 5, .5], [5.5, 3, .5], [6, 0, 1.5]],
    ro: (k, t, r, d) => { for (const [s, v] of [[0, .10], [7, .08], [12, .06]]) k.goat(t, hz(r + s), d * .9, v); strum(k, t, r, [0, 7, 12, 19], .6, .15); k.crash(t, .025, .7); },
    beat: (k, t, q, b, h, r) => { k.skin(t, q % 1 ? .06 : .12, q % 2 === 1 ? 1.3 : .9); k.skin(t + b * .25, .05, 1.5); if (q % 1 === 0) k.skin(t + b * .375, .03, 1.7); k.lyre(t, hz(r + at([0, 12, 7, 12], q)), .3, .15, q % 1 ? .3 : -.3); if (q % 2 === 1) k.clap(t, .05 + .03 * h); },
    lead: (k, t, f, d) => { k.goat(t, f * 2, d * .92, .062); k.goat(t, f, d * .92, .035); }, open: (k, t, f, d) => { k.goat(t, f * 2, d * .92, .09); k.goat(t, f, d * .92, .06); k.skin(t, .12); } },
  // under the northern lights: a willow flute, a few strings, a great deal of air
  aurora: { room: 4.5, wet: .46, minor: 4, roots: [0, 2, 0, -3], tune: [[0, 12, 2.5], [2.5, 14, 1.5], [4, 18, 1.5], [5.5, 16, 2.5]], answer: [[0, 19, 2], [2, 18, 1], [3, 16, 1], [4, 14, 1], [5, 12, 3]],
    ro: (k, t, r, d) => { strum(k, t, r, [0, 7, 14, 16, 19], 2, .17); k.goat(t, hz(r + 7), d * 1.4, .06, 1); k.bell(t, hz(r + 24), 2.2, .016); },
    beat: (k, t, q, b, h, r) => { if (q % 1 === 0) k.lyre(t, hz(r + at([0, 7, 14, 19, 16, 14, 7, 12], q, 1)), b * 1.9, .15, at([-.4, .3, -.1, .4], q, 1)); if (q % 4 === 0) k.pad(t, [hz(r), hz(r + 7), hz(r + 14)], b * 4.2, .016); if (q % 2 === 1.5) k.bell(t, hz(at([24, 31, 28, 38], q, .5)), 1.8, .008 + .005 * h); },
    lead: (k, t, f, d) => k.willow(t, f * 2, d, .068), open: (k, t, f, d) => { k.willow(t, f * 2, d, .09); k.lyre(t, f / 2, d, .12); } },
  // the seventeenth of May every day: a springing dance down Karl Johan
  parade: { room: 1.7, wet: .20, minor: 4, roots: [0, 0, 5, 7], tune: [[0, 4, .5], [.5, 7, .5], [1, 12, .5], [1.5, 11, .5], [2, 9, .5], [2.5, 7, .5], [3, 9, 1], [4, 7, .5], [4.5, 4, .5], [5, 5, .5], [5.5, 7, .5], [6, 4, 1], [7, 2, 1]], answer: [[0, 12, .5], [.5, 14, .5], [1, 16, .5], [1.5, 14, .5], [2, 12, 1], [3, 9, 1], [4, 11, .5], [4.5, 9, .5], [5, 7, .5], [5.5, 6, .5], [6, 7, 1.5]],
    ro: (k, t, r, d) => { for (const [s, v] of [[0, .08], [4, .06], [7, .06]]) k.goat(t, hz(r + s), d * .85, v); strum(k, t, r, [0, 7, 12, 16], .5, .16); k.crash(t, .02, .7); },
    beat: (k, t, q, b, h, r) => { k.skin(t, q % 1 ? .05 : .11, q % 2 === 1 ? 1.3 : .9); if (q % 1 === .5) { k.bones(t, .04); k.lyre(t, hz(r + 16), .2, .12, .35); } else k.lyre(t, hz(r + (q % 2 ? 7 : 0)), .3, .18, -.3); if (h > .4) k.bones(t + b * .25, .02); },
    lead: (k, t, f, d) => { k.bow(t, f * 2, d * .94, .062, hz(12), .3); k.willow(t, f * 4, d * .9, .018); }, open: (k, t, f, d) => { k.bow(t, f * 2, d * .94, .085, hz(12), .3); k.bones(t, .03); } },
  // Valhalla: a voice out of the earth, tagelharpas, horns that have waited a thousand years
  valhalla: { room: 3.8, wet: .32, minor: 3, roots: [0, 0, 1, -2], tune: [[0, 0, 2], [2, 1, 1], [3, 3, 1], [4, 0, 2], [6, -2, 1], [7, 0, 1]], answer: [[0, 7, 2], [2, 8, 1], [3, 7, 1], [4, 5, 1], [5, 3, 1], [6, 1, 1], [7, 0, 1]],
    ro: (k, t, r, d, h) => { k.goat(t, hz(r), d * 1.1, .10); k.goat(t, hz(r + 7), d * 1.1, .08); k.bow(t, hz(r), d, .05, hz(r + 7), .9); strum(k, t, r, [0, 7, 12], .8, .14); void h; },
    beat: (k, t, q, b, h, r) => { if (q % 4 === 0) k.throat(t, hz(r, .5), b * 3.8, .13); k.bow(t, hz(r), b * (q % 1 ? .2 : .42), q % 2 === 0 ? .06 : .042, hz(r + 7), .9); if (q % 2 === 1 || q % 2 === 1.5) k.skin(t, .10, .8); if (h > .4 && q % 1 === .5) k.bones(t, .025); },
    lead: (k, t, f, d) => { k.bow(t, f * 2, d, .058, hz(0, 2), .7); k.goat(t, f * 2, d, .03, 1); }, open: (k, t, f, d) => { k.goat(t, f * 2, d, .08, 1); k.throat(t, hz(0, .5), d, .14); } },
};
function wave(i) {
  const w = makeWave(i), b = 60 / w.bpm, P = PLACES[w.C.id], n = w.C.bpm.length, heat = n > 1 ? w.j / (n - 1) : 1, minor = P.minor;
  return { id: 'w' + i, end: w.beats * b, room: P.room, wet: P.wet, play: (k) => {
    const root = (q) => P.roots[((Math.floor((q - w.pre) / 4) % 4) + 4) % 4];
    if (w.pre) { for (const [q, s, l] of P.tune) P.open(k, q * b, hz(s), l * b); }
    for (const x of w.notes) { const t = x.b * b, r = root(x.b), sp = x.b < w.a || x.b >= w.c ? 1 : .5; if (x.type === 'big') continue; if (x.type === 'drum') { if (x.b < w.c) k.bass(t, hz(r, .5), sp * b * .55, .07); continue; } const d = (x.len || sp * 1.1) * b; P.ro(k, t, r, d, heat); k.bass(t, hz(r, .5), d * .9, .09); }
    const g0 = w.pre; for (let q = g0; q < w.c; q += .5) P.beat(k, q * b, q - w.pre, b, heat, root(q));
    for (let q = w.a, j = 0; q < w.c; q += 8, j++) for (const [at, s, d] of j % 2 ? P.answer : P.tune) if (q + at < w.c) P.lead(k, (q + at) * b, hz(s), d * b * .96, heat);
    // the held breath, the big one, and home again
    const h = w.c * b, t = w.big * b; k.throat(h, hz(0, .5), 1.7 * b, .06); k.taiko(t, .45, .75); k.crash(t, .05, 2); for (const [q, v] of [[0, .13], [7, .11], [12, .08]]) k.goat(t, hz(q), 2.4 * b, v); k.bow(t, hz(0, 2), 2.2 * b, .06, hz(7, 2)); P.ro(k, t, 0, 2.4 * b, 1); [0, minor, 7, 12, 12 + minor, 19].forEach((s, j) => P.lead(k, t + (1 + j / 4) * b, hz(s), b * .3, 1));
  } };
}
export const SONGS = Object.fromEntries(Array.from({ length: TUNES }, (_, i) => ['w' + i, wave(i)])); void CHAPTERS; void FIRST;
