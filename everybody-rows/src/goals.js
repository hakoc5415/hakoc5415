// Why you run again: three missions that keep getting harder, one shared challenge a day, and a record to chase.
import { rng } from './row.js';
const T = {   // text, first target, growth per level, single run?
  joined: ['Get {n} people to join', 60, 70, 0], crew: ['Have {n} people rowing at once', 40, 35, 1], perfect: ['Pull {n} times right on the beat', 15, 12, 0], streak: ['Pull {n} in a row without a miss', 12, 7, 1], wave: ['Reach wave {n}', 3, .55, 1], big: ['Land the big RO {n} times', 1, 1.5, 0],
  clean: ['Finish {n} waves without a miss', 1, .6, 0], sides: ['Pull {n} times on the right side', 10, 9, 0], holds: ['Hold {n} long pulls', 3, 3, 0], street: ['Row up to {n} street', 44, 1.1, 1],
};
export const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
export const text = (m) => (m.n === 1 ? { big: 'Land the big RO', clean: 'Finish a wave without a miss' }[m.k] : 0) || T[m.k][0].replace('{n}', m.k === 'street' ? ordinal(m.n) : m.n.toLocaleString('en-US'));
const make = (k, level, seed) => { const [, a, b, one] = T[k], j = rng(seed)(); let n = a + b * (level - 1) * (.85 + .3 * j); if (k === 'crew') n = a * 1.28 ** (level - 1); n = k === 'crew' || k === 'joined' ? Math.round(n / 5) * 5 : Math.round(n); return { k, n, one, have: 0, done: false }; };
export function missions(level) {
  const first = [['joined', 'streak', 'big'], ['wave', 'perfect', 'crew'], ['sides', 'holds', 'street']][level - 1]; let ks = first; if (!ks) { const r = rng(level * 977), all = Object.keys(T); ks = []; while (ks.length < 3) { const k = all[Math.floor(r() * all.length)]; if (!ks.includes(k)) ks.push(k); } } return ks.map((k, i) => make(k, level, level * 31 + i));
}
const valueOf = (k, stat) => stat[k];
export const dayKey = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export function daily(key) { const r = rng(key), ks = ['crew', 'streak', 'wave', 'street', 'crew']; const k = ks[Math.floor(r() * ks.length)]; const m = make(k, 2 + Math.floor(r() * 4), key); return { ...m, key, prize: 150 + Math.floor(r() * 4) * 50 }; }

export class Career {
  constructor(store) { this.store = store; let d = null; try { d = JSON.parse(store.getItem('everybodyrows') || 'null'); } catch { /* start fresh */ } this.d = { level: 1, m: missions(1), best: 0, bestStreet: 0, bestWave: 0, coins: 0, runs: 0, day: 0, dayDone: false, streak: 0, lastDay: 0, own: ['lars'], lead: 'lars', away: false, sound: true, bias: 0, ...d }; this.today(); }
  save() { try { this.store.setItem('everybodyrows', JSON.stringify(this.d)); } catch { /* private mode: play on without saving */ } }
  today(key = dayKey()) { if (this.d.day !== key) { this.d.day = key; this.d.dayDone = false; this.d.dayHave = 0; } return this.goal = daily(key); }
  // live progress during a run: returns goals finished this very moment
  check(run) {
    const out = [], v = (m) => valueOf(m.k, run.stat); for (const m of this.d.m) { if (m.done) continue; const now = m.one ? v(m) : m.have + v(m); m.now = now; if (now >= m.n) { m.done = true; out.push({ type: 'mission', m }); } }
    if (!this.d.dayDone) { const now = v(this.goal); this.d.dayHave = Math.max(this.d.dayHave || 0, now); if (now >= this.goal.n) { this.d.dayDone = true; const y = new Date(Math.floor(this.goal.key / 1e4), Math.floor(this.goal.key / 100) % 100 - 1, this.goal.key % 100 - 1); this.d.streak = this.d.lastDay === dayKey(y) ? this.d.streak + 1 : 1; this.d.lastDay = this.goal.key; this.d.coins += this.goal.prize; out.push({ type: 'daily', m: this.goal, prize: this.goal.prize, streak: this.d.streak }); } } return out;
  }
  finish(run) {
    const score = run.peak, was = this.d.best, record = score > was, earned = Math.round(run.stat.perfect * 1.5 + run.stat.big * 10 + run.stat.clean * 15); for (const m of this.d.m) { if (!m.done && !m.one) m.have = Math.min(m.n, m.have + valueOf(m.k, run.stat)); m.now = m.done ? m.n : m.one ? 0 : m.have; }
    this.d.runs++; this.d.coins += earned; this.d.best = Math.max(score, was); this.d.bestStreet = Math.max(this.d.bestStreet, run.stat.street); this.d.bestWave = Math.max(this.d.bestWave, run.stat.wave); this.d.bias = Math.max(-.12, Math.min(.12, (this.d.bias || 0) + run.err * .6));
    let up = false; if (this.d.m.every((m) => m.done)) { this.d.level++; this.d.m = missions(this.d.level); up = true; } this.save(); return { score, record, was, up, earned, level: this.d.level };
  }
}
export const LEADS = { lars: { name: 'Lars', price: 0, line: 'Starts it all.' }, ingrid: { name: 'Ingrid', price: 250, line: 'Four more people at the start.' }, bjorn: { name: 'Bjørn', price: 600, line: 'Ten more people at the start.' } };
export const EXTRA = { lars: 0, ingrid: 4, bjorn: 10 };
