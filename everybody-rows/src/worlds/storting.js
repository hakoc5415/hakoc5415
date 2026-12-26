// Chapter 4. The parliament votes: shall the whole country get the day off? The gavel falls, güm, güm, and one by one 169 members give in.
import * as THREE from 'three';
import { loadTexture, breathe } from '../light.js';
import { Sets } from '../set.js';
import { Flags, FLAG } from '../flags.js';
import { glows } from '../glass.js';
import { make } from '../forge.js';
import { G, add, remove, people, drummer, drumPhase, rings, confetti, person, phase, toShip, rnd, lerp, clamp, smooth, bump, setLight } from '../stage.js';
const V1 = new THREE.Vector3(), ROWS = [[5.4, 14], [6.95, 18], [8.5, 21], [10.05, 25], [11.6, 28], [13.15, 30], [14.7, 33]], A0 = 80 * Math.PI / 180, STEP = .19, GAL = 18.2 - 2.6, GZ = 5.4, PZ = 1.05;
const SEATS = []; ROWS.forEach(([r, n], k) => { for (let i = 0; i < n; i++) { const a = -A0 + 2 * A0 * (i + .5) / n; SEATS.push({ a, k, x: (r + .72) * Math.sin(a), z: -(r + .72) * Math.cos(a), y: k * STEP, lx: (r + .16) * Math.sin(a), lz: -(r + .16) * Math.cos(a) }); } });
const SUIT = [[.9, 1.3, 2.9], [3.4, 3.4, 3.6], [3.0, 1.9, 1.2], [1.6, 1.7, 1.9], [5.5, 5.2, 4.6]], DRESS = [[15, .9, 1.3], [.9, 2.0, 5.5], [1.2, 5.2, 3.4], [16, 14, 11], [9.5, 6.5, 1.2]];
export class Storting {
  static async load() {
    const c = new Storting(), B = G.base; c.id = 'storting'; [c.sets, c.env] = await Promise.all([Sets.load(B, { hall: 'storting/hall' }, {}, true), loadTexture(B + 'storting/env.webp', false, { wrapS: THREE.RepeatWrapping }), G.crowd.then((f) => Promise.all([f.cast(B, 'mpm', SUIT), f.cast(B, 'mpw', DRESS)]))]); c.glow = glows(200); await breathe(); c.flags = new Flags(24);
    c.m = SEATS.map((s, i) => { const f = rnd(i * 5.3) < .46; return { ...s, f, kind: f ? 'mpw' : 'mpm', q: { seed: i, ph: rnd(i * 2.3), lag: rnd(i * 9.1), side: s.x < 0 ? -1 : 1 }, scale: .96 + rnd(i * 3.7) * .08, suit: Math.floor(rnd(i * 6.1) * 6), skin: Math.floor(rnd(i * 7.7) * 5) / 5 * (rnd(i * 1.9) < .3 ? 1 : .15), yes: 0, t: -99 }; }); c.order = c.m.map((_, i) => i).sort((p, q) => { const f = (i) => Math.abs(c.m[i].a) * 1.2 + c.m[i].k * .10 + rnd(i * 4.4) * 1.5; return f(p) - f(q); }); return c;
  }
  enter() { make(G.props, 'gavel'); this.own = [add(this.sets.pool('hall', 1)), add(this.glow), add(this.flags), this.gavel = add(G.props.pool('gavel', 1))]; this.P = { mpm: people('mpm', [8, 20, 60, 100, 0]), mpw: people('mpw', [8, 20, 60, 100, 0]) }; this.n = 0; for (const m of this.m) { m.yes = 0; m.t = -99; }
    setLight({ uSunDir: [.12, .92, .34], uSun: [2.5, 2.3, 2.05], uSky: [.62, .55, .48], uGround: [.36, .16, .12], uFill: [.52, .44, .38], uFogC: [.42, .20, .15], uFogK: .0062, uFogE: 1.6, uFogSky: 0, uEnv: this.env, uEnvMax: 9 }); }
  leave() { for (const p of [...this.own, ...this.P.mpm.pools, ...this.P.mpw.pools]) remove(p); }
  drop() { this.sets.drop(); this.env.dispose(); G.fans.forget('mpm'); G.fans.forget('mpw'); }
  wet = false; pace = 0; wind = .03; dim = .5; air = 'chamber'; hits = { drum: ['knock', .85, 1, .03] };
  people() { return 40 + 4 * this.n; }
  drum() {}
  pulled() {}
  miss() { const o = this.order; for (let i = 0; i < 2 && this.n > 0; i++) { this.n--; this.m[o[this.n]].yes = 0; } }
  big(e) { confetti(e.perfect ? 130 : 80, 0, 1.6, -4.5, 17, 1.4, 11, [[.95, .94, .90], [.88, .90, .95], [.95, .90, .78]], true); for (const p of G.sparks.p.slice(-80)) if (p.k === 1) { p.vy = 3.5 + Math.random() * 3; p.g = 2.6; p.size *= 1.5; } }
  draw(dt) {
    const { t, run, w, folk } = G, menu = G.mode === 'menu', mine = w && w.ch === 3, want = menu ? 92 : mine ? Math.round(169 * run.frac) : 169, o = this.order; this.own[0].put(0, 0, 0, 0); while (this.n < want) { const m = this.m[o[this.n++]]; m.yes = 1; m.t = menu ? -99 : t + rnd(this.n) * .25; } while (this.n > want + 2) this.m[o[--this.n]].yes = 0;
    for (const m of this.m) { if (!G.tall ? false : Math.abs(m.a) > 1.12) continue; const u = t - m.t, up = m.yes && u > 0 && u < 1.7, side = m.x < 0 ? 'L' : 'R', yaw = Math.PI - m.a, put = this.P[m.kind]; let A = 'sit', tA = t * .22 + m.q.ph, C = 'vote', tC = 1, k = 0, y = m.y, X = m.x, Z = m.z;
      if (m.yes && !up) { const ph = phase(m.q, side, m.k * .014); A = 'row'; tA = toShip(ph); y += .09; C = 'cheer'; tC = G.beat * .5 + m.q.ph; k = G.roar * (.8 + .2 * m.q.ph); } else if (up) { k = Math.min(1, u * 5); tC = clamp(u < 1 ? u / .55 : (1.7 - u) / .7); }
      if (k > .3) { X -= Math.sin(m.a) * .16 * k; Z += Math.cos(m.a) * .16 * k; } if (G.mode === 'over') { k = 0; A = 'sit'; }
      put(X, y, Z, yaw, A, tA, C, tC, k, 0, m.scale, m.suit, m.skin, m.q.seed); if (m.yes) { this.glow.put(m.lx, m.y + .84, m.lz, .55 + (up ? .5 : 0), .10, 1, .28, (up ? 1.5 : .85) * (1 - G.dark * .4)); if (m.k < 5) G.decals.put(2, m.lx, m.y + .775, m.lz, .5, .5, .55, .05, .9, .25); } }
    // the public gallery is full of red shirts
    for (let r = 0; r < 4; r++) { const R = GAL + .55 + r * .72, y = GZ + (r ? .15 + (r - 1) * .28 : 0), n = 46 + r * 2; for (let i = 0; i < n; i++) { const a = (i + .5 + (rnd(r * 71 + i) - .5) * .5) / n * 2.9 - 1.45; if (G.tall && Math.abs(a) > .62 || Math.abs(a) > 1.3) continue; const q = person(r * 53 + i), x = R * Math.sin(a), z = -R * Math.cos(a), wav = rnd(r * 13 + i * 3.1); let A = 'pull', tA = phase(q, x < 0 ? 'L' : 'R', .02), C = wav < .4 ? 'wave' : 'cheer', k = G.hush ? .12 : Math.max(G.roar, .30 + .35 * run.frac * (wav > .5 ? 1 : 0)); folk[q.kind](x, y, z, Math.PI - a, A, tA, C, t * .7 + q.ph, k, 0, q.scale, 0, q.skin, q.seed); } }
    for (let i = 0; i < 9; i++) { const a = (i - 4) * .22 + .11, R = GAL - .12; this.flags.put(R * Math.sin(a) - .55, GZ + .16, -R * Math.cos(a) , -a, 1.1, FLAG.norway, rnd(i), .02, .12, 0, .64); }
    // the president of the house, gavel in hand
    { const kt = G.mode === 'over' ? .5 : drumPhase(), H = G.fans.grip('mpm', 'gavel'), f = (kt - Math.floor(kt)) * H.length, h = H[Math.floor(f) % H.length][1], u = Math.abs(Math.cos(Math.PI * kt)) ** 3, m = G.roar; this.P.mpm(1.72, PZ, -.42, 0, 'gavel', kt, 'clap', t * 1.3, m, 0, 1, 4, 0, 7); if (m < .3) this.gavel.put(1.72 + h[0] - .0, PZ + h[1] - .02, -.42 + h[2] - .04, .18, lerp(1.0, -.08, u), 0, 1.15); }
    G.decals.put(0, 1.72, PZ, -.42, 1, 1, .6); drummer(-.25, PZ, .55, 0); rings(-.25, PZ, .05, 0, .12);
  }
  view(f) {
    const { tall } = G, e = f.eye, l = f.look; let fov = tall ? 62 : 48, quick = 2.6; e.set(tall ? .35 : 1.0, tall ? 5.1 : 4.3, tall ? 6.0 : 5.4); l.set(0, tall ? 2.0 : 2.1, -8);
    if (G.mode === 'menu') { e.set(tall ? 2.5 : 3.1, 3.2 + .1 * Math.sin(G.t * .3), 3.4); l.set(tall ? -.6 : 1.4, tall ? .7 : 2.4, -7); return { fov, quick: 30 }; }
    if (f.intro < 1) { const k = 1 - smooth(f.intro * 1.1 - .1); e.lerp(V1.set(0, 7.6, 1.2), k); l.lerp(V1.set(0, 5.2, -15), k); if (f.intro < .06) quick = 60; else quick = 5; }
    if (G.hush) { e.lerp(V1.set(1.0, 3.3, 3.5), .85); l.lerp(V1.set(0, 1.7, -6), .85); quick = 1.6; }
    if (G.since < 2.8) { const u = bump(G.since, 0, .5, 1.9, 2.8); e.y += u * 1.5; e.z -= u * 1.2; l.y += u * 1.0; l.z -= u * 3; quick = 4.5; }
    if (G.mode === 'over') { e.set(1.5, 3.3, 4.2); l.set(tall ? -.2 : 1.6, 1.9, -5); quick = 1.8; } return { fov, quick };
  }
}
