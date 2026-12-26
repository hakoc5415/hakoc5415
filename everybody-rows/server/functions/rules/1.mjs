// src/journey.js
var CHAPTERS = [
  { id: "voyage", bpm: [78, 84, 90, 96], tune: [0, 1, 2, 3], tail: 5, meter: [0, 6371, "km"], kinds: [["ro"], ["ro", "side"], ["ro", "hold"], ["ro", "hold", "twice"]] },
  { id: "mall", bpm: [100, 104], tune: [4, 5], tail: 5, meter: [0, 180, "steps"], kinds: [["ro", "rush"], ["ro", "twice", "rush"]] },
  { id: "king", bpm: [107, 110], tune: [6, 7], tail: 10, meter: [0, 100, "awake"], kinds: [["ro", "still", "hold"], ["ro", "still", "rush", "twice"]] },
  { id: "storting", bpm: [113, 116], tune: [8, 9], tail: 5, meter: [0, 169, "votes"], kinds: [["ro", "twice", "still"], ["ro", "side", "hold", "rush"]] },
  { id: "square", bpm: [119, 121, 123, 125, 127], tune: [10, 11, 23, 24, 12], tail: 10, meter: [8, 5e4, "people"], kinds: [["ro", "twice", "still"], ["ro", "hold", "rush"], ["ro", "twice", "still", "hold"], ["ro", "rush", "twice", "still"], ["ro", "twice", "rush", "still", "hold"]] },
  { id: "stadium", bpm: [128, 130, 132], tune: [13, 14, 15], tail: 5, meter: [0, 3, "goals"], kinds: [["ro", "rush", "twice", "still"], ["ro", "hold", "rush", "twice"], ["ro", "twice", "still", "rush", "hold"]] },
  { id: "aurora", bpm: [134, 136], tune: [16, 17], tail: 5, meter: [0, 100, "light"], kinds: [["side", "hold", "still"], ["side", "hold", "rush", "still"]] },
  { id: "parade", bpm: [138, 141], tune: [18, 19], tail: 5, meter: [0, 1300, "metres"], kinds: [["ro", "twice", "rush", "still"], ["ro", "twice", "hold", "rush", "still"]] },
  { id: "valhalla", bpm: [144, 147, 150], tune: [20, 21, 22], meter: [1, 99, "saga"], kinds: [["side", "twice", "still", "rush"], ["ro", "twice", "hold", "rush", "still"], ["ro", "side", "hold", "rush", "still", "twice"]], endless: true }
];
var HARD = [
  { bpm: [104, 109, 114, 119], kinds: [["ro", "side", "twice"], ["ro", "side", "still", "rush"], ["ro", "hold", "twice", "still"], ["ro", "side", "rush", "twice", "still"]] },
  { bpm: [124, 128], kinds: [["ro", "rush", "twice", "still"], ["ro", "side", "twice", "rush", "hold"]] },
  { bpm: [130, 133], kinds: [["ro", "side", "still", "hold", "twice"], ["ro", "still", "rush", "twice"]] },
  { bpm: [135, 138], kinds: [["ro", "side", "twice", "still", "rush"], ["side", "twice", "hold", "rush"]] },
  { bpm: [140, 142, 144, 146, 148], kinds: [["ro", "twice", "still", "rush"], ["side", "hold", "rush", "twice"], ["ro", "side", "twice", "still", "hold"], ["side", "rush", "twice", "still"], ["ro", "side", "twice", "rush", "still", "hold"]] },
  { bpm: [149, 151, 153], kinds: [["side", "rush", "twice", "still"], ["ro", "side", "hold", "rush", "twice"], ["side", "twice", "still", "rush", "hold"]] },
  { bpm: [154, 156], kinds: [["side", "hold", "still", "twice"], ["side", "hold", "rush", "still", "twice"]] },
  { bpm: [158, 160], kinds: [["ro", "side", "twice", "rush", "still"], ["side", "twice", "hold", "rush", "still"]] },
  { bpm: [162, 165, 168], kinds: [["side", "twice", "still", "rush"], ["side", "twice", "hold", "rush", "still"], ["side", "hold", "rush", "still", "twice"]] }
];
var MASTER = 40;
var UP = 3;
var PRE = 8;
var FIRST = CHAPTERS.map((_, i) => CHAPTERS.slice(0, i).reduce((a, c) => a + c.bpm.length, 0));
var LAST_CHAPTER = CHAPTERS.length - 1;
function where(k, hard = false) {
  let c = 0;
  while (c < LAST_CHAPTER && k >= FIRST[c + 1]) c++;
  const C = CHAPTERS[c], j = k - FIRST[c], n = C.bpm.length;
  const L = hard ? HARD[c] : C, t = C.tune[j % n], base = L.bpm[j % n];
  return { ch: c, j, C, hard, tune: t + (hard ? MASTER : 0), base, level: hard ? 21 + C.tune[0] * 0.2 + j * (c === LAST_CHAPTER ? 1.2 : 0.1) : C.tune[0] + (c === LAST_CHAPTER ? j : j * (c === 4 ? 0.5 : 1)), bpm: base + Math.floor(j / n) * UP * n, kinds: L.kinds[j % n], first: j === 0, last: !C.endless && j === n - 1, round: Math.floor(j / n) };
}
var TUNES = FIRST[LAST_CHAPTER] + CHAPTERS[LAST_CHAPTER].bpm.length;

