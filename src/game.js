// The night as it is lived: title, flight, rest. Joins the rules with everything that can be seen and heard.
import { Stage } from './world/stage.js'
import { U } from './world/glsl.js'
import { Way, Night, DT } from './rules.js'
import { PLACES } from './journey.js'
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

export class Game {
  /** hear(what, event, night): for the sound; tell(what, data): for the words on the screen */
  constructor(canvas, hear = () => {}, tell = () => {}) {
    this.st = new Stage(canvas); this.hear = hear; this.tell = tell; this.mode = 'load'; this.hold = false; this.t = 0; this.acc = 0; this.flash = 0; this.chainK = 0; this.dark = 0 }
  async load(base, first = 0, step = () => {}) {
    this.base = base; this.J = await Promise.all(PLACES.map((p) => fetch(`${base}land/${p.id}.json`).then((r) => r.json()))); PLACES.forEach((p, i) => { p.md = this.J[i].moon }); step(.15)
    await this.st.build(base); step(.7); await this.begin(first); step(.9); this.st.warm(); step(1) }
  P(k) { return PLACES[this.way.place(k)] }
  ground(k) { return this.st.ground(this.P(k), this.J[this.way.place(k)]) }

  /** a new night: the fox sits on the first good hill of a place and looks up */
  async begin(first) {
    const way = this.way = new Way(this.J, first); this.first = first; await this.ground(0); this.ground(1)
    let x = 0, top = -1; for (let q = 150; q < 420; q++) { const y = way.y(q); if (y > top + .02 && !way.water(q)) { top = y; x = q } else if (top > 2.5 && y < top - 2) break }
    const n = this.night = new Night(way, { x, y: 0, far: first * way.len * .3, sliced: true }), s = n.s; s.x = x + .5; s.y = way.y(s.x) + 1.08; s.on = true; s.vx = 0
    Object.assign(this, { mode: 'title', sit: 1, lie: 0, dark: 0, shown: -1, runT: 0, restT: 0, acc: 0, hold: false, held: false, cut: true, startX: s.x, cloudX: s.x, dry: 0, seen: {}, v: { x: s.x, y: s.y, vx: 0, vy: 0 }, px: s.x, py: s.y, moments: new Map(), marks: new Map([[0, 0]]), look: 0 })
    this.st.rib.clear(s.x, s.y); this.st.q = null; this.st.life.whale.at = null; this.around() }

  /** which lands lie around the fox; the next ones are fetched in time */
  around() {
    const { st, way } = this, k = way.seg(this.night.s.x), into = this.night.s.x - k * way.len, ahead = into > way.len * .25, key = k + (ahead ? .5 : 0); if (this.shown === key) return
    const list = [k, k + 1].map((q) => [this.P(q), q * way.len, q]); if (k > 0 && !ahead) list.push([this.P(k - 1), (k - 1) * way.len, k - 1]); const a = st.lands.get(list[0][0].id), b = st.lands.get(list[1][0].id); if (!a?.mesh) return
    st.show(list); if (b?.mesh) this.shown = key; st.sea.ridge(this.J[way.place(k)].ridge, k * way.len, way.len); if (ahead) { this.ground(k + 1); this.ground(k + 2); st.keep([0, 1, 2].map((q) => this.P(k + q).id)) } }

  press(d) { this.hold = d; if (d && this.mode === 'title') this.go() }
  go() { const s = this.night.s; this.mode = 'run'; s.vx = 9; s.vy = 0; s.on = true; s.ground = -.2; this.held = true; this.hear('wake'); this.tell('run') }
  pause(v) { if (v && this.mode === 'run') { this.mode = 'pause'; this.hold = false; this.tell('pause', true) } else if (!v && this.mode === 'pause') { this.mode = 'run'; this.acc = 0; this.held = true; this.tell('pause', false) } }
  end() { if (this.mode === 'run' || this.mode === 'pause') { this.night.over = true; this.rest() } }

  /** the light is gone: the fox glides to the nearest gentle slope and curls up */
  rest() {
    const way = this.way, s = this.night.s; let x = s.x + 52, best = 9; for (let q = 30; q < 150; q += 2) { const e = s.x + q; if (way.water(e) || way.water(e + 4)) continue; const k = Math.abs(way.slope(e)) + q * .003; if (k < best) { best = k; x = e } }
    Object.assign(this, { mode: 'rest', restT: 0, hold: false, v0: s.vx, y0: s.y, x0: s.x, stop: x, restD: clamp((x - s.x) / 20, 2.4, 4.6), onIce: way.water(x) }); this.mark(way.seg(s.x) + 1); this.hear('rest'); this.tell('rest', this.night) }

