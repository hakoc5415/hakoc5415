// The RO as a game, with no graphics, sound or browser in it, so it can be tested on its own.
// It is always the same three: boom, boom, RO! You hit the drum twice, then everybody pulls. Slow at first, then double time,
// then a held breath, one last boom, boom, and the big RO. Then the next wave, a little faster.
import { CHAPTERS, PRE, FIRST, where } from './journey.js';
export const PERFECT = .075, GOOD = .16, BEATS = 32, BIG = 28, LAST = 26;
export const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// where a wave changes pace, in beats: one boom boom RO in four beats | one in two beats | silence | the last boom, boom and the big RO | cheer
export const phases = (k) => [k < 2 ? 8 : k < 12 ? 4 : 0, 24];
// The same wave is the same piece every time, so it can be learned; the music is written from this very list.
export function makeWave(k) {
  const W = where(k), r = rng(W.tune * 97 + 11), [a, c] = phases(k < 2 ? k : W.tune), notes = [], has = (x) => W.kinds.includes(x), plain = has('ro'); let u = 0, sd = r() < .5 ? 'L' : 'R', since = 0;
  const unit = (q, sp, type = 'ro', len = 0) => { notes.push({ b: q, type: 'drum', len: 0, u }, { b: q + sp, type: 'drum', len: 0, u }, { b: q + 2 * sp, type, len, u }); if (type === 'twice') { notes[notes.length - 1].type = 'ro'; notes.push({ b: q + 3 * sp, type: 'ro', len: 0, u }); } u++; };
  for (let q = 0; q < a; q += 4) { unit(q, 1, !plain && has('side') ? sd : 'ro'); if (!plain) sd = sd === 'L' ? 'R' : 'L'; }
  for (let q = a; q < c;) { const x = r(), room = c - q; since++;
    if (has('hold') && room >= 4 && q % 4 === 0 && x < (has('side') ? .34 : .42)) { unit(q, .5, 'hold', 1.75); q += 4; since = 0; continue; }
    if (has('twice') && x > .62 && since > 1) { unit(q, .5, 'twice'); since = 0; q += 2; continue; }
    if (has('side') && (!plain || q >= 12 || x < .5)) { unit(q, .5, since % 5 === 0 ? 'ro' : sd); if (since % 5) sd = sd === 'L' ? 'R' : 'L'; q += 2; continue; }
    unit(q, .5); q += 2; }
  unit(LAST, 1, 'big'); const pre = W.first ? PRE : 0; for (const n of notes) n.b += pre; return { k, ...W, notes, pre, a: a + pre, c: c + pre, big: BIG + pre, beats: BEATS + pre, units: u };
}
export const weight = (n) => n.type === 'drum' ? 0 : n.type === 'big' ? 3 : n.type === 'hold' ? 1.5 : 1;

