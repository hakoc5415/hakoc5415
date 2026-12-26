// What a hand did, written down so exactly that the whole journey can be rowed again from it, point by point. The phone keeps the tape while one rows;
// the server rows it again by the same rules (server/) and counts the points itself. A made-up score has no tape.
// Time is counted in steps of a fifth of a millisecond, on the phone too: the numbers are then the same on every machine.
import { Row } from './row.js'; import { plan } from './daily.js'; import { CHAPTERS } from './journey.js'; import { POWERS } from './goods.js';
export const RULES = 1;   // one more whenever anything in row.js, journey.js or daily.js changes what a journey is worth (test/tape.test.mjs notices)
const U = 5000, FAR = 240, LEFT = 250, RIGHT = 251, LIFT = 252, AGAIN = 253, LATE = 254, MOST = 600000;   // a byte below FAR: so many steps of time. MOST: bytes, about an hour
// the same few moves for the phone and for the server
const MOVES = {
  time(run, n, late) { run.slack = Math.min(.3, n / U + late / 1000); run.step(n / U); },
  press(run, k, side) { return run.press(run.t + k / U, side); }, lift(run, k) { run.release(run.t + k / U); }, again(run) { run.revive(); } };
const near = (run, at) => Math.max(-32000, Math.min(32000, Math.round((at - run.t) * U)));
export class Tape {
  constructor(run) { const o = run.opt; this.run = run; this.head = { v: RULES, c: o.chapter, h: o.hard ? 1 : 0, d: o.day?.key || 0, b: o.bias, p: { ...o.perks } }; this.b = new Uint8Array(1 << 14); this.n = 0; this.rest = 0; this.late = 0; this.full = false; }
  put(...v) { if (this.n + v.length > this.b.length) { if (this.b.length >= MOST) { this.full = true; return; } const b = new Uint8Array(this.b.length * 2); b.set(this.b); this.b = b; } for (const x of v) this.b[this.n++] = x; }
  hand(code, k) { this.put(code, k >> 8 & 255, k & 255); return k; }
  /** One picture further. late: how long a touch may still be on its way, in seconds. */
  step(d, late = 0) { const l = Math.max(0, Math.min(255, Math.round(late * 1000))); if (l !== this.late) { this.late = l; this.put(LATE, l); } const x = Math.min(d, .5) * U + this.rest, n = Math.max(0, Math.min(2500, Math.round(x))); this.rest = Math.max(-1, Math.min(1, x - n)); if (n < FAR) this.put(n); else this.put(FAR + (n >> 8), n & 255); MOVES.time(this.run, n, l); }
  press(at, side) { return MOVES.press(this.run, this.hand(side === 'R' ? RIGHT : LEFT, near(this.run, at)), side); }
  release(at) { MOVES.lift(this.run, this.hand(LIFT, near(this.run, at))); }
  revive() { this.put(AGAIN); MOVES.again(this.run); }
  /** As it is sent: a few numbers and a line of text. */
  pack() { if (this.full) return null; let s = ''; for (let i = 0; i < this.n; i += 8192) s += String.fromCharCode(...this.b.subarray(i, Math.min(this.n, i + 8192))); return { ...this.head, s: Math.round(this.run.score), t: btoa(s) }; }
}
const whole = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
/** Rows a tape again. -> { run, offs, taps } or a word that says what is wrong with it. */
export function replay(q) {
  if (!q || typeof q !== 'object' || q.v !== RULES) return 'rules'; if (!whole(q.c, 0, CHAPTERS.length - 1) || !whole(q.h, 0, 1) || !(typeof q.b === 'number' && q.b >= -.06 && q.b <= .12) || typeof q.t !== 'string' || q.t.length > MOST * 1.4) return 'form';
  let day = null, perks = {}; if (q.d) { if (!whole(q.d, 20200101, 21000101)) return 'form'; day = plan(q.d); if (q.c !== day.from || q.h) return 'form'; } else { const p = q.p || {}; for (const k in POWERS) { const n = p[k] ?? 0; if (!whole(n, 0, POWERS[k].length)) return 'form'; perks[k] = n; } }
  let b; try { b = Uint8Array.from(atob(q.t), (c) => c.charCodeAt(0)); } catch { return 'form'; }
  const run = new Row(1, { chapter: q.c, hard: !!q.h, day, bias: q.b, perks }), offs = [], rushes = []; let late = 0, i = 0; const two = () => { const k = b[i] << 8 | b[i + 1]; i += 2; return k > 32767 ? k - 65536 : k; };
  while (i < b.length) { const c = b[i++]; if (c < FAR) MOVES.time(run, c, late); else if (c < LEFT) MOVES.time(run, (c - FAR) << 8 | b[i++], late); else if (c === LEFT || c === RIGHT) { const n = MOVES.press(run, two(), c === RIGHT ? 'R' : 'L'); if (n && n.type !== 'rush' && n.off !== undefined) offs.push(n.off); else if (n?.type === 'rush' && n.count === 2) rushes.push(n); } else if (c === LIFT) MOVES.lift(run, two()); else if (c === AGAIN) { if (!run.over || run.done || day || run.revived >= 1) return 'form'; MOVES.again(run); } else if (c === LATE) late = b[i++]; else return 'form'; run.ev.length = 0; }
  return { run, offs, taps: Math.max(0, ...rushes.map((n) => n.count / (n.end - n.t))) };
}
/** Did a person do this? A machine that always presses at the very same moment did not. */
export function human({ offs, taps }) { if (taps > 34) return false; if (offs.length < 24) return true; const m = offs.reduce((a, x) => a + x, 0) / offs.length, s = Math.sqrt(offs.reduce((a, x) => a + (x - m) ** 2, 0) / offs.length); return s > .004; }
