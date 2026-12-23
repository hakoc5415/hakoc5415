// Build-time only: the instruments, played into an offline audio buffer.
import { SONGS } from '../src/song.js';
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
  return {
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

async function render(seconds, draw, level) {
  const C = new OfflineAudioContext(2, Math.ceil(seconds * SR), SR);
  const comp = C.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .16;
  const master = C.createGain(); master.gain.value = level;
  comp.connect(master); master.connect(C.destination);
  const ir = C.createBuffer(2, SR * 1.9, SR);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
  const rev = C.createConvolver(); rev.buffer = ir;
  const wet = C.createGain(); wet.gain.value = .22; rev.connect(wet); wet.connect(comp);
  draw(kit(C, comp, rev));
  return C.startRendering();
}
export const renderSong = (song) => render(song.end + 1, song.play, .8);
export const renderDrum = () => render(1.3, (k) => { k.taiko(0, .95, .82); k.clap(0, .16); }, 1);
export const renderChoir = () => render(4, (k) => k.choir(0, [73.4, 146.8, 220, 293.7], 3.6, .3), 1);

export { SONGS };
