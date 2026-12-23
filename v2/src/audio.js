// The song files carry a click 0.4 s before the music, because MP3 decoders pad
// the start by a different amount on every phone. Find it, and the beat is exact.
function findStart(buffer) {
  const d = buffer.getChannelData(0), n = Math.min(d.length, buffer.sampleRate * .4);
  for (let i = 0; i < n; i++) if (Math.abs(d[i]) > .3) return i / buffer.sampleRate + .4;
  return .5;
}

// Seven real "RO!" shouts cut from the owner's crowd recording: [start, length]
const SHOUTS = [[.0, .5], [1.14, .55], [2.3, .5], [3.36, .55], [4.38, .5], [5.38, .5], [6.34, .7]];

export class Sound {
  constructor() {
    this.songs = {}; this.muted = false; this.ctx = null;
    const C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 44100, 44100);
    const load = async (file) => C.decodeAudioData(await (await fetch('assets/' + file)).arrayBuffer());
    const song = async (id) => { const buffer = await load(id + '.mp3'); this.songs[id] = { buffer, from: findStart(buffer) }; };
    this.ready = { fjord: song('fjord'), stadium: song('stadium') };
    load('drum.wav').then((b) => { this.drum = b; }); load('choir.wav').then((b) => { this.choir = b; });
    load('ro-crowd.mp3').then((b) => { this.crowd = b; }).catch(() => { /* the drum still sounds without it */ });
  }
  unlock() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : .9; const limit = this.ctx.createDynamicsCompressor(); limit.threshold.value = -5; limit.ratio.value = 14; limit.attack.value = .002; limit.release.value = .12;
      this.master.connect(limit); limit.connect(this.ctx.destination);
      this.music = this.ctx.createGain(); this.music.connect(this.master);
    }
    return this.ctx.resume();
  }
  start(id, delay) {
    this.stop();
    const s = this.ctx.createBufferSource(); s.buffer = this.songs[id].buffer;
    this.music.gain.cancelScheduledValues(0); this.music.gain.value = .62;
    s.connect(this.music); this.zero = this.ctx.currentTime + delay; s.start(this.zero, this.songs[id].from); this.src = s;
    this.smooth = null;
  }
  stop(fade = .05) {
    if (!this.src) return;
    const t = this.ctx.currentTime; this.music.gain.setValueAtTime(this.music.gain.value, t); this.music.gain.linearRampToValueAtTime(0, t + fade);
    try { this.src.stop(t + fade + .02); } catch (e) { /* already ended */ }
    this.src = null;
  }
  // What the player is hearing right now. The audio clock moves in steps, so
  // glide between them with the display clock.
  time(now) {
    const c = this.ctx; if (!c) return -9;
    const real = c.currentTime - this.zero - (c.outputLatency || c.baseLatency || 0);
    if (c.state !== 'running') { this.smooth = null; return real; }
    if (!this.smooth) this.smooth = { t: real, n: now };
    const s = this.smooth; s.t += (now - s.n) / 1000; s.n = now;
    const d = real - s.t; s.t += Math.abs(d) > .08 ? d : d * .08;
    return s.t;
  }
  _shot(buffer, vol, rate = 1, off = 0, len) {
    if (!this.ctx || !buffer) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = this.ctx.currentTime;
    s.buffer = buffer; s.playbackRate.value = rate; s.connect(g); g.connect(this.master); g.gain.setValueAtTime(vol, t);
    if (len) { g.gain.setValueAtTime(vol, t + len * .7); g.gain.linearRampToValueAtTime(0, t + len); s.start(t, off, len * rate + .05); } else s.start(t);
  }
  stroke(kind, heat) {
    this._shot(this.drum, kind === 'stray' ? .25 : .55);
    if (kind === 'stray') return;
    const [o, l] = SHOUTS[(Math.random() * SHOUTS.length) | 0];
    this._shot(this.crowd, (kind === 'perfect' ? .62 : .36) + heat * .22, 1, o, l);
    if (heat > .5) { const [p, m] = SHOUTS[(Math.random() * SHOUTS.length) | 0]; this._shot(this.crowd, .34, .94, p, m); }
  }
  hold(on) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (on) {
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.choir; s.connect(g); g.connect(this.master);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.42, t + .12); s.start(t); this.long = [s, g];
    } else if (this.long) { const [s, g] = this.long; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .16); s.stop(t + .2); this.long = null; }
  }
  mute(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : .9; }
}