// src/row.js
var BEATS = 32;
var BIG = 28;
var LAST = 26;
var EARLY = 0.2;
var LATE = 0.3;
var PERFECT = [-0.09, 0.13];
var WRONG = 50;
var BLAZE = 10;
var TAP = 25;
var TEN = 100;
var rng = (a) => () => {
  a |= 0;
  a = a + 1831565813 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
var sided = (n) => n.type === "L" || n.type === "R";
var phases = (k) => [k < 2 ? 8 : k < 12 ? 4 : 0, 24];
function makeWave(k, hard = false, day = 0) {
  const W = where(k, hard), r = rng(W.tune * 97 + 11), [a, c] = hard ? [W.first ? 4 : 0, 24] : phases(k < 2 ? k : W.tune), notes = [], has = (x) => W.kinds.includes(x), late = W.tune >= 12;
  let u = 0, sd = r() < 0.5 ? "L" : "R";
  const unit = (q2, sp, type = "ro", len = 0) => {
    const own = type === "twice" ? [{ b: q2 + 2 * sp, type: "ro", len: 0, u, pair: 1 }, { b: q2 + 3 * sp, type: "ro", len: 0, u, pair: 2 }] : [{ b: q2 + 2 * sp, type, len, u }];
    notes.push({ b: q2, type: "drum", len: 0, u, to: type }, { b: q2 + sp, type: "drum", len: 0, u, to: type }, ...own);
    u++;
  };
  const BAR = {
    ro: (q2) => {
      unit(q2, 0.5);
      unit(q2 + 2, 0.5);
    },
    side: (q2) => {
      unit(q2, 0.5, sd);
      if (r() < 0.7) sd = sd === "L" ? "R" : "L";
      unit(q2 + 2, 0.5, sd);
      sd = sd === "L" ? "R" : "L";
    },
    twice: (q2) => unit(q2, 0.5, "twice"),
    hold: (q2) => unit(q2, 0.5, "hold", 1.75),
    rush: (q2) => unit(q2, 0.5, "rush", 5.5),
    still: (q2) => {
      unit(q2, 0.5);
      unit(q2 + 2, 0.5, "still");
    }
  };
  const plain = () => has("side") && (!has("ro") || r() < 0.6) ? "side" : "ro", extra = W.kinds.filter((x) => x !== "ro" && x !== "side");
  for (let i = extra.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [extra[i], extra[j]] = [extra[j], extra[i]];
  }
  for (let q2 = 0; q2 < a; q2 += 4) unit(q2, 1, has("ro") ? "ro" : sd);
  const bars = (c - a) / 4, cost = (x) => x === "rush" ? 2 : 1, most = extra.length ? Math.max(Math.min(extra.length, bars - 2), late ? 4 : 2) : 0, picks = [];
  let used = 0;
  for (let i = 0; picks.length < most && i < 12; i++) {
    const x = extra[i % extra.length];
    if (used + cost(x) > bars - 1 || x === "rush" && picks.includes(x)) continue;
    picks.push(x);
    used += cost(x);
  }
  const rest = bars - used, upto = (j) => Math.ceil(j * rest / (picks.length + 1));
  let q = a;
  for (let j = 0; j <= picks.length; j++) {
    for (let i = upto(j); i < upto(j + 1); i++, q += 4) BAR[!i && has("side") && has("ro") && k < 4 ? "side" : plain()](q);
    if (picks[j]) {
      BAR[picks[j]](q);
      q += 4 * cost(picks[j]);
    }
  }
  if (day) recolour(notes, a, c, rng(day * 131 + W.tune));
  unit(LAST, 1, "big");
  const pre = W.first ? PRE : 0, tail = W.last && W.C.tail || 0;
  for (const n of notes) n.b += pre;
  return { k, ...W, notes, pre, a: a + pre, c: c + pre, big: BIG + pre, beats: BEATS + pre + tail, tail, units: u };
}
function recolour(notes, a, c, r) {
  for (let q = a; q < c; q += 4) {
    const own = notes.filter((n) => n.b >= q && n.b < q + 4 && n.type !== "drum");
    if (own.length !== 2 || !own.every((n) => !n.pair && (n.type === "ro" || sided(n)))) continue;
    const one = r() < 0.5, s = r() < 0.5 ? "L" : "R", t = r() < 0.65 ? s === "L" ? "R" : "L" : s;
    own.forEach((n, i) => {
      n.type = one ? "ro" : i ? t : s;
      for (const d of notes) if (d.u === n.u && d.type === "drum") d.to = n.type;
    });
  }
}
var weight = (n) => n.type === "drum" ? 0 : n.type === "big" ? 3 : n.type === "hold" || n.type === "rush" ? 1.5 : 1;
var yours = (n) => n.type !== "drum" && n.type !== "still";
var Row = class {
  constructor(seed, opt = {}) {
    this.opt = { chapter: 0, bias: 0, ...opt };
    this.k0 = FIRST[this.opt.chapter];
    this.t = 0;
    this.waves = [];
    this.notes = [];
    this.i = 0;
    this.lead = 0.6;
    this.ends = this.lead;
    this.k = -1;
    this.score = 0;
    this.takt = 1;
    this.streak = 0;
    this.v = 0;
    this.s = 0;
    this.over = false;
    this.ev = [];
    this.hold = null;
    this.revived = 0;
    this.err = 0;
    this.slack = 0;
    this.last = null;
    this.touch = -9;
    this.rush = null;
    const P = this.perks = this.opt.perks || {};
    const D = this.day = this.opt.day || null, twist = this.twist = D?.twist || "";
    this.worth = this.opt.hard ? 1.5 : 1;
    this.burn = BLAZE + (P.blaze || 0);
    this.shield = P.shield || 0;
    this.fire = 0.25 * (P.start || 0);
    this.blaze = 0;
    this.work = 0;
    this.need = 1;
    this.frac = 0;
    this.stars = [];
    this.stat = { perfect: 0, strokes: 0, streak: 0, wave: 1, chapter: this.day ? 1 : this.opt.chapter + 1, big: 0, dailies: 0, passed: 0, clean: 0, sides: 0, holds: 0, rushes: 0, taps: 0, pressed: 0, twice: 0, combo: 1, waves: 0, stills: 0, blazes: 0, wrong: 0, sets: 0, drums: 0, missed: 0, stars: 0, score: 0 };
    this.fill();
  }
  make(k) {
    const D = this.day;
    return makeWave(k, D ? k - this.k0 >= D.split : !!this.opt.hard, D ? D.seed : 0);
  }
  emit(type, d) {
    this.ev.push({ type, ...d });
  }
  fill() {
    while (this.waves.length < this.k + 3) {
      const w = this.make(this.k0 + this.waves.length), q = 60 / w.bpm;
      w.t0 = this.ends;
      w.beat = q;
      w.end = this.ends += w.beats * q;
      w.miss = 0;
      for (const n of w.notes) {
        n.t = w.t0 + n.b * q;
        n.end = n.t + n.len * q;
        n.w = w;
        n.hit = 0;
        if (n.type === "rush") {
          n.count = 0;
          n.want = Math.round(n.len * q * 3);
        }
        this.notes.push(n);
      }
      this.waves.push(w);
    }
    const N = this.notes;
    for (let i = Math.max(0, this.i - 1); i < N.length; i++) {
      const n = N[i], p = i ? n.t - N[i - 1].t : 1, q = i + 1 < N.length ? N[i + 1].t - n.t : 1;
      n.early = Math.min(EARLY, p * (n.pair === 2 ? 0.55 : i && yours(N[i - 1]) ? 0.3 : 0.5));
      n.late = n.type === "rush" ? (n.end - n.t) * 0.5 : Math.min(LATE, q * (yours(n) ? 0.7 : 0.5));
      if (n.type === "still") {
        n.early = Math.min(0.15, p * 0.42);
        n.late = Math.min(0.22, q * 0.42);
      }
    }
  }
  get wave() {
    return this.waves[Math.max(0, this.k)];
  }
  get beat() {
    const w = this.wave;
    return (this.t - w.t0) / w.beat;
  }
  // beats into the current wave (negative while counting in)
  get hush() {
    return this.k >= 0 && this.beat >= this.wave.c && this.beat < this.wave.big;
  }
  get show() {
    const w = this.wave;
    return this.k >= 0 && !!w.tail && this.beat >= w.big + 3.2;
  }
  // nothing to press: look at what you did
  unit(n) {
    return n.w.notes.filter((m) => m.u === n.u);
  }
  get cheer() {
    return this.k >= 0 && this.beat >= this.wave.big;
  }
  get intro() {
    const w = this.wave;
    return w.pre && this.beat < w.pre ? Math.max(0, this.beat / w.pre) : 0;
  }
  // 0..1 while a chapter tells where we are
  get mult() {
    return Math.min(8, 1 + Math.floor(this.streak / this.rung)) * (this.blaze ? this.hot : 1);
  }
  get rung() {
    return this.twist === "combo" ? 3 : 6;
  }
  // so many in a row for one more
  get hot() {
    return this.twist === "triple" ? 3 : 2;
  }
  // what fire makes of every point
  // ablaze: press well again and again and it catches fire. For a while everything counts double
  warm(x) {
    if (this.blaze) return;
    if (x > 0 && this.twist === "fire") x *= 2;
    this.fire = Math.max(0, Math.min(1, this.fire + x));
    if (this.fire >= 1) {
      this.blaze = this.t + this.burn;
      this.stat.blazes++;
      this.emit("blaze");
    }
  }
  next(n = 1, all = false) {
    const o = [];
    for (let i = this.i; i < this.notes.length && o.length < n; i++) if (!this.notes[i].hit && (all || yours(this.notes[i]))) o.push(this.notes[i]);
    return o;
  }
  // everything one may press; all: everything that will sound
  coming() {
    for (let i = this.i; i < this.notes.length; i++) if (!this.notes[i].hit && this.notes[i].type !== "drum") return this.notes[i];
    return null;
  }
  // the next thing that wants something of you, even if it is to do nothing
  todo(n = 1) {
    const o = [];
    for (let i = this.i; i < this.notes.length && o.length < n; i++) if (!this.notes[i].hit && yours(this.notes[i])) o.push(this.notes[i]);
    return o;
  }
  // what is left for you
  delay(at, n = this.todo()[0]) {
    return n ? at - this.opt.bias - n.t : -9;
  }
  // how far from its beat a hand would be
  open(at, n = this.todo()[0]) {
    const e = this.delay(at, n);
    return !!n && e >= -n.early && e <= n.late;
  }
  points(n) {
    this.score += Math.round(n);
    this.stat.score = this.score;
  }
  hurt(x) {
    this.takt -= x * (1 - 0.07 * (this.perks.heart || 0)) * (this.day ? 0.95 : this.k0 + this.k <= 1 && !this.opt.hard ? 0.45 : 0.7 + 0.055 * this.wave.level);
    if (this.takt <= 0) {
      this.takt = 0;
      this.over = true;
      this.hold = null;
      this.emit("over");
    }
  }
  // ----- the hand. side is 'L' or 'R', the half of the screen that was touched. There is one rule: press on the RO, and only there
  press(at, side) {
    if (this.over) return null;
    const t = at - this.opt.bias, g = this.rush;
    if (g) return t <= g.end ? this.stroke(g) : null;
    let n = null;
    for (let i = this.i; i < this.notes.length; i++) {
      const q = this.notes[i], e2 = t - q.t;
      if (e2 < -EARLY) break;
      if (q.type !== "drum" && !q.hit && e2 >= -q.early && e2 <= q.late && (!n || n.pair !== 1 && Math.abs(e2) < Math.abs(t - n.t))) n = q;
    }
    if (!n || sided(n) && side !== n.type) {
      this.wrong(t, n);
      return null;
    }
    this.touch = t;
    if (n.type === "still") return this.trap(n);
    const e = t - n.t, k = n.type === "big" ? 1.4 : 1, perfect = e >= PERFECT[0] * k && e <= PERFECT[1] * k;
    n.off = e;
    if (e <= LATE) {
      this.err += (e - this.err) * 0.06;
      this.opt.bias = Math.max(-0.06, Math.min(0.12, this.opt.bias + e * 0.03));
    }
    n.hit = perfect ? 2 : 1;
    if (n.type === "hold") this.hold = n;
    if (n.type === "rush") {
      this.rush = n;
      n.count = 1;
      this.stat.pressed++;
    }
    this.pull(n, perfect);
    return n;
  }
  // a press where there is no RO, or on the wrong side: it costs points, a step of the multiplier and a little strength, always and everywhere. Not
  // meant are a thumb that bounces, a second finger on a long RO, a hand that is just too late for a RO that is lost already, the story before the drum, and joy after the last big RO
  wrong(t, n) {
    if (this.hold || t - this.touch < 0.11 || this.k < 0 || this.wave.pre && this.beat < this.wave.pre - 1 || this.wave.last && this.beat > this.wave.big + 1.5) return;
    if (!n) for (let i = Math.min(this.i, this.notes.length - 1); i >= 0; i--) {
      const q = this.notes[i];
      if (!yours(q) || !q.hit) continue;
      if (q.hit < 0 && t - q.t < 0.5) return;
      break;
    }
    this.touch = t;
    this.stat.wrong++;
    const c = Math.min(this.score, WRONG * this.mult);
    this.points(-c);
    this.streak = Math.max(0, this.streak - 6);
    this.warm(-0.08);
    this.emit("wrong", { n, cost: c });
    this.hurt(0.045);
  }
  // green: every press is a stroke and brings points, as many as you can until the time is up. Every tenth brings more
  stroke(n) {
    n.count++;
    this.stat.pressed++;
    const ten = n.count % 10 === 0, p = Math.round((TAP + 5 * (this.perks.hands || 0) + (ten ? TEN : 0)) * this.mult * this.worth * (this.twist === "rush" ? 2 : 1));
    this.points(p);
    this.v = Math.min(19, this.v + 0.5);
    this.takt = Math.min(1, this.takt + 3e-3);
    this.warm(ten ? 0.02 : 3e-3);
    this.emit("tap", { n, i: n.count, ten, points: p });
    return n;
  }
  rushed(n) {
    n.done = true;
    const good = n.count >= n.want;
    if (good) {
      this.stat.rushes++;
      this.push(n, 0.2);
    }
    this.stat.taps = Math.max(this.stat.taps, n.count);
    this.emit("rushed", { n, count: n.count, good });
  }
  // time is up
  // black: whoever presses walks into it, whoever keeps still has done it right
  trap(n) {
    n.hit = -1;
    n.w.miss++;
    const c = Math.min(this.score, 2 * WRONG * this.mult);
    this.streak = 0;
    this.warm(-0.35);
    this.points(-c);
    this.emit("trap", { n, cost: c });
    this.hurt(0.13);
    return null;
  }
  calm(n) {
    n.hit = 2;
    this.stat.stills++;
    this.streak++;
    this.stat.streak = Math.max(this.stat.streak, this.streak);
    const p = 120 * this.mult * this.worth;
    this.points(p);
    this.push(n, 1);
    this.warm(0.03);
    this.takt = Math.min(1, this.takt + 0.02);
    this.emit("calm", { n, points: p });
  }
  pull(n, perfect) {
    this.last = n;
    const S = this.stat, big = n.type === "big";
    S.strokes++;
    S.sets++;
    this.streak++;
    S.streak = Math.max(S.streak, this.streak);
    if (perfect) S.perfect++;
    if (sided(n)) S.sides++;
    if (n.pair === 2 && n.w.notes.some((m) => m.u === n.u && m.pair === 1 && m.hit > 0)) S.twice++;
    S.combo = Math.max(S.combo, this.mult);
    let p = (perfect ? 180 : 110) * this.mult;
    if (big) {
      S.big++;
      p = (perfect ? 1e3 : 700) * this.mult * (this.twist === "giant" ? 2 : 1);
      if (!n.w.miss) {
        p += 500 * this.mult * (this.twist === "clean" ? 4 : 1);
        S.clean++;
      }
    }
    p *= this.worth;
    this.points(p);
    this.push(n, perfect ? 1 : 0.8);
    this.takt = Math.min(1, this.takt + (big ? 0.22 : perfect ? 0.026 : 0.012));
    this.v = Math.min(19, this.v + (big ? 7 : perfect ? 4.4 : 3.4));
    this.emit(big ? "big" : "pull", { n, perfect, points: Math.round(p), clean: big && !n.w.miss });
    this.warm(big ? 0.14 : perfect ? 0.055 : 0.03);
  }
  push(n, share) {
    this.work += weight(n) * share;
    this.frac = Math.min(1, this.work / this.need);
  }
  release(at) {
    const n = this.hold;
    if (!n) return;
    const t = at - this.opt.bias;
    this.hold = null;
    if (t >= n.end - Math.max(0.2, n.w.beat * 0.5)) this.held(n);
    else this.emit("early", { n });
  }
  // let go too soon: no bonus, no harm
  held(n) {
    this.stat.holds++;
    const p = 120 * this.mult * this.worth;
    this.takt = Math.min(1, this.takt + 0.03);
    this.v += 2;
    this.points(p);
    this.push(n, 0.2);
    this.warm(0.03);
    this.emit("held", { n, points: p });
  }
  fail(n, why) {
    n.w.miss++;
    this.stat.missed++;
    if (this.shield > 0) {
      this.shield--;
      this.emit("shield", { n, left: this.shield });
      return;
    }
    this.streak = 0;
    this.warm(-0.2);
    this.emit("miss", { n, why });
    this.hurt(n.type === "big" ? 0.3 : 0.25);
  }
  revive() {
    this.over = false;
    this.rush = null;
    this.blaze = 0;
    this.fire = 0;
    this.revived++;
    this.takt = 0.7;
    this.streak = 0;
    for (const n of this.notes) if (!n.hit && n.t < this.t + 1.2) n.hit = -2;
    this.emit("revive");
  }
  // a chapter is behind us: one to three horns for how it was rowed
  close() {
    const [three, two] = this.opt.hard ? [0.975, 0.86] : [0.93, 0.74], n = this.frac >= three ? 3 : this.frac >= two ? 2 : 1, c = this.wave.ch;
    this.stars.push([c, n]);
    this.stat.stars += n;
    this.points(n * 500 * this.worth);
    this.emit("closed", { c, stars: n });
  }
  // ----- one step of time
  step(dt) {
    if (this.over) return;
    this.t += dt;
    if (this.blaze && this.t >= this.blaze) {
      this.blaze = 0;
      this.fire = 0;
      this.emit("ashes");
    }
    const w = this.waves[this.k + 1];
    if (this.t >= w.t0) {
      if (this.day && w.ch > this.day.to) {
        this.over = this.done = true;
        this.hold = null;
        this.emit("done");
        return;
      }
      if (w.first || this.k < 0) {
        if (this.k >= 0 && !this.wave.closed) this.close();
        this.work = 0;
        this.frac = 0;
        let q = 0;
        for (let j = 0; j < w.C.bpm.length; j++) for (const n of this.make(FIRST[w.ch] + j).notes) q += weight(n);
        this.need = q * 0.97;
        if (this.blaze) this.blaze += (w.pre - 1) * w.beat;
      }
      if (this.k >= 0) this.stat.waves++;
      this.k++;
      this.stat.wave = this.k0 + this.k + 1;
      if (!this.day) this.stat.chapter = w.ch + 1;
      this.fill();
      this.emit("wave", { w });
      if (w.first || this.k === 0) this.emit("chapter", { w });
    }
    if (this.show && !this.wave.closed) {
      const w2 = this.wave;
      w2.closed = true;
      if (this.blaze) this.blaze += w2.end - this.t;
      this.close();
    }
    if (this.hold && this.t - this.opt.bias >= this.hold.end) {
      const n = this.hold;
      this.hold = null;
      this.held(n);
    }
    if (this.rush) {
      const n = this.rush, t = this.t - this.opt.bias;
      if (t >= n.end && !n.done) this.rushed(n);
      if (t >= n.end + 0.3) this.rush = null;
    }
    while (this.i < this.notes.length) {
      const n = this.notes[this.i];
      if (n.hit) {
        this.i++;
        continue;
      }
      if (this.t - this.slack - this.opt.bias > n.t + n.late) {
        if (n.type === "still") {
          this.calm(n);
          continue;
        }
        n.hit = -1;
        if (yours(n)) this.fail(n, "late");
        if (this.over) return;
      } else break;
    }
    this.v *= Math.exp(-dt * 0.52);
    this.s += this.v * dt;
  }
};

// src/daily.js
var TWISTS = ["rush", "fire", "giant", "combo", "triple", "clean"];
var PAIRS = CHAPTERS.length - 2;
var number = (key) => Math.round(Date.UTC(Math.floor(key / 1e4), Math.floor(key / 100) % 100 - 1, key % 100) / 864e5);
var shuffled = (n, seed) => {
  const r = rng(seed), L = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [L[i], L[j]] = [L[j], L[i]];
  }
  return L;
};
var turn = (n, day, seed) => {
  const b = Math.floor(day / n), L = shuffled(n, b * 7919 + seed), was = shuffled(n, (b - 1) * 7919 + seed);
  if (L[0] === was[n - 1]) [L[0], L[1]] = [L[1], L[0]];
  return L[day - b * n];
};
function plan(key) {
  const n = number(key), r = rng(key), from = turn(PAIRS, n, 5), waves = CHAPTERS[from].bpm.length + CHAPTERS[from + 1].bpm.length;
  return { key, from, to: from + 1, split: 1 + Math.floor(r() * (waves - 1)), seed: key, twist: TWISTS[turn(TWISTS.length, n, 11)] };
}

