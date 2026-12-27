// Vehicles, obstacles, street furniture, pickups and the longship.
// No textures: colour, finish and contact shading are stored in every corner point.
import * as THREE from 'three'; import { Flock, tight, nearFirst } from './sight.js';
import { LIGHT, ENV_GLSL, DECK_GLSL, bin } from './light.js';

const vert = /* glsl */`
precision highp float;
in vec3 pos; in vec4 nor, col, fin; in vec4 iPos, iMod, iTint;   // iMod: pitch, roll, scale, glow
uniform mat4 viewMatrix, projectionMatrix;
${DECK_GLSL}
out vec3 vW, vN, vC; out vec4 vF; out float vAo, vGlow; out vec3 vL;
void main() {
  float a = iMod.x, b = iMod.y, y = iPos.w; float ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), cy = cos(y), sy = sin(y);
  mat3 r = mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy) * mat3(1., 0., 0., 0., ca, sa, 0., -sa, ca) * mat3(cb, sb, 0., -sb, cb, 0., 0., 0., 1.);
  mat4 D = deckOf(iMod.z); vec3 w = (D * vec4(r * (pos * sizeOf(iMod.z)) + iPos.xyz, 1.)).xyz; vW = w; vN = mat3(D) * r * nor.xyz; vL = pos;
  vec3 c = pow(col.rgb, vec3(2.2)); vC = mix(c, c * iTint.rgb, step(.25, fin.w) * iTint.a); vF = fin; vAo = col.a; vGlow = iMod.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;
const frag = /* glsl */`
precision highp float; precision highp sampler2D;
in vec3 vW, vN, vC, vL; in vec4 vF; in float vAo, vGlow; out vec4 outColor;
uniform vec3 cameraPosition;
${ENV_GLSL}
float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW); float rough = vF.x, metal = vF.y, coat = step(.25, vF.w), ao = vAo;
  float g = n3(vL * vec3(9., 2.5, 9.)) * .6 + n3(vL * 27.) * .4; vec3 a = vC * mix(1., .72 + .5 * g, coat > .5 ? .18 : .55); rough = clamp(rough + (g - .5) * .18, .03, 1.);
  float nv = max(dot(n, v), .03), nl = max(dot(n, uSunDir), 0.);
  vec3 amb = mix(uGround, uSky, n.y * .5 + .5) + uFill * pow(max(dot(n, normalize(vec3(.25, .45, 1.))), 0.), 1.2) * .8 + uFill * .45 * (max(n.x, 0.) * vec3(.7, .8, 1.3) + max(-n.x, 0.) * vec3(1.3, .75, .9));
  vec3 col = a * (1. - metal) * (uSun * nl * .75 + amb * ao) * .6;
  vec3 r = reflect(-v, n), f0 = mix(vec3(.04), a, metal); float fr = p5(1. - nv);
  float ro = mix(1., ao, .7) * smoothstep(-.5, .15, r.y + .35);
  col += env(r, rough * 6.5) * (f0 + (max(vec3(1. - rough), f0) - f0) * fr) * ro * 1.25;
  if (coat > .5) col += env(r, .6) * (.04 + .75 * fr) * ro;
  vec3 h = normalize(v + uSunDir); float al = rough * rough, nh = max(dot(n, h), 0.), d = nh * nh * (al * al - 1.) + 1.; col += uSun * nl * f0 * min(al * al / (12.57 * d * d * max(nv, .2)), 5.);
  col += vC * vF.z * 6. * (1. + vGlow) + vC * vGlow * .8;
  outColor = vec4(film(haze(col, vW)), 1.);
}`;
export class Props {
  static async load(base) {
    const p = new Props(); p.geo = {};
    for (const f of ['props1.bin', 'props2.bin']) {
      const b = await bin(base + f), n = new DataView(b).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n;
      for (const [k, i] of Object.entries(info)) { let q = o + i.at; const v = i.verts, take = (T, c) => { const a = new T(b.slice(q, q + v * c * T.BYTES_PER_ELEMENT)); q += v * c * T.BYTES_PER_ELEMENT; return a; };
        p.geo[k] = { pos: new THREE.BufferAttribute(take(Float32Array, 3), 3), nor: new THREE.BufferAttribute(take(Int8Array, 4), 4, true), col: new THREE.BufferAttribute(take(Uint8Array, 4), 4, true), fin: new THREE.BufferAttribute(take(Uint8Array, 4), 4, true), idx: new THREE.BufferAttribute(new Uint16Array(b.slice(q, q + i.idx * 2)), 1), box: i.box, lo: i.lo && new THREE.BufferAttribute(new Uint16Array(b.slice(o + i.lo[0], o + i.lo[0] + i.lo[1] * 2)), 1) }; }
    }
    { const a = p.geo.oar.pos.array; for (let i = 0; i < a.length; i += 3) if (a[i] < .2) { a[i + 1] *= .58; a[i + 2] *= .58; } }   // an oar gets thinner towards the end one holds, so that fingers close around it
    nearFirst(p.geo.drum.idx, p.geo.drum.pos, undefined, 2); p.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, uniforms: LIGHT, side: THREE.DoubleSide }); return p;
  }
  pool(name, max, lo) {
    const G = this.geo[name], g = new THREE.InstancedBufferGeometry(); const own = { pos: G.pos, nor: G.nor, col: G.col, fin: G.fin }, shape = lo && G.lo ? G.short ??= tight(own, G.lo) : { at: own, idx: G.idx }; for (const k in shape.at) g.setAttribute(k, shape.at[k]); g.setIndex(shape.idx);
    if (!G.R) { let r = 0; const a = G.pos.array; for (let i = 0; i < a.length; i += 3) r = Math.max(r, a[i] * a[i] + a[i + 1] * a[i + 1] + a[i + 2] * a[i + 2]); G.R = Math.sqrt(r) + .05; } const flock = new Flock(g, ['iPos', 'iMod', 'iTint'], max), { iPos: P, iMod: M, iTint: T } = flock.raw, b5 = [0, 0, 0, 0, 0], ball = (i) => { i *= 4; const ten = Math.floor(M[i + 2] * .1 + .001); b5[0] = P[i]; b5[1] = P[i + 1]; b5[2] = P[i + 2]; b5[3] = G.R * (M[i + 2] - ten * 10); b5[4] = ten; return b5; };
    const mesh = new THREE.Mesh(g, this.mat); mesh.frustumCulled = false; g.instanceCount = 0;
    return { mesh, name: name + (lo ? '-' : ''), n: 0, begin() { this.n = 0; },
      put(x, y, z, yaw = 0, pitch = 0, roll = 0, scale = 1, glow = 0, r = 1, gr = 1, b = 1, tint = 0) { if (this.n >= max) { this.lost = (this.lost || 0) + 1; return; } const i = this.n++ * 4; P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = yaw; M[i] = pitch; M[i + 1] = roll; M[i + 2] = scale; M[i + 3] = glow; T[i] = r; T[i + 1] = gr; T[i + 2] = b; T[i + 3] = tint; },
      end(view) { flock.hand(this.n, mesh, view, ball); } };
  }
}
