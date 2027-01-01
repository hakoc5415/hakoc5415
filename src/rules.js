// The whole game without a picture: one finger, snow that gives light, a sky that costs it, and what each place of the north adds to that.
// x runs along the way, y is height; 1 unit = 10 m of the real country. Every step is 1/120 s. Whatever moves (whale, drifting cloud, falling star)
// stands where it stands because of how far the fox has come, never because of a clock: the same touches always give the same night.
export const DT = 1 / 120
export const R = {
  up: 42, upMax: 16, down: 31, downMax: 18, hop: 12.5, beat: 9.5, beatMax: 16, cut: 9, thin: 20, top: 31, run0: 24, run1: 13, runFar: 9000,   // flight. hop: a touch on the snow, beat: a touch in the air
  drain0: .020, drain1: .108, climb: .029, climb1: .044, hardFar: 8000, gate: .10, overSea: 1.8,              // light: what being in the sky costs, what a new place gives
  sweep: .52, fresh: 1.05, rest: .6, stay: .20, beatL: .005,                                                               // light won from fresh snow
  clean: .44, hard: .86, body: 1.15, ring: 3.0, heart: 1.25, ringL: .014, heartL: .026, arcL: .05, cloud: .42, splash: .17, skim: .30, chainMax: 12,
  spark: 1.9, near: 2.3, meteor: .20, star: 2.6,
  fHalo: .019, fHeart: .029, fArc: .050, fClean: .034, fSpark: .0035, fNear: .035, stormT: 8.5, stormFast: 1.22,   // the storm of light: how it fills, how long it lasts
  magnet: 9, comet: 2.8, slow: 6, double: 10, pull: 10.5
}
const QUIET = new Set(['climb', 'leap', 'bump', 'beat', 'onto', 'vault'])      // what may happen on a flight without ending it
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, NONE = { fast: 1, comet: false, free: false }, SOFT = { fast: 1, comet: false, free: false, soft: true }
export const POWERS = ['magnet', 'shield', 'comet', 'slow', 'double']
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export const pace = (x) => R.run0 + R.run1 * (1 - Math.exp(-x / R.runFar))

/** The country: one scene behind the other. data: the grounds of the places; next(k): which piece of which place comes as the k-th: { p, a, b, ... } */
export class Way {
  constructor(data, next) { this.p = data; this.next = next; this.S = []; this.last = 0 }
  at(k) { while (this.S.length <= k) { const n = this.S.length, d = this.next(n), x0 = n ? this.S[n - 1].x1 : 0; this.S.push({ ...d, k: n, x0, x1: x0 + d.b - d.a, off: x0 - d.a, plats: [], drafts: [], gusts: [], cave: null }) } return this.S[k] }
  seg(x) { let k = this.last; while (x >= this.at(k).x1) k++; while (k > 0 && x < this.S[k].x0) k--; return this.last = k }
  raw(x) { const q = this.at(this.seg(x)), g = this.p[q.p].ground, u = clamp(x - q.off, 0, g.length - 1.001), i = u | 0; return g[i] + (g[i + 1] - g[i]) * (u - i) }
  y(x) { return Math.max(0, this.raw(x)) }
  slope(x) { return (this.y(x + .8) - this.y(x - .8)) / 1.6 }
  water(x) { return this.raw(x) < .04 }
  ice(x) { const q = this.at(this.seg(x)), t = this.p[q.p].kind; return t[clamp((x - q.off) / 4 | 0, 0, t.length - 1)] === '2' }
  /** something to stand on above the ground, if the fox comes down on it at height y */
  plat(x, y) { for (const q of this.at(this.seg(x)).plats) if (x >= q.x0 && x < q.x1 && y >= q.y(x) - .9) return q; return null }
}
/** the line of the ski jump over its length, 0 to 1; the same as in tools/worlds.py */
export const RAMP = 74, ramp = (t) => { const u = Math.min(1, t / .86); return 3.2 + 19.5 * (1 - u * u * (3 - 2 * u)) + 3 * Math.max(0, (t - .8) / .2) ** 2 }
const tilt = (q, x) => (q.y(x + .6) - q.y(x - .6)) / 1.2

