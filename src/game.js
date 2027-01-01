// The night as it is lived: title, flight, rest. Joins the rules with everything that can be seen and heard.
import { Stage } from './world/stage.js'
import { U } from './world/glsl.js'
import { Way, Night, DT, cloudY, fallAt, pace, GATES } from './rules.js'
import { PLACES, FOXES, route, look } from './journey.js'
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }, NONE = []

export class Game {
  /** hear(what, event, night): for the sound; tell(what, data): for the words on the screen */
  constructor(canvas, hear = () => {}, tell = () => {}) { this.st = new Stage(canvas); this.hear = hear; this.tell = tell; this.mode = 'load'; this.hold = false; this.t = 0; this.acc = 0; this.flash = 0; this.chainK = 0; this.dark = 0; this.stormK = 0; this.cometK = 0; this.v = { x: 0, y: 0, vx: 0, vy: 0 }; this.small = (navigator.deviceMemory || 8) <= 3 }
  async load(base, first = 0, o = {}, step = () => {}) {
    this.base = base; this.J = await Promise.all(PLACES.map((p) => fetch(`${base}land/${p.id}.json`).then((r) => r.json()))); PLACES.forEach((p, i) => { p.md = this.J[i].moon }); step(.15)
    await this.st.build(base); step(.7); await this.begin(first, o); step(.9); this.st.warm(); step(1) }
  q(k) { return this.way.at(k) }
  P(k) { const q = this.way.at(k); return look(PLACES[q.p], q.mood, q.piece) }
  ground(k) { const q = this.way.at(k); return this.st.ground(PLACES[q.p], this.J[q.p]) }

  /** a new night: the fox sits on the first good hill of a place and looks up. o: seed (the same seed is the same night), tame, shield, len (how long powers last) */
  async begin(first, o = {}) {
    const seed = o.seed ?? (Math.random() * 2 ** 31 | 0), way = this.way = new Way(this.J, this.forced || route(seed, first, o)); this.first = first; this.seed = seed; this.daily = !!o.daily; await this.ground(0); this.ground(1)
    const q0 = way.at(0), r1 = Math.min(330, q0.x1 - 90); let x = 90, top = -1; for (let q = 60; q < r1; q++) { const y = way.y(q); if (y > top + .02 && !way.water(q)) { top = y; x = q } else if (top > 2.5 && y < top - 2) break } q0.seat = x
    const n = this.night = new Night(way, { x, y: 0, far: first * 160, sliced: true, shield: o.shield, len: o.len, kind: o.kind, tal: o.tal }), s = n.s; s.x = x + .5; s.y = way.y(s.x) + 1.08; s.on = true; s.vx = 0
    Object.assign(this, { mode: 'title', sit: 1, lie: 0, dark: 0, shown: -1, runT: 0, restT: 0, acc: 0, hold: false, held: false, cut: true, startX: s.x, cloudX: s.x, dry: 0, seen: {}, signs: {}, px: s.x, py: s.y, moments: new Map(), marks: new Map([[0, 0]]), look: 0, near: null, nearK: '', stop: 0, slowT: 0, from: null })
    this.st.coat(true); this.st.rib.clear(s.x, s.y); this.st.q = null; this.st.life.whale.at = null; this.st.life.clear(); this.around() }

  /** which scenes lie around the fox; the next ones are fetched in time */
  around() {
    const { st, way } = this, k = way.seg(this.v.x || this.night.s.x), q = way.at(k), into = this.night.s.x - q.x0, ahead = into > 120, key = k + (ahead ? .5 : 0); if (this.shown === key) return
    const list = [k, k + 1].map((i) => [PLACES[way.at(i).p], way.at(i)]); if (k > 0 && !ahead) list.push([PLACES[way.at(k - 1).p], way.at(k - 1)]); const a = st.lands.get(list[0][0].id), b = st.lands.get(list[1][0].id); if (!a?.mesh) return
    st.show(list); if (b?.mesh) this.shown = key; const J = this.J[q.p]; st.sea.ridge(J.ridge, q.off, J.len); this.ground(k + 1); this.ground(k + 2); if (ahead) { this.ground(k + 3); if (this.small) st.keep([0, 1, 2, 3].map((i) => PLACES[way.at(k + i).p].id)) } }