// src/goods.js
var GOODS = {
  lead: { lars: 0, ingrid: 250, bjorn: 600, player: 900, mpw: 1200, viking: 2e3, king: 3e3, odin: 5e3, me: 0 },
  wear: { red: 0, white: 200, blue: 300, yellow: 300, orange: 400, green: 400, black: 800 },
  drum: { plain: 0, shield: 250, rune: 400, ice: 900, star: 1200, gold: 1800, valkyrie: 3500 },
  tone: { classic: 0, hands: 300, iron: 500, war: 700, thunder: 1200 },
  flame: { fire: 0, blue: 500, green: 700, violet: 900, gold: 1600 },
  conf: { flag: 0, snow: 200, party: 350, north: 600, gold: 1e3 },
  // for your own drummer. The order never changes, new things are added at the end: the score table knows them by their place
  hair: { short: 0, crop: 0, crew: 0, buzz: 0, bald: 0, afro: 0, long: 0, pony: 0, bob: 0, braid: 0, bun: 0, sweep: 150, quiff: 200, wave: 250, bangs: 250, side: 300, flow: 400, twin: 600, updo: 800 },
  beard: { none: 0, stubble: 0, tash: 0, short: 0, full: 0, goatee: 150, long: 300, braid: 600 },
  hat: { none: 0, band: 0, helmet: 0, bucket: 0, beanie: 200, wreath: 300, iron: 600, wings: 1500, crown: 2500, captain: Infinity, cap: Infinity, night: Infinity, tophat: Infinity, liberty: Infinity, cup: Infinity, aurora: Infinity, russ: Infinity, antler: Infinity }
};
var POWERS = { blaze: [150, 350, 700, 1200, 2e3], heart: [150, 350, 700, 1200, 2e3], hands: [120, 300, 600, 1e3, 1600], purse: [200, 450, 900, 1500, 2500], start: [250, 700, 1500], shield: [400, 1200, 2500] };