  /** the night in numbers, for the notebook */
  now() { const n = this.night, c = n.count, k = way0(this), km = (n.s.x - this.startX) / 100; return { halo: c.halo, heart: c.heart, arc: c.arc, clean: c.clean, skim: c.skim, km, high: Math.round(c.high * 10), chain: n.best, reach: k, score: Math.round(n.score), dry: Math.max(this.dry, (n.s.x - this.cloudX) / 100), whale: this.seen.whale || 0, deer: this.seen.deer || 0 } }
  mark(k) { if (!this.marks.has(k)) this.marks.set(k, this.night.score) }
  /** points made in the k-th place of this night */
  made(k) { return Math.round((this.marks.get(k + 1) ?? this.night.score) - (this.marks.get(k) ?? 0)) }

  /** twice a second: is this the picture to remember? */
  remember() {
    const n = this.night, s = n.s, k = this.way.seg(s.x), into = s.x - k * this.way.len, up = s.y - this.way.y(s.x); if (s.on || n.in || up < 5 || into < 60 || into > this.way.len - 90) return; const near = n.parts.get(k).clouds.some((c) => c.x > s.x - 20 && c.x < s.x + 60)
    const v = Math.min(n.chain, 8) * .6 + n.light * 4 + Math.min(up, 16) * .22 + (s.vy > 2 ? 1.6 : 0) - (near ? 3 : 0) + Math.min(6, (s.x - this.startX) / 60) * .5; const m = this.moments.get(k); if (m && m.v >= v) return
    this.moments.set(k, { v, k, s: { x: s.x, y: s.y, vx: s.vx, vy: s.vy }, light: n.light, t: this.t, rib: this.st.rib.copy(), chain: this.chainK }) }
  /** the remembered moment as a photograph */
  async photo(k, w = 1080, h = 1350) { const m = this.moments.get(k); if (!m) return null; await this.ground(k); return this.st.photo(m, w, h, this.P(k), k * this.way.len, k, this.J[this.way.place(k)], this.way.y(m.s.x)) }

  events() {
    const { st, night: n } = this, s = n.s
    for (const e of n.ev) {
      const k = e[0]
      if (k === 'halo' || k === 'miss') e[1].at = this.t
      if (k === 'halo') { st.spray.stars(s.x, s.y, s.vx, e[2] ? 14 : 7); this.flash = e[2] ? .8 : .4 }
      if (k === 'arc') this.flash = 1.3
      if (k === 'land') { st.spray.burst(s.x, s.y, s.vx, e[3]); st.fox.st.land = e[3] === 2 ? .45 : e[3] ? .7 : 1.1; if (!e[3]) st.shake = .5 }
      if (k === 'splash') { st.spray.splash(s.x, s.vx); st.shake = .35 }
      if (k === 'leap') st.fox.st.leap = 1
      if (k === 'cloud') { st.shake = .4; this.dry = Math.max(this.dry, (s.x - this.cloudX) / 100); this.cloudX = s.x }
      if (k === 'place') this.mark(e[1])
      this.hear(k, e, n); if (k === 'out') this.rest(); else this.tell(k, e, n) }
    n.ev.length = 0 }

