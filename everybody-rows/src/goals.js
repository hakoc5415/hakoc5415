// Why you run again: three missions that keep getting harder, one shared challenge a day, and a record to chase.
import { rng } from './row.js';
import { CHAPTERS, WORDS } from './journey.js';
const en = WORDS.en;
const T = {   // first target, growth per level, single run?
  sets: [15, 9, 0], perfect: [15, 9, 0], streak: [8, 4, 1], big: [2, 1.2, 0], clean: [1, .6, 0], sides: [6, 5, 0], holds: [3, 2, 0], chapter: [2, .5, 1], stars: [4, 1.6, 0], score: [15000, 9000, 1],
};
const SAY = {
  en: { sets: 'Do the RO {n} times', perfect: 'Press {n} times right on the beat', streak: '{n} ROs in a row without a miss', big: 'Land the big RO {n} times', clean: 'Finish {n} waves without a miss', clean1: 'Finish a wave without a miss', sides: 'Press {n} times on the right side', holds: 'Hold {n} long ROs', chapter: 'Reach chapter {n}: {name}', stars: 'Win {n} horns', score: 'Score {n} in one journey' },
  tr: { sets: '{n} kez RO yap', perfect: 'Tam vuruşta {n} kez bas', streak: 'Üst üste {n} RO, hiç kaçırmadan', big: 'Büyük RO\'yu {n} kez tuttur', clean: '{n} dalgayı hatasız bitir', clean1: 'Bir dalgayı hatasız bitir', sides: 'Doğru tarafa {n} kez bas', holds: '{n} uzun RO\'yu sonuna kadar tut', chapter: '{n}. bölüme ulaş: {name}', stars: '{n} boynuz kazan', score: 'Tek yolculukta {n} puan yap' },
  no: { sets: 'Gjør ROen {n} ganger', perfect: 'Trykk {n} ganger midt på slaget', streak: '{n} ROer på rad uten feil', big: 'Treff den store ROen {n} ganger', clean: 'Fullfør {n} bølger uten feil', clean1: 'Fullfør en bølge uten feil', sides: 'Trykk {n} ganger på riktig side', holds: 'Hold {n} lange ROer', chapter: 'Nå kapittel {n}: {name}', stars: 'Vinn {n} horn', score: 'Få {n} poeng på én reise' },
};
export const text = (m, lang = 'en') => { const L = WORDS[lang] || en, S = SAY[lang === 'nb' || lang === 'nn' ? 'no' : lang] || SAY.en; return (m.n === 1 && S[m.k + 1] || S[m.k]).replace('{n}', m.n.toLocaleString(lang)).replace('{name}', L[CHAPTERS[Math.min(m.n, CHAPTERS.length) - 1]?.id]?.[0] || ''); };
const make = (k, level, seed) => { const [a, b, one] = T[k], j = rng(seed)(); let n = a + b * (level - 1) * (.85 + .3 * j); n = k === 'score' ? Math.round(n / 1000) * 1000 : k === 'chapter' ? Math.min(CHAPTERS.length, Math.round(n)) : Math.round(n); return { k, n, one, have: 0, done: false }; };
export function missions(level) {
  const first = [['sets', 'streak', 'big'], ['chapter', 'perfect', 'sides'], ['stars', 'holds', 'score']][level - 1]; let ks = first; if (!ks) { const r = rng(level * 977), all = Object.keys(T); ks = []; while (ks.length < 3) { const k = all[Math.floor(r() * all.length)]; if (!ks.includes(k)) ks.push(k); } } return ks.map((k, i) => make(k, level, level * 31 + i));
}
const valueOf = (k, stat) => stat[k];
export const dayKey = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export function daily(key) { const r = rng(key), ks = ['score', 'streak', 'chapter', 'score', 'perfect']; const k = ks[Math.floor(r() * ks.length)]; const m = make(k, 2 + Math.floor(r() * 4), key); return { ...m, key, prize: 150 + Math.floor(r() * 4) * 50 }; }