// src/tape.js
var RULES = 1;
var U = 5e3;
var FAR = 240;
var LEFT = 250;
var RIGHT = 251;
var LIFT = 252;
var AGAIN = 253;
var LATE2 = 254;
var MOST = 6e5;
var MOVES = {
  time(run, n, late) {
    run.slack = Math.min(0.3, n / U + late / 1e3);
    run.step(n / U);
  },
  press(run, k, side) {
    return run.press(run.t + k / U, side);
  },
  lift(run, k) {
    run.release(run.t + k / U);
  },
  again(run) {
    run.revive();
  }
};
var whole = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
function replay(q) {
  if (!q || typeof q !== "object" || q.v !== RULES) return "rules";
  if (!whole(q.c, 0, CHAPTERS.length - 1) || !whole(q.h, 0, 1) || !(typeof q.b === "number" && q.b >= -0.06 && q.b <= 0.12) || typeof q.t !== "string" || q.t.length > MOST * 1.4) return "form";
  let day = null, perks = {};
  if (q.d) {
    if (!whole(q.d, 20200101, 21000101)) return "form";
    day = plan(q.d);
    if (q.c !== day.from || q.h) return "form";
  } else {
    const p = q.p || {};
    for (const k in POWERS) {
      const n = p[k] ?? 0;
      if (!whole(n, 0, POWERS[k].length)) return "form";
      perks[k] = n;
    }
  }
  let b;
  try {
    b = Uint8Array.from(atob(q.t), (c) => c.charCodeAt(0));
  } catch {
    return "form";
  }
  const run = new Row(1, { chapter: q.c, hard: !!q.h, day, bias: q.b, perks }), offs = [], rushes = [];
  let late = 0, i = 0;
  const two = () => {
    const k = b[i] << 8 | b[i + 1];
    i += 2;
    return k > 32767 ? k - 65536 : k;
  };
  while (i < b.length) {
    const c = b[i++];
    if (c < FAR) MOVES.time(run, c, late);
    else if (c < LEFT) MOVES.time(run, c - FAR << 8 | b[i++], late);
    else if (c === LEFT || c === RIGHT) {
      const n = MOVES.press(run, two(), c === RIGHT ? "R" : "L");
      if (n && n.type !== "rush" && n.off !== void 0) offs.push(n.off);
      else if (n?.type === "rush" && n.count === 2) rushes.push(n);
    } else if (c === LIFT) MOVES.lift(run, two());
    else if (c === AGAIN) {
      if (!run.over || run.done || day || run.revived >= 1) return "form";
      MOVES.again(run);
    } else if (c === LATE2) late = b[i++];
    else return "form";
    run.ev.length = 0;
  }
  return { run, offs, taps: Math.max(0, ...rushes.map((n) => n.count / (n.end - n.t))) };
}
function human({ offs, taps }) {
  if (taps > 34) return false;
  if (offs.length < 24) return true;
  const m = offs.reduce((a, x) => a + x, 0) / offs.length, s = Math.sqrt(offs.reduce((a, x) => a + (x - m) ** 2, 0) / offs.length);
  return s > 4e-3;
}

