// The RO as a game, with no graphics, sound or browser in it, so it can be tested on its own.
// It is always the same three: boom, boom, RO! You hit the drum twice, then everybody pulls. Slow at first, then double time,
// then a held breath, one last boom, boom, and the big RO. Then the next wave, a little faster.
export const START_CREW = 8, PERFECT = .075, GOOD = .16, BEATS = 32, BIG = 28;
export const BPMS = [78, 84, 90, 96, 102, 108, 114, 120, 126, 132, 138, 144];
export const BLOCK = 112, FIRST_STREET = 42;
export const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const bpmOf = (k) => k < BPMS.length ? BPMS[k] : BPMS[11] * 1.025 ** (k - 11);
export const streetOf = (s) => FIRST_STREET + Math.max(0, Math.floor(s / BLOCK));
export const isShip = (k) => k % 3 === 2;
// where a wave changes pace, in beats: one boom boom RO in four beats | one in two beats | silence | the last boom, boom and the big RO | cheer
export const phases = (k) => [k < 3 ? 8 : k < 7 ? 4 : 0, 24], LAST = 26;
const NAMES = [['Boom, boom, RO!', 'Hit the drum twice, then pull'], ['A little faster', 'Boom, boom, RO!'], ['The longship', 'Now the sides take turns'], ['The long pull', 'Hold the RO until it is full'], ['Everybody knows it now', 'Sometimes twice: RO, RO!'], ['Up the river', 'Left, right, together']];
const LATER = [['Louder', 'The whole block is rowing'], ['No time to breathe', 'Stay with the drum'], ['The fleet', 'Both sides, no rest'], ['The city shakes', 'Hold it, hold it'], ['Nobody goes home', 'Keep the beat alive'], ['Storm', 'Row!']];
// The same wave is the same piece every time, so it can be learned; the music is written from this very list.
export function makeWave(k) {
  const tier = k < 12 ? k : 9 + k % 3, r = rng(tier * 97 + 11), ship = isShip(k), [a, c] = phases(tier), notes = []; let u = 0, sd = r() < .5 ? 'L' : 'R', since = 0;
  const unit = (q, sp, type = 'ro', len = 0) => { notes.push({ b: q, type: 'drum', len: 0, u }, { b: q + sp, type: 'drum', len: 0, u }, { b: q + 2 * sp, type, len, u }); if (type === 'twice') { notes[notes.length - 1].type = 'ro'; notes.push({ b: q + 3 * sp, type: 'ro', len: 0, u }); } u++; };
  for (let q = 0; q < a; q += 4) unit(q, 1);
  for (let q = a; q < c;) { const x = r(), room = c - q; since++; if (ship) { const all = tier > 4 && since % 5 === 0; unit(q, .5, all ? 'ro' : sd); if (!all && !(tier > 7 && x < .3)) sd = sd === 'L' ? 'R' : 'L'; q += 2; } else if (tier >= 3 && room >= 4 && q % 4 === 0 && x < .40) { unit(q, .5, 'hold', 1.75); q += 4; } else if (tier >= 4 && x > .74 && since > 1) { unit(q, .5, 'twice'); since = 0; q += 2; } else { unit(q, .5); q += 2; } }
  unit(LAST, 1, 'big'); const nm = k < 6 ? NAMES[k] : LATER[(k - 6) % 6]; return { k, ship, bpm: bpmOf(k), notes, a, c, units: u, name: nm[0], line: nm[1] };
}

