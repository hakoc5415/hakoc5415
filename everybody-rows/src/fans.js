// The people. Every fan on screen is one instance of a scanned-proportion body
// whose bones come from motion capture, stored as rows of matrices in a texture.
// The graphics chip does all the posing, so a crowd costs the phone almost no CPU.
import * as THREE from 'three'; import { Flock, tight } from './sight.js';
import { LIGHT, ENV_GLSL, DECK_GLSL, bin, loadTexture } from './light.js';

const KINDS = ['lars', 'ingrid', 'bjorn'];
const TYPE = { pos: [Float32Array, 3, false], nor: [Int8Array, 4, true], uv: [Uint16Array, 2, true], si: [Uint8Array, 4, false], sw: [Uint8Array, 4, true], ex: [Uint8Array, 4, true], mo: [Uint16Array, 1, false] };
// hands that hold something: how far the fingers close in each movement
const GRIP = { row: 1, ro: .9, pull: .9, cup: .55, gavel: 1, throne: .95, run: .45, jog: .45, hush: .35, ready: .3, sit: .25, drum: .12, vote: .1 };
/** The small shifts of a face and of a hand (tools/blender/alive.py) as a picture the graphics chip can look things up in. */
export function moves(b, o, m) { if (!m) return null; const [at, len] = m.at, q = new Int8Array(b, o + at, len), W = 1024, h = Math.ceil(len / 3 / W), d = new Int8Array(W * h * 4); for (let i = 0, j = 0; i < len; i += 3, j += 4) { d[j] = q[i]; d[j + 1] = q[i + 1]; d[j + 2] = q[i + 2]; } const t = new THREE.DataTexture(d, W, h, THREE.RGBAFormat, THREE.ByteType); t.internalFormat = 'RGBA8_SNORM'; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return { ...m, t, n: new THREE.Vector3(m.n, m.n1, m.s), ...(m.s ? { to: other(m), tone: null } : {}) }; }
// which part of MakeHuman's skin the pictures in faces_m.webp and faces_w.webp show, and their tone (tools/blender/cast_me.py many)
const MANY = { m: [0.74687, 0.28254, 0.99365, 0.75115], w: [0.72021, 0.28254, 0.99365, 0.75115] }, PALE = [.9264, .6795, .5359], SEX = { ingrid: 'w', mpw: 'w' };
function other(m) { return (k) => { const [x0, y0, x1, y1] = m.rect, R = MANY[SEX[k] || 'm'], [w, s] = m.cell, a = s / (w - 3) * (x1 - x0) / (R[2] - R[0]), b = s / (w - 3) * (y1 - y0) / (R[3] - R[1]); return { to: new THREE.Vector4(a, b, (x0 - R[0]) / (R[2] - R[0]) - 1.5 / s * a, (y0 - R[1]) / (R[3] - R[1]) - 1.5 / s * b), tone: new THREE.Vector4(...m.tone.map((t, i) => t / PALE[i]), KINDS.includes(k) ? 1 : 0), cell: w / s }; }; }

