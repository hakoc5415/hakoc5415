// The RO as a game, with no graphics, sound or browser in it, so it can be tested on its own.
// It is always the same three: boom, boom, RO! You hear the drum and press on the RO. Slow at first, then double time, then a held
// breath, one last boom, boom, and the big RO. Then the next wave, a little faster.
import { CHAPTERS, PRE, FIRST, where } from './journey.js';
export const BEATS = 32, BIG = 28, LAST = 26;
// How early and how late a press still counts, in seconds. Later is forgiven more than earlier: people hear, and then press.
export const EARLY = .20, LATE = .30, PERFECT = [-.09, .13], TAP = [.15, .17];   // TAP: how near to a boom you have to be to be drumming along
export const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// where a wave changes pace, in beats: one boom boom RO in four beats | one in two beats | silence | the last boom, boom and the big RO | cheer
export const phases = (k) => [k < 2 ? 8 : k < 12 ? 4 : 0, 24];
// The same wave is the same piece every time, so it can be learned; the music is written from this very list.
// drum: played for you, and you may drum along. ro: press anywhere. L, R: press on that half of the screen. hold: press and stay. big: the last and largest
export function makeWave(k) {
  const W = where(k), r = rng(W.tune * 97 + 11), [a, c] = phases(k < 2 ? k : W.tune), notes = [], has = (x) => W.kinds.includes(x), plain = has('ro'); let u = 0, sd = r() < .5 ? 'L' : 'R', since = 0;
  const unit = (q, sp, type = 'ro', len = 0) => { notes.push({ b: q, type: 'drum', len: 0, u }, { b: q + sp, type: 'drum', len: 0, u }, { b: q + 2 * sp, type, len, u }); if (type === 'twice') { Object.assign(notes[notes.length - 1], { type: 'ro', pair: 1 }); notes.push({ b: q + 3 * sp, type: 'ro', len: 0, u, pair: 2 }); } for (const n of notes) if (n.u === u && n.type === 'drum') n.to = type; u++; };   // to: what this beat of the drum leads to
  for (let q = 0; q < a; q += 4) { unit(q, 1, !plain && has('side') ? sd : 'ro'); if (!plain) sd = sd === 'L' ? 'R' : 'L'; }
  for (let q = a; q < c;) { const x = r(), room = c - q; since++;
    if (has('hold') && room >= 4 && q % 4 === 0 && x < (has('side') ? .34 : .42)) { unit(q, .5, 'hold', 1.75); q += 4; since = 0; continue; }
    if (has('twice') && x > .62 && since > 1) { unit(q, .5, 'twice'); since = 0; q += 2; continue; }
    if (has('side') && (!plain || q >= 12 || x < .5)) { unit(q, .5, since % 5 === 0 ? 'ro' : sd); if (since % 5) sd = sd === 'L' ? 'R' : 'L'; q += 2; continue; }
    unit(q, .5); q += 2; }
  unit(LAST, 1, 'big'); const pre = W.first ? PRE : 0; for (const n of notes) n.b += pre; return { k, ...W, notes, pre, a: a + pre, c: c + pre, big: BIG + pre, beats: BEATS + pre, units: u };
}
export const weight = (n) => n.type === 'drum' ? 0 : n.type === 'big' ? 3 : n.type === 'hold' ? 1.5 : 1;
const yours = (n) => n.type !== 'drum', sided = (n) => n.type === 'L' || n.type === 'R';