/** One step of the fox. s: {x,y,vx,vy,on,pf,fresh,air,...}; says what happened in ev. m: what storm and powers change */
export function move(s, hold, way, ev, m = NONE) {
  const c = pace(s.far + s.x) * m.fast, seg = way.at(way.seg(s.x)), touch = hold && !s.h, loose = !hold && s.h; s.h = hold
  if (m.comet) { s.on = false; s.pf = null; s.air += DT; s.vx += (c * 2.05 - s.vx) * 6 * DT; s.vy += ((hold ? 11 : -9) - s.vy) * 5 * DT; s.x += s.vx * DT; s.y += s.vy * DT; const g = way.y(s.x) + 3; if (s.y < g) { s.y = g; s.vy = Math.max(0, s.vy) } const top = ceil(way, seg, s.x); if (s.y > top) s.y = top; return }
  // a wall in the way: the fox runs straight up it and over the edge. Nobody runs through a house
  if (s.wall) { const q = s.wall, top = q.y(q.x0 + .1) + R.body; s.on = false; s.pf = null; s.vx = 1.5; s.vy = 27; s.x = Math.min(s.x + s.vx * DT, q.x0 + .2); s.y += s.vy * DT; s.air += DT; if (s.y > top + .5) { s.wall = null; s.vy = 6.5; s.vx = c * .9; s.x = q.x0 + .3 } return }
  for (const q of seg.plats) if (q.wall && s.x > q.x0 - 1.7 && s.x < q.x0 + .4 && s.y - R.body < q.y(q.x0 + .1) - .7) { s.wall = q; s.on = false; s.pf = null; s.ice = s.skim = s.lift = false; ev && ev.push(['climb', s.x, s.y]); return }
  if (s.on) {
    if (s.pf && s.x >= s.pf.x1) { const q = s.pf; s.pf = null; if (!q.tie || Math.abs(way.y(s.x) - q.y(q.x1 - .01)) > 1.3) { s.on = false; s.air = 0; s.vy = Math.max(s.vy, q.kick || 6); if (q.kick) { s.vx += 6; ev && ev.push(['vault', s.x]) } ev && ev.push(['leap', s.x, s.y]); return } }
    else if (!s.pf) for (const q of seg.plats) if (q.tie && s.x >= q.x0 && s.x < q.x1 - 1 && way.y(s.x) < q.y(s.x) + .25) { s.pf = q; ev && ev.push(['onto', q.kind]); break }
    const pf = s.pf, sl = pf ? tilt(pf, s.x) : way.slope(s.x), a = Math.atan(sl); let v = Math.hypot(s.vx, s.vy); v += (-R.down * .62 * Math.sin(a) + (c * (s.ice ? 1.26 : 1) - v) * (s.ice ? .5 : .55)) * DT; v = clamp(v, c * .6, c * 1.75); s.vx = v * Math.cos(a); s.vy = v * Math.sin(a); s.x += s.vx * DT; s.y = (pf ? pf.y(s.x) : way.y(s.x)) + R.body; s.ground += DT; s.air = 0; s.ice = !pf && way.ice(s.x)
    if (touch || (hold && s.ground > R.stay)) { s.on = false; s.pf = null; s.vy = Math.max(s.vy, 0) * .8 + R.hop; ev && ev.push(['leap', s.x, s.y]) }
    else if (!pf && way.water(s.x)) { s.on = false; s.vy = Math.max(s.vy, 4); ev && ev.push(['leap', s.x, s.y]) }
    return }
  // a touch is a jump, in the air as on the snow: the fox kicks off from a step of light. Letting go takes the edge off a climb, so that one can aim
  // the higher, the thinner the air: a touch lifts less and less, so that nobody is lost in the empty sky above everything
  const thin = clamp((R.top - (s.y - way.y(s.x))) / (R.top - R.thin), 0, 1)
  s.air += DT; s.fresh = Math.min(1, s.fresh + DT / R.rest); if (!m.soft) { if (touch) { s.vy = Math.min(R.beatMax, Math.max(s.vy, 0) * .55 + R.beat * (.12 + .88 * thin)); ev && ev.push(['beat', s.x, s.y]) } else if (loose && s.vy > R.cut) s.vy = R.cut + (s.vy - R.cut) * .5 }
  s.vy = hold ? (s.vy > R.upMax * thin ? s.vy - R.down * (1 - thin * .99) * DT : Math.min(s.vy + R.up * DT, R.upMax * thin)) : Math.max(s.vy - R.down * DT, -R.downMax); s.lift = false
  for (const q of seg.drafts) if (s.x > q.x0 && s.x < q.x1 && s.y < q.top) { s.lift = true; if (s.vy < 17) s.vy += 62 * DT }
  for (const q of seg.gusts) if (s.x > q.x0 && s.x < q.x1) { const k = Math.sin((s.x - q.x0) / (q.x1 - q.x0) * Math.PI); s.vy += q.ay * k * DT; s.vx += q.ax * k * DT }
  s.vx += ((c - s.vx) * .42 - s.vy * .10) * DT; s.x += s.vx * DT; const was = s.y; s.y += s.vy * DT
  const top = ceil(way, seg, s.x); if (s.y > top) { s.y = top; if (seg.cave && s.x > seg.cave.x0 && s.x < seg.cave.x1 && s.vy > 2) { ev && ev.push(['bump', s.x, top]); s.vy = -5 } else s.vy = Math.min(s.vy, 0) }
  const pf = s.vy < 2 ? way.plat(s.x, was - R.body) : null; if (pf && s.y <= pf.y(s.x) + R.body) {
    const y = pf.y(s.x) + R.body; if (pf.kind === 'whale') { s.y = y; s.vy = 25; s.vx = Math.max(s.vx, c * 1.18); s.fresh = 1; ev && ev.push(['bounce', s.x, y, pf]); return }
    const d = Math.atan(tilt(pf, s.x)) - Math.atan2(s.vy, s.vx), how = m.free ? 2 : d < R.clean * 1.2 ? 2 : d < R.hard * 1.1 ? 1 : 0, v = Math.hypot(s.vx, s.vy); s.y = y; s.on = true; s.pf = pf; s.ground = 0; s.ice = false; s.skim = false; s.vx = how === 2 ? Math.max(v * .97, c) + 2 : how ? Math.max(v * .9, c * .85) : c * .62; s.vy = 0; ev && ev.push(['land', s.x, y, how, s.air, pf]); return }
  const wet = way.water(s.x), sl = way.slope(s.x), f = way.y(s.x) + (wet ? .7 : R.body); if (s.y > f) { s.skim = false; return }
  const d = Math.atan(wet ? 0 : sl) - Math.atan2(s.vy, s.vx)
  if (wet) { s.y = f; if (d < R.skim || m.free) { s.vy = m.free ? 6 : 0; if (!s.skim) { s.skim = true; ev && ev.push(['skim', s.x, 0]) } } else { s.vy = 15; s.vx *= .82; s.skim = false; ev && ev.push(['splash', s.x, 0]) } return }
  if (d < -.02 && s.vy > 0) return
  s.y = f; s.on = true; s.pf = null; s.ground = 0; const v = Math.hypot(s.vx, s.vy), k = Math.cos(Math.max(0, d)), a = Math.atan(sl), how = m.free ? 2 : d < R.clean ? 2 : d < R.hard ? 1 : 0, nv = how === 2 ? Math.max(v * k, c) + 2.5 : how ? Math.max(v * k, c * .82) : c * .6; s.vx = nv * Math.cos(a); s.vy = nv * Math.sin(a); ev && ev.push(['land', s.x, f, how, s.air, null]) }
