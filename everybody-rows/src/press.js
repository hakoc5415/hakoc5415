// Pictures take a quarter of the room: the graphics chip itself packs every picture into blocks of 4 x 4 points (ASTC, 8 bits a point instead of 32)
// while the place is being built. The files stay small, nothing is computed on the processor, and the chip reads packed pictures faster, too.
// A phone that cannot do it, or does it wrongly (it is asked first, with a picture whose answer is known), keeps the plain pictures.
import * as THREE from 'three';

// ---------- the numbers of the format
const trits = (T) => { const b = (i) => T >> i & 1; let C, t = []; if ((T >> 2 & 7) === 7) { C = (T >> 5 & 7) << 2 | T & 3; t[4] = t[3] = 2; } else { C = T & 31; if ((T >> 5 & 3) === 3) { t[4] = 2; t[3] = b(7); } else { t[4] = b(7); t[3] = T >> 5 & 3; } } const c = (i) => C >> i & 1; if ((C & 3) === 3) { t[2] = 2; t[1] = c(4); t[0] = c(3) << 1 | c(2) & (1 - c(3)); } else if ((C >> 2 & 3) === 3) { t[2] = t[1] = 2; t[0] = C & 3; } else { t[2] = c(4); t[1] = C >> 2 & 3; t[0] = c(1) << 1 | c(0) & (1 - c(1)); } return t; };
const PACKED = (() => { const out = new Uint32Array(64), done = new Set(); for (let T = 0; T < 256; T++) { const t = trits(T), i = t[0] + 3 * t[1] + 9 * t[2] + 27 * t[3] + 81 * t[4]; if (done.has(i) || t.some((v) => v > 2)) continue; done.add(i); out[i >> 2] |= T << (i & 3) * 8; } return out; })();   // five numbers from 0 to 2 in eight bits
// the steps between two colours, in order: [how far, which code]
const steps = (n, C, B) => { const L = []; for (let D = 0; D < 3; D++) for (let m = 0; m < 1 << n; m++) { const A = m & 1 ? 127 : 0; let T = D * C + B(m); T ^= A; T = A & 32 | T >> 2; if (T > 32) T++; L.push([T, D << n | m]); } return L.sort((a, b) => a[0] - b[0]); };
export const W12 = steps(2, 23, (m) => (m >> 1) * 0b1000101), W6 = steps(1, 50, () => 0);
export const E48 = (() => { const L = []; for (let D = 0; D < 3; D++) for (let m = 0; m < 16; m++) { const h = m >> 1, A = m & 1 ? 511 : 0; let T = D * 22 + (h << 6 | h); T ^= A; L.push([A & 128 | T >> 2, D << 4 | m]); } return L.sort((a, b) => a[0] - b[0]); })();   // 48 sizes of a colour

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;`;
const VERT = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`;
const list = (L, k) => L.map((q) => k ? `${q[1]}u` : (q[0] / 64).toFixed(6)).join(',');
const PACK = () => `${HEAD}
uniform sampler2D uPic; uniform int uLevel; uniform bool uCurve; uniform uvec4 uTrits[16]; out uvec4 block;
const float ST[25] = float[25](${list(W12)}, ${list(W6)}, 0., .328125, .671875, 1., 0., .5, 1.); const uint C12[12] = uint[12](${list(W12, 1)}); const uint C6[6] = uint[6](${list(W6, 1)});
const float E48[48] = float[48](${E48.map((q) => (q[0] / 255).toFixed(6)).join(',')}); const uint F48[48] = uint[48](${E48.map((q) => q[1] + 'u').join(',')});
const ivec2 K12 = ivec2(0, 12), K6 = ivec2(12, 6), K4 = ivec2(18, 4), K3 = ivec2(22, 3);   // where the steps begin, and how many there are
vec4 P[16]; uvec4 B; struct Line { vec4 a, b; int i[16]; vec4 e; };
vec4 curve(vec4 c) { return uCurve ? vec4(mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, c.rgb)), c.a) : c; }
void put(uint v, int at) { int w = at >> 5, s = at & 31; B[w] |= v << s; if (s > 0 && w < 3) B[w + 1] |= v >> (32 - s); }
uint turned(uint v) { v = (v >> 1 & 0x55555555u) | (v & 0x55555555u) << 1; v = (v >> 2 & 0x33333333u) | (v & 0x33333333u) << 2; v = (v >> 4 & 0x0F0F0F0Fu) | (v & 0x0F0F0F0Fu) << 4; v = (v >> 8 & 0x00FF00FFu) | (v & 0x00FF00FFu) << 8; return v >> 16 | v << 16; }
int fine(float v) { int k = clamp(int(v * 47. + .5), 1, 46), b = k; float d = abs(E48[k] - v); for (int j = -1; j < 2; j += 2) { float e = abs(E48[k + j] - v); if (e < d) { d = e; b = k + j; } } return b; }
vec4 snap(vec4 v, bool rough) { v = clamp(v, 0., 1.); return rough ? vec4(E48[fine(v.x)], E48[fine(v.y)], E48[fine(v.z)], E48[fine(v.w)]) : floor(v * 255. + .5) / 255.; }
// every point goes to the nearest step between a and b (they lie evenly enough to be counted off); only what the mask lets through counts. e: what is left over, channel by channel
void fit(inout Line L, vec4 m, ivec2 K) { vec4 d = (L.b - L.a) * m, p = d / max(dot(d, d), 1e-9); float n = float(K.y - 1), o = .5 - dot(L.a, p) * n; p *= n; L.e = vec4(0.); for (int i = 0; i < 16; i++) { int k = clamp(int(dot(P[i], p) + o), 0, K.y - 1); L.i[i] = k; vec4 e = (L.a - P[i]) * m + d * ST[K.x + k]; L.e += e * e; } }
float sum(vec4 v) { return dot(v, vec4(1.)); }
// the best pair of colours for the points of the block
Line line(vec4 m, vec4 mid, ivec2 K, bool rough) {
  Line L; vec4 v[16]; vec4 g = vec4(0.); int top = 0; for (int i = 0; i < 16; i++) { v[i] = (P[i] - mid) * m; g += v[i] * v[i]; } float big = max(max(g.x, g.y), max(g.z, g.w)); vec4 ax = vec4(equal(g, vec4(big))); ax /= sum(ax);
  // along which line do they differ most?
  for (int r = 0; r < 3; r++) { vec4 s = vec4(0.); for (int i = 0; i < 16; i++) s += v[i] * dot(v[i], ax); ax = s / max(max(max(abs(s.x), abs(s.y)), max(abs(s.z), abs(s.w))), 1e-12); }
  float l = dot(ax, ax), t0 = 0., t1 = 0.; if (big > 1e-6) for (int i = 0; i < 16; i++) { float t = dot(v[i], ax); t0 = min(t0, t); t1 = max(t1, t); } l = max(l, 1e-6); L.a = snap(mid + ax * t0 / l, rough); L.b = snap(mid + ax * t1 / l, rough); fit(L, m, K);
  // with the steps known, the two ends can be placed better
  float s = sum(L.e); if (s > 4e-4) { float aa = 0., ab = 0., bb = 0.; vec4 x = vec4(0.), y = vec4(0.); for (int i = 0; i < 16; i++) { float w = ST[K.x + L.i[i]], u = 1. - w; aa += u * u; ab += u * w; bb += w * w; x += P[i] * u; y += P[i] * w; } float d = aa * bb - ab * ab; if (abs(d) > 1e-6) { Line N; N.a = snap((x * bb - y * ab) / d, rough); N.b = snap((y * aa - x * ab) / d, rough); fit(N, m, K); if (sum(N.e) < s) L = N; } }
  return L;
}
// the darker end comes first: the format reads a second meaning into the order. The steps are the same from both ends
void up(inout Line L, vec4 by, ivec2 K) { if (dot(L.a, by) > dot(L.b, by)) { vec4 q = L.a; L.a = L.b; L.b = q; for (int i = 0; i < 16; i++) L.i[i] = K.y - 1 - L.i[i]; } }
uint five(uint t[5]) { uint k = t[0] + 3u * t[1] + 9u * t[2] + 27u * t[3] + 81u * t[4]; return uTrits[k >> 4][k >> 2 & 3u] >> ((k & 3u) * 8u) & 255u; }
// numbers of the kind 'three times a power of two', five by five
void row(uint c[32], int count, int n, int o) { for (int g = 0; g < count; g += 5) { uint t[5]; uint m[5]; for (int j = 0; j < 5; j++) { uint v = g + j < count ? c[g + j] : 0u; t[j] = v >> n; m[j] = v & uint((1 << n) - 1); } uint T = five(t); int left = count - g;
    put(m[0], o); o += n; put(T & 3u, o); o += 2; if (left < 2) break; put(m[1], o); o += n; put(T >> 2 & 3u, o); o += 2; if (left < 3) break; put(m[2], o); o += n; put(T >> 4 & 1u, o); o += 1; if (left < 4) break; put(m[3], o); o += n; put(T >> 5 & 3u, o); o += 2; if (left < 5) break; put(m[4], o); o += n; put(T >> 7, o); o += 1; } }
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy) * 4, top = textureSize(uPic, uLevel) - 1; vec4 mid = vec4(0.); float lo = 1.;
  for (int i = 0; i < 16; i++) { ivec2 q = min(at + ivec2(i & 3, i >> 2), top); P[i] = curve(texelFetch(uPic, q, uLevel)); mid += P[i]; lo = min(lo, P[i].a); }
  mid /= 16.; bool full = lo > .998; if (full) { for (int i = 0; i < 16; i++) P[i].a = 1.; mid.a = 1.; } vec4 one = vec4(1.), rgb = vec4(1., 1., 1., 0.);
  ivec2 K = full ? K12 : K6; Line L = line(one, mid, K, false), Q, R; int own = -1; float worst = sum(L.e);
  // two planes: one of the four goes its own way, for whatever has nothing to do with the rest. Only where one line does not do
  if (worst > (full ? .008 : .004)) { int c = 3; if (full) { c = L.e.x > L.e.y ? 0 : 1; if (L.e.z > L.e[c]) c = 2; } vec4 m = vec4(0.); m[c] = 1.; ivec2 k = full ? K3 : K4; Q = line((full ? rgb : one) - m, mid, k, !full); R = line(m, mid, k, !full); if (sum(Q.e) + sum(R.e) < worst) own = c; }
  B = uvec4(0u); uint c[32]; for (int i = 0; i < 32; i++) c[i] = 0u;
  if (own < 0) { up(L, rgb, K); for (int i = 0; i < 16; i++) c[i] = full ? C12[L.i[i]] : C6[L.i[i]]; row(c, 16, full ? 2 : 1, 0); }
  else { vec4 m = vec4(0.); m[own] = 1.; up(Q, rgb - m * rgb, full ? K3 : K4); up(R, m, full ? K3 : K4); L.a = mix(Q.a, R.a, m); L.b = mix(Q.b, R.b, m); if (full) { for (int i = 0; i < 16; i++) { c[i * 2] = uint(Q.i[i]); c[i * 2 + 1] = uint(R.i[i]); } row(c, 32, 0, 0); } else for (int i = 0; i < 16; i++) { put(uint(Q.i[i]), i * 4); put(uint(R.i[i]), i * 4 + 2); } }
  B = uvec4(turned(B.w), turned(B.z), turned(B.y), turned(B.x));   // the steps are written from the far end, back to front
  uvec4 u = uvec4(L.a * 255. + .5), v = uvec4(L.b * 255. + .5); put(full ? 8u : 12u, 13);
  if (own < 0) put(full ? 0x251u : 0x43u, 0); else if (full) { put(0x451u, 0); put(uint(own), 74); } else { put(0x442u, 0); put(3u, 62); }
  if (own == 3) { for (int i = 0; i < 32; i++) c[i] = 0u; for (int i = 0; i < 4; i++) { c[i * 2] = F48[fine(L.a[i])]; c[i * 2 + 1] = F48[fine(L.b[i])]; } row(c, 8, 4, 17); }
  else { put(u.r, 17); put(v.r, 25); put(u.g, 33); put(v.g, 41); put(u.b, 49); put(v.b, 57); if (!full) { put(u.a, 65); put(v.a, 73); } }
  block = B;
}`;