// src/words.js
var SAME = { \u0131: "i", \u00F8: "o", \u00E6: "ae", \u00E5: "a", \u00DF: "ss", \u0111: "d", \u00F0: "d", \u00FE: "th", \u0142: "l" };
var fold = (s) => String(s || "").trim().replace(/İ/g, "i").toLowerCase().replace(/[ıøæåßđðþł]/g, (c) => SAME[c]).normalize("NFD").replace(/[^a-z0-9]/g, "");
var ANY = "fuck motherf nigger nigga faggot cunt bitch whore slut bollock asshole arsehole dickhead pussy vagina hitler heilh orospu orosbu siktir sikeyim sikerim sikiyo sikim amcik amcig aminako aminak yarrak yarak pezevenk gotveren gotlek ibne kahpe surtuk kaltak fahise jaevl javla knull svarting horunge drittsekk".split(" ");
var WORD = new Set("fuk fck fuq shit sht ass arse anal anus cock dick dik cum tit tits boobs sex sexy xxx rape rapist nigg fag fags kkk ss isis nazi nazis porn porno penis wank wanker sik sikik sikici sikis am amk amq aq got gotu gote oc oq pust gavat dalyarak tasak tassak bok boktan kuk kuken pikk pikken hore horer faen fitte fitta helvete neger dritt dritten rasshol".split(" "));
var LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", "@": "a", $: "s", "!": "i" };
var ways = (s) => [s, s.replace(/[0134578@$!]/g, (c) => LEET[c])].flatMap((t) => [t, t.replace(/(.)\1{2,}/gu, "$1"), t.replace(/(.)\1{2,}/gu, "$1$1")]);
function rude(s) {
  return ways(String(s || "").replace(/İ/g, "i").toLowerCase()).some((t) => ANY.some((w) => fold(t).includes(w)) || [t, ...t.split(/[^\p{L}\p{N}@$!]+/u)].some((w) => WORD.has(fold(w)) || /^pi[cç]$/.test(w) && w !== "pic"));
}