const vert = /* glsl */`
precision highp float; precision highp sampler2D;
in vec3 pos; in vec4 si, sw, ex; in vec2 uv0;
in vec4 nor; out vec3 vN; out vec2 vAR;
#ifdef BODY
out vec3 vRest;
#endif
in vec4 iPos;    // x y z yaw
in vec4 iAnim;   // row A, row B, blend, lean
in vec4 iLook;   // scale, jersey tint, skin tint, flutter phase
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 cameraPosition;
${DECK_GLSL}
uniform sampler2D uBones; uniform float uRows, uTime, uWind;
#ifdef MOVES
// what a face does, and hands that close. mo: which line of the table; uNow: how far mouths are open for the RO, glad or sad, singing
in float mo; uniform sampler2D uMoves; uniform vec3 uMo; uniform vec4 uNow; flat out vec2 vWho;   // which face, and a number of its own between 0 and 1
vec3 mv(int i) { return texelFetch(uMoves, ivec2(i & 1023, i >> 10), 0).xyz; }
vec3 alive(vec3 p, float skin, float grip) {
  float d = iLook.w, h = fract(sin(d * 12.9898) * 43758.5453), u = fract(h * 91.7); vWho = vec2(0.); if (d >= 1. && uMo.z > 0.) { vWho = vec2(floor(h * 5.999), u); if (skin > .5 && u < .6) vWho.x = 3.; if (skin < .2 && vWho.x == 3.) vWho.x = 1.; }
#ifdef FAR
  return p;   // from here on a mouth is smaller than a point of the screen: only who somebody is still counts
#endif
  if (mo < .5) return p; int i = int(mo + .5) - 1, n = int(uMo.x);
  if (si.x > 5.) return p + mv(i) * .13 * grip;
  float every = 2.6 + 2.4 * h, b = fract(uTime / every + h * 9.) * every, shut = smoothstep(0., .05, b) * (1. - smoothstep(.09, .18, b)), open = max(uNow.x * (d < 1. ? 1. : .70 + .30 * u), uNow.z * (.25 + .75 * abs(sin(uTime * (4.5 + 3. * u) + d)))), mood = uNow.y * (d < 1. ? 1. : .45 + .55 * u);
  if (open > .01) p += mv(i) * .05 * open; if (shut > .01) p += mv(n + i) * .05 * shut; if (abs(mood) > .02) p += mv((mood > 0. ? 2 : 3) * n + i) * .05 * abs(mood) * (1. - .6 * open);
  if (vWho.x > .5 && i < int(uMo.y)) p += mv(4 * n + (int(vWho.x + .5) - 1) * int(uMo.y) + i) * .05; return p;
}
#endif
out vec2 vUv; out vec3 vW; out vec3 vR0, vR1, vR2; out vec3 vLook; out float vZone, vFl;
mat4 bone(float b, float row) {
  float y = (row + .5) / uRows, x = b * 3. + .5;
  vec4 a = textureLod(uBones, vec2(x / 64., y), 0.), c = textureLod(uBones, vec2((x + 1.) / 64., y), 0.), d = textureLod(uBones, vec2((x + 2.) / 64., y), 0.);
  return mat4(a.x, c.x, d.x, 0., a.y, c.y, d.y, 0., a.z, c.z, d.z, 0., a.w, c.w, d.w, 1.);
}
// most corners hang on one or two bones only: do not look up the others
mat4 skin(float row) { mat4 m = bone(si.x, row) * sw.x; if (sw.y > 0.) m += bone(si.y, row) * sw.y; if (sw.z > 0.) m += bone(si.z, row) * sw.z; if (sw.w > 0.) m += bone(si.w, row) * sw.w; return m; }
void main() {
#ifdef BODY
  vRest = pos;
#endif
  float skinTone = mod(iLook.z, 2.); vec3 pos_ = pos;
#ifdef MOVES
  pos_ = alive(pos, skinTone, floor(iLook.z * .5) / 15.);
#endif
  mat4 m = skin(iAnim.x);
  if (iAnim.z > .004) { mat4 n = skin(iAnim.y); m = m * (1. - iAnim.z) + n * iAnim.z; }
  vec3 p = (m * vec4(pos_, 1.)).xyz * sizeOf(iLook.x); mat4 D = deckOf(iLook.x);
  // capes and braids stream behind the runner
  float f = ex.x, w = uTime * 9. + iLook.w;
  p.z += f * uWind * (.34 + .10 * sin(w + p.y * 5.)); p.y += f * f * uWind * (.20 + .06 * sin(w * 1.3 + p.x * 7.)); p.x += f * uWind * .05 * sin(w * .9 + p.y * 6.);
  p.x += p.y * iAnim.w;
  float c = cos(iPos.w), s = sin(iPos.w); mat3 r = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
  mat3 g = mat3(D) * r * mat3(m); vR0 = g[0]; vR1 = g[1]; vR2 = g[2];
  vN = g * nor.xyz; vAR = ex.zw;
  vec3 q = (D * vec4(r * p + iPos.xyz, 1.)).xyz; vW = q; vUv = uv0; vLook = vec3(iLook.xy, skinTone); vZone = ex.y * 255.; vFl = ex.x;
  gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
  // layers of clothing: shorts always lie under the shirt, the cape over it, however the body bends
  float z = vZone, up = (si.x < 2.5 ? sw.x : 0.) + (si.y < 2.5 ? sw.y : 0.) + (si.z < 2.5 ? sw.z : 0.), lay = abs(z - 3.) < .5 || abs(z - 10.) < .5 ? .05 * smoothstep(.04, .40, up) : abs(z - 5.) < .5 ? -.16 * max(dot(vec3(s, 0., c), normalize(cameraPosition - q)), 0.) : 0.;
  if (lay != 0.) { vec4 k = projectionMatrix * viewMatrix * vec4(q + normalize(q - cameraPosition) * lay, 1.); gl_Position.z = k.z / k.w * gl_Position.w; }
}`;

