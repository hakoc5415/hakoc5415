// RO RUSH: the rules, with no graphics, sound or browser in them, so they can be tested on their own.
// Distances are metres along the avenue (s), across it (lane * LANE) and above it (y).
export const LANE = 2.4, BLOCK = 112, GAP = 15, FIRST_STREET = 34;
export const JUMP_V = 9.6, GRAVITY = 29, DROP_V = -22, SLIDE_T = .68, LANE_T = .15;
export const START_CREW = 3, HIT_LOSS = .5, SAFE_CREW = 3;
export const RUSH_BEATS = 12, PERFECT = .075, GOOD = .16;

// what stands in the road: len along the street, top = height, under = free height below it
export const KIND = {
  barricade: { len: .7, top: 1.0, act: 'jump' }, jersey: { len: .7, top: .8, act: 'jump' }, cones: { len: .7, top: .6, act: 'jump' }, bags: { len: 1, top: .85, act: 'jump' },
  overhead: { len: 1.1, top: 3.1, under: 1.36, act: 'slide' }, hotdog: { len: 2, top: 2.7, act: 'wall' },
  taxi: { len: 4.7, top: 1.6, act: 'wall', roof: 1 }, sedan: { len: 4.7, top: 1.5, act: 'wall', roof: 1 }, truck: { len: 7.7, top: 3.3, act: 'wall', roof: 1 }, van: { len: 7.7, top: 3.3, act: 'wall', roof: 1 }, bus: { len: 11.8, top: 3.05, act: 'wall', roof: 1 }, ramp: { len: 6.2, top: 3.05, act: 'ramp' },
};
export const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const speedAt = (s) => 11.5 + 13.5 * (1 - Math.exp(-s / 1900)) + s / 1800;
export const shakenFor = (s) => Math.min(20, 5 + s / 140);
export const streetOf = (s) => FIRST_STREET + Math.max(0, Math.floor(s / BLOCK));

// ---------- the street, written a few hundred metres ahead of the runner
export class Track {
  constructor(seed) { this.r = rng(seed); this.next = 42; this.path = 0; this.busy = [0, 0, 0]; this.items = []; this.id = 1; this.sinceFan = 0; this.sinceDrum = 0; this.sincePower = 0; this.rows = 0; }
  add(kind, lane, s, extra) { const o = { id: this.id++, kind, lane, s, y: 0, vz: 0, dead: 0, ...extra }; this.items.push(o); return o; }
  pick(a) { return a[Math.floor(this.r() * a.length)]; }
  coins(lane, s, n, y0 = 0, arc = 0, gap = 1.9) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; this.add('coin', lane, s + i * gap, { y: y0 + .95 + arc * 4 * t * (1 - t) }); } }
  extend(to) {
    const r = this.r;
    while (this.next < to) {
      const s = this.next, v = speedAt(s), hard = Math.min(1, s / 2600), room = v * (1.02 - .34 * hard); this.rows++;
      // the safe line wanders at most one lane, never into a lane still filled by something long
      const free = (l) => l >= -1 && l <= 1 && this.busy[l + 1] <= s; const from = this.path; let cand = [from, from - 1, from + 1].filter(free); if (!cand.length) { this.next += 4; continue; }
      const p = this.path = cand.length > 1 && r() < .62 ? this.pick(cand.filter((l) => l !== from)) ?? from : cand[0];
      const others = [-1, 0, 1].filter((l) => l !== p && this.busy[l + 1] <= s); let act = null;
      // on the safe line: nothing, a hurdle or a low bar
      const q = r(); if (this.rows > 2 && q < .20 + .22 * hard) act = this.pick(['barricade', 'jersey', 'cones', 'bags', 'barricade']); else if (this.rows > 4 && q < .34 + .34 * hard) act = 'overhead';
      if (act) this.add(act, p, s);
      if (act && KIND[act].act === 'jump') { if (r() < .75) this.coins(p, s - 4.2, 6, 0, 1.5, 1.7); } else if (act === 'overhead') { if (r() < .5) this.coins(p, s - 3, 5, -.45, 0, 1.6); } else if (r() < .5) this.coins(p, s - 3, 7);
      // beside it: traffic and clutter, more of it as the run gets faster
      let big = null;
      for (const l of others) {
        if (r() > .52 + .36 * hard) continue; const k = r();
        if (!big && this.rows > 5 && k < .15) { this.add('ramp', l, s); const top = this.pick(['bus', 'truck', 'bus']); let e = s + 6.2; const n = 1 + (r() < .45); for (let i = 0; i < n; i++) { this.add(top, l, e + .1); e += KIND[top].len + .5; } this.coins(l, s + 7, Math.floor((e - s - 8) / 1.9), KIND[top].top); this.busy[l + 1] = e + 3; big = l; if (r() < .6) this.add('fan', l, e - 4, { y: KIND[top].top, n: 2, high: 1 }); }
        else if (!big && k < .34) { const t = this.pick(['bus', 'truck', 'van']); this.add(t, l, s); this.busy[l + 1] = s + KIND[t].len + 3; big = l; }
        else if (k < .66) { const t = this.pick(['taxi', 'taxi', 'sedan', 'taxi']); const moving = this.rows > 8 && r() < .30 + .3 * hard; this.add(t, l, s, moving ? { vz: -(4 + 4 * r()), at: s } : null); this.busy[l + 1] = s + (moving ? 46 : 6); }
        else this.add(this.pick(['hotdog', 'barricade', 'jersey', 'bags', 'overhead', 'cones']), l, s);
      }
      // people waiting to join, sometimes in the awkward lane
      this.sinceFan++; this.sinceDrum++; this.sincePower++; const z = s + room * .5, l2 = [-1, 0, 1].filter((l) => this.busy[l + 1] <= z + 2);
      if (this.sinceFan >= 3 && r() < .72 && l2.length) { const l = r() < .4 && l2.includes(p) ? p : this.pick(l2); this.add('fan', l, z, { n: r() < .22 + .2 * hard ? 3 : r() < .5 ? 2 : 1 }); this.sinceFan = 0; }
      else if (this.sinceDrum > 7 && r() < .4 && l2.length) { this.add('drum', this.pick(l2), z, { y: .95 }); this.sinceDrum = 0; }
      else if (this.sincePower > 11 && r() < .35 && l2.length) { this.add(this.pick(['horn', 'cheese']), this.pick(l2), z, { y: .95 }); this.sincePower = 0; }
      this.next += room * (act || others.length ? 1 : .8);
    }
  }
}

