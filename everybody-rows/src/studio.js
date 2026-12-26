// A small photo studio inside the game: one drummer, the light of a lamp, nothing behind. The card for the friends, the round faces in the menu and in the
// score table, and the screen where you make your own drummer are all taken here, by the game's own camera.
import * as THREE from 'three'; import { G, dressed, setLight } from './stage.js'; import { LIGHT, loadTexture } from './light.js';
const TALL = { lars: 1.86, ingrid: 1.70, bjorn: 1.92, player: 1.84, mpw: 1.68, viking: 1.90, king: 1.90, odin: 1.98 }, SEAT = { lars: 1.29, ingrid: 1.17, bjorn: 1.34, player: 1.27, mpw: 1.16, viking: 1.31, king: 1.30, odin: 1.34 };
/** Who stands before the camera: the kind of model, how tall, how high the face is when sitting. */
export const model_ = (k, me = G.fans.me) => k === 'me' ? (me?.look?.face[0] === 'w' ? { tall: 1.70, seat: 1.17 } : { tall: 1.86, seat: 1.29 }) : { tall: TALL[k] || 1.84, seat: SEAT[k] || 1.29 };
/** Do something in the light of the studio, and leave the light of the place as it was. */
export function lit(f, sun = 1) {
  const r = G.renderer, own = (v) => v?.isColor || v?.isVector3, was = Object.fromEntries(Object.entries(LIGHT).map(([n, u]) => [n, own(u.value) ? u.value.clone() : u.value]))   /* pictures and lists are only pointed at */, bg = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), to = r.getRenderTarget();
  try { setLight({ uSunDir: [-.42, .52, .74], uSun: [3.0 * sun, 2.7 * sun, 2.25 * sun], uSky: [.50, .56, .72], uGround: [.30, .23, .22], uFill: [.42, .39, .38], uFogK: 0, uFogSky: 0, uEnv: G.city, uEnvMax: 16 }); LIGHT.uExpo.value = 1; LIGHT.uVeil.value = 0; return f(r); } finally { r.setRenderTarget(to); r.setClearColor(bg, al); for (const n in was) { const v = LIGHT[n].value; if (own(v) && own(was[n])) v.copy(was[n]); else LIGHT[n].value = was[n]; } }
}
// arms: both arms up, for the card. bust: sitting, for the shop. ava: only the head, for a small round picture
const VIEWS = {
  arms: (C, m) => { const h = m.tall / 1.84; C.fov = 22; C.position.set(-.28, 1.60 * h, 3.95 * h); C.lookAt(0, 1.63 * h, 0); return [Math.PI - .10, 'cheer', .04]; },
  bust: (C, m) => { C.fov = 24; C.position.set(-.32, m.seat + .04, 1.66); C.lookAt(0, m.seat - .02, 0); return [Math.PI, 'throne', .2]; },
  ava: (C, m) => { C.fov = 14; C.position.set(-.34, m.seat + .05, 1.72); C.lookAt(0, m.seat + .012, 0); return [Math.PI, 'throne', .2]; },
};
/** Take the picture into a target of its own. pool: one place in it is enough. */
export function take(pool, dress, m, view, size) {
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(22, 1, .05, 50), R = new THREE.WebGLRenderTarget(size, size, { samples: 4 }); const [yaw, clip, t] = VIEWS[view](C, m); C.updateProjectionMatrix(); C.updateMatrixWorld();
  pool.begin(); pool.put(0, 0, 0, yaw, clip, t, clip, t, 0, 0, 1, dress, 0, 0); pool.end(); pool.mesh.layers.set(0); S.add(pool.mesh); const F = G.fans, now = F.now.value.clone(), at = F.time.value; F.now.value.set(0, .10, 0, 0); F.time.value = 1; /* a friendly face, and not in the middle of a blink */ try { lit((r) => { r.setRenderTarget(R); r.setClearColor(0, 0); r.clear(); r.render(S, C); }); } finally { F.now.value.copy(now); F.time.value = at; S.remove(pool.mesh); } return R;
}
/** The points of a picture, bottom row first, as a canvas one can paint with. */
export function develop(px, size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), D = g.createImageData(size, size), o = D.data; let seen = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = ((size - 1 - y) * size + x) * 4, j = (y * size + x) * 4, a = px[i + 3]; if (!a) continue; seen++; const m = 255 / a; o[j] = px[i] * m; o[j + 1] = px[i + 1] * m; o[j + 2] = px[i + 2] * m; o[j + 3] = a; } if (seen < size * size * .04) throw new Error('empty portrait'); g.putImageData(D, 0, 0); return c;
}
const pools = {};
/** The drummer you have now, at once. */
export function portrait(view, size) { const [k, dress] = dressed(), R = take(pools[k] ??= G.fans.pool(k, 0, 1), dress, model_(k), view, size), px = new Uint8Array(size * size * 4); try { G.renderer.readRenderTargetPixels(R, 0, 0, size, size, px); } finally { R.dispose(); } return develop(px, size); }

const ground = `precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uMap; uniform vec2 uAt; uniform float uAsp, uPic, uLit; void main() { vec2 u = vec2(.5 + (vU.x - .5) * min(1., uAsp / uPic), .5 + (vU.y - .5) * min(1., uPic / uAsp)); vec3 c = vec3(0.); for (int i = 0; i < 9; i++) c += textureLod(uMap, vec2(u.x, 1. - u.y) + vec2(float(i % 3 - 1), float(i / 3 - 1)) * .016, 3.2).rgb; c = pow(c / 9., vec3(1. / 2.2)); vec2 d = (vU - uAt) * vec2(uAsp, 1.); float l = exp(-dot(d, d) * 5.); c = mix(c, vec3(dot(c, vec3(.33))), -.35); c = uLit > .5 ? mix(c * .50, vec3(.045, .080, .20), .38) + vec3(1., .74, .36) * l * .26 : c * .80; o = vec4(c, 1.); }`;
// what is seen behind somebody who stands close: the picture of a place, far out of focus, with a warm light in the middle. It fills only what is empty
export class Backdrop {
  constructor() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const V = (v) => ({ value: v }); this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthFunc: THREE.LessEqualDepth, depthWrite: false, uniforms: this.u = { uMap: V(null), uAt: V(new THREE.Vector2(.5, .7)), uAsp: V(1), uPic: V(.46), uLit: V(1) }, vertexShader: 'in vec3 position; out vec2 vU; void main() { vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: ground })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -99; this.mesh.visible = false; }
  drop() { this.url = ''; this.u.uMap.value?.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
  at(asp, x, y) { this.u.uAsp.value = asp; this.u.uAt.value.set(x, y); }
  show(url) { if (this.url === url) return; this.url = url; loadTexture(url, true, { plain: true }).then((t) => { if (this.url !== url) return t.dispose(); this.u.uPic.value = t.image.width / t.image.height; this.u.uMap.value?.dispose(); this.u.uMap.value = t; this.mesh.visible = true; }).catch(() => 0); }
}
