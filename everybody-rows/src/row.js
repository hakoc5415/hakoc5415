// The RO as a game, with no graphics, sound or browser in it, so it can be tested on its own.
// It is always the same three: boom, boom, RO! You hear the drum and press on the RO. Slow at first, then double time, then a held
// breath, one last boom, boom, and the big RO. Then the next wave, a little faster.
import { CHAPTERS, PRE, FIRST, where } from './journey.js';
export const BEATS = 32, BIG = 28, LAST = 26;
// How early and how late a press still counts, in seconds. Later is forgiven more than earlier: people hear, and then press.
export const EARLY = .20, LATE = .30, PERFECT = [-.09, .13], TAP = [.15, .17], WRONG = 40;   // TAP: how near to a boom you have to be to be drumming along. WRONG: what a press for nothing costs
export const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// where a wave changes pace, in beats: one boom boom RO in four beats | one in two beats | silence | the last boom, boom and the big RO | cheer
const sided = (n) => n.type === 'L' || n.type === 'R';
export const phases = (k) => [k < 2 ? 8 : k < 12 ? 4 : 0, 24];
// The same wave is the same piece every time, so it can be learned; the music is written from this very list.
// drum: played for you, and you may drum along. ro: press anywhere. L, R: press on that half of the screen. hold: press and stay. big: the last and largest
// rush: press as often as you can until it is over. still: a trap, keep your hands off
export function makeWave(k) {
  const W = where(k), r = rng(W.tune * 97 + 11), [a, c] = phases(k < 2 ? k : W.tune), notes = [], has = (x) => W.kinds.includes(x), plain = has('ro'); let u = 0, sd = r() < .5 ? 'L' : 'R', since = 0;
  const unit = (q, sp, type = 'ro', len = 0) => { notes.push({ b: q, type: 'drum', len: 0, u }, { b: q + sp, type: 'drum', len: 0, u }, { b: q + 2 * sp, type, len, u }); if (type === 'twice') { Object.assign(notes[notes.length - 1], { type: 'ro', pair: 1 }); notes.push({ b: q + 3 * sp, type: 'ro', len: 0, u, pair: 2 }); } for (const n of notes) if (n.u === u && n.type === 'drum') n.to = type; u++; };   // to: what this beat of the drum leads to
  for (let q = 0; q < a; q += 4) { unit(q, 1, !plain && has('side') ? sd : 'ro'); if (!plain) sd = sd === 'L' ? 'R' : 'L'; }
  for (let q = a; q < c;) { const x = r(), room = c - q; since++;
    if ((has('hold') || has('rush')) && room >= 4 && q % 4 === 0 && x < (has('side') ? .34 : .42)) { unit(q, .5, has('hold') ? 'hold' : 'rush', 1.75); q += 4; since = 0; continue; }
    if (has('twice') && x > .62 && since > 1) { unit(q, .5, 'twice'); since = 0; q += 2; continue; }
    if (has('side') && (!plain || q >= 12 || x < .5)) { unit(q, .5, since % 5 === 0 ? 'ro' : sd); if (since % 5) sd = sd === 'L' ? 'R' : 'L'; q += 2; continue; }
    unit(q, .5); q += 2; }
  // some of the long ones are a rush, and now and then a RO is none: same beats, same music
  if (has('hold') && has('rush')) { const H = notes.filter((n) => n.type === 'hold'); H.forEach((n, i) => { if (H.length < 2 ? W.tune % 2 : (i + W.tune) % 2) n.type = 'rush'; }); }
  if (has('still')) { const r2 = rng(W.tune * 53 + 29), C = notes.filter((n) => !n.pair && (n.type === 'ro' || sided(n)) && n.b >= a + 4); let last = -9; for (const n of C) if (n.u - last > 2 && r2() < .62) { n.type = 'still'; last = n.u; } if (last < 0 && C.length) C[C.length >> 1].type = 'still'; }
  for (const n of notes) if (n.type === 'drum') { const m = notes.find((o) => o.u === n.u && o.type !== 'drum'); n.to = m.pair ? 'twice' : m.type; }
  unit(LAST, 1, 'big'); const pre = W.first ? PRE : 0; for (const n of notes) n.b += pre; return { k, ...W, notes, pre, a: a + pre, c: c + pre, big: BIG + pre, beats: BEATS + pre, units: u };
}
export const weight = (n) => n.type === 'drum' ? 0 : n.type === 'big' ? 3 : n.type === 'hold' || n.type === 'rush' ? 1.5 : 1;
const yours = (n) => n.type !== 'drum' && n.type !== 'still';

