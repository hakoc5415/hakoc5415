// The people. Every fan on screen is one instance of a scanned-proportion body
// whose bones come from motion capture, stored as rows of matrices in a texture.
// The graphics chip does all the posing, so a crowd costs the phone almost no CPU.
import * as THREE from 'three'; import { Flock, tight } from './sight.js';
import { LIGHT, ENV_GLSL, DECK_GLSL, bin, loadTexture } from './light.js';

const KINDS = ['lars', 'ingrid', 'bjorn'];
const TYPE = { pos: [Float32Array, 3, false], nor: [Int8Array, 4, true], uv: [Uint16Array, 2, true], si: [Uint8Array, 4, false], sw: [Uint8Array, 4, true], ex: [Uint8Array, 4, true] };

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
  mat4 m = skin(iAnim.x);
  if (iAnim.z > .004) { mat4 n = skin(iAnim.y); m = m * (1. - iAnim.z) + n * iAnim.z; }
  vec3 p = (m * vec4(pos, 1.)).xyz * sizeOf(iLook.x); mat4 D = deckOf(iLook.x);
  // capes and braids stream behind the runner
  float f = ex.x, w = uTime * 9. + iLook.w;
  p.z += f * uWind * (.34 + .10 * sin(w + p.y * 5.)); p.y += f * f * uWind * (.20 + .06 * sin(w * 1.3 + p.x * 7.)); p.x += f * uWind * .05 * sin(w * .9 + p.y * 6.);
  p.x += p.y * iAnim.w;
  float c = cos(iPos.w), s = sin(iPos.w); mat3 r = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
  mat3 g = mat3(D) * r * mat3(m); vR0 = g[0]; vR1 = g[1]; vR2 = g[2];
  vN = g * nor.xyz; vAR = ex.zw;
  vec3 q = (D * vec4(r * p + iPos.xyz, 1.)).xyz; vW = q; vUv = uv0; vLook = iLook.xyz; vZone = ex.y * 255.; vFl = ex.x;
  gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
  // layers of clothing: shorts always lie under the shirt, the cape over it, however the body bends
  float z = vZone, lay = abs(z - 3.) < .5 ? .05 : abs(z - 5.) < .5 ? -.16 * max(dot(vec3(s, 0., c), normalize(cameraPosition - q)), 0.) : 0.;
  if (lay != 0.) { vec4 k = projectionMatrix * viewMatrix * vec4(q + normalize(q - cameraPosition) * lay, 1.); gl_Position.z = k.z / k.w * gl_Position.w; }
}`;

const frag = /* glsl */`
precision highp float; precision highp sampler2D;
in vec2 vUv; in vec3 vW, vR0, vR1, vR2, vLook; in float vZone, vFl; out vec4 outColor;
uniform sampler2D uColor, uNormal, uOrm, uFace; uniform vec3 cameraPosition; in vec3 vN; in vec2 vAR;
#ifdef CAST
uniform vec3 uPal[8]; uniform float uTime;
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
  vec4 c = texture(uColor, vUv); float z = floor(vZone + .5); if (z == 4. && c.a < .42) discard; vec3 a = c.rgb, orm = vec3(vAR.y, z == 5. ? .55 : 0., 0.); float ao = z == 4. ? mix(vAR.x, 1., .55) : z == 5. ? mix(vAR.x, 1., .5) : vAR.x; int j = int(vLook.y + .5); if (z == 1. && j > 0) a = clamp(a * uPal[j], 0., 1.); if (z == 2.) a *= mix(vec3(1.), vec3(.50, .40, .34), vLook.z); if (z == 4.) a *= mix(1., .35, fract(vLook.z * 5.7)); vec3 n = normalize(vN);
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
  if (z > 5.5) { vec4 q = textureGrad(uFace, vUv, fx, fy); if (z == 7. && q.a < .42) discard; a = q.rgb; ao = z == 7. ? mix(vAR.x, 1., .55) : vAR.x; orm = vec3(vAR.y, 0., 0.); n = normalize(vN); if (z == 6.) { a *= mix(vec3(1.), vec3(.42, .33, .28), vLook.z); z = 2.; } if (z == 7.) a *= vLook.z < .2 ? vec3(1.) : vLook.z < .45 ? vec3(.74, .62, .52) : vLook.z < .75 ? vec3(.40, .30, .26) : vec3(.15, .115, .105); }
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
export class Fans {
  static async load(base) {
    const f = new Fans(), meta = await (await fetch(base + 'clips.json')).json(); f.clips = meta.clips; f.kinds = {};
    await Promise.all(KINDS.map(async (k) => {
      const [m, a, color, normal, orm, face] = await Promise.all([bin(base + k + '.bin'), bin(base + 'anim_' + k + '.bin'), loadTexture(base + k + '_color.webp', true, { premultiplyAlpha: false }), loadTexture(base + k + '_normal.webp', false), loadTexture(base + k + '_orm.webp', false), loadTexture(base + k + '_face.webp', true, { premultiplyAlpha: false })]);
      const n = new DataView(m).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(m, 4, n))), o = 4 + n;
      const bones = new THREE.DataTexture(new Uint16Array(a), 64, meta.frames, THREE.RGBAFormat, THREE.HalfFloatType); bones.minFilter = bones.magFilter = THREE.LinearFilter; bones.needsUpdate = true;
      const seen = {}, get = (q, T, s, nrm, [at, len]) => seen[q + at] ??= new THREE.BufferAttribute(new T(m.slice(o + at, o + at + len * T.BYTES_PER_ELEMENT)), s, nrm); const lods = info.map((l) => { const g = {}; for (const [q, [T, s, nrm]] of Object.entries(TYPE)) g[q === 'uv' ? 'uv0' : q] = get(q, T, s, nrm, l[q]); g.idx = get('idx', Uint16Array, 1, false, l.idx); return g; }).map(short);
      f.kinds[k] = { bones, lods, color, normal, orm, face, info, rows: meta.frames };
    }));
    return f;
  }
  // somebody else than a fan: a king, a member of parliament, a Viking. One picture, soft normals in the corners; pal: other colours for the clothes
  async cast(base, k, pal = []) {
    if (this.kinds[k]) { pal.forEach((c, i) => this.kinds[k].pal[i + 1]?.set(...c)); return k; } const [m, a, color] = await Promise.all([bin(base + 'cast/' + k + '.bin'), bin(base + 'cast/anim_' + k + '.bin'), loadTexture(base + 'cast/' + k + '.webp', true, { premultiplyAlpha: false })]), n = new DataView(m).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(m, 4, n))), o = 4 + n, rows = a.byteLength / 512; const bones = new THREE.DataTexture(new Uint16Array(a), 64, rows, THREE.RGBAFormat, THREE.HalfFloatType); bones.minFilter = bones.magFilter = THREE.LinearFilter; bones.needsUpdate = true;
    const T = { ...TYPE }, seen = {}, get = (T, s, nrm, [at, len]) => seen[at] ??= new THREE.BufferAttribute(new T(m.slice(o + at, o + at + len * T.BYTES_PER_ELEMENT)), s, nrm), lods = info.lods.map((l) => { const g = {}; for (const [q, [C, s, nrm]] of Object.entries(T)) g[q === 'uv' ? 'uv0' : q] = get(C, s, nrm, l[q]); g.idx = get(Uint16Array, 1, false, l.idx); return g; }).map(short); const P = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(...(pal[i - 1] || [1, 1, 1]))); this.kinds[k] = { cast: true, bones, lods: lods.length > 4 ? lods : [lods[0], ...lods], color, info: info.lods, rows, pal: P }; return k;
  }
  kept = new Set();   // the drummer stays, whatever the places do
  forget(k) { const K = this.kinds[k]; if (!K?.cast || this.kept.has(k)) return; K.color.dispose(); K.bones.dispose(); delete this.kinds[k]; }
  // one drawable pool: every instance shares body type, detail level and textures
  pool(kind, lod, max, own = {}) { const K = this.kinds[kind]; return K.pool ? K.pool(lod, max, own) : this.draw({ ...K, geo: K.lods[lod] }, max, kind + lod, own); }
  draw(K, max, name, own = {}) {
    const g = new THREE.InstancedBufferGeometry(), L = K.geo;
    for (const q in L) if (q !== 'idx') g.setAttribute(q, L[q]);
    g.setIndex(L.idx); const flock = new Flock(g, ['iPos', 'iAnim', 'iLook'], max), { iPos: P, iAnim: A, iLook: L_ } = flock.raw, b5 = [0, 0, 0, 0, 0], ball = (i) => { i *= 4; const ten = Math.floor(L_[i] * .1 + .001), k = L_[i] - ten * 10; b5[0] = P[i]; b5[1] = P[i + 1] + .9 * k; b5[2] = P[i + 2]; b5[3] = 1.7 * k; b5[4] = ten; return b5; };
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, defines: K.cast ? { CAST: 1 } : K.part ? { [K.part]: 1 } : {}, uniforms: { ...LIGHT, uBones: { value: K.bones }, uRows: { value: K.rows }, uColor: { value: K.color }, ...(K.cast ? { uPal: { value: K.pal } } : { uNormal: { value: K.normal }, uOrm: { value: K.orm }, uFace: { value: K.face } }), uTime: this.time ??= { value: 0 }, uWind: this.wind ??= { value: 1 }, ...own } });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; g.instanceCount = 0;
    const fans = this;
    return { mesh, max, name, n: 0, begin() { this.n = 0; },
      // clip a at time ta (0..1), cross-faded towards clip b
      put(x, y, z, yaw, a, ta, b, tb, mix, lean, scale, jersey, skin, seed) {
        if (this.n >= max) { this.lost = (this.lost || 0) + 1; return; } const i = this.n++ * 4;
        P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = yaw; A[i] = fans.row(a, ta); A[i + 1] = mix > 0 ? fans.row(b, tb) : 0; A[i + 2] = mix; A[i + 3] = lean; L_[i] = scale; L_[i + 1] = jersey; L_[i + 2] = skin; L_[i + 3] = seed;
      },
      end(view) { flock.hand(this.n, mesh, view, ball); },
    };
  }
  row(c, t) { const [s, n, loop] = this.clips[c]; return s + (loop ? (t - Math.floor(t)) * n : Math.min(Math.max(t, 0), 1) * (n - 1)); }
}