  /** every touch counts, also one that is over before the next picture, and a second finger while the first still lies there */
  press(d) { this.hold = d; if (!d) return; if (this.mode === 'title') this.go(); else if (this.mode === 'run') { this.touch = true; this.least = 7 } }
  go() { const s = this.night.s; this.mode = 'run'; this.st.coat(false); s.vx = 9; s.vy = 0; s.on = true; s.ground = -.2; this.held = true; this.touch = false; this.least = 0; this.hear('wake'); this.tell('run') }
  pause(v) { if (v && this.mode === 'run') { this.mode = 'pause'; this.hold = false; this.tell('pause', true) } else if (!v && this.mode === 'pause') { this.mode = 'run'; this.acc = 0; this.held = true; this.tell('pause', false) } }
  end() { if (this.mode === 'run' || this.mode === 'pause' || this.mode === 'ask') { this.night.over = true; this.rest() } }
  /** once more: the light is bought back */
  revive() { if (this.mode !== 'ask') return; this.night.revive(); this.mode = 'run'; this.acc = 0; this.held = true; this.events() }

  /** the light is gone: the fox glides to the nearest gentle slope and curls up */
  rest() {
    const way = this.way, s = this.night.s; let x = s.x + 52, best = 9; for (let q = 30; q < 150; q += 2) { const e = s.x + q; if (way.water(e) || way.water(e + 4)) continue; const k = Math.abs(way.slope(e)) + q * .003; if (k < best) { best = k; x = e } }
    s.pf = null; Object.assign(this, { mode: 'rest', restT: 0, hold: false, v0: s.vx, y0: s.y, x0: s.x, stop: x, restD: clamp((x - s.x) / 20, 2.4, 4.6), onIce: way.water(x) }); this.st.coat(true); this.mark(way.seg(s.x) + 1); this.hear('rest'); this.tell('rest', this.night) }

  /** the night in numbers, for the notebook */
  now() { const n = this.night, c = n.count, k = this.way.seg(n.s.x), km = (n.s.x - this.startX) / 100; return { ...c, km, high: Math.round(c.high * 10), chain: n.best, reach: Math.min(PLACES.length - 1, this.first + k), scenes: k + 1, score: Math.round(n.score), dry: Math.max(this.dry, (n.s.x - this.cloudX) / 100), whale: (this.seen.whale || 0), deer: this.seen.deer || 0 } }
  mark(k) { if (!this.marks.has(k)) this.marks.set(k, this.night.score) }
  /** points made in the k-th scene of this night */
  made(k) { return Math.round((this.marks.get(k + 1) ?? this.night.score) - (this.marks.get(k) ?? 0)) }

  /** twice a second: is this the picture to remember? */
  remember() {
    const n = this.night, s = n.s, k = this.way.seg(s.x), q = this.q(k), into = s.x - q.x0, up = s.y - this.way.y(s.x); if (s.on || n.in || up < 5 || into < 50 || s.x > q.x1 - 70 || (q.cave && s.x > q.cave.x0 - 30 && s.x < q.cave.x1 + 20)) return; const near = n.parts.get(k).clouds.some((c) => c.x > s.x - 20 && c.x < s.x + 60)
    const v = Math.min(n.chain, 8) * .6 + n.light * 4 + Math.min(up, 16) * .22 + (s.vy > 2 ? 1.6 : 0) - (near ? 3 : 0) + Math.min(6, (s.x - this.startX) / 60) * .5; const m = this.moments.get(k); if (m && m.v >= v) return
    this.moments.set(k, { v, k, s: { x: s.x, y: s.y, vx: s.vx, vy: s.vy }, light: n.light, t: this.t, rib: this.st.rib.copy(), chain: this.chainK }) }
  /** the remembered moment as a photograph */
  async photo(k, w = 1080, h = 1350) { const m = this.moments.get(k); if (!m) return null; await this.ground(k); return this.st.photo(m, w, h, this.P(k), this.q(k), this.way.y(m.s.x)) }

