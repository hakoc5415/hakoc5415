// Chapter 2. The biggest escalator in New York is broken. Sit down on it, row, and it climbs floor by floor to the roof.
import * as THREE from 'three';
import { LIGHT, loadTexture } from '../light.js';
import { Sets } from '../set.js';
import { Sky } from './sea.js';
import { Matte } from '../matte.js';
import { glass, signs, label } from '../glass.js';
import { G, add, remove, drummer, rings, confetti, person, seeded, phase, toShip, rnd, lerp, clamp, smooth, bump, setLight } from '../stage.js';
const V1 = new THREE.Vector3(), RUN = .40, RISE = .2309, K = RISE / RUN, LANE = 1.92, L = 9, H = 6, EDGE = 4.4, END = 60, TOP = 76, BASE = -.75, FLOORS = 7;
const NAMES = ['BIG APPLE\nBOOKS', 'SNEAKER\nHARBOR', 'TOYS & CO', 'FIFTH AVE\nCOATS', 'BAGELS', 'LIBERTY\nOPTICS', 'BROOKLYN\nDENIM', 'HOT PRETZEL', 'YELLOW CAB\nTOYS', 'HUDSON\nCOFFEE', 'SPORTS HALL', 'CENTRAL\nPARKA'], KIND = { a: [3, 6, 11, 5], b: [2, 8], c: [0, 9, 4, 7], d: [1, 10] };
export class Mall {
  meet = { turn: [.30, -.14], far: [1.62, 1.30], up: .30, fov: 47 };   // between the handrails
  static async load() {
    const c = new Mall(), B = G.base; c.id = 'mall'; [c.sets, c.sky, c.env, c.nyc] = await Promise.all([Sets.load(B, { a: 'mall/mall_a', b: 'mall/mall_b', c: 'mall/mall_c', d: 'mall/mall_d', steps: 'mall/steps', rails: 'mall/rails', landing: 'mall/landing', roof: 'mall/roof' }), Sky.load(B, 'ocean'), loadTexture(B + 'mall/env.webp', false, { wrapS: THREE.RepeatWrapping }), Matte.load(B, 'sea/nyc')]);
    c.glass = glass(260); const cross = (x, w, h) => { const s = w / 8; x.fillStyle = '#fbfaf7'; x.fillRect(w * .30, 0, s * 1.5, h); x.fillRect(0, h * .42, w, s * 1.5); x.fillStyle = '#00205b'; x.fillRect(w * .30 + s * .38, 0, s * .75, h); x.fillRect(0, h * .42 + s * .38, w, s * .75); };
    c.signs = await signs(120, 4, 4, 512, 256, [...NAMES.map((n, i) => label(['#16181d', '#0d2a56', '#d8242f', '#101114', '#7a3b12', '#1d5a4c', '#223a66', '#b8421c', '#f0b01e', '#17392b', '#c8102e', '#e9e6df'][i], i === 8 ? '#17181c' : i === 11 ? '#1b1f2a' : '#fdfbf5', n, n.includes('\n') ? .36 : .46)), (x, w, h) => { x.fillStyle = '#ba0c2f'; x.fillRect(0, 0, w, h); cross(x, w, h); }, label('#c8102e', '#fbfaf7', 'RO!', .8), label('#00205b', '#fbfaf7', 'WELCOME TO\nNEW YORK', .34), label('#f0b01e', '#17181c', 'OUT OF\nORDER', .40)]); return c;
  }
  enter() {
    const s = G.scene; s.add(this.sky.mesh, this.nyc.mesh); this.nyc.u.uAir.value = .055; this.nyc.u.uTone.value.setRGB(.95, 1.15, 1.45); this.own = []; this.P = {}; for (const k of 'abcd') { const n = add(this.sets.pool(k, 14), 1), f = add(this.sets.pool(k, 44, {}, true), 1); this.own.push(n, f); this.P[k] = (x, y, z, yaw, sx, w) => (z > -20 && y < 14 && n.n < 14 ? n : f).put(x, y, z, yaw, sx, 1, 0, w); } for (const [k, m] of [['steps', 12], ['rails', 6], ['landing', 1], ['roof', 12]]) { const p = add(this.sets.pool(k, m), 1); this.own.push(p); this.P[k] = p; } this.own.push(add(this.glass), add(this.signs)); this.tone = 0; this.light(0); this.r = this.v = 0; this.seen = 0; this.sparks = 0;
  }
  light(k) { const a = (p, q) => p.map((v, i) => lerp(v, q[i], k)), sun = this.sky.sun(); setLight({ uSunDir: a([.30, .86, .42], sun), uSun: a([2.7, 2.55, 2.3], [5.4, 4.7, 3.7]), uSky: a([.62, .66, .74], [.62, .80, 1.12]), uGround: a([.30, .26, .22], [.34, .30, .27]), uFill: a([.34, .31, .28], [.42, .40, .40]), uFogC: a([.80, .78, .76], [.72, .82, .95]), uFogK: .0042, uFogE: 1.5, uFogSky: 0, uEnv: this.env, uEnvMax: 16 }); }
  leave() { for (const p of this.own) remove(p); G.scene.remove(this.sky.mesh, this.nyc.mesh); }
  drop() { this.sets.drop(); this.sky.drop(); this.env.dispose(); this.nyc.drop(); this.signs.tex.dispose(); }
  wet = false; pace = 0; wind = .04; air = 'mall'; hits = { ro: ['metal', .30, .8] };
  people() { return 90; }
  drum() {}
  pulled(e) { this.jolt = 1; const n = e.perfect ? 16 : 8; for (let i = 0; i < n; i++) { const l = (i % 6), s = l % 2 ? 1 : -1, x = (Math.floor(l / 2) - 1) * LANE + s * .74, z = .8 - Math.random() * 9; G.sparks.add({ x, y: -z * K + .15, z, vx: -s * Math.random() * 1.6, vy: 1.2 + Math.random() * 2.4, vz: 1 + Math.random() * 3, g: 9, life: .35 + Math.random() * .4, size: .035 + Math.random() * .03, grow: -.5, k: 0, c: [6, 3.2, 1.1], a: 1, stay: true }); } }
  big() { this.jolt = 2; for (const s of [-1, 1]) confetti(38, s * 4, 7, -5, 2.5, 7, 22, undefined, true); }
  draw(dt) {
    const { t, run, w } = G, menu = G.mode === 'menu', mine = w && w.ch === 1, top = mine && w.last && G.B > w.big && G.since < 20 ? 1 : 0, want = menu ? 6 + 3 * Math.sin(t * .05) : mine ? run.frac * END + (top ? 9 : 0) : END; this.v = lerp(this.v, (want - this.r) * 2.6, 1 - Math.exp(-dt * 9)); if (menu) { this.r = want; } else this.r = Math.max(0, this.r + this.v * dt); this.jolt = (this.jolt || 0) * Math.exp(-dt * 6);
    const r = this.r, up = r * K, { P } = this, z0 = (s) => r - s, y0 = (h) => BASE + h - up, high = clamp((r - 44) / 14); this.light(high); this.top = high;
    // the building goes by
    const b0 = Math.max(-2, Math.floor((r - 16) / L)), b1 = Math.min(Math.floor(TOP / L) - 1, Math.ceil((r + 78) / L)); for (let b = b0; b <= b1; b++) { const z = z0(b * L + L / 2 - 2); for (let k = 0; k < FLOORS; k++) { const y = y0(k * H); if (y < -15 || y > 30 || z > 10) continue; for (const s of [-1, 1]) { const i = b * 7 + k * 5 + (s > 0 ? 3 : 0), kind = 'abcd'[Math.floor(rnd(i * 1.7) * 4)], day = -.42 + .03 * k; P[kind](s * EDGE, y, z, 0, s, day); const nm = KIND[kind], cell = nm[Math.floor(rnd(i * 3.1) * nm.length)]; if (z < 0 && z > -72 && Math.abs(y) < 26) this.signs.put(s * (EDGE + 4.92), y + 3.55, z, -s * Math.PI / 2, 3.4, 1.7, 0, 0, cell, .95, 1, 0);
          if (z < 6 && z > -46) this.glass.put(s * (EDGE + .06), y + .03, z, s * Math.PI / 2, L, 1.03); if (z < 2 && z > -58) this.fans(s, y, z, i, k); } } }
    for (let b = b0; b <= b1; b++) { const z = z0(b * L + L / 2 - 2); if (z < 12) if (b * L + L < TOP - 6) P.roof.put(0, y0(FLOORS * H + .6), z, 0, 1, 1, 0, -.35); }
    P.landing.put(0, y0(TOP * K + .75) - .0, z0(TOP), 0, 1, 1, 0, -.1);
    { const z = z0(TOP) - .3, hh = TOP * K; for (let i = 0; i < 6; i++) { const y = y0(i * 7.3); if (y > -20 && y < 40) for (const s of [-1, 1]) this.signs.put(s * 3.7, y, z, 0, 2.6, Math.min(7.2, hh - i * 7.3), 0, 0, 12, .30, 0, 0); } }
    // our three escalators. The steps ride with us, the sides stand still
    for (let i = -1; i < 9; i++) { const y = i * 8 * RUN; if (y < TOP - r) P.steps.put(0, y * K, -y, 0, 1, 1, 0, -.12); } { const m = 20 * RUN, o = r % m; for (let i = -1; i < 4; i++) { const y = i * m - o; if (y < TOP - r - 2) P.rails.put(0, y * K, -y, 0, 1, 1, 0, -.25); } for (let i = -1; i < 14; i++) { const len = 2, y = i * len - r % len; if (y > TOP - r) continue; for (let l = -1; l < 2; l++) for (const s of [-1, 1]) this.glass.put(l * LANE + s * .80, (y + len / 2) * K + .2, -(y + len / 2), Math.PI / 2, len - .03, .78, K, 1); } }
    // the crew: two by two on every escalator, feet two steps down
    const lurch = -.05 * this.jolt; for (let j = 0; j < 14; j++) for (let l = -1; l < 2; l++) for (const s of [-1, 1]) { const i = 6 + j * 3, y = i * RUN + .27, q = person(j * 7 + (l + 1) * 2 + (s > 0 ? 1 : 0) + 11), x = l * LANE + s * .335, z = -y + lurch, side = x < 0 ? 'L' : 'R', ph = phase(q, side, j * .008); if (y + r > TOP + 14) continue; let m = G.roar * (.8 + .2 * q.ph), C = 'roar', tC = G.beat * .5 + q.ph * .3; if (G.mode === 'over') { m = smooth(G.overT * 1.2 - q.lag * .6) * .55; tC = .75; } const flat = y + r > TOP ? (y + r - TOP) * K : 0; G.folk[q.kind](x, i * RISE - .27 - flat, z, Math.PI + (q.ph - .5) * .1, 'row', toShip(ph) + (ph === 0 ? .004 * Math.sin(t * 2 + q.ph * 6) : 0), C, tC, m, 0, q.scale, j > 3 ? q.jersey : 0, q.skin, q.seed); G.decals.put(0, x, i * RISE + .01, z, .8, .5, .7); }
    drummer(0, 1 * RISE + .0, -.05, 0, true); G.rings.length = 0;
  }
  // people at the balustrades: shoppers who stop, wave and cheer more and more
  fans(s, y, z, i, k) { const n = 2 + Math.floor(5 * smooth(.25 + G.run.frac * .9)); for (let j = 0; j < n; j++) { const q = person(i * 13 + j * 7 + 60), zz = z - L / 2 + L * ((j + .5 + (rnd(i * 3 + j) - .5) * .7) / n), a = s > 0 ? Math.PI / 2 : -Math.PI / 2, lively = rnd(i + j * 3.3); G.folk[q.kind](s * (EDGE + .52), y + .01, zz, a + .55 * s * (lively - .5), lively < .45 ? 'wave' : 'cheer', G.t * (.5 + .25 * lively) + q.ph, 'ready', G.t * .4, G.hush ? .6 : .1, 0, q.scale, rnd(i * 7 + j) < .55 ? 2 + Math.floor(rnd(i * 11 + j) * 5) : q.jersey, q.skin, q.seed); } }
  view(f) {
    const { tall } = G, e = f.eye, l = f.look; let fov = tall ? 62 : 46, quick = 3; e.set(tall ? .5 : 1.2, tall ? 3.9 : 3.3, tall ? 4.9 : 4.6); l.set(0, tall ? 3.0 : 2.9, -8);
    if (G.mode === 'menu') { e.set(tall ? 2.0 : 2.6, 2.5 + .1 * Math.sin(G.t * .3), 3.4); l.set(tall ? -.6 : 1.2, tall ? -.2 : 2.2, -7); return { fov, quick: 30 }; }
    if (f.intro < 1) { const k = 1 - smooth(f.intro * 1.1 - .1); e.x += k * 1.2; e.y += k * .2 - k * 2.0; e.z += k * 2.2; l.y += k * 8.0; if (f.intro < .06) quick = 60; }
    if (G.hush) { e.lerp(V1.set(.9, 2.3, 3.3), .85); l.lerp(V1.set(0, 2.6, -5), .85); quick = 1.6; }
    if (G.since < 2.6) { const u = bump(G.since, 0, .5, 1.7, 2.6); e.y += u * 2.4; e.z += u * 1.6; l.y += u * (1.2 + 2 * this.top); quick = 4.5; }
    if (G.mode === 'over') { e.set(1.7, 2.3, 4.0); l.set(tall ? 0 : 1.6, 1.0, -4); quick = 1.8; } return { fov, quick };
  }
}
