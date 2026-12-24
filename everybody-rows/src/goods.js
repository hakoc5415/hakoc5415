// Everything kroner can buy. Looks (one is worn at a time) and powers (raised level by level, and felt on every journey).
export const GOODS = {
  lead: { lars: 0, ingrid: 250, bjorn: 600, player: 900, mpw: 1200, viking: 2000, king: 3000, odin: 5000 },
  wear: { red: 0, white: 200, blue: 300, yellow: 300, orange: 400, green: 400, black: 800 },
  drum: { plain: 0, shield: 250, rune: 400, ice: 900, star: 1200, gold: 1800, valkyrie: 3500 },
  tone: { classic: 0, hands: 300, iron: 500, war: 700, thunder: 1200 },
  flame: { fire: 0, blue: 500, green: 700, violet: 900, gold: 1600 },
  conf: { flag: 0, snow: 200, party: 350, north: 600, gold: 1000 },
};
export const POWERS = { blaze: [150, 350, 700, 1200, 2000], heart: [150, 350, 700, 1200, 2000], hands: [120, 300, 600, 1000, 1600], purse: [200, 450, 900, 1500, 2500], start: [250, 700, 1500], shield: [400, 1200, 2500] };
// what a level is worth, as the number in its line of text
export const WORTH = { blaze: (n) => 10 + n, heart: (n) => 7 * n, hands: (n) => 5 * n, purse: (n) => 10 * n, start: (n) => 25 * n, shield: (n) => n };
export const CASTS = ['player', 'mpw', 'viking', 'king', 'odin'];   // drummers who have a model of their own, loaded only when they play
export const SHIRTS = { red: 0, white: 1, blue: 2, yellow: 3, green: 4, black: 5, orange: 6 };
const key = (kind, k) => kind === 'lead' ? k : kind + '_' + k, first = (kind) => Object.keys(GOODS[kind])[0];
export const has = (d, kind, k) => !GOODS[kind][k] || d.own.includes(key(kind, k));
export const worn = (d, kind) => { const k = d[kind]; return k in GOODS[kind] && has(d, kind, k) ? k : first(kind); };
export const level = (d, k) => Math.max(0, Math.min(POWERS[k].length, d.up?.[k] | 0));
export const cost = (d, kind, k) => kind === 'power' ? POWERS[k][level(d, k)] : has(d, kind, k) ? 0 : GOODS[kind][k];   // undefined: there is no higher level
/** Take it: buy it if need be, and put it on. 'poor' when there is not enough, 'bought', 'on', or '' when nothing is left to do. */
export function take(d, kind, k) { const c = cost(d, kind, k); if (c === undefined) return ''; if (d.coins < c) return 'poor'; d.coins -= c; if (kind === 'power') { d.up = { ...d.up, [k]: level(d, k) + 1 }; return 'bought'; } if (c) d.own.push(key(kind, k)); d[kind] = k; return c ? 'bought' : 'on'; }
/** Everything that is still to be had, the cheapest first. */
export const wanted = (d) => [...Object.keys(GOODS).flatMap((kind) => Object.keys(GOODS[kind]).filter((k) => !has(d, kind, k)).map((k) => ({ kind, k, price: GOODS[kind][k] }))), ...Object.keys(POWERS).filter((k) => cost(d, 'power', k)).map((k) => ({ kind: 'power', k, price: cost(d, 'power', k) }))].sort((a, b) => a.price - b.price);
export const wish = (d) => wanted(d)[0] || null;
export const perks = (d) => Object.fromEntries(Object.keys(POWERS).map((k) => [k, level(d, k)]));
/** Saves from before there was a shop. */
export function renew(d) { if (d.shirt && !d.own.includes('wear_white')) d.own.push('wear_white'); if (d.away && !d.wear) d.wear = 'white'; delete d.shirt; delete d.away; d.up ||= {}; for (const kind in GOODS) d[kind] = worn(d, kind); return d; }
