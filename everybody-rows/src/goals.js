// Why you run again: three missions that keep getting harder, one shared challenge a day, and a record to chase.
import { CHAPTERS } from './journey.js';
import { perks, renew, win, PRIZES } from './goods.js';
import { TRIES, CUPS, goals } from './daily.js';
import { tidyMe } from './look.js';
import { missions, dailies, weeklies, dayKey, weekKey, known, rise, DAY, WEEK, MEDALS, STEPS, medal } from './quests.js';
export { missions, text, dayKey, weekKey } from './quests.js';
const SUMS = ['perfect', 'big', 'sets', 'blazes', 'pressed', 'stills', 'holds', 'clean', 'coins', 'waves', 'twice', 'dailies', 'passed'];
export const HORN = 50;   // what every new horn of a master is worth

const GUEST = 'everybodyrows2', fresh = () => ({ level: 1, m: missions(1), best: 0, bests: [], reached: 0, horns: [], mhorns: [], mbests: [], daily: {}, coins: 0, runs: 0, day: 0, days: [], week: 0, weeks: [], med: {}, top: {}, met: {}, streak: 0, lastDay: 0, rush: 0, own: ['lars'], lead: 'lars', drum: 'plain', sound: true, buzz: true, bias: 0, sum: { perfect: 0, big: 0, sets: 0 } });
// a save may come from an older game, from another device, or half written: what is not of the right kind is left out, and the game always opens
const kindOf = (v) => Array.isArray(v) ? 'list' : v === null ? 'none' : typeof v, whole = (v) => Math.max(0, Math.floor(Number.isFinite(+v) ? +v : 0));
export function tidy(d) {
  if (kindOf(d) !== 'object') return null; const F = { ...fresh(), up: {}, seen: {} }, o = {}; for (const k in d) if (!(k in F) || kindOf(d[k]) === kindOf(F[k])) o[k] = d[k]; else if (kindOf(F[k]) === 'number' && kindOf(d[k]) === 'string') o[k] = +d[k];
  for (const k of ['coins', 'runs', 'best', 'rush', 'streak', 'lastDay', 'reached', 'level']) if (k in o) o[k] = whole(o[k]); if ('level' in o) o.level = Math.max(1, o.level); if ('reached' in o) o.reached = Math.min(o.reached, CHAPTERS.length - 1); if ('bias' in o) o.bias = Number.isFinite(o.bias) ? Math.max(-.06, Math.min(.12, o.bias)) : 0;
  for (const k of ['horns', 'mhorns']) if (o[k]) o[k] = o[k].slice(0, CHAPTERS.length).map((n) => Math.min(3, whole(n))); for (const k of ['bests', 'mbests']) if (o[k]) o[k] = o[k].slice(0, CHAPTERS.length).map(whole); if (o.daily) o.daily = Object.fromEntries(['k', 'n', 'best', 'cups', 'f'].map((k) => [k, whole(o.daily[k])])); if (o.own) o.own = o.own.filter((k) => typeof k === 'string'); for (const k of ['sum', 'top', 'med', 'up']) if (o[k]) o[k] = Object.fromEntries(Object.entries(o[k]).map(([a, v]) => [a, whole(v)])); for (const k of ['m', 'days', 'weeks']) if (o[k]) o[k] = o[k].filter((m) => kindOf(m) === 'object'); if ('me' in o) { o.me = tidyMe(o.me); if (!o.me) delete o.me; } return o;
}
/** Two saves of one player become one: what was won stays won, the rest comes from the save with more journeys. */
export function blend(a, b, purse = false) {
  if (!b) return a; if (!a) return { ...fresh(), ...b }; const [n, o] = (b.runs || 0) > (a.runs || 0) ? [b, a] : [a, b], most = (f) => Array.from({ length: Math.max(n[f]?.length || 0, o[f]?.length || 0) }, (_, i) => Math.max(n[f]?.[i] || 0, o[f]?.[i] || 0)), A = n.daily || {}, B = o.daily || {}, daily = (A.k || 0) !== (B.k || 0) ? (A.k || 0) > (B.k || 0) ? A : B : Object.fromEntries(['k', 'n', 'best', 'cups', 'f'].map((k) => [k, Math.max(A[k] || 0, B[k] || 0)]));
  const lv = (o.level || 1) > (n.level || 1) ? o : n, sum = {}; for (const k of SUMS) sum[k] = purse ? (n.sum?.[k] || 0) + (o.sum?.[k] || 0) : Math.max(n.sum?.[k] || 0, o.sum?.[k] || 0); const both = (f) => Object.fromEntries([...new Set([...Object.keys(n[f] || {}), ...Object.keys(o[f] || {})])].map((k) => [k, Math.max(n[f]?.[k] || 0, o[f]?.[k] || 0)])); const day = (o.lastDay || 0) > (n.lastDay || 0) ? o : n;
  return { ...fresh(), ...n, level: lv.level || 1, m: lv.m || missions(lv.level || 1), best: Math.max(n.best || 0, o.best || 0), rush: Math.max(n.rush || 0, o.rush || 0), bests: CHAPTERS.map((_, i) => Math.max(n.bests?.[i] || 0, o.bests?.[i] || 0)), reached: Math.max(n.reached || 0, o.reached || 0), horns: most('horns'), mhorns: most('mhorns'), mbests: most('mbests'), daily, own: [...new Set([...(n.own || ['lars']), ...(o.own || [])])], up: both('up'), med: both('med'), top: both('top'), met: both('met'), ...(n.me || o.me ? { me: n.me || o.me } : {}), shirt: !!(n.shirt || o.shirt), coins: purse ? (n.coins || 0) + (o.coins || 0) : n.coins || 0, runs: purse ? (n.runs || 0) + (o.runs || 0) : n.runs || 0, streak: day.streak || 0, lastDay: day.lastDay || 0, sum };
}
export class Career {
  constructor(store) { this.store = store; this.open(); }
  key(id) { return id ? GUEST + ':' + id : GUEST; }
  read(id) { try { return tidy(JSON.parse(this.store.getItem(this.key(id)) || 'null')); } catch { return null; } }
  open(id = '') { this.id = id; const keep = this.d && { sound: this.d.sound, buzz: this.d.buzz, bias: this.d.bias }; this.d = renew({ ...fresh(), ...keep, ...this.read(id) }); if (this.d.m.length !== 3 || !this.d.m.every((m) => known(m) && m.prize)) this.d.m = missions(this.d.level); this.today(); }
  save() { try { this.store.setItem(this.key(this.id), JSON.stringify(this.d)); } catch { /* private mode: play on without saving */ } this.saved?.(); }
  wipe(id) { try { this.store.removeItem(this.key(id)); } catch { /* nothing there */ } }
  move(id) { const d = this.d, old = this.id; this.id = id; this.d = d; this.save(); if (!old) this.wipe(''); }   // a guest becomes a player
  join(id, far) { const guest = this.id ? null : this.d, mine = blend(this.read(id), tidy(far)); this.id = id; this.d = guest?.runs ? blend(mine || fresh(), guest, true) : { ...fresh(), ...mine }; renew(this.d); this.today(); this.save(); this.wipe(''); }   // a guest signs in: the journey rowed as a guest is added
  blend(far) { this.d = renew(blend(this.d, tidy(far))); this.today(); this.save(); }
  record(c = 0, hard = false, day = null) { return day ? this.day().k === day.key ? this.d.daily.best : 0 : hard ? this.d.mbests?.[c] || 0 : c ? this.d.bests?.[c] || 0 : this.d.best; }   // the best journey that began in this place
  // the journey of the day: three goes, and tomorrow three new ones
  day(now = new Date()) { const k = dayKey(now), d = this.d; if (d.daily?.k !== k) d.daily = { k, n: 0, best: 0, cups: 0, f: 0 }; return d.daily; }
  get goes() { return Math.max(0, TRIES - this.day().n); }
  setOut(day) { const q = this.day(); if (q.k !== day.key || q.n >= TRIES) return false; q.n++; this.save(); return true; }
  // masters: whoever has rowed to the end of a place may row it again, faster
  master(c) { return !!this.all || (this.d.horns?.[c] || 0) > 0 || c === CHAPTERS.length - 1 && this.d.own.includes('hat_' + PRIZES[c]); }
  get reached() { return this.all ? CHAPTERS.length - 1 : this.d.reached; }
  // the tasks of the day and of the week change by themselves
  today(now = new Date()) { const d = this.d, day = dayKey(now), week = weekKey(now), fit = (L, all) => L?.length === 3 && L.every((m, i) => known(m) && m.k === all[i].k); if (d.day !== day || !fit(d.days, dailies(day))) { d.day = day; d.days = dailies(day); } if (d.week !== week || !fit(d.weeks, weeklies(week))) { d.week = week; d.weeks = weeklies(week); } }
  // what this journey has brought since it was last counted
  value(run, k) { return (k === 'total' ? run.stat.score : run.stat[k] || 0) - (run.counted?.[k] || 0); }
  earn(n) { this.d.coins += n; (this.d.sum ||= {}).coins = (this.d.sum.coins || 0) + n; }
  // live progress during a journey: returns what was finished this very moment, and pays for it
  check(run) {
    const d = this.d, out = []; for (const [type, L, X] of [['mission', d.m], ['day', d.days, DAY], ['week', d.weeks, WEEK]]) for (const m of L) {
      if (m.done) continue; const v = m.one ? run.stat[m.k] || 0 : m.have + this.value(run, m.k); m.now = m.one ? Math.max(m.have || 0, v) : v; if (v < m.n) continue; m.done = true; m.have = m.n; this.earn(m.prize); out.push({ type, m, prize: m.prize });
      if (type === 'day' && d.lastDay !== d.day) { const y = d.day, was = dayKey(new Date(Math.floor(y / 1e4), Math.floor(y / 100) % 100 - 1, y % 100 - 1)); d.streak = d.lastDay === was ? d.streak + 1 : 1; d.lastDay = d.day; (d.top ||= {}).days = Math.max(d.top.days || 0, d.streak); }
      if (X && L.every((q) => q.done)) { this.earn(X.bonus); out.push({ type: type + 'all', prize: X.bonus }); } }
    // three horns: what this place has to give, there and then
    if (!run.day) { const L = run.stars.filter(([, n]) => n === 3).map(([c]) => c), w = run.wave; if (w.C.endless && w.round > 0) L.push(w.ch); for (const c of L) if (win(d, c)) { out.push({ type: 'prize', c, k: PRIZES[c], prize: 0 }); this.save(); } }
    if (out.length) (run.won ||= []).push(...out); return out;
  }
  // medals are given when a journey is over, or something was bought
  medals() { const d = this.d, out = []; d.med ||= {}; for (const k in MEDALS) { const q = medal(d, k); while ((d.med[k] || 0) < q.step) { const prize = STEPS[d.med[k] || 0]; d.med[k] = (d.med[k] || 0) + 1; this.earn(prize); out.push({ type: 'medal', k, step: d.med[k], prize }); } } return out; }
  // the journey is over, or over for now: after picking up the beat it is counted on from here
  // half: somebody only looks away, perhaps for good. All is written down, and told when the journey really ends
  finish(run, half = false) {
    const d = this.d, score = run.score, D = run.day, hard = !!run.opt.hard, whole = run.opt.chapter === 0 && !hard && !D, from = run.opt.chapter, was = run.was ??= this.record(from, hard, D), record = score > was, first = !run.counted; run.stat.runs = 1; const q = D && this.day(), today = !!q && q.k === D.key; if (today && !q.f) { q.f = 1; run.stat.dailies = 1; } this.check(run);
    for (const m of [...d.m, ...d.days, ...d.weeks]) if (!m.done) { m.have = m.one ? Math.max(m.have || 0, run.stat[m.k] || 0) : m.have + this.value(run, m.k); m.now = m.have; }
    const masters = hard || D ? [] : run.stars.filter(([c]) => !this.all && !d.horns[c]).map(([c]) => c); const H = hard ? d.mhorns ||= [] : d.horns, old = H.reduce((a, b) => a + (b || 0), 0); if (!D) for (const [c, n] of run.stars) H[c] = Math.max(H[c] || 0, n); for (let i = 0; i < H.length; i++) H[i] ||= 0; const horns = H.reduce((a, b) => a + b, 0) - old, at = Math.min(run.wave.ch, D ? D.to : CHAPTERS.length); if (!D) d.reached = Math.max(d.reached, at); if (hard && horns) { this.earn(horns * HORN); (run.won ||= []).push({ type: 'mhorn', n: horns, prize: horns * HORN }); }
    if (first) d.runs++; const sum = d.sum ||= {}; for (const k of SUMS) if (k !== 'coins') sum[k] = (sum[k] || 0) + this.value(run, k); const top = d.top ||= {}; for (const k of ['combo', 'streak']) top[k] = Math.max(top[k] || 0, run.stat[k] || 0);
    const paid = run.paid || 0, all = Math.round(kroner(score) * (1 + .1 * perks(d).purse)), earned = Math.max(0, all - paid); run.paid = Math.max(paid, all); this.earn(earned); run.counted = { ...run.stat, total: run.stat.score };
    // the cups of the day: each is won once
    let cups = []; if (today) { q.best = Math.max(q.best, score); const G = goals(D); for (let i = q.cups; i < G.length && q.best >= G[i]; i++) { q.cups = i + 1; this.earn(CUPS[i]); const w = { type: 'cup', i, prize: CUPS[i] }; cups.push(w); (run.won ||= []).push(w); } cups = (run.cups_ ||= []).concat(cups); run.cups_ = half ? cups : []; }
    if (D) { /* it has a table of its own */ } else if (hard) { (d.mbests ||= [])[from] = Math.max(score, was, d.mbests[from] || 0); for (let i = 0; i < d.mbests.length; i++) d.mbests[i] ||= 0; } else if (whole) d.best = Math.max(score, was, d.best || 0); else (d.bests ||= [])[from] = Math.max(score, was, d.bests[from] || 0); for (let i = 0; i < (d.bests?.length || 0); i++) d.bests[i] ||= 0; d.bias = run.opt.bias;
    let up = 0; if (d.m.every((m) => m.done)) { up = rise(d.level); this.earn(up); d.level++; d.m = missions(d.level); } let medals = this.medals(); const won = [...(run.won || []), ...(up ? [{ type: 'level', prize: up }] : []), ...medals]; up += run.up || 0; medals = [...(run.medals || []), ...medals]; run.won = half ? won : []; run.up = half ? up : 0; run.medals = half ? medals : []; this.save(); return { score, record, was, up, earned: all, horns, at, whole, level: d.level, won, extra: won.reduce((a, w) => a + w.prize, 0), medals, hard, masters, prizes: won.filter((w) => w.type === 'prize'), daily: D ? { key: D.key, today, left: this.goes, best: today ? q.best : score, cups: today ? q.cups : 0, won: cups, goals: goals(D) } : null };
  }
}
// what the points are for: at the end of a journey they turn into kroner, more points into more
export const kroner = (score) => Math.round(Math.sqrt(Math.max(0, score)) * .6);
