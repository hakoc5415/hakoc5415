// Chapter 3. Oslo, the middle of the night. Everybody sits down in front of the palace; every RO wakes another window, and at last the King.
import * as THREE from 'three';
import { LIGHT } from '../light.js';
import { Sets } from '../set.js';
import { Sky } from './sea.js';
import { Flags, FLAG } from '../flags.js';
import { glows } from '../glass.js';
import { G, add, remove, one, drummer, rings, confetti, seeded, phase, rnd, lerp, clamp, smooth, bump, setLight } from '../stage.js';
const V1 = new THREE.Vector3(), PZ = -49, DOOR = 48, C = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
export class King {
  static async load() {
    const c = new King(), B = G.base; c.id = 'king'; [c.sets, c.sky, c.kind] = await Promise.all([Sets.load(B, { palace: 'king/palace' }), Sky.load(B, 'oslo'), G.crowd.then((f) => f.cast(B, 'king'))]); c.flags = new Flags(6); c.glow = glows(24);
    // the windows wake from the outer ends towards the middle, ground floor first; the balcony door is the last of all
    const at = (i) => { const w = i - 2, b = Math.floor(w / 3), f = w % 3, x = b < 6 ? b - 9 : b < 12 ? b - 2 : b - 15; return [x, f]; }; c.order = Array.from({ length: 57 }, (_, i) => i + 2).filter((g) => g !== DOOR).sort((p, q) => { const [a, f] = at(p), [b, h] = at(q); return (9 - Math.abs(a)) + f * 1.4 + rnd(p) * 3.5 - ((9 - Math.abs(b)) + h * 1.4 + rnd(q) * 3.5); }); return c;
  }
  enter() { G.scene.add(this.sky.mesh); this.own = [add(this.sets.pool('palace', 1)), add(this.flags), add(this.glow)]; this.spot = { uFill: { value: new THREE.Color(1.7, 1.4, 1.1) }, uSun: { value: new THREE.Color(1.2, .8, .5) } }; this.king = one('king', this.spot); this.sky.u.uStars.value = 1; this.sky.u.uTone.value.setRGB(.030, .046, .098); this.lit = new Float32Array(64); this.pulse = 0; this.out = 0; this.wake = 0; for (let i = 0; i < 64; i++) this.sets.light(i + 1, 0); }
  leave() { G.scene.remove(this.sky.mesh); for (const p of [...this.own, ...this.king.pools]) remove(p); }
  drop() { this.sets.drop(); this.sky.drop(); G.fans.forget('king'); }
  wet = false; pace = 0; wind = .05; dim = .45; air = 'night'; expo = 1.15;
  people() { return 700; }
  drum() {}
  pulled(e, side) { this.pulse = 1; for (let i = 0; i < 9; i++) { const j = Math.floor(Math.random() * 6), x = (Math.floor(Math.random() * 9) - 4) * .98, z = -2.6 - j * 1.32; G.sparks.add({ x, y: .95, z: z + .3, vx: (Math.random() - .5) * .2, vy: .25, vz: -.7 - Math.random() * .5, g: -.1, drag: 1.4, life: .9 + Math.random() * .5, size: .16, grow: 2.6, c: [.42, .47, .60], a: .16, stay: true }); } }
  big() { this.pulse = 2.2; for (const s of [-1, 1]) for (let i = 0; i < 34; i++) G.sparks.add({ x: s * (6.4 + Math.random() * .5), y: .3, z: -14 - Math.random() * 1.5 - (i % 3) * 7, vx: (Math.random() - .5) * .6, vy: 2.2 + Math.random() * 1.8, vz: .2, g: -.4, drag: .5, life: 2.2 + Math.random(), size: .5, grow: 3, c: i % 3 ? [1.7, .16, .10] : [3.4, .9, .5], a: .34, stay: true }); if (G.run.frac > .8) confetti(90, 0, 11, PZ + 9, 20, 6, 5, [[.85, .03, .08], [.9, .9, .9], [.02, .06, .4]], true); }
  draw(dt) {
    const { t, run, w, folk } = G, menu = G.mode === 'menu', mine = w && w.ch === 2, f = menu ? .55 : mine ? run.frac : 1; this.wake = lerp(this.wake, Math.max(f, this.look || 0), 1 - Math.exp(-dt * 3)); this.pulse *= Math.exp(-dt * 3.2); const finale = mine && w.last && (G.B > w.c - 3 || run.frac > .93) || !mine && !menu, look = this.look = clamp((this.look || 0) + (mine && run.show && G.mode !== 'over' ? dt / .7 : -dt / .4)), hail = smooth(look), W = this.wake, S = this.sets;
    S.light(1, 1.6); const n = this.order.length; this.order.forEach((g, i) => { const on = i < W * (n + 1) - .5 ? 1 : 0; this.lit[g] += (on - this.lit[g]) * Math.min(1, dt * (on ? 9 : 3)); const flick = on && this.lit[g] < .9 ? .6 + .4 * Math.sin(t * 60 + g) : 1; S.light(g, this.lit[g] * flick * (.62 + .30 * rnd(g * 3.7) + this.pulse * .25) * (1 - G.dark * .35)); }); this.out = clamp(this.out + (finale ? dt / 1.6 : -dt)); S.light(DOOR, this.out * (1.5 + this.pulse * .3)); S.own.uMix.value = (smooth(W * 1.06) * .82 + this.pulse * .12 * W) * (1 - G.dark * .3) - this.out * .10;
    const k = S.own.uMix.value; setLight({ uSunDir: [0, .34, -.94], uSun: C([.30, .32, .42], [2.1, 1.38, .80], k), uSky: C([.17, .22, .36], [.24, .26, .36], k), uGround: C([.06, .06, .08], [.20, .14, .09], k), uFill: C([.85, .88, 1.1], [1.0, .86, .84], k), uFogC: [.03, .045, .085], uFogK: .0042, uFogE: 1.5, uFogSky: 0, uEnv: this.sky.env, uEnvMax: .35 + 1.2 * k });
    this.own[0].put(0, 0, PZ, 0); this.flags.put(.06, 23.8 + 3.4 + 0 - 2.2, PZ - 6, -.5 + .15 * Math.sin(t * .3), 4.2, FLAG.norway, .3, .10, .9);
    // everybody on the gravel, facing the palace
    const N = G.tall ? 5 : 10; for (let j = 0; j < 20; j++) for (let i = 5 - N; i <= 5 + N; i++) { const q = seeded(j * 23 + i + 9), x = (i - 5) * .98 + (rnd(j * 7 + i) - .5) * .16, z = -2.2 - j * 1.34 - Math.abs(i - 5) * .10, side = x < 0 ? 'L' : 'R', ph = phase(q, side, j * .010); if (rnd(j * 3.1 + i * 7.7) < .05) continue; let m = Math.max(G.roar, hail * .95) * (.8 + .2 * q.ph), A = 'roar', tA = G.beat * .5 + q.ph * .3; if (G.mode === 'over') { m = smooth(G.overT * 1.2 - q.lag * .6) * .55; tA = .75; } folk[q.kind](x, .02, z, (q.ph - .5) * .16, 'ro', ph + (ph === 0 ? .006 * Math.sin(t * 2 + q.ph * 6) + .006 : 0), A, tA, m, 0, q.scale, j % 7 === 3 && i % 3 === 0 ? 1 : 0, q.skin, q.seed); if (j < 9) G.decals.put(0, x, 0, z, 1.25, 1.5, .8); }
    // the King: out on the balcony, then he does it too, and then he waves to them all
    if (this.out > .01) { const u = this.out, z = lerp(PZ + .4, PZ + 3.35, smooth(u)), walk = u < 1 ? 1 : 0; let A = 'pull', tA = G.lastRo > 0 ? phase({ lag: .2, ph: .5 }, 'L') : 0, Bc = 'cheer', m = G.roar; let tB = t * (walk ? .7 : .9), yaw = Math.PI; if (walk) { Bc = 'jog'; m = 1; } else if (hail > 0) { if (G.roar > .5) { A = 'cheer'; tA = tB; } Bc = 'wave'; tB = t * .72; m = hail; yaw += hail * .30 * Math.sin((t - G.bigT) * .95); } this.king(0, 5.16, z, yaw, A, tA, Bc, tB, m, 0, 1.12, 0, 0, 0); G.decals.put(0, 0, 5.16, z, 1, 1, .7); }
    for (const x of [-13, 13]) for (const y of [14, 30, 46]) this.glow.put(x, 3.62, PZ + y, 5.5, 1, .55, .24, .30); for (const x of [-8.2, 8.2]) this.glow.put(x, 3.62, PZ + 7.4, 4, 1, .55, .24, .26); drummer(0, 0, .62, 0); rings(0, 0, .1, 0);
  }
  view(f) {
    const { tall } = G, e = f.eye, l = f.look; let fov = tall ? 58 : 44, quick = 2.6; e.set(tall ? .6 : 1.4, tall ? 3.6 : 3.0, tall ? 5.6 : 5.0); l.set(0, tall ? 3.3 : 3.4, -14);
    if (G.mode === 'menu') { e.set(tall ? 2.6 : 3.4, 2.0 + .1 * Math.sin(G.t * .3), 3.8); l.set(tall ? -.6 : 1.6, tall ? .2 : 2.6, -10); return { fov, quick: 30 }; }
    if (f.intro < 1) { const k = 1 - smooth(f.intro * 1.1 - .1); e.lerp(V1.set(0, 9.5, -8), k); l.lerp(V1.set(0, 8.5, -48), k); if (f.intro < .06) quick = 60; else quick = 5; }
    if (G.hush) { e.lerp(V1.set(1.1, 2.3, 3.6), .85); l.lerp(V1.set(0, 2.7, -8), .85); quick = 1.6; }
    if (this.out > .2 && !G.hush && G.since > 3) { l.y += 1.2; }
    if (G.since < 3.4) { const u = bump(G.since, 0, .7, 2.6, 3.4) * (this.out > .4 ? 1 : .35); e.lerp(V1.set(0, 7.2, -30.5), u); l.lerp(V1.set(0, tall ? 6.1 : 6.6, -47), u); quick = 4.2; if (this.out > .4) fov = lerp(fov, tall ? 34 : 26, u); }
    if (this.look > 0) { const u = smooth(this.look), KZ = PZ + 3.35, d = (G.B - G.w.big) * .12; e.lerp(V1.set(tall ? .7 - d : 1.2 - d, 6.9, KZ + 13), u); l.lerp(V1.set(tall ? 0 : 1.5, tall ? 7.22 : 7.0, KZ), u); fov = lerp(fov, tall ? 15.5 : 14, u); quick = 3.6; }   // close to him while he waves
    if (G.mode === 'over') { e.set(1.7, 2.3, 4.4); l.set(tall ? 0 : 1.6, 1.6, -8); quick = 1.8; } return { fov, quick };
  }
}
