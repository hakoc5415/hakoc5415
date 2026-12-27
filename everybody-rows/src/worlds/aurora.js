// Chapter 7. Homeward with the cup, up along the coast in the dark. Every RO goes up into the sky and comes back as light.
import * as THREE from 'three';
import { LIGHT } from '../light.js';
import { Sea } from './sea.js';
import { Matte } from '../matte.js';
import { Aurora } from '../aurora.js';
import { Carving } from '../carving.js';
import { glows } from '../glass.js';
import { make } from '../forge.js';
import { Ships, SHIP_Z, SHIP_GAP } from '../ship.js';
import { G, add, remove, drummer, spray, lerp, clamp, smooth, bump } from '../stage.js';
const V1 = new THREE.Vector3(), Q = new THREE.Vector3(), FLEET = 3;
export class North {
  static async load() { const c = new North(), B = G.base; c.id = 'aurora'; [c.sea, c.ships, c.land, c.whale] = await Promise.all([Sea.load(B, G.renderer, ['night']), Ships.load(B), Matte.load(B, 'sea/winter'), Carving.load(B, 'sea/whale', 2, { dyn: true, gloss: .75, wet: 60 })]); c.sky = await Aurora.load(); c.glow = glows(24); return c; }
  enter() { make(G.props, 'cup'); G.scene.add(this.sea.group, this.land.mesh); this.sea.vcam.layers.enable(2); this.ships.enter(); this.own = [add(this.glow), this.cup = add(G.props.pool('cup', 1), 0), add(this.whale, 0)]; this.sea.weather('night', 1); this.sea.under('night'); LIGHT.uEnvMax.value *= .030; LIGHT.uSunDir.value.set(-.42, .62, -.36).normalize(); const u = this.sea.su; u.uTone.value.setRGB(.020, .030, .058); u.uStars.value = 1.1; u.uAur.value = this.sky.out.texture; const m = this.land.u; m.uAdd.value = 1; m.uShift.value.set(-60, 0, 0); m.uAir.value = .16; G.mirror = true; this.S0 = G.S; this.pow = .1; this.breach = -99; }
  leave() { G.scene.remove(this.sea.group, this.land.mesh); this.ships.leave(); for (const p of this.own) remove(p); G.mirror = false; LIGHT.uFogSky.value = 0; }
  drop() { this.sea.drop(); this.ships.drop(); this.land.drop(); this.sky.drop(); this.whale.drop(); }
  wind = .07; dim = .5; air = 'north'; people() { return 48; } drum() {}
  pulled(e, side) { const w = e.perfect ? 1.1 : .7, g = this.pow; for (const s of side ? [side === 'L' ? -1 : 1] : [-1, 1]) spray(9 * w, s * 3.1, 0, 2, 18, w, [.10 + .12 * g, .20 + .55 * g, .20 + .30 * g]); this.sky.pulse(e.perfect ? 1 : .6); this.kick = 1; }
  big() { for (const s of [-1, 1]) spray(26, s * 2.4, 1, 3.4, 40, 2, [.2, .8, .5], .4); this.sky.pulse(2.2); this.kick = 2.5; this.breach = G.t + .2; }
  lamp(i, x, y, z, size, k) { Q.set(x, y, z).applyMatrix4(LIGHT.uDeck.value[i]); this.glow.put(Q.x, Q.y, Q.z, size, 1, .58, .24, k); }
  draw(dt) {
    const { t, S, run, w } = G, mine = w && w.ch === 6 && G.mode !== 'menu', f = mine ? run.frac : G.mode === 'menu' ? .75 : 1; this.kick = (this.kick || 0) * Math.exp(-dt * 1.6); this.pow = lerp(this.pow, (.10 + .95 * smooth(f * 1.02)) * (1 - G.dark * .55) + this.kick * .22, 1 - Math.exp(-dt * 4)); const p = this.pow, s = (S - this.S0) * .8;
    this.sky.u.uWarm.value = smooth((f - .45) * 1.8); this.sky.render(t * 1.0 + s * .15); this.sea.su.uAurK.value = p * .85; this.sea.update(S, t); const u = this.sea.u; u.uWake.value = clamp(run.v / 9) * .45; u.uShips.value = FLEET; this.land.update(s); this.land.u.uTone.value.setRGB(2.4, 2.4, 2.5); this.land.u.uToneB.value.setRGB(.55, .62, .60); this.land.u.uAdd.value = Math.max(.001, p * 1.1);
    LIGHT.uSky.value.setRGB(.09 + .06 * p, .13 + .55 * p, .22 + .28 * p); LIGHT.uFill.value.setRGB(.62 + .10 * p, .52 + .38 * p, .46 + .16 * p); LIGHT.uSun.value.setRGB(.55, .68 + .25 * p, .95);
    for (let i = 0; i < FLEET; i++) { this.ships.ride(i, this.sea, 1, dt); const z = -i * SHIP_GAP, fl = .9 + .1 * Math.sin(t * 13 + i * 2) * Math.sin(t * 7.3); this.lamp(i, .0, 3.7, z + SHIP_Z + 10.6, 2.6, .55 * fl); this.lamp(i, 0, 5.0, z + SHIP_Z - 9.6, 2.0, .35 * fl); this.lamp(i, 1.5, 1.75, z + SHIP_Z + 5.2, 1.3, .4 * fl); this.lamp(i, -1.5, 1.75, z + SHIP_Z + 5.2, 1.3, .4 * fl); this.lamp(i, -1.6, 1.7, z + SHIP_Z - 4.5, 1.2, .3 * fl); this.lamp(i, 1.6, 1.7, z + SHIP_Z - 4.5, 1.2, .3 * fl); } this.ships.draw(FLEET, 16);
    drummer(0, .62, SHIP_Z + 8.25, 1); G.rings.length = 0; this.cup.put(.78, .64, SHIP_Z + 8.0, t * .15, 0, 0, 11.35); this.lamp(0, .78, 1.05, SHIP_Z + 8.0, 1.2, .16);
    // a whale keeps the ships company
    if (t - this.breach < 4.2) { const v = (t - this.breach) / 3.4, x = 13, z = SHIP_Z - 32 + v * 5, y = -8 + 19 * Math.sin(Math.PI * clamp(v * .93 + .03)) - 1.5; if (y > -9) { this.whale.put(x, y, z, .55, 1.25, lerp(1.25, -.95, smooth(v * 1.02)), lerp(.2, 2.2, smooth(v * 1.1)), -.035); const up = v < .42 ? 1 : v > .72 && v < .95 ? 2.6 : .12; for (let i = 0; i < 5 * up; i++) { const r = Math.random() * 6.28, q = 1.5 + Math.random() * 2.6; G.sparks.add({ x: x + Math.cos(r) * q, y: .3, z: z + Math.sin(r) * q, vx: Math.cos(r) * (1 + up * 1.6) * Math.random(), vy: 4 + Math.random() * 4 * Math.min(up, 2), vz: Math.sin(r) * 2, g: 9, life: 1 + Math.random() * .7, size: .5 + Math.random() * .5, grow: 1.8, c: [.16, .55 * p + .2, .40 * p + .2], a: .5 }); } } }
    else { const v = (t * .06) % 1, y = -1.9 + 1.75 * Math.max(0, Math.sin(v * Math.PI * 2)) ** 1.5; if (y > -1.7) this.whale.put(-13, y, SHIP_Z - 20 + v * 6, -.1, 1.0, .18 * Math.cos(v * Math.PI * 2), 0, -.02); }
    if (Math.random() < dt * 14) G.sparks.add({ x: (Math.random() - .5) * 12, y: 6.5, z: 3 - Math.random() * 16, vx: -.4 + Math.random() * .3, vy: -.6 - Math.random() * .4, vz: .3, g: 0, life: 7, size: .035 + Math.random() * .03, k: 0, c: [.8, 1, 1.1], a: .8, stay: true });
  }
  view(f) {
    const { tall } = G, h = this.ships.y[0] || 0, e = f.eye, l = f.look; let quick = 2.6; const fov = tall ? 62 : 46, roll = this.ships.roll[0] * .35;
    if (G.mode === 'menu') { e.set(tall ? 4.6 : 6.4, 2.9 + h * .7, tall ? 5.4 : 4.2); l.set(tall ? -1.6 : 1.8, tall ? 1.2 : 3, -9); return { fov, quick: 30, roll }; }
    e.set(tall ? 1.2 : 2.4, (tall ? 4.7 : 3.9) + h * .8, tall ? 10.2 : 9.0); l.set(0, (tall ? 4.6 : 3.9) + h * .5, -11);
    if (f.intro < 1) { const k = 1 - smooth(f.intro * 1.08 - .08); e.y -= k * 2.2; e.x += k * 7; l.y += k * 9; quick = f.intro < .06 ? 60 : 5; }
    if (G.hush) { e.lerp(V1.set(tall ? 1.1 : 1.5, 3.3 + h * .9, 4.9), .85); l.lerp(V1.set(0, 2.2 + h * .7, -6), .85); quick = 1.6; }
    if (G.since < 3) { const u = bump(G.since, 0, .5, 2, 3); e.y += u * 1.2; e.z += u * 2.2; l.y += u * 4.2; l.x += u * (tall ? 2.5 : 1.5); quick = 4.2; }
    if (G.mode === 'over') { e.set(1.8, 3.1 + h, 5.2); l.set(tall ? 0 : 1.6, 1.4 + h, -5); quick = 1.8; } return { fov, quick, roll };
  }
  mirror(size) { this.sea.reflect(G.scene, G.cam, G.lookAt, size); }
}
