// One piece of music, one kind of weather, and only the few sounds that say something. While something important is heard, the small ones keep silent.
// Strings carry a tune; the whole orchestra plays only in a storm of light. Every halo is a plucked string, tuned to the chord that sounds right now.
// All of it comes from recordings (tools/sound.py); this file only decides what is heard, when and how loud.
const BEAT = 60 / 72, T = 32 * BEAT, HALF = T / 2, PRE = .35, LAYERS = ['pad', 'song', 'high'], N = [62, 66, 70, 74, 78, 82, 86], S = [84, 91, 96], clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
// how much a sound matters. 3: always heard, and the small ones wait for it. 2: what the player has done well. 1: everything else, only if there is room
const WEIGHT = { storm: 3, blaze: 3, meteor: 3, hard: 3, splash: 3, power: 3, shield: 3, star: 3, record: 3, burst: 3, count: 3, gift: 3, n: 2, whale0: 2, whale1: 2, deck: 2, iron: 2, crack: 2, rush: 3, tick: 2 }, ROOM = { 3: 9, 2: 3, 1: 1 }

export class Sound {
  constructor(base, set) { this.base = base + 'sound/'; this.on = set; this.kits = new Map(); this.kit = -1; this.tick = 0; this.quiet = false; this.seen = new Set(); this.now = []; this.last = {}; this.since = -99 }

