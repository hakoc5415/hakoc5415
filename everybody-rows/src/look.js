// What your own drummer looks like: which pieces there are, what may be written on a shirt, and a short code for all of it. No drawing here (src/me.js does that).
import { LAND } from './lands.js'; import { GOODS, worn } from './goods.js'; import { rude } from './words.js';
export const BODY = { m: 'lars', w: 'ingrid' };
// the twelve faces, each with the colours it comes with: skin, eyes, hair, and the kind of hair
export const FACES = { w1: [0, 4, 6, 'braid'], m1: [0, 4, 6, 'crop'], w2: [1, 3, 3, 'bob'], m2: [1, 5, 4, 'short'], w3: [3, 0, 2, 'long'], m3: [3, 0, 1, 'crew'], w4: [6, 1, 0, 'afro'], m4: [6, 1, 0, 'afro'], w5: [1, 1, 0, 'pony'], m5: [2, 1, 0, 'short'], w6: [1, 4, 7, 'crew'], m6: [1, 4, 7, 'buzz'] };
export const SKINS = ['#efc9b0', '#e4b696', '#d9a581', '#c48a62', '#a36d47', '#7d4f32', '#5a3723', '#3f2618'];
export const TINTS = [[.020, .016, .015], [.060, .033, .018], [.150, .078, .036], [.270, .090, .034], [.520, .185, .046], [.330, .205, .096], [.720, .490, .230], [.400, .410, .430], [.800, .740, .620]], TINT_CSS = ['#1d1a19', '#3f2d20', '#6b4c33', '#8f5233', '#c4743c', '#97795a', '#dcbb84', '#a9abaf', '#ece3d3'];
export const EYES = ['#6b4123', '#33201a', '#a5794a', '#5c9a5a', '#5fa4da', '#94a1ac'];
export const BEARDS = { none: {}, stubble: {}, tash: { mesh: 1 }, short: { mesh: 1 }, full: { mesh: 1 }, goatee: { mesh: 1 }, long: { mesh: 1 }, braid: { mesh: 1 } };
export const BARE = ['bald', 'buzz'];   // hair that is only a colour on the skin
// of: the hat of one of the three fans, where it sits on that head, and how much room it has. rim: how far above the eyes the hair begins to lie flat (and how much more in front); band: only under a ribbon
export const HATS = { none: null, band: { of: 'ingrid', eye: [0, 1.59115, .05107], w: .07102, room: 0, up: 0, rim: [.079, 0], band: .024 }, helmet: { of: 'lars', eye: [0, 1.71008, .0566], w: .07309, room: .002, up: .004, rim: [.038, 0] }, bucket: { of: 'bjorn', eye: [0, 1.78588, .05403], w: .07514, room: 0, up: .004, rim: [.040, 0] }, beanie: { room: .004, rim: [.036, .022] }, wreath: { room: .006, rim: [.062, .022], band: .020 }, iron: { room: .006, rim: [.050, 0] }, wings: { room: .006, rim: [.050, 0] }, crown: { room: .005, rim: [.060, 0] }, captain: { room: .005, rim: [.046, 0], sheet: 'prizes' }, cap: { room: .004, rim: [.046, 0], sheet: 'prizes' }, night: { room: .005, rim: [.034, .012], sheet: 'prizes' }, tophat: { room: .004, rim: [.052, 0], sheet: 'prizes' }, liberty: { room: .004, rim: [.066, .010], band: .022, sheet: 'prizes' }, cup: { room: .004, rim: [.044, 0], sheet: 'prizes' }, aurora: { room: .006, rim: [.050, 0], sheet: 'prizes' }, russ: { room: .004, rim: [.046, 0], sheet: 'prizes' }, antler: { room: .006, rim: [.046, 0], sheet: 'prizes' } };   // sheet: the picture it shares with others
// the tone of the bare arms in the pictures of the two bodies, and where the clean piece of cloth on their backs is (tools/blender/cast_me.py back)
export const ARM = { m: [.612, .354, .251], w: [.639, .374, .263] }, PRINT = { m: { w: .40, y0: 1.1077, y1: 1.4582 }, w: { w: .40, y0: 1.0081, y1: 1.4264 } };
export const same = (a, b, keys = Object.keys(a)) => keys.every((k) => a[k] === b[k]);