const frag = /* glsl */`
precision highp float; precision highp sampler2D;
in vec2 vUv; in vec3 vW, vR0, vR1, vR2, vLook; in float vZone, vFl; out vec4 outColor;
uniform sampler2D uColor, uNormal, uOrm, uFace; uniform vec3 cameraPosition; in vec3 vN; in vec2 vAR;
#ifdef CAST
uniform vec3 uPal[8]; uniform float uTime;
#endif
#ifdef MANY
// other faces for those in the crowd: six skins side by side, and hair in five more colours
flat in vec2 vWho; uniform sampler2D uMany; uniform vec4 uTo; uniform vec4 uTone; uniform float uCell;
vec3 facing(vec3 a, vec2 uv, vec2 fx, vec2 fy) { if (vWho.x < .5 || uv.x > uCell || uv.y > uCell) return a; vec2 k = uTo.xy * vec2(1. / 6., .5); return textureGrad(uMany, (clamp(uv * uTo.xy + uTo.zw, .01, .99) + vec2(floor(vWho.x + .5), uTone.w)) * vec2(1. / 6., .5), fx * k, fy * k).rgb * uTone.rgb; }
vec3 combed(vec3 a) { float u = vWho.y; if (u < .30) return a; float g = dot(a, vec3(.5, .4, .1)); return g * (u < .48 ? vec3(1.9, 1.42, .80) : u < .66 ? vec3(1.0, .64, .38) : u < .82 ? vec3(.36, .29, .25) : u < .93 ? vec3(1.75, .78, .28) : vec3(1.30, 1.27, 1.22)); }
#endif
#ifdef BODY
in vec3 vRest; uniform vec3 uSkin; uniform sampler2D uBack; uniform vec4 uBox;
#endif
#ifdef HEAD
uniform vec3 uHair; uniform float uEye;
#endif
${ENV_GLSL}
void main() {
#ifdef CAST
  vec4 c = texture(uColor, vUv); float z = floor(vZone + .5); if (z == 4. && c.a < .42) discard; vec3 a = c.rgb, orm = vec3(vAR.y, z == 5. ? .55 : 0., 0.); float ao = z == 4. ? mix(vAR.x, 1., .55) : z == 5. ? mix(vAR.x, 1., .5) : vAR.x; int j = int(vLook.y + .5); if (z == 1. && j > 0) a = clamp(a * uPal[j], 0., 1.); 
#ifdef MANY
  if (z == 2.) a = facing(a, vUv, dFdx(vUv), dFdy(vUv)); if (z == 4.) a = vLook.z < .5 ? combed(a) : dot(a, vec3(.5, .4, .1)) * vec3(.34, .27, .235);
#endif
  if (z == 2.) a *= mix(vec3(1.), vec3(.50, .40, .34), vLook.z); if (z == 4.) a *= mix(1., .35, fract(vLook.z * 5.7)); vec3 n = normalize(vN);
#elif defined(HEAD)
  // a head of its own (src/me.js): 6 the painted skin, 7 hair in its colour, 8 eyes, 9 lashes
  float z = floor(vZone + .5), ao = vAR.x; vec3 n = normalize(vN), orm = vec3(vAR.y, 0., 0.); vec2 fx = dFdx(vUv), fy = dFdy(vUv); vec3 a; float dull = z == 7. ? .3 : 1.;
  if (z == 6.) { a = textureGrad(uFace, vUv, fx, fy).rgb; z = 2.; } else { vec4 q = textureGrad(uColor, z == 8. ? vUv + vec2(uEye, 0.) : vUv, fx, fy); if (z != 8. && q.a < .42) discard; a = q.rgb; if (z == 7.) { a = min(a * uHair, vec3(1.)); ao = mix(ao, 1., .5); } if (z == 8.) ao = mix(ao, 1., .45); }
#else
  vec4 c = texture(uColor, vUv); vec3 orm = texture(uOrm, vUv).rgb; float ao = c.a;
  vec3 a = c.rgb; float z = floor(vZone + .5);
#ifdef BODY
  // the clean back of the shirt, before it gets its colour
  vec2 pb = vec2(1. - (vRest.x - uBox.x) / uBox.z, 1. - (vRest.y - uBox.y) / uBox.w); vec3 ink = vec3(0.); if (z == 1. && abs(pb.x - .5) < .66 && pb.y > 0. && pb.y < 1.) { ink = texture(uBack, clamp(pb, .002, .998)).rgb; a = mix(a, vec3(.492, .006, .0179) * ink.r * ink.r * 1.9, max(smoothstep(.014, .045, a.g), smoothstep(.33, .24, a.r)) * smoothstep(0., .02, pb.y) * smoothstep(1., .98, pb.y) * step(vRest.z, .03) * step(abs(vRest.x), .21));   /* only where the old letters were: not the collar in front, not the cuffs */ if (vRest.z > .03) ink = vec3(0.); }
#endif
  if (z == 1. && vLook.y > .5) { float j = floor(vLook.y + .5); vec3 g = vec3(dot(a, vec3(.4, .5, .1))) * vec3(2., 2., 2.05); a = j < 1.5 ? g : g * (j < 2.5 ? vec3(.05, .13, .52) : j < 3.5 ? vec3(1.05, .72, .06) : j < 4.5 ? vec3(.04, .34, .14) : j < 5.5 ? vec3(.10, .10, .12) : vec3(.95, .34, .05)); }   // the white shirt; and the rest of the city joining in its own colours
#ifdef BODY
  if (z == 1.) { bool pale = abs(vLook.y - 1.) < .5 || abs(vLook.y - 3.) < .5; a = mix(a, pale ? vec3(.95) : vec3(.010, .016, .060), ink.b); a = mix(a, pale ? vec3(.010, .016, .060) : vec3(.93), ink.g); }
  if (z == 2.) a *= uSkin;
#else
  if (z == 2.) a *= mix(vec3(1.), vec3(.42, .33, .28), vLook.z);
#endif
  if (z == 4.) a *= mix(vec3(1.), vec3(.28, .20, .18), step(.35, fract(vLook.z * 7.3 + .1)));
  vec3 n0 = texture(uNormal, vUv).xyz * 2. - 1.; vec3 n = normalize(vR0 * n0.x + vR1 * n0.y + vR2 * n0.z);
  // the head has a picture of its own: 6 skin, 7 hair (the darker the skin, the darker), 8 eyes
  vec2 fx = dFdx(vUv), fy = dFdy(vUv);
  if (z > 5.5) { vec4 q = textureGrad(uFace, vUv, fx, fy); if (z == 7. && q.a < .42) discard; a = q.rgb; ao = z == 7. ? mix(vAR.x, 1., .55) : vAR.x; orm = vec3(vAR.y, 0., 0.); n = normalize(vN); 
#ifdef MANY
    if (z == 6.) a = facing(a, vUv, fx, fy); if (z == 7. && vLook.z < .5) a = combed(a);
#endif
    if (z == 6.) { a *= mix(vec3(1.), vec3(.42, .33, .28), vLook.z); z = 2.; } if (z == 7.) a *= vLook.z < .2 ? vec3(1.) : vLook.z < .45 ? vec3(.74, .62, .52) : vLook.z < .75 ? vec3(.40, .30, .26) : vec3(.15, .115, .105); }
#endif
  vec3 v = normalize(cameraPosition - vW); if (!gl_FrontFacing) n = dot(n, v) < 0. ? -n : n;
  float rough = orm.r, metal = orm.g, nv = max(dot(n, v), .02), nl = dot(n, uSunDir);
  float skin = z == 2. ? 1. : 0.;
  vec3 sun = uSun * mix(max(nl, 0.), clamp((nl + .35) / 1.35, 0., 1.), skin * .6); sun *= mix(vec3(1.), vec3(1.12, .92, .82), skin * (1. - max(nl, 0.)));
  vec3 amb = mix(uGround, uSky, n.y * .5 + .5) + uFill * pow(max(dot(n, normalize(vec3(.25, .45, 1.))), 0.), 1.2) + uFill * .42 * (max(n.x, 0.) * vec3(.75, .85, 1.15) + max(-n.x, 0.) * vec3(1.25, .82, .78));
  vec3 dif = a * (1. - metal);
  vec3 col = dif * (sun * mix(ao, 1., .35) + amb * ao) * .3183 * 1.9;
  // reflections: sky and street on metal, a soft sheen on cloth and skin
  vec3 f0 = mix(vec3(.035), a, metal), r = reflect(-v, n); float fr = p5(1. - nv);
  vec3 F = f0 + (max(vec3(1. - rough), f0) - f0) * fr * mix(.45, 1., metal);
#ifdef HEAD
  F *= dull;
#endif
#if defined(HEAD) || defined(BODY)
  if (skin > .5) F *= mix(.16, 1., clamp(dot(a, vec3(.8)), 0., 1.));   // dark skin and shaved hair do not turn grey against the sky
#endif
  col += env(r, rough * 6.5) * F * ao * 1.5;
  vec3 h = normalize(v + uSunDir); float al = rough * rough, nh = max(dot(n, h), 0.), d = nh * nh * (al * al - 1.) + 1.;
  col += uSun * max(nl, 0.) * (f0 + (1. - f0) * p5(1. - max(dot(v, h), 0.))) * min(al * al / (12.57 * d * d * max(nv, .2)), 6.) * ao;
#ifdef CAST
  if (z == 8.) col = col * .22 + a * (.80 + .25 * sin(uTime * 2.1 + vW.y * 26. + vW.x * 9.));   // what shines by itself: lamps, ice under the northern lights
#endif
  col = haze(col, vW);
  outColor = vec4(film(col), 1.);
}`;

