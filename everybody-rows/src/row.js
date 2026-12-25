// The RO as a game, with no graphics, sound or browser in it, so it can be tested on its own.
// It is always the same three: boom, boom, RO! You hear the drum and press on the RO. Slow at first, then double time, then a held
// breath, one last boom, boom, and the big RO. Then the next wave, a little faster.
import { CHAPTERS, PRE, FIRST, where } from './journey.js';
export const BEATS = 32, BIG = 28, LAST = 26;
// How early and how late a press still counts, in seconds. Later is forgiven more than earlier: people hear, and then press.
export const EARLY = .20, LATE = .30, PERFECT = [-.09, .13], WRONG = 50, BLAZE = 10, TAP = 25, TEN = 100;   // WRONG: what a press costs when there is no RO. BLAZE: how many seconds it burns. TAP: one press of a green one, TEN: on top for every tenth
export const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// where a wave changes pace, in beats: one boom boom RO in four beats | one in two beats | silence | the last boom, boom and the big RO | cheer
const sided = (n) => n.type === 'L' || n.type === 'R';
export const phases = (k) => [k < 2 ? 8 : k < 12 ? 4 : 0, 24];
// The same wave is the same piece every time, so it can be learned; the music is written from this very list.
// drum: played for you. ro: press anywhere. L, R: press on that half of the screen. hold: press and stay. big: the last and largest
// rush: press as often as you can until it is over. still: a trap, keep your hands off
// It is laid out in bars of four beats, and a bar asks for one thing only; a green one takes two bars, so that there is time to press. From one colour to the next there are always two beats or more
// hard: the same wave for masters. day: a number; the beats stay where they are, but which side of the drum they come from is new every day
export function makeWave(k, hard = false, day = 0) {
  const W = where(k, hard), r = rng(W.tune * 97 + 11), [a, c] = hard ? [W.first ? 4 : 0, 24] : phases(k < 2 ? k : W.tune), notes = [], has = (x) => W.kinds.includes(x), late = W.tune >= 12; let u = 0, sd = r() < .5 ? 'L' : 'R';
  const unit = (q, sp, type = 'ro', len = 0) => { const own = type === 'twice' ? [{ b: q + 2 * sp, type: 'ro', len: 0, u, pair: 1 }, { b: q + 3 * sp, type: 'ro', len: 0, u, pair: 2 }] : [{ b: q + 2 * sp, type, len, u }]; notes.push({ b: q, type: 'drum', len: 0, u, to: type }, { b: q + sp, type: 'drum', len: 0, u, to: type }, ...own); u++; };   // to: what this beat of the drum leads to
  const BAR = {
    ro: (q) => { unit(q, .5); unit(q + 2, .5); }, side: (q) => { unit(q, .5, sd); if (r() < .7) sd = sd === 'L' ? 'R' : 'L'; unit(q + 2, .5, sd); sd = sd === 'L' ? 'R' : 'L'; },
    twice: (q) => unit(q, .5, 'twice'), hold: (q) => unit(q, .5, 'hold', 1.75), rush: (q) => unit(q, .5, 'rush', 5.5), still: (q) => { unit(q, .5); unit(q + 2, .5, 'still'); } };
  const plain = () => has('side') && (!has('ro') || r() < .6) ? 'side' : 'ro', extra = W.kinds.filter((x) => x !== 'ro' && x !== 'side'); for (let i = extra.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [extra[i], extra[j]] = [extra[j], extra[i]]; }
  for (let q = 0; q < a; q += 4) unit(q, 1, has('ro') ? 'ro' : sd);
  // plain ones in between, so that hands and head can settle; the further you are, the fewer
  const bars = (c - a) / 4, cost = (x) => x === 'rush' ? 2 : 1, most = extra.length ? Math.max(Math.min(extra.length, bars - 2), late ? 4 : 2) : 0, picks = []; let used = 0;
  for (let i = 0; picks.length < most && i < 12; i++) { const x = extra[i % extra.length]; if (used + cost(x) > bars - 1 || x === 'rush' && picks.includes(x)) continue; picks.push(x); used += cost(x); }
  const rest = bars - used, upto = (j) => Math.ceil(j * rest / (picks.length + 1)); let q = a; for (let j = 0; j <= picks.length; j++) { for (let i = upto(j); i < upto(j + 1); i++, q += 4) BAR[!i && has('side') && has('ro') && k < 4 ? 'side' : plain()](q); if (picks[j]) { BAR[picks[j]](q); q += 4 * cost(picks[j]); } }
  if (day) recolour(notes, a, c, rng(day * 131 + W.tune));
  unit(LAST, 1, 'big'); const pre = W.first ? PRE : 0, tail = W.last && W.C.tail || 0; for (const n of notes) n.b += pre; return { k, ...W, notes, pre, a: a + pre, c: c + pre, big: BIG + pre, beats: BEATS + pre + tail, tail, units: u };
}
function recolour(notes, a, c, r) {
  for (let q = a; q < c; q += 4) { const own = notes.filter((n) => n.b >= q && n.b < q + 4 && n.type !== 'drum'); if (own.length !== 2 || !own.every((n) => !n.pair && (n.type === 'ro' || sided(n)))) continue; const one = r() < .5, s = r() < .5 ? 'L' : 'R', t = r() < .65 ? s === 'L' ? 'R' : 'L' : s; own.forEach((n, i) => { n.type = one ? 'ro' : i ? t : s; for (const d of notes) if (d.u === n.u && d.type === 'drum') d.to = n.type; }); }
}
export const weight = (n) => n.type === 'drum' ? 0 : n.type === 'big' ? 3 : n.type === 'hold' || n.type === 'rush' ? 1.5 : 1;
const yours = (n) => n.type !== 'drum' && n.type !== 'still';

