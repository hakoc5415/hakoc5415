// The music is made of layers that run on one clock: bowed strings, a tune, short bows underneath, a drum, the full orchestra. Flying well opens them.
// The harp is played while the game runs, never twice the same. Every halo is a plucked string, tuned to the chord that sounds right now.
// All of it comes from recordings (tools/sound.py); this file only decides what is heard, when and how loud.
const BEAT = 60 / 72, T = 32 * BEAT, HALF = T / 2, PRE = .35, KITS = { reine: 0, trollfjord: 0, senja: 1, tromso: 1, lyngen: 2, vidda: 2, nordkapp: 3, svalbard: 3 }, TRI = [0, 0, 1, 0]
const LAYERS = ['pad', 'song', 'move', 'high', 'drum'], N = [62, 66, 70, 74, 78, 82, 86], H = [50, 55, 59, 62, 66, 71, 74, 79, 83], S = [84, 91, 96], clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
// who plays in this half of the piece: strings, harp, tune, short bows
const PLAN = [[1, .8, 1, .5], [.6, 1, .25, 1], [1, .35, 1, 0], [.8, .8, .9, 1], [.35, 1, .9, .7], [1, .9, 0, .9]]
// ways to walk through a chord, as steps on its ladder; . is a rest
const WALK = ['0.2.3.4.', '0123.321', '0.1.2.43', '02.13.2.', '0...2.3.', '.1.2.3.5', '012.345.', '0.4.3.2.'].map((q) => [...q]), WALK3 = ['012345432101', '0.2.1.3.2.4.', '012...234...', '0.1.2.3.4.5.', '2.1.0.3.2.1.'].map((q) => [...q])

export class Sound {
  constructor(base, set) { this.base = base + 'sound/'; this.on = set; this.kits = new Map(); this.kit = -1; this.tick = 0; this.quiet = false; this.step = 0; this.run = 0; this.lastSpark = 0; this.beat = -1; this.seen = new Set(); this.far = 0; this.ducked = 0 }