// ---------- one run
export class Run {
  constructor(seed, opt = {}) {
    this.track = new Track(seed); this.opt = { mult: 1, magnet: 7, x2: 9, ...opt }; this.s = 0; this.v = 0; this.t = 0; this.lane = 0; this.x = 0; this.fromX = 0; this.laneT = 1; this.y = 0; this.vy = 0; this.ground = 0; this.air = false; this.slide = 0; this.dropQueued = false;
    this.crew = START_CREW; this.best = 0; this.score = 0; this.coins = 0; this.meter = 0; this.safe = 0; this.stumble = 0; this.shaken = 0; this.over = false; this.magnet = 0; this.x2 = 0; this.combo = 0; this.comboT = 0; this.rush = null; this.ev = [];
    this.stat = { fans: 0, jumps: 0, slides: 0, near: 0, perfect: 0, rush: 0, roof: 0, hits: 0, coins: 0, drums: 0, lanes: 0, maxCrew: 0, dist: 0, street: FIRST_STREET, smash: 0 }; this.revived = 0;
  }
  emit(type, d) { this.ev.push({ type, ...d }); }
  get mult() { return (this.opt.mult + Math.floor(this.crew / 10)) * (this.x2 > 0 ? 2 : 1); }
  // ----- controls
  move(d) { if (this.over) return false; if (this.rush) return false; const l = Math.max(-1, Math.min(1, this.lane + d)); if (l === this.lane) { this.emit('edge', { d }); return false; } this.fromX = this.x; this.lane = l; this.laneT = 0; this.stat.lanes++; this.emit('lane', { d }); return true; }
  jump() { if (this.over || this.rush || this.air) return false; this.vy = JUMP_V; this.air = true; this.slide = 0; this.stat.jumps++; this.emit('jump'); return true; }
  down() { if (this.over || this.rush) return false; if (this.air) { this.vy = DROP_V; this.dropQueued = true; } else this.startSlide(); return true; }
  startSlide() { this.slide = SLIDE_T; this.stat.slides++; this.emit('slide'); }
  // ----- the RO: twelve strokes, one tap on each drum beat
  beatLen(i) { return .66 - .018 * i; }
  startRush() { this.meter = 0; let t = 1.5; const beats = []; for (let i = 0; i < RUSH_BEATS; i++) { beats.push({ t, hit: 0 }); t += this.beatLen(i); } this.rush = { t: 0, beats, i: 0, end: t + .35, good: 0, perfect: 0, streak: 0, power: .6 }; this.lane = 0; this.fromX = this.x; this.laneT = 0; this.slide = 0; this.stat.rush++; this.emit('rush', { beats }); }
  tap(bias = 0) {
    const R = this.rush; if (!R || this.over) return null; const t = R.t - bias; let b = null; for (const q of R.beats) if (!q.hit && Math.abs(q.t - t) < GOOD && (!b || Math.abs(q.t - t) < Math.abs(b.t - t))) b = q;
    if (!b) { const early = R.beats.find((q) => !q.hit); if (early && t > .9) { R.streak = 0; this.emit('stroke', { q: 'off' }); } return 'off'; }
    const e = Math.abs(b.t - t), perfect = e <= PERFECT; b.hit = perfect ? 2 : 1; R.good++; R.streak++; if (perfect) { R.perfect++; this.stat.perfect++; } R.power = Math.min(1.6, R.power + (perfect ? .22 : .12)); if (perfect) this.addCrew(1); const pts = (perfect ? 120 : 60) * this.mult; this.score += pts; this.emit('stroke', { q: perfect ? 'perfect' : 'good', pts, streak: R.streak, i: R.beats.indexOf(b) }); return perfect ? 'perfect' : 'good';
  }
  addCrew(n) { this.crew += n; this.stat.maxCrew = Math.max(this.stat.maxCrew, this.crew); }
  fill(n) { n /= 1 + .3 * this.stat.rush; if (!this.rush) { const was = this.meter; this.meter = Math.min(1, this.meter + n); if (was < 1 && this.meter >= 1) this.emit('ready'); } }
  bonus(kind, pts, o) { this.combo++; this.comboT = 2.2; const p = Math.round(pts * this.mult * (1 + Math.min(this.combo - 1, 10) * .1)); this.score += p; this.emit('bonus', { kind, pts: p, combo: this.combo, o }); }
  hit(o) {
    if (this.safe > 0 || this.rush) return; this.stat.hits++; o.dead = 1; if (this.crew >= SAFE_CREW && this.shaken <= 0) { const lost = Math.max(3, Math.ceil(this.crew * HIT_LOSS)); this.crew = Math.max(0, this.crew - lost); this.safe = 1.7; this.stumble = 1; this.shaken = shakenFor(this.s);   // a second hit before they regroup ends the run
      this.combo = 0; this.emit('crash', { lost, o }); } else { this.over = true; this.emit('over', { o }); }
  }
  revive() { this.over = false; this.revived++; this.safe = 3; this.stumble = 0; this.shaken = 0; this.crew = Math.max(this.crew, 4); this.y = Math.max(this.y, 0); this.clear(this.s - 2, this.s + 34); this.emit('revive'); }
  clear(a, b, smash) { for (const o of this.track.items) if (KIND[o.kind] && !o.dead && o.s < b && o.s + KIND[o.kind].len > a) { o.dead = 1; if (smash) { this.stat.smash++; this.emit('smash', { o }); } } }
  // ----- one step of time
  step(dt) {
    this.ev.length = 0; if (this.over) return this.ev; this.t += dt; const T = this.track; T.extend(this.s + 210);
    let v = speedAt(this.s) * (this.stumble > 0 ? 1 - .45 * this.stumble : 1); const R = this.rush;
    if (R) { R.t += dt; R.power = Math.max(.6, R.power - dt * .10); v = speedAt(this.s) * (1 + .95 * Math.min(1, R.t / 1.2) * R.power); for (let i = R.i; i < R.beats.length; i++) { const b = R.beats[i]; if (R.t > b.t + GOOD && !b.hit) { b.hit = -1; R.streak = 0; this.emit('stroke', { q: 'miss' }); } if (b.hit && i === R.i) R.i++; } if (R.t >= R.end) { const all = R.good === RUSH_BEATS, pf = R.perfect; this.rush = null; this.safe = 2.2; const p = Math.round((R.good * 40 + pf * 60 + (all ? 1500 : 0)) * this.mult); this.score += p; this.emit('rushEnd', { good: R.good, perfect: pf, all, pts: p }); this.clear(this.s, this.s + 30); } }
    const ease = 1 - Math.exp(-dt * 5); this.v += (v - this.v) * (this.t < 1 ? Math.min(1, dt * 4) : ease); const s0 = this.s; this.s += this.v * dt; const s1 = this.s;
    this.stumble = Math.max(0, this.stumble - dt * 1.1); this.safe = Math.max(0, this.safe - dt); if (this.shaken > 0 && (this.shaken -= dt) <= 0) this.emit('regrouped'); this.magnet = Math.max(0, this.magnet - dt); this.x2 = Math.max(0, this.x2 - dt); if ((this.comboT -= dt) <= 0) this.combo = 0;
    // across
    this.laneT = Math.min(1, this.laneT + dt / LANE_T); const k = this.laneT, tx = this.lane * LANE; this.x = this.fromX + (tx - this.fromX) * (k * (2 - k)); if (k >= 1) this.fromX = this.x;
    const lane = Math.round(this.x / LANE);
    // what is underfoot: road, ramp or roof
    let g = 0, onRoof = null; if (!R) for (const o of T.items) { const K = KIND[o.kind]; if (!K || o.dead || o.lane !== lane || s1 < o.s - .15 || s1 > o.s + K.len) continue; if (K.act === 'ramp') g = Math.max(g, K.top * Math.min(1, Math.max(0, (s1 - o.s) / K.len))); else if (K.roof && this.y > K.top - .55) { g = Math.max(g, K.top); onRoof = o; } }
    if (this.air) { this.vy -= GRAVITY * dt; this.y += this.vy * dt; if (this.y <= g && this.vy <= 0) { this.y = g; this.vy = 0; this.air = false; this.emit('land', { hard: this.dropQueued }); if (this.dropQueued) { this.dropQueued = false; this.startSlide(); } } }
    else if (g < this.y - .35) { this.air = true; this.vy = 0; } else this.y = g; this.ground = g;
    if (onRoof && !this.air) { this.stat.roof += this.v * dt; } if (this.slide > 0) this.slide -= dt;
    // meet what is in the way
    const head = this.slide > 0 ? .98 : 1.72, mag = this.magnet > 0 || !!R;
    for (const o of T.items) {
      if (o.vz) { const eta = (o.at - this.s) / Math.max(this.v, 6); o.s = o.at - o.vz * Math.max(-4, eta); }
      const K = KIND[o.kind];
      if (!K) { if (o.dead) continue; const reach = o.kind === 'fan' ? .9 : .8; const wide = mag && (o.kind === 'coin' || o.kind === 'fan'); if (o.s > s1 + (wide ? (R ? 20 : 5) : reach) || o.s < s0 - 1.2) continue; const near = Math.abs(o.lane * LANE - this.x) < 1.15 && Math.abs((o.kind === 'fan' ? o.y : o.y - .9) - this.y) < (o.kind === 'fan' ? 1.5 : 1.25); if (near || wide) this.take(o); continue; }
      if (R) { if (!o.dead && s1 > o.s - 21) { o.dead = 1; this.stat.smash++; this.score += 25 * this.mult; this.emit('smash', { o }); } continue; }   // the prow reaches that far ahead
      if (o.dead || o.s > s1 + .3 || o.s + K.len < s0) continue;
      const dx = Math.abs(o.lane * LANE - this.x); if (K.act === 'ramp') { if (dx < 1.0 && this.y < K.top * ((s1 - o.s) / K.len) - 1.2 && s1 > o.s + 2) this.hit(o); continue; }
      const half = K.roof || o.kind === 'hotdog' ? 1.42 : 1.35, blocked = this.y < K.top - (K.roof ? .55 : .22) && this.y + head > (K.under ?? 0);
      if (dx < half) { if (blocked) { this.hit(o); if (this.over) return this.ev; } else if (!K.roof && !o.cleared && s1 > o.s + K.len * .5) { o.cleared = 1; this.bonus(K.act === 'slide' ? 'under' : 'over', 15, o); this.fill(.02); } }
      else if (dx < 2.6 && !o.near && this.laneT < .9 && K.act === 'wall') { o.near = 1; this.stat.near++; this.fill(.05); this.bonus('close', 60, o); }
    }
    // tidy up behind, then count
    while (T.items.length && T.items[0].s < this.s - 60) T.items.shift(); this.score += (s1 - s0) * this.mult; const st = streetOf(this.s); if (st !== this.stat.street) { this.stat.street = st; this.emit('street', { n: st }); } this.stat.dist = this.s;
    if (this.meter >= 1 && !R && !this.air && this.stumble <= 0) this.startRush();
    return this.ev;
  }
  take(o) {
    o.dead = 1; if (o.kind === 'coin') { this.coins++; this.stat.coins++; this.score += 2 * this.mult; this.emit('coin', { o }); } else if (o.kind === 'fan') { this.addCrew(o.n); this.stat.fans += o.n; this.fill(.075 * o.n + .02); this.score += 20 * o.n * this.mult; this.emit('fan', { o }); }
    else if (o.kind === 'drum') { this.stat.drums++; this.fill(.40); this.emit('drum', { o }); } else if (o.kind === 'horn') { this.magnet = this.opt.magnet; this.emit('power', { k: 'horn', o }); } else if (o.kind === 'cheese') { this.x2 = this.opt.x2; this.emit('power', { k: 'cheese', o }); }
  }
}