export class Row {
  constructor(seed, opt = {}) {
    this.opt = { chapter: 0, bias: 0, ...opt }; this.k0 = FIRST[this.opt.chapter]; this.t = 0; this.waves = []; this.notes = []; this.i = 0; this.lead = .6; this.ends = this.lead; this.k = -1; this.score = 0; this.takt = 1; this.streak = 0; this.v = 0; this.s = 0; this.over = false; this.ev = []; this.hold = null; this.revived = 0; this.err = 0; this.slack = 0; this.last = null; this.touch = -9; this.rush = null;   // slack: touches may still be on their way when a picture took long to draw
    this.work = 0; this.need = 1; this.frac = 0; this.stars = []; this.stat = { perfect: 0, strokes: 0, streak: 0, wave: 1, chapter: this.opt.chapter + 1, big: 0, clean: 0, sides: 0, holds: 0, rushes: 0, stills: 0, sets: 0, drums: 0, missed: 0, stars: 0, score: 0 }; this.fill();
  }
  emit(type, d) { this.ev.push({ type, ...d }); }
  fill() {
    while (this.waves.length < this.k + 3) { const w = makeWave(this.k0 + this.waves.length), q = 60 / w.bpm; w.t0 = this.ends; w.beat = q; w.end = this.ends += w.beats * q; w.miss = 0; for (const n of w.notes) { n.t = w.t0 + n.b * q; n.end = n.t + n.len * q; n.w = w; n.hit = 0; n.soon = 0; if (n.type === 'rush') { n.count = 0; n.want = Math.max(4, Math.round(n.len * q * 5.2)); } this.notes.push(n); } this.waves.push(w); }
    const N = this.notes; for (let i = Math.max(0, this.i - 1); i < N.length; i++) { const n = N[i], p = i ? n.t - N[i - 1].t : 1, q = i + 1 < N.length ? N[i + 1].t - n.t : 1; n.early = Math.min(yours(n) ? EARLY : TAP[0], p * (n.pair === 2 ? .55 : i && yours(N[i - 1]) ? .3 : .5)); n.late = Math.min(yours(n) ? LATE : TAP[1], q * (yours(n) ? .7 : .5)); if (n.type === 'still') { n.early = Math.min(.15, p * .42); n.late = Math.min(.22, q * .42); } }   // after a RO there is more room to be late than to be early for what follows
  }
  get wave() { return this.waves[Math.max(0, this.k)]; }
  get beat() { const w = this.wave; return (this.t - w.t0) / w.beat; }                       // beats into the current wave (negative while counting in)
  get hush() { return this.k >= 0 && this.beat >= this.wave.c && this.beat < this.wave.big; }
  unit(n) { return n.w.notes.filter((m) => m.u === n.u); }
  get cheer() { return this.k >= 0 && this.beat >= this.wave.big; }
  get intro() { const w = this.wave; return w.pre && this.beat < w.pre ? Math.max(0, this.beat / w.pre) : 0; }           // 0..1 while a chapter tells where we are
  get mult() { return Math.min(8, 1 + Math.floor(this.streak / 6)); }
  next(n = 1, all = false) { const o = []; for (let i = this.i; i < this.notes.length && o.length < n; i++) if (!this.notes[i].hit && (all || this.notes[i].type !== 'still')) o.push(this.notes[i]); return o; }   // everything one may press; all: everything that will sound
  coming() { for (let i = this.i; i < this.notes.length; i++) if (!this.notes[i].hit && this.notes[i].type !== 'drum') return this.notes[i]; return null; }   // the next thing that wants something of you, even if it is to do nothing
  todo(n = 1) { const o = []; for (let i = this.i; i < this.notes.length && o.length < n; i++) if (!this.notes[i].hit && yours(this.notes[i])) o.push(this.notes[i]); return o; }   // what is left for you
  delay(at, n = this.todo()[0]) { return n ? at - this.opt.bias - n.t : -9; }   // how far from its beat a hand would be
  open(at, n = this.todo()[0]) { const e = this.delay(at, n); return !!n && e >= -n.early && e <= n.late; }
  points(n) { this.score += Math.round(n); this.stat.score = this.score; }
  hurt(x) { this.takt -= x * (this.k0 + this.k <= 1 ? .45 : .70 + .055 * this.wave.k); if (this.takt <= 0) { this.takt = 0; this.over = true; this.hold = null; this.emit('over'); } }
  // ----- the hand. side is 'L' or 'R', the half of the screen that was touched. Pressing along with a boom is free, a press for nothing costs points
  press(at, side) {
    if (this.over) return null; const t = at - this.opt.bias, g = this.rush; if (g) return t <= g.end ? this.stroke(g) : null; let n = null; for (let i = this.i; i < this.notes.length; i++) { const q = this.notes[i], e = t - q.t; if (e < -EARLY) break; if (!q.hit && e >= -q.early && e <= q.late && (!n || n.pair !== 1 && Math.abs(e) < Math.abs(t - n.t))) n = q; }   // of RO RO the first one first, however late
    if (!n) { const q = this.todo()[0]; if (q && q.t - t < 2.2 * q.w.beat) q.soon++; if (this.hush) this.emit('hush'); this.cost(t); return null; } if (sided(n) && side !== n.type) { n.soon++; this.emit('wrong', { n, side }); this.cost(t); return null; } this.touch = t; if (n.type === 'still') return this.trap(n);
    if (yours(n) && n.soon > 3) { n.hit = -1; this.fail(n, 'mash'); return null; }
    const e = t - n.t, k = n.type === 'big' ? 1.4 : 1, perfect = e >= PERFECT[0] * k && e <= PERFECT[1] * k; this.err += (e - this.err) * .06; n.off = e; this.opt.bias = Math.max(-.06, Math.min(.12, this.opt.bias + e * .03));   // phones all answer a little late: learn how late
    n.hit = perfect ? 2 : 1; if (n.type === 'drum') { this.stat.drums++; this.emit('drum', { n, perfect }); return n; } if (n.type === 'hold') this.hold = n; if (n.type === 'rush') { this.rush = n; n.count = 1; } this.pull(n, perfect); return n;
  }
  // green: every press is a stroke. Enough of them fill the circle, and more are welcome
  stroke(n) { n.count++; const p = (n.count <= n.want ? 30 : 15) * this.mult; this.points(p); this.v = Math.min(19, this.v + .6); this.emit('tap', { n, i: n.count, points: p }); if (n.count === n.want) { const b = 150 * this.mult; this.stat.rushes++; this.takt = Math.min(1, this.takt + .03); this.points(b); this.push(n, .2); this.emit('full', { n, points: b }); } return n; }
  // black: whoever presses walks into it, whoever keeps still has done it right
  trap(n) { n.hit = -1; n.w.miss++; const c = Math.min(this.score, 2 * WRONG * this.mult); this.streak = 0; this.points(-c); this.emit('trap', { n, cost: c }); this.hurt(.13); return null; }
  calm(n) { n.hit = 2; this.stat.stills++; this.streak++; this.stat.streak = Math.max(this.stat.streak, this.streak); const p = 120 * this.mult; this.points(p); this.push(n, 1); this.takt = Math.min(1, this.takt + .02); this.emit('calm', { n, points: p }); }
  // a press for nothing costs points, so that pressing all the time does not pay. Free are: a thumb that bounces, another finger during a long RO,
  // a press after a RO that is lost already, and the quiet stretches where nothing is coming
  cost(t) {
    if (this.hold || t - this.touch < .12) return; const q = this.todo()[0]; if (!this.hush && !(q && q.t - t < 3.6 * q.w.beat)) return;
    for (let i = this.notes.indexOf(q) - 1; i >= 0; i--) { const n = this.notes[i]; if (!yours(n)) continue; if (n.hit < 0 && t - n.t < .9) return; break; }
    this.touch = t; const c = Math.min(this.score, WRONG * this.mult); this.points(-c); this.emit('cost', { cost: c });
  }
  pull(n, perfect) {
    this.last = n; const S = this.stat, big = n.type === 'big'; S.strokes++; S.sets++; this.streak++; S.streak = Math.max(S.streak, this.streak); if (perfect) S.perfect++; if (sided(n)) S.sides++;
    let p = (perfect ? 180 : 110) * this.mult; if (big) { S.big++; p = (perfect ? 1000 : 700) * this.mult; if (!n.w.miss) { p += 500 * this.mult; S.clean++; } } this.points(p); this.push(n, perfect ? 1 : .8);
    this.takt = Math.min(1, this.takt + (big ? .22 : perfect ? .026 : .012)); this.v = Math.min(19, this.v + (big ? 7 : perfect ? 4.4 : 3.4)); this.emit(big ? 'big' : 'pull', { n, perfect, points: Math.round(p), clean: big && !n.w.miss });
  }
  push(n, share) { this.work += weight(n) * share; this.frac = Math.min(1, this.work / this.need); }
  release(at) { const n = this.hold; if (!n) return; const t = at - this.opt.bias; this.hold = null; if (t >= n.end - Math.max(.2, n.w.beat * .5)) this.held(n); else this.emit('early', { n }); }   // let go too soon: no bonus, no harm
  held(n) { this.stat.holds++; const p = 120 * this.mult; this.takt = Math.min(1, this.takt + .03); this.v += 2; this.points(p); this.push(n, .2); this.emit('held', { n, points: p }); }
  fail(n, why) { n.w.miss++; this.stat.missed++; this.streak = 0; this.emit('miss', { n, why }); this.hurt(n.type === 'big' ? .30 : .25); }
  revive() { this.over = false; this.rush = null; this.revived++; this.takt = .7; this.streak = 0; for (const n of this.notes) if (!n.hit && n.t < this.t + 1.2) n.hit = -2; this.emit('revive'); }
  // a chapter is behind us: one to three horns for how it was rowed
  close() { const n = this.frac >= .93 ? 3 : this.frac >= .74 ? 2 : 1, c = this.wave.ch; this.stars.push([c, n]); this.stat.stars += n; this.points(n * 500); this.emit('closed', { c, stars: n }); }
  // ----- one step of time
  step(dt) {
    if (this.over) return; this.t += dt; const w = this.waves[this.k + 1]; if (this.t >= w.t0) {
      if (w.first || this.k < 0) { if (this.k >= 0) this.close(); this.work = 0; this.frac = 0; let q = 0; for (let j = 0; j < w.C.bpm.length; j++) for (const n of makeWave(FIRST[w.ch] + j).notes) q += weight(n); this.need = q * .97; }
      this.k++; this.stat.wave = this.k0 + this.k + 1; this.stat.chapter = w.ch + 1; this.fill(); this.emit('wave', { w }); if (w.first || this.k === 0) this.emit('chapter', { w }); }
    if (this.hold && this.t - this.opt.bias >= this.hold.end) { const n = this.hold; this.hold = null; this.held(n); }
    if (this.rush) { const n = this.rush, t = this.t - this.opt.bias; if (t >= n.end && !n.done) { n.done = true; if (n.count < n.want) this.emit('slack', { n }); } if (t >= n.end + .3) this.rush = null; }   // a thumb in full swing may run on for a moment
    while (this.i < this.notes.length) {
      const n = this.notes[this.i]; if (n.hit) { this.i++; continue; }
      if (this.t - this.slack - this.opt.bias > n.t + n.late) { if (n.type === 'still') { this.calm(n); continue; } n.hit = -1; if (yours(n)) this.fail(n, 'late'); if (this.over) return; } else break; }
    this.v *= Math.exp(-dt * .52); this.s += this.v * dt;
  }
}