const ceil = (way, seg, x) => { const t = 46 + way.y(x); return seg.cave && x > seg.cave.x0 && x < seg.cave.x1 ? Math.min(t, seg.cave.top(x) - 1.3) : t }
export const fresh = (x = 0, y = 12) => ({ x, y, vx: R.run0, vy: 0, on: false, pf: null, fresh: 1, air: 0, ground: 0, far: 0, skim: false, ice: false, lift: false, h: false, wall: null })

// ---- what stands in a scene before anybody flies through it -------------------------------------------------------------------------------------
/** the same for the planner, the rules and the picture; r: dice of this scene */
function furnish(way, q, r, lv) {
  const L = q.x1 - q.x0, sea = []; let a = -1; for (let x = q.x0; x <= q.x1; x += 2) { const w = x < q.x1 && way.water(x); if (w && a < 0) a = x; if (!w && a >= 0) { if (x - a > 50) sea.push([a, x]); a = -1 } } if (a >= 0 && q.x1 - a > 50) sea.push([a, q.x1]); const wide = sea.filter(([a, b]) => b - a > 84), t = q.trait
  if (t === 'ship') for (const [a, b] of wide.slice(0, 1)) { const x0 = a + 18 + r() * Math.max(0, b - a - 92), len = 24; q.plats.push({ kind: 'ship', wall: true, x0, x1: x0 + len, y: () => 7.0, d: r() }) }
  if (t === 'draft' || t === 'ship' || t === 'stars' || t === 'mist' || t === 'trolls') { const n = 1 + (r() < .5) + (t === 'draft'); for (let i = 0; i < n; i++) { const x0 = q.x0 + 70 + (i + r() * .8) / n * (L - 150); q.drafts.push({ x0, x1: x0 + 15 + r() * 7, top: way.y(x0) + 26 + r() * 8, d: r() }) } }
  if (t === 'whale') for (const [a, b] of (wide.length ? wide : sea).slice(0, 1)) { const x = a + (b - a) * (.46 + .1 * r()); q.plats.push({ kind: 'whale', x0: x - 9, x1: x + 11, X: x, d: r(), y: (u) => Math.max(-3, 9.6 * Math.cos(clamp((u - x - 1) / 34, -1, 1) * Math.PI / 2) ** .8 - .6) }) }
  if (t === 'whale' || t === 'gust' || t === 'storm') { const n = 2 + (r() * 2 | 0); for (let i = 0; i < n; i++) { const x0 = q.x0 + 60 + (i + .2 + r() * .6) / n * (L - 130); q.gusts.push({ x0, x1: x0 + 34 + r() * 20, ay: (r() < .5 ? -1 : 1) * (13 + r() * 9), ax: 10 * (r() - .3) }) } }
  const look = (x, d, ok, far = 240) => { for (let u = 0; u < far; u += 1) if (ok(x + d * u)) return x + d * u; return x + d * far }, high = (a, b) => { let m = 0; for (let x = a; x <= b; x += 2) m = Math.max(m, way.y(x)); return m }, here = (v) => q.x0 + v - q.a
  // the bridge goes from land to land, and one runs onto it without a step
  if (t === 'bridge' && q.span) { const c = here(q.span), a = look(c - 40, -1, (x) => way.y(x) >= 1.42), b = look(c + 40, 1, (x) => way.y(x) >= 1.42), arch = (u) => 1.5 + 3.5 * Math.exp(-(((u - c) / 23) ** 2)), ease = (t) => { t = clamp(1 - t / 9, 0, 1); return t * t * (3 - 2 * t) }, da = way.y(a) - arch(a), db = way.y(b) - arch(b); q.plats.push({ kind: 'bridge', x0: a, x1: b, X: c, d: 0, tie: true, y: (u) => arch(u) + da * ease(u - a) + db * ease(b - u) }) }
  // fish halls in a row, ridge behind ridge
  if (t === 'roofs' && q.row) for (const [ra, rb] of q.row) { let x = here(ra); const end = here(rb); while (x < end - 9) { const k = 1 + r() * .28, len = 10 * k, base = high(x, x + len); q.plats.push({ kind: 'roof', x0: x - .2, x1: x + len + .2, X: x + len / 2, s: k, base, wall: true, d: r(), y: () => base + 5.55 * k }); x += len + 4.5 + r() * 4.5 } }
  // over the roofs of the town
  if (t === 'town' && q.town) { let x = here(q.town[0]), h = 6.5; const end = here(q.town[1]), K = [14, 10.4, 17.2]; let was = -1; while (x < end - 8) { let n = (r() * 3) | 0; if (n === was) n = (n + 1) % 3; was = n; h = clamp(h + (r() - .45) * 6.5, 5.6, 14); const top = h; q.plats.push({ kind: 'block', n, x0: x, x1: x + K[n], X: x + K[n] / 2, wall: true, d: r(), y: () => top }); x += K[n] + 5.5 + r() * 5.5 } }
  // a train on its viaduct. It moves on while the fox runs along its roofs, so for the fox it is longer than it is
  if (t === 'train' && q.rail) { const [mid, deck] = q.rail, c = here(mid), A = look(c, -1, (x) => way.y(x) >= deck - .2), B = look(c, 1, (x) => way.y(x) >= deck - .2), x0 = Math.max(A + 24, c - 105), x1 = Math.min(B - 24, c + 105); q.plats.push({ kind: 'rails', tie: true, x0: A, x1: x0 + .2, y: () => deck }, { kind: 'train', wall: true, x0, x1, A, B, deck, go: .6, d: 0, y: () => deck + 2.74 }, { kind: 'rails', tie: true, x0: x1, x1: B, y: () => deck }) }
  // the ski jump stands at the shore: whoever takes it flies over the sound
  if (t === 'jump' && q.leap) { const x1 = look(here(q.leap), 1, (x) => way.y(x) < 2.2) - 1, x0 = x1 - RAMP; let base = -9; for (let i = 0; i <= 30; i++) base = Math.max(base, way.y(x0 + i / 30 * RAMP) - ramp(i / 30) + 1.1); q.plats.push({ kind: 'ramp', x0, x1, base, kick: 21, d: 0, y: (u) => base + ramp(clamp((u - x0) / RAMP, 0, 1)) }); q.drafts.push({ x0: x0 - 34, x1: x0 - 14, top: base + ramp(0) + 5, d: r() }) }
  if (t === 'floes' || t === 'cave' || t === 'front') for (const [a, b] of sea) { let x = a + 14 + r() * 8; while (x < b - 24) { const w = 13 + r() * 11; q.plats.push({ kind: 'floe', x0: x, x1: x + w, y: () => .62, d: r() }); x += w + 20 + r() * 16 } }
  if (t === 'cave' && q.den) { const x0 = q.x0 + q.den[0] - q.a, x1 = q.x0 + q.den[1] - q.a, ph = r() * 6; let top = -1e9; for (let x = x0; x < x1; x += 4) top = Math.max(top, way.y(x)); q.cave = { x0, x1, d: r(), top: (u) => { const e = Math.min(u - x0, x1 - u); return way.y(u) * .55 + top * .45 + 15.5 + 2.6 * Math.sin(u * .043 + ph) + 1.4 * Math.sin(u * .11 + ph * 2) + Math.max(0, 16 - e) * .5 } } }
  if (t === 'slide' && L > 430) { const x0 = q.x0 + Math.min(120, L * .2); q.slide = { x0, x1: Math.min(q.x1 - 40, x0 + 330) } } }