export const NAME_MAX = 10;
/** A name as it is printed on a shirt: capitals, no more than ten of them. '' when there is nothing left that may stand there. */
export const shirtName = (s, locale = 'en') => [...String(s ?? '').normalize('NFC').toLocaleUpperCase(locale).replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trimStart()].slice(0, NAME_MAX).join('');
export const shirtNo = (s) => { const n = String(s ?? '').replace(/\D/g, '').slice(0, 2); return n.length === 2 && n[0] === '0' ? n[1] : n; };
export const clean = (s) => { const n = String(s ?? '').trim(); return n && !rude(n) ? n : ''; };
const holds = (o, k) => Object.prototype.hasOwnProperty.call(o, k), whole = (v, L, or) => Number.isInteger(v) && v >= 0 && v < L.length ? v : or;
/** What was saved about a drummer, whatever it is; null when nobody has made one yet. */
export function tidyMe(v) {
  if (!v || typeof v !== 'object' || !holds(FACES, String(v.face))) return null; const F = FACES[v.face]; return { face: v.face, skin: whole(v.skin, SKINS, F[0]), eye: whole(v.eye, EYES, F[1]), tint: whole(v.tint, TINTS, F[2]), name: clean(shirtName(v.name)), no: shirtNo(v.no), land: LAND.includes(v.land) ? v.land : '', paint: v.paint !== false };
}
/** Everything the drawing needs, from what is saved and what is worn. land: the country of the account, if there is one. */
export const lookOf = (d, land) => { const m = d.me; return m && { face: m.face, skin: m.skin, eye: m.eye, tint: m.tint, hair: worn(d, 'hair'), beard: m.face[0] === 'm' ? worn(d, 'beard') : 'none', hat: worn(d, 'hat'), wear: worn(d, 'wear'), land: m.paint ? land || m.land || 'NO' : '', name: m.name, no: m.no }; };
// one sign for each choice, always in the same order: new things are only ever added at the end of their list
const LISTS = [['face', Object.keys(FACES)], ['skin', SKINS.map((_, i) => i)], ['eye', EYES.map((_, i) => i)], ['tint', TINTS.map((_, i) => i)], ['hair', Object.keys(GOODS.hair)], ['beard', Object.keys(GOODS.beard)], ['hat', Object.keys(GOODS.hat)], ['wear', Object.keys(GOODS.wear)]];
export const code = (l) => LISTS.map(([k, L]) => Math.max(0, L.indexOf(l[k])).toString(36)).join('') + (l.land ? '1' : '0');
/** From a table others write into: anything that is not such a code is nobody. */
export function decode(s, land) { if (typeof s !== 'string' || !/^[0-9a-z]{9}$/.test(s)) return null; const o = {}; for (let i = 0; i < LISTS.length; i++) { const [k, L] = LISTS[i], v = L[parseInt(s[i], 36)]; if (v === undefined) return null; o[k] = v; } if (o.face[0] === 'w') o.beard = 'none'; return { ...o, land: s[8] === '1' ? land : '', name: '', no: '' }; }
/** Who drums, as it stands in the score table: one of the game's people, or the code of an own drummer. */
export const who = (d, land) => { const k = worn(d, 'lead'), l = k === 'me' && lookOf(d, land); return l ? 'me:' + code(l) : k === 'me' ? 'lars' : k; };
export const okWho = (s) => typeof s === 'string' && (holds(GOODS.lead, s) && s !== 'me' || s.startsWith('me:') && !!decode(s.slice(3), 'NO')) ? s : 'lars';
const pick = (L, r) => L[Math.floor(r() * L.length)];
/** Somebody made up by the dice. have(kind, k): what may be worn. */
export function dice(have, r = Math.random) {
  const face = pick(Object.keys(FACES), r), F = FACES[face], near = (n, L, by) => Math.min(L.length - 1, Math.max(0, n + Math.floor(r() * (2 * by + 1)) - by)), may = (kind) => Object.keys(GOODS[kind]).filter((k) => have(kind, k)), H = may('hair').filter((k) => k !== 'bald' || r() < .3);
  return { face, skin: near(F[0], SKINS, 1), eye: r() < .6 ? F[1] : Math.floor(r() * EYES.length), tint: r() < .6 ? F[2] : Math.floor(r() * TINTS.length), hair: r() < .25 ? F[3] : pick(H, r), beard: face[0] === 'm' && r() < .6 ? pick(may('beard'), r) : 'none', hat: r() < .5 ? pick(may('hat'), r) : 'none', no: String(1 + Math.floor(r() * 99)) };
}