  step(dt) {
    if (this.mode === 'pause') return
    this.night.ahead(1.5)
    const { st, night: n, way } = this, s = n.s, v = this.v; this.t += dt; U.uTime.value = this.t; let ground, on = s.on, lit = n.light
    if (this.mode === 'run') {
      this.runT += dt; this.sit = Math.max(0, this.sit - dt * 2.6); this.acc += dt; while (this.acc >= DT && !n.over) { this.acc -= DT; if (this.held && !this.hold) this.held = false; this.px = s.x; this.py = s.y; n.step(this.hold && !this.held) }
      this.events(); if (this.mode !== 'run') return this.step(0); on = s.on
      // between two steps of the rules the picture stands between them too: that is what makes the land glide instead of tremble
      const k = n.over ? 1 : this.acc / DT; v.x = this.px + (s.x - this.px) * k; v.y = this.py + (s.y - this.py) * k; v.vx = s.vx; v.vy = s.vy; ground = way.y(v.x); if ((this.look += dt) > .5) { this.look = 0; this.remember() }
      st.rib.put(v.x, v.y + .15, .30 + .70 * n.light, 0); if (s.on && !s.ice) st.spray.run(s.x, s.y, way.slope(s.x), s.vx, Math.round(dt * 190), .35 * s.fresh); if (s.skim) st.spray.run(s.x, 1.5, 0, s.vx, Math.round(dt * 130), .8)
    } else if (this.mode === 'rest') {
      this.restT += dt; const t = clamp(this.restT / this.restD, 0, 1), e = 1 - (1 - t) ** 2.4; s.x = this.x0 + (this.stop - this.x0) * e; ground = Math.max(way.y(s.x), this.onIce ? .5 : 0); const gy = ground + 1.15
      s.y = gy + Math.max(0, this.y0 - way.y(this.x0) - 1.15) * (1 - ss(0, .72, t)); on = s.y < gy + .1; s.vx = this.v0 * (1 - t) ** 1.4 + .01; s.vy = on ? 0 : -6; this.lie = clamp((this.restT - this.restD + .5) / 1.5, 0, 1); this.dark = ss(.6, 4.5, this.restT); lit = .30 * (1 - this.dark * .7)
      st.rib.put(s.x, s.y + .15, .5 * (1 - t), 0); if (on && t < .9 && !this.onIce) st.spray.run(s.x, s.y, 0, s.vx, Math.round(dt * 160 * (1 - t)), 0); if (this.onIce) st.floe(this.stop, ss(.5, 1, t))
    } else if (this.mode === 'title') lit = .62 + .10 * Math.sin(this.t * .9)
    if (this.mode !== 'run') { v.x = s.x; v.y = s.y; v.vx = s.vx; v.vy = s.vy; ground ??= way.y(s.x) }
    this.around()
    // one night turns into the next
    const k = way.seg(s.x), into = s.x - k * way.len, out = ss(way.len - 130, way.len + 60, into), come = into < 60 && k > 0 ? ss(-130, 60, into) : 1; if (come < 1) st.night(this.P(k - 1), this.P(k), come); else st.night(this.P(k), this.P(k + 1), out)
    this.chainK += (ss(1, 10, n.chain) - this.chainK) * (1 - Math.exp(-dt * .9)); U.uSkyK.value = st.skyK * (this.mode === 'run' ? .55 + 1.05 * this.chainK : .9) * (1 - this.dark * .75); U.uExp.value *= 1 - this.dark * .34; this.flash = Math.max(0, this.flash - dt * 2.6); U.uGlow.value = (.40 + .90 * lit + this.flash * .35) * (1 - this.dark * .65)
    st.life.step(dt, v, (w, x) => { this.hear(w, x, n); this.seen[w] = (this.seen[w] || 0) + 1; if (w === 'blow') st.spray.splash(x, 0, -11); if (w === 'crash') { st.spray.splash(x, 4, -11); st.spray.splash(x + 2, 4, -12) } })
    st.fox.pose(dt || 1e-4, { x: v.x, y: v.y, vx: v.vx, vy: v.vy, on, hold: this.hold, slope: this.mode === 'title' ? 0 : way.slope(v.x) * (1 - this.lie * .5), light: lit, flash: this.flash * .5, t: this.t, sit: this.sit, lie: this.lie, up: this.mode === 'title' ? .55 : 0 }); st.spray.flush()
    if (this.mode === 'run') { const c = n.parts.get(k), d = n.parts.get(k + 1); st.halo.set(d && into > way.len - 320 ? c.halos.concat(d.halos) : c.halos, s.x); st.cloud.set(d && into > way.len - 440 ? c.clouds.concat(d.clouds) : c.clouds, s.x, n.in) } else { st.halo.set([], 0); st.cloud.set([], 0) }
    st.frame(v, dt, { ground, cut: this.cut, mode: this.mode, rest: this.restT, title: this.mode === 'title' ? 1 : Math.max(0, 1 - this.runT / 2.4) }); this.cut = false }
  draw(force) { this.st.draw(force) }
}
/** the furthest place reached tonight, 0 to 7 */
const way0 = (g) => Math.min(PLACES.length - 1, g.first + g.way.seg(g.night.s.x))
