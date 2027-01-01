// The music is made of layers that run on one clock. Flying well opens them: strings, kantele, drum, voices.
// Every halo is a string of the kantele; which note it gives is decided by the chord that sounds right now.
const BEAT = 60 / 72, T = 32 * BEAT, PRE = .35, KITS = { reine: 0, trollfjord: 1, senja: 1, tromso: 0, lyngen: 1, vidda: 2, nordkapp: 2, svalbard: 2 }
// the notes of the chords, bar by bar, as in tools/sound.py
const NOTES = [
  [[67, 69, 71, 74, 79], [66, 69, 74, 78, 81], [64, 67, 71, 74, 79], [64, 67, 72, 74, 79], [67, 71, 74, 79, 83], [64, 69, 72, 76, 79], [67, 72, 74, 76, 79], [66, 69, 74, 76, 81]],
  [[65, 69, 72, 74, 77], [65, 70, 74, 77, 79], [65, 69, 72, 77, 79], [64, 67, 72, 74, 76], [65, 69, 72, 74, 77], [67, 70, 74, 77, 79], [65, 70, 74, 77, 82], [64, 69, 74, 76, 81]],
  [[66, 69, 71, 74, 78], [67, 71, 74, 78, 79], [66, 69, 74, 78, 81], [64, 69, 73, 76, 81], [64, 67, 71, 76, 79], [67, 71, 74, 79, 83], [66, 69, 74, 76, 81], [66, 69, 73, 78, 81]]]
const STRINGS = [62, 66, 70, 74, 78, 82, 86], clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v

export class Sound {
  constructor(base, set) { this.base = base + 'sound/'; this.on = set; this.kits = new Map(); this.kit = -1; this.tick = 0; this.last = {}; this.quiet = false; this.paw = 0 }

