// What every chapter shares: the people, how a whole crowd moves to boom, boom, RO, the drummer, water, light and confetti.
import { CASTS, SHIRTS } from './goods.js';
import * as THREE from 'three';
import { LIGHT } from './light.js';
import { Decals, Sparks } from './fx.js';
import { Me } from './me.js'; import { lookOf } from './look.js';
export const KINDS = ['lars', 'ingrid', 'bjorn'], rnd = (a) => { const x = Math.sin(a * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); }, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, bump = (x, a, b, c, d) => smooth((x - a) / (b - a)) * smooth((d - x) / (d - c));
const still = { from: 1, to: 1, t0: -9, dur: .1, miss: false }, at = (g, T) => lerp(g.from, g.to, smooth((T - g.t0) / g.dur));
// t: seconds, vis: the moment of the song you see now, S: metres rowed, k*: how much of something there is just now
export const G = {
  base: 'assets/', t: 0, vis: 0, S: 0, dt: 0, beat: 0, B: 0, w: null, kick: 0, shake: 0, sway: 0, dark: 0, flash: 0, roar: 0, hush: 0, since: 99, bigT: -9, lastRo: -9, lastBoom: -9, mode: 'load', run: null, mirror: false, wet: true, pools: [], rings: [], test: false, tall: true,
  renderer: null, scene: null, cam: null, fans: null, props: null, decals: null, sparks: null, sound: null, ui: null, career: null, hero: {}, folk: {}, P: {}, body: { L: [still, still], R: [still, still] },
};
export const seeded = (i) => ({ id: i, kind: KINDS[((i % 3) + 3) % 3], seed: i * 1.7, jersey: 0, skin: Math.floor(rnd(i * 7.7) * 4) / 3 * .9, scale: .95 + rnd(i * 5) * .09, ph: rnd(i * 2.3), lag: rnd(i * 9.1), side: i % 2 ? 1 : -1 });
// people from everywhere: more and more colours, fewer red shirts
export const person = (i) => ({ ...seeded(i), jersey: rnd(i * 3.1) < .13 ? 1 : rnd(i * 4.3) < clamp((i - 40) / 160, 0, .34) ? 2 + Math.floor(rnd(i * 6.1) * 5) : 0 });
export const add = (p, layer = 1) => { G.pools.push(p); p.mesh.name = p.name; p.mesh.layers.set(layer); G.scene.add(p.mesh); return p; };
export const remove = (p) => { const i = G.pools.indexOf(p); if (i >= 0) G.pools.splice(i, 1); G.scene.remove(p.mesh); };
export function people(kind, sizes = [16, 34, 70, 170, 80], own = {}) {   // four levels of detail by distance, and a light double for mirrors
  const F = G.fans, full = add(F.pool(kind, 1, sizes[0], own)), near = add(F.pool(kind, 2, sizes[1], own)), mid = add(F.pool(kind, 3, sizes[2], own)), low = add(F.pool(kind, 4, sizes[3], own)), mir = sizes[4] ? add(F.pool(kind, 3, sizes[4]), 2) : null, c = G.at = G.at || new THREE.Vector3();
  const put = (x, y, z, ...q) => { const dx = x - c.x, dy = y - c.y, dz = z - c.z, d = dx * dx + dy * dy + dz * dz; let L = d < 78 ? 0 : d < 230 ? 1 : d < 620 ? 2 : 3; const l = [full, near, mid, low]; while (L < 3 && l[L].n >= l[L].max) L++; l[L].put(x, y, z, ...q); if (G.mirror && mir && d < 620 && mir.n < mir.max) mir.put(x, y, z, ...q); }; put.pools = [full, near, mid, low, mir].filter(Boolean); [full, near, mid, low].forEach((p, i) => { p.mesh.renderOrder = -4 + i; }); return put;   // people first, near ones before far ones: what they hide need not be painted
}
// somebody there is only one of, a king or a god: the finest model, much longer than for one of many. But at the far end of a hall, smaller than a fingernail, the next ones do
export function one(kind, own = {}) { const c = G.at = G.at || new THREE.Vector3(), P = [0, 1, 2].map((l) => add(G.fans.pool(kind, l, 1, own))), put = (x, y, z, ...q) => { const d = Math.hypot(x - c.x, y - c.y, z - c.z); P[d < 24 ? 0 : d < 48 ? 1 : 2].put(x, y, z, ...q); }; for (const p of P) p.mesh.renderOrder = -4; put.pools = P; return put; }
function hero(k) { if (G.hero[k]) return; const a = add(G.fans.pool(k, 0, 2)), b = add(G.fans.pool(k, 1, 2), 2); G.hero[k] = (...q) => { a.put(...q); if (G.mirror) b.put(...q); }; }
// the clothes of those who have a model of their own, and which of them they wear at the drum
export const KIT = [[1.05, .035, .06], [.05, .45, .16], [1.1, .8, .05], [.95, .35, .04]], WOOL = [[1.05, .62, .20], [.95, .24, .16], [.36, .52, .92], [.52, .72, .34], [.72, .50, .36], [.42, .42, .46]];
const DRESSED = { player: [1, KIT], viking: [2, WOOL] };
// your own drummer is put together anew whenever something about it has changed
async function mine(fans) { const l = lookOf(G.career.d, G.land?.()); if (!l) throw new Error('nobody yet'); const me = fans.me ??= new Me(fans, G.base); await me.wear(l); fans.kinds.me = me; }
const asked = {}; export const model = (fans, k) => k === 'me' ? mine(fans) : asked[k] ??= (async () => { if (!CASTS.includes(k)) return; fans.kept.add(k); await fans.cast(G.base, k, DRESSED[k]?.[1]); })().catch((e) => { delete asked[k]; throw e; });
// another drummer: the model is fetched first, until then the old one keeps drumming
export async function drums(k) { await model(G.fans, k); hero(k); }
export function setup() {
  for (const k of KINDS) { hero(k); G.folk[k] = people(k); } if (G.fans.kinds[G.career.d.lead]) hero(G.career.d.lead);
  for (const [k, M] of [['oar', 52], ['drum', 3]]) { const p = add(G.props.pool(k, M), 0); G.P[k] = (...q) => p.put(...q); }
  G.decals = new Decals(260); G.sparks = new Sparks(420); for (const o of [G.decals, G.sparks]) { o.mesh.layers.set(1); G.scene.add(o.mesh); }
}
// ---------- boom, boom, RO, as the bodies do it: on the first boom everybody comes forward, on the second they reach out, on the RO they pull.
// One movement per side, each body a hair behind the next. 0: arms far out. .30: pulled through, lying back. on to 1: forward again
export function calm() { G.body.L = [still, still]; G.body.R = [still, still]; G.lastRo = G.bigT = G.lastBoom = -9; G.dark = G.flash = G.kick = G.shake = G.sway = 0; G.rings.length = 0; }
export function move(side, to, dur, miss = false) { const { body, vis } = G; for (const s of side ? [side] : ['L', 'R']) { const g = body[s][0]; let from = at(g, vis); if (to <= .30) { from = from >= .999 ? 0 : from > .30 ? .30 * (1 - (from - .30) / .70) : from; } else if (from < .30) from = to >= .999 && from < .05 ? 1 : .30 + .70 * (1 - from / .30); if (from > to && to > .30) to = from; body[s] = [{ from, to, t0: vis, dur, miss }, g]; } }
export function phase(q, side, late = 0) { const [g, was] = G.body[side], T = G.vis - late - q.lag * (g.miss ? .30 : .045), v = T >= g.t0 ? at(g, T) : at(was, T), w = g.miss && T >= g.t0 ? v * (.45 + .5 * q.ph) : v; return w >= .999 ? 0 : w; }
export const toShip = (p) => p < .30 ? p / .30 * .42 : .42 + (p - .30) / .70 * .58;
export const beats = () => { const o = [], r = G.run; for (const w of [r.waves[r.k], r.waves[Math.max(0, r.k + 1)]]) if (w) o.push(...w.notes); return o; };
export function drumPhase() { const T = G.vis; let a = -9, b = 1e9; for (const n of beats()) if (n.type === 'drum') { if (n.t <= T) a = Math.max(a, n.t); else b = Math.min(b, n.t); } const since = T - a, till = b - T; return till < .16 ? lerp(.5, 1, smooth(1 - till / .16)) : Math.min(.5, since / .26 * .5); }
// what all faces do just now: mouths open on the RO (and stay open while one is held), glad after a good stroke, sad after a bad one, singing when a place is done
// mouths are shut and faces calm; only the RO itself opens them, for less than half a second. Who is glad smiles with his lips closed
export function faces(dt, run) { const u = G.vis - G.lastRo, f = G.fans.now.value, base = G.mode === 'meet' ? .35 : G.mode === 'over' ? G.done ? .6 : -.45 : G.roar > 0 || run?.blaze > 0 ? .5 : .12; G.mood = (G.mood ?? 0) + (base - (G.mood ?? 0)) * (1 - Math.exp(-dt * 1.3)); f.set(run?.hold ? .5 : run?.rush && !run.rush.done ? .15 + .15 * Math.sin(G.t * 21) : u >= 0 && u < .42 ? .7 * smooth(u / .06) * smooth((.42 - u) / .22) : 0, clamp(G.mood, -1, 1), 0, 0); }
// who drums, and in which clothes
export const dressed = () => { const k = G.hero[G.career.d.lead] ? G.career.d.lead : 'lars'; return [k, CASTS.includes(k) ? DRESSED[k]?.[0] || 0 : SHIRTS[G.career.d.wear] || 0]; };
// you, at the drum: sticks down on every boom, both arms up on the RO. The drum stands before the belly, not in it; and a step further away while one looks at who drums
export function drummer(x, y, z, deck = 0, drum = true, yaw = 0, fall = 0) {
  const [lead, dress] = dressed(); G.spot = [x, y, z, yaw, deck]; let c = 'drum', kt = G.mode === 'over' ? .5 : drumPhase(), m = 0; if (G.hush && G.w && G.B < G.w.c + 1.6) m = smooth(G.dark * 1.3); { const u = G.vis - G.lastRo; if (u >= 0 && u < .55) m = Math.max(m, smooth(u / .11) * smooth((.55 - u) / .24)); } if (G.roar > 0) m = G.roar; if (G.mode === 'meet') { c = 'wave'; kt = G.meet * .42; m = 0; } G.hero[lead](x, y, z, yaw, c, kt, G.roar > 0 ? 'cheer' : 'ready', G.roar > 0 ? G.beat : G.t * .5, m, 0, 1 + deck * 10, dress, 0, 0);
  if (drum) { const s = Math.sin(yaw), k = Math.cos(yaw), d = G.mode === 'meet' ? .80 : .66; G.P.drum(x - s * d, y + .62, z - k * d, yaw, 0, 0, 1.12 + deck * 10); G.decals.put(0, x - s * (d - .04), y, z - k * (d - .04), 1.7, 1.5, .85 * (1 - fall), 0, 0, 0, 0, deck * 10); G.decals.put(0, x, y, z + .1, 1.2, 1.2, .8 * (1 - fall), 0, 0, 0, 0, deck * 10); }
}
export const rings = (x, y, z, deck = 0, far = 1) => { const R = G.rings; for (let i = R.length - 1; i >= 0; i--) { const r = R[i], u = (G.t - r.t) / (r.big ? 1.2 : .8); if (u > 1) { R.splice(i, 1); continue; } if (u < 0) continue; const d = (2 + u * (r.big ? 34 : 15)) * far; G.decals.put(1, x, y + .015, z, d, d, (1 - u) * .55 * r.a, 1.5, r.big ? .5 : .85, r.big ? .3 : .6, 0, deck * 10); } };
export const spray = (n, x, z, width, len, k, c = [1, .92, .84], y = .1) => { for (let i = 0; i < n; i++) G.sparks.add({ x: x + Math.sign(x) * Math.random() * width, y, z: z - Math.random() * len, vx: Math.sign(x) * (.6 + Math.random() * 2), vy: 1.6 + Math.random() * 2.6 * Math.min(1.4, .5 + k * .6), vz: 1.5 + G.run.v * .3, g: 12, life: .55 + Math.random() * .3, size: .16 + Math.random() * .12, grow: 1.6, c, a: .62 }); };
export const CONFETTI = { flag: [[.85, .03, .08], [.9, .9, .9], [.02, .06, .4], [1, .7, .15]], snow: [[.95, .97, 1], [.80, .90, 1], [1, 1, 1]], party: [[.95, .10, .45], [.10, .70, .95], [1, .80, .05], [.25, .85, .25], [.60, .20, .95]], north: [[.10, .95, .55], [.05, .75, .85], [.55, .25, .95], [.75, 1, .80]], gold: [[1, .70, .10], [1, .85, .35], [.85, .50, .05]] };
export const confetti = (n, x = 0, y = 5, z = -1, w = 14, h = 6, d = 22, C = CONFETTI[G.career.d.conf] || CONFETTI.flag, stay = false) => { for (let i = 0; i < n; i++) G.sparks.add({ x: x + (Math.random() - .5) * w, y: y + Math.random() * h, z: z - Math.random() * d, vx: (Math.random() - .5) * 1.4, vy: -.6, vz: 0, g: 1.1, drag: .6, life: 3 + Math.random() * 1.6, k: 1, size: .13 + Math.random() * .09, rot: Math.random() * 6, spin: 4 + Math.random() * 7, c: C[i % C.length], stay }); };
export const setLight = (o) => { for (const k in o) { const v = o[k], u = LIGHT[k].value; if (Array.isArray(v)) { if (u.isColor) u.setRGB(v[0], v[1], v[2]); else u.set(v[0], v[1], v[2]); if (k === 'uSunDir') u.normalize(); } else LIGHT[k].value = v; } };
