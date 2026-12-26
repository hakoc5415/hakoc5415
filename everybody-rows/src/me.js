// Your own drummer, put together on the phone from small pieces: a body the game has anyway, one of twelve faces, hair, a beard, a hat.
// Only what is worn is fetched. Skin, hair and eyes are coloured here, the flag is painted on the cheeks, and name and number are printed on the back.
import * as THREE from 'three';
import { bin, loadTexture } from './light.js'; import { moves } from './fans.js'; import { blob } from './aside.js'; import { LAND } from './lands.js';
import { BODY, SKINS, TINTS, HATS, BEARDS, BARE, ARM, PRINT, same } from './look.js';
const lin = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2), css = (v) => `rgb(${v.map((x) => Math.round(255 * Math.min(1, Math.max(0, x)) ** (1 / 2.2))).join(',')})`, LIGHT_SKIN = lin('#f6d6c0');
const TYPE = { uv0: [Uint16Array, 2, true], si: [Uint8Array, 4, false], sw: [Uint8Array, 4, true], ex: [Uint8Array, 4, true], mo: [Uint16Array, 1, false] }, FACE = [768, 896], HEAD = 768;
export const kept = new Map(); const once = (k, f) => { let p = kept.get(k); if (!p) { p = f(); kept.set(k, p); p.catch(() => kept.delete(k)); } return p; };
const picture = (url) => once(url, async () => { const u = URL.createObjectURL(await blob(url)); try { const i = new Image(); i.src = u; await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 9000); } });
const skin = (url) => once(url, () => loadTexture(url, true, { premultiplyAlpha: false }));
/** One file of pieces: corners as whole numbers, unfolded once. shape(k): the same corners for another face. */
const pieces = (url) => once(url, async () => {
  const m = await bin(url, true), n = new DataView(m).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(m, 4, n))), o = 4 + n, arr = (T, [at, len]) => new T(m, o + at, len), P = {};
  const place = (r) => { const q = arr(Int16Array, r), a = new Float32Array(q.length); for (let i = 0; i < q.length; i += 3) { a[i] = q[i] / 25000; a[i + 1] = q[i + 1] / 25000 + 1; a[i + 2] = q[i + 2] / 25000; } return new THREE.BufferAttribute(a, 3); }, nor = (r) => new THREE.BufferAttribute(arr(Int8Array, r), 4, true);
  for (const [k, d] of Object.entries(info.parts)) { const at = Object.fromEntries(Object.entries(TYPE).filter(([q]) => q !== 'mo' || d.mo).map(([q, [T, s, nrm]]) => [q, new THREE.BufferAttribute(arr(T, d[q === 'uv0' ? 'uv' : q]), s, nrm)])), S = []; P[k] = { at, moves: moves(m, o, d.move), idx: d.idx.map((r) => new THREE.BufferAttribute(arr(Uint16Array, r), 1)), shape: (i) => S[i] ??= d.shapes && i ? { pos: place(d.shapes[i - 1][0]), nor: nor(d.shapes[i - 1][1]) } : S[0] ??= { pos: place(d.pos), nor: nor(d.nor) } }; }
  return { ...info, P };
});
// hair lies down under a hat: whatever stands higher than its rim is pressed onto the skull
function press(at, H, hat) {
  if (!hat || !hat.rim) return at; const a = at.pos.array.slice(), c = [0, H.eye[1], H.c[2]], r = [H.w + hat.room, H.top - H.eye[1] + hat.room, (H.front - H.back) / 2 + hat.room]; for (let i = 0; i < a.length; i += 3) {
    const y = a[i + 1] - H.eye[1], z = a[i + 2] - c[2], rim = hat.rim[0] + hat.rim[1] * z / .1, up = hat.band ? 1 - Math.min(1, Math.abs(y - rim) / hat.band) : Math.min(1, Math.max(0, (y - rim + .022) / .022)); if (up <= 0) continue;
    const x = a[i] / r[0], v = (a[i + 1] - c[1]) / r[1], w = z / r[2], d = Math.hypot(x, v, w); if (d <= 1) continue; const k = 1 - up * up * (3 - 2 * up) * (1 - 1 / d); a[i] *= k; a[i + 1] = c[1] + (a[i + 1] - c[1]) * k; a[i + 2] = c[2] + z * k; } return { ...at, pos: new THREE.BufferAttribute(a, 3) };
}
const all = new Set();
/** Hair, hats and skins nobody wears any more are given back. */
export function trim() { const used = new Set(); for (const m of all) for (const k of m.look ? m.wants(m.look) : []) used.add(k); for (const [k, p] of kept) if (/\/me\/(hair|hat|beard|skin)_/.test(k) && !used.has(k)) { kept.delete(k); p.then((t) => { if (t?.isTexture) t.dispose(); }, () => 0); } }
export class Me {
  constructor(fans, base) { all.add(this); this.f = fans; this.b = base; this.pools = new Set(); this.look = null; this.V = (v) => ({ value: v }); this.u = { uSkin: this.V(new THREE.Vector3(1, 1, 1)), uHair: this.V(new THREE.Vector3(1, 1, 1)), uBrow: this.V(new THREE.Vector3(1, 1, 1)), uEye: this.V(0) }; }
  url(k) { return this.b + 'me/' + k; }
  /** The files of a look: in this order wear() finds them. */
  files(l) { const b = l.face[0], hat = HATS[l.hat], own = hat && !hat.of, hair = !BARE.includes(l.hair), beard = b === 'm' && BEARDS[l.beard]?.mesh, U = (f) => this.url(f); return [[pieces, U(`head_${b}.bin`)], [skin, U('bits.webp')], [picture, U(`skin_${l.face}.webp`)], [picture, U(`scalp_${b}.webp`)], hair && [pieces, U(`hair_${b}_${l.hair}.bin`)], hair && [skin, U(`hair_${l.hair}.webp`)], beard && [pieces, U(`beard_${l.beard}.bin`)], beard && [skin, U('beard.webp')], b === 'm' && l.beard !== 'none' && [picture, U('stubble.webp')], own && [pieces, U(`hat_${l.hat}.bin`)], own && [skin, U((hat.sheet || 'hats') + '.webp')], [picture, this.b + 'ui/flags.webp'], [picture, U(`back_${b}.webp`)]]; }
  wants(l) { return this.files(l).filter(Boolean).map((q) => q[1]); }
  /** Everything a look needs, fetched beforehand; nothing on the screen changes yet. */
  fetch(l) { return Promise.all([...this.files(l).map((q) => q ? q[0](q[1]) : null), document.fonts?.load('900 90px Archivo', 'Aİğ09').catch(() => 0)]); }
  /** Put it on. The last call wins, however long the files take. */
  async wear(l) {
    const n = this.n = (this.n || 0) + 1, got = await this.fetch(l); if (n !== this.n) return false; const [head, bits, face, scalp, hairG, hairT, beardG, beardT, stub, hatG, hatT, flags, back] = got, was = this.look, b = l.face[0], K = this.f.kinds[BODY[b]], shape = +l.face[1] - 1, tint = TINTS[l.tint].map((x) => x / .30), tone = lin(SKINS[l.skin]); this.look = { ...l }; this.head = head;
    this.u.uHair.value.set(...tint); this.u.uBrow.value.set(...TINTS[l.tint].map((x) => x / .62 + .012)); this.u.uEye.value = l.eye * 160 / 1024; this.u.uSkin.value.set(...tone.map((x, i) => x / ARM[b][i]));
    if (!was || !same(was, l, ['face', 'skin', 'tint', 'hair', 'beard', 'land'])) this.paint(face, scalp, stub, flags, l, tone, head); if (!was || !same(was, l, ['face', 'name', 'no'])) this.print(back, l);
    if (was && same(was, l, ['face', 'hair', 'beard', 'hat'])) return true; const at = (p, i = 0) => ({ ...p.at, ...p.shape(i) }), bones = { bones: K.bones, rows: K.rows }, H = HATS[l.hat], out = [];
    out.push({ ...bones, part: 'BODY', geo: () => this.torso(K, head.eye[1]), color: K.color, normal: K.normal, orm: K.orm, face: K.face, moves: K.moves, own: { uSkin: this.u.uSkin, uBack: this.back, uBox: this.box } }, { ...bones, part: 'HEAD', geo: (l) => ({ ...at(head.P.head, shape), idx: head.P.head.idx[l] }), color: bits, face: this.skin, moves: head.P.head.moves, own: { uHair: this.u.uBrow, uEye: this.u.uEye } });
    if (hairG) { const q = press(at(hairG.P.hair), head, H); out.push({ ...bones, part: 'HEAD', geo: (l) => ({ ...q, idx: hairG.P.hair.idx[l] }), color: hairT, face: this.skin, own: { uHair: this.u.uHair, uEye: this.zero } }); }
    if (beardG) out.push({ ...bones, part: 'HEAD', geo: (l) => ({ ...at(beardG.P.hair, shape), idx: beardG.P.hair.idx[l] }), color: beardT, face: this.skin, moves: beardG.P.hair.moves, own: { uHair: this.u.uHair, uEye: this.zero } });
    if (H?.of) { const Q = this.f.kinds[H.of]; out.push({ ...bones, geo: () => this.borrow(Q, H, head), color: Q.color, normal: Q.normal, orm: Q.orm, face: Q.face }); } else if (H) out.push({ ...bones, cast: true, pal: PLAIN, geo: (i) => this.fit(hatG, head, i), color: hatT });
    this.parts = out; for (const p of this.pools) p.fill(); return true;
  }
  // what the fan of this body wears, without the hat and without the head
  torso(K, eye) { return K.torso ??= (() => { const { idx, ...at } = K.lods[0], z = at.ex.array, y = at.pos.array, I = idx.array, o = []; for (let i = 0; i < I.length; i += 3) { const a = I[i], q = z[a * 4 + 1]; if (q > 5 || q === 0 && (y[a * 3 + 1] + y[I[i + 1] * 3 + 1] + y[I[i + 2] * 3 + 1]) / 3 > eye + .012) continue; o.push(a, I[i + 1], I[i + 2]); } return { ...at, idx: new THREE.BufferAttribute(new Uint16Array(o), 1) }; })(); }
  // the hat of another fan, made to fit
  borrow(Q, h, H) {
    return (Q.hats ??= {})[H.eye[1]] ??= (() => { const { idx, ...at } = Q.lods[0], I = idx.array, y = at.pos.array, z = at.ex.array, to = new Map(), o = []; for (let i = 0; i < I.length; i += 3) if (z[I[i] * 4 + 1] === 0 && (y[I[i] * 3 + 1] + y[I[i + 1] * 3 + 1] + y[I[i + 2] * 3 + 1]) / 3 > h.eye[1] + .012) for (let j = 0; j < 3; j++) { const v = I[i + j]; if (!to.has(v)) to.set(v, to.size); o.push(to.get(v)); }
      const g = {}; for (const k in at) { const { array: a, itemSize: s, normalized } = at[k], b = new a.constructor(to.size * s); for (const [v, n] of to) for (let c = 0; c < s; c++) b[n * s + c] = a[v * s + c]; g[k] = new THREE.BufferAttribute(b, s, normalized); } const s = (H.w + h.room) / h.w, p = g.pos.array; for (let i = 0; i < p.length; i += 3) { p[i] *= s; p[i + 1] = (p[i + 1] - h.eye[1]) * s + H.eye[1] + h.up; p[i + 2] = (p[i + 2] - h.eye[2]) * s + H.c[2]; } const si = g.si.array, sw = g.sw.array; for (let i = 0; i < si.length; i += 4) { si[i] = 4; sw[i] = 255; sw[i + 1] = sw[i + 2] = sw[i + 3] = 0; }
      return { ...g, idx: new THREE.BufferAttribute(new Uint16Array(o), 1) }; })();
  }
  // a hat from the hatter: made for one head, a little smaller for the other
  fit(G, H, i) { const p = G.P.hat, key = H.eye[1], C = G.fit ??= {}, g = C[key] ??= (() => { const a = p.shape(0).pos.array.slice(), s = H.w / G.w, d = (H.front - H.back) / (G.front - G.back); for (let j = 0; j < a.length; j += 3) { a[j] *= s; a[j + 1] = (a[j + 1] - G.eye[1]) * (s + d) / 2 + H.eye[1]; a[j + 2] = (a[j + 2] - G.c[2]) * d + H.c[2]; } return { ...p.at, nor: p.shape(0).nor, pos: new THREE.BufferAttribute(a, 3) }; })(); return { ...g, idx: p.idx[i] }; }
  // the skin: one light photograph, darkened to the tone; the roots of the hair, a shadow of a beard, and the flag on both cheeks
  paint(face, scalp, stub, flags, l, tone, head) {
    const c = this.canvas ??= Object.assign(document.createElement('canvas'), { width: FACE[0], height: FACE[1] }), g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(face, 0, 0, ...FACE); g.globalCompositeOperation = 'multiply'; g.fillStyle = css(tone.map((x, i) => x / LIGHT_SKIN[i])); g.fillRect(0, 0, ...FACE); g.globalCompositeOperation = 'source-over';
    const roots = (im, a, thick = 1) => { const t = document.createElement('canvas'); t.width = im.width; t.height = im.height; const q = t.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = css(TINTS[l.tint].map((x, i) => x * .24 + tone[i] * .025)); q.fillRect(0, 0, t.width, t.height); g.globalAlpha = a; for (let i = 0; i < thick; i++) g.drawImage(t, 0, 0, HEAD, HEAD); g.globalAlpha = 1; };
    if (l.hair !== 'bald') roots(scalp, l.hair === 'buzz' ? .95 : .8, l.hair === 'buzz' ? 3 : 1); if (stub) roots(stub, l.beard === 'stubble' ? .72 : .6);
    const n = LAND.indexOf(l.land); if (n >= 0) { const W = .034, H = .0235, w = flags.width / 16, h = flags.height / Math.ceil(LAND.length / 16), f = document.createElement('canvas'); f.width = 120; f.height = 80; const q = f.getContext('2d'); q.drawImage(flags, (n % 16) * w, Math.floor(n / 16) * h, w, h, 0, 0, 120, 80); q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { const e = (i * 73) % 400, x = e < 120 ? e : e < 200 ? 120 : e < 320 ? 320 - e : 0, y = e < 120 ? 0 : e < 200 ? e - 120 : e < 320 ? 80 : 400 - e; q.globalAlpha = .5; q.beginPath(); q.arc(x, y, 1 + (i * 31 % 17) / 9, 0, 7); q.fill(); } for (const [o, r, u] of head.cheeks) { g.setTransform(r[0], r[1], -u[0], -u[1], o[0], o[1]); g.globalAlpha = .93; g.imageSmoothingQuality = 'high'; g.drawImage(f, -W / 2, -H / 2, W, H); } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; }
    const t = this.skin.value ??= Object.assign(new THREE.Texture(c), { colorSpace: THREE.SRGBColorSpace, flipY: false, anisotropy: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); t.needsUpdate = true;
  }
  // the back of the shirt: red is how light the clean cloth is, green the letters, blue their edge. The colours of the shirt come later, so that every shirt can have it
  print(back, l) {
    const c = this.paper ??= Object.assign(document.createElement('canvas'), { width: 512, height: 640 }), g = c.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 512, 640); g.drawImage(back, 0, 0, 512, 640); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#f00'; g.fillRect(0, 0, 512, 640); g.globalCompositeOperation = 'lighter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const put = (s, y, size, max, edge) => { g.font = `900 ${size}px Archivo, system-ui, sans-serif`; const w = g.measureText(s).width; if (w > max) g.font = `900 ${size * max / w}px Archivo, system-ui, sans-serif`; if (edge) { g.strokeStyle = '#00f'; g.lineWidth = size * .07; g.strokeText(s, 256, y); } g.fillStyle = '#0f0'; g.fillText(s, 256, y); }; if (l.name) put(l.name, 128, 74, 330); if (l.no !== '') put(String(l.no), 352, 318, 350, true);
    const t = this.back.value ??= Object.assign(new THREE.Texture(c), { colorSpace: THREE.NoColorSpace, flipY: false, anisotropy: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); t.needsUpdate = true; const B = PRINT[l.face[0]]; this.box.value.set(-B.w / 2, B.y0, B.w, B.y1 - B.y0);
  }
  skin = { value: null }; back = { value: null }; box = { value: new THREE.Vector4() }; zero = { value: 0 };
  /** Like one pool of people, but every piece is drawn by itself. */
  pool(lod, max, own = {}) {
    const me = this, group = new THREE.Group(); let mask = 1, kids = []; group.layers.set = (n) => { mask = n; for (const k of kids) k.mesh.layers.set(n); }; const P = {
      mesh: group, max, name: 'me' + lod, get n() { return kids[0]?.n || 0; }, begin() { for (const k of kids) k.begin(); }, put(...a) { for (const k of kids) k.put(...a); }, end(view) { for (const k of kids) k.end(view); },
      fill() { for (const k of kids) { group.remove(k.mesh); k.mesh.geometry.dispose(); k.mesh.material.dispose(); } kids = (me.parts || []).map((K) => { const k = me.f.draw({ ...K, face: K.face?.value !== undefined ? K.face.value : K.face, geo: K.geo(lod ? 1 : 0) }, max, 'me', { ...K.own, ...own }); k.mesh.layers.set(mask); k.mesh.renderOrder = group.renderOrder; group.add(k.mesh); return k; }); },
      drop() { for (const k of kids) { k.mesh.geometry.dispose(); k.mesh.material.dispose(); } me.pools.delete(P); } }; this.pools.add(P); P.fill(); return P;
  }
  drop() { all.delete(this); for (const p of [...this.pools]) p.drop(); this.skin.value?.dispose(); this.back.value?.dispose(); }
}
const PLAIN = Array.from({ length: 8 }, () => new THREE.Vector3(1, 1, 1));
