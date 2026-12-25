// What there is to do: three missions of your level, three tasks for today, three big ones for the week, and medals for a rower's whole life.
// Every one of them pays kroner. Pure data and sentences; src/goals.js counts.
import { rng } from './row.js';
import { CHAPTERS, WORDS } from './journey.js';
// first target, growth per level, in a single journey?
const T = { sets: [15, 9, 0], perfect: [15, 9, 0], streak: [8, 4, 1], big: [2, 1.2, 0], clean: [1, .6, 0], sides: [6, 5, 0], holds: [3, 2, 0], chapter: [2, .5, 1], stars: [4, 1.6, 0], score: [15000, 9000, 1], pressed: [40, 25, 0], taps: [12, 1.2, 1], stills: [3, 2, 0], blazes: [2, 1, 0], twice: [4, 3, 0], combo: [3, .3, 1], waves: [6, 3, 0], runs: [3, .5, 0], total: [40000, 22000, 0] };
const MOST = { chapter: CHAPTERS.length, taps: 34, combo: 8, runs: 15 };
const SAY = {
  en: { sets: 'Do the RO {n} times', perfect: 'Press {n} times right on the beat', streak: '{n} ROs in a row without a miss', big: 'Land the big RO {n} times', clean: 'Reach the big RO {n} times without a miss', clean1: 'Reach the big RO without a miss', sides: 'Press {n} times on the right side', holds: 'Hold {n} long ROs', chapter: 'Reach chapter {n}: {name}', stars: 'Win {n} horns', score: 'Score {n} in one journey', pressed: 'Press {n} times on green', taps: 'Press {n} times on a single green', stills: 'Stay out of {n} black traps', blazes: 'Catch fire {n} times', twice: 'Do {n} double ROs', combo: 'Reach combo ×{n}', waves: 'Speed up {n} times', runs: 'Set out on {n} journeys', total: 'Score {n} points altogether' },
  tr: { sets: '{n} kez RO yap', perfect: 'Tam vuruşta {n} kez bas', streak: 'Üst üste {n} RO, hiç kaçırmadan', big: 'Dev RO\'yu {n} kez tuttur', clean: 'Hiç kaçırmadan {n} kez dev RO\'ya ulaş', clean1: 'Hiç kaçırmadan dev RO\'ya ulaş', sides: 'Doğru tarafa {n} kez bas', holds: '{n} mavi RO\'yu sonuna kadar tut', chapter: '{n}. bölüme ulaş: {name}', stars: '{n} boynuz kazan', score: 'Tek yolculukta {n} puan yap', pressed: 'Yeşilde toplam {n} kez bas', taps: 'Tek yeşilde {n} kez bas', stills: '{n} siyah tuzağa düşme', blazes: '{n} kez alev al', twice: '{n} çift RO yap', combo: '×{n} komboya ulaş', waves: '{n} kez hızlan', runs: '{n} yolculuğa çık', total: 'Toplam {n} puan topla' },
  no: { sets: 'Gjør ROen {n} ganger', perfect: 'Trykk {n} ganger midt på slaget', streak: '{n} ROer på rad uten feil', big: 'Treff den store ROen {n} ganger', clean: 'Nå den store ROen {n} ganger uten feil', clean1: 'Nå den store ROen uten feil', sides: 'Trykk {n} ganger på riktig side', holds: 'Hold {n} lange ROer', chapter: 'Nå kapittel {n}: {name}', stars: 'Vinn {n} horn', score: 'Få {n} poeng på én reise', pressed: 'Trykk {n} ganger på grønn', taps: 'Trykk {n} ganger på én grønn', stills: 'Unngå {n} svarte feller', blazes: 'Ta fyr {n} ganger', twice: 'Gjør {n} doble ROer', combo: 'Nå kombo ×{n}', waves: 'Øk farten {n} ganger', runs: 'Legg ut på {n} reiser', total: 'Få {n} poeng til sammen' },
};
const tongue = (l) => l === 'nb' || l === 'nn' ? 'no' : SAY[l] ? l : 'en';
export const text = (m, lang = 'en') => { const L = WORDS[tongue(lang)] || WORDS.en, S = SAY[tongue(lang)]; return (m.n === 1 && S[m.k + 1] || S[m.k]).replace('{n}', m.n.toLocaleString(lang)).replace('{name}', L[CHAPTERS[Math.min(m.n, CHAPTERS.length) - 1]?.id]?.[0] || ''); };
export const known = (m) => !!m && m.k in T && m.n > 0;
const round = (k, n) => { n = k === 'score' || k === 'total' ? Math.round(n / 1000) * 1000 : k === 'pressed' ? Math.round(n / 5) * 5 : Math.round(n); return Math.max(1, Math.min(MOST[k] || 1e9, n)); };
const make = (k, level, seed, prize) => { const [a, b, one] = T[k], j = rng(seed)(); return { k, n: round(k, a + b * (level - 1) * (.85 + .3 * j)), one, have: 0, done: false, prize }; };
const draw = (seed, from, n = 3) => { const r = rng(seed), ks = []; while (ks.length < n) { const k = from[Math.floor(r() * from.length)]; if (!ks.includes(k)) ks.push(k); } return ks; };
/** What a mission of this level pays, and what the next level brings. */
export const pay = (level) => 40 + 5 * Math.min(level, 16), rise = (level) => 100 + 10 * Math.min(level, 20);
export function missions(level) { const first = [['sets', 'streak', 'big'], ['chapter', 'perfect', 'pressed'], ['blazes', 'stars', 'twice'], ['stills', 'sides', 'score'], ['taps', 'holds', 'waves']][level - 1]; return (first || draw(level * 977, Object.keys(T))).map((k, i) => make(k, level, level * 31 + i, pay(level))); }
export const dayKey = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
/** Weeks begin on Monday; a week is named after that Monday. */
export const weekKey = (d = new Date()) => dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7));
export const DAY = { prizes: [80, 120, 160], bonus: 200 }, WEEK = { prizes: [400, 500, 600], bonus: 800 };
/** The same for everybody on the same day. The first is easy, the last is not. */
export const dailies = (key) => draw(key, ['sets', 'perfect', 'streak', 'big', 'pressed', 'taps', 'stills', 'blazes', 'twice', 'holds', 'waves', 'score', 'chapter', 'runs']).map((k, i) => make(k, 1 + i * 2, key + i, DAY.prizes[i]));
const BIG = { sets: 220, perfect: 180, big: 14, pressed: 450, stills: 28, blazes: 18, twice: 45, holds: 30, waves: 45, runs: 14, total: 600000, stars: 26, clean: 14 };
export const weeklies = (key) => draw(key * 7 + 1, Object.keys(BIG)).map((k, i) => ({ k, n: round(k, BIG[k] * (.8 + .25 * i)), one: 0, have: 0, done: false, prize: WEEK.prizes[i] }));
// medals: three steps each, for everything a rower has ever done
export const STEPS = [50, 150, 400];
const own = (d) => (d.own?.length || 1) - 1 + Object.values(d.up || {}).reduce((a, b) => a + b, 0), of = (k) => (d) => d.sum?.[k] || 0;
export const MEDALS = { rower: [of('sets'), 100, 1000, 5000], beat: [of('perfect'), 100, 1000, 5000], voyager: [(d) => d.runs || 0, 10, 50, 200], giant: [of('big'), 10, 75, 300], flame: [of('blazes'), 5, 50, 250], green: [of('pressed'), 200, 2000, 10000], thumb: [(d) => d.rush || 0, 15, 25, 35], black: [of('stills'), 10, 100, 500], blue: [of('holds'), 10, 100, 500], clean: [of('clean'), 5, 40, 200], combo: [(d) => d.top?.combo || 0, 4, 8, 16], chain: [(d) => d.top?.streak || 0, 25, 75, 200], points: [(d) => Math.max(d.best || 0, ...(d.bests || []).map((x) => x || 0)), 50000, 250000, 1000000], map: [(d) => (d.reached || 0) + 1, 3, 6, 9], horns: [(d) => (d.horns || []).reduce((a, b) => a + (b || 0), 0), 6, 15, 24], days: [(d) => d.top?.days || 0, 3, 7, 30], rich: [of('coins'), 1000, 10000, 50000], shopper: [own, 3, 12, 30] };
/** Where a medal stands: how many steps are won, how far it is, and what comes next. */
export function medal(d, k) { const [v, ...N] = MEDALS[k], now = v(d), step = N.filter((n) => now >= n).length, n = N[Math.min(step, 2)]; return { k, now, step, n, all: step === 3, prize: STEPS[Math.min(step, 2)] }; }