export class Row {
  constructor(seed, opt = {}) {
    this.r = rng(seed); this.opt = { crew: 0, bias: 0, ...opt }; this.t = 0; this.waves = []; this.notes = []; this.i = 0; this.lead = 60 / BPMS[0] * 2 + 1; this.ends = this.lead; this.k = -1; this.crew = START_CREW + this.opt.crew; this.peak = this.crew; this.takt = 1; this.streak = 0; this.v = 0; this.s = 0; this.over = false; this.ev = []; this.hold = null; this.revived = 0; this.err = 0; this.slack = 0; this.inARow = 0;   // slack: touches may still be on their way when a picture took long to draw
   
    this.stat = { crew: this.crew, joined: 0, perfect: 0, strokes: 0, streak: 0, wave: 1, big: 0, clean: 0, sides: 0, holds: 0, sets: 0, drums: 0, missed: 0, street: FIRST_STREET }; this.fill();
  }
  emit(type, d) { this.ev.push({ type, ...d }); }
  fill() { while (this.waves.length < this.k + 3) { const w = makeWave(this.waves.length), q = 60 / w.bpm; w.t0 = this.ends; w.beat = q; w.end = this.ends += BEATS * q; w.miss = 0; for (const n of w.notes) { n.t = w.t0 + n.b * q; n.end = n.t + n.len * q; n.w = w; n.hit = 0; this.notes.push(n); } this.waves.push(w); } const N = this.notes; for (let i = 0; i < N.length; i++) { const g = Math.min(i ? N[i].t - N[i - 1].t : 1, i + 1 < N.length ? N[i + 1].t - N[i].t : 1); N[i].win = Math.min(GOOD, g * .46); } }
  get wave() { return this.waves[Math.max(0, this.k)]; }
  get beat() { const w = this.wave; return (this.t - w.t0) / w.beat; }                       // beats into the current wave (negative while counting in)
  get hush() { return this.k >= 0 && this.beat >= this.wave.c && this.beat < BIG; }
  unit(n) { return n.w.notes.filter((m) => m.u === n.u); }
  get cheer() { return this.k >= 0 && this.beat >= BIG; }
  get mult() { return Math.min(5, 1 + Math.floor(this.streak / 10)); }
  next(n = 1) { const o = []; for (let i = this.i; i < this.notes.length && o.length < n; i++) if (!this.notes[i].hit) o.push(this.notes[i]); return o; }
  join(n) { this.crew += n; this.stat.joined += n; this.peak = Math.max(this.peak, this.crew); this.stat.crew = this.peak; }
  lose(share, least) { const n = Math.min(this.crew - 1, Math.max(least, Math.round(this.crew * share))); this.crew -= n; return n; }
  hurt(x) { this.takt -= x * (this.k <= 0 ? .6 : .92 + .055 * this.k); if (this.takt <= 0) { this.takt = 0; this.over = true; this.hold = null; this.emit('over'); } }
  // ----- the hand. side is 'L' or 'R', the half of the screen that was touched
  press(at, side) {
    if (this.over) return; const t = at - this.opt.bias; let n = null; for (let i = this.i; i < this.notes.length; i++) { const q = this.notes[i]; if (q.t > t + GOOD) break; if (!q.hit && Math.abs(q.t - t) <= q.win && (!n || Math.abs(q.t - t) < Math.abs(n.t - t))) n = q; }
    if (!n) { const soon = this.next()[0]; if (this.k < 0 || this.cheer || soon && soon.t - t > 1.1 * this.wave.beat && !this.hush) { this.emit('off', { soft: true }); return; } this.emit('off', { hush: this.hush }); this.inARow = 0; this.hurt(this.hush ? .08 : .035); return; }
    if ((n.type === 'L' || n.type === 'R') && side !== n.type) { n.hit = -1; this.fail(n, 'side'); return; }
    const e = t - n.t, big = n.type === 'big', perfect = Math.abs(e) <= PERFECT * (big ? 1.25 : 1); this.err += (e - this.err) * .06; n.off = e; this.opt.bias = Math.max(-.12, Math.min(.22, this.opt.bias + e * .035));   // headphones and phones all answer a little late: learn how late
    if (n.type === 'drum') { n.hit = perfect ? 2 : 1; this.stat.drums++; this.takt = Math.min(1, this.takt + .006); this.emit('drum', { n, perfect }); return; }
    n.hit = perfect ? 2 : 1; if (n.type === 'hold') this.hold = n; this.pull(n, perfect);
  }
  pull(n, perfect) {
    const S = this.stat; S.strokes++; this.streak++; S.streak = Math.max(S.streak, this.streak); if (perfect) S.perfect++; if (n.type === 'L' || n.type === 'R') S.sides++; const big = n.type === 'big'; const set = this.unit(n).every((m) => m.type !== 'drum' || m.hit > 0); if (set && n.b - this.unit(n)[1].b <= 1) { S.sets++; this.inARow++; } let j = (perfect ? 2 : 1) * (set ? 2 : 1) * this.mult; if (big) { S.big++; j = Math.max(perfect ? 10 : 5, Math.round(this.crew * (perfect ? .18 : .09))); if (!n.w.miss) { j += Math.max(5, Math.round(this.crew * .15)); S.clean++; } }
    this.takt = Math.min(1, this.takt + (big ? .18 : perfect ? .03 : .012)); this.v = Math.min(19, this.v + (big ? 7 : perfect ? 3.1 : 2.4)); this.join(j); this.emit(big ? 'big' : 'pull', { n, perfect, set, joined: j, clean: big && !n.w.miss });
  }
  release(at) { const n = this.hold; if (!n) return; const t = at - this.opt.bias; this.hold = null; if (t >= n.end - Math.max(.16, n.w.beat * .3)) this.held(n); else { n.w.miss++; this.streak = 0; this.emit('early', { n }); this.hurt(.07); } }
  held(n) { this.stat.holds++; const j = 3 * this.mult; this.takt = Math.min(1, this.takt + .04); this.v += 2; this.join(j); this.emit('held', { n, joined: j }); }
  fail(n, why) { if (n.type === 'drum') { this.inARow = 0; this.emit('skip', { n }); this.hurt(.03); return; } n.w.miss++; this.inARow = 0; this.stat.missed++; this.streak = 0; const lost = this.lose(n.type === 'big' ? .15 : .05, 1); this.emit('miss', { n, why, lost }); this.hurt(n.type === 'big' ? .22 : .16); }
  revive() { this.over = false; this.revived++; this.takt = .7; this.streak = 0; for (const n of this.notes) if (!n.hit && n.t < this.t + 1.2) n.hit = -2; this.emit('revive'); }
  // ----- one step of time
  step(dt) {
    if (this.over) return; this.t += dt; const w = this.waves[this.k + 1]; if (this.t >= w.t0 - (this.k < 0 ? 0 : 0)) { this.k++; this.stat.wave = this.k + 1; this.fill(); this.emit('wave', { w }); }
    if (this.hold && this.t - this.opt.bias >= this.hold.end) { const n = this.hold; this.hold = null; this.held(n); }
    while (this.i < this.notes.length) { const n = this.notes[this.i]; if (n.hit) { this.i++; continue; } if (this.t - this.slack - this.opt.bias > n.t + n.win) { n.hit = -1; this.fail(n, 'late'); if (this.over) return; } else break; }
    this.v *= Math.exp(-dt * .52); this.s += this.v * dt; const st = streetOf(this.s); if (st !== this.stat.street) { this.stat.street = st; this.emit('street', { n: st }); }
  }
}
