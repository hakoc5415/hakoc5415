// The RO as a game, with no graphics, sound or browser in it, so it can be tested on its own.
// Two drum beats, then everybody pulls and shouts "RO!". Faster and faster, then a held breath, then the big one. Then the next wave.
export const START_CREW = 8, PERFECT = .07, GOOD = .15, BEATS = 32, BIG = 28;
export const BPMS = [88, 96, 104, 112, 120, 128, 136, 144, 152, 160, 168, 176];
export const BLOCK = 112, FIRST_STREET = 42;
export const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const bpmOf = (k) => k < BPMS.length ? BPMS[k] : BPMS[11] * 1.03 ** (k - 11);
export const streetOf = (s) => FIRST_STREET + Math.max(0, Math.floor(s / BLOCK));
export const isShip = (k) => k % 3 === 2;
// where a wave changes pace, in beats: slow (boom boom RO, breathe) | half time (boom-boom RO) | every beat | hush | BIG | cheer
export const phases = (k) => k < 3 ? [8, 16, 24] : k < 6 ? [4, 12, 24] : [0, 8, 24];
const NAMES = [['Boom, boom, RO!', 'Pull together on every RO'], ['A little faster', 'Two quick ones: RO RO'], ['The longship', 'Left side, right side'], ['The long pull', 'Hold it until the ring closes'], ['Everybody knows it now', 'Doubles and long pulls'], ['Up the river', 'The oars take turns']];
const LATER = [['Louder', 'The whole block is rowing'], ['Faster than the drum', 'Stay with it'], ['The fleet', 'Both sides, no rest'], ['The city shakes', 'Hold, double, hold'], ['Nobody goes home', 'Keep the beat alive'], ['Storm', 'Row!']];

export function makeWave(k, r) {
  const ship = isShip(k), [a, b, c] = phases(k), notes = [], booms = [], boom = (q, v = 1) => booms.push({ b: q, v }), add = (q, type = 'ro', len = 0) => notes.push({ b: q, type, len }); let sd = r() < .5 ? 'L' : 'R'; const flip = () => sd = sd === 'L' ? 'R' : 'L';
  for (let q = 0; q < a; q += 4) { boom(q); boom(q + 1); add(q + 2); }
  for (let q = a; q < b; q += 2) { boom(q, .9); boom(q + .5, .9); add(q + 1, ship ? sd : 'ro'); if (ship) flip(); }
  for (let q = b; q < c; q += 4) {
    const x = r(); if (ship) { if (k > 4 && x < .4) { add(q, sd); add(q + 1, sd); flip(); add(q + 2, sd); add(q + 3, sd); flip(); } else if (k > 7 && x < .6) { add(q, sd); add(q + .5, flip()); add(q + 1, flip()); add(q + 2, flip()); add(q + 3, flip()); flip(); } else for (let i = 0; i < 4; i++) { add(q + i, sd); flip(); } continue; }
    if (k >= 3 && x < .42) { add(q, 'hold', 1.5); add(q + 2); add(q + 3); } else if (k >= 1 && x < .72) { add(q); add(q + .5); add(q + 2); add(q + (k > 5 ? 2.5 : 3)); } else if (k >= 6 && x < .86) { add(q); add(q + 1); add(q + 1.5); add(q + 2); add(q + 3); } else for (let i = 0; i < 4; i++) add(q + i);
  }
  add(BIG, 'big'); const nm = k < 6 ? NAMES[k] : LATER[(k - 6) % 6]; return { k, ship, bpm: bpmOf(k), notes, booms, a, b, c, name: nm[0], line: nm[1] };
}