/** A perfect fox runs each scene once, by itself. Halos hang where it flew, sparks where it ran, clouds where it did not.
 *  This takes a moment, so it is done in slices (yield), long before the real fox arrives. */
export function course(way, k, far) { const g = plan(way, k, far); let r; do r = g.next(); while (!r.done); return r.value }
export function* plan(way, k, far) {
  const q = way.at(k); way.at(k + 1); const x0 = q.x0, x1 = q.x1, r = rng(q.seed), lv = q.level ?? k, s = fresh(x0 + 1, 13); s.far = far; if (!q.ready) { furnish(way, q, r, lv); q.ready = true }
  const P = [], seg = [], runs = []
  const fly = (o, holdT, flare, limit = 5) => { const a = { ...o, h: false }; let t = 0, hold = true; const path = [], ev = []; while (t < limit) { t += DT; if (t > holdT) { const h = a.y - way.y(a.x); hold = a.vy < 0 && h < flare && !way.water(a.x) && a.vy < -5 } move(a, hold, way, ev); path.push(a.x, a.y); if (ev.length && !QUIET.has(ev[ev.length - 1][0])) break; if (a.x > x1) break } return { a, path, ev: ev.find((e) => !QUIET.has(e[0])), t } }
  const motif = [[.45, .45, 1.0], [.7, .35, .7], [1.2, .5], [.4, .4, .4, 1.1], [.9, .9], [.3, .3, 1.3]][(r() * 6) | 0]; let m = 0; const add = (path) => { for (const v of path) P.push(v); seg.push(path) }, ahead = (d) => q.plats.find((p) => p.x1 > s.x + 6 && p.x0 < s.x + d)
  let guard = 0; while (s.x < x1 - 8 && guard++ < 260) {
    yield
    let wet = 0; for (let d = 0; d < 95; d += 5) if (way.water(s.x + d)) wet++
    if (!s.on && wet > 5) {                                     // over open water: long slow waves through the sky, and down onto whatever swims or stands there
      const path = [], goal = Math.min(s.x + 420, x1 - 2), mid = 12 + 5 * r(), w = 1.3 + r() * .5; let t = 0
      while (s.x < goal && !s.on) { const pf = ahead(52); let n = 0; for (let d = 0; d < 70; d += 5) if (way.water(s.x + d)) n++; if (n < 3 && !pf) break; t += DT; let want = mid + 5.5 * Math.sin(t * w), pv = 5.5 * w * Math.cos(t * w); if (pf) { const aim = pf.kind === 'whale' ? pf.X - 2 : pf.x0 + 3; want = s.x < aim ? pf.y(Math.max(aim, pf.x0 + .1)) + 1.1 + Math.max(0, aim - s.x) * .34 : -5; pv = -s.vx * .34 } const ev = []; move(s, (want - s.y) * 2.2 + (pv - s.vy) > 0, way, ev, SOFT); path.push(s.x, s.y) }
      add(path); continue }
    if (!s.on) { const path = []; let n = 0; while (!s.on && n++ < 900 && s.x < x1) { const h = s.y - way.y(s.x); move(s, s.vy < -7 && h < 6.5 && !way.water(s.x), way, null, SOFT); path.push(s.x, s.y); if (way.water(s.x + 30) && s.y < 10) move(s, true, way, null, SOFT) } add(path); continue }
    let n = 0; const roll = [], pf = s.pf; while (s.on && n++ < 400) { move(s, false, way); roll.push(s.x, s.y); if (pf) { if (s.x > pf.x1 - 4 && !pf.tie && !pf.kick) break; if (n > 190 && !pf.kick && s.x < pf.x1 - 30) break; continue } if (n > 34 && way.slope(s.x + 3) < way.slope(s.x - 6) && way.slope(s.x) < .10 && way.slope(s.x - 8) > .06) break; if (n > 150) break; if (way.water(s.x + 16)) break }
    for (const v of roll) P.push(v); runs.push(roll); if (!s.on) continue
    const want = motif[m++ % motif.length] * (1 + .24 * (r() - .5)); let best = null
    for (let h = .22; h < 1.9; h += .07) { yield; for (const fl of [0]) { const f = fly(s, h, fl); if (!f.ev) continue; const bad = f.ev[0] === 'bounce' ? 0 : f.ev[0] !== 'land' ? 4 : f.ev[3] === 2 ? 0 : f.ev[3] === 1 ? .55 : 3, c = bad + Math.abs(h - want) * .9 + (f.a.pf ? -.9 : way.slope(f.a.x) > -.02 ? .35 : 0) + fl * .03; if (!best || c < best.c) best = { c, f } } }
    if (!best) { s.h = false; move(s, true, way); continue }
    Object.assign(s, best.f.a); add(best.f.path) }

  // halos on the beat of the flight, in arcs of three to seven; what is left between them is strewn with sparks
  const halos = [], sparks = []; let id = k * 1000; const spark = (x, y, v = 1) => { if (x > x0 + 24 && x < x1 - 10) sparks.push({ x, y, v }) }
  for (const p of seg) { const n = p.length / 2; if (n < 70) continue; const step = 50, tot = Math.floor((n - 44) / step) + 1, list = []; for (let i = 0; i < tot; i++) { const j = 30 + i * step; if (j >= n - 14) break; const x = p[j * 2], y = p[j * 2 + 1]; if (y - way.y(x) < 3.1 || x < x0 + 30 || x > x1 - 16) continue; list.push([x, y, j]) }
    const kind = r(); if (kind < .26 && list.length > 2 && halos.length > 5 && halos.length > sparks.length * .12) { const a = list[0][2], b = list[list.length - 1][2]; for (let j = a; j <= b; j += 17) spark(p[j * 2], p[j * 2 + 1] + 1.1 * Math.sin((j - a) * .09)); continue }
    while (list.length >= 2) { const take = list.length > 8 ? 4 + ((r() * 3) | 0) : list.length, part = list.splice(0, take); if (part.length < 2) break; id++; part.forEach(([x, y], i) => halos.push({ x, y, arc: id, i, of: part.length })); const gap = list.splice(0, 1 + ((r() * 2) | 0)); if (gap.length) { const a = part[part.length - 1][2] + 16, b = gap[gap.length - 1][2] + 20; for (let j = a; j < b; j += 14) spark(p[j * 2], p[j * 2 + 1]) } }
    for (let j = n - 40; j < n - 4; j += 13) if (way.y(p[j * 2]) > .1) spark(p[j * 2], p[j * 2 + 1] + .2) }
  for (const p of runs) { let last = -99; for (let i = 0; i < p.length; i += 2) if (p[i] - last > 4.2) { last = p[i]; spark(p[i], p[i + 1] + .35) } }
  for (const p of q.plats) if (p.kind !== 'whale') for (let x = p.x0 + 4; x < p.x1 - 2; x += 4.4) if (!sparks.some((u) => Math.abs(u.x - x) < 3 && Math.abs(u.y - p.y(x)) < 4)) spark(x, p.y(x) + 1.6)
  for (const p of q.drafts) for (let y = way.y(p.x0) + 7; y < p.top + 2; y += 5) spark(p.x0 + (p.x1 - p.x0) * (.25 + .5 * (y / 30)), y)
  if (q.cave) for (let x = q.cave.x0 + 8; x < q.cave.x1 - 6; x += 5.2) { const lo = way.y(x), hi = q.cave.top(x); spark(x, lo + (hi - lo) * (.5 + .30 * Math.sin((x - q.cave.x0) * .075))) }
  // lanterns hang in the air beside the way; whoever brushes one gets its light
  const lamps = []; if (q.trait === 'lamps' || q.trait === 'forest') for (let i = 40, n = P.length / 2; i < n - 40; i += 55 + (r() * 60 | 0)) { const x = P[i * 2], y = Math.max(way.y(x) + 2.6, P[i * 2 + 1] + (r() - .5) * 5.5); if (x > x0 + 50 && x < x1 - 30 && !halos.some((h) => Math.hypot(h.x - x, h.y - y) < 4.2)) lamps.push({ x, y, d: r() }) }
  yield
  // clouds: beside the way, never on it; later in the night some of them drift
  const clouds = [], near = (x, y, R0) => { let b = 1e9; for (let i = 0; i < P.length; i += 8) { const dx = (P[i] - x) * .72, dy = P[i + 1] - y; if (Math.abs(dx) > R0 + 12) continue; b = Math.min(b, Math.hypot(dx, dy)) } return b }, L = x1 - x0, want = clamp((1 + lv * .62 + (q.trait === 'whale' ? 1.5 : 0)) * L / 500, 1, 8) * (q.calm ? 0 : 1) | 0; let tries = 0
  while (clouds.length < want && tries++ < 700) { if (tries % 6 === 0) yield; const x = x0 + 90 + r() * (L - 150), rad = 4.0 + r() * 2.6, dr = r() < .12 + lv * .05 ? 2.5 + r() * 3.5 : 0, y = Math.max(way.y(x), 0) + 6 + dr + r() * 24, d = near(x, y, rad + dr); if (d < rad + dr + 2.4 || d > rad + dr + 9 + 2 * r() || (q.cave && x > q.cave.x0 - 12 && x < q.cave.x1 + 12)) continue; if (clouds.some((c) => Math.abs(c.x - x) < 52 - Math.min(24, lv * 2)) || halos.some((h) => Math.hypot(h.x - x, h.y - y) < rad + dr + 3.4)) continue; clouds.push({ x, y0: y, y, r: rad, dr, w: .05 + r() * .03, ph: r() * 6.28, seed: r() }) }
  // things that fall from the sky. They meet the way at (x, y); before that they stand further up and ahead
  const falls = [], sky = q.trait === 'stars' ? 7 + (r() * 4 | 0) : lv > 4 ? (r() * (1 + lv * .18)) | 0 : 0; for (let i = 0; i < sky * 6 && falls.length < sky; i++) { const good = q.trait === 'stars' && r() < .58, j = (r() * P.length / 2 | 0) * 2, x = P[j], y = P[j + 1] + (good ? (r() - .5) * 5 : (r() < .5 ? -1 : 1) * (4.6 + r() * 3)); if (!(x > x0 + 80 && x < x1 - 30) || y < way.y(x) + 4 || falls.some((f) => Math.abs(f.x - x) < 26) || (q.cave && x > q.cave.x0 && x < q.cave.x1)) continue; falls.push({ x, y, good, r: good ? R.star : 1.7, kx: .95 + r() * .4, ky: .55 + r() * .25, d: r() }) }
  // a power waits in the middle of a flight, about every second scene, the first one early
  const powers = []; if (k === 1 || (k > 1 && r() < .62)) for (let i = 0; i < 40; i++) { const j = (P.length * (.25 + .5 * r()) / 2 | 0) * 2, x = P[j], y = P[j + 1]; if (y - way.y(x) < 4 || halos.some((h) => Math.abs(h.x - x) < 5) || x < x0 + 50) continue; powers.push({ x, y, kind: POWERS[(r() * POWERS.length) | 0], d: r() }); break }
  for (const p of powers) for (let i = sparks.length - 1; i >= 0; i--) if (Math.hypot(sparks[i].x - p.x, sparks[i].y - p.y) < 3) sparks.splice(i, 1)
  // one big spark where only the brave go: high up, or close to a cloud
  if (r() < .7) { const c = clouds[(r() * clouds.length) | 0]; if (c) sparks.push({ x: c.x, y: c.y0 + (near(c.x, c.y0 + c.r + 4, 2) < near(c.x, c.y0 - c.r - 4, 2) || c.y0 - c.r - c.dr - 4 < way.y(c.x) + 2 ? 1 : -1) * (c.r + c.dr + 3.2), v: 5 }) }
  const works = []; if (q.works) for (let i = 0; i < 26; i++) works.push({ x: x0 + 40 + (i + r()) / 26 * (L - 50), y: 13 + r() * 13, z: -16 - r() * 30, c: r(), d: r() })
  const by = (a, b) => a.x - b.x; return { k, q, x0, x1, halos: halos.sort((a, b) => a.x - b.x || a.i - b.i), sparks: sparks.sort(by), clouds: clouds.sort(by), falls: falls.sort(by), powers: powers.sort(by), lamps: lamps.sort(by), works, path: P } }

