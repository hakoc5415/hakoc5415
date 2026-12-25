// The score table: which player has the highest score, and which country. Two places it can come from, with the same calls:
// Local shows the players of this device; Page keeps one table for everybody who opens the preview page.
import { badName, clean, fold } from './account.js';
import { LAND } from './lands.js'; import { who, okWho } from './look.js'; import { renew } from './goods.js';
const MOST = 1e9, GOOD = (r) => r && typeof r.name === 'string' && !badName(r.name) && LAND.includes(r.land) && Number.isFinite(r.best) && r.best > 0 && r.best < MOST;
/** The best journey of a player, wherever it began. */
export const top = (d) => Math.floor(Math.max(0, d?.best || 0, ...(d?.bests || []).map((n) => +n || 0)));
const places = (L, v) => { L.forEach((r, i) => { r.n = i && v(L[i - 1]) === v(r) ? L[i - 1].n : i + 1; }); return L; };   // equal scores share a place
/** Rows from outside are never trusted: what is not a proper row is left out. mine: my own row, which may be newer than the table. */
export function table(rows, mine) {
  const M = new Map(); for (const r of [...rows, mine]) if (GOOD(r)) { const o = M.get(r.id); if (!o || r.best > o.best || r === mine) M.set(r.id, { id: r.id, name: clean(r.name), land: r.land, who: okWho(r.who), best: Math.max(Math.floor(r.best), o?.best || 0), me: r.id === mine?.id }); }
  const people = places([...M.values()].sort((a, b) => b.best - a.best || (a.name < b.name ? -1 : 1)), (r) => r.best), L = new Map(), own = people.find((r) => r.me);
  for (const p of people) { const l = L.get(p.land) || { land: p.land, best: 0, count: 0, me: p.land === own?.land }; l.best += p.best; l.count++; L.set(p.land, l); if (p === own) own.home = l.count; }   // the people come best first: the count so far is the place at home
  return { people, own, lands: places([...L.values()].sort((a, b) => b.best - a.best || (a.land < b.land ? -1 : 1)), (r) => r.best) };
}
/** Where a score would stand. */
export const would = (people, best) => 1 + people.filter((r) => r.best > best).length;

export class Local {
  constructor(players, career) { this.p = players; this.c = career; this.shared = false; }
  id(me) { return me.id; }
  async rows() { return Object.values(this.p.driver.people || {}).map((p) => { const d = this.c.read(p.id); return { id: p.id, name: p.name, land: p.land, best: top(d), who: d ? who(renew({ ...d, own: d.own || ['lars'] }), p.land) : 'lars' }; }); }
  async put() { /* it is here already */ } async drop() { /* goes with the account */ }
}
export class Page {
  constructor(db, uid) { this.db = db; this.uid = uid; this.shared = true; this.line = Promise.resolve(); }
  static async open(claude = globalThis.claude) { try { if (!claude?.use) return null; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = await user?.id(); return db && id ? new Page(db, id) : null; } catch { return null; } }
  id(me) { return this.uid + '/' + fold(me.name); }
  async rows() { const C = this.db.collection('scores'); let q; try { q = await C.orderBy('top', 'desc').limit(300).get(); } catch { q = await C.get(); } return q.docs.flatMap((s) => Object.entries(s.data()?.rows || {}).map(([k, r]) => ({ ...r, id: s.id + '/' + k }))); }
  // one paper per visitor, with a line for each of their players; written only when something is new, one change after the other
  change(f) { return this.line = this.line.catch(() => {}).then(async () => { const ref = this.db.doc('scores/' + this.uid); let s; for (let i = 0; i < 3; i++) { s = await ref.get(); if (!s.metadata?.fromCache) break; await new Promise((r) => setTimeout(r, 1500)); } if (s.metadata?.fromCache) return false; const rows = { ...(s.exists ? s.data()?.rows : null) }; if (!f(rows)) return false; await ref.set({ rows, top: Math.max(0, ...Object.values(rows).map((r) => +r.best || 0)) }); return true; }); }
  put(me, best, w = 'lars') { const k = fold(me.name); return this.change((R) => { const o = R[k]; if (o && o.best >= best && o.land === me.land && o.name === me.name && (o.who || 'lars') === w || !o && Object.keys(R).length >= 12) return false; R[k] = { name: me.name, land: me.land, ...(w === 'lars' ? {} : { who: w }), best: Math.max(best, +o?.best || 0) }; return true; }); }
  drop(me) { const k = fold(me.name); return this.change((R) => { if (!R[k]) return false; delete R[k]; return true; }); }
}
export class Scores {
  constructor(players, career, page = Page.open()) { this.p = players; this.c = career; this.d = this.local = new Local(players, career); this.last = null; this.found = Promise.resolve(page).then((d) => { if (d) { this.d = d; this.last = null; this.push(); } return d; }, () => null); }
  get shared() { return this.d.shared; }
  get mine() { const me = this.p.me; return me ? { id: this.d.id(me), name: me.name, land: me.land, best: top(this.c.d), who: who(this.c.d, me.land) } : null; }
  push() { const me = this.p.me, b = top(this.c.d); if (!me || !b) return Promise.resolve(); this.last = null; return this.d.put(me, b, who(this.c.d, me.land)).then(() => { this.refused = false; }, (e) => { this.refused = true; console.warn('scores', e); }); }
  drop(me) { this.last = null; return this.d.drop(me).catch(() => {}); }
  /** The table as it is now; what was read a moment ago is good enough. */
  async pull() {
    if (this.d === this.local) await Promise.race([this.found, new Promise((r) => setTimeout(r, globalThis.claude?.use ? 8000 : 0))]);   // the page may take a moment to open its table
    if (!this.last || Date.now() - this.last.at > 15000) this.last = { at: Date.now(), rows: await Promise.race([this.d.rows(), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 10000))]) }; return { ...table(this.last.rows, this.mine), shared: this.shared, refused: !!this.refused && !!this.p.me };
  }
}