export class Row {
  constructor(seed, opt = {}) {
    this.opt = { chapter: 0, bias: 0, ...opt }; this.k0 = FIRST[this.opt.chapter]; this.t = 0; this.waves = []; this.notes = []; this.i = 0; this.lead = .6; this.ends = this.lead; this.k = -1; this.score = 0; this.takt = 1; this.streak = 0; this.v = 0; this.s = 0; this.over = false; this.ev = []; this.hold = null; this.revived = 0; this.err = 0; this.slack = 0; this.last = null; this.touch = -9; this.rush = null; const P = this.perks = this.opt.perks || {}; const D = this.day = this.opt.day || null, twist = this.twist = D?.twist || ''; this.worth = this.opt.hard ? 1.5 : 1; this.burn = BLAZE + (P.blaze || 0); this.shield = P.shield || 0; this.fire = .25 * (P.start || 0); this.blaze = 0;   // perks: what was bought in the shop. day: the journey of the day (src/daily.js), it ends after two places. worth: what every point counts for a master. slack: touches may still be on their way when a picture took long to draw
    this.work = 0; this.need = 1; this.frac = 0; this.stars = []; this.stat = { perfect: 0, strokes: 0, streak: 0, wave: 1, chapter: this.day ? 1 : this.opt.chapter + 1, big: 0, dailies: 0, passed: 0, clean: 0, sides: 0, holds: 0, rushes: 0, taps: 0, pressed: 0, twice: 0, combo: 1, waves: 0, stills: 0, blazes: 0, wrong: 0, sets: 0, drums: 0, missed: 0, stars: 0, score: 0 }; this.fill();
  }
  make(k) { const D = this.day; return makeWave(k, D ? k - this.k0 >= D.split : !!this.opt.hard, D ? D.seed : 0); }
  emit(type, d) { this.ev.push({ type, ...d }); }
  fill() {
    while (this.waves.length < this.k + 3) { const w = this.make(this.k0 + this.waves.length), q = 60 / w.bpm; w.t0 = this.ends; w.beat = q; w.end = this.ends += w.beats * q; w.miss = 0; for (const n of w.notes) { n.t = w.t0 + n.b * q; n.end = n.t + n.len * q; n.w = w; n.hit = 0; if (n.type === 'rush') { n.count = 0; n.want = Math.round(n.len * q * 3); } this.notes.push(n); } this.waves.push(w); }
    const N = this.notes; for (let i = Math.max(0, this.i - 1); i < N.length; i++) { const n = N[i], p = i ? n.t - N[i - 1].t : 1, q = i + 1 < N.length ? N[i + 1].t - n.t : 1; n.early = Math.min(EARLY, p * (n.pair === 2 ? .55 : i && yours(N[i - 1]) ? .3 : .5)); n.late = n.type === 'rush' ? (n.end - n.t) * .5 : Math.min(LATE, q * (yours(n) ? .7 : .5)); if (n.type === 'still') { n.early = Math.min(.15, p * .42); n.late = Math.min(.22, q * .42); } }   // after a RO there is more room to be late than to be early for what follows
  }
  get wave() { return this.waves[Math.max(0, this.k)]; }
  get beat() { const w = this.wave; return (this.t - w.t0) / w.beat; }                       // beats into the current wave (negative while counting in)
  get hush() { return this.k >= 0 && this.beat >= this.wave.c && this.beat < this.wave.big; }
  get show() { const w = this.wave; return this.k >= 0 && !!w.tail && this.beat >= w.big + 3.2; }   // nothing to press: look at what you did
  unit(n) { return n.w.notes.filter((m) => m.u === n.u); }
  get cheer() { return this.k >= 0 && this.beat >= this.wave.big; }
  get intro() { const w = this.wave; return w.pre && this.beat < w.pre ? Math.max(0, this.beat / w.pre) : 0; }           // 0..1 while a chapter tells where we are
  get mult() { return Math.min(8, 1 + Math.floor(this.streak / this.rung)) * (this.blaze ? this.hot : 1); }
  get rung() { return this.twist === 'combo' ? 3 : 6; }   // so many in a row for one more
  get hot() { return this.twist === 'triple' ? 3 : 2; }   // what fire makes of every point
  // ablaze: press well again and again and it catches fire. For a while everything counts double
  warm(x) { if (this.blaze) return; if (x > 0 && this.twist === 'fire') x *= 2; this.fire = Math.max(0, Math.min(1, this.fire + x)); if (this.fire >= 1) { this.blaze = this.t + this.burn; this.stat.blazes++; this.emit('blaze'); } }
  next(n = 1, all = false) { const o = []; for (let i = this.i; i < this.notes.length && o.length < n; i++) if (!this.notes[i].hit && (all || yours(this.notes[i]))) o.push(this.notes[i]); return o; }   // everything one may press; all: everything that will sound
  coming() { for (let i = this.i; i < this.notes.length; i++) if (!this.notes[i].hit && this.notes[i].type !== 'drum') return this.notes[i]; return null; }   // the next thing that wants something of you, even if it is to do nothing
  todo(n = 1) { const o = []; for (let i = this.i; i < this.notes.length && o.length < n; i++) if (!this.notes[i].hit && yours(this.notes[i])) o.push(this.notes[i]); return o; }   // what is left for you
  delay(at, n = this.todo()[0]) { return n ? at - this.opt.bias - n.t : -9; }   // how far from its beat a hand would be
  open(at, n = this.todo()[0]) { const e = this.delay(at, n); return !!n && e >= -n.early && e <= n.late; }
  points(n) { this.score += Math.round(n); this.stat.score = this.score; }
  hurt(x) { this.takt -= x * (1 - .07 * (this.perks.heart || 0)) * (this.day ? .95 : this.k0 + this.k <= 1 && !this.opt.hard ? .45 : .70 + .055 * this.wave.level); if (this.takt <= 0) { this.takt = 0; this.over = true; this.hold = null; this.emit('over'); } }
  // ----- the hand. side is 'L' or 'R', the half of the screen that was touched. There is one rule: press on the RO, and only there
  press(at, side) {
    if (this.over) return null; const t = at - this.opt.bias, g = this.rush; if (g) return t <= g.end ? this.stroke(g) : null;
    let n = null; for (let i = this.i; i < this.notes.length; i++) { const q = this.notes[i], e = t - q.t; if (e < -EARLY) break; if (q.type !== 'drum' && !q.hit && e >= -q.early && e <= q.late && (!n || n.pair !== 1 && Math.abs(e) < Math.abs(t - n.t))) n = q; }   // of RO RO the first one first, however late
    if (!n || sided(n) && side !== n.type) { this.wrong(t, n); return null; } this.touch = t; if (n.type === 'still') return this.trap(n);
    const e = t - n.t, k = n.type === 'big' ? 1.4 : 1, perfect = e >= PERFECT[0] * k && e <= PERFECT[1] * k; n.off = e; if (e <= LATE) { this.err += (e - this.err) * .06; this.opt.bias = Math.max(-.06, Math.min(.12, this.opt.bias + e * .03)); }   // phones all answer a little late: learn how late
    n.hit = perfect ? 2 : 1; if (n.type === 'hold') this.hold = n; if (n.type === 'rush') { this.rush = n; n.count = 1; this.stat.pressed++; } this.pull(n, perfect); return n;
  }
  // a press where there is no RO, or on the wrong side: it costs points, a step of the multiplier and a little strength, always and everywhere. Not
  // meant are a thumb that bounces, a second finger on a long RO, a hand that is just too late for a RO that is lost already, the story before the drum, and joy after the last big RO
  wrong(t, n) {
    if (this.hold || t - this.touch < .11 || this.k < 0 || this.wave.pre && this.beat < this.wave.pre - 1 || this.wave.last && this.beat > this.wave.big + 1.5) return; if (!n) for (let i = Math.min(this.i, this.notes.length - 1); i >= 0; i--) { const q = this.notes[i]; if (!yours(q) || !q.hit) continue; if (q.hit < 0 && t - q.t < .5) return; break; }
    this.touch = t; this.stat.wrong++; const c = Math.min(this.score, WRONG * this.mult); this.points(-c); this.streak = Math.max(0, this.streak - 6); this.warm(-.08); this.emit('wrong', { n, cost: c }); this.hurt(.045);
  }
  // green: every press is a stroke and brings points, as many as you can until the time is up. Every tenth brings more
  stroke(n) { n.count++; this.stat.pressed++; const ten = n.count % 10 === 0, p = Math.round((TAP + 5 * (this.perks.hands || 0) + (ten ? TEN : 0)) * this.mult * this.worth * (this.twist === 'rush' ? 2 : 1)); this.points(p); this.v = Math.min(19, this.v + .5); this.takt = Math.min(1, this.takt + .003); this.warm(ten ? .02 : .003); this.emit('tap', { n, i: n.count, ten, points: p }); return n; }
  rushed(n) { n.done = true; const good = n.count >= n.want; if (good) { this.stat.rushes++; this.push(n, .2); } this.stat.taps = Math.max(this.stat.taps, n.count); this.emit('rushed', { n, count: n.count, good }); }   // time is up
  // black: whoever presses walks into it, whoever keeps still has done it right
  trap(n) { n.hit = -1; n.w.miss++; const c = Math.min(this.score, 2 * WRONG * this.mult); this.streak = 0; this.warm(-.35); this.points(-c); this.emit('trap', { n, cost: c }); this.hurt(.13); return null; }
  calm(n) { n.hit = 2; this.stat.stills++; this.streak++; this.stat.streak = Math.max(this.stat.streak, this.streak); const p = 120 * this.mult * this.worth; this.points(p); this.push(n, 1); this.warm(.03); this.takt = Math.min(1, this.takt + .02); this.emit('calm', { n, points: p }); }
  pull(n, perfect) {
    this.last = n; const S = this.stat, big = n.type === 'big'; S.strokes++; S.sets++; this.streak++; S.streak = Math.max(S.streak, this.streak); if (perfect) S.perfect++; if (sided(n)) S.sides++; if (n.pair === 2 && n.w.notes.some((m) => m.u === n.u && m.pair === 1 && m.hit > 0)) S.twice++; S.combo = Math.max(S.combo, this.mult);
    let p = (perfect ? 180 : 110) * this.mult; if (big) { S.big++; p = (perfect ? 1000 : 700) * this.mult * (this.twist === 'giant' ? 2 : 1); if (!n.w.miss) { p += 500 * this.mult * (this.twist === 'clean' ? 4 : 1); S.clean++; } } p *= this.worth; this.points(p); this.push(n, perfect ? 1 : .8);
    this.takt = Math.min(1, this.takt + (big ? .22 : perfect ? .026 : .012)); this.v = Math.min(19, this.v + (big ? 7 : perfect ? 4.4 : 3.4)); this.emit(big ? 'big' : 'pull', { n, perfect, points: Math.round(p), clean: big && !n.w.miss }); this.warm(big ? .14 : perfect ? .055 : .03);
  }
  push(n, share) { this.work += weight(n) * share; this.frac = Math.min(1, this.work / this.need); }
  release(at) { const n = this.hold; if (!n) return; const t = at - this.opt.bias; this.hold = null; if (t >= n.end - Math.max(.2, n.w.beat * .5)) this.held(n); else this.emit('early', { n }); }   // let go too soon: no bonus, no harm
  held(n) { this.stat.holds++; const p = 120 * this.mult * this.worth; this.takt = Math.min(1, this.takt + .03); this.v += 2; this.points(p); this.push(n, .2); this.warm(.03); this.emit('held', { n, points: p }); }
  fail(n, why) { n.w.miss++; this.stat.missed++; if (this.shield > 0) { this.shield--; this.emit('shield', { n, left: this.shield }); return; } this.streak = 0; this.warm(-.2); this.emit('miss', { n, why }); this.hurt(n.type === 'big' ? .30 : .25); }
  revive() { this.over = false; this.rush = null; this.blaze = 0; this.fire = 0; this.revived++; this.takt = .7; this.streak = 0; for (const n of this.notes) if (!n.hit && n.t < this.t + 1.2) n.hit = -2; this.emit('revive'); }
  // a chapter is behind us: one to three horns for how it was rowed
  close() { const [three, two] = this.opt.hard ? [.975, .86] : [.93, .74], n = this.frac >= three ? 3 : this.frac >= two ? 2 : 1, c = this.wave.ch; this.stars.push([c, n]); this.stat.stars += n; this.points(n * 500 * this.worth); this.emit('closed', { c, stars: n }); }
  // ----- one step of time
  step(dt) {
    if (this.over) return; this.t += dt; if (this.blaze && this.t >= this.blaze) { this.blaze = 0; this.fire = 0; this.emit('ashes'); } const w = this.waves[this.k + 1]; if (this.t >= w.t0) {
      if (this.day && w.ch > this.day.to) { this.over = this.done = true; this.hold = null; this.emit('done'); return; }   // the journey of the day has an end
      if (w.first || this.k < 0) { if (this.k >= 0 && !this.wave.closed) this.close(); this.work = 0; this.frac = 0; let q = 0; for (let j = 0; j < w.C.bpm.length; j++) for (const n of this.make(FIRST[w.ch] + j).notes) q += weight(n); this.need = q * .97; if (this.blaze) this.blaze += (w.pre - 1) * w.beat; }
      if (this.k >= 0) this.stat.waves++; this.k++; this.stat.wave = this.k0 + this.k + 1; if (!this.day) this.stat.chapter = w.ch + 1; this.fill(); this.emit('wave', { w }); if (w.first || this.k === 0) this.emit('chapter', { w }); }
    if (this.show && !this.wave.closed) { const w = this.wave; w.closed = true; if (this.blaze) this.blaze += w.end - this.t; this.close(); }   // the crown is given while everybody looks, and no fire is lost over it
    if (this.hold && this.t - this.opt.bias >= this.hold.end) { const n = this.hold; this.hold = null; this.held(n); }
    if (this.rush) { const n = this.rush, t = this.t - this.opt.bias; if (t >= n.end && !n.done) this.rushed(n); if (t >= n.end + .3) this.rush = null; }   // a thumb in full swing may run on for a moment
    while (this.i < this.notes.length) {
      const n = this.notes[this.i]; if (n.hit) { this.i++; continue; }
      if (this.t - this.slack - this.opt.bias > n.t + n.late) { if (n.type === 'still') { this.calm(n); continue; } n.hit = -1; if (yours(n)) this.fail(n, 'late'); if (this.over) return; } else break; }
    this.v *= Math.exp(-dt * .52); this.s += this.v * dt;
  }
}
