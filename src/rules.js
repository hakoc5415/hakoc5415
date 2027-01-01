// The whole game without a picture: one finger, snow that gives light, a sky that costs it.
// x runs along the way, y is height; 1 unit = 10 m of the real country. Every step is 1/120 s, so the same touches always give the same night.
export const DT = 1 / 120
export const R = {
  up: 50, upMax: 20, down: 36, downMax: 25, hop: 8.5, run0: 27, run1: 13, runFar: 9000,       // flight
  drain0: .020, drain1: .058, climb: .038, climb1: .026, hardFar: 15000, gate: .34, overSea: 2.2, sweep: .52, fresh: 1.05, rest: .6, stay: .14,                // light: lost by being, by climbing; won from fresh snow
  clean: .44, hard: .86, body: 1.15, ring: 2.7, heart: 1.05, ringL: .014, heartL: .026, arcL: .05, cloud: .36, splash: .17, skim: .30, chainMax: 12
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
/** The country: places one behind the other, again and again. */
export class Way {
  constructor(places, first = 0) { this.p = places; this.first = first; this.len = places[0].len; this.n = places.length }
  seg(x) { return Math.max(0, Math.floor(x / this.len)) }
  place(k) { return (this.first + k) % this.n }
  night(k) { return Math.floor((this.first + k) / this.n) }
  raw(x) { const k = this.seg(x), g = this.p[this.place(k)].ground, u = clamp(x - k * this.len, 0, g.length - 1.001), i = u | 0; return g[i] + (g[i + 1] - g[i]) * (u - i) }
  y(x) { return Math.max(0, this.raw(x)) }
  slope(x) { return (this.y(x + .8) - this.y(x - .8)) / 1.6 }
  water(x) { return this.raw(x) < .04 }
  ice(x) { const k = this.seg(x), q = this.p[this.place(k)].kind; return q[clamp((x - k * this.len) / 4 | 0, 0, q.length - 1)] === '2' }
}
export const pace = (x) => R.run0 + R.run1 * (1 - Math.exp(-x / R.runFar))
/** One step of the fox. s: {x,y,vx,vy,on,fresh,air,...}; says what happened in ev. */
export function move(s, hold, way, ev) {
  const c = pace(s.far + s.x), g = way.y(s.x), sl = way.slope(s.x), wet = way.water(s.x)
  if (s.on) {
    const a = Math.atan(sl); let v = Math.hypot(s.vx, s.vy); v += (-R.down * .62 * Math.sin(a) + (c - v) * (s.ice ? .15 : .55)) * DT; v = clamp(v, c * .6, c * 1.75); s.vx = v * Math.cos(a); s.vy = v * Math.sin(a); s.x += s.vx * DT; s.y = way.y(s.x) + R.body; s.ground += DT; s.air = 0; s.ice = way.ice(s.x)
    if (hold && s.ground > R.stay) { s.on = false; s.vy = Math.max(s.vy, 0) * .8 + R.hop; s.air = 0; ev && ev.push(['leap', s.x, s.y]) }
    else if (way.water(s.x)) { s.on = false; s.vy = Math.max(s.vy, 4); ev && ev.push(['leap', s.x, s.y]) }
    return }
  s.air += DT; s.fresh = Math.min(1, s.fresh + DT / R.rest); s.vy = hold ? Math.min(s.vy + R.up * DT, Math.max(R.upMax, s.vy)) : Math.max(s.vy - R.down * DT, -R.downMax)
  s.vx += ((c - s.vx) * .42 - s.vy * .10) * DT; s.x += s.vx * DT; s.y += s.vy * DT; const top = 46 + Math.max(0, g); if (s.y > top) { s.y = top; s.vy = Math.min(s.vy, 0) }
  const f = way.y(s.x) + (wet ? .7 : R.body); if (s.y > f) { s.skim = false; return }
  const an = Math.atan2(s.vy, s.vx), d = Math.atan(wet ? 0 : sl) - an
  if (wet) { s.y = f; if (d < R.skim) { s.vy = 0; if (!s.skim) { s.skim = true; ev && ev.push(['skim', s.x, 0]) } } else { s.vy = 15; s.vx *= .82; s.skim = false; ev && ev.push(['splash', s.x, 0]) } return }
  if (d < -.02 && s.vy > 0) return
  s.y = f; s.on = true; s.ground = 0; const v = Math.hypot(s.vx, s.vy), k = Math.cos(Math.max(0, d)), a = Math.atan(sl), how = d < R.clean ? 2 : d < R.hard ? 1 : 0; const nv = how === 2 ? Math.max(v * k, c) + 2.5 : how ? Math.max(v * k, c * .82) : c * .6; s.vx = nv * Math.cos(a); s.vy = nv * Math.sin(a); ev && ev.push(['land', s.x, f, how, s.air]); s.lastAir = s.air }
export const fresh = (x = 0, y = 12) => ({ x, y, vx: R.run0, vy: 0, on: false, fresh: 1, air: 0, ground: 0, far: 0, skim: false, ice: false, lastAir: 0 })
/** A perfect fox runs each place once, by itself. Halos hang where it flew, clouds where it did not.
 *  This takes a moment, so it is done in slices (yield), long before the real fox arrives. */
export function course(way, k, far) { const g = plan(way, k, far); let r; do r = g.next(); while (!r.done); return r.value }
export function* plan(way, k, far) {
  const L = way.len, x0 = k * L, r = rng(9176 + way.place(k) * 977 + way.night(k) * 31), lv = way.night(k) * way.n + way.place(k); const s = fresh(x0 + 2, 13); s.far = far; const P = []; let arcs = [], run = [], id = k * 1000
  const fly = (q, holdT, flare, limit = 5) => { const a = { ...q }; let t = 0, hold = true, path = [], ev = []; while (t < limit) { t += DT; if (t > holdT) { const h = a.y - way.y(a.x); hold = a.vy < 0 && h < flare && !way.water(a.x) && a.vy < -5 } move(a, hold, way, ev); path.push(a.x, a.y); if (ev.length && ev[ev.length - 1][0] !== 'leap') break; if (a.x > x0 + L) break } return { a, path, ev: ev.find((e) => e[0] !== 'leap'), t } }
  const motif = [[.45, .45, 1.0], [.7, .35, .7], [1.2, .5], [.4, .4, .4, 1.1]][(r() * 4) | 0]; let m = 0, seg = []
  const add = (path, from) => { for (let i = 0; i < path.length; i += 2) P.push(path[i], path[i + 1]); seg.push(path) }
  while (s.x < x0 + L - 8) {
    yield
    let wet = 0; for (let d = 0; d < 95; d += 5) if (way.water(s.x + d)) wet++
    if (!s.on && wet > 5) {                                     // over open water: long slow waves through the sky
      const path = []; let hold = false, mid = 12 + 5 * r(), t = 0; const goal = s.x + 400
      while (s.x < goal && s.x < x0 + L - 2) { let w = 0; for (let d = 0; d < 70; d += 5) if (way.water(s.x + d)) w++; if (w < 3) break; t += DT; const want = mid + 5.5 * Math.sin(t * 1.55), pv = 5.5 * 1.55 * Math.cos(t * 1.55); hold = (want - s.y) * 2.2 + (pv - s.vy) > 0; move(s, hold, way); path.push(s.x, s.y) }
      add(path); continue }
    if (!s.on) { const path = []; let n = 0; while (!s.on && n++ < 900 && s.x < x0 + L) { const h = s.y - way.y(s.x); move(s, s.vy < -7 && h < 6.5 && !way.water(s.x), way); path.push(s.x, s.y); if (way.water(s.x + 30) && s.y < 10) move(s, true, way) } add(path); continue }
    let n = 0; const roll = []; while (s.on && n++ < 400) { move(s, false, way); roll.push(s.x, s.y); if (n > 34 && way.slope(s.x + 3) < way.slope(s.x - 6) && way.slope(s.x) < .10 && way.slope(s.x - 8) > .06) break; if (n > 150) break; if (way.water(s.x + 16)) break }
    for (let i = 0; i < roll.length; i += 2) P.push(roll[i], roll[i + 1]); if (!s.on) continue
    const want = motif[m++ % motif.length] * (1 + .12 * (r() - .5)); let best = null
    for (let h = .22; h < 1.9; h += .07) { yield; for (const fl of [0, 2.2, 4]) { const q = fly(s, h, fl); if (!q.ev) continue; const bad = q.ev[0] !== 'land' ? 4 : q.ev[3] === 2 ? 0 : q.ev[3] === 1 ? .55 : 3; const c = bad + Math.abs(h - want) * .9 + (way.slope(q.a.x) > -.02 ? .35 : 0) + fl * .03; if (!best || c < best.c) best = { c, q } } }
    if (!best) { move(s, true, way); continue }
    Object.assign(s, best.q.a); add(best.q.path) }
  // halos on the beat of the flight, in arcs of three to seven
  const halos = []; for (const p of seg) { const n = p.length / 2; if (n < 70) continue; const step = 50, tot = Math.floor((n - 44) / step) + 1; let list = []; for (let i = 0; i < tot; i++) { const j = 30 + i * step; if (j >= n - 14) break; const x = p[j * 2], y = p[j * 2 + 1]; if (y - way.y(x) < 3.1 || x < x0 + 46 || x > x0 + L - 30) continue; list.push([x, y]) } while (list.length >= 2) { const take = list.length > 8 ? 4 + ((r() * 3) | 0) : list.length, part = list.splice(0, take); if (part.length < 2) break; id++; part.forEach(([x, y], i) => halos.push({ x, y, arc: id, i, of: part.length })); if (list.length) list.splice(0, 1 + ((r() * 2) | 0)) } }
  // clouds: beside the way, never on it
  const clouds = [], want = clamp(3 + lv * 1.5, 3, 18) | 0; let tries = 0; const near = (x, y, R0) => { let b = 1e9; for (let i = 0; i < P.length; i += 8) { const dx = (P[i] - x) * .72, dy = P[i + 1] - y; if (Math.abs(dx) > R0 + 12) continue; b = Math.min(b, Math.hypot(dx, dy)) } return b }
  while (clouds.length < want && tries++ < 900) { if (tries % 6 === 0) yield; const x = x0 + 190 + r() * (L - 330), rad = 4.2 + r() * 2.6, y = Math.max(way.y(x), 0) + 6 + r() * 24, d = near(x, y, rad); if (d < rad + 2.6 || d > rad + 9 + 2 * r()) continue; if (clouds.some((c) => Math.abs(c.x - x) < 62 - Math.min(26, lv * 2)) || halos.some((h) => Math.hypot(h.x - x, h.y - y) < rad + 3.6)) continue; clouds.push({ x, y, r: rad, seed: r() }) }
  return { k, x0, halos, clouds: clouds.sort((a, b) => a.x - b.x), path: P, motif } }
/** A night. feed step(hold) 120 times a second; read events. */
export class Night {
  constructor(way, o = {}) { this.way = way; this.s = fresh(o.x || 0, o.y || 14); this.s.far = o.far || 0; this.light = 1; this.score = 0; this.chain = 1; this.best = 1; this.t = 0; this.ev = []; this.parts = new Map(); this.arc = { id: 0, got: 0 }; this.count = { halo: 0, heart: 0, arc: 0, clean: 0, skim: 0, hard: 0, cloud: 0, splash: 0, leap: 0, high: 0, air: 0 }; this.in = null; this.over = false; this.calm = o.calm || 0; this.sliced = o.sliced || false; this.k = -1; this.hx = this.cx = 0; this.need(0) }
  need(k) { for (const q of [k, k + 1]) if (!this.parts.has(q) && (q === k || !this.sliced)) this.parts.set(q, this.job && this.job.k === q ? this.finish() : course(this.way, q, this.s.far)); for (const q of this.parts.keys()) if (q < k - 1) this.parts.delete(q) }
  finish() { let r; do r = this.job.g.next(); while (!r.done); this.job = null; return r.value }
  /** between two pictures: a little of the next place, never longer than ms */
  ahead(ms) { const q = Math.max(0, this.k) + 1; if (this.parts.has(q)) return; if (!this.job || this.job.k !== q) this.job = { k: q, g: plan(this.way, q, this.s.far) }; const t = performance.now(); let r; do r = this.job.g.next(); while (!r.done && performance.now() - t < ms); if (r.done) { this.parts.set(q, r.value); this.job = null } }
  link(up) { const c = clamp(up ? this.chain + 1 : 1, 1, R.chainMax); if (!up && this.chain > 1) this.ev.push(['cut', this.chain]); this.chain = c; this.best = Math.max(this.best, c) }
  step(hold) {
    if (this.over) return; const s = this.s, w = this.way, ev = [], was = s.x, n = this.count; this.t += DT; move(s, hold, w, ev); const k = w.seg(s.x); if (k !== this.k) { this.k = k; this.need(k); this.hx = this.cx = 0; if (k > 0) { this.light = Math.min(1, this.light + R.gate) } this.ev.push(['place', k]) }
    const hard = this.hard = 1 - Math.exp(-(s.far + s.x) / R.hardFar), sore = .55 + .7 * hard; let L = this.light - (R.drain0 + R.drain1 * hard) * DT; if (hold && !s.on) L -= (R.climb + R.climb1 * hard) * DT
    if (s.on && !s.ice) { L += R.sweep * s.fresh * (s.vx / pace(s.far + s.x)) * DT; s.fresh = Math.max(0, s.fresh - DT / R.fresh) }
    if (s.skim) L -= .09 * DT; this.score += (s.x - was) * .5 * this.chain; if (!s.on) n.air += DT; n.high = Math.max(n.high, s.y)
    for (const e of ev) { if (e[0] === 'land') { if (e[3] === 2) { if (e[4] > .7) { L += .045; this.link(true); n.clean++ } } else if (e[3] === 0) { L -= .09 * sore; n.hard++; this.link(false) } } else if (e[0] === 'splash') { L -= R.splash * sore; n.splash++; this.link(false) } else if (e[0] === 'skim') n.skim++; else if (e[0] === 'leap') n.leap++; this.ev.push(e) }
    const c = this.parts.get(k); while (this.hx < c.halos.length && c.halos[this.hx].x <= s.x) { const h = c.halos[this.hx++], d = Math.abs(h.y - s.y); if (h.arc !== this.arc.id) this.arc = { id: h.arc, got: 0 }; if (d < R.ring) { const p = d < R.heart; h.got = p ? 2 : 1; L += (p ? R.heartL : R.ringL) * (w.water(h.x) ? R.overSea : 1); this.score += (p ? 25 : 10) * this.chain; n.halo++; if (p) n.heart++; this.arc.got++; this.ev.push(['halo', h, p, this.arc.got]); if (this.arc.got === h.of) { L += R.arcL; n.arc++; this.link(true); this.score += 20 * h.of * this.chain / 2; this.ev.push(['arc', h, this.chain]) } } else { h.got = -1; this.ev.push(['miss', h]) } }
    let inside = null; while (this.cx < c.clouds.length && c.clouds[this.cx].x + 14 < s.x) this.cx++; for (let i = this.cx; i < c.clouds.length && c.clouds[i].x - 14 < s.x; i++) { const q = c.clouds[i]; if (Math.hypot((q.x - s.x) * .72, q.y - s.y) < q.r) inside = q } if (inside) { L -= R.cloud * sore * DT; if (this.in !== inside) { n.cloud++; this.link(false); this.ev.push(['cloud', inside]) } } this.in = inside
    this.light = clamp(L, 0, 1); if (this.light <= 0) { if (this.calm > 0) this.light = .02; else { this.over = true; this.ev.push(['out']) } } }
}