// ---------- the work itself
const S = { gl: null, on: false, line: Promise.resolve() }, FMT = { false: 0x93B0, true: 0x93D0 }, levelsOf = (w, h) => 1 + Math.floor(Math.log2(Math.max(w, h)));
const program = (gl, fs) => { const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]].map(([k, s]) => { const q = gl.createShader(k); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); return q; }); gl.linkProgram(p); const ok = gl.getProgramParameter(p, gl.LINK_STATUS), why = ok ? '' : (gl.getProgramInfoLog(p) || '') + (gl.getShaderInfoLog(sh[1]) || ''); for (const q of sh) gl.deleteShader(q); if (!ok) throw new Error(why); return p; };
const maker = () => { const { gl } = S; if (S.prog) return S.prog; const p = program(gl, PACK()), u = (k) => gl.getUniformLocation(p, k); gl.useProgram(p); gl.uniform4uiv(u('uTrits'), PACKED); gl.uniform1i(u('uPic'), 0); return S.prog = { p, level: u('uLevel'), curve: u('uCurve') }; };
const MOST = 50000, band = () => S.rowing?.() ? 10000 : MOST;   // so many blocks at a time, few while somebody rows: then whoever draws the game gets a turn
// a drawing surface with one point for every block, and a drawer on the chip itself through which the blocks go into the picture
function desk(gl, w, h) { if (!S.fb || w > S.w || h > S.h) { S.w = Math.max(w, S.w || 0); S.h = Math.max(h, S.h || 0); if (S.out) gl.deleteTexture(S.out); S.out = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, S.out); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, S.w, S.h); S.fb ||= gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, S.out, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('surface'); } gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb); }
function clean(gl) { gl.bindVertexArray(null); for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.STENCIL_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.SAMPLE_COVERAGE, gl.RASTERIZER_DISCARD]) gl.disable(c); gl.colorMask(true, true, true, true); gl.activeTexture(gl.TEXTURE0); gl.bindSampler(0, null); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE], [gl.UNPACK_ALIGNMENT, 4], [gl.PACK_ALIGNMENT, 4], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_SKIP_ROWS, 0], [gl.UNPACK_SKIP_PIXELS, 0], [gl.PACK_ROW_LENGTH, 0], [gl.PACK_SKIP_ROWS, 0], [gl.PACK_SKIP_PIXELS, 0]]) gl.pixelStorei(k, v); }
const wrapOf = (gl, w) => w === THREE.RepeatWrapping ? gl.REPEAT : w === THREE.MirroredRepeatWrapping ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
// put(gl, layer) hands the plain picture to the chip. Stops now and then, so that others can draw. -> the packed picture
// cut: put(gl, 0, y, rows) can also hand it over strip by strip
function* work({ w, h, layers = 0, srgb = false, wrapS, wrapT, anisotropy = 1, cut = false, plain: only = false, put }) {
  const { gl } = S, D = gl.TEXTURE_2D, T = layers ? gl.TEXTURE_2D_ARRAY : D, n = levelsOf(w, h), plain = gl.createTexture(), small = only ? plain : gl.createTexture(), fmt = FMT[srgb], kind = srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8; let ok = false;
  try {
    clean(gl); const M = only ? null : maker(); gl.bindTexture(T, small); if (layers) gl.texStorage3D(T, n, only ? kind : fmt, w, h, layers); else gl.texStorage2D(T, n, only ? kind : fmt, w, h); gl.texParameteri(T, gl.TEXTURE_WRAP_S, wrapOf(gl, wrapS)); gl.texParameteri(T, gl.TEXTURE_WRAP_T, wrapOf(gl, wrapT)); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (S.aniso && anisotropy > 1) gl.texParameterf(T, S.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(anisotropy, S.most)); gl.bindTexture(T, null);
    if (only && layers) { for (let z = 0; z < layers; z++) { if (z) { yield; clean(gl); } gl.bindTexture(T, small); put(gl, z); gl.bindTexture(T, null); S.after?.(); } yield; clean(gl); gl.bindTexture(T, small); gl.generateMipmap(T); gl.bindTexture(T, null); ok = true; return small; }   // plain ones in a pile, one at a time
    if (!only) { gl.bindTexture(D, plain); gl.texStorage2D(D, n, kind, w, h); } let busy = 0;
    for (let z = 0; z < (layers || 1); z++) { clean(gl); gl.bindTexture(D, plain); if (cut && S.strips && band() < MOST) for (let y = 0, r; y < h; y += r) { r = Math.min(Math.max(16, Math.floor(3e5 / w)), h - y); if (y) { gl.bindTexture(D, null); S.after?.(); yield; clean(gl); gl.bindTexture(D, plain); } gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); put(gl, z, y, r); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); } else put(gl, z, 0, h); gl.generateMipmap(D); if (only) break; if (!layers) { gl.bindTexture(D, null); S.after?.(); yield; clean(gl); busy = 0; }
      for (let l = 0; l < n; l++) { const lw = Math.max(1, w >> l), lh = Math.max(1, h >> l), bw = Math.ceil(lw / 4), bh = Math.ceil(lh / 4); for (let y = 0, r; y < bh; y += r) { const most = band(); r = Math.min(Math.max(1, Math.floor(most / bw)), bh - y); const size = bw * r * 16; if (busy + bw * r > most && busy) { gl.bindTexture(D, null); S.after?.(); yield; clean(gl); busy = 0; } busy += bw * r;
          desk(gl, bw, bh); gl.useProgram(M.p); gl.uniform1i(M.curve, +srgb); gl.uniform1i(M.level, l); gl.viewport(0, 0, bw, bh); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y, bw, r); gl.bindTexture(D, plain); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
          S.drawer ||= gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, S.drawer); if (size > (S.room || 0)) gl.bufferData(gl.PIXEL_PACK_BUFFER, S.room = Math.max(size, MOST * 16), gl.STREAM_COPY); gl.readPixels(0, y, bw, r, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
          const high = Math.min(r * 4, lh - y * 4); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, S.drawer); gl.bindTexture(T, small); if (layers) gl.compressedTexSubImage3D(T, l, 0, y * 4, z, lw, high, 1, fmt, size, 0); else gl.compressedTexSubImage2D(T, l, 0, y * 4, lw, high, fmt, size, 0); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.bindTexture(T, null); } } }
    ok = true;
  } finally { if (!only) gl.deleteTexture(plain); if (!ok) gl.deleteTexture(small); gl.bindTexture(D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); S.after?.(); }
  return small;
}
const all = (o) => { const g = work(o); let r; while (!(r = g.next()).done); return r.value; };
// can this phone do it? A small picture with colours that run, that jump and that are half see-through is packed, unpacked and looked at
const LOOK = (array) => `${HEAD} precision highp sampler2DArray; uniform ${array ? 'sampler2DArray' : 'sampler2D'} uA; out vec4 o; void main() { o = texelFetch(uA, ${array ? 'ivec3(gl_FragCoord.xy, 1)' : 'ivec2(gl_FragCoord.xy)'}, 0); }`;
function proof(gl) {
  const n = 32, A = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) A.set([x * 8, y * 8, (x >> 3) * 60, y < 16 ? 255 : 40 + (x * 5 + (y & 3) * 9)], (y * n + x) * 4); let worst = 0;
  for (const layers of [0, 2]) { const t = all({ w: n, h: n, layers, put: (g) => g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, n, n, g.RGBA, g.UNSIGNED_BYTE, A) }); clean(gl); const p = program(gl, LOOK(!!layers)), o = gl.createTexture(), f = gl.createFramebuffer(), d = new Uint8Array(n * n * 4), T = layers ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D; gl.bindTexture(gl.TEXTURE_2D, o); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, n, n); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o, 0); gl.bindTexture(gl.TEXTURE_2D, null); gl.viewport(0, 0, n, n); gl.useProgram(p); gl.uniform1i(gl.getUniformLocation(p, 'uA'), 0); gl.bindTexture(T, t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, d); let e = 0; for (let i = 0; i < d.length; i++) e += (d[i] - A[i]) ** 2; worst = Math.max(worst, Math.sqrt(e / d.length)); gl.bindTexture(T, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(o); gl.deleteTexture(t); gl.deleteProgram(p); }
  return worst;
}
// may a picture be handed over in strips? Asked with a small one, too
async function ribbons(gl) { const n = 8, d = new Uint8ClampedArray(n * n * 4).map((_, i) => (i & 3) === 3 ? 255 : i * 37 & 255), b = await createImageBitmap(new ImageData(d, n, n), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); clean(gl); const D = gl.TEXTURE_2D, t = gl.createTexture(), f = gl.createFramebuffer(), o = new Uint8Array(n * n * 4); try { gl.bindTexture(D, t); gl.texStorage2D(D, 1, gl.RGBA8, n, n); for (const y of [0, 3]) { gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(D, 0, 0, y, n, y ? 5 : 3, gl.RGBA, gl.UNSIGNED_BYTE, b); } gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, D, t, 0); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, o); return !gl.getError() && o.every((v, i) => Math.abs(v - d[i]) < 2); } finally { b.close(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); S.after(); } }
// renderer: three.js. Everything it remembers about the chip is forgotten after each piece of our work
export function start(renderer, rowing) {
  const gl = renderer.getContext(); Object.assign(S, { gl, rowing, after: () => renderer.resetState(), aniso: gl.getExtension('EXT_texture_filter_anisotropic'), most: renderer.capabilities.getMaxAnisotropy() }); try { if (!gl.getExtension('WEBGL_compressed_texture_astc')) throw new Error('no such format'); while (gl.getError()); S.error = proof(gl); const e = gl.getError(); if (e || !(S.error < 4.5)) throw new Error('wrong answer ' + S.error + ' ' + e); S.on = true; ribbons(gl).then((ok) => { S.strips = ok; }, () => { S.strips = false; }); } catch (e) { S.on = false; S.why = e.message; } finally { S.after(); } return S;
}
// how a picture is handed over, whole or a strip of it
export const over = (img) => (gl, z, y, r) => r === img.height ? gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img) : gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, img.width, r, gl.RGBA, gl.UNSIGNED_BYTE, img);
export const able = () => S.on, strips = () => !!S.strips;
// a function of its own: whatever listens in there must not keep the plain picture alive
function outside(tex, width, height) { const t = new THREE.ExternalTexture(tex); t.image = { width, height }; t.addEventListener('dispose', gone); return t; }
function gone({ target: t }) { if (t.sourceTexture) S.gl.deleteTexture(t.sourceTexture); t.sourceTexture = null; }
// one after the other: only one plain picture at a time takes its place. rest(): waits until the phone has a moment. -> a texture for three.js, or null: then the plain way
// o.plain: only handed over, in strips, not packed
export function pack(o, rest) {
  const can = () => o.plain ? S.strips : S.on; if (!can()) return Promise.resolve(null); const go = async () => { if (!can()) return null; const g = work(o); try { for (;;) { await rest(); const r = g.next(); if (r.done) return outside(r.value, o.w, o.h); } } catch (e) { console.warn('press', e.message); S.on = S.strips = false; S.why = e.message; return null; } }; const p = S.line.then(go); S.line = p.then(() => {}, () => {}); return p;
}
export { S, work, program };