export class Row {
  constructor(seed, opt = {}) {
    this.r = rng(seed); this.opt = { crew: 0, bias: 0, ...opt }; this.t = 0; this.waves = []; this.notes = []; this.i = 0; this.lead = 60 / BPMS[0] * 4 + .5; this.ends = this.lead; this.k = -1; this.crew = START_CREW + this.opt.crew; this.peak = this.crew; this.takt = 1; this.streak = 0; this.v = 0; this.s = 0; this.over = false; this.ev = []; this.hold = null; this.revived = 0; this.err = 0; this.slack = 0;   // slack: touches may still be on their way when a picture took long to draw
   
    this.stat = { crew: this.crew, joined: 0, perfect: 0, strokes: 0, streak: 0, wave: 1, big: 0, clean: 0, sides: 0, holds: 0, missed: 0, street: FIRST_STREET }; this.fill();
  }
  emit(type, d) { this.ev.push({ type, ...d }); }
  fill() { while (this.waves.length < this.k + 3) { const w = makeWave(this.waves.length, this.r), q = 60 / w.bpm; w.t0 = this.ends; w.beat = q; w.end = this.ends += BEATS * q; w.miss = 0; for (const n of w.notes) { n.t = w.t0 + n.b * q; n.end = n.t + n.len * q; n.w = w; n.hit = 0; this.notes.push(n); } for (const x of w.booms) x.t = w.t0 + x.b * q; this.waves.push(w); } const N = this.notes; for (let i = 0; i < N.length; i++) { const g = Math.min(i ? N[i].t - N[i - 1].t : 1, i + 1 < N.length ? N[i + 1].t - N[i].t : 1); N[i].win = Math.min(GOOD, g * .46); } }
  get wave() { return this.waves[Math.max(0, this.k)]; }
  get beat() { const w = this.wave; return (this.t - w.t0) / w.beat; }                       // beats into the current wave (negative while counting in)
  get hush() { return this.k >= 0 && this.beat >= this.wave.c && this.beat < BIG; }
  get cheer() { return this.k >= 0 && this.beat >= BIG; }
  get mult() { return Math.min(5, 1 + Math.floor(this.streak / 10)); }
  next(n = 1) { const o = []; for (let i = this.i; i < this.notes.length && o.length < n; i++) if (!this.notes[i].hit) o.push(this.notes[i]); return o; }
  join(n) { this.crew += n; this.stat.joined += n; this.peak = Math.max(this.peak, this.crew); this.stat.crew = this.peak; }
  lose(share, least) { const n = Math.min(this.crew - 1, Math.max(least, Math.round(this.crew * share))); this.crew -= n; return n; }
  hurt(x) { this.takt -= x * (this.k <= 0 ? .6 : .92 + .055 * this.k); if (this.takt <= 0) { this.takt = 0; this.over = true; this.hold = null; this.emit('over'); } }
  // ----- the hand. side is 'L' or 'R', the half of the screen that was touched
  press(at, side) {
    if (this.over) return; const t = at - this.opt.bias; let n = null; for (let i = this.i; i < this.notes.length; i++) { const q = this.notes[i]; if (q.t > t + GOOD) break; if (!q.hit && Math.abs(q.t - t) <= q.win && (!n || Math.abs(q.t - t) < Math.abs(n.t - t))) n = q; }
    if (!n) { if (this.k < 0) { this.emit('off', { soft: true }); return; } const soon = this.next()[0]; if (this.cheer || soon && soon.t - t > 2.2 * this.wave.beat && !this.hush) { this.emit('off', { soft: true }); return; } this.streak = 0; this.emit('off', { hush: this.hush }); this.hurt(this.hush ? .10 : .05); return; }
    if ((n.type === 'L' || n.type === 'R') && side !== n.type) { n.hit = -1; this.fail(n, 'side'); return; }
    const e = t - n.t, big = n.type === 'big', perfect = Math.abs(e) <= PERFECT * (big ? 1.25 : 1); this.err += (e - this.err) * .06; if (n.type === 'hold') { n.hit = 1; n.perfect = perfect; this.hold = n; this.pull(n, perfect); } else { n.hit = perfect ? 2 : 1; this.pull(n, perfect); }
  }
  pull(n, perfect) {
    const S = this.stat; S.strokes++; this.streak++; S.streak = Math.max(S.streak, this.streak); if (perfect) S.perfect++; if (n.type === 'L' || n.type === 'R') S.sides++; const big = n.type === 'big'; let j = (perfect ? 2 : 1) * this.mult; if (big) { S.big++; j = Math.max(perfect ? 10 : 5, Math.round(this.crew * (perfect ? .18 : .09))); if (!n.w.miss) { j += Math.max(5, Math.round(this.crew * .15)); S.clean++; } }
    this.takt = Math.min(1, this.takt + (big ? .18 : perfect ? .028 : .008)); this.v = Math.min(19, this.v + (big ? 7 : perfect ? 3.1 : 2.4)); this.join(j); this.emit(big ? 'big' : 'pull', { n, perfect, joined: j, clean: big && !n.w.miss });
  }
  release(at) { const n = this.hold; if (!n) return; const t = at - this.opt.bias; this.hold = null; if (t >= n.end - Math.max(.16, n.w.beat * .3)) this.held(n); else { n.w.miss++; this.streak = 0; this.emit('early', { n }); this.hurt(.07); } }
  held(n) { this.stat.holds++; const j = 3 * this.mult; this.takt = Math.min(1, this.takt + .04); this.v += 2; this.join(j); this.emit('held', { n, joined: j }); }
  fail(n, why) { n.w.miss++; this.stat.missed++; this.streak = 0; const lost = this.lose(n.type === 'big' ? .15 : .05, 1); this.emit('miss', { n, why, lost }); this.hurt(n.type === 'big' ? .22 : .16); }
  revive() { this.over = false; this.revived++; this.takt = .7; this.streak = 0; for (const n of this.notes) if (!n.hit && n.t < this.t + 1.2) n.hit = -2; this.emit('revive'); }
  // ----- one step of time
  step(dt) {
    if (this.over) return; this.t += dt; const w = this.waves[this.k + 1]; if (this.t >= w.t0 - (this.k < 0 ? 0 : 0)) { this.k++; this.stat.wave = this.k + 1; this.fill(); this.emit('wave', { w }); }
    if (this.hold && this.t - this.opt.bias >= this.hold.end) { const n = this.hold; this.hold = null; this.held(n); }
    while (this.i < this.notes.length) { const n = this.notes[this.i]; if (n.hit) { this.i++; continue; } if (this.t - this.slack - this.opt.bias > n.t + n.win) { n.hit = -1; this.fail(n, 'late'); if (this.over) return; } else break; }
    this.v *= Math.exp(-dt * .52); this.s += this.v * dt; const st = streetOf(this.s); if (st !== this.stat.street) { this.stat.street = st; this.emit('street', { n: st }); }
  }
}
