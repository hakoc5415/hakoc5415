// Chapter 1. Three longships leave a harbour in a Norwegian fjord and row across the Atlantic to New York.
import * as THREE from 'three';
import { LIGHT, breathe } from '../light.js';
import { Sea, SEAS } from './sea.js';
import { Sets } from '../set.js';
import { Matte } from '../matte.js';
import { Flags, FLAG } from '../flags.js';
import { Carving } from '../carving.js';
import { gulls, flock, rain, falls } from '../life.js';
import { Ships, SHIP_Z, SHIP_GAP } from '../ship.js';
import { G, add, remove, drummer, rings, spray, confetti, seeded, rnd, lerp, clamp, smooth, bump } from '../stage.js';
const FLEET = 3, V1 = new THREE.Vector3();
// what is where: metres to the side, metres ahead
const ICE = [['spire', -26, 70, 1.1, .4], ['bit', -7.5, 34, 1, 1.2], ['bit2', 9, 48, 1.2, .3], ['table', 44, 120, 1.25, .5], ['bit', 12, 84, 1.6, 2.2], ['arch', -46, 185, 1.7, 1.15], ['bit2', -11, 104, .9, 4], ['spire', 31, 215, 1.5, 2.4], ['bit', -14, 142, 1.3, 5], ['table', -78, 300, 1.6, 2.1], ['bit2', 10, 150, 1.5, 1.7], ['spire', -20, 320, 1.3, 4.1], ['arch', 60, 380, 1.9, 1.9], ['table', 10, 520, 1.8, .2], ['bit', 8.5, 190, 1.1, .9], ['bit2', -9.5, 232, 1.4, 2.9]];
const LADY = [-46, 330];
export class Voyage {
  static async load() {
    const c = new Voyage(), B = G.base; c.id = 'voyage'; [c.sea, c.ships, c.town, c.fjord, c.whale] = await Promise.all([Sea.load(B, G.renderer, ['fjord', 'ocean']), Ships.load(B), Sets.load(B, { village: 'sea/village' }), Matte.load(B, 'sea/fjord'), Carving.load(B, 'sea/whale', 2, { dyn: true, gloss: .5, wet: 60 })]);
    // the rest of the ocean arrives while you row out of the fjord
    c.later = Promise.all([c.sea.sky('storm'), c.sea.sky('ice'), c.sea.sky('coast'), Promise.all(['spire', 'table', 'arch', 'bit', 'bit2'].map((k) => Carving.load(B, 'sea/ice_' + k, 8, { wet: 1.2, gloss: .35 }).then((q) => [k, q]))).then((l) => { c.ice = Object.fromEntries(l); for (const [, q] of l) q.u.uTone.value.setRGB(.60, .64, .70); }), Carving.load(B, 'sea/liberty', 1, { gloss: .1 }).then((q) => { c.lady = q; }), Matte.load(B, 'sea/nyc').then((m) => { c.nyc = m; m.u.uAir.value = .20; m.u.uShift.value.x = 215; })]).then(() => { c.whole = true; if (c.on) c.rest(); });
    c.gulls = gulls(26); await breathe(); c.flags = new Flags(40); c.rain = rain(1500); c.waterfall = falls(c.fjord.h.falls || [], c.sea.u.uFoam.value, c.fjord.u.uS, c.sea.u.uTime); return c;
  }
  enter() { this.on = true; const s = G.scene; s.add(this.sea.group, this.rain, this.fjord.mesh, this.waterfall); this.sea.vcam.layers.enable(2); this.ships.enter(); this.houses = add(this.town.pool('village', 1), 0); for (const p of [this.gulls, this.flags, this.whale]) add(p, p === this.whale ? 0 : 1); G.mirror = true; if (this.whole) this.rest(); this.go('fjord'); this.S = 0; this.S0 = G.S; this.bolt = 0; this.breach = -99; }
  rest() { if (this.full) return; this.full = true; for (const k in this.ice) add(this.ice[k], 0); add(this.lady, 0); G.scene.add(this.nyc.mesh); this.scene(this.here); }
  leave() { this.on = false; const s = G.scene; s.remove(this.sea.group, this.rain, this.fjord.mesh, this.waterfall); this.ships.leave(); for (const p of [this.houses, this.gulls, this.flags, this.whale]) remove(p); if (this.full) { for (const k in this.ice) remove(this.ice[k]); remove(this.lady); s.remove(this.nyc.mesh); } G.mirror = false; LIGHT.uVeil.value = 0; LIGHT.uFogSky.value = 0; }
  drop() { this.ships.drop(); this.town.drop(); this.fjord.drop(); this.whale.drop(); this.later.then(() => { for (const k in this.ice) this.ice[k].drop(); this.lady.drop(); this.nyc.drop(); this.sea.drop?.(); }); }
  get air() { return this.here === 'coast' ? 'fjord' : this.here; }
  people() { return 48; }
  // one stretch of the crossing to the next, behind a bank of fog or a wall of rain
  go(name) { this.here = name; this.sea.weather(name, 1); this.sea.under(SEAS[name].sky); this.scene(name); this.from = G.S; this.look = LIGHT.uFogC.value; }
  scene(n) { const f = n === 'fjord', c = n === 'coast'; this.fjord.mesh.visible = f; this.waterfall.visible = f; if (this.full) this.nyc.mesh.visible = c; }
  want() { const r = G.run, w = G.w; if (!w || r.k < 0) return 'fjord'; const n = w.ch === 0 ? w.j : 3, B = G.B - w.pre; if (n === 0) return B > 30.2 ? 'ocean' : 'fjord'; if (n === 1) return B > 30.2 ? 'ice' : B > 11 ? 'storm' : 'ocean'; if (n === 2) return B > 30.2 ? 'coast' : 'ice'; return 'coast'; }
  pulled(e, side) { const w = e.perfect ? 1.1 : .7; for (const s of side ? [side === 'L' ? -1 : 1] : [-1, 1]) { spray(9 * w, s * 3.1, 0, 2, 18, w, this.here === 'coast' ? [1, .86, .68] : [.93, .97, 1]); } }
  big() { for (const s of [-1, 1]) spray(26, s * 2.4, 1, 3.4, 40, 2, [.95, .98, 1], .4); if (this.here === 'storm') this.strike(1, .05); if (this.here === 'ice' || this.here === 'ocean') this.breach = G.t + .15; if (this.here === 'coast') confetti(70, 0, 6, -4, 16, 7, 34); }
  drum() {}
  // lightning stands where one is looking, and what is heard is what was seen: the thunder follows after so many seconds
  strike(k, after) { const m = G.cam.matrixWorld.elements, half = Math.atan(Math.tan(G.cam.fov * Math.PI / 360) * G.cam.aspect) * 57.3; this.bolt = k; this.sea.su.uBoltAt.value.set(Math.atan2(-m[8], m[10]) * 57.3 + (Math.random() < .5 ? -1 : 1) * (.18 + .62 * Math.random()) * half, 26 + Math.random() * 16, Math.random() * 90); this.rumble = [G.t + after, k]; }
  draw(dt) {
    const { t, S } = G, sea = this.sea, u = sea.u, veil = LIGHT.uVeil, next = this.want(), change = next !== this.here && (this.whole || next === 'ocean'); if (change) { veil.value = Math.min(1.6, veil.value + dt * 2.2); LIGHT.uVeilC.value.setRGB(...(next === 'storm' ? [.20, .235, .27] : this.here === 'storm' ? [.42, .50, .56] : next === 'coast' ? [1.0, .74, .52] : [.80, .88, .96])); if (veil.value >= 1.6) this.go(next); } else veil.value = Math.max(0, veil.value - dt * (this.here === 'fjord' ? 3 : .85));
    const s = (S - this.from) * (this.here === 'fjord' ? 1.15 : 1.5), storm = this.here === 'storm'; this.s = s; sea.update(S, t); u.uWake.value = clamp(G.run.v / 9) * .9; u.uShips.value = FLEET; const w = SEAS[this.here]; const want = storm ? 1 : 0; this.wet = lerp(this.wet || 0, want, 1 - Math.exp(-dt * 2)); u.uRain.value = this.wet; this.rain.visible = this.wet > .02; this.rain.u.uK.value = this.wet; this.rain.u.uTime.value = t; this.rain.u.uGo.value = S;
    // lightning: now and then by itself, always with the big RO
    if (storm && Math.random() < dt * .16 && this.bolt < .05 && !this.rumble) this.strike(.75, .35 + Math.random() * .8); if (this.rumble && G.t >= this.rumble[0]) { if (G.mode === 'run') G.sound.thunder(.45 + .45 * this.rumble[1], 0); this.rumble = null; } const f = this.bolt > .02 ? this.bolt * (.6 + .4 * Math.sin(t * 47)) : 0; this.bolt *= Math.exp(-dt * 3.4); sea.su.uBolt.value = f; LIGHT.uSky.value.setRGB(w.dome[0] + f * 1.6, w.dome[1] + f * 1.8, w.dome[2] + f * 2.2);
    for (let i = 0; i < FLEET; i++) this.ships.ride(i, sea, 1, dt); this.ships.draw(FLEET, 16);
    drummer(0, .62, SHIP_Z + 8.25, 1); for (const r of G.rings) if (!r.done) { r.done = 1; } G.rings.length = 0;
    this['at_' + (storm ? 'ocean' : this.here)](s, t, dt);
    if (t - this.breach < 4.2) this.whaleUp((t - this.breach) / 3.4, s);
  }
  at_fjord(s, t) {
    this.fjord.update(s); this.houses.put(0, 0, s); const F = this.flags, wind = -.35; for (const [x, y, z, L, ph] of [[-9.8, 4.5, 8.7, 2.6, .1], [-9.6, 49.5, 8.7, 2.6, .5], [30.5, 58.5, 13, 3, .8]]) F.put(x + .05, z - L * .727 - .1, s - y, wind + .1 * Math.sin(t * .4 + ph * 9), L, FLAG.norway, ph, .10, 1.2);
    // half the village stands on the quay to wave them off
    for (let i = 0; i < 74; i++) { const y = 2.5 + (i * .618034 % 1) * 58, x = -7.85 - 2.7 * rnd(i * 3.3) ** 1.4, z = s - y, q = seeded(i + 200); if (z > 8 || z < -80) continue; const face = Math.atan2(-(0 - x), -(SHIP_Z - z)), w = rnd(i * 5.1); G.folk[q.kind](x, 1.25, z, face, w < .4 ? 'wave' : 'cheer', t * (w < .4 ? .55 : .8) + q.ph, 'ready', t * .5, G.roar > 0 ? 0 : .12, 0, q.scale, q.jersey, q.skin, q.seed); G.decals.put(0, x, 1.25, z, 1, 1, .6); if (i % 7 === 0) F.put(x + .3, 2.75, z, wind + q.ph, .62, FLAG.norway, q.ph, .1, 1); }
    flock(this.gulls, 14, t, 6, 11, -26, 17, 1); flock(this.gulls, 6, t, -7, 6.5, -9, 8, 4);
  }
  at_ocean(s, t) { if (this.here === 'ocean') flock(this.gulls, 9, t, 3, 7, -22, 13, 2); }
  at_ice(s, t) { if (!this.full) return; const sea = this.sea; for (const [k, x, y, size, yaw] of ICE) { const z = s - y - 26; if (z > 14) continue; const small = k[0] === 'b', h = small ? sea.height(x, z) * .8 : 0; this.berg(k, x, h - (small ? .15 : .3), z, yaw + (small ? Math.sin(t * .1 + y) * .3 : 0), size, small ? Math.sin(t * .8 + y) * .04 : 0); } flock(this.gulls, 7, t, -8, 10, -30, 14, 7); }
  berg(k, x, y, z, yaw, size, roll) { this.ice[k].put(x, y, z, yaw, size, 0, roll); }
  at_coast(s, t) {
    if (!this.full) return; this.nyc.update(s); const [x, y] = LADY; this.lady.put(x, 0, s - y, -.12, 1); flock(this.gulls, 16, t, -5, 10, -30, 18, 5);
    // two fire boats greet the ships with their water cannons
    for (const [sx, y0] of [[1, 120], [-1, 165]]) { const X = sx * 30, z = s * .8 - y0; if (z > 0) continue; for (let i = 0; i < 2; i++) G.sparks.add({ x: X, y: 3, z, vx: -sx * (3 + Math.random() * 3), vy: 15 + Math.random() * 3, vz: (Math.random() - .5) * 2, g: 9.8, life: 2.9, size: .55, grow: 3.4, c: [1.1, .86, .66], a: .30, stay: false }); }
  }
  // up out of the deep, over on its back, and down in a wall of white
  whaleUp(u, s) {
    const x = 13.5, z0 = SHIP_Z - 34 + u * 5, y = -8 + 19 * Math.sin(Math.PI * clamp(u * .93 + .03)) - 1.5, a = lerp(1.25, -.95, smooth(u * 1.02)); if (y < -9) return; this.whale.put(x, y, z0, .55, 1.25, a, lerp(.2, 2.2, smooth(u * 1.1)), -.035); const up = u < .42 ? 1 : u > .72 && u < .95 ? 2.6 : .12; for (let i = 0; i < 5 * up; i++) { const r = Math.random() * 6.28, q = 1.5 + Math.random() * 2.6; G.sparks.add({ x: x + Math.cos(r) * q, y: .3, z: z0 + Math.sin(r) * q, vx: Math.cos(r) * (1 + up * 1.6) * Math.random(), vy: 4 + Math.random() * 4 * Math.min(up, 2), vz: Math.sin(r) * 2, g: 9, life: 1 + Math.random() * .7, size: .5 + Math.random() * .5, grow: 1.8, c: [.92, .97, 1], a: .55 }); }
  }
  view(f) {
    const { tall, B, w, run } = G, h = this.ships.y[0] || 0, e = f.eye, l = f.look; let fov = tall ? 60 : 44, quick = 2.6; const K = this.here;
    if (G.mode === 'menu') { const a = .5 + .5 * Math.sin(G.t * .07); e.set(tall ? 4.6 : 6.4, 2.9 + .4 * Math.sin(G.t * .2) + h * .7, tall ? 5.4 : 4.2); l.set(tall ? -1.6 : 1.8, tall ? -.4 : 1.6, -9); return { fov: tall ? 62 : 46, quick: 30, roll: this.ships.roll[0] * .3 }; }
    e.set(tall ? 1.3 : 2.6, (tall ? 5.6 : 4.5) + h * .8, tall ? 9.6 : 8.6); l.set(0, (tall ? 1.5 : 1.7) + h * .5, -11); if (K === 'coast') l.x = tall ? -1.6 : -1;
    if (f.intro < 1) { const k = 1 - smooth(f.intro * 1.08 - .08), up = this.here === 'fjord'; if (up) { e.x += k * 9; e.y += k * 15; e.z += k * 17; l.y += k * 3; l.z -= k * 16; l.x -= k * 3; quick = f.intro < .06 ? 60 : 6; } }
    if (G.hush) { e.lerp(V1.set(tall ? 1.1 : 1.5, 3.4 + h * .9, 4.8), .85); l.lerp(V1.set(0, 1.5 + h * .7, -6), .85); quick = 1.6; }
    if (G.since < 2.6) { const u = bump(G.since, 0, .5, 1.7, 2.6); e.y += u * 2.6; e.z += u * 2.4; l.y += u * 1.6; if (K === 'ice' || K === 'ocean') l.x += u * (tall ? 4 : 2); if (K === 'coast') l.y += u * 3; quick = 4.5; }
    if (G.mode === 'over') { e.set(1.8, 3.1 + h, 5.2); l.set(tall ? 0 : 1.6, .4 + h, -5); quick = 1.8; } return { fov, quick, roll: this.ships.roll[0] * .35 + this.ships.pitch[0] * 0 };
  }
  mirror(size) { this.sea.reflect(G.scene, G.cam, G.lookAt, size); }
}
