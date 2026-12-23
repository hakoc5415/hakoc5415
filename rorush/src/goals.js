// Why you run again: three missions that keep getting harder, one shared challenge a day, and a record to chase.
import { rng } from './rules.js';
const T = {   // stat, text, first target, growth per level, single run?
  fans: ['Pick up {n} fans', 14, 9, 0], fansRun: ['Pick up {n} fans in one run', 8, 5, 1], crew: ['Lead a crew of {n}', 10, 6, 1], jumps: ['Jump {n} times', 12, 8, 0], slides: ['Knee-slide {n} times', 8, 6, 0], near: ['{n} close calls', 4, 4, 0],
  coins: ['Collect {n} kroner', 70, 55, 0], coinsRun: ['Collect {n} kroner in one run', 45, 30, 1], perfect: ['{n} perfect strokes', 6, 6, 0], rush: ['Start the RO {n} times', 1, 1, 0], roof: ['Run {n} m on rooftops', 30, 35, 0], street: ['Reach {n} street', 37, 1.5, 1], smash: ['Smash {n} things while rowing', 8, 7, 0], score: ['Score {n} in one run', 2500, 2600, 1],
};
const STAT = { fansRun: 'fans', coinsRun: 'coins', crew: 'maxCrew' };
export const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
export const text = (m) => m.k === 'rush' && m.n === 1 ? 'Start the RO once' : T[m.k][0].replace('{n}', m.k === 'street' ? ordinal(m.n) : m.n.toLocaleString('en-US'));
const make = (k, level, seed) => { const [, a, b, one] = T[k], j = rng(seed)(); let n = a + b * (level - 1) * (.85 + .3 * j); n = k === 'score' ? Math.round(n / 500) * 500 : k === 'coins' || k === 'coinsRun' || k === 'roof' ? Math.round(n / 5) * 5 : Math.round(n); return { k, n, one, have: 0, done: false }; };
export function missions(level) {
  const first = [['fans', 'jumps', 'rush'], ['street', 'near', 'coins'], ['perfect', 'crew', 'slides']][level - 1]; let ks = first; if (!ks) { const r = rng(level * 977), all = Object.keys(T); ks = []; while (ks.length < 3) { const k = all[Math.floor(r() * all.length)]; if (!ks.some((q) => (STAT[q] || q) === (STAT[k] || k))) ks.push(k); } } return ks.map((k, i) => make(k, level, level * 31 + i));
}
const valueOf = (k, stat, score) => k === 'score' ? score : stat[STAT[k] || k];
export const dayKey = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export function daily(key) { const r = rng(key), ks = ['fansRun', 'crew', 'coinsRun', 'street', 'score', 'crew']; const k = ks[Math.floor(r() * ks.length)]; const m = make(k, 3 + Math.floor(r() * 4), key); return { ...m, key, prize: 150 + Math.floor(r() * 4) * 50 }; }

export class Career {
  constructor(store) { this.store = store; let d = null; try { d = JSON.parse(store.getItem('rorush') || 'null'); } catch { /* start fresh */ } this.d = { level: 1, m: missions(1), best: 0, bestStreet: 0, coins: 0, runs: 0, day: 0, dayDone: false, streak: 0, lastDay: 0, own: ['lars'], lead: 'lars', away: false, sound: true, bias: 0, ...d }; this.today(); }
  save() { try { this.store.setItem('rorush', JSON.stringify(this.d)); } catch { /* private mode: play on without saving */ } }
  today(key = dayKey()) { if (this.d.day !== key) { this.d.day = key; this.d.dayDone = false; this.d.dayHave = 0; } return this.goal = daily(key); }
  // live progress during a run: returns goals finished this very moment
  check(run) {
    const out = [], v = (m) => valueOf(m.k, run.stat, run.score); for (const m of this.d.m) { if (m.done) continue; const now = m.one ? Math.max(m.k === 'street' ? 0 : 0, v(m)) : m.have + v(m); m.now = now; if (now >= m.n) { m.done = true; out.push({ type: 'mission', m }); } }
    if (!this.d.dayDone) { const now = v(this.goal); this.d.dayHave = Math.max(this.d.dayHave || 0, now); if (now >= this.goal.n) { this.d.dayDone = true; const y = new Date(Math.floor(this.goal.key / 1e4), Math.floor(this.goal.key / 100) % 100 - 1, this.goal.key % 100 - 1); this.d.streak = this.d.lastDay === dayKey(y) ? this.d.streak + 1 : 1; this.d.lastDay = this.goal.key; this.d.coins += this.goal.prize; out.push({ type: 'daily', m: this.goal, prize: this.goal.prize, streak: this.d.streak }); } } return out;
  }
  finish(run) {
    const score = Math.floor(run.score), record = score > this.d.best; const was = this.d.best; for (const m of this.d.m) if (!m.done && !m.one) m.have = Math.min(m.n, m.have + valueOf(m.k, run.stat, run.score)); for (const m of this.d.m) m.now = m.done ? m.n : m.one ? 0 : m.have; this.d.runs++; this.d.coins += run.coins; this.d.best = Math.max(score, was); this.d.bestStreet = Math.max(this.d.bestStreet, run.stat.street);
    let up = false; if (this.d.m.every((m) => m.done)) { this.d.level++; this.d.m = missions(this.d.level); up = true; } this.save(); return { score, record, was, up, level: this.d.level };
  }
}
export const LEADS = { lars: { name: 'Lars', price: 0, line: 'First to the drum, last to go home.' }, ingrid: { name: 'Ingrid', price: 400, line: 'Horn lasts 4 s longer.' }, bjorn: { name: 'Bjørn', price: 900, line: 'Starts with 3 extra fans.' } };
