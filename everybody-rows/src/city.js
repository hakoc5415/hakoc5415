// Manhattan: buildings with their evening light already computed, LED screens, sky, and a wet road that mirrors all of it.
import * as THREE from 'three';
import { LIGHT, ENV_GLSL, bin, loadTexture, breathe } from './light.js';
export const BLOCK = 112, GAP = 15, FIRST = 42;                 // metres per street block, width of a junction, first street number
export const TYPES = ['walkup', 'prewar', 'castiron', 'glass', 'brown'];
export const streetAt = (s) => FIRST + Math.max(0, Math.floor(s / BLOCK));
export const timesSquare = (block) => { const n = FIRST + block; return n <= 47 || n % 10 > 6; };
const rnd = (a) => { let x = Math.sin(a * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const raw = (vertexShader, fragmentShader, uniforms, opts = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: { ...LIGHT, ...uniforms }, ...opts });

const bVert = /* glsl */`
precision highp float; in vec3 pos; in vec4 nor; in vec2 uv0; in vec4 iB; uniform mat4 viewMatrix, projectionMatrix; out vec2 vUv; out vec3 vW, vN;
void main() { vec3 p = pos; p.x = (p.x + iB.w) * iB.y; p.z = p.z * iB.z + iB.x; vN = nor.xyz * vec3(iB.y, 1., 1.); vW = p; vUv = uv0; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const bFrag = /* glsl */`
precision highp float; precision highp sampler2D; in vec2 vUv; in vec3 vW, vN; out vec4 outColor; uniform sampler2D uMap; uniform vec3 cameraPosition; ${ENV_GLSL}
void main() { vec4 t = texture(uMap, vUv); vec3 c = pow(t.rgb, vec3(2.2)) * 3.; vec3 n = normalize(vN), v = normalize(cameraPosition - vW), r = reflect(-v, n);
  float f = .05 + .95 * pow(1. - max(dot(n, v), 0.), 4.); c += env(r, 1.2) * t.a * t.a * f * .75; c = max(mix(vec3(dot(c, vec3(.3, .6, .1))), c, 1.22), 0.) * 1.12; outColor = vec4(film(haze(c, vW)), 1.); }`;

const sVert = /* glsl */`
precision highp float; in vec3 position; in vec4 iPos, iRect; in vec3 iSize; uniform mat4 viewMatrix, projectionMatrix; uniform float uShout; out vec2 vUv, vQ; out vec3 vW; out float vK, vEdge;
void main() { vec3 p = position * vec3(iSize.xy, .35); float c = cos(iPos.w), s = sin(iPos.w); p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + iPos.xyz; vW = p; vQ = position.xy + .5; vec4 R = iRect; if (uShout > .5 && iSize.z >= 1.) R = iRect.w > .5 ? vec4(.5, 0., .25, .75) : vec4(0., 0., .25, .25); vUv = R.xy + vec2(vQ.x, 1. - vQ.y) * R.zw; vK = iSize.z; vEdge = position.z < .49 ? 1. : 0.; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const sFrag = /* glsl */`
precision highp float; precision highp sampler2D; in vec2 vUv, vQ; in vec3 vW; in float vK, vEdge; out vec4 outColor; uniform sampler2D uMap; uniform float uTime, uBeat, uPower; uniform vec3 cameraPosition; ${ENV_GLSL}
void main() { vec3 c = pow(texture(uMap, vUv).rgb, vec3(2.2)); float d = length(cameraPosition - vW); vec2 g = abs(fract(vW.xy * vec2(9., 9.)) - .5); float led = mix(1., smoothstep(.5, .28, max(g.x, g.y)) * 1.5, smoothstep(.30, .12, max(fwidth(vW.x), max(fwidth(vW.y), fwidth(vW.z))) * 9.) * step(1., vK));
  float sweep = smoothstep(.10, 0., abs(fract(vQ.y * .5 - uTime * .22 + vK * .37) - .5)) * .35 * step(1., vK); c = c * (vK < 1. ? .95 : 2.1 + uBeat * .8) * led + c * sweep;
  c *= vK < 1. ? mix(1., uPower, .5) : uPower; if (vEdge > .5) c = vec3(.015); outColor = vec4(film(haze(c, vW)), 1.); }`;

const rVert = /* glsl */`precision highp float; in vec3 position; uniform mat4 viewMatrix, projectionMatrix, uMirror; out vec3 vW; out vec4 vR; void main() { vW = position; vR = uMirror * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const rFrag = /* glsl */`
precision highp float; precision highp sampler2D; in vec3 vW; in vec4 vR; out vec4 outColor; uniform sampler2D uAsph, uPave, uRefl; uniform float uS, uFlood, uTime, uWake, uHull; uniform vec3 cameraPosition; ${ENV_GLSL}
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n2(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float band(float x, float c, float w, float aa) { return 1. - smoothstep(w - aa, w + aa, abs(x - c)); }
void main() {
  float s = uS - vW.z, x = vW.x, ax = abs(x); float dist = cameraPosition.z - vW.z, aa = .006 + dist * .0022; vec2 P = vec2(x, s);
  float blk = floor(s / ${BLOCK}.), q = s - blk * ${BLOCK}.;                     // q: metres into this block; the junction is its last stretch
  float cross_ = step(${BLOCK - GAP}., q); float side = smoothstep(6.8 - aa, 6.8 + aa, ax) * (1. - cross_ * step(11.4, ax)); float kerb = 1. - cross_ * smoothstep(1.2, 0., min(q - ${BLOCK - GAP}., ${BLOCK}. - q)) * 0.; side *= mix(1., 0., cross_);
  vec4 a = texture(uAsph, P * .25), b = texture(uPave, P * .33); vec2 nm = a.xy * 2. - 1.; float lo = n2(P * vec2(.23, .11) + blk * 7.) * .6 + n2(P * .55) * .4;
  vec3 col = vec3(a.a) * vec3(.135, .137, .150) * (.72 + .5 * lo);
  // tyre polish, patches, tar seams
  float ty = 0.; for (int i = -1; i < 2; i++) ty += band(x, float(i) * 2.4 - .8, .26, .2) + band(x, float(i) * 2.4 + .8, .26, .2); col *= 1. - .20 * ty; vec2 pc = floor(P / vec2(2.4, 7.)); float pt = step(.80, h2(pc)); vec2 pf = fract(P / vec2(2.4, 7.)); pt *= step(.12, pf.x) * step(pf.x, .92) * step(.1, pf.y) * step(pf.y, .85); col *= 1. - .30 * pt;
  float rough = .52 - .12 * ty;
  // paint, worn by traffic
  float wear = smoothstep(.12, .52, a.a * .9 + lo * .45), pm = 0., py = 0.; pm += (band(x, -1.2, .06, aa) + band(x, 1.2, .06, aa)) * step(fract(s / 9.), .34) * (1. - cross_); pm += (band(x, -3.6, .06, aa) + band(x, 3.6, .06, aa)) * (1. - cross_); py += band(ax, 6.35, .05, aa) * (1. - cross_);
  float z1 = min(abs(q - ${BLOCK - GAP - 2}.), abs(q - 2.)); pm = mix(pm, band(fract(x / 1.2), .5, .27, aa) * step(ax, 6.5), step(z1, 1.6)); pm = max(pm, band(q, ${BLOCK - GAP - 5}., .22, aa) * step(ax, 6.5));
  col = mix(col, vec3(.62, .61, .58), pm * wear * .82); col = mix(col, vec3(.70, .42, .05), py * wear * .8);
  vec2 mh = vec2(x - (h2(vec2(blk, 3.)) > .5 ? 2.0 : -2.8), mod(s, 37.) - 11.); float mr = length(mh); float ring = step(mr, .38); col = mix(col, vec3(.045) * (1. + .8 * step(.5, fract(mh.x * 9.)) * step(.5, fract(mh.y * 9.)) + 1.5 * band(mr, .36, .02, aa)), ring);
  // pavement and granite kerb
  vec2 fl = P / vec2(1.52, 1.52); vec2 fg = abs(fract(fl) - .5); float jt = smoothstep(.5 - .008 - aa * .6, .5 - .004, max(fg.x, fg.y)); vec3 pv = vec3(b.a) * vec3(.52, .50, .47) * (.82 + .22 * h2(floor(fl))) * (.8 + .3 * lo) * (1. - .55 * jt); pv = mix(pv, vec3(.30, .30, .31) * (.7 + .6 * a.a), step(ax, 7.02)); pv *= mix(1., .5, band(ax, 6.82, .05, aa));
  float bay = smoothstep(11.3, 9.4, ax); pv += vec3(1., .74, .46) * .10 * smoothstep(8.2, 11.2, ax) * (.6 + .4 * sin(s * 1.1));   // shop light on the slabs
  col = mix(col, pv, side); nm = mix(nm, (b.xy * 2. - 1.) * .8, side); rough = mix(rough, .62, side);
  // rain earlier: damp everywhere, standing water in the dips
  float pud = smoothstep(.56, .70, n2(P * vec2(.30, .16) + 3.) * .72 + n2(P * vec2(1.1, .7)) * .28 + .10 * (1. - a.b) - .12 * side + .10 * band(ax, 6.5, .5, .3)); float flood = uFlood * smoothstep(-2., 6., 14. - ax); pud = max(pud, flood);
  col *= mix(vec3(.66), vec3(.30), pud); rough = mix(rough * .72, .03, pud); nm *= mix(.9, .05, pud);
  // the flooded street during RO: running waves and foam along the hull
  float t = uTime; vec2 wv = vec2(0.); if (flood > .01) { vec2 w1 = mat2(.82, .57, -.57, .82) * P * vec2(1.1, .8) + vec2(0., t * 1.6), w2 = mat2(.64, -.77, .77, .64) * P * vec2(2.7, 1.9) - vec2(t * .7, t * 2.3); vec2 w3 = mat2(.92, .39, -.39, .92) * P; wv = vec2(n2(w1) - .5, n2(w1 + 9.) - .5) * .38 + vec2(n2(w2) - .5, n2(w2 + 5.) - .5) * .42; nm = mix(nm, wv * mix(1.15, .22, smoothstep(6., 46., dist)) + (vec2(n2(w3 * 6.5 + t * 1.7), n2(w3 * 6.1 - t * 2.1)) - .5) * .55 * smoothstep(34., 8., dist), flood); }
  vec3 n = normalize(vec3(nm.x, mix(2.6, 1.6, flood) + dist * .05, -nm.y)); vec3 v = normalize(cameraPosition - vW); float nv = max(dot(n, v), .02); float fr = .025 + .975 * p5(1. - nv); vec3 r = reflect(-v, n);
  vec3 amb = uSky * .85 + uFill * .35 + uGround * .3; float occ = mix(1., .72, smoothstep(9., 11.2, ax)); vec3 lit = col * amb * occ * .62;
  vec2 ruv = vR.xy / vR.w * .5 + .5; ruv += nm * vec2(.05, .09) * (1. + 2. * flood); ruv = mix(ruv, vR.xy / vR.w * .5 + .5 + nm * vec2(.035, .16), flood); float lod = rough * 6. + min(dist * .010, 1.) + flood * mix(1.3, 2.4, smoothstep(6., 16., dist)); vec3 refl = textureLod(uRefl, clamp(ruv, .002, .998), lod).rgb; refl = refl * refl * 4.2;
  float gl = mix(fr * .55 * (1. - rough * .6), fr * mix(.85, 1.1, flood) + mix(.10, .035, flood), pud); gl = mix(gl, gl * .45, side * (1. - pud)); lit += refl * clamp(gl, 0., 1.);
  vec3 h = normalize(v + uSunDir); float al = max(rough * rough, .012); float nh = max(dot(n, h), 0.), d = nh * nh * (al * al - 1.) + 1.; lit += uSun * min(al * al / (3.14 * d * d), 5.) * .016 * (1. - side * .7);
  if (flood > .01) { float hull = 1. - smoothstep(.0, 1.6, abs(ax - uHull - max(vW.z - 2., 0.) * .28)); float fm = smoothstep(.45, .8, n2(P * 2.6 + vec2(0., t * 3.)) * .6 + n2(P * 7.) * .4 + hull * .42 * uWake - .20) * hull * uWake; lit = mix(lit + vec3(.012, .050, .062) * flood * (.75 + 1.9 * nm.y) + refl * flood * smoothstep(.16, .42, nm.y) * .30, vec3(.85, .80, .76), fm * .8 * flood); }
  outColor = vec4(film(haze(lit, vW)), 1.);
}`;
const kVert = /* glsl */`precision highp float; in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 cameraPosition; out vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 400. + cameraPosition, 1.); gl_Position = p.xyww; }`;
const kFrag = /* glsl */`precision highp float; precision highp sampler2D; in vec3 vD; out vec4 outColor; uniform vec3 cameraPosition; uniform float uTime; ${ENV_GLSL}
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n2(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() { vec3 d = normalize(vD); float y = max(abs(d.y), 0.); vec3 c = mix(uFogC * 1.15, vec3(1.05, .60, .36), smoothstep(0., .07, y)); c = mix(c, vec3(.62, .46, .54), smoothstep(.06, .17, y)); c = mix(c, vec3(.24, .33, .62), smoothstep(.15, .34, y)); c = mix(c, vec3(.09, .17, .42), smoothstep(.32, .85, y));
  vec2 p = d.xz / (y + .12); float cl = 0., a = .5; vec2 q = p * vec2(1.3, .55) + 4.; for (int i = 0; i < 4; i++) { cl += a * n2(q); q = q * 2.1 + 3.; a *= .5; } cl = smoothstep(.50, .80, cl) * smoothstep(.04, .22, y); c = mix(c, mix(vec3(1.25, .62, .38), vec3(.62, .48, .60), smoothstep(.1, .5, y)), cl * .75);
  float sd = max(dot(d, uSunDir * vec3(1., .75, 1.)), 0.); c += uSun * (.10 * pow(sd, 14.) + .16 * pow(sd, 90.)); outColor = vec4(film(c), 1.); }`;

export class City {
  static async load(base, renderer) {
    const c = new City(); c.renderer = renderer; c.group = new THREE.Group(); c.b = {}; c.time = { value: 0 }; c.beat = { value: 0 }; c.power = { value: 1 }; c.shout = { value: 0 }; c.hull = { value: 2.3 };
    const [asph, pave, scr] = await Promise.all([loadTexture(base + 'asphalt.webp', false, { plain: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, premultiplyAlpha: false }), loadTexture(base + 'paving.webp', false, { plain: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, premultiplyAlpha: false }), loadTexture(base + 'screens.webp', false, { plain: true }),
      ...TYPES.map(async (k) => { const [m, map] = await Promise.all([bin(base + 'city_' + k + '.bin'), loadTexture(base + 'city_' + k + '.webp', false, { premultiplyAlpha: false, anisotropy: 8 })]); const n = new DataView(m).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(m, 4, n))); let o = 4 + n; const take = (T, q) => { const a = new T(m.slice(o, o + q * T.BYTES_PER_ELEMENT)); o += q * T.BYTES_PER_ELEMENT; return a; };
        const g = new THREE.InstancedBufferGeometry(); g.setAttribute('pos', new THREE.BufferAttribute(take(Float32Array, h.verts * 3), 3)); g.setAttribute('nor', new THREE.BufferAttribute(take(Int8Array, h.verts * 4), 4, true)); g.setAttribute('uv0', new THREE.BufferAttribute(take(Uint16Array, h.verts * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(take(Uint16Array, h.idx), 1));
        const at = new THREE.InstancedBufferAttribute(new Float32Array(20 * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iB', at); const mesh = new THREE.Mesh(g, raw(bVert, bFrag, { uMap: { value: map } }, { side: THREE.DoubleSide })); mesh.frustumCulled = false; c.group.add(mesh); c.b[k] = { W: h.W, H: h.H, g, at, n: 0 }; })]);
    await breathe();   // screens
    const sg = new THREE.InstancedBufferGeometry(), box = new THREE.BoxGeometry(1, 1, 1); sg.setAttribute('position', box.attributes.position); sg.setIndex(box.index); c.sAt = {}; for (const [k, n] of [['iPos', 4], ['iRect', 4], ['iSize', 3]]) { c.sAt[k] = new THREE.InstancedBufferAttribute(new Float32Array(90 * n), n); c.sAt[k].setUsage(THREE.DynamicDrawUsage); sg.setAttribute(k, c.sAt[k]); }
    c.sg = sg; c.screens = new THREE.Mesh(sg, raw(sVert, sFrag, { uMap: { value: scr }, uTime: c.time, uBeat: c.beat, uPower: c.power, uShout: c.shout })); c.screens.frustumCulled = false; c.group.add(c.screens);
    c.sky = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), raw(kVert, kFrag, { uTime: c.time }, { side: THREE.BackSide, depthWrite: false, depthTest: true })); c.sky.frustumCulled = false; c.sky.renderOrder = 9; c.group.add(c.sky);
    // the road mirrors a second, small picture of the street taken from under it
    c.rt = new THREE.WebGLRenderTarget(256, 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); c.vcam = new THREE.PerspectiveCamera(); c.mirror = new THREE.Matrix4(); c.flood = { value: 0 }; c.wake = { value: 0 }; c.uS = { value: 0 };
    const rg = new THREE.PlaneGeometry(90, 300, 1, 60); rg.rotateX(-Math.PI / 2); rg.translate(0, 0, -135); c.road = new THREE.Mesh(rg, raw(rVert, rFrag, { uAsph: { value: asph }, uPave: { value: pave }, uRefl: { value: c.rt.texture }, uMirror: { value: c.mirror }, uS: c.uS, uFlood: c.flood, uWake: c.wake, uHull: c.hull, uTime: c.time })); c.road.frustumCulled = false; c.road.renderOrder = 5; c.group.add(c.road);
    c.plan = new Map(); return c;
  }
  // which buildings and screens stand in one block; the same block number always looks the same
  block(b) {
    let p = this.plan.get(b); if (p) return p; p = { B: [], S: [] }; const len = BLOCK - GAP, ts = timesSquare(b);
    for (const side of [1, -1]) { { const c = Math.floor(rnd(b * 2.9 + side * 1.3) * 9), tall = c > 3; p.S.push([side * (tall ? 16.6 : 18.4), tall ? 13 : 9.5, b * BLOCK - .35, 0, tall ? 9 : 13, tall ? 13.5 : 6.5, 1 + c % 7, tall ? .5 + (c % 2) * .25 : (c % 2) * .25, tall ? 0 : Math.floor(c / 2) * .25, .25, tall ? .75 : .25]); }   // the big one on the corner wall, facing you
      let s = 0, i = 0, last = -1; const row = []; while (s < len - 6) { let k = Math.floor(rnd(b * 31 + i * 7 + side * 3 + 17) * TYPES.length); if (k === last) k = (k + 1) % TYPES.length; last = k; row.push(k); s += this.b[TYPES[k]].W; i++; } const f = len / s; s = 0; for (const k of row) { const T = this.b[TYPES[k]]; p.B.push([TYPES[k], b * BLOCK + s, side, f]);
        const r = rnd(b * 13 + s + side), n = Math.floor(r * 8);
        p.S.push([side * 10.98, 4.34, b * BLOCK + s + T.W * f * .5, side > 0 ? -Math.PI / 2 : Math.PI / 2, 2.3, .575, .5, n % 4 * .25, .75 + (n > 3 ? .125 : 0), .25, .125]);             // shop name
        if (r > .35) { const m = Math.floor(rnd(s + b * 3.7) * 8); p.S.push([side * 9.9, 5.9 + r, b * BLOCK + s + 1.2, 0, 2.0, .5, .5, m % 4 * .25, .75 + (m > 3 ? .125 : 0), .25, .125]); }   // blade sign
        const dens = ts ? 2 : r > .45 ? 1 : 0; for (let j = 0; j < dens; j++) { const u = rnd(b * 5.3 + s * 1.7 + j * 9 + side), c = Math.floor(u * 997) % 9, w = (ts ? 7 : 5) + u * 3.4, tall = c > 5; p.S.push([side * (11.4 - (ts ? 2.2 : 1.6)), (ts ? 9.5 : 9) + j * 9.5 + u * 2.5 + (tall ? 1.5 : 0), b * BLOCK + s + T.W * f * (.32 + .3 * j), side * -(.62 + .25 * u), tall ? w * .72 : w, tall ? w * 1.08 : w * .5, 1 + (c + j) % 7, tall ? .5 + (c % 2) * .25 : (c % 2) * .25, tall ? 0 : Math.floor(c / 2) * .25, .25, tall ? .75 : .25]); }
        s += T.W * f; } }
    this.plan.set(b, p); if (this.plan.size > 12) this.plan.delete(this.plan.keys().next().value); return p;
  }
  update(S, t, beat) {
    this.time.value = t; this.beat.value = beat; this.uS.value = S; for (const k in this.b) this.b[k].n = 0; let n = 0; const b0 = Math.floor((S - 25) / BLOCK), b1 = Math.floor((S + 230) / BLOCK), A = this.sAt;
    const L = this.list ??= []; L.length = 0;
    for (let b = b0; b <= b1; b++) { const p = this.block(b); for (const [k, s, side, f] of p.B) { const z = -(s - S); if (z - this.b[k].W * f < 14 && z > -235) L.push([z, k, side, f, 0]); }
      { const z = -(b * BLOCK + BLOCK - GAP - 6 - S); if (z < 5 && z > -150) for (const side of [1, -1]) { const k = TYPES[(b * 3 + (side > 0 ? 1 : 2)) % TYPES.length]; L.push([z, k, side, 27 / this.b[k].W, 46]); } }   // what you see down the cross street
      for (const q of p.S) { const z = -(q[2] - S); if (z > 8 || z < -190 || n >= 90) continue; A.iPos.array.set([q[0], q[1], z, q[3]], n * 4); A.iSize.array.set([q[4], q[5], q[6]], n * 3); A.iRect.array.set([q[7], q[8], q[9], q[10]], n * 4); n++; } }
    L.sort((p, q) => q[0] - p[0]); for (const k in this.b) this.b[k].near = 0; for (const [z, k, side, f, x] of L) { const T = this.b[k]; if (T.n >= 20) continue; T.at.array.set([z, side, f, x], T.n++ * 4); if (z > -85 && !x) T.near = T.n; }
    for (const k in this.b) { const T = this.b[k]; T.g.instanceCount = T.n; T.at.needsUpdate = true; } this.sg.instanceCount = n; for (const k in A) A[k].needsUpdate = true;
  }
  reflect(scene, cam, target, size) {
    const v = this.vcam, r = this.renderer; if (this.rt.width !== size[0]) this.rt.setSize(size[0], size[1]); v.projectionMatrix.copy(cam.projectionMatrix); v.projectionMatrixInverse.copy(cam.projectionMatrixInverse); v.position.set(cam.position.x, -cam.position.y, cam.position.z); v.up.set(0, -1, 0); v.lookAt(target.x, -target.y, target.z); v.updateMatrixWorld(); this.mirror.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse);
    this.road.visible = false; for (const k in this.b) this.b[k].g.instanceCount = this.b[k].near; r.setRenderTarget(this.rt); r.clear(); r.render(scene, v); r.setRenderTarget(null); this.road.visible = true; for (const k in this.b) this.b[k].g.instanceCount = this.b[k].n;
  }
  drop() { this.group.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const u of Object.values(o.material.uniforms)) if (u.value?.isTexture && u !== LIGHT.uEnv) u.value.dispose(); o.material.dispose(); }); this.rt.dispose(); }
}