  /** everything that hangs in the air of this scene and the next, put together once and not in every picture */
  gather(k) {
    const n = this.night, a = n.parts.get(k), b = n.parts.get(k + 1), key = k + (b ? '+' : ''); if (this.nearK === key) return; this.nearK = key; const all = (w) => b ? a[w].concat(b[w]) : a[w]; this.near = { halos: all('halos'), clouds: all('clouds'), falls: all('falls'), powers: all('powers'), lamps: all('lamps'), birds: all('birds'), thorns: all('thorns') }; this.st.lamps.load(this.near.lamps)
    this.st.sparks.load(all('sparks')); this.st.drafts.load(b ? a.q.drafts.concat(b.q.drafts) : a.q.drafts, (x) => this.way.y(x)); this.st.works.load(all('works')) }

  events() {
    const { st, night: n } = this, s = n.s
    for (const e of n.ev) {
      const k = e[0]
      if (k === 'halo' || k === 'miss') e[1].at = this.t
      if (k === 'halo') { st.spray.stars(s.x, s.y, s.vx, e[2] ? 14 : 7); this.flash = e[2] ? .8 : .4 }
      else if (k === 'spark') st.sparks.got(e[1], this.t)
      else if (k === 'arc') { this.flash = 1.3; const id = PLACES[this.q(n.k).p].id + ':arc'; this.signs[id] = (this.signs[id] || 0) + 1 }
      else if (k === 'land') { st.spray.burst(s.x, s.y, s.vx, e[3]); st.fox.st.land = e[3] === 2 ? .45 : e[3] ? .7 : 1.1; if (!e[3]) st.shake = .5 }
      else if (k === 'splash') { st.spray.splash(s.x, s.vx); st.shake = .35 }
      else if (k === 'bounce') { st.spray.splash(s.x - 4, s.vx, -3); st.spray.splash(s.x + 3, s.vx, 3); st.fox.st.leap = 1; this.flash = 1.4; st.shake = .3 }
      else if (k === 'leap') { st.fox.st.leap = 1; st.spray.kick(s.x, s.y, s.vx) }
      else if (k === 'beat') { st.fox.st.leap = .8; st.step(s.x, s.y - 1.35); this.flash = Math.max(this.flash, .35) }
      else if (k === 'cloud') { st.shake = .7; this.dry = Math.max(this.dry, (s.x - this.cloudX) / 100); this.cloudX = s.x }
      else if (k === 'burst') { const u = e[1]; st.spray.pop(u.x, u.y, u.r, s.vx); u.gone = this.t; this.flash = .9; st.shake = .25 }
      else if (k === 'star') { st.spray.stars(s.x + 1, s.y + 1, s.vx, 40); this.flash = 1.5 }
      else if (k === 'meteor') { st.spray.pop(s.x, s.y, 2.4, s.vx, true); st.shake = .9 }
      else if (k === 'swept') { st.spray.burst(s.x, s.y, s.vx, 0); st.shake = 1.2 }
      else if (k === 'saved' || k === 'power' || k === 'revive') { st.spray.stars(s.x, s.y, s.vx, 50); this.flash = 1.6 }
      else if (k === 'storm') { st.spray.stars(s.x, s.y, s.vx, 120); this.flash = 2.4; st.shake = .5 }
      else if (k === 'climb') { st.spray.kick(s.x, s.y, 4); st.fox.st.leap = .4 }
      else if (k === 'lamp') { e[1].at = this.t; st.spray.stars(s.x + 1, s.y, s.vx, 16); this.flash = Math.max(this.flash, .6) }
      else if (k === 'vault') { st.spray.burst(s.x, s.y, s.vx, 2); st.spray.stars(s.x, s.y, s.vx, 40); this.flash = 1.2 }
      else if (k === 'blow') { const T = e[1]; st.fox.st.leap = .9; this.from = [e[2], e[3]]; st.punch = Math.max(st.punch || 0, .35) }
      else if (k === 'kill') { const [, T, c, by, x, y] = e; T.gone = this.t; st.spray.pop(x, y, 1.3, s.vx * .5); st.spray.stars(x, y, s.vx * .6, by === 'blow' ? 22 : 12); st.foe.ring(x, y, 3.4 + Math.min(c, 10) * .22, this.t); if (by === 'blow') { st.foe.stroke(this.from?.[0] ?? s.x - 8, this.from?.[1] ?? s.y, x, y, this.t); this.stop = .045 + Math.min(.03, c * .004); st.punch = .55 + Math.min(.5, c * .05); st.shake = Math.max(st.shake, .20); this.from = [x, y] } else if (by === 'bolt' || by === 'mate') st.foe.stroke(...(by === 'bolt' ? [s.x, s.y] : [s.x - 1, s.y + 2.5]), x, y, this.t); this.flash = Math.max(this.flash, .8) }
      else if (k === 'flock') { st.spray.stars(e[2], e[3], s.vx, 46); this.flash = 1.5; this.stop = .09 }
      else if (k === 'wound') { const [, T, x, y] = e; st.foe.stroke(this.from?.[0] ?? s.x, this.from?.[1] ?? s.y, x - 2, y - 1, this.t); st.foe.ring(x - 2, y - 1, 8, this.t, true); st.foe.wound(); st.spray.pop(x - 2, y - 1, 3, s.vx, true); st.spray.stars(x - 2, y - 1, s.vx, 60); this.stop = .13; st.punch = 1.2; st.shake = .8; this.flash = 1.6 }
      else if (k === 'slain') { const [, T, x, y] = e; for (let i = 0; i < 4; i++) st.spray.pop(x + (i - 1.5) * 2, y + (i % 2) * 2, 4, s.vx, true); st.spray.stars(x, y, s.vx, 200); st.foe.ring(x, y, 22, this.t, true); st.foe.ring(x, y, 12, this.t); this.stop = .16; this.slowT = .9; st.shake = 1.5; this.flash = 2.6 }
      else if (k === 'nova') { st.foe.ring(s.x, s.y, e[1], this.t, true); this.flash = 1.2; st.punch = .7 }
      else if (k === 'peck') { st.foe.ouch(); st.shake = .9; this.stop = .07; st.spray.pop(e[2], e[3], 1.4, s.vx) }
      else if (k === 'thorn') { st.foe.ouch(); st.shake = 1; this.stop = .07; st.spray.burst(s.x, s.y, s.vx, 0) }
      else if (k === 'crush') { const q = e[1], x = (q.x0 + q.x1) / 2; q.gone = this.t; st.spray.pop(x, this.way.y(x) + 1, 1.6, s.vx) }
      else if (k === 'again') { st.spray.stars(s.x, s.y, s.vx, 120); this.flash = 2.4; this.slowT = .6 }
      else if (k === 'gate') { const g = e[1]; st.foe.ring(g.x, GATES[e[2]], 7, this.t, true); st.spray.stars(s.x, s.y, s.vx, 70); this.flash = 1.8; st.punch = .8 }
      else if (k === 'boss') { st.shake = .8 }
      else if (k === 'sign') { const id = PLACES[this.q(n.k).p].id + ':' + e[1]; this.signs[id] = (this.signs[id] || 0) + 1 }
      else if (k === 'place') this.mark(e[1])
      this.hear(k, e, n); if (k === 'out') { if (this.ask?.()) { this.mode = 'ask'; this.hold = false; this.tell('ask') } else this.rest() } else this.tell(k, e, n) }
    n.ev.length = 0 }