export class Row {
  constructor(seed, opt = {}) {
    this.opt = { chapter: 0, bias: 0, ...opt }; this.k0 = FIRST[this.opt.chapter]; this.t = 0; this.waves = []; this.notes = []; this.i = 0; this.lead = .6; this.ends = this.lead; this.k = -1; this.score = 0; this.takt = 1; this.streak = 0; this.v = 0; this.s = 0; this.over = false; this.ev = []; this.hold = null; this.revived = 0; this.err = 0; this.slack = 0; this.inARow = 0;   // slack: touches may still be on their way when a picture took long to draw
    this.work = 0; this.need = 1; this.frac = 0; this.stars = []; this.stat = { perfect: 0, strokes: 0, streak: 0, wave: 1, chapter: this.opt.chapter + 1, big: 0, clean: 0, heaves: 0, sides: 0, holds: 0, sets: 0, drums: 0, missed: 0, stars: 0, score: 0 }; this.fill();
  }
  emit(type, d) { this.ev.push({ type, ...d }); }
  fill() { while (this.waves.length < this.k + 3) { const w = makeWave(this.k0 + this.waves.length), q = 60 / w.bpm; w.t0 = this.ends; w.beat = q; w.end = this.ends += w.beats * q; w.miss = 0; for (const n of w.notes) { n.t = w.t0 + n.b * q; n.end = n.t + n.len * q; n.w = w; n.hit = 0; this.notes.push(n); } this.waves.push(w); } const N = this.notes; for (let i = 0; i < N.length; i++) { const g = Math.min(i ? N[i].t - N[i - 1].t : 1, i + 1 < N.length ? N[i + 1].t - N[i].t : 1); N[i].win = Math.min(GOOD, g * .46); } }
  get wave() { return this.waves[Math.max(0, this.k)]; }
  get beat() { const w = this.wave; return (this.t - w.t0) / w.beat; }                       // beats into the current wave (negative while counting in)
  get hush() { return this.k >= 0 && this.beat >= this.wave.c && this.beat < this.wave.big; }
  unit(n) { return n.w.notes.filter((m) => m.u === n.u); }
  get cheer() { return this.k >= 0 && this.beat >= this.wave.big; }
  get intro() { const w = this.wave; return w.pre && this.beat < w.pre ? Math.max(0, this.beat / w.pre) : 0; }           // 0..1 while a chapter tells where we are
  get mult() { return Math.min(8, 1 + Math.floor(this.streak / 8)); }
  next(n = 1) { const o = []; for (let i = this.i; i < this.notes.length && o.length < n; i++) if (!this.notes[i].hit) o.push(this.notes[i]); return o; }
  points(n) { this.score += Math.round(n); this.stat.score = this.score; }
  hurt(x) { this.takt -= x * (this.k <= 0 ? .55 : .80 + .026 * this.wave.k); if (this.takt <= 0) { this.takt = 0; this.over = true; this.hold = null; this.emit('over'); } }
  // ----- the hand. side is 'L' or 'R', the half of the screen that was touched
  press(at, side) {
    if (this.over) return; const t = at - this.opt.bias; let n = null; for (let i = this.i; i < this.notes.length; i++) { const q = this.notes[i]; if (q.t > t + GOOD) break; if (!q.hit && Math.abs(q.t - t) <= q.win && (!n || Math.abs(q.t - t) < Math.abs(n.t - t))) n = q; }
    if (!n) { const soon = this.next()[0]; if (this.k < 0 || this.cheer || soon && soon.t - t > 1.1 * this.wave.beat && !this.hush) { this.emit('off', { soft: true }); return; } this.emit('off', { hush: this.hush }); this.inARow = 0; this.hurt(this.hush ? .08 : .035); return; }
    if ((n.type === 'L' || n.type === 'R') && side !== n.type) { n.hit = -1; this.fail(n, 'side'); return; }
    const e = t - n.t, big = n.type === 'big', perfect = Math.abs(e) <= PERFECT * (big ? 1.25 : 1); this.err += (e - this.err) * .06; n.off = e; this.opt.bias = Math.max(-.12, Math.min(.22, this.opt.bias + e * .035));   // headphones and phones all answer a little late: learn how late
    if (n.type === 'drum') { n.hit = perfect ? 2 : 1; this.stat.drums++; this.takt = Math.min(1, this.takt + .006); this.points((perfect ? 15 : 10) * this.mult); this.emit('drum', { n, perfect }); return; }
    n.hit = perfect ? 2 : 1; if (n.type === 'hold') this.hold = n; this.pull(n, perfect);
  }
  pull(n, perfect) {
    this.last = n; const S = this.stat; S.strokes++; this.streak++; S.streak = Math.max(S.streak, this.streak); if (perfect) S.perfect++; if (n.type === 'L' || n.type === 'R') S.sides++; const big = n.type === 'big', U = this.unit(n), set = U.every((m) => m.type !== 'drum' || m.hit > 0); if (set && n === U[2]) { S.sets++; this.inARow++; }
    let p = (perfect ? 100 : 60) * (set ? 1.5 : 1) * this.mult; if (big) { S.big++; p = (perfect ? 1000 : 600) * this.mult; if (!n.w.miss) { p += 500 * this.mult; S.clean++; } } this.points(p); this.push(n, perfect ? 1 : .72);
    this.takt = Math.min(1, this.takt + (big ? .20 : perfect ? .034 : .014)); this.v = Math.min(19, this.v + (big ? 7 : perfect ? 4.4 : 3.4)); this.emit(big ? 'big' : 'pull', { n, perfect, set, points: Math.round(p), clean: big && !n.w.miss });
  }
  // the thumb went on pulling, all the way down, right after a good RO: a little more of everything. Nobody has to
  heave() { const n = this.last; if (!n || n.heaved || this.over || this.t - this.opt.bias > n.end + .5) return false; n.heaved = true; this.stat.heaves++; const p = (n.type === 'big' ? 300 : 30) * this.mult; this.points(p); this.takt = Math.min(1, this.takt + .01); this.v += 1.2; this.emit('heave', { n, points: p }); return true; }
  push(n, share) { this.work += weight(n) * share; this.frac = Math.min(1, this.work / this.need); }
  release(at) { const n = this.hold; if (!n) return; const t = at - this.opt.bias; this.hold = null; if (t >= n.end - Math.max(.16, n.w.beat * .3)) this.held(n); else { n.w.miss++; this.streak = 0; this.emit('early', { n }); this.hurt(.07); } }
  held(n) { this.stat.holds++; const p = 80 * this.mult; this.takt = Math.min(1, this.takt + .04); this.v += 2; this.points(p); this.push(n, .3); this.emit('held', { n, points: p }); }
  fail(n, why) { if (n.type === 'drum') { this.inARow = 0; this.emit('skip', { n }); this.hurt(.03); return; } n.w.miss++; this.inARow = 0; this.stat.missed++; this.streak = 0; this.emit('miss', { n, why }); this.hurt(n.type === 'big' ? .22 : .16); }
  revive() { this.over = false; this.revived++; this.takt = .7; this.streak = 0; for (const n of this.notes) if (!n.hit && n.t < this.t + 1.2) n.hit = -2; this.emit('revive'); }
  // a chapter is behind us: one to three horns for how it was rowed
  close() { const n = this.frac >= .93 ? 3 : this.frac >= .74 ? 2 : 1, c = this.wave.ch; this.stars.push([c, n]); this.stat.stars += n; this.points(n * 500); this.emit('closed', { c, stars: n }); }
  // ----- one step of time
  step(dt) {
    if (this.over) return; this.t += dt; const w = this.waves[this.k + 1]; if (this.t >= w.t0) {
      if (w.first || this.k < 0) { if (this.k >= 0) this.close(); this.work = 0; this.frac = 0; let q = 0; for (let j = 0; j < w.C.bpm.length; j++) for (const n of makeWave(FIRST[w.ch] + j).notes) q += weight(n); this.need = q * .97; }
      this.k++; this.stat.wave = this.k0 + this.k + 1; this.stat.chapter = w.ch + 1; this.fill(); this.emit('wave', { w }); if (w.first || this.k === 0) this.emit('chapter', { w }); }
    if (this.hold && this.t - this.opt.bias >= this.hold.end) { const n = this.hold; this.hold = null; this.held(n); }
    while (this.i < this.notes.length) { const n = this.notes[this.i]; if (n.hit) { this.i++; continue; } if (this.t - this.slack - this.opt.bias > n.t + n.win) { n.hit = -1; this.fail(n, 'late'); if (this.over) return; } else break; }
    this.v *= Math.exp(-dt * .52); this.s += this.v * dt;
  }
}