  /** called on every touch: the first one may open the sound, and a later one wakes it after a phone call */
  wake() {
    if (this.c) { if (this.c.state !== 'running' && !document.hidden) this.c.resume().catch(() => {}); return } const A = window.AudioContext || window.webkitAudioContext; if (!A) return
    const c = this.c = new A({ latencyHint: 'interactive' }), G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g }, lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 5; lim.attack.value = .004; lim.release.value = .22; lim.connect(c.destination)
    this.out = G(.95, lim); this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 900; this.tone.Q.value = .4; this.tone.connect(this.music = G(0, this.out)); this.fx = G(0, this.out); this.t0 = c.currentTime + .05; this.L = { drum: G(0, this.tone), wind: G(0, this.fx), snow: G(0, this.fx) }; c.resume().catch(() => {}); this.set(this.on); this.load() }
  async get(n) { return this.c.decodeAudioData(await (await fetch(this.base + n + '.mp3')).arrayBuffer()) }
  async load() {
    try { const [b, t] = await Promise.all([this.get('fx'), fetch(this.base + 'fx.json').then((r) => r.json())]); this.b = b; this.tab = t; this.play(await this.get('snow'), this.L.snow, 12); this.play(await this.get('wind'), this.L.wind, 12); this.play(await this.get('drum'), this.L.drum) } catch (e) { console.warn('sound', e) } }
  /** a loop that is always in step with all the others */
  play(buf, to, len = T) { const s = this.c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + len; s.connect(to); const at = Math.max(this.c.currentTime + .02, this.t0); s.start(at, PRE + ((at - this.t0) % len)); return s }
  async open(k) {
    if (this.kits.has(k)) return; const c = this.c, q = { g: c.createGain(), pad: c.createGain(), song: c.createGain(), choir: c.createGain(), s: [] }; q.g.gain.value = 0; q.g.connect(this.tone); for (const n of ['pad', 'song', 'choir']) { q[n].gain.value = n === 'choir' ? 0 : .6; q[n].connect(q.g) } this.kits.set(k, q)
    try { await Promise.all(['pad', 'song', 'choir'].map(async (n) => { const b = await this.get(`m${k}_${n}`); if (this.kits.get(k) === q) q.s.push(this.play(b, q[n])) })) } catch (e) { console.warn('music', e); this.kits.delete(k) } }
  close(k) { const q = this.kits.get(k); if (!q) return; this.kits.delete(k); q.s.forEach((s) => s.stop()); q.g.disconnect() }

  set(on) { this.on = on; if (!this.c) return; const t = this.c.currentTime; this.music.gain.setTargetAtTime(on.music ? .9 : 0, t, .25); this.fx.gain.setTargetAtTime(on.sound ? .9 : 0, t, .08) }
  hush(v) { this.quiet = v; if (!this.c) return; if (document.hidden) this.c.suspend().catch(() => {}); else this.c.resume().catch(() => {}) }

  /** one of the short sounds */
  hit(n, vol = 1, rate = 1, pan = 0, late = 0) { if (!this.b || !this.on.sound || this.c.state !== 'running') return; const c = this.c, [at, len] = this.tab[n], s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + late; s.buffer = this.b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.fx) } else g.connect(this.fx); s.start(t, at, len); s.onended = () => g.disconnect() }
  note(m, vol, late = 0, pan = 0) { const n = STRINGS.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a); this.hit('n' + n, vol, 2 ** ((m - n) / 12), pan, late) }
  chord(late = 0) { const k = Math.max(0, this.kit), t = ((this.c.currentTime + late - this.t0) % T + T) % T; return NOTES[k][Math.min(7, t / (4 * BEAT) | 0)] }
  buzz(ms) { if (this.on.buzz && navigator.vibrate) try { navigator.vibrate(ms) } catch { /* not allowed */ } }
  tap() { this.wake(); this.hit('tick', .8) }

  hear(k, e, n) {
    if (!this.c) return
    if (k === 'halo') { const C = this.chord(), i = e[3] - 1, m = C[i % 5] + (i >= 5 ? 12 : 0); this.note(m, e[2] ? .85 : .55, 0, -.15 + .08 * (i % 5)); if (e[2]) { this.note(m + (m < 78 ? 12 : 0), .20, .03); this.buzz(7) } }
    else if (k === 'arc') { const C = this.chord(.06); C.forEach((m, i) => this.note(m, .34 + .05 * i, .07 + i * .052, -.3 + i * .15)); this.note(C[2] + 12, .42, .36); this.hit('glass', .34, 2 ** ((C[2] + 12 - 86) / 12), .2, .34); this.buzz([10, 30, 14]) }
    else if (k === 'land') { const s = e[3]; if (s === 0) { this.hit('hard', .95); this.buzz(34) } else { this.hit('soft' + (Math.random() * 3 | 0), s === 2 ? .8 : .7, .9 + Math.random() * .2); if (s === 2 && e[4] > .7) { const C = this.chord(); this.note(C[0] - 12, .34); this.note(C[2] - 12, .26, .04) } } }
    else if (k === 'leap') this.hit('leap', .6, .92 + Math.random() * .16)
    else if (k === 'splash') { this.hit('splash', .9); this.buzz(30) } else if (k === 'skim') this.hit('skim', .8, .95 + Math.random() * .1)
    else if (k === 'cloud') { this.hit('storm', .95); this.buzz([20, 40, 30]) }
    else if (k === 'whale') this.hit('whale', .75, 1, .2) ; else if (k === 'blow') this.hit('blow', .9, 1, .25) ; else if (k === 'crash') this.hit('splash', 1, .55, .2)
    else if (k === 'deer') { this.hit('bells', .8, 1, .25); this.hit('bells', .5, .84, -.2, .9) } else if (k === 'birds') this.hit('wings', .9, 1, .2)
    else if (k === 'wake') this.hit('leap', .5) ; else if (k === 'rest') { const C = this.chord(); [C[3], C[2], C[1], C[0] - 12].forEach((m, i) => this.note(m, .42 - .05 * i, .25 + i * BEAT / 2)) } }

  /** ten times a second the layers are weighed anew */
  frame(dt, g, covered) {
    if (!this.c || this.c.state !== 'running' || (this.tick += dt) < .1) return; this.tick = 0; const t = this.c.currentTime, n = g.night, s = n.s, run = g.mode === 'run', rest = g.mode === 'rest', k = g.way.seg(s.x), into = s.x - k * g.way.len, late = into > g.way.len - 60, kit = KITS[g.P(late ? k + 1 : k).id]
    if (kit !== this.kit) { const was = this.kit; this.kit = kit; this.open(kit); for (const [q, v] of this.kits) v.g.gain.setTargetAtTime(q === kit ? 1 : 0, t, was < 0 ? .5 : 1.6); clearTimeout(this.tidy); this.tidy = setTimeout(() => { for (const q of [...this.kits.keys()]) if (q !== this.kit) this.close(q) }, 9000) } if (run && into > g.way.len * .6) { const q = KITS[g.P(k + 1).id]; if (q !== kit) this.open(q) }
    const q = this.kits.get(kit), to = (p, v, c = .5) => p.setTargetAtTime(v, t, c), c = clamp((n.chain - 1) / 9), L = n.light, low = this.quiet || covered
    if (q) { to(q.pad.gain, rest ? .62 : run ? .60 + .12 * c : .66, .8); to(q.song.gain, rest ? .42 : run ? .38 + .30 * clamp(L * 1.4) : .62, .7); to(q.choir.gain, run ? .85 * clamp((n.chain - 3.5) / 5) * clamp(L * 2.5) : rest ? .22 : .10, 1.2) }
    to(this.L.drum.gain, run ? .95 * clamp((n.chain - 2) / 4) * clamp(L * 2) : 0, .9); to(this.tone.frequency, low ? 620 : run ? (n.in ? 420 : 700 + 15000 * clamp(L * 1.5) ** 2) : rest ? 2600 : 9000, n.in ? .12 : .5); to(this.music.gain, this.on.music ? (low ? .5 : .9) : 0, .3)
    const v = Math.hypot(s.vx, s.vy), up = clamp(s.y / 46); to(this.L.wind.gain, low ? .02 : run ? .05 + .20 * clamp((v - 14) / 34) * (.5 + up) + .07 * g.st.dust.uBlow.value : .05 + .10 * g.st.dust.uBlow.value, .35); to(this.L.snow.gain, run && s.on && !s.ice && !low ? .10 + .34 * clamp(v / 40) * (.35 + .65 * s.fresh) : rest && s.vx > 2 && g.restT > g.restD * .7 ? .12 : 0, .05) }
}
