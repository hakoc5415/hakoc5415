// Everything kroner can buy. Looks (one is worn at a time) and powers (raised level by level, and felt on every journey).
export const GOODS = {
  lead: { lars: 0, ingrid: 250, bjorn: 600, player: 900, mpw: 1200, viking: 2000, king: 3000, odin: 5000, me: 0 },
  wear: { red: 0, white: 200, blue: 300, yellow: 300, orange: 400, green: 400, black: 800 },
  drum: { plain: 0, shield: 250, rune: 400, ice: 900, star: 1200, gold: 1800, valkyrie: 3500 },
  tone: { classic: 0, hands: 300, iron: 500, war: 700, thunder: 1200 },
  flame: { fire: 0, blue: 500, green: 700, violet: 900, gold: 1600 },
  conf: { flag: 0, snow: 200, party: 350, north: 600, gold: 1000 },
  // for your own drummer. The order never changes, new things are added at the end: the score table knows them by their place
  hair: { short: 0, crop: 0, crew: 0, buzz: 0, bald: 0, afro: 0, long: 0, pony: 0, bob: 0, braid: 0, bun: 0, sweep: 150, quiff: 200, wave: 250, bangs: 250, side: 300, flow: 400, twin: 600, updo: 800 },
  beard: { none: 0, stubble: 0, tash: 0, short: 0, full: 0, goatee: 150, long: 300, braid: 600 },
  hat: { none: 0, band: 0, helmet: 0, bucket: 0, beanie: 200, wreath: 300, iron: 600, wings: 1500, crown: 2500, captain: Infinity, cap: Infinity, night: Infinity, tophat: Infinity, liberty: Infinity, cup: Infinity, aurora: Infinity, russ: Infinity, antler: Infinity },
};
// what no money can buy: one for each place, for whoever wins its three horns (in Valhalla, where there are none: for hearing all three of its sagas)
export const PRIZES = ['captain', 'cap', 'night', 'tophat', 'liberty', 'cup', 'aurora', 'russ', 'antler'];
export const placeOf = (kind, k) => kind === 'hat' ? PRIZES.indexOf(k) : -1, wonAt = (d, c) => has(d, 'hat', PRIZES[c]);
/** It is won: true when it is new. */
export const win = (d, c) => !wonAt(d, c) && !!d.own.push(key('hat', PRIZES[c]));
export const POWERS = { blaze: [150, 350, 700, 1200, 2000], heart: [150, 350, 700, 1200, 2000], hands: [120, 300, 600, 1000, 1600], purse: [200, 450, 900, 1500, 2500], start: [250, 700, 1500], shield: [400, 1200, 2500] };
// what a level is worth, as the number in its line of text
export const WORTH = { blaze: (n) => 10 + n, heart: (n) => 7 * n, hands: (n) => 5 * n, purse: (n) => 10 * n, start: (n) => 25 * n, shield: (n) => n };
export const CASTS = ['player', 'mpw', 'viking', 'king', 'odin'];   // drummers who have a model of their own, loaded only when they play
export const SHIRTS = { red: 0, white: 1, blue: 2, yellow: 3, green: 4, black: 5, orange: 6 };
const key = (kind, k) => kind === 'lead' ? k : kind + '_' + k, first = (kind) => Object.keys(GOODS[kind])[0];
export const has = (d, kind, k) => !GOODS[kind][k] || d.own.includes(key(kind, k));
export const worn = (d, kind) => { const k = d[kind]; return typeof k === 'string' && Object.prototype.hasOwnProperty.call(GOODS[kind], k) && has(d, kind, k) ? k : first(kind); };
export const level = (d, k) => Math.max(0, Math.min(POWERS[k].length, d.up?.[k] | 0));
export const cost = (d, kind, k) => kind === 'power' ? POWERS[k][level(d, k)] : has(d, kind, k) ? 0 : GOODS[kind][k];   // undefined: there is no higher level
/** Take it: buy it if need be, and put it on. 'poor' when there is not enough, 'bought', 'on', or '' when nothing is left to do. */
export function take(d, kind, k) { const c = cost(d, kind, k); if (c === undefined) return ''; if (d.coins < c) return 'poor'; d.coins -= c; if (kind === 'power') { d.up = { ...d.up, [k]: level(d, k) + 1 }; return 'bought'; } if (c) d.own.push(key(kind, k)); d[kind] = k; return c ? 'bought' : 'on'; }
export const MINE = ['hair', 'beard', 'hat'];   // only for those who have made a drummer of their own
/** Everything that is still to be had, the cheapest first. */
export const wanted = (d) => [...Object.keys(GOODS).filter((kind) => (d.me || !MINE.includes(kind)) && !(kind === 'beard' && d.me.face?.[0] === 'w')).flatMap((kind) => Object.keys(GOODS[kind]).filter((k) => !has(d, kind, k) && placeOf(kind, k) < 0).map((k) => ({ kind, k, price: GOODS[kind][k] }))), ...Object.keys(POWERS).filter((k) => cost(d, 'power', k)).map((k) => ({ kind: 'power', k, price: cost(d, 'power', k) }))].sort((a, b) => a.price - b.price);
export const wish = (d) => wanted(d)[0] || null;
export const perks = (d) => Object.fromEntries(Object.keys(POWERS).map((k) => [k, level(d, k)]));
/** Saves from before there was a shop. */
export function renew(d) { if (d.shirt && !d.own.includes('wear_white')) d.own.push('wear_white'); if (d.away && !d.wear) d.wear = 'white'; delete d.shirt; delete d.away; d.up ||= {}; (d.horns || []).forEach((n, c) => { if (n === 3 && c < PRIZES.length - 1 && win(d, c)) d.gifts = (d.gifts || 0) + 1; }); for (const kind in GOODS) d[kind] = worn(d, kind); if (d.lead === 'me' && !d.me) d.lead = 'lars'; return d; }
