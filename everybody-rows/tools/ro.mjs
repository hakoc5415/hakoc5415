// Makes assets/ro.wav: a few men right beside you shouting RO, with a rolling R and an open O. Worked out from scratch: vocal cords, throat, mouth.
// Seven short ones, a giant one and a long one that can be held. The real fans (assets/ro-crowd.mp3) come in behind them in the game itself, just
// after the R: mixed into one recording they swallow it.
// node tools/ro.mjs      needs ffmpeg. Prints where each shout begins and how long it is, for src/sound.js. SET='{"edge":1}' tries other values
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const P = { near: 5, lead: 1.5, edge: 3, bands: [3500, 4500, 5800], wall: 1, low: -5, high: 4, ...JSON.parse(process.env.SET || '{}') };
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
    if (i % 32 === 0) C = [[mix(330, 540, v) - 70 * step(u, .7, 1.05), 85], [mix(1180, 890, v) - 90 * step(u, .5, 1), 105], [mix(1560, 2500, v), 170], [mix(2900, 3300, v), 230], [3950, 300], [4900, 420]].map(([a, b]) => pole(a * size, b * size));
    ph += f / FS; if (ph >= 1) { ph -= 1; odd ^= 1; drift = drift * .92 + gauss() * .006; const per = 1 + drift + gauss() * (.006 + .012 * rough); f = f0 * mix(.78, 1, step(t, 0, .10)) * (1 + .05 * Math.sin(Math.PI * Math.min(1, u))) * (1 - .16 * step(u, .55, 1.05)) * per * (long ? 1 + .012 * Math.sin(TAU * vib * t) : 1); amp = (1 + gauss() * (.05 + .10 * rough)) * (odd ? 1 - .42 * rough : 1); }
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
// the men beside you: one leads, the others are a hair behind; and the wall of a street or a stand answers
function gang({ len, near = P.near }) {
  const n = Math.ceil((len + .30) * SR), y = new Float32Array(n); for (let i = 0; i < near; i++) { const m = man({ len: len * (.95 + rnd() * .12), f0: 180 * 2 ** ((rnd() * 2 - 1) * .36), size: .90 + rnd() * .20, rough: .25 + rnd() * .6 }), at = i ? Math.round((.001 + rnd() * .009) * SR) : 0, g = i ? [.8, .75, .65, .6, .55][(i - 1) % 5] : P.lead; for (let j = 0; j < m.length && j + at < n; j++) y[j + at] += m[j] * g; }
  const z = y.slice(); for (const [d, g] of [[.011, .20], [.019, .16], [.031, .13], [.047, .10], [.071, .075], [.103, .05]]) { const D = Math.round(d * SR); for (let j = D; j < n; j++) z[j] += y[j - D] * g * P.wall; }
  const q = eq('pk', 3900, .8, P.high)(eq('pk', 420, .8, P.low)(eq('hp', 150, .7)(z))); let rms = 0; const M = Math.round(len * .7 * SR); for (let j = 0; j < M; j++) rms += q[j] ** 2; const G = .36 / Math.sqrt(rms / M); return q.map((s, j) => Math.tanh(s * G * 1.15) * .92 * Math.min(1, (n - j) / 2000));
}
const clips = [...Array.from({ length: 7 }, (_, k) => ({ len: .40 + .03 * (k % 3) })), { len: 1.15, near: P.near + 3 }, { len: 3.1, near: P.near + 1 }], all = [], list = [];
for (const c of clips) { const p = gang(c); list.push([+(all.length / SR).toFixed(3), +(p.length / SR).toFixed(3)]); for (const s of p) all.push(s); for (let i = 0; i < SR / 20; i++) all.push(0); }
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-ar', '32000', '-c:a', 'pcm_s16le', fileURLToPath(new URL('../assets/ro.wav', import.meta.url))], { input: Buffer.from(Float32Array.from(all).buffer) }); console.log(JSON.stringify(list));