  /** called on every touch: the first one may open the sound, and a later one wakes it after a phone call */
  wake() {
    if (this.c) { if (this.c.state !== 'running' && !document.hidden) this.c.resume().catch(() => {}); return } const A = window.AudioContext || window.webkitAudioContext; if (!A) return
    let c; try { c = new A({ latencyHint: 'interactive', ...((navigator.deviceMemory || 8) <= 4 ? { sampleRate: 32000 } : {}) }) } catch { c = new A() } this.c = c; const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g }, lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = .003; lim.release.value = .2; lim.connect(c.destination)
    this.out = G(1, lim); this.music = G(0, this.out); this.duck = G(1, this.music); this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 900; this.tone.Q.value = .4; this.tone.connect(this.duck); this.harp = G(.8, this.tone); this.fx = G(0, this.out); this.t0 = c.currentTime + .05
    this.L = {}; for (const n of ['wind', 'snow', 'sea', 'slide', 'cave']) this.L[n] = G(0, this.fx); this.side = c.createStereoPanner?.() || G(1, this.fx); this.side.connect(this.fx); this.L.dread = G(0, this.side); c.resume().catch(() => {}); this.set(this.on); this.load() }
  async get(n, len) { const b = await this.c.decodeAudioData(await (await fetch(this.base + n + '.mp3')).arrayBuffer()); if (len) this.seam(b, len); return b }
  /** the last moment before the loop jumps is laid over what comes before its beginning, so nothing clicks */
  seam(b, len) { const r = b.sampleRate, n = Math.round(.03 * r), a = Math.round(PRE * r), z = Math.round((PRE + len) * r); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { const k = i / n; d[z - n + i] = d[z - n + i] * (1 - k) + d[a - n + i] * k } } }
  async load() {
    try {
      const [b, t] = await Promise.all([this.get('fx'), fetch(this.base + 'fx.json').then((r) => r.json())]); this.b = b; this.tab = t.at; this.chords = t.chords
      for (const n of ['wind', 'snow', 'dread', 'sea', 'slide', 'cave']) this.play(await this.get(n, 12), this.L[n], 12) } catch (e) { console.warn('sound', e) } }
  /** a loop that is always in step with all the others */
  play(buf, to, len) { const s = this.c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + len; s.connect(to); const at = Math.max(this.c.currentTime + .03, this.t0); s.start(at, PRE + ((at - this.t0) % len)); return s }
  async open(k) {
    if (this.kits.has(k)) return; const c = this.c, q = { g: c.createGain(), s: [], ok: false }; q.g.gain.value = 0; q.g.connect(this.tone); for (const n of LAYERS) { q[n] = c.createGain(); q[n].gain.value = 0; q[n].connect(q.g) } this.kits.set(k, q); if (this.kits.size > 3) for (const i of [...this.kits.keys()]) if (i !== k && i !== this.kit && i !== this.next) this.close(i)
    try { for (const n of LAYERS) { const L = n === 'song' ? T * 2 : T, b = await this.get(n === 'drum' ? TRI[k] ? 'drum3' : 'drum' : `m${k}_${n}`, L); if (this.kits.get(k) !== q) return; q.s.push(this.play(b, q[n], L)); if (n === 'pad') q.ok = true } } catch (e) { console.warn('music', e); this.kits.delete(k) } }
  close(k) { const q = this.kits.get(k); if (!q) return; this.kits.delete(k); q.s.forEach((s) => s.stop()); q.g.disconnect() }

  set(on) { this.on = on; if (!this.c) return; const t = this.c.currentTime; this.music.gain.setTargetAtTime(this.loudness(), t, .15); this.fx.gain.setTargetAtTime((on.volSound ?? .9) ** 1.3 * 1.15, t, .05) }
  loudness() { return (this.on.volMusic ?? .5) * (this.quiet ? .6 : 1) }
  hush(v) { this.quiet = v; if (!this.c) return; if (document.hidden) this.c.suspend().catch(() => {}); else this.c.resume().catch(() => {}); this.set(this.on) }

  /** one of the short sounds */
  hit(n, vol = 1, rate = 1, pan = 0, late = 0, to = this.fx, at0 = 0) {
    const q = this.tab?.[n]; if (!q || this.c.state !== 'running' || vol < .01) return; if (!(rate > 0 && vol < 9)) { console.warn('sound', n, vol, rate); return } const c = this.c, s = c.createBufferSource(), g = c.createGain(), t = (at0 || c.currentTime) + late; s.buffer = this.b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g)
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(to) } else g.connect(to); s.start(t, q[0], q[1]); s.onended = () => g.disconnect() }
  from(L, k, m, vol, late, pan, to, at) { const n = L.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a); this.hit(k + n, vol, 2 ** ((m - n) / 12), pan, late, to, at) }
  note(m, vol, late = 0, pan = 0) { this.from(N, 'n', m, vol, late, pan) }
  /** the notes of the chord that sounds now (or a little later), from the given height upwards */
  chord(late = 0, from = 66, n = 6) { const C = this.chords?.[Math.max(0, this.kit)]; if (!C) return [67, 71, 74, 79, 83, 86].slice(0, n); const t = ((this.c.currentTime + late - this.t0) % T + T) % T, pc = new Set(C[Math.min(15, t / (2 * BEAT) | 0)].map((m) => m % 12)), L = []; for (let m = from; L.length < n; m++) if (pc.has(m % 12)) L.push(m); return L }
  /** the music steps back for a moment */
  low(v, sec) { const g = this.duck.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, .03); g.setTargetAtTime(1, t + sec, .7) }
  buzz(ms) { if (!this.on.buzz) return; if (this.shakeIt) return this.shakeIt(ms); if (navigator.vibrate) try { navigator.vibrate(ms) } catch { /* not allowed */ } }
  tap() { this.wake(); this.hit('tick', .9) }

  hear(k, e, n) {
    if (!this.c || !this.tab) return; const R = Math.random
    if (k === 'halo') { const C = this.chord(), i = e[3] - 1, m = C[i % 5] + (i >= 5 ? 12 : 0); this.note(m, e[2] ? .95 : .6, 0, -.18 + .09 * (i % 5)); if (e[2]) { this.from(S, 's', m + 12 < 84 ? m + 24 : m + 12, .5, .02, .1); this.buzz(7) } }
    else if (k === 'spark') { const t = this.c.currentTime; if (t - this.lastSpark < .045) return; this.run = t - this.lastSpark < .55 ? this.run + 1 : 0; this.lastSpark = t; const C = this.chord(0, 79, 5), i = this.run % 10; this.from(S, 's', C[i < 5 ? i : 9 - i] + (this.run > 9 ? 12 : 0), e[1].v > 1 ? .85 : .48, 0, (R() - .5) * .5) }
    else if (k === 'arc') { const C = this.chord(.06, 62, 6); C.forEach((m, i) => this.note(m, .42 + .05 * i, .05 + i * .05, -.35 + i * .14)); this.hit('star', .34, 1, .2, .32); this.buzz([10, 30, 14]) }
    else if (k === 'land') { const s = e[3], pf = e[5]?.kind, v = clamp(.45 + (e[4] || 0) * .35); if (pf === 'ship') this.hit('deck', .9); else if (pf === 'bridge') this.hit('iron', .9); else if (pf === 'floe') this.hit('crack', .8, .9 + R() * .2); if (s === 0) { this.hit('hard', .95); this.buzz(34) } else if (!pf) { this.hit('soft' + (R() * 4 | 0), v, .9 + R() * .2); if (s === 2 && e[4] > .7) { const C = this.chord(0, 55, 3); this.from(H, 'h', C[0], .9); this.from(H, 'h', C[2], .7, .04) } } }
    else if (k === 'leap') this.hit('leap', .7, .9 + R() * .22)
    else if (k === 'beat') { const C = this.chord(0, 67, 3); this.hit('leap', .6, 1.25 + R() * .15); this.from(H, 'h', C[R() * 3 | 0], .8, 0, (R() - .5) * .3); this.buzz(6) }
    else if (k === 'splash') { this.hit('splash', 1); this.buzz(30) } else if (k === 'skim') this.hit('skim', .8, .92 + R() * .16)
    else if (k === 'cloud') { this.hit('storm', 1, .94 + R() * .12); this.low(.35, 1.1); this.buzz([24, 40, 34]) } else if (k === 'near') { this.hit('leap', .9, .8); this.hit('far', .8, 1 + R() * .15, .2) }
    else if (k === 'burst') { this.hit('burst', .9, .92 + R() * .16); this.buzz(18) } else if (k === 'bump') { this.hit('crack', 1); this.hit('hard', .5); this.buzz(20) }
    else if (k === 'storm') { this.hit('blaze', 1); this.low(.5, .5); this.buzz([10, 30, 20, 30, 40]) } else if (k === 'calm') this.hit('down', .55)
    else if (k === 'power') { this.hit('power', .9); const w = e[1]; this.hit(w === 'comet' ? 'rush' : w === 'slow' ? 'down' : 'ring', w === 'double' ? .5 : .85, 1, 0, .12); this.buzz([8, 24, 12]) } else if (k === 'spent') this.hit('ring', .4, .75)
    else if (k === 'shield') { this.hit('shield', 1); this.buzz(26) } else if (k === 'draft') this.hit('lift', .8, .95 + R() * .1) ; else if (k === 'bounce') { this.hit('splash', .8, .8); this.hit('whale1', .9, 1.1, .1, .1); this.chord(.1, 62, 5).forEach((m, i) => this.note(m, .45, .05 + i * .04)); this.buzz([14, 20, 24]) }
    else if (k === 'star') { this.hit('star', 1); this.buzz(12) } else if (k === 'meteor') { this.hit('meteor', 1); this.low(.4, .8); this.buzz(50) } else if (k === 'slide') { this.hit('meteor', .7, .6); this.buzz([30, 30, 30]) } else if (k === 'saved') this.hit('record', .9) ; else if (k === 'swept') { this.hit('hard', 1, .8); this.hit('burst', .7, .7); this.buzz(60) }
    else if (k === 'whale') this.hit(R() < .5 ? 'whale0' : 'whale1', .9, .95 + R() * .1, .2) ; else if (k === 'blow') this.hit('blow', .9, 1, .25) ; else if (k === 'crash') this.hit('splash', 1, .6, .2)
    else if (k === 'deer') { this.hit('bells', .9, 1, .25); this.hit('bells', .6, .86, -.2, .8) } else if (k === 'birds') this.hit('wings', 1, 1, .2)
    else if (k === 'gift' || k === 'count' || k === 'record') this.hit(k, .9) ; else if (k === 'revive') { this.hit('blaze', .7); this.low(.5, .5) }
    else if (k === 'wake') this.hit('leap', .6) ; else if (k === 'rest') { const C = this.chord(0, 59, 4); [C[3], C[2], C[1], C[0]].forEach((m, i) => this.note(m, .46 - .05 * i, .25 + i * BEAT / 2)) } }

  /** the harp: bar by bar a new way through the chord, written a third of a second ahead */
  pick(t, mode, k, amount) {
    const C = this.chords[k], n = TRI[k] ? 3 : 2, d = BEAT / n, now = Math.floor((t - this.t0) / d); if (this.beat < now || this.beat > now + 9) this.beat = now
    while (this.t0 + (this.beat + 1) * d < t + .34) {
      const b = ++this.beat, at = this.t0 + b * d, per = n * 4, bar = Math.floor(b / per), i = b % per, W = TRI[k] ? WALK3 : WALK; if (i === 0 || this.walk?.length !== per) { const h = Math.random(); this.walk = W[h * W.length | 0]; this.up = Math.random() < .3 ? 1 : 0 } if (amount < .03) continue
      const s = this.walk[i]; if (s === '.' || (mode !== 'run' && i % 2) || (mode === 'rest' && Math.random() < .5)) continue; const q = C[(bar % 8) * 2 + (i >= per / 2 ? 1 : 0)].slice(1), j = +s + this.up, m = q[j % q.length] + 12 * Math.floor(j / q.length); this.from(H, 'h', m, amount * (i === 0 ? 1 : .55 + .25 * Math.random()), (Math.random() - .5) * .016, -.28 + .07 * j, this.harp, at) } }

  /** in every picture: paws. Ten times a second: all layers are weighed anew */
  frame(dt, g, covered) {
    if (!this.c || this.c.state !== 'running' || !g.night) return; const n = g.night, s = n.s, run = g.mode === 'run', rest = g.mode === 'rest', hush = this.quiet || covered, v = Math.hypot(s.vx, s.vy)
    if (run && s.on && !hush) { this.step += dt * clamp(v / 9, 1.4, 4.2); if (this.step > 1) { this.step %= 1; const i = Math.random() * 8 | 0, a = s.pf ? .5 : .8; this.hit('paw' + i, a, .9 + Math.random() * .25, -.1); this.hit('paw' + (i + 3) % 8, a * .7, .95 + Math.random() * .25, .1, .075) } }
    if ((this.tick += dt) < .1) return; const lap = this.tick; this.tick = 0; const t = this.c.currentTime, k = g.way.seg(s.x), q0 = g.way.at(k), kit = KITS[g.P(k).id], to = (p, x, c = .5) => p.setTargetAtTime(x, t, c), L = n.light, part = Math.floor((t - this.t0) / HALF)
    // another piece begins only where a phrase begins
    if (kit !== this.kit) { this.open(kit); const Q = this.kits.get(kit); if (Q?.ok && (this.kit < 0 || part !== this.part)) { const was = this.kit; this.kit = kit; for (const [i, q] of this.kits) to(q.g.gain, i === kit ? 1 : 0, was < 0 ? .8 : i === kit ? .35 : .9); clearTimeout(this.tidy); this.tidy = setTimeout(() => { for (const i of [...this.kits.keys()]) if (i !== this.kit && i !== this.next) this.close(i) }, 7000) } }
    this.part = part; this.next = kit; if (run && s.x > q0.x0 + (q0.x1 - q0.x0) * .35) { this.next = KITS[g.P(k + 1).id]; if (this.next !== kit) this.open(this.next) }
    const q = this.kits.get(this.kit), c = clamp((n.chain - 1) / 8), blaze = run && n.storm > 0 ? 1 : 0, P = PLAN[run ? (part * 7 + (this.seed = this.seed ?? Math.random() * 6 | 0)) % 6 : 0], long = clamp((g.runT || 0) / 40)
    if (q) {
      to(q.pad.gain, rest ? .8 : run ? .85 * P[0] : 1, 1.); to(q.song.gain, blaze ? 0 : rest ? .5 : run ? P[2] * (.45 + .45 * clamp(L * 1.5)) : .85, blaze ? .2 : 1.); to(q.move.gain, run ? Math.max(blaze, P[3] * (.25 * long + .85 * clamp(c * 1.8))) * clamp(L * 3) : 0, .9)
      to(q.drum.gain, run ? Math.max(blaze * 1.1, n.has.comet > 0 || n.ava ? 1 : 0, clamp((n.chain - 3) / 4) * .85) * clamp(L * 3) : 0, blaze ? .15 : .8); to(q.high.gain, run ? Math.max(blaze, .55 * clamp((n.chain - 7) / 4) * clamp(L * 2)) : 0, blaze ? .25 : 1.) }
    if (this.chords && this.kit >= 0) this.pick(t, g.mode, this.kit, hush || g.mode === 'ask' ? .25 : rest ? .5 : run ? P[1] * (.7 + .3 * c) : .75)
    to(this.tone.frequency, hush ? 900 : run ? n.in ? 380 : 900 + 14000 * clamp(L * 1.6) ** 1.6 : rest ? 3000 : 11000, n.in ? .08 : .5)
    // weather
    const up = clamp((s.y - g.way.y(s.x)) / 40), wet = g.way.water(s.x) || g.way.water(s.x + 20), B = this.L, den = q0.cave && s.x > q0.cave.x0 - 6 && s.x < q0.cave.x1 ? 1 : 0, blow = g.st.dust?.uBlow?.value || 0
    to(B.wind.gain, hush ? .05 : (run ? .12 + .55 * clamp((v - 12) / 30) * (.45 + .55 * up) + (s.lift ? .5 : 0) + .25 * blow : .22 + .3 * blow) * (1 - den * .8), .3); to(B.sea.gain, hush ? .03 : wet ? .75 * (1 - up * .7) : .10, .6); to(B.cave.gain, den && !hush ? .9 : 0, .4); to(B.snow.gain, run && s.on && !s.ice && !s.pf && !hush ? (.18 + .5 * clamp(v / 38)) * (.45 + .55 * s.fresh) : 0, .05)
    // the dark clouds growl from afar, on the side where they hang, and roar when one is inside
    let d = 0, side = 0; if (run && g.near) { for (const u of g.near.clouds) { if (u.gone || u.x < s.x - 26 || u.x > s.x + 52) continue; const e = clamp(1 - (Math.hypot(u.x - s.x, u.y - s.y) - u.r) / 40) ** 1.7; if (e > d) { d = e; side = clamp((u.x - s.x) / 30, -.7, .7) } } if (n.in) { d = 1.25; side = 0 } } to(B.dread.gain, hush ? 0 : d * 1.05, n.in ? .05 : .14); if (this.side.pan) to(this.side.pan, side, .1)
    to(B.slide.gain, !hush && run && n.ava ? .35 + .8 * clamp(1 - n.ava.lag / 46) : 0, n.ava ? .3 : .8)
    // a ship calls when the fox comes near; rockets crack a little after they are seen
    if (run && g.way !== this.way) { this.way = g.way; this.seen.clear() } if (run && !hush) { for (const p of q0.plats) if (p.kind === 'ship' && p.x0 > s.x && p.x0 < s.x + 120 && !this.seen.has(p)) { this.seen.add(p); this.hit('horn', .8, 1, .35) } const W = n.parts.get(k)?.works; if (W) for (const w of W) if (Math.abs(w.x - s.x) < 70) { const c = Math.floor((g.t - .95) / (3.4 + 1.6 * w.d) + w.d); if (w.boom !== undefined && c !== w.boom && t - (this.boomT || 0) > .28) { this.boomT = t; this.hit('boom' + (Math.random() * 3 | 0), .35 + .4 * (1 - Math.abs(w.x - s.x) / 70), .85 + .3 * w.c, clamp((w.x - s.x) / 60, -.6, .6), .12) } w.boom = c } } }
}
