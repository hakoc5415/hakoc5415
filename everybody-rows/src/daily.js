// The journey of the day: two places, one after the other, the same for everybody on the same day and a new one tomorrow. It begins as everybody knows it and
// ends as the masters row it; where it turns, which sides the ROs come from and the rule of the day are drawn from the date. No powers from the shop, three goes.
import { Row, rng } from './row.js'; import { CHAPTERS } from './journey.js';
export const TRIES = 3, CUPS = [100, 150, 250], TWISTS = ['rush', 'fire', 'giant', 'combo', 'triple', 'clean'], PAIRS = CHAPTERS.length - 2;   // Valhalla has no end, so nobody goes there
const number = (key) => Math.round(Date.UTC(Math.floor(key / 1e4), Math.floor(key / 100) % 100 - 1, key % 100) / 864e5);
const shuffled = (n, seed) => { const r = rng(seed), L = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
// every seven days all pairs come once, every six days all rules, and never the same one twice in a row
const turn = (n, day, seed) => { const b = Math.floor(day / n), L = shuffled(n, b * 7919 + seed), was = shuffled(n, (b - 1) * 7919 + seed); if (L[0] === was[n - 1]) [L[0], L[1]] = [L[1], L[0]]; return L[day - b * n]; };
/** key: 20261226. */
export function plan(key) { const n = number(key), r = rng(key), from = turn(PAIRS, n, 5), waves = CHAPTERS[from].bpm.length + CHAPTERS[from + 1].bpm.length; return { key, from, to: from + 1, split: 1 + Math.floor(r() * (waves - 1)), seed: key, twist: TWISTS[turn(TWISTS.length, n, 11)] }; }
/** What somebody gets who does nothing wrong and has quick thumbs. */
export function par(P) { const r = new Row(1, { chapter: P.from, day: P }); let tap = 0; while (!r.over && r.t < 600) { r.step(1 / 50); r.ev.length = 0; if (r.rush && !r.rush.done) { if (r.t >= tap) { r.press(r.t, 'L'); tap = r.t + .15; } continue; } const n = r.todo()[0]; if (n && r.t >= n.t) r.press(r.t, n.type === 'R' ? 'R' : 'L'); } return r.score; }
const nice = (n) => { const s = n > 60000 ? 5000 : n > 20000 ? 2000 : 1000; return Math.max(1000, Math.round(n / s) * s); };
const known = new Map();
/** The three cups of the day: how many points each of them takes. */
export function goals(P) { let g = known.get(P.key); if (!g) { const p = par(P); g = [.12, .35, .68].map((k) => nice(p * k)); known.set(P.key, g); if (known.size > 9) known.delete(known.keys().next().value); } return g; }
/** Hours and minutes until the next one. */
export const left = (now = new Date()) => { const m = Math.max(1, Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 60000)); return [Math.floor(m / 60), m % 60]; };
