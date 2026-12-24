// Chapter 5. Somebody sits down on the avenue and starts to row. The better you keep the beat, the more of New York sits down too.
import * as THREE from 'three';
import { LIGHT, loadTexture } from '../light.js';
import { City, BLOCK, GAP, timesSquare } from '../city.js';
import { Ships, SEATS, SHIP_Z } from '../ship.js';
import { G, KINDS, add, remove, drummer, rings, spray, confetti, person, phase, toShip, rnd, lerp, clamp, smooth, bump, setLight } from '../stage.js';
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
// fixed places on the street, widest at the drum and pointed at the bow
const SLOTS = []; for (let j = 0; j < 19; j++) for (const x of [-3.5, -2.5, -1.5, -.5, .5, 1.5, 2.5, 3.5]) SLOTS.push({ x: x * .98, z: -1.75 - j * 1.10 - (Math.abs(x) - .5) * .16, p: j + 2.7 * (Math.abs(x) - .5) + (x > 0 ? .01 : 0), j }); SLOTS.sort((a, b) => a.p - b.p); SLOTS.length = 92;
const SEDAN = [[.5, .52, .56], [.05, .05, .06], [.55, .04, .04], [.06, .12, .3], [.75, .74, .7]], LEN = { taxi: 4.7, sedan: 4.7, truck: 7.7, van: 7.7, bus: 11.8, hotdog: 2 };
const LAMP = { uSunDir: [-.28, .26, -.92], uSun: [5.2, 3.1, 1.5], uSky: [.62, .72, .95], uGround: [.36, .26, .19], uFill: [1.05, .92, .86], uFogC: [.80, .50, .36], uFogK: .0074, uFogE: 2.1, uFogSky: 0, uEnvMax: 16 };
export class Square {
  static async load() {
    const c = new Square(), B = G.base; c.id = 'square'; [c.env, c.city, c.ships] = await Promise.all([loadTexture(B + 'env.webp', false, { wrapS: THREE.RepeatWrapping }), City.load(B, G.renderer), Ships.load(B)]); c.crew = []; c.leaving = []; c.flying = []; c.traffic = new Map(); c.spirit = new Map(); c.nextId = 3; c.pace = 0; c.rows = 4; c.hull = 1.6; c.flood = 0; c.warmth = 0; c.shipK = 0; return c;
  }
  enter() {
    G.scene.add(this.city.group); this.city.vcam.layers.enable(2); setLight({ ...LAMP, uEnv: this.env }); G.mirror = true; this.ships.enter(); this.own = []; this.P = {}; const pool = (k, M, lo, layer) => { const p = add(G.props.pool(k, M, lo), layer); this.own.push(p); return p; };
    const max = { fence: 60, lamp: 12, taxi: 26, sedan: 26, truck: 16, van: 20, bus: 12, hotdog: 12, signal: 3, hydrant: 5, bin: 6 };   // layer 0: seen and mirrored in the road, 1: seen only, 2: mirrored only (a lighter double)
    for (const k in max) { const M = max[k]; if (!G.props.geo[k].lo) { const p = pool(k, M, false, ['hydrant', 'bin'].includes(k) ? 1 : 0); this.P[k] = (...q) => p.put(...q); continue; } const small = ['fence', 'lamp', 'signal'].includes(k), full = pool(k, M, false, 1), low = pool(k, M, true, small ? 1 : 0), mir = small ? null : pool(k, M, true, 2), near = small ? -12 : -26; this.P[k] = (x, y, z, ...q) => { if (z > near) { full.put(x, y, z, ...q); mir?.put(x, y, z, ...q); } else low.put(x, y, z, ...q); }; }
    this.traffic.clear(); this.spirit.clear(); this.flying.length = this.crew.length = this.leaving.length = 0; this.S0 = G.S - 6; this.warmth = G.mode === 'menu' ? .75 : .05; this.shipK = 0; for (let i = 0; i < 8; i++) { const q = person(this.nextId++); q.t0 = -99; q.dur = 1; this.crew.push(q); }
  }
  leave() { G.scene.remove(this.city.group); for (const p of this.own) remove(p); this.ships.leave(); G.mirror = false; }
  drop() { this.ships.drop(); this.env.dispose(); this.city.drop(); }
  air = 'street';
  get S() { return G.S - this.S0; }
  people() { return 8 * 6250 ** G.run.frac; }
  sync(dt) {
    const { t, run } = G, f = run.frac, n = Math.min(SLOTS.length, Math.round((8 + 90 * f ** .72) * (.72 + .28 * smooth(run.takt * 1.6)))), { crew, leaving } = this; if (G.mode === 'over') return; this.pace -= dt; while (crew.length < n && this.pace <= 0) { const q = person(this.nextId++), sl = SLOTS[Math.min(crew.length, SLOTS.length - 1)]; q.side = Math.sign(sl.x); q.fz = sl.z + (rnd(this.nextId) - .5) * 7; q.t0 = t; q.dur = .85 + rnd(this.nextId * 3) * .5; crew.push(q); this.pace += n - crew.length > 14 ? .018 : .05; } if (this.pace < 0) this.pace = 0; while (crew.length > n) { const q = crew.pop(); q.t1 = t; leaving.push(q); }
  }
  // traffic in the way of the boat is simply rowed aside
  bow() { return this.shipK > .5 ? SHIP_Z - 12 : -3.5 - this.rows * 1.1; }
  push(reach) { const b = this.bow(); for (const list of this.traffic.values()) for (const o of list) { const z = -(o.s - this.S); if (!o.gone && z > b - reach && z < 6) this.away(o, z); } }
  away(o, z) { o.gone = true; const side = o.x < 0 ? -1 : o.x > 0 ? 1 : (rnd(o.s) < .5 ? -1 : 1), big = o.k === 'bus' || o.k === 'truck' || o.k === 'van'; this.flying.push({ ...o, z, side, vx: side * (big ? 5.5 : 7), vy: big ? 3.4 : 5, a: 0, b: 0, va: (rnd(o.s * 3) - .5) * 1.6, vb: -side * (big ? .7 : 1.3), t: 0 }); }
  drum() {}
  pulled(e, side) { const w = e.perfect ? 1.1 : .7, long = this.shipK > .5, x = long ? 2.6 : this.hull + .1, len = long ? 20 : Math.min(20, 3 + this.rows * 1.1); for (const s of side ? [side === 'L' ? -1 : 1] : [-1, 1]) spray(8 * w, s * x, 1, long ? 2.6 : .7, len, w); this.push(e.perfect ? 20 : 15); }
  big(e) { for (const s of [-1, 1]) spray(18, s * (this.hull + .1), 1, .9, Math.min(20, 3 + this.rows * 1.1), 2.2); this.push(75); confetti(e.perfect ? 110 : 60); }
  vehicle(k, x, y, z, yaw, a, b, seed) { const P = this.P; if (k === 'sedan') { const c = SEDAN[Math.floor(rnd(seed) * 5)]; P.sedan(x, y, z, yaw, a, b, 1, 0, c[0] * 2.4, c[1] * 2.4, c[2] * 2.4, 1); } else P[k](x, y, z, yaw, a, b); if (y < .5) G.decals.put(k === 'hotdog' ? 0 : 3, x, 0, z + .2, 2.7, LEN[k] * 1.25, .85 * (1 - y)); }
  jam(b) { const T = this.traffic; let l = T.get(b); if (!l) { l = []; if (b > 0 || this.S > 40) for (let i = 0; i < 5; i++) { const r = rnd(b * 23 + i * 7.1), s = b * BLOCK + 8 + i * 20 + r * 9; for (const x of r < .35 ? [-2.4, 2.4] : [(Math.floor(r * 29) % 3 - 1) * 2.4]) l.push({ s, x, k: ['taxi', 'taxi', 'sedan', 'hotdog', 'taxi', 'bus', 'sedan', 'van'][Math.floor(rnd(s * 1.3 + x) * 8)], yaw: rnd(s) < .75 ? Math.PI : 0, id: s }); } T.set(b, l); if (T.size > 5) T.delete(T.keys().next().value); } return l; }
  street(beatPh, hush) {
    const S = this.S, { t, folk, decals } = G, P = this.P, b0 = Math.floor((S - 12) / BLOCK), b1 = Math.floor((S + 150) / BLOCK), z = (s) => -(s - S), bob = this.flood > .5 ? this.flood : 0, K = this.shipK;
    for (let b = b0; b <= b1; b++) {
      const s0 = b * BLOCK, len = BLOCK - GAP; if (!this.spirit.has(b)) { this.spirit.set(b, this.warmth); if (this.spirit.size > 8) this.spirit.delete(this.spirit.keys().next().value); } const W = this.spirit.get(b), rowsHere = timesSquare(b) || rnd(b * 5.7) < W, seats = Math.round(8 + 16 * Math.max(W, timesSquare(b) ? .35 : 0)), stand = .20 + .34 * W + (timesSquare(b) ? .12 : 0);
      if (z(s0 + len) < -9 || K < .1) P.signal(7.5, .15, z(s0 + len - 1.2), 0);
      for (let i = 0; i < 4; i++) for (const sd of [1, -1]) { const s = s0 + 9 + i * 25 + (sd < 0 ? 12 : 0); if (z(s) < 7 && z(s) > -120) { P.lamp(sd * 7.35, .15, z(s), sd > 0 ? 0 : Math.PI); decals.put(2, sd * 5.4, 0, z(s), 7, 7, .16 * (1 - G.dark * .6), 1, .72, .4); } }
      for (const sd of [1, -1]) { const s1 = s0 + 20 + 40 * rnd(b + sd); if (z(s1) < 6 && z(s1) > -70) { P.hydrant(sd * 7.25, .15, z(s1)); P.bin(sd * 7.35, .15, z(s1 + 15)); } }
      for (const sd of [1, -1]) for (let i = 0; i < 41; i++) { const s = s0 + 2 + i * 2.32, zz = z(s); if (zz > 5 || zz < -86) continue; if (zz > -62) P.fence(sd * 6.98, .15, zz); const r = rnd(b * 97 + i * 3.7 + sd * 11); if (r < stand) { const q = person(b * 41 + i * 2 + sd), calm = hush * (1 - .2 * q.ph); folk[q.kind](sd * (7.75 + (r * 9 % 1) * .8), .15, zz, sd > 0 ? Math.PI * .5 + .75 : -Math.PI * .5 - .75, 'cheer', calm > .5 ? .25 : beatPh + q.lag * .16, 'jog', .1, calm > .5 ? .55 : 0, 0, q.scale, q.jersey, q.skin, q.seed); if (zz > -14) decals.put(0, sd * 8, .15, zz, 1, 1, .6); } }
      // whole blocks of people who sat down at the kerb and row along with you
      if (rowsHere) for (const sd of [1, -1]) for (let i = 0; i < 38; i++) for (let j = 0; j < 2; j++) { const s = s0 + 5 + i * 2.32 + j * 1.0, zz = z(s); if (zz > 5 || zz < -72 || i > seats * 1.6) continue; const q = person(b * 7 + i * 5 + j + sd * 3), x = sd * (4.85 + j * .95); folk[q.kind](x, .02, zz, Math.PI, 'ro', phase(q, sd < 0 ? 'L' : 'R', Math.abs(zz) * .006), 'roar', beatPh, G.roar, 0, q.scale, q.jersey, q.skin, q.seed); if (zz > -26) decals.put(0, x, 0, zz + .2, 1.1, 1.5, .8); }
      else for (const sd of [1, -1]) for (let i = 0; i < 9; i++) { const s = s0 + 8 + i * 9.6, r = rnd(b * 17 + i * 5.1 + sd * 2.3), zz = z(s); if (r > .58 || zz > 9 || zz < -125) continue; const f = Math.sin(t * 1.4 + i * 2 + sd) * bob; this.vehicle(r < .2 ? 'taxi' : r < .47 ? 'sedan' : 'van', sd * 5.42, .12 * bob + f * .05, zz, sd > 0 ? 0 : Math.PI, f * .012, f * .02, b * 9 + i); }
      for (const o of this.jam(b)) { if (o.gone) continue; const zz = z(o.s); if (zz > 8 || zz < -150) continue; if (zz > this.bow() - 6) { this.away(o, zz); continue; } const f = Math.sin(t * 1.4 + o.id) * bob; this.vehicle(o.k, o.x, .12 * bob + f * .05, zz, o.yaw, f * .012, f * .03, o.id); }
    }
  }
  draw(dt) {
    const { t, run, w, B, folk, decals, beat } = G, C = this.city, crew = this.crew, K0 = w && w.ch === 4 && w.last && B >= w.c + 0 && G.since < 90; void K0; const finale = w && w.ch === 4 && w.last && G.since < 20 && B > w.big; this.shipK = clamp(this.shipK + (finale ? dt / 1.1 : -dt / .9)); const K = smooth(this.shipK);
    this.warmth += ((G.mode === 'menu' ? .8 : clamp(.05 + run.frac * .9)) - this.warmth) * Math.min(1, dt * .8); C.power.value = 1 - .86 * G.dark + G.flash * 2.2; C.shout.value = G.since < 1.9 && (G.since * 5 | 0) % 2 === 0 || G.since < .4 ? 1 : 0; const wantFlood = Math.max(K, .16 + .26 * clamp(run.streak / 24)); this.flood += (wantFlood - this.flood) * Math.min(1, dt * 2.5); C.flood.value = this.flood; C.wake.value = clamp(run.v / 9) * (.35 + .65 * K); C.hull.value = lerp(this.hull, 2.3, K);
    if (G.mode === 'menu' && crew.length < 44) { for (let i = crew.length; i < 44; i++) { const q = person(this.nextId++); q.t0 = -99; q.dur = 1; crew.push(q); } } else if (G.mode !== 'menu') this.sync(dt); this.rows = 1; let wide = .9; const n = crew.length; for (let i = 0; i < Math.min(n, SLOTS.length); i++) { this.rows = Math.max(this.rows, SLOTS[i].j + 1); wide = Math.max(wide, Math.abs(SLOTS[i].x)); } this.hull += (wide + .75 - this.hull) * Math.min(1, dt * 2); C.update(this.S, t, Math.max(G.kick * .8, w && !G.hush ? Math.max(0, 1 - (beat - Math.floor(beat)) * 2.6) * .35 : 0));
    // the last RO on Times Square lifts longships out of the wet asphalt
    if (this.shipK > .01) { const sh = 3; for (let i = 0; i < sh; i++) { const k = clamp(this.shipK * 1.25 - i * .12); this.ships.deck(i, lerp(-3.6, .05, smooth(k)) + Math.sin(t * 2.1 + i) * .05 * k, Math.sin(t * 1.7 + i) * .012 + G.kick * .012, Math.sin(t * 1.3 + i) * .015 + G.sway * .035); } this.ships.draw(sh, this.shipK > .75 ? 16 : 0, person); }
    const on = this.shipK > .75 ? 1 : 0; if (!on) crew.forEach((q, i) => {
      const a = SLOTS[Math.min(i, SLOTS.length - 1)], tx = a.x, tz = a.z, side = tx < 0 ? 'L' : 'R', sc = q.scale, ty = .02 + K * 1.2, u = (t - q.t0) / q.dur; if (u < 1) { const x = lerp(q.side * 7.6, tx, u), zz = lerp(q.fz, tz, u); folk[q.kind](x, lerp(.05, ty, smooth(u)), zz, Math.atan2(-(tx - q.side * 7.6), -(tz - q.fz)), 'run', t * 1.55 + q.ph, 'cheer', t * 2, .15, 0, sc, q.jersey, q.skin, q.seed); decals.put(0, x, 0, zz, 1.2, 1.4, .6); return; }
      const sit = smooth((t - q.t0 - q.dur) / .38), p = phase(q, side), breathe = p === 0 ? .006 * Math.sin(t * 2 + q.ph * 6) + .006 : 0; let A = 'roar', tA = beat * .5 + q.ph * .3, m = G.roar * (.8 + .2 * q.ph); if (sit < 1) { A = 'run'; tA = t + q.ph; m = 1 - sit; } if (G.mode === 'over') { A = 'roar'; tA = .75; m = smooth(G.overT * 1.2 - q.lag * .6) * .55; } folk[q.kind](tx, ty, tz, Math.PI + (q.ph - .5) * .16, 'ro', p + breathe, A, tA, m, 0, sc, q.jersey, q.skin, q.seed); decals.put(0, tx, 0, tz + .25, 1.25, 1.7, .85 * (1 - K)); });
    const L = this.leaving; for (const q of L) { const u = (t - q.t1) / 1.5, sl = SLOTS[Math.min(crew.length + L.indexOf(q), SLOTS.length - 1)], s = Math.sign(sl.x); q.x0 ??= sl.x; q.z0 ??= sl.z; folk[q.kind](lerp(q.x0, s * 7.8, clamp(u)), .05, q.z0 + u * 2.5, -s * Math.PI * .5, 'jog', t * .95 + q.ph, 'ro', 0, 1 - smooth(u * 4), 0, q.scale, q.jersey, q.skin, q.seed); } while (L.length && t - L[0].t1 > 1.5) L.shift();
    if (on) { drummer(0, .62, SHIP_Z + 8.25, 1); rings(0, 0, .1, 0); } else { drummer(0, K * 1.2, .62, 0); rings(0, 0, .1, 0); }
    const F = this.flying; for (const f of F) { f.t += dt; f.vy -= 9 * dt; f.x += f.vx * dt; f.vx *= Math.exp(-dt * .5); f.y = Math.max(0, (f.y || 0) + f.vy * dt); f.z += run.v * dt; f.a += f.va * dt; f.b += f.vb * dt; if (!f.y) { f.va *= .9; f.vb *= .9; } this.vehicle(f.k, f.x, f.y, f.z, f.yaw, f.a, f.b, f.id); } while (F.length && (F[0].t > 4 || F[0].z > 12)) F.shift();
    this.street(beat, G.hush);
  }
  view(f) {
    const { tall, B, w, run } = G, R = Math.min(this.rows, 13), K = smooth(this.shipK), e = f.eye, l = f.look, fov = tall ? 56 : 44; let quick = 2.4; const heat = w && run.k >= 0 ? (B < w.a ? 0 : B < w.c ? .8 : 0) : 0; e.set(0, (tall ? 3.7 : 3.1) + R * .15 + heat * .7, (tall ? 5.0 : 4.7) + R * .14 + heat * .5); l.set(0, .1, -3.2 - R * .24);
    if (G.mode === 'menu') { e.set(tall ? 2.5 : 3.4, 1.95 + Math.sin(G.t * .3) * .12, tall ? 3.6 : 3.4); l.set(tall ? -.35 : 1.2, tall ? -.75 : .55, -4.2); return { fov, quick: 30 }; }
    if (f.intro < 1) { const k = 1 - smooth(f.intro * 1.1 - .1); e.lerp(V1.set(tall ? 2.2 : 3.4, 1.5, 3.4), k); l.lerp(V2.set(0, 3.4, -14), k); if (f.intro < .06) quick = 60; }
    if (K > 0) { e.lerp(V1.set(2.3, tall ? 6.9 : 5.6, tall ? 9.8 : 9), K); l.lerp(V2.set(0, tall ? 1 : 1.2, -7), K); }
    if (G.hush) { e.lerp(V1.set(1.25, 2.35, 3.5), .85); l.lerp(V2.set(0, .85, -4), .85); quick = 1.5; }
    if (G.since < 2.4) { const u = smooth(G.since / .5) * smooth((2.4 - G.since) / .9); e.y += u * (tall ? 4.6 : 3.4); e.z += u * 2.6; l.z -= u * 4; quick = 5; }
    if (G.mode === 'over') { e.set(1.6, 2.3, 4.6); l.set(tall ? 0 : 1.6, tall ? -.9 : .5, -2.5); quick = 1.8; } return { fov, quick, roll: 0 };
  }
  mirror(size) { this.city.reflect(G.scene, G.cam, G.lookAt, size); }
}