/** where drifting and falling things are when the fox has come to fx */
export const cloudY = (c, fx) => c.dr ? c.y0 + c.dr * Math.sin(fx * c.w + c.ph) : c.y0
export const fallAt = (f, fx) => [f.x + (f.x - fx) * f.kx, f.y + (f.x - fx) * f.ky]

// ---- a night --------------------------------------------------------------------------------------------------------------------------------------
const zero = () => ({ halo: 0, heart: 0, arc: 0, clean: 0, skim: 0, hard: 0, cloud: 0, splash: 0, leap: 0, beat: 0, high: 0, air: 0, spark: 0, near: 0, storm: 0, power: 0, bounce: 0, plat: 0, draft: 0, star: 0, hit: 0, saved: 0, cave: 0, swept: 0, lamp: 0, vault: 0 })
/** feed step(hold) 120 times a second; read ev: what happened */
export class Night {
  constructor(way, o = {}) {
    this.way = way; this.s = fresh(o.x || 0, o.y || 14); this.s.far = o.far || 0; this.light = 1; this.score = 0; this.chain = 1; this.best = 1; this.t = 0; this.ev = []; this.parts = new Map(); this.arc = { id: 0, got: 0 }; this.count = zero(); this.in = null; this.over = false; this.kind = o.kind ?? 1; this.sliced = o.sliced || false; this.len = o.len || {}
    this.power = 0; this.storm = 0; this.has = { magnet: 0, shield: o.shield || 0, comet: 0, slow: 0, double: 0 }; this.safe = 0; this.ava = null; this.hard = 0; this.lives = 0; this.k = -1; this.m = { fast: 1, comet: false, free: false }; this.idx = {}; this.need(0) }
  need(k) { for (const q of [k, k + 1]) if (!this.parts.has(q) && (q === k || !this.sliced)) this.parts.set(q, this.job && this.job.k === q ? this.finish() : course(this.way, q, this.s.far)); for (const q of this.parts.keys()) if (q < k - 1) this.parts.delete(q) }
  finish() { let r; do r = this.job.g.next(); while (!r.done); this.job = null; return r.value }
  /** between two pictures: a little of the next scenes, never longer than ms */
  ahead(ms) { const a = Math.max(0, this.k); let q = a + 1; if (this.parts.has(q)) q++; if (this.parts.has(q)) return; if (!this.job || this.job.k !== q) this.job = { k: q, g: plan(this.way, q, this.s.far) }; const t = performance.now(); let r; do r = this.job.g.next(); while (!r.done && performance.now() - t < ms); if (r.done) { this.parts.set(q, r.value); this.job = null } }
  link(up) { if (!up && (this.storm > 0 || this.safe > 0)) return; const c = clamp(up ? this.chain + 1 : 1, 1, R.chainMax); if (!up && this.chain > 1) this.ev.push(['cut', this.chain]); this.chain = c; this.best = Math.max(this.best, c) }
  get mult() { return this.chain * (this.storm > 0 ? 2 : 1) * (this.has.double > 0 ? 2 : 1) }
  fill(v) { if (this.storm > 0) return; this.power += v; if (this.power >= 1) { this.power = 1; this.storm = R.stormT; this.count.storm++; this.ev.push(['storm', this.s.x]) } }
  /** something hurts: a shield takes it, otherwise light is lost */
  hurt(v) { if (this.storm > 0 || this.safe > 0 || this.has.comet > 0) return false; if (this.has.shield > 0) { this.has.shield--; this.safe = 1.2; this.ev.push(['shield', this.s.x]); return false } this.light -= v; return true }
  give(kind) { const T = { magnet: R.magnet, comet: R.comet, slow: R.slow, double: R.double }; this.count.power++; if (kind === 'shield') this.has.shield = Math.min(2, this.has.shield + 1); else this.has[kind] = T[kind] * (1 + .2 * (this.len[kind] || 0)); this.ev.push(['power', kind]) }
  /** the light comes back once more */
  revive() { this.over = false; this.light = .7; this.safe = 2.5; this.lives++; this.s.vy = 14; this.s.on = false; this.s.pf = null; this.has.magnet = 4; this.ev.push(['revive', this.s.x]) }