  /** called on every touch: the first one may open the sound, and a later one wakes it after a phone call */
  wake() {
    if (this.c) { if (this.c.state !== 'running' && !document.hidden) this.c.resume().catch(() => {}); return } const A = window.AudioContext || window.webkitAudioContext; if (!A) return
    let c; try { c = new A({ latencyHint: 'interactive', ...((navigator.deviceMemory || 8) <= 4 ? { sampleRate: 32000 } : {}) }) } catch { c = new A() } this.c = c; const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g }, lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = .003; lim.release.value = .2; lim.connect(c.destination)
    this.out = G(1, lim); this.music = G(0, this.out); this.duck = G(1, this.music); this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 900; this.tone.Q.value = .4; this.tone.connect(this.duck); this.fx = G(0, this.out); this.t0 = c.currentTime + .05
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
    try { for (const n of LAYERS) { const L = n === 'song' ? T * 2 : T, b = await this.get(`m${k}_${n}`, L); if (this.kits.get(k) !== q) return; q.s.push(this.play(b, q[n], L)); if (n === 'pad') q.ok = true } } catch (e) { console.warn('music', e); this.kits.delete(k) } }
  close(k) { const q = this.kits.get(k); if (!q) return; this.kits.delete(k); q.s.forEach((s) => s.stop()); q.g.disconnect() }

  set(on) { this.on = on; if (!this.c) return; const t = this.c.currentTime; this.music.gain.setTargetAtTime(this.loudness(), t, .15); this.fx.gain.setTargetAtTime((on.volSound ?? .9) ** 1.3 * 1.15, t, .05) }
  loudness() { return (this.on.volMusic ?? .5) * (this.quiet ? .6 : 1) }
  hush(v) { this.quiet = v; if (!this.c) return; if (document.hidden) this.c.suspend().catch(() => {}); else this.c.resume().catch(() => {}); this.set(this.on) }

  /** one of the short sounds, if there is room for it. gap: how long this one must have been silent before; ring: how long it may ring on */
  hit(n, vol = 1, rate = 1, pan = 0, late = 0, gap = 0, ring = 0) {
    const q = this.tab?.[n]; if (!q || this.c.state !== 'running' || !(vol > .01 && vol < 9 && rate > 0)) return false; const c = this.c, t = c.currentTime, key = n.replace(/\d+$/, ''), w = WEIGHT[n] || WEIGHT[key] || 1
    if (gap && t - (this.last[key] ?? -99) < gap) return false; this.now = this.now.filter((a) => a.end > t); if (w < 3 && (this.now.length >= ROOM[w] || this.now.some((a) => a.w === 3))) return false; this.last[key] = t; this.now.push({ w, end: t + late + (w === 3 ? .7 : w === 2 ? .42 : .3) })
    const s = c.createBufferSource(), g = c.createGain(), at = t + late; s.buffer = this.b; s.playbackRate.value = rate; g.gain.value = vol; if (ring) g.gain.setTargetAtTime(0, at + ring, .16); s.connect(g)
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.fx) } else g.connect(this.fx); s.start(at, q[0], ring ? Math.min(q[1], ring + .8) : q[1]); s.onended = () => g.disconnect(); return true }
  from(L, k, m, vol, late, pan, gap, ring) { const n = L.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a); return this.hit(k + n, vol, 2 ** ((m - n) / 12), pan, late, gap, ring) }
  note(m, vol, late = 0, ring = .75) { return this.from(N, 'n', m, vol, late, 0, 0, ring) }
  /** the notes of the chord that sounds now (or a little later), from the given height upwards */
  chord(late = 0, from = 66, n = 6) { const C = this.chords?.[Math.max(0, this.kit)]; if (!C) return [67, 71, 74, 79, 83, 86].slice(0, n); const t = ((this.c.currentTime + late - this.t0) % T + T) % T, pc = new Set(C[Math.min(15, t / (2 * BEAT) | 0)].map((m) => m % 12)), L = []; for (let m = from; L.length < n; m++) if (pc.has(m % 12)) L.push(m); return L }
  /** the music steps back for a moment */
  low(v, sec) { const g = this.duck.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, .03); g.setTargetAtTime(1, t + sec, .7) }
  buzz(ms) { if (!this.on.buzz) return; if (this.shakeIt) return this.shakeIt(ms); if (navigator.vibrate) try { navigator.vibrate(ms) } catch { /* not allowed */ } }
  tap() { this.wake(); this.hit('tick', .9) }

  hear(k, e, n) {
    if (!this.c || !this.tab) return; const R = Math.random
    if (k === 'halo') { const C = this.chord(), i = e[3] - 1; this.note(C[((i % 5) + 5) % 5] + (i >= 5 ? 12 : 0), e[2] ? .72 : .48); if (e[2]) this.buzz(7) }
    else if (k === 'arc') { const C = this.chord(.1, 66, 3); this.now = []; [C[0], C[2], C[0] + 12].forEach((m, i) => this.note(m, .5, .09 + i * .085, 1)); this.buzz([10, 30, 14]) }
    else if (k === 'spark') { if (e[1].v > 1) this.from(S, 's', this.chord(0, 79, 3)[2], .6, 0, 0, 0, .5); else this.from(S, 's', this.chord(0, 79, 3)[0], .17, 0, 0, .3, .18) }
    else if (k === 'climb') this.hit('leap', .5, .8, 0, 0, .3) ; else if (k === 'lamp') { const C = this.chord(0, 74, 3); this.from(S, 's', C[0] + 12, .5, 0, 0, 0, .7); this.buzz(8) } else if (k === 'vault') { this.hit('rush', .7); this.buzz([20, 30, 20]) }
    else if (k === 'land') { const how = e[3], pf = e[5]?.kind; if (how === 0) { this.hit('hard', .8); this.buzz(34) } else if (pf) this.hit(pf === 'ship' || pf === 'roof' ? 'deck' : pf === 'bridge' || pf === 'train' ? 'iron' : pf === 'floe' ? 'crack' : 'soft1', .55, 1, 0, 0, .4); else if ((e[4] || 0) > .35) this.hit('soft' + (R() * 4 | 0), .42, .92 + R() * .16, 0, 0, .25) }
    else if (k === 'leap' || k === 'beat') { this.hit('leap', k === 'beat' ? .34 : .42, k === 'beat' ? 1.3 : 1, 0, 0, .18); if (k === 'beat') this.buzz(6) }
    else if (k === 'blow') { this.hit('rush', .50, 1.9, 0, 0, 0, .10); this.buzz(9) }
    else if (k === 'kill') { const C = this.chord(0, 66, 8), i = Math.min(7, e[2] - 1); this.now = this.now.filter((a) => a.w > 2); this.hit('burst', .30, 1.5 + .05 * Math.min(8, e[2]), .1, 0, .05, .16); this.note(C[i], .62, .01, .5); if (e[2] > 2) this.from(S, 's', C[i] + 12, .30, .05, 0, 0, .3); this.buzz(Math.min(30, 12 + e[2] * 2)) }
    else if (k === 'flock') { const C = this.chord(.1, 66, 3); [C[0], C[2], C[0] + 12].forEach((m, i) => this.note(m, .5, .10 + i * .075, 1)); this.buzz([10, 24, 16]) }
    else if (k === 'peck' || k === 'thorn') { this.hit('hard', .8, k === 'thorn' ? .9 : 1.15); this.low(.45, .5); this.buzz([30, 20, 30]) } else if (k === 'crush') this.hit('crack', .45, 1.2, 0, 0, .2)
    else if (k === 'caw') this.hit('wings', .6, .8, .2, 0, 1) ; else if (k === 'shot') this.hit('wings', .22, 1.7, .2, 0, .2, .2) ; else if (k === 'spouts') this.hit('splash', .5, .7, .2, .25, 1)
    else if (k === 'boss') { this.hit(e[1].kind === 'worm' ? 'whale1' : 'storm', .9, e[1].kind === 'worm' ? .72 : .8); this.low(.3, 1.4); this.buzz([40, 60, 60]) } else if (k === 'wound') { this.hit('meteor', .8, 1.1); this.note(this.chord(0, 62, 3)[0], .7, .04, 1.2); this.low(.5, .4); this.buzz([20, 20, 50]) } else if (k === 'slain') { this.hit('blaze', .95, 1.05); this.low(.2, 1); this.buzz([30, 30, 40, 30, 80]) }
    else if (k === 'gate') { this.hit('power', .7); const C = this.chord(.05, 66, 4); C.forEach((m, i) => this.note(m, .36, .05 + i * .06, .9)); this.buzz([8, 20, 14]) } else if (k === 'nova') this.hit('shield', .5, 1.2, 0, 0, .5) ; else if (k === 'again') { this.hit('blaze', .7); this.buzz([20, 40, 40]) } else if (k === 'mate') this.hit('wings', .25, 2, .1, 0, .4, .15)
    else if (k === 'splash') { this.hit('splash', .8); this.buzz(30) } else if (k === 'skim') this.hit('skim', .45, 1, 0, 0, .6)
    else if (k === 'cloud') { this.hit('storm', .9); this.low(.35, 1.2); this.buzz([24, 40, 34]) } else if (k === 'near') this.hit('far', .45, 1.1, 0, 0, 2)
    else if (k === 'burst') { this.hit('burst', .6, 1, 0, 0, .5); this.buzz(18) } else if (k === 'bump') { this.hit('crack', .7, 1, 0, 0, .5); this.buzz(20) }
    else if (k === 'storm') { this.hit('blaze', .9); this.low(.3, .5); this.buzz([10, 30, 20, 30, 40]) } else if (k === 'power') { this.hit('power', .75); this.buzz([8, 24, 12]) }
    else if (k === 'shield') { this.hit('shield', .8); this.buzz(26) } else if (k === 'draft') this.hit('lift', .35, 1, 0, 0, 5) ; else if (k === 'bounce') { this.hit('splash', .6, .85); this.hit('whale1', .6, 1.1, 0, .5); this.buzz([14, 20, 24]) }
    else if (k === 'star') { this.hit('star', .7, 1, 0, 0, .3); this.buzz(12) } else if (k === 'meteor') { this.hit('meteor', .85); this.low(.4, .8); this.buzz(50) } else if (k === 'slide') this.buzz([30, 30, 30]) ; else if (k === 'saved') this.hit('record', .6) ; else if (k === 'swept') { this.hit('hard', .9, .8); this.buzz(60) }
    else if (k === 'whale') this.hit(R() < .5 ? 'whale0' : 'whale1', .5, 1, .2, 0, 8) ; else if (k === 'deer') this.hit('bells', .4, 1, .2, 0, 8) ; else if (k === 'birds') this.hit('wings', .5, 1, .2, 0, 8)
    else if (k === 'gift' || k === 'count' || k === 'record') this.hit(k, .8) ; else if (k === 'revive') this.hit('blaze', .6) }

  /** ten times a second it is weighed anew what sounds under everything */
  frame(dt, g, covered) {
    if (!this.c || this.c.state !== 'running' || !g.night || (this.tick += dt) < .1) return; this.tick = 0
    const n = g.night, s = n.s, run = g.mode === 'run', rest = g.mode === 'rest', hush = this.quiet || covered, v = Math.hypot(s.vx, s.vy), t = this.c.currentTime, k = g.way.seg(s.x), q0 = g.way.at(k), to = (p, x, c = .5) => p.setTargetAtTime(x, t, c), L = n.light, part = Math.floor((t - this.t0) / HALF)
    // the same piece stays for four scenes, more than a minute. Then it ends, there is a breath of silence, and the next one begins with its phrase
    const kit = ((g.first || 0) + (run || rest ? Math.floor(k / 4) : 0)) % 4
    if (kit !== this.kit) { if (this.kit >= 0 && t - this.since > 6) { const old = this.kits.get(this.kit); if (old && !this.leaving) { this.leaving = true; to(old.g.gain, 0, .45) } } this.open(kit); const Q = this.kits.get(kit)
      if (Q?.ok && (this.kit < 0 || (this.leaving && part !== this.part))) { this.leaving = false; this.since = t; this.kit = kit; for (const [i, q] of this.kits) to(q.g.gain, i === kit ? 1 : 0, i === kit ? .5 : .1); clearTimeout(this.tidy); this.tidy = setTimeout(() => { for (const i of [...this.kits.keys()]) if (i !== this.kit) this.close(i) }, 5000) } }
    this.part = part; const q = this.kits.get(this.kit), blaze = run && n.storm > 0, foe = run && !!n.boss && !blaze
    // strings and their tune; in a storm of light the orchestra instead of them, never on top
    if (q) { to(q.pad.gain, blaze ? 0 : rest ? .7 : .8, blaze ? .25 : 1.2); to(q.song.gain, blaze || rest || foe ? 0 : .7, blaze ? .25 : 1.2); to(q.high.gain, blaze ? .95 : foe ? .62 : 0, blaze ? .3 : .9) }
    to(this.tone.frequency, hush ? 900 : run ? n.in ? 420 : 1400 + 9500 * clamp(L * 1.6) ** 1.4 : rest ? 3000 : 9000, n.in ? .08 : .6)
    // one kind of weather at a time: what is nearest wins, the others make room
    const B = this.L, up = clamp((s.y - g.way.y(s.x)) / 40), wet = g.way.water(s.x) && s.y < 16, den = q0.cave && s.x > q0.cave.x0 - 6 && s.x < q0.cave.x1
    let d = 0, side = 0; if (run && g.near) { for (const u of g.near.clouds) { if (u.gone || u.x < s.x - 26 || u.x > s.x + 52) continue; const e = clamp(1 - (Math.hypot(u.x - s.x, u.y - s.y) - u.r) / 34) ** 1.8; if (e > d) { d = e; side = clamp((u.x - s.x) / 30, -.6, .6) } } if (n.in) { d = 1.1; side = 0 } }
    if (run && !hush) d = Math.max(d, clamp((.42 - L) / .42) ** 1.2 * .8); const ava = run && n.ava ? .35 + .6 * clamp(1 - n.ava.lag / 46) : 0, want = { dread: hush ? 0 : d * .9, slide: hush ? 0 : ava, cave: den && !hush ? .7 : 0, sea: !hush && wet ? .32 : 0, snow: !hush && run && s.on && !s.ice && !s.pf ? .10 + .16 * clamp(v / 38) : 0 }, other = Math.max(want.dread, want.slide, want.cave, want.sea, want.snow)
    want.wind = hush ? .03 : (run ? .10 + .16 * up : .12) * (1 - clamp(other * 2.2)); if (want.slide > .3 || want.dread > .45) { want.sea *= .3; want.cave *= .4; want.snow *= .4 } if (want.slide) want.dread *= .5
    for (const w in want) to(B[w].gain, want[w], w === 'snow' ? .07 : w === 'dread' ? n.in ? .05 : .16 : .45); if (this.side.pan) to(this.side.pan, side, .1)
    // the steamer calls once when the fox comes near; the fireworks are far away
    if (run && g.way !== this.way) { this.way = g.way; this.seen.clear() } if (run && !hush) { for (const p of q0.plats) if (p.kind === 'ship' && p.x0 > s.x && p.x0 < s.x + 120 && !this.seen.has(p) && this.hit('horn', .45, 1, .3, 0, 8)) this.seen.add(p); const W = n.parts.get(k)?.works; if (W?.some((w) => { const c = Math.floor((g.t - .95) / (3.4 + 1.6 * w.d) + w.d), new_ = w.boom !== undefined && c !== w.boom; w.boom = c; return new_ && Math.abs(w.x - s.x) < 60 })) this.hit('boom' + (Math.random() * 3 | 0), .3, .9 + Math.random() * .2, .2, .12, 1.8) } }
}