// src/account.js
var NAME = [3, 16];
var clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
var badName = (s) => {
  const n = clean(s);
  return n.length < NAME[0] ? "short" : n.length > NAME[1] ? "long" : /[^\p{L}\p{N} ._-]/u.test(n) || fold(n).length < NAME[0] ? "signs" : rude(n) ? "rude" : "";
};

// src/lands.js
var LAND = "AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO FR GA GB GD GE GH GL GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW".split(" ");

// src/look.js
var FACES = { w1: [0, 4, 6, "braid"], m1: [0, 4, 6, "crop"], w2: [1, 3, 3, "bob"], m2: [1, 5, 4, "short"], w3: [3, 0, 2, "long"], m3: [3, 0, 1, "crew"], w4: [6, 1, 0, "afro"], m4: [6, 1, 0, "afro"], w5: [1, 1, 0, "pony"], m5: [2, 1, 0, "short"], w6: [1, 4, 7, "crew"], m6: [1, 4, 7, "buzz"] };
var SKINS = ["#efc9b0", "#e4b696", "#d9a581", "#c48a62", "#a36d47", "#7d4f32", "#5a3723", "#3f2618"];
var TINTS = [[0.02, 0.016, 0.015], [0.06, 0.033, 0.018], [0.15, 0.078, 0.036], [0.27, 0.09, 0.034], [0.52, 0.185, 0.046], [0.33, 0.205, 0.096], [0.72, 0.49, 0.23], [0.4, 0.41, 0.43], [0.8, 0.74, 0.62]];
var EYES = ["#6b4123", "#33201a", "#a5794a", "#5c9a5a", "#5fa4da", "#94a1ac"];
var holds = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
var LISTS = [["face", Object.keys(FACES)], ["skin", SKINS.map((_, i) => i)], ["eye", EYES.map((_, i) => i)], ["tint", TINTS.map((_, i) => i)], ["hair", Object.keys(GOODS.hair)], ["beard", Object.keys(GOODS.beard)], ["hat", Object.keys(GOODS.hat)], ["wear", Object.keys(GOODS.wear)]];
function decode(s, land) {
  if (typeof s !== "string" || !/^[0-9a-z]{9}$/.test(s)) return null;
  const o = {};
  for (let i = 0; i < LISTS.length; i++) {
    const [k, L] = LISTS[i], v = L[parseInt(s[i], 36)];
    if (v === void 0) return null;
    o[k] = v;
  }
  if (o.face[0] === "w") o.beard = "none";
  return { ...o, land: s[8] === "1" ? land : "", name: "", no: "" };
}
var okWho = (s) => typeof s === "string" && (holds(GOODS.lead, s) && s !== "me" || s.startsWith("me:") && !!decode(s.slice(3), "NO")) ? s : "lars";
export {
  LAND,
  RULES,
  badName,
  clean,
  fold,
  human,
  okWho,
  replay
};
