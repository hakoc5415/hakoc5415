// What can be seen just now. Everything outside the picture is left out before it reaches the graphics chip, and the rest is drawn from near to far,
// so that nothing is painted that somebody in front hides anyway. The picture is the same to the last point; test/same.cjs checks that.
import * as THREE from 'three';
import { LIGHT } from './light.js';
const M = new THREE.Matrix4(), low = new THREE.PerspectiveCamera(), P = new Float64Array(20), Q = new Float64Array(20), eye = new THREE.Vector3();
function planes(cam, o) { const e = M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements; for (let i = 0; i < 5; i++) { const r = i >> 1, s = i & 1 ? -1 : 1; let a = e[3] + s * e[r], b = e[7] + s * e[4 + r], c = e[11] + s * e[8 + r], d = e[15] + s * e[12 + r]; const l = Math.hypot(a, b, c); o[i * 4] = a / l; o[i * 4 + 1] = b / l; o[i * 4 + 2] = c / l; o[i * 4 + 3] = d / l; } }   // left, right, bottom, top, near
const inside = (o, x, y, z, r) => { for (let i = 0; i < 20; i += 4) if (o[i] * x + o[i + 1] * y + o[i + 2] * z + o[i + 3] < -r) return false; return true; };
export const sight = {
  // cam: the camera; at: where it looks. The second one is the camera below the water that draws what is mirrored
  from(cam, at) { cam.updateMatrixWorld(); planes(cam, P); eye.copy(cam.position); low.projectionMatrix.copy(cam.projectionMatrix); low.position.set(eye.x, -eye.y, eye.z); low.up.set(0, -1, 0); low.lookAt(at.x, -at.y, at.z); low.updateMatrixWorld(); planes(low, Q); return this; },
  // layers as in stage.js: 1 only the picture, 2 only the mirror, 0 both. Returns how far away it is, or -1 when it cannot be seen
  far(x, y, z, r, layer, deck) { if (deck > 0) { const e = LIGHT.uDeck.value[deck - 1].elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; x = X; y = Y; z = Z; } if (!(layer !== 2 && inside(P, x, y, z, r) || layer !== 1 && inside(Q, x, y, z, r))) return -1; x -= eye.x; y -= eye.y; z -= eye.z; return x * x + y * y + z * z; },
};
// the instances of one pool: put() writes into `raw`, end() hands the visible ones on. ball(i, raw): its middle, its radius and its deck
export class Flock {
  constructor(g, names, max) { this.g = g; this.max = max; this.raw = {}; this.at = {}; this.key = new Float64Array(max); this.ord = new Uint16Array(max); this.by = (a, b) => this.key[a] - this.key[b]; this.names = names; for (const q of names) { this.raw[q] = new Float32Array(max * 4); const a = this.at[q] = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(q, a); } }
  hand(n, mesh, view, ball) { let m = 0; const { ord, key } = this; if (view) { const L = mesh.layers.mask === 1 ? 0 : mesh.layers.mask === 4 ? 2 : 1; for (let i = 0; i < n; i++) { const b = ball(i), d = view.far(b[0], b[1], b[2], b[3], L, b[4]); if (d >= 0) { key[i] = d; ord[m++] = i; } } if (m > 1) ord.subarray(0, m).sort(this.by); } else for (; m < n; m++) ord[m] = m;
    for (const q of this.names) { const a = this.raw[q], t = this.at[q], b = t.array; for (let j = 0, k = 0; j < m; j++) { const i = ord[j] * 4; b[k++] = a[i]; b[k++] = a[i + 1]; b[k++] = a[i + 2]; b[k++] = a[i + 3]; } if (m) { t.clearUpdateRanges(); t.addUpdateRange(0, m * 4); t.needsUpdate = true; } } this.g.instanceCount = m; mesh.visible = m > 0; return m; }
}
// A simpler version of a shape uses few of its corner points, scattered over the whole list, and some phones walk through all that lies between.
// Give it a short list of its own: the same corners, in the order in which they are needed
export function tight(at, idx) { const I = idx.array, all = Object.values(at)[0].count, to = new Int32Array(all).fill(-1), from = []; const J = new (all > 65535 ? Uint32Array : Uint16Array)(I.length); for (let i = 0; i < I.length; i++) { const v = I[i]; if (to[v] < 0) { to[v] = from.length; from.push(v); } J[i] = to[v]; } if (from.length > all * .85) return { at, idx }; const o = {}; for (const k in at) { const { array: a, itemSize: s, normalized } = at[k], b = new a.constructor(from.length * s); for (let i = 0, j = 0; i < from.length; i++) { const v = from[i] * s; for (let c = 0; c < s; c++) b[j++] = a[v + c]; } o[k] = new THREE.BufferAttribute(b, s, normalized); } const short = from.length < 65536 ? Uint16Array.from(J) : J; return { at: o, idx: new THREE.BufferAttribute(short, 1) }; }
// A thing is painted in the order of its list of triangles. A wall that comes after the wall behind it is painted twice, and most Android phones really do that.
// So the list is laid out once, from the front to the back (and a little from above, as the eye is), in small bunches, which keep the corners they share. size: how large the box is
export function nearFirst(idx, pos, size = [1, 1, 1], bunch = 16) {
  const I = idx.array, n = I.length / 3, m = Math.ceil(n / bunch), key = new Float32Array(m), ord = new Uint32Array(m), a = pos.array, w = pos.itemSize, y = size[1] * .3, z = size[2];
  for (let b = 0, i = 0; b < m; b++) { const e = Math.min(I.length, (b + 1) * bunch * 3), c = e - i; let s = 0; for (; i < e; i++) { const v = I[i] * w; s += a[v + 1] * y + a[v + 2] * z; } key[b] = s / c; ord[b] = b; }
  ord.sort((f, g) => key[g] - key[f] || f - g); const o = new I.constructor(I.length); let at = 0; for (let b = 0; b < m; b++) { const s = ord[b] * bunch * 3, part = I.subarray(s, Math.min(I.length, s + bunch * 3)); o.set(part, at); at += part.length; } idx.array = o; return idx;
}