  step(dt) {
    if (this.mode === 'pause') return
    const { st, night: n, way } = this, s = n.s, v = this.v; if (this.mode === 'ask') dt *= .12; n.ahead(1.2); const slow = n.has.slow > 0 && this.mode === 'run'; this.slowK = (this.slowK || 0) + ((slow ? 1 : 0) - (this.slowK || 0)) * Math.min(1, dt * 6); this.calmK = (this.calmK || 0) + ((this.calm && this.mode === 'run' ? 1 : 0) - (this.calmK || 0)) * Math.min(1, dt * 7); const G = n.gate, choose = this.mode === 'run' && G && G.x - s.x < 66 ? 1 : 0; this.chooseK = (this.chooseK || 0) + (choose - (this.chooseK || 0)) * Math.min(1, dt * (choose ? 5 : 9)); let fast = dt * (1 - .42 * this.slowK) * (1 - .34 * this.calmK) * (1 - .46 * this.chooseK); if (this.stop > 0) { this.stop -= dt; fast *= .06 } else if (this.still && this.mode === 'run') fast *= .09; if (this.slowT > 0) { this.slowT -= dt; fast *= .38 } if (this.calm) n.light = Math.max(n.light, .85); this.t += fast; U.uTime.value = this.t; let ground, on = s.on, lit = n.light
    if (this.mode === 'run') {
      this.runT += dt; this.sit = Math.max(0, this.sit - dt * 2.6); this.acc += fast; while (this.acc >= DT && !n.over) { this.acc -= DT; if (this.held && (!this.hold || this.touch || this.runT > .35)) this.held = false; this.px = s.x; this.py = s.y; n.step((this.hold || this.least > 0) && !this.held, this.touch); this.touch = false; if (this.least > 0) this.least-- }
      this.events(); if (this.mode !== 'run') return this.step(0); on = s.on
      // between two steps of the rules the picture stands between them too: that is what makes the land glide instead of tremble
      const k = n.over ? 1 : this.acc / DT; v.x = this.px + (s.x - this.px) * k; v.y = this.py + (s.y - this.py) * k; v.vx = s.vx; v.vy = s.vy; ground = way.y(v.x); if ((this.look += dt) > .5) { this.look = 0; this.remember() }
      st.rib.put(v.x, v.y + .15, .30 + .70 * n.light + .5 * this.stormK, 0); if (s.on && !s.ice) st.spray.run(s.x, s.y, s.pf ? 0 : way.slope(s.x), s.vx, Math.round(dt * 190), .35 * s.fresh); if (s.skim) st.spray.run(s.x, 1.5, 0, s.vx, Math.round(dt * 130), .8); if (n.storm > 0 || n.has.comet > 0) st.spray.trail(s.x, s.y, s.vx, Math.round(dt * (n.has.comet > 0 ? 260 : 150)))
    } else if (this.mode === 'rest') {
      this.restT += dt; const t = clamp(this.restT / this.restD, 0, 1), e = 1 - (1 - t) ** 2.4; s.x = this.x0 + (this.stop - this.x0) * e; ground = Math.max(way.y(s.x), this.onIce ? .5 : 0); const gy = ground + 1.15
      s.y = gy + Math.max(0, this.y0 - way.y(this.x0) - 1.15) * (1 - ss(0, .72, t)); on = s.y < gy + .1; s.vx = this.v0 * (1 - t) ** 1.4 + .01; s.vy = on ? 0 : -6; this.lie = clamp((this.restT - this.restD + .5) / 1.5, 0, 1); this.dark = ss(.6, 4.5, this.restT); lit = .46 * (1 - this.dark * .45)
      st.rib.put(s.x, s.y + .15, .5 * (1 - t), 0); if (on && t < .9 && !this.onIce) st.spray.run(s.x, s.y, 0, s.vx, Math.round(dt * 160 * (1 - t)), 0); if (this.onIce) st.floe(this.stop, ss(.5, 1, t))
    } else if (this.mode === 'title') lit = .62 + .10 * Math.sin(this.t * .9)
    if (this.mode !== 'run') { v.x = s.x; v.y = s.y; v.vx = s.vx; v.vy = s.vy; ground ??= way.y(s.x) }
    this.around()
    // one night turns into the next
    const k = way.seg(v.x), q = way.at(k), out = ss(q.x1 - 90, q.x1 + 50, v.x), come = v.x - q.x0 < 50 && k > 0 ? ss(-90, 50, v.x - q.x0) : 1; if (come < 1) st.night(this.P(k - 1), this.P(k), come); else st.night(this.P(k), this.P(k + 1), out)
    const run = this.mode === 'run', storm = run && n.storm > 0 ? ss(0, .9, n.storm) : 0; this.stormK += (storm - this.stormK) * (1 - Math.exp(-dt * 4)); this.cometK += ((run && n.has.comet > 0 ? 1 : 0) - this.cometK) * (1 - Math.exp(-dt * 6)); U.uStorm.value = this.stormK; if (st.post) st.post.last.uniforms.uStorm.value = this.stormK
    const den = q.cave && v.x > q.cave.x0 - 10 && v.x < q.cave.x1 - 4 ? 1 : 0; this.denK = (this.denK || 0) + (den - (this.denK || 0)) * (1 - Math.exp(-dt * 2.5)); if (run) st.cave.set(q.cave ? q : way.at(k + 1), (x) => way.y(x)); else st.cave.set(null)
    this.chainK += (ss(1, 10, n.chain) - this.chainK) * (1 - Math.exp(-dt * .9)); U.uSkyK.value = st.skyK * (run ? .78 + .85 * this.chainK + 1.1 * this.stormK : .95) * (1 - this.dark * .75); U.uExp.value *= 1 - this.dark * .34; this.flash = Math.max(0, this.flash - dt * 2.6); U.uGlow.value = (.42 + .90 * lit + this.flash * .35 + this.stormK * .9 + this.cometK * .6 + this.denK * .5) * (1 - this.dark * .65)
    st.life.step(dt, v, (w, x) => { this.hear(w, x, n); this.seen[w] = (this.seen[w] || 0) + 1; if (w === 'deer') { const id = PLACES[this.q(k).p].id + ':deer'; this.signs[id] = (this.signs[id] || 0) + 1 } if (w === 'blow') st.spray.splash(x, 0, -6); if (w === 'crash') { st.spray.splash(x, 4, -6); st.spray.splash(x + 2, 4, -8) } })
    st.fox.pose(dt || 1e-4, { x: v.x, y: v.y, vx: v.vx, vy: v.vy, on, hold: this.hold, slope: this.mode === 'title' || s.pf ? 0 : way.slope(v.x) * (1 - this.lie * .5), light: lit + this.stormK * .8 + this.cometK * .5, flash: this.flash * .5, t: this.t, sit: this.sit, lie: this.lie, doze: this.mode === 'rest' ? ss(this.restD + 2.6, this.restD + 5.2, this.restT) : 0, up: this.mode === 'title' ? .55 : 0 }); st.spray.flush()
    if (run || this.mode === 'ask') {
      this.gather(k); const N = this.near; for (const c of N.clouds) if (c.dr) c.y = cloudY(c, v.x); st.halo.set(N.halos, v.x); st.cloud.set(N.clouds, v.x, n.in, this.t); st.falls.set(N.falls, v.x, fallAt); st.powers.set(N.powers, this.t); st.lamps.mark(this.t); const pull = n.has.magnet > 0 || n.storm > 0 ? 1 : 0; st.sparks.pull.value += (pull - st.sparks.pull.value) * Math.min(1, dt * 5)
      const a = n.ava; this.avaK = (this.avaK || 0) + ((a ? 1 : 0) - (this.avaK || 0)) * (1 - Math.exp(-dt * 2.2)); if (a) { this.avaX = st.wide < 1 ? v.x - 11 - a.lag * .34 : v.x - 4 - a.lag * .42; if (a.lag < 26) st.shake = Math.max(st.shake, .22 * (1 - a.lag / 26)) } else if (this.avaK > .01) this.avaX += pace(v.x) * .7 * dt; st.slide.at(this.avaX || 0, way.y(this.avaX || 0), this.avaK); st.foe.step(n, N, v, dt, this.t, (x) => way.y(x), n.light)
    } else if (this.near) { this.near = null; this.nearK = ''; st.halo.set(NONE, 0); st.cloud.set(NONE, 0); st.falls.set(NONE, 0, fallAt); st.powers.set(NONE, 0); st.lamps.load(NONE); st.sparks.load(NONE); st.drafts.load(NONE, () => 0); st.works.load(NONE); st.slide.at(0, 0, 0); st.foe.clear() }
    st.frame(v, dt, { back: way.y(v.x - 22), lead: (way.y(v.x - 4) + way.y(v.x + 6) + way.y(v.x + 16) + way.y(v.x + 26)) / 4, ground: this.mode === 'run' && s.pf ? Math.max(ground, s.pf.y(Math.min(v.x, s.pf.x1 - .1)) * .6) : ground, cut: this.cut, mode: this.mode, rest: this.restT, title: this.mode === 'title' ? 1 : Math.max(0, 1 - this.runT / 1.15), wide: this.stormK + this.cometK * 1.2, ava: run ? this.avaK || 0 : 0 }); this.cut = false }
  draw(force) { this.st.draw(force) }
}
export const foxOf = (id) => FOXES.find((f) => f.id === id) || FOXES[0]
