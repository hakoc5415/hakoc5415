// Makes assets/ro.wav: the RO as Norwegians say it, close to a long u: "ruu", with a tap of the tongue for the R.
// In front are real fans, from the recording of the first game (www/assets/ro.mp3, twelve clean ROs): noise taken out, the slow start of a big
// crowd pulled together, several of them on top of each other, and brought closer. Under them a few men worked out from scratch (vocal cords,
// throat, mouth), on the same note and with the same tone colours, which were measured in that recording; they make the R clear.
// Seven short ones, a giant one, a long one that can be held, and seven of the fans alone for the crowd behind.
// node tools/ro.mjs      needs ffmpeg. Prints where each one begins and how long it is, for src/sound.js. SET='{"men":0}' tries other values
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const P = { men: .35, near: 5, lead: 1.4, edge: 2.2, bands: [3080, 4550, 5600], pitch: 196, F: [405, 1120, 2310, 3080, 4550], R: [330, 1250, 1750], close: 1, squeeze: .42, lift: 8, ...JSON.parse(process.env.SET || '{}') };
const SR = 44100, OS = 2, FS = SR * OS, TAU = Math.PI * 2;
let seed = 77; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd() * .999999)) * Math.cos(TAU * rnd()), mix = (a, b, k) => a + (b - a) * k, step = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const pole = (f, bw) => { const r = Math.exp(-Math.PI * bw / FS), c = 2 * r * Math.cos(TAU * f / FS); return [1 - c + r * r, c, -r * r]; };
// one man. len: how long he shouts, f0: how high, size: of his throat, rough: how hoarse
function man({ len, f0, size, rough }) {
  const N = Math.ceil((len + .10) * FS), out = new Float32Array(Math.ceil(N / OS)), long = len > .8, F = Array.from({ length: 6 }, () => [0, 0]), E = [[0, 0], [0, 0], [0, 0]], EC = P.bands.map((f, k) => pole(f * size, [260, 320, 420][k]));
  const slip = (rnd() - .5) * .006, taps = [[.034 + slip, .93], [.068 + slip * 1.4, .75 + rnd() * .14]], vib = 5 + rnd() * 1.5; let C = [], ph = 0, odd = 0, drift = 0, amp = 1, f = f0 * .78, lastX = 0, lastY = 0, d1 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / FS, u = t / len, v = step(t, .078, .125);   // v: from the R to the O
    if (i % 32 === 0) C = [[mix(P.R[0], P.F[0], v) - 30 * step(u, .7, 1.05), 75], [mix(P.R[1], P.F[1], v) - 80 * step(u, .5, 1), 120], [mix(P.R[2], P.F[2], v), 170], [mix(2800, P.F[3], v), 230], [P.F[4], 300], [5600, 420]].map(([a, b]) => pole(a * size, b * size));
    ph += f / FS; if (ph >= 1) { ph -= 1; odd ^= 1; drift = drift * .92 + gauss() * .006; const per = 1 + drift + gauss() * (.006 + .012 * rough); f = f0 * mix(.90, 1, step(t, 0, .10)) * (1 + .05 * Math.sin(Math.PI * Math.min(1, u))) * (1 - .10 * step(u, .6, 1.05)) * per * (long ? 1 + .012 * Math.sin(TAU * vib * t) : 1); amp = (1 + gauss() * (.05 + .10 * rough)) * (odd ? 1 - .42 * rough : 1); }
    // the vocal cords open slowly and slam shut; some breath goes with it
    const te = .46, g = ph < te ? Math.sin(Math.PI * ph / .36) * Math.exp(2.2 * (ph - te)) * .62 : -Math.exp(-(ph - te) / .012), breath = (rnd() * 2 - 1) * (.020 + .075 * rough * (ph < te ? 1 : .3)) * (.6 + .4 * v);
    // loud at once, two taps of the tongue, then the full voice, then he lets go
    let a = step(t, 0, .010) * mix(.96, 1, v) * (1 - step(u, long ? .90 : .66, 1.06)); for (const [at, deep] of taps) a *= 1 - deep * Math.exp(-(((t - at) / .0085) ** 2));
    const x = (g * amp + breath) * a, cord = g * amp * a; let y = x, ring = 0; for (let k = 0; k < 6; k++) { const q = F[k], w = C[k][0] * y + C[k][1] * q[0] + C[k][2] * q[1]; q[1] = q[0]; q[0] = w; y = w; }
    // the bright edge a voice has when somebody shouts right beside you
    for (let k = 0; k < 3; k++) { const q = E[k], w = EC[k][0] * (cord - lastX) + EC[k][1] * q[0] + EC[k][2] * q[1]; q[1] = q[0]; q[0] = w; ring += w * [.8, 1, .7][k]; } lastX = cord; y += ring * P.edge * .12 * v;
    const z = y + 1.1 * (y - lastY); lastY = y; if (i % OS === 0) out[i / OS] = (z + d1) / 2; d1 = z;
  }
  let m = 0; for (const s of out) m = Math.max(m, Math.abs(s)); return out.map((s) => s / m);
}
const eq = (type, f, q, dB = 0) => { const w = TAU * f / SR, c = Math.cos(w), al = Math.sin(w) / 2 / q, A = 10 ** (dB / 40), [b0, b1, b2, a0, a1, a2] = type === 'hp' ? [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + al, -2 * c, 1 - al] : [1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A]; return (x) => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }; };
const ff = (args, input) => execFileSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 1e9 }), floats = (b) => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
// ---------- the real ones: where each RO of the recording begins and how long it lasts
const fans = floats(ff(['-i', fileURLToPath(new URL('../../www/assets/ro.mp3', import.meta.url)), '-ac', '1', '-ar', String(SR), '-af', 'highpass=f=160,afftdn=nr=16:nf=-42:tn=1', '-f', 'f32le', '-']));
const REAL = [[1.98, .76], [3.27, .81], [4.69, .73], [5.85, .74], [7.14, .64], [8.31, .59], [9.47, .55], [10.45, .67], [11.54, .56], [12.5, .61], [13.55, .71]];
const level = (x, a, b) => { let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return Math.sqrt(e / (b - a)); };
// a crowd takes its time to come together. Its first moments are played faster, in small overlapping pieces that are laid where they fit best
function squeeze(x, from, to) { const G = Math.round(.022 * SR), H = G >> 1, A = Math.round(from * SR), B = Math.round(to * SR), out = new Float32Array(x.length - A + B), W = Float32Array.from({ length: G }, (_, i) => .5 - .5 * Math.cos(TAU * i / G)); let last = 0; for (let o = 0; o < B; o += H) { const want = Math.round(o / B * A); let best = want; if (o) { let top = -1e9; for (let s = -220; s <= 220; s += 4) { const c = Math.max(0, want + s); let e = 0; for (let i = 0; i < H; i += 3) e += x[c + i] * x[last + H + i]; if (e > top) { top = e; best = c; } } } for (let i = 0; i < G && o + i < out.length; i++) out[o + i] += x[best + i] * (o ? W[i] : i < H ? 1 : W[i]); last = best; } const edge = Math.min(H, 400); for (let i = B; i < out.length; i++) { const k = Math.min(1, (i - B) / edge); out[i] = out[i] * (1 - k) + x[A + i - B] * k; } return out; }
// one RO of the recording, rate: a little higher or lower
function real(k, rate = 1) { const [t, l] = REAL[k % REAL.length], a = Math.round((t - .012) * SR), n = Math.round((l + .20) * SR), x = fans.slice(a, a + n), y = squeeze(x, .15, .15 * P.squeeze), m = level(y, Math.round(.10 * SR), Math.round(.30 * SR)), out = new Float32Array(Math.floor(y.length / rate)), end = (l - .15 + .15 * P.squeeze) / rate; for (let i = 0; i < out.length; i++) { const p = i * rate, j = Math.floor(p), s = (y[j] || 0) + ((y[j + 1] || 0) - (y[j] || 0)) * (p - j), u = i / SR; out[i] = s / m * .2 * Math.min(1, u / .006) * 10 ** (P.lift / 20 * (1 - step(u, .02, .09))) * (1 - step(u, end - .05, end + .14)); } return out; }
// a vowel that goes on: short pieces out of the middle of many ROs, melting into each other
function hold(len) { const out = new Float32Array(Math.round((len + .3) * SR)), G = Math.round(.17 * SR), H = G >> 1; for (let o = 0, q = 0; o + G < (len + .1) * SR; o += H, q++) { const [t, l] = REAL[[5, 6, 7, 8, 9, 4][Math.floor(rnd() * 6)]], a = Math.round((t + .17 + rnd() * (l - .17 - .36)) * SR), m = level(fans, a, a + G); for (let i = 0; i < G; i++) out[o + i] += fans[a + i] / m * .2 * (.5 - .5 * Math.cos(TAU * i / G)) * (q ? 1 : 1); } return out; }
const add = (y, x, g, at = 0) => { const D = Math.round(at * SR); for (let i = 0; i < x.length && i + D < y.length; i++) y[i + D] += x[i] * g; };
// closer: less boom, more of what a voice has at two arm's lengths
const close = (x) => eq('pk', 3600, .8, 7 * P.close)(eq('pk', 2300, .9, 1.5 * P.close)(eq('hp', 170, .7)(x)));
const finish = (y, len, loud = .30) => { const g = loud / level(y, Math.round(.09 * SR), Math.round(Math.min(len, .4) * SR)), n = y.length; return y.map((s, i) => Math.tanh(s * g * 1.1) * .94 * Math.min(1, (n - i) / 1500)); };
function men(len, near) { const n = Math.ceil((len + .3) * SR), y = new Float32Array(n); for (let i = 0; i < near; i++) add(y, man({ len: len * (.95 + rnd() * .12), f0: P.pitch * 2 ** (gauss() * .045), size: .94 + rnd() * .12, rough: .25 + rnd() * .55 }), i ? [.8, .75, .65, .6, .55][(i - 1) % 5] : P.lead, i ? .001 + rnd() * .009 : 0); const m = level(y, Math.round(.10 * SR), Math.round(.28 * SR)); return y.map((s) => s / m * .2); }
const short = (k, m = P.men) => { const y = new Float32Array(Math.round(.80 * SR)); add(y, real(k + 4), 1); add(y, real(k + 7, .965), .75, .005); add(y, real(k + 1, 1.04), .55, .010); const c = close(y); if (m) add(c, men(.42, P.near), m * 1.6); return finish(c, .42); };
const longer = (len, m) => { const y = new Float32Array(Math.round((len + .35) * SR)), h = hold(len), rise = (t) => step(t, .12, .24) * (1 - step(t, len - .22, len + .20)); for (const [k, r, g, d] of [[5, 1, 1, 0], [8, .97, .8, .006], [4, 1.03, .7, .011], [9, 1, .6, .016]]) { const x = real(k, r).map((s, i) => s * (1 - step(i / SR, .22, .40))); add(y, x, g, d); } for (let i = 0; i < y.length; i++) y[i] += (h[i] || 0) * 1.5 * rise(i / SR); const c = close(y); if (m) add(c, men(len, P.near + 2), m * 1.6); return finish(c, len, .32); };
const back = (k) => { const y = new Float32Array(Math.round(.78 * SR)); add(y, real(k + 2, .98 + .01 * (k % 4)), 1); return finish(eq('pk', 2300, .9, 3)(y), .42, .26); };
const list = [], all = [], put = (p) => { list.push([+(all.length / SR).toFixed(3), +(p.length / SR).toFixed(3)]); for (const s of p) all.push(s); for (let i = 0; i < SR / 20; i++) all.push(0); };
for (let k = 0; k < 7; k++) put(short(k)); put(longer(1.15, P.men * .8)); put(longer(2.1, P.men * .7)); for (let k = 0; k < 7; k++) put(back(k));
ff(['-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-ar', '32000', '-c:a', 'pcm_s16le', fileURLToPath(new URL('../assets/ro.wav', import.meta.url))], Buffer.from(Float32Array.from(all).buffer)); console.log(JSON.stringify(list));
