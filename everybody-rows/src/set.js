// Rooms, streets, halls and ships built from photographed materials (tools/blender/lm.py): sharp surfaces that repeat every
// metre or two, and over them one soft picture of the light, computed beforehand by a path tracer.
import * as THREE from 'three';
import { LIGHT, ENV_GLSL, DECK_GLSL, bin, loadTexture, files } from './light.js';
const vert = /* glsl */`
precision highp float; in vec3 pos; in vec4 nor, tint; in vec2 uvm, uvl; in vec2 grp; in vec4 iA, iB; uniform vec3 uLo, uSz; uniform mat4 viewMatrix, projectionMatrix; ${DECK_GLSL}
out vec2 vM, vL; out vec3 vW, vN, vT; out float vE; flat out float vK, vG; flat out vec4 vI;
void main() { vec3 p = uLo + pos * uSz; float c = cos(iA.w), s = sin(iA.w); mat3 r = mat3(c, 0., -s, 0., 1., 0., s, 0., c); vec3 sc = vec3(iB.x, iB.y, abs(iB.x)); mat4 D = deckOf(iB.z * 10.); vec4 w = D * vec4(r * (p * sc) + iA.xyz, 1.); vW = w.xyz; vN = mat3(D) * r * (nor.xyz * vec3(sign(iB.x), 1., 1.)); vM = uvm; vL = uvl; vT = tint.rgb * tint.rgb * 2.; vE = tint.a * tint.a * 40.; vK = floor(nor.w * 127. + .5); vG = floor(grp.x * 255. + .5) + floor(grp.y * 255. + .5) * 256.; vI = iB; gl_Position = projectionMatrix * viewMatrix * w; }`;
const frag = /* glsl */`
precision highp float; precision highp sampler2D; precision highp sampler2DArray; in vec2 vM, vL; in vec3 vW, vN, vT; in float vE; flat in float vK, vG; flat in vec4 vI; out vec4 outColor;
uniform sampler2DArray uCol, uNor; uniform sampler2D uLm, uLm2, uGate; uniform float uMix, uLm2Max, uLmMax, uDyn, uBump, uShine, uGates; uniform vec3 uKey, uTint, uLamp; uniform vec3 cameraPosition; ${ENV_GLSL}
void main() {
  vec4 t = texture(uCol, vec3(vM, vK)); vec3 q = texture(uNor, vec3(vM, vK)).rgb; vec3 a = pow(t.rgb, vec3(2.2)) * vT, N = normalize(vN), v = normalize(cameraPosition - vW); float cav = q.b, rough = clamp(t.a, .04, 1.);
  // the grain of the surface tilts the light
  vec3 dx = dFdx(vW), dy = dFdy(vW); vec2 ux = dFdx(vM), uy = dFdy(vM); vec3 px = cross(dy, N), py = cross(N, dx); vec3 T = px * ux.x + py * uy.x, B = px * ux.y + py * uy.y; float m = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); vec2 b = (q.rg * 2. - 1.) * uBump; vec3 n = normalize(T * m * b.x + B * m * b.y + N * sqrt(max(1. - dot(b, b), .05)));
  vec3 l = texture(uLm, vL).rgb; l = l * l * uLmMax; if (uMix > .001) { vec3 k = texture(uLm2, vL).rgb; l += k * k * uLm2Max * uMix; } vec3 col; float occ;
  if (uDyn > .5) { float ao = dot(l, vec3(.333)); occ = ao; float nl = dot(n, uSunDir), sh = smoothstep(.15, .75, ao); vec3 amb = mix(uGround, uSky, n.y * .5 + .5) + uFill * .45 * pow(max(dot(n, normalize(vec3(.25, .45, 1.))), 0.), 1.2); col = a * (uSun * max(nl, 0.) * sh * .60 + amb * ao * .60); }
  else { float k = (max(dot(n, uKey), 0.) + .35) / (max(dot(N, uKey), 0.) + .35); occ = clamp(dot(l, vec3(.45)) + .12, 0., 1.); col = a * l * uLamp * mix(1., k, .8); }
  col *= mix(1., cav, .7); float nv = max(dot(n, v), .03), fr = pow(1. - nv, 5.), f0 = .04; vec3 r = reflect(-v, n); col += env(r, rough * 6.) * (f0 + (max(1. - rough, f0) - f0) * fr) * occ * uShine * (1. - rough * .5);
  col *= 1. + vI.w; float e = vE; if (vG > .5) { e *= texture(uGate, vec2((vG - .5) / uGates, .5)).r * 2.; } col += a * e;
  outColor = vec4(film(haze(col * uTint, vW)), 1.);
}`;
const pixels = async (url, n) => { const img = new Image(); img.src = url; await img.decode(); const c = document.createElement('canvas'); c.width = n * 2; c.height = n; const g = c.getContext('2d', { willReadFrequently: true, alpha: true }); g.drawImage(img, 0, 0, n * 2, n); files.done++; files.tell?.(files.done); return [g.getImageData(0, 0, n, n).data, g.getImageData(n, 0, n, n).data]; };   // left half colour and roughness, right half the grain
const kept = new Map();   // materials stay in memory between places that share them
async function layers(base, names) { const n = 512, col = new Uint8Array(n * n * 4 * names.length), nor = new Uint8Array(n * n * 4 * names.length); await Promise.all(names.map(async (m, i) => { const [c, q] = await pixels(base + 'mat/' + m + '.webp', n); col.set(c, i * n * n * 4); nor.set(q, i * n * n * 4); })); return [col, nor].map((d) => { const t = new THREE.DataArrayTexture(d, n, n, names.length); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }); }
export class Sets {
  // list: { name: 'folder/file' }
  static async load(base, list, own = {}) {
    const c = new Sets(); c.own = { uKey: { value: new THREE.Vector3(0, 1, 0) }, uTint: { value: new THREE.Color(1, 1, 1) }, uLamp: { value: new THREE.Color(1, 1, 1) }, uBump: { value: .9 }, uShine: { value: 1 }, uGates: { value: 64 }, uGate: { value: null }, uDyn: { value: 0 }, uMix: { value: 0 }, ...own }; const raw = {}; c.s = {}; c.made = [];
    await Promise.all(Object.entries(list).map(async ([k, f]) => { const b = await bin(base + f + '.bin'), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); raw[k] = [b, h, 4 + n, h.nolight ? null : await loadTexture(base + f + '_l.webp', false, { anisotropy: 4 }), h.max2 ? await loadTexture(base + f + '_l2.webp', false, { anisotropy: 4 }) : null]; }));
    const names = [...new Set(Object.values(raw).flatMap(([, h]) => h.mats.map((m) => m[0])))]; [c.col, c.nor] = await layers(base, names); c.gate = new Uint8Array(1024).fill(255); c.gateT = new THREE.DataTexture(c.gate, 1024, 1, THREE.RedFormat); c.gateT.minFilter = c.gateT.magFilter = THREE.NearestFilter; c.gateT.needsUpdate = true; c.own.uGate.value = c.gateT; c.own.uGates.value = 1024;
    for (const [k, [b, h, o, lm, lm2]] of Object.entries(raw)) { const take = (T, [at, n]) => new T(b.slice(o + at, o + at + n * T.BYTES_PER_ELEMENT)), nor = take(Int8Array, h.nor), half = take(Uint16Array, h.uvm), uv = new Float32Array(half.length); const f16 = (x) => { const s = x & 0x8000 ? -1 : 1, e = x >> 10 & 31, f = x & 1023; return e ? s * 2 ** (e - 15) * (1 + f / 1024) : s * 2 ** -14 * f / 1024; }; for (let i = 0; i < h.verts; i++) { const m = nor[i * 4 + 3], M = h.mats[m]; uv[i * 2] = f16(half[i * 2]) / M[1]; uv[i * 2 + 1] = f16(half[i * 2 + 1]) / M[1]; nor[i * 4 + 3] = names.indexOf(M[0]); }
      const a = { pos: new THREE.BufferAttribute(take(Uint16Array, h.pos), 3, true), nor: new THREE.BufferAttribute(nor, 4, true), uvm: new THREE.BufferAttribute(uv, 2), uvl: new THREE.BufferAttribute(take(Uint16Array, h.uvl), 2, true), tint: new THREE.BufferAttribute(take(Uint8Array, h.tint), 4, true), grp: new THREE.BufferAttribute(h.grp ? take(Uint8Array, h.grp) : new Uint8Array(h.verts * 2), 2, true) }; c.s[k] = { a, idx: new THREE.BufferAttribute(take(h.big ? Uint32Array : Uint16Array, h.idx), 1), far: h.far && new THREE.BufferAttribute(take(h.big ? Uint32Array : Uint16Array, h.far), 1), h, lm, lm2 }; }
    return c;
  }
  // one kind of thing, drawn up to max times
  pool(k, max = 1, own = {}, far = false) {
    const S = this.s[k], g = new THREE.InstancedBufferGeometry(); for (const q in S.a) g.setAttribute(q, S.a[q]); g.setIndex(far && S.far || S.idx); const at = {}; for (const q of ['iA', 'iB']) { at[q] = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); at[q].setUsage(THREE.DynamicDrawUsage); g.setAttribute(q, at[q]); }
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, uniforms: { ...LIGHT, ...this.own, uCol: { value: this.col }, uNor: { value: this.nor }, uLm: { value: S.lm }, uLmMax: { value: S.h.max }, uLm2: { value: S.lm2 || S.lm }, uLm2Max: { value: S.h.max2 || 0 }, uLo: { value: new THREE.Vector3(...S.h.lo) }, uSz: { value: new THREE.Vector3(...S.h.sz) }, ...own } }); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; g.instanceCount = 0; this.made.push(g, m);
    return { mesh, name: k + (far ? '-' : ''), n: 0, begin() { this.n = 0; }, put(x, y, z, yaw = 0, sx = 1, sy = 1, deck = 0, w = 0) { if (this.n >= max) { this.lost = (this.lost || 0) + 1; return; } const i = this.n++ * 4; at.iA.array.set([x, y, z, yaw], i); at.iB.array.set([sx, sy, deck, w], i); }, end() { g.instanceCount = this.n; mesh.visible = this.n > 0; if (this.n) for (const q in at) { at[q].clearUpdateRanges(); at[q].addUpdateRange(0, this.n * 4); at[q].needsUpdate = true; } } };
  }
  light(i, v) { v = Math.max(0, Math.min(255, Math.round(v * 127.5))); if (this.gate[i - 1] !== v) { this.gate[i - 1] = v; this.gateT.needsUpdate = true; } }
  drop() { for (const x of this.made) x.dispose(); for (const k in this.s) { this.s[k].lm?.dispose(); this.s[k].lm2?.dispose(); } this.col.dispose(); this.nor.dispose(); this.gateT.dispose(); }
}