const GUEST = 'everybodyrows2', fresh = () => ({ level: 1, m: missions(1), best: 0, bests: [], reached: 0, horns: [], coins: 0, runs: 0, day: 0, dayDone: false, streak: 0, lastDay: 0, rush: 0, own: ['lars'], lead: 'lars', drum: 'plain', away: false, sound: true, buzz: true, bias: 0, sum: { perfect: 0, big: 0, sets: 0 } });
/** Two saves of one player become one: what was won stays won, the rest comes from the save with more journeys. */
export function blend(a, b, purse = false) {
  if (!b) return a; if (!a) return { ...fresh(), ...b }; const [n, o] = (b.runs || 0) > (a.runs || 0) ? [b, a] : [a, b], H = []; for (let i = 0; i < Math.max(n.horns?.length || 0, o.horns?.length || 0); i++) H[i] = Math.max(n.horns?.[i] || 0, o.horns?.[i] || 0);
  const lv = (o.level || 1) > (n.level || 1) ? o : n, sum = {}; for (const k of ['perfect', 'big', 'sets']) sum[k] = purse ? (n.sum?.[k] || 0) + (o.sum?.[k] || 0) : Math.max(n.sum?.[k] || 0, o.sum?.[k] || 0); const day = (o.lastDay || 0) > (n.lastDay || 0) ? o : n;
  return { ...fresh(), ...n, level: lv.level || 1, m: lv.m || missions(lv.level || 1), best: Math.max(n.best || 0, o.best || 0), rush: Math.max(n.rush || 0, o.rush || 0), bests: CHAPTERS.map((_, i) => Math.max(n.bests?.[i] || 0, o.bests?.[i] || 0)), reached: Math.max(n.reached || 0, o.reached || 0), horns: H, own: [...new Set([...(n.own || ['lars']), ...(o.own || [])])], shirt: !!(n.shirt || o.shirt), coins: purse ? (n.coins || 0) + (o.coins || 0) : n.coins || 0, runs: purse ? (n.runs || 0) + (o.runs || 0) : n.runs || 0, streak: day.streak || 0, lastDay: day.lastDay || 0, sum };
}
export class Career {
  constructor(store) { this.store = store; this.open(); }
  key(id) { return id ? GUEST + ':' + id : GUEST; }
  read(id) { try { const d = JSON.parse(this.store.getItem(this.key(id)) || 'null'); return d && typeof d === 'object' ? d : null; } catch { return null; } }
  open(id = '') { this.id = id; const keep = this.d && { sound: this.d.sound, buzz: this.d.buzz, bias: this.d.bias }; this.d = { ...fresh(), ...keep, ...this.read(id) }; if (!this.d.m.every((m) => m && T[m.k])) this.d.m = missions(this.d.level); this.today(); }
  save() { try { this.store.setItem(this.key(this.id), JSON.stringify(this.d)); } catch { /* private mode: play on without saving */ } this.saved?.(); }
  wipe(id) { try { this.store.removeItem(this.key(id)); } catch { /* nothing there */ } }
  move(id) { const d = this.d, old = this.id; this.id = id; this.d = d; this.save(); if (!old) this.wipe(''); }   // a guest becomes a player
  join(id, far) { const guest = this.id ? null : this.d, mine = blend(this.read(id), far); this.id = id; this.d = guest?.runs ? blend(mine || fresh(), guest, true) : { ...fresh(), ...mine }; this.today(); this.save(); this.wipe(''); }   // a guest signs in: the journey rowed as a guest is added
  blend(far) { this.d = blend(this.d, far); this.today(); this.save(); }
  record(c = 0) { return c ? this.d.bests?.[c] || 0 : this.d.best; }   // the best journey that began in this place
  get reached() { return this.all ? CHAPTERS.length - 1 : this.d.reached; }
  today(key = dayKey()) { if (this.d.day !== key) { this.d.day = key; this.d.dayDone = false; this.d.dayHave = 0; } return this.goal = daily(key); }
  // live progress during a run: returns goals finished this very moment
  check(run) {
    const out = [], v = (m) => valueOf(m.k, run.stat); for (const m of this.d.m) { if (m.done) continue; const now = m.one ? v(m) : m.have + v(m); m.now = now; if (now >= m.n) { m.done = true; out.push({ type: 'mission', m }); } }
    if (!this.d.dayDone) { const now = v(this.goal); this.d.dayHave = Math.max(this.d.dayHave || 0, now); if (now >= this.goal.n) { this.d.dayDone = true; const y = new Date(Math.floor(this.goal.key / 1e4), Math.floor(this.goal.key / 100) % 100 - 1, this.goal.key % 100 - 1); this.d.streak = this.d.lastDay === dayKey(y) ? this.d.streak + 1 : 1; this.d.lastDay = this.goal.key; this.d.coins += this.goal.prize; out.push({ type: 'daily', m: this.goal, prize: this.goal.prize, streak: this.d.streak }); } } return out;
  }
  finish(run) {
    const score = run.score, whole = run.opt.chapter === 0, from = run.opt.chapter, was = this.record(from), record = score > was, earned = kroner(score); for (const m of this.d.m) { if (!m.done && !m.one) m.have = Math.min(m.n, m.have + valueOf(m.k, run.stat)); m.now = m.done ? m.n : m.one ? 0 : m.have; }
    const old = this.d.horns.reduce((a, b) => a + (b || 0), 0); for (const [c, n] of run.stars) this.d.horns[c] = Math.max(this.d.horns[c] || 0, n); for (let i = 0; i < this.d.horns.length; i++) this.d.horns[i] ||= 0; const horns = this.d.horns.reduce((a, b) => a + b, 0) - old, at = run.wave.ch; this.d.reached = Math.max(this.d.reached, at);
    this.d.runs++; const sum = this.d.sum ||= { perfect: 0, big: 0, sets: 0 }; for (const k of ['perfect', 'big', 'sets']) sum[k] = (sum[k] || 0) + (run.stat[k] || 0); this.d.coins += earned; if (whole) this.d.best = Math.max(score, was); else (this.d.bests ||= [])[from] = Math.max(score, was); for (let i = 0; i < (this.d.bests?.length || 0); i++) this.d.bests[i] ||= 0; this.d.bias = run.opt.bias;
    let up = false; if (this.d.m.every((m) => m.done)) { this.d.level++; this.d.m = missions(this.d.level); up = true; } this.save(); return { score, record, was, up, earned, horns, at, whole, level: this.d.level };
  }
}
// what the points are for: at the end of a journey they turn into kroner, more points into more
export const kroner = (score) => Math.round(Math.sqrt(Math.max(0, score)) * .6);
export const SHIRT = 200, DRUMS = { plain: 0, rune: 400, ice: 900, gold: 1800, valkyrie: 3500 };
// the cheapest thing you do not have yet
export function wish(d) { const L = [...Object.entries(LEADS).filter(([k]) => !d.own.includes(k)).map(([k, l]) => ({ kind: 'lead', k, price: l.price })), ...(d.shirt ? [] : [{ kind: 'shirt', k: 'shirt', price: SHIRT }]), ...Object.entries(DRUMS).filter(([k, n]) => n && !d.own.includes('drum_' + k)).map(([k, n]) => ({ kind: 'drum', k, price: n }))]; return L.sort((a, b) => a.price - b.price)[0] || null; }
export const LEADS = { lars: { name: 'Lars', price: 0 }, ingrid: { name: 'Ingrid', price: 250 }, bjorn: { name: 'Bjørn', price: 600 } };
