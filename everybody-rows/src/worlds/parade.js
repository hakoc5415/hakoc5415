// Chapter 8. Karl Johans gate in the sun: one open bus, one drum, a hundred thousand people, and the palace at the end of the street.
import * as THREE from 'three';
import { loadTexture } from '../light.js';
import { Sets } from '../set.js';
import { Sky } from './sea.js';
import { Crowd } from '../crowd.js';
import { Flags, FLAG } from '../flags.js';
import { cards } from '../glass.js';
import { make } from '../forge.js';
import { G, add, remove, people, drummer, confetti, person, seeded, phase, toShip, rnd, lerp, clamp, smooth, bump, setLight } from '../stage.js';
const V1 = new THREE.Vector3(), BUS = 3.05, L = 16, TILE = 32, FRONT = 12.2, FAR = 172, NEAR = 50, WAY = 330, LEFT = ['k1', 'k3', 'k2', 'k1', 'uni', 'k3', 'k2'], RIGHT = ['k2', 'k1', 'k3', 'uni', 'k2', 'k3', 'k1'];
const KIT = [[1.05, .035, .06], [.05, .45, .16], [1.1, .8, .05], [.95, .35, .04]];
export class Parade {
  static async load() {
    const c = new Parade(), B = G.base; c.id = 'parade'; [c.sets, c.sky, c.tree] = await Promise.all([Sets.load(B, { k1: 'parade/k1', k2: 'parade/k2', k3: 'parade/k3', uni: 'parade/uni', bus: 'parade/bus', street: 'parade/street', palace: 'parade/palace_day' }), Sky.load(B, 'oslo'), loadTexture(B + 'parade/tree.webp', false, { premultiplyAlpha: false, anisotropy: 4 }), G.crowd.then((f) => Promise.all([f.cast(B, 'player', KIT), f.cast(B, 'king')]))]);
    c.flags = new Flags(44, 14); c.bunting = new Flags(190, 7); c.trees = cards(40, c.tree, 2, 1.45, .9); const K = c.crowd = new Crowd(6400); for (let k = 0; k < 5; k++) { let s = 1; for (let i = 0; i < 58; i++) for (const sd of [-1, 1]) for (let j = 0; j < 12; j++) { s++; if (rnd(s * 1.3) < .04) continue; const x = sd * (2.95 + j * .62 + (rnd(s * 2.1) - .5) * .25), z = 14 - k * TILE - (i + .5 + (rnd(s) - .5) * .6) * TILE / 58; K.put(x, Math.abs(x) > 4.4 ? .13 : 0, z, s, 1, [.7, .02, .05], 1 - .015 * j); } } K.done(); return c;
  }
  enter() {
    make(G.props, 'cup', 'jet'); const sun = [-.50, .66, .56]; setLight({ uSunDir: sun, uSun: [4.9, 4.4, 3.6], uSky: [.66, .84, 1.16], uGround: [.36, .31, .27], uFill: [.46, .46, .48], uFogC: [.62, .76, .96], uFogK: .0026, uFogE: 1.5, uFogSky: 0, uEnv: this.sky.env, uEnvMax: this.sky.info.envMax }); this.crowd.paint(.20, .62); G.scene.add(this.sky.mesh, this.crowd.mesh); this.own = []; this.P = {}; for (const [k, n] of [['k1', 5], ['k2', 5], ['k3', 5], ['uni', 5], ['bus', 1], ['street', 7], ['palace', 1]]) { const p = add(this.sets.pool(k, n)); this.own.push(p); this.P[k] = p; if (k[0] === 'k') { const f = add(this.sets.pool(k, 7, {}, true)); this.own.push(f); this.P[k + '-'] = f; } }
    for (const p of [this.flags, this.bunting, this.trees]) this.own.push(add(p)); for (const [k, n] of [['cup', 1], ['jet', 5]]) { const p = add(G.props.pool(k, n)); this.own.push(p); this.P[k] = p; } this.team = people('player', [8, 24, 24, 24, 0]); this.king = people('king', [1, 1, 1, 1, 0]); this.S0 = G.S; this.go = 0; this.jets = -99;
  }
  leave() { G.scene.remove(this.sky.mesh, this.crowd.mesh); for (const p of [...this.own, ...this.team.pools, ...this.king.pools]) remove(p); }
  drop() { this.sets.drop(); this.sky.drop(); this.crowd.drop(); this.tree.dispose(); G.fans.forget('player'); G.fans.forget('king'); }
  wet = false; pace = .5; air = 'parade'; hits = { drum: ['hands', .40] }; wind = .10; expo = .84; people() { return 100000; } drum() {}
  pulled(e) { this.v = (this.v || 0) + (e.perfect ? 5 : 3.5); confetti(e.perfect ? 14 : 8, 0, 8, -4, 12, 5, 22); }
  big(e) { this.v = (this.v || 0) + 8; for (const s of [-1, 1]) for (let i = 0; i < 70; i++) { G.sparks.add({ x: s * 2.6, y: 3.5, z: -10 - Math.random() * 6, vx: s * (.5 + Math.random() * 3) - s * 3.4, vy: 9 + Math.random() * 7, vz: 2 - Math.random() * 7, g: 5, drag: .9, life: 3.4 + Math.random(), k: 1, size: .16 + Math.random() * .10, rot: Math.random() * 6, spin: 5 + Math.random() * 7, c: [[.85, .03, .08], [.92, .92, .92], [.02, .06, .4], [1, .7, .15]][i % 4], stay: true }); } this.jets = G.t; }
  draw(dt) {
    const { t, run, w, folk } = G, mine = w && w.ch === 7 && G.mode !== 'menu', f = mine ? run.frac : G.mode === 'menu' ? .25 : 1, P = this.P; this.v = (this.v || 0) * Math.exp(-dt * .9); this.go = lerp(this.go, f, 1 - Math.exp(-dt * 1.2)); const s = this.go * WAY + (G.mode === 'menu' ? t * .8 % 320 : 0) + (G.S - this.S0) * .12, o = s % TILE, pz = -lerp(FAR, NEAR, smooth((this.go - .35) / .65)), z0 = pz + 24; this.sky.mesh.visible = true; this.s = s;
    for (let k = -1; k < 6; k++) { const z = 14 - k * TILE + o; if (z > z0 + 10) P.street.put(0, 0, z, 0); } P.palace.put(0, .0, pz, 0); const mod = (n, m) => ((n % m) + m) % m;
    for (let k = -1; k < 12; k++) { const z = 14 - k * L + s % L - L / 2, i = k + Math.floor(s / L); if (z < z0 + 6) continue; for (const [sd, X] of [[-1, LEFT], [1, RIGHT]]) { const kind = X[mod(i, X.length)], far = kind !== 'uni' && z < -48 ? '-' : ''; P[kind + far].put(sd * (kind === 'uni' ? FRONT + 3.4 : FRONT), .13, z, sd < 0 ? Math.PI / 2 : -Math.PI / 2); if (z > -70) this.flags.put(sd * (FRONT - .4), 8.9, z + 3.2, sd < 0 ? -.15 : Math.PI + .15, 2.1, FLAG.norway, rnd(i * 3 + sd), .22, .7); if (z > -120) this.trees.put(sd * 10.6, .1, z + 8, 8.6 + rnd(i * 5 + sd) * 1.2, Math.abs(i) % 2, 1, .92 + .16 * rnd(i), 0); } if (k % 2 === 0 && z > -80) for (let j = 0; j < 17; j++) { const u = j / 16 * 2 - 1; this.bunting.put(u * 10.8 - .22, 10.6 - 1.5 * (1 - u * u), z + 5, .1, .48, j % 3 === 0 ? FLAG.norway : j % 3 === 1 ? FLAG.red : FLAG.blue, rnd(j + i), .10, 1.1); } }
    this.trees.time.value = t; this.crowd.u.uOff.value.set(0, 0, o); this.crowd.mesh.visible = true; this.crowd.update(Math.max(G.roar, .16 + .22 * this.go)); const c = this.crowd.at.iA.array; void c;
    for (let i = 0; i < 26; i++) { const sd = i % 2 ? 1 : -1, z = 8 - mod(i * 6.7 - s, 92); this.flags.put(sd * (3.1 + rnd(i * 2.2) * 3.6), 2.05, z, .3 * Math.sin(t * 2.2 + i), .85 + rnd(i) * .5, i % 5 === 4 ? FLAG.ro : FLAG.norway, rnd(i * 7), .08, 1.4); }
    if (!G.tall) for (let i = 0; i < 26; i++) for (const sd of [-1, 1]) for (let j = 0; j < 3; j++) { const q = person(i * 7 + j * 3 + sd + 40), z = 6 - mod(i * .62 - s, 16.1), x = sd * (2.95 + j * .62); if (z > 2) continue; folk[q.kind](x, 0, z, sd > 0 ? Math.PI / 2 + .3 : -Math.PI / 2 - .3, 'cheer', t * .9 + q.ph, 'pull', phase(q, 'L'), .5, 0, q.scale, q.jersey, q.skin, q.seed); }
    // the bus and the champions
    const shake = .012 * Math.sin(t * 9) * clamp(this.v / 6); P.bus.put(0, BUS + shake, 0, 0); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = [-.95, -.53, .53, .95][j], z = -(1.55 + i * 1.32) - .02, id = i * 4 + j, q = seeded(id + 9), ph = phase(q, x < 0 ? 'L' : 'R', i * .008); let m = G.roar * (.8 + .2 * q.ph), C = 'roar', tC = G.beat * .5 + q.ph; if (G.mode === 'over') { m = smooth(G.overT * 1.2 - q.lag * .6) * .55; tC = .75; } const put = (id * 7) % 5 === 0 ? folk[q.kind] : this.team; put(x, BUS + .07 + shake, z, Math.PI, 'row', toShip(ph) + (ph === 0 ? .004 * Math.sin(t * 2 + q.ph * 6) : 0), C, tC, m, 0, q.scale * .97, put === this.team ? 1 : 0, put === this.team ? [0, .9, 0, .25, .6, 0, 1][id % 7] : q.skin, id * 1.7); G.decals.put(0, x, BUS, z + .3, .9, .9, .55); }
    { const z = -9.05, H = G.fans.clips.cup_hands, k = t * .9 % 1, h = H[Math.floor(k * H.length) % H.length]; this.team(0, BUS + shake, z, Math.PI, 'cup', k, 'cup', 0, 0, 0, 1, 1, .1, 3); P.cup.put(-(h[0][0] + h[1][0]) / 2, BUS + (h[0][1] + h[1][1]) / 2 - .22, z - (h[0][2] + h[1][2]) / 2, t * .5, 0, 0, 1.3); }
    drummer(0, BUS + shake, .92, 0); G.rings.length = 0; if (Math.random() < dt * 22) confetti(1, 0, 9, -2, 14, 4, 34);
    if (this.go > .5) this.king(0, 5.16, pz + 3.35, Math.PI, 'wave', t * .6, 'cheer', t, G.roar, 0, 1.1, 0, 0, 0);
    // five jets draw the colours over the roof
    const a = t - this.jets; if (a < 5) for (let i = 0; i < 5; i++) { const x = (i - 2) * 9, z = 60 - a * 105 + Math.abs(i - 2) * 9, y = 42 + a * 2; if (z > -330) P.jet.put(x, y, z, 0, 0, 0, 1); if (a < 3.2 && z < 20) for (let k = 0; k < 2; k++) G.sparks.add({ x, y, z: z + 6 + Math.random() * 3, vx: 0, vy: -.3, vz: 0, g: 0, life: 3.4, size: 2.2, grow: 2.6, c: [[1.2, .06, .10], [1.25, 1.25, 1.25], [.05, .12, .75], [1.25, 1.25, 1.25], [1.2, .06, .10]][i], a: .42, stay: true }); }
  }
  view(f) {
    const { tall } = G, e = f.eye, l = f.look; let fov = tall ? 60 : 46, quick = 2.6; e.set(tall ? .5 : 1.4, BUS + (tall ? 4.3 : 3.5), tall ? 7.4 : 6.6); l.set(0, BUS + (tall ? 1.5 : 1.6), -10);
    if (G.mode === 'menu') { e.set(tall ? 2.3 : 3.0, BUS + 2.1 + .1 * Math.sin(G.t * .3), 4.2); l.set(tall ? -.7 : 1.3, BUS + (tall ? -.3 : 1.2), -7); return { fov, quick: 30 }; }
    if (f.intro < 1) { const k = 1 - smooth(f.intro * 1.1 - .1); e.lerp(V1.set(-6.5, BUS + 11, 17), k); l.lerp(V1.set(1.5, 6, -30), k); quick = f.intro < .06 ? 60 : 5; }
    if (G.hush) { e.lerp(V1.set(1.0, BUS + 2.3, 4.0), .85); l.lerp(V1.set(0, BUS + 1.1, -6), .85); quick = 1.6; }
    if (G.since < 3.6) { const u = bump(G.since, 0, .6, 2.4, 3.6); e.y += u * 3; e.z += u * 3; l.y += u * 5.5; l.z -= u * 8; quick = 4.2; }
    if (G.mode === 'over') { e.set(1.7, BUS + 2.3, 4.2); l.set(tall ? 0 : 1.6, BUS + .5, -5); quick = 1.8; } return { fov, quick };
  }
}