export class Row {
  constructor(seed, opt = {}) {
    this.opt = { chapter: 0, bias: 0, ...opt }; this.k0 = FIRST[this.opt.chapter]; this.t = 0; this.waves = []; this.notes = []; this.i = 0; this.lead = .6; this.ends = this.lead; this.k = -1; this.score = 0; this.takt = 1; this.streak = 0; this.v = 0; this.s = 0; this.over = false; this.ev = []; this.hold = null; this.revived = 0; this.err = 0; this.slack = 0; this.last = null; this.heat = 0; this.heatAt = 0; this.shut = -9; this.touch = -9;   // slack: touches may still be on their way when a picture took long to draw
    this.work = 0; this.need = 1; this.frac = 0; this.stars = []; this.stat = { perfect: 0, strokes: 0, streak: 0, wave: 1, chapter: this.opt.chapter + 1, big: 0, clean: 0, sides: 0, holds: 0, sets: 0, drums: 0, missed: 0, stars: 0, score: 0 }; this.fill();
  }
  emit(type, d) { this.ev.push({ type, ...d }); }
  fill() {
    while (this.waves.length < this.k + 3) { const w = makeWave(this.k0 + this.waves.length), q = 60 / w.bpm; w.t0 = this.ends; w.beat = q; w.end = this.ends += w.beats * q; w.miss = 0; for (const n of w.notes) { n.t = w.t0 + n.b * q; n.end = n.t + n.len * q; n.w = w; n.hit = 0; this.notes.push(n); } this.waves.push(w); }
    const N = this.notes; for (let i = Math.max(0, this.i - 1); i < N.length; i++) { const n = N[i], p = i ? n.t - N[i - 1].t : 1, q = i + 1 < N.length ? N[i + 1].t - n.t : 1; n.early = Math.min(yours(n) ? EARLY : TAP[0], p * (n.pair === 2 ? .55 : i && yours(N[i - 1]) ? .3 : .5)); n.late = Math.min(yours(n) ? LATE : TAP[1], q * (yours(n) ? .7 : .5)); }   // after a RO there is more room to be late than to be early for what follows
  }
  get wave() { return this.waves[Math.max(0, this.k)]; }
  get beat() { const w = this.wave; return (this.t - w.t0) / w.beat; }                       // beats into the current wave (negative while counting in)
  get hush() { return this.k >= 0 && this.beat >= this.wave.c && this.beat < this.wave.big; }
  unit(n) { return n.w.notes.filter((m) => m.u === n.u); }
  get cheer() { return this.k >= 0 && this.beat >= this.wave.big; }
  get intro() { const w = this.wave; return w.pre && this.beat < w.pre ? Math.max(0, this.beat / w.pre) : 0; }           // 0..1 while a chapter tells where we are
  get mult() { return Math.min(8, 1 + Math.floor(this.streak / 6)); }
  next(n = 1) { const o = []; for (let i = this.i; i < this.notes.length && o.length < n; i++) if (!this.notes[i].hit) o.push(this.notes[i]); return o; }   // everything that will sound
  todo(n = 1) { const o = []; for (let i = this.i; i < this.notes.length && o.length < n; i++) if (!this.notes[i].hit && yours(this.notes[i])) o.push(this.notes[i]); return o; }   // what is left for you
  delay(at, n = this.todo()[0]) { return n ? at - this.opt.bias - n.t : -9; }   // how far from its beat a hand would be
  open(at, n = this.todo()[0]) { const e = this.delay(at, n); return !!n && e >= -n.early && e <= n.late; }
  points(n) { this.score += Math.round(n); this.stat.score = this.score; }
  hurt(x) { this.takt -= x * (this.k0 + this.k <= 1 ? .45 : .70 + .055 * this.wave.k); if (this.takt <= 0) { this.takt = 0; this.over = true; this.hold = null; this.emit('over'); } }
  // ----- the hand. side is 'L' or 'R', the half of the screen that was touched. Pressing along with a boom is free. A press for nothing costs
  // points, and pressing again and again shuts the drum for a moment: whoever only hammers does not get through
  press(at, side) {
    if (this.over) return null; const t = at - this.opt.bias; if (this.t < this.shut) { this.emit('shut'); return null; } let n = null; for (let i = this.i; i < this.notes.length; i++) { const q = this.notes[i], e = t - q.t; if (e < -EARLY) break; if (!q.hit && e >= -q.early && e <= q.late && (!n || n.pair !== 1 && Math.abs(e) < Math.abs(t - n.t))) n = q; }   // of RO RO the first one first, however late
    if (!n || sided(n) && side !== n.type) return this.wrong(t, n, side); this.touch = t;
    const e = t - n.t, k = n.type === 'big' ? 1.4 : 1, perfect = e >= PERFECT[0] * k && e <= PERFECT[1] * k; this.err += (e - this.err) * .06; n.off = e; this.opt.bias = Math.max(-.06, Math.min(.12, this.opt.bias + e * .03));   // phones all answer a little late: learn how late
    n.hit = perfect ? 2 : 1; if (n.type === 'drum') { this.stat.drums++; this.emit('drum', { n, perfect }); return n; } if (n.type === 'hold') this.hold = n; this.pull(n, perfect); return n;
  }
  wrong(t, n, side) {
    const q = this.todo()[0]; if (this.hold || t - this.touch < .12 || !n && !this.hush && !(q && q.t - t < 3.6 * q.w.beat)) return null;   // another finger, a hand that bounced, or nothing going on: free
    let was = null; for (let i = this.notes.length - 1; i >= 0 && !was; i--) if (yours(this.notes[i]) && this.notes[i].t <= t && this.notes[i].hit) was = this.notes[i];
    const why = n ? 'side' : was && was.hit < 0 && t - was.t < .9 ? 'late' : this.hush ? 'hush' : was && was.hit > 0 && t - was.t < .45 * was.w.beat ? 'again' : 'early'; if (why === 'late') { this.emit('bad', { why, cost: 0 }); return null; }   // that one is lost already: once is enough
    this.touch = t; this.heat = Math.max(0, this.heat - (t - this.heatAt) * .5) + 1; this.heatAt = t; const cost = Math.min(this.score, 40 * this.mult); this.points(-cost); this.emit('bad', { why, cost, n, side });
    if (this.heat >= 3) { this.heat = 0; this.shut = this.t + Math.max(1.1, Math.min(1.6, this.wave.beat * 2.2)); this.shutFor = this.shut - this.t; this.emit('block', {}); } return null;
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
  revive() { this.over = false; this.shut = -9; this.heat = 0; this.revived++; this.takt = .7; this.streak = 0; for (const n of this.notes) if (!n.hit && n.t < this.t + 1.2) n.hit = -2; this.emit('revive'); }
  // a chapter is behind us: one to three horns for how it was rowed
  close() { const n = this.frac >= .93 ? 3 : this.frac >= .74 ? 2 : 1, c = this.wave.ch; this.stars.push([c, n]); this.stat.stars += n; this.points(n * 500); this.emit('closed', { c, stars: n }); }
  // ----- one step of time
  step(dt) {
    if (this.over) return; this.t += dt; const w = this.waves[this.k + 1]; if (this.t >= w.t0) {
      if (w.first || this.k < 0) { if (this.k >= 0) this.close(); this.work = 0; this.frac = 0; let q = 0; for (let j = 0; j < w.C.bpm.length; j++) for (const n of makeWave(FIRST[w.ch] + j).notes) q += weight(n); this.need = q * .97; }
      this.k++; this.stat.wave = this.k0 + this.k + 1; this.stat.chapter = w.ch + 1; this.fill(); this.emit('wave', { w }); if (w.first || this.k === 0) this.emit('chapter', { w }); }
    if (this.hold && this.t - this.opt.bias >= this.hold.end) { const n = this.hold; this.hold = null; this.held(n); }
    while (this.i < this.notes.length) {
      const n = this.notes[this.i]; if (n.hit) { this.i++; continue; }
      if (this.t - this.slack - this.opt.bias > n.t + n.late) { n.hit = -1; if (yours(n)) this.fail(n, 'late'); if (this.over) return; } else break; }
    this.v *= Math.exp(-dt * .52); this.s += this.v * dt;
  }
}