const short = ({ idx, ...at }, i) => { if (!i) return { ...at, idx }; const t = tight(at, idx); return { ...t.at, idx: t.idx }; };
const manyOf = (m, k) => m?.to ? { sex: SEX[k] || 'm', ...m.to(k) } : null;
export class Fans {
  static async load(base) {
    const f = new Fans(), [meta, m, w] = await Promise.all([fetch(base + 'clips.json').then((r) => r.json()), ...['m', 'w'].map((k) => loadTexture(base + 'faces_' + k + '.webp', true, { premultiplyAlpha: false }))]); f.clips = meta.clips; f.kinds = {}; f.skins = { m, w };
    await Promise.all(KINDS.map(async (k) => {
      const [m, a, color, normal, orm, face] = await Promise.all([bin(base + k + '.bin'), bin(base + 'anim_' + k + '.bin'), loadTexture(base + k + '_color.webp', true, { premultiplyAlpha: false, plain: true }), loadTexture(base + k + '_normal.webp', false, { plain: true }), loadTexture(base + k + '_orm.webp', false, { plain: true }), loadTexture(base + k + '_face.webp', true, { premultiplyAlpha: false })]);
      const n = new DataView(m).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(m, 4, n))), o = 4 + n;
      const bones = new THREE.DataTexture(new Uint16Array(a), 64, meta.frames, THREE.RGBAFormat, THREE.HalfFloatType); bones.minFilter = bones.magFilter = THREE.LinearFilter; bones.needsUpdate = true;
      const mv = moves(m, o, info[0].move), seen = {}, get = (q, T, s, nrm, [at, len]) => seen[q + at] ??= new THREE.BufferAttribute(new T(m.slice(o + at, o + at + len * T.BYTES_PER_ELEMENT)), s, nrm); const lods = info.map((l) => { const g = {}; for (const [q, [T, s, nrm]] of Object.entries(TYPE)) if (l[q]) g[q === 'uv' ? 'uv0' : q] = get(q, T, s, nrm, l[q]); g.idx = get('idx', Uint16Array, 1, false, l.idx); return g; }).map(short);
      f.kinds[k] = { bones, lods, color, normal, orm, face, info, rows: meta.frames, moves: mv, many: manyOf(mv, k) };
    }));
    return f;
  }
  // somebody else than a fan: a king, a member of parliament, a Viking. One picture, soft normals in the corners; pal: other colours for the clothes
  async cast(base, k, pal = []) {
    if (this.kinds[k]) { pal.forEach((c, i) => this.kinds[k].pal[i + 1]?.set(...c)); return k; } const [m, a, color] = await Promise.all([bin(base + 'cast/' + k + '.bin'), bin(base + 'cast/anim_' + k + '.bin'), loadTexture(base + 'cast/' + k + '.webp', true, { premultiplyAlpha: false })]), n = new DataView(m).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(m, 4, n))), o = 4 + n, rows = a.byteLength / 512; const bones = new THREE.DataTexture(new Uint16Array(a), 64, rows, THREE.RGBAFormat, THREE.HalfFloatType); bones.minFilter = bones.magFilter = THREE.LinearFilter; bones.needsUpdate = true;
    const T = { ...TYPE }, seen = {}, get = (T, s, nrm, [at, len]) => seen[at] ??= new THREE.BufferAttribute(new T(m.slice(o + at, o + at + len * T.BYTES_PER_ELEMENT)), s, nrm), lods = info.lods.map((l) => { const g = {}; for (const [q, [C, s, nrm]] of Object.entries(T)) if (l[q]) g[q === 'uv' ? 'uv0' : q] = get(C, s, nrm, l[q]); g.idx = get(Uint16Array, 1, false, l.idx); return g; }).map(short); const P = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(...(pal[i - 1] || [1, 1, 1]))); this.kinds[k] = { cast: true, bones, lods: lods.length > 4 ? lods : [lods[0], ...lods], color, info: info.lods, rows, pal: P, moves: moves(m, o, info.mo) }; this.kinds[k].many = manyOf(this.kinds[k].moves, k); return k;
  }
  now = { value: new THREE.Vector4() };   // what all faces do: see faces() in src/stage.js
  kept = new Set();   // the drummer stays, whatever the places do
  forget(k) { const K = this.kinds[k]; if (!K?.cast || this.kept.has(k)) return; K.color.dispose(); K.bones.dispose(); K.moves?.t.dispose(); delete this.kinds[k]; }
  // one drawable pool: every instance shares body type, detail level and textures
  pool(kind, lod, max, own = {}) { const K = this.kinds[kind]; return K.pool ? K.pool(lod, max, own) : this.draw({ ...K, geo: K.lods[lod], far: lod > 2 }, max, kind + lod, own); }
  draw(K, max, name, own = {}) {
    const g = new THREE.InstancedBufferGeometry(), L = K.geo;
    for (const q in L) if (q !== 'idx') g.setAttribute(q, L[q]);
    g.setIndex(L.idx); const flock = new Flock(g, ['iPos', 'iAnim', 'iLook'], max), { iPos: P, iAnim: A, iLook: L_ } = flock.raw, b5 = [0, 0, 0, 0, 0], ball = (i) => { i *= 4; const ten = Math.floor(L_[i] * .1 + .001), k = L_[i] - ten * 10; b5[0] = P[i]; b5[1] = P[i + 1] + .9 * k; b5[2] = P[i + 2]; b5[3] = 1.7 * k; b5[4] = ten; return b5; };
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, defines: { ...(K.cast ? { CAST: 1 } : K.part ? { [K.part]: 1 } : {}), ...(K.moves ? { MOVES: 1 } : {}), ...(K.far ? { FAR: 1 } : {}), ...(K.many ? { MANY: 1 } : {}) }, uniforms: { ...LIGHT, uBones: { value: K.bones }, uRows: { value: K.rows }, uColor: { value: K.color }, ...(K.cast ? { uPal: { value: K.pal } } : { uNormal: { value: K.normal }, uOrm: { value: K.orm }, uFace: { value: K.face } }), ...(K.moves ? { uMoves: { value: K.moves.t }, uMo: { value: K.moves.n }, uNow: this.now } : {}), ...(K.many ? { uMany: { value: this.skins[K.many.sex] }, uTo: { value: K.many.to }, uTone: { value: K.many.tone }, uCell: { value: K.many.cell } } : {}), uTime: this.time ??= { value: 0 }, uWind: this.wind ??= { value: 1 }, ...own } });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; g.instanceCount = 0;
    const fans = this;
    return { mesh, max, name, n: 0, begin() { this.n = 0; },
      // clip a at time ta (0..1), cross-faded towards clip b
      put(x, y, z, yaw, a, ta, b, tb, mix, lean, scale, jersey, skin, seed) {
        if (this.n >= max) { this.lost = (this.lost || 0) + 1; return; } const i = this.n++ * 4;
        P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = yaw; A[i] = fans.row(a, ta); A[i + 1] = mix > 0 ? fans.row(b, tb) : 0; A[i + 2] = mix; A[i + 3] = lean; L_[i] = scale; L_[i + 1] = jersey; const ga = GRIP[a] || 0, gb = mix > 0 ? GRIP[b] || 0 : ga; L_[i + 2] = Math.min(skin, 1.9) + 2 * Math.round(15 * (ga + (gb - ga) * mix)); L_[i + 3] = seed;
      },
      end(view) { flock.hand(this.n, mesh, view, ball); },
    };
  }
  /** Where the middle of both closed hands is, frame by frame, in one movement: there the oar has to be. As in row_hands of clips.json, but in the palm and not at the wrist */
  grip(k, c) { const K = this.kinds[k], at = K.grips ??= {}; return at[c] ??= (() => { const [s, n] = this.clips[c], D = K.bones.image.data, g = K.moves?.grip, f = THREE.DataUtils.fromHalfFloat, o = []; if (!g) return this.clips[c + '_hands']; for (let i = s; i < s + n; i++) o.push([['L', 8], ['R', 12]].map(([q, b]) => { const v = g[q]; return [0, 1, 2].map((r) => { const e = (i * 64 + b * 3 + r) * 4; return f(D[e]) * v[0] + f(D[e + 1]) * v[1] + f(D[e + 2]) * v[2] + f(D[e + 3]); }); })); return o; })(); }
  row(c, t) { const [s, n, loop] = this.clips[c]; return s + (loop ? (t - Math.floor(t)) * n : Math.min(Math.max(t, 0), 1) * (n - 1)); }
}