  /** hold: a finger is down. touch: it came down just now (a second finger counts as well, even if the first one still lies there) */
  step(hold, touch = false) {
    if (this.over) return; const s = this.s,  w = this.way, ev = [], was = s.x, n = this.count, H = this.has, M = this.m; this.t += DT; if (touch) s.h = false
    M.comet = H.comet > 0; M.free = this.storm > 0 || this.safe > 0; M.fast = this.storm > 0 ? R.stormFast : 1; move(s, hold, w, ev, M)
    const k = w.seg(s.x); if (k !== this.k) { const q = this.parts.get(this.k); if (q && q.q.cave && !this.bumped) { n.cave++; this.ev.push(['sign', 'cave']) } this.bumped = false; this.k = k; this.need(k); this.idx = { h: 0, c: 0, s: 0, p: 0, f: 0, l: 0 }; this.ava = null; if (k > 0) this.light = Math.min(1, this.light + R.gate); this.ev.push(['place', k]) }
    const c = this.parts.get(k), q = c.q, D = s.far + s.x, hard = this.hard = 1 - Math.exp(-D / R.hardFar), sore = (.55 + .7 * hard) * this.kind, I = this.idx, pull = H.magnet > 0 || this.storm > 0
    for (const p of ['magnet', 'comet', 'slow', 'double']) if (H[p] > 0 && (H[p] -= DT) <= 0) { H[p] = 0; if (p === 'comet') this.safe = .8; this.ev.push(['spent', p]) } if (this.safe > 0) this.safe -= DT
    // light: being costs it, climbing costs more, fresh snow and rising air give it back
    let L = -(R.drain0 + R.drain1 * hard) * this.kind * DT; if (hold && !s.on && !s.lift) L -= (R.climb + R.climb1 * hard) * this.kind * DT; if (H.slow > 0) L *= .6; if (s.skim) L -= .09 * DT; if (this.storm > 0 || H.comet > 0) L = Math.max(L, .05 * DT)
    if (s.on && !s.ice) { L += R.sweep * s.fresh * Math.min(1.3, s.vx / pace(D)) * DT; s.fresh = Math.max(0, s.fresh - DT / R.fresh) } if (s.lift) { L += .10 * DT; if (!this.lifted) { this.lifted = true; n.draft++; this.ev.push(['draft', s.x], ['sign', 'draft']) } } else this.lifted = false
    this.light += L; this.score += (s.x - was) * .5 * this.mult; if (!s.on) n.air += DT; n.high = Math.max(n.high, s.y)
    if (this.storm > 0) { this.storm -= DT; this.power = Math.max(0, this.storm / R.stormT); if (this.storm <= 0) { this.storm = 0; this.power = 0; this.safe = 1; this.ev.push(['calm', s.x]) } }
    for (const e of ev) { const t = e[0]
      if (t === 'land') { if (e[5]) { n.plat++; this.ev.push(['sign', e[5].kind]) } if (e[3] === 2) { if (e[4] > .7) { this.light += .045; this.link(true); n.clean++; this.fill(R.fClean) } } else if (e[3] === 0 && this.hurt(.09 * sore)) { n.hard++; this.link(false) } }
      else if (t === 'splash') { if (this.hurt(R.splash * sore)) { n.splash++; this.link(false) } } else if (t === 'bump') { this.bumped = true; if (this.hurt(.05 * sore)) this.link(false) } else if (t === 'onto') { n.plat++; this.ev.push(['sign', e[1]]) } else if (t === 'vault') { n.vault++; this.fill(.15); this.ev.push(['sign', 'ramp']) } else if (t === 'skim') n.skim++; else if (t === 'leap') n.leap++; else if (t === 'beat') { n.beat++; if (this.storm <= 0) this.light -= R.beatL * this.kind }
      else if (t === 'bounce') { n.bounce++; this.light += .22; this.link(true); this.fill(.12); this.score += 150 * this.mult; this.ev.push(['sign', 'whale']) } this.ev.push(e) }
    { const h = c.halos[I.h]; if (h && !s.on && h.x - s.x < 15 && h.x > s.x) { const dy = h.y - s.y; if (Math.abs(dy) < 4.8) s.y += dy * 1.7 * (1 - (h.x - s.x) / 15) * DT } }
    while (I.h < c.halos.length && c.halos[I.h].x <= s.x) { const h = c.halos[I.h++], d = Math.abs(h.y - s.y) / (pull ? 2.6 : 1); if (h.arc !== this.arc.id) this.arc = { id: h.arc, got: 0 }
      if (d < R.ring) { const p = d < R.heart; h.got = p ? 2 : 1; this.light += (p ? R.heartL : R.ringL) * (w.water(h.x) ? R.overSea : 1); this.score += (p ? 25 : 10) * this.mult; n.halo++; if (p) n.heart++; this.fill(p ? R.fHeart : R.fHalo); this.arc.got++; this.ev.push(['halo', h, p, this.arc.got]); if (this.arc.got === h.of) { this.light += R.arcL; n.arc++; this.link(true); this.fill(R.fArc); this.score += 20 * h.of * this.mult / 2; this.ev.push(['arc', h, this.chain]) } } else { h.got = -1; this.ev.push(['miss', h]) } }
    const reach = pull ? R.pull : R.spark; while (I.s < c.sparks.length && c.sparks[I.s].x < s.x - 12) I.s++; for (let i = I.s; i < c.sparks.length && c.sparks[i].x < s.x + reach; i++) { const p = c.sparks[i]; if (!p.got && Math.hypot(p.x - s.x, p.y - s.y) < reach + (p.v > 1 ? .8 : 0)) { p.got = true; n.spark += p.v; this.score += 5 * p.v * this.mult; this.light += .0035 * p.v; this.fill(R.fSpark * p.v); this.ev.push(['spark', p]) } }
    while (I.l < c.lamps.length && c.lamps[I.l].x < s.x - 4) I.l++; for (let i = I.l; i < c.lamps.length && c.lamps[i].x < s.x + 4; i++) { const p = c.lamps[i]; if (!p.got && Math.hypot(p.x - s.x, p.y - s.y) < 3.1) { p.got = true; this.light += .05; this.score += 40 * this.mult; n.lamp++; this.fill(.02); this.ev.push(['lamp', p], ['sign', 'lamp']) } }
    for (; I.p < c.powers.length && c.powers[I.p].x <= s.x + 2; I.p++) { const p = c.powers[I.p]; if (Math.abs(p.y - s.y) < (pull ? 9 : 3.4)) { p.got = true; this.give(p.kind) } }
    let inside = null; while (I.c < c.clouds.length && c.clouds[I.c].x + 14 < s.x) I.c++; for (let i = I.c; i < c.clouds.length && c.clouds[i].x - 14 < s.x; i++) { const u = c.clouds[i]; u.y = cloudY(u, s.x); if (u.gone) continue; const d = Math.hypot((u.x - s.x) * .72, u.y - s.y); if (d < u.r) { if (this.storm > 0 || H.comet > 0) { u.gone = this.t; this.score += 60 * this.mult; this.ev.push(['burst', u]) } else inside = u } else if (d < u.r + R.near && s.x > u.x && !u.near && !u.hit) { u.near = true; n.near++; this.fill(R.fNear); this.score += 30 * this.mult; this.ev.push(['near', u]) } }
    if (inside && this.safe <= 0) { if (this.in !== inside) { if (H.shield > 0) { this.hurt(0); inside.gone = this.t; this.ev.push(['burst', inside]); inside = null } else { inside.hit = true; n.cloud++; this.link(false); this.ev.push(['cloud', inside]) } } if (inside) this.light -= R.cloud * sore * DT } this.in = this.safe > 0 ? null : inside
    while (I.f < c.falls.length && c.falls[I.f].x + 20 < s.x) I.f++; for (let i = I.f; i < c.falls.length && c.falls[i].x - 20 < s.x; i++) { const f = c.falls[i]; if (f.got) continue; const [fx, fy] = fallAt(f, s.x), d = Math.hypot(fx - s.x, fy - s.y); if (f.good) { if (d < f.r + (pull ? 6 : 0)) { f.got = this.t; n.star++; n.spark += 10; this.light += .05; this.score += 100 * this.mult; this.fill(.05); this.ev.push(['star', f], ['sign', 'star']) } } else if (d < f.r + .9) { f.got = this.t; if (this.hurt(R.meteor * sore)) { n.hit++; this.link(false); this.ev.push(['meteor', f]) } else this.ev.push(['burst', { x: fx, y: fy, r: 2 }]) } else if (d < f.r + 3 && !f.near && s.x > f.x) { f.near = true; n.near++; this.fill(R.fNear); this.score += 30 * this.mult; this.ev.push(['near', f]) } }
    // the slope comes down behind the fox
    if (q.slide) { const A = q.slide; if (!this.ava && !A.done && s.x > A.x0) { this.ava = { lag: 40, t: 0 }; this.ev.push(['slide', s.x]) } if (this.ava) { const a = this.ava; a.t += DT; a.lag = Math.min(52, a.lag + (s.vx - pace(D) * 1.035) * DT); if (a.lag < 3) { A.done = true; this.ava = null; if (this.hurt(.34 * sore)) { n.swept++; this.link(false); this.ev.push(['swept', s.x]) } } else if (s.x > A.x1) { A.done = true; this.ava = null; n.saved++; n.spark += 15; this.score += 400 * this.mult; this.light += .2; this.fill(.1); this.ev.push(['saved', s.x], ['sign', 'slide']) } } }
    this.light = clamp(this.light, 0, 1); if (this.light <= 0) { if (this.calm > 0) this.light = .02; else { this.over = true; this.ev.push(['out']) } } } }
