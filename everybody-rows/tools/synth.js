// Build-time only: the instruments, played into an offline audio buffer.
import { SONGS } from './song.js';
const SR = 44100;
// ---------- instruments ----------
function kit(C, out, send) {
  const noise = C.createBuffer(1, SR, SR);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < SR; i++) nd[i] = Math.random() * 2 - 1;
  const env = (t, a, peak, d) => {
    const g = C.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
    g.connect(out);
    return g;
  };
  const sustain = (t, a, peak, d, r) => {
    const g = C.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, Math.max(t + a, t + d - r));
    g.gain.linearRampToValueAtTime(0, t + d + r);
    g.connect(out); g.connect(send);
    return g;
  };
  const osc = (type, f, t, end, to, det = 0) => {
    const o = C.createOscillator();
    o.type = type; o.frequency.value = f; o.detune.value = det;
    o.connect(to); o.start(t); o.stop(end);
    return o;
  };
  const hiss = (t, d, vol, type, f, q) => {
    const s = C.createBufferSource(), bq = C.createBiquadFilter();
    s.buffer = noise; bq.type = type; bq.frequency.value = f; bq.Q.value = q;
    const g = env(t, .002, vol, d);
    s.connect(bq); bq.connect(g); g.connect(send);
    s.start(t, Math.random() * .5, d + .05);
  };
  // a plucked string, worked out sample by sample (Karplus and Strong's way); drive > 0 sends it through an old amplifier
  const pluck = (t, f, d, vol, bright = .5, drive = 0, pan = 0, to = null) => {
    const n = Math.floor(SR * Math.min(d + .4, 3)), b = C.createBuffer(1, n, SR), x = b.getChannelData(0), N = SR / f, M = Math.floor(N), fr = N - M, q = new Float32Array(M + 2); let lp = 0; for (let i = 0; i < M + 2; i++) { lp += ((Math.random() * 2 - 1) - lp) * (.15 + .85 * bright); q[i] = lp; } let j = 0, prev = 0; const loss = .5 ** (1 / (f * (1.4 + 1.6 * bright) * .55)); for (let i = 0; i < n; i++) { const a = q[j], k = (j + 1) % (M + 1), c = q[k], v = (a * (1 - fr) + c * fr); const y = (v * (.5 + .5 * bright) + prev * (.5 - .5 * bright)) * loss; prev = v; q[j] = y; x[i] = v; j = k; }
    const s = C.createBufferSource(); s.buffer = b; const g = C.createGain(); g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + d); g.gain.exponentialRampToValueAtTime(.0005, t + d + .18); let o = s; if (drive) { const pre = C.createGain(), w = C.createWaveShaper(), l = C.createBiquadFilter(); pre.gain.value = drive; const cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const u = i / 511.5 - 1; cv[i] = Math.tanh(u * 3.2); } w.curve = cv; l.type = 'lowpass'; l.frequency.value = 3400; s.connect(pre); pre.connect(w); w.connect(l); o = l; } const p = C.createStereoPanner(); p.pan.value = pan; o.connect(g); g.connect(p); p.connect(to || out); if (!to) { const m = C.createGain(); m.gain.value = .6; p.connect(m); m.connect(send); } s.start(t); s.stop(t + d + .25);
  };
  const ping = (t, f, d, vol, to = out) => { const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + d); g.connect(to); g.connect(send); osc('sine', f, t, t + d + .02, g); };
  // ---------- what the north played. All of it lives between 200 and 4000 Hz, where a phone can sing
  const shape = (list) => { const i = C.createGain(), o = C.createGain(); let a = i; for (const [type, f, q, g] of list) { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = g; a.connect(b); a = b; } a.connect(o); return { i, o }; };
  let wood = null, box = null;
  const north = {
    // the lyre: gut strings over a small wooden body, plucked with the nails
    lyre(t, f, d, vol, pan = 0) { wood ||= (() => { const w = shape([['highpass', 170, .7, 0], ['peaking', 410, 2.2, 5], ['peaking', 930, 1.8, 4], ['peaking', 2300, 1, 4]]); w.o.connect(out); w.o.connect(send); return w; })(); pluck(t, f, d, vol, .62, 0, pan, wood.i); pluck(t + .004, f * 1.003, d, vol * .45, .8, 0, pan, wood.i); },
    // tagelharpa and Hardanger fiddle: a bow on horsehair or gut, a drone string always sounding along, a little rough, sliding into the note
    bow(t, f, d, vol, drone = 0, rough = .4) { box ||= (() => { const w = shape([['highpass', 230, .7, 0], ['peaking', 480, 2, 6], ['peaking', 1150, 2.2, 5], ['peaking', 2700, 1.4, 6], ['lowpass', 5200, .7, 0]]); w.o.connect(out); w.o.connect(send); return w; })(); const g = C.createGain(), a = Math.min(.09, d * .3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.linearRampToValueAtTime(vol * .82, t + d * .7); g.gain.linearRampToValueAtTime(0, t + d + .05); g.connect(box.i); const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .965, t); o.frequency.exponentialRampToValueAtTime(f, t + Math.min(.07, d * .25)); const v = C.createOscillator(), vg = C.createGain(); v.frequency.value = 5.1 + Math.random() * .8; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .006, t + d * .6); v.connect(vg); vg.connect(o.frequency); o.connect(g); for (const q of [o, v]) { q.start(t); q.stop(t + d + .08); } if (drone) { const m = C.createGain(); m.gain.value = .42; m.connect(g); osc('sawtooth', drone, t, t + d + .08, m, 4); } const n = C.createBufferSource(), nf = C.createBiquadFilter(), ng = C.createGain(); n.buffer = noise; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 2600; nf.Q.value = .8; ng.gain.value = .30 * rough; n.connect(nf); nf.connect(ng); ng.connect(g); n.start(t, Math.random() * .5); n.stop(t + d + .08); },
    // the willow flute: it has no holes, only the notes of nature's own scale, and a lot of breath
    willow(t, f, d, vol) { const g = sustain(t, .05, vol, d, .08), o = C.createOscillator(); o.frequency.setValueAtTime(f * .94, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); const v = C.createOscillator(), vg = C.createGain(); v.frequency.value = 4.6; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .009, t + d * .6); v.connect(vg); vg.connect(o.frequency); o.connect(g); for (const q of [o, v]) { q.start(t); q.stop(t + d + .12); } const m = C.createGain(); m.gain.value = .22; m.connect(g); osc('sine', f * 2, t, t + d + .12, m); const m3 = C.createGain(); m3.gain.value = .07; m3.connect(g); osc('sine', f * 3, t, t + d + .12, m3); const n = C.createBufferSource(), nf = C.createBiquadFilter(), ng = C.createGain(); n.buffer = noise; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = f * 1.5; nf.Q.value = 1.5; ng.gain.value = .22; n.connect(nf); nf.connect(ng); ng.connect(g); n.start(t, Math.random() * .5); n.stop(t + d + .12); },
    // the jaw harp, munnharpe: one twanging tongue of iron, and the mouth sings the tune with its hollow
    jaw(t, f, d, vol, to = 9) { const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(vol * .25, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d + .06); g.connect(out); g.connect(send); const src = C.createGain(); osc('sawtooth', f, t, t + d + .08, src); osc('square', f, t, t + d + .08, src, 3); for (const [k, q, v] of [[1, 14, 1.5], [.52, 7, .5]]) { const b = C.createBiquadFilter(), m = C.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f * to * k * .72, t); b.frequency.exponentialRampToValueAtTime(f * to * k, t + Math.min(.09, d * .4)); m.gain.value = v; src.connect(b); b.connect(m); m.connect(g); } },
    // a goat's horn, close and reedy, or a long lur from far over the water
    goat(t, f, d, vol, far = 0) { const w = shape([['bandpass', f * 2.6, .7, 0], ['peaking', 1300, 1.6, 6], ['lowpass', far ? 1700 : 3400, .7, 0]]), g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .07); g.gain.setValueAtTime(vol, Math.max(t + .07, t + d - .06)); g.gain.linearRampToValueAtTime(0, t + d + .10); w.o.connect(g); if (!far) g.connect(out); g.connect(send); const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .90, t); o.frequency.exponentialRampToValueAtTime(f, t + .10); o.connect(w.i); o.start(t); o.stop(t + d + .12); osc('square', f, t, t + d + .12, w.i, -5); },
    // a frame drum struck with the fingers, and bones rattling
    skin(t, vol, high = 1) { hiss(t, .05, vol * .8, 'bandpass', 620 * high, 1.6); const g = env(t, .002, vol, .15); const o = osc('sine', 235 * high, t, t + .3, g); o.frequency.setValueAtTime(260 * high, t); o.frequency.exponentialRampToValueAtTime(185 * high, t + .09); },
    bones(t, vol) { for (const d of [0, .021]) { hiss(t + d, .02, vol, 'bandpass', 2900, 4); hiss(t + d, .012, vol * .7, 'bandpass', 4300, 5); } },
  };
  return {
    pluck, ...north,
    snare(t, vol) { hiss(t, .16, vol, 'highpass', 1500, .5); hiss(t, .09, vol * .8, 'bandpass', 900, .8); const g = env(t, .001, vol * .8, .10); osc('triangle', 190, t, t + .15, g); },
    roll(t, d, vol) { for (let i = 0, n = Math.round(d * 22); i < n; i++) hiss(t + i / n * d, .05, vol * (.35 + .65 * i / n) * (i % 2 ? .8 : 1), 'highpass', 1700, .5); },
    kick(t, vol) { const g = env(t, .002, vol, .20), o = osc('sine', 120, t, t + .3, g); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(46, t + .07); },
    snap(t, vol) { hiss(t, .045, vol, 'bandpass', 2300, 2.2); hiss(t + .004, .09, vol * .3, 'bandpass', 1300, 1.4); },
    shaker(t, vol) { const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = 5200; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.exponentialRampToValueAtTime(.0005, t + .11); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .5, .14); },
    crash(t, vol, d = 1.6) { hiss(t, d, vol, 'highpass', 4200, .4); hiss(t, d * .5, vol * .5, 'bandpass', 7800, .7); },
    clank(t, vol) { for (const [f, v] of [[523, 1], [812, .7], [1290, .6], [2110, .4]]) ping(t, f, .32, vol * v * .3); hiss(t, .03, vol * .5, 'highpass', 3000, .7); },
    ep(t, f, d, vol) { const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(vol * .32, t + Math.min(d, .5)); g.gain.exponentialRampToValueAtTime(.0004, t + d + .25); g.connect(out); const w = C.createGain(); w.gain.value = .5; g.connect(w); w.connect(send); const c = C.createOscillator(), m = C.createOscillator(), mg = C.createGain(); c.frequency.value = f; m.frequency.value = f * 14; mg.gain.setValueAtTime(f * 1.4, t); mg.gain.exponentialRampToValueAtTime(f * .01, t + .18); m.connect(mg); mg.connect(c.frequency); c.connect(g); const m2 = C.createOscillator(), g2 = C.createGain(); m2.frequency.value = f; g2.gain.setValueAtTime(f * .9, t); g2.gain.exponentialRampToValueAtTime(f * .12, t + .5); m2.connect(g2); g2.connect(c.frequency); for (const o of [c, m, m2]) { o.start(t); o.stop(t + d + .3); } },
    bell(t, f, d, vol) { for (const [r, v, l] of [[1, 1, 1], [2.756, .5, .55], [5.404, .28, .3], [8.93, .12, .16]]) if (f * r < 15000) ping(t, f * r, d * l, vol * v); },
    organ(t, fs, d, vol) { const g = sustain(t, .012, vol, d, .03); for (const f of fs) for (const [r, v] of [[.5, .7], [1, 1], [1.5, .5], [2, .6], [3, .35], [4, .3]]) { const m = C.createGain(); m.gain.value = v * .3; m.connect(g); osc('sine', f * r, t, t + d + .06, m, (r * 3) % 5 - 2); } },
    pad(t, fs, d, vol) { const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .8; lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(1700, t + d * .55); lp.frequency.linearRampToValueAtTime(500, t + d); lp.connect(sustain(t, Math.min(1.1, d * .35), vol, d, Math.min(.9, d * .3))); for (const f of fs) for (const c of [-11, 3, 12]) osc('sawtooth', f, t, t + d + 1, lp, c); },
    flute(t, f, d, vol) { const g = sustain(t, .035, vol, d, .05), o = osc('sine', f, t, t + d + .1, g), m = C.createGain(); m.gain.value = .16; m.connect(g); osc('sine', f * 2, t, t + d + .1, m); const v = C.createOscillator(), vg = C.createGain(); v.frequency.value = 5.2; vg.gain.value = f * .006; v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(t + d + .1); hiss(t, .05, vol * .25, 'bandpass', f * 2, 2); },
    brass(t, f, d, vol) { const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.1; lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(f * 7 + 700, t + .05); lp.frequency.linearRampToValueAtTime(f * 4 + 300, t + d); lp.connect(sustain(t, .018, vol, d, .04)); for (const c of [-6, 0, 7]) osc('sawtooth', f, t, t + d + .1, lp, c); },
    throat(t, f, d, vol) { const g = sustain(t, .25, vol, d, .3); for (const [a, b, q, v] of [[320, 420, 6, 1], [900, 1500, 14, .5], [2300, 2600, 10, .12]]) { const bp = C.createBiquadFilter(), m = C.createGain(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(a, t); bp.frequency.linearRampToValueAtTime(b, t + d * .5); bp.frequency.linearRampToValueAtTime(a, t + d); m.gain.value = v * 2.2; bp.connect(m); m.connect(g); for (const c of [-6, 5]) osc('sawtooth', f, t, t + d + .35, bp, c); } },
    taiko(t, vol, p) {
      const g = env(t, .003, vol, .42 / Math.sqrt(p)); g.connect(send);
      const o = osc('sine', 150 * p, t, t + .7, g);
      o.frequency.setValueAtTime(150 * p, t);
      o.frequency.exponentialRampToValueAtTime(54 * p, t + .11);
      hiss(t, .06, vol * .6, 'lowpass', 1100 * p, .7);
    },
    tick(t, vol) { hiss(t, .035, vol, 'highpass', 6500, .7); },
    clap(t, vol) { for (const d of [0, .012, .026]) hiss(t + d, d ? .13 : .02, vol, 'bandpass', 1500, 1.1); },
    bass(t, f, d, vol) {
      const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      lp.connect(sustain(t, .01, vol, d, .04)); osc('sawtooth', f, t, t + d + .1, lp); osc('triangle', f, t, t + d + .1, lp);
    },
    horn(t, f, d, vol) {
      const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.4;
      lp.frequency.setValueAtTime(350, t); lp.frequency.linearRampToValueAtTime(1500, t + .09); lp.frequency.linearRampToValueAtTime(850, t + d);
      lp.connect(sustain(t, .045, vol * .55, d, .07));
      for (const c of [-7, 6]) osc('sawtooth', f, t, t + d + .1, lp, c);
      osc('square', f / 2, t, t + d + .1, lp);
    },
    fiddle(t, f, d, vol) {
      const bp = C.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 2400; bp.gain.value = 7;
      const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 320;
      bp.connect(hp); hp.connect(sustain(t, .03, vol * .6, d, .05));
      const o = osc('sawtooth', f, t, t + d + .1, bp);
      const v = C.createOscillator(), vg = C.createGain();
      v.frequency.value = 5.6; vg.gain.value = f * .007; v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(t + d + .1);
    },
    choir(t, fs, d, vol) {
      const g = sustain(t, Math.min(.18, d * .3), vol, d, .2);
      for (const [cf, q, a] of [[430, 4, 1], [780, 6, .7], [2500, 9, .14]]) {
        const bp = C.createBiquadFilter(), m = C.createGain();
        bp.type = 'bandpass'; bp.frequency.value = cf; bp.Q.value = q; m.gain.value = a * 1.6; bp.connect(m); m.connect(g);
        for (const f of fs) for (const c of [-9, 8]) osc('sawtooth', f, t, t + d + .25, bp, c);
      }
    },
  };
}

async function render(seconds, draw, level, room = 1.9, wetness = .22) {
  const C = new OfflineAudioContext(2, Math.ceil(seconds * SR), SR);
  const comp = C.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .16;
  const master = C.createGain(); master.gain.value = level;
  comp.connect(master); master.connect(C.destination);
  const ir = C.createBuffer(2, Math.round(SR * room), SR);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
  const rev = C.createConvolver(); rev.buffer = ir;
  const wet = C.createGain(); wet.gain.value = wetness; rev.connect(wet); wet.connect(comp);
  draw(kit(C, comp, rev));
  return C.startRendering();
}
export const renderSong = (song) => render(song.end + 1, song.play, .8, song.room, song.wet);
export const renderDrum = () => render(1.3, (k) => { k.taiko(0, .95, .82); k.clap(0, .16); }, 1);
export const renderChoir = () => render(4, (k) => k.choir(0, [73.4, 146.8, 220, 293.7], 3.6, .3), 1);

export { SONGS };
