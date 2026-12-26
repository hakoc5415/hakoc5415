// The score table: which player has the highest score, and which country. Three places it can come from, with the same calls:
// Local shows the players of this device, Page keeps one table for everybody who opens the preview page, World is the one table of the real game (server/).
import { badName, clean, fold } from './account.js';
import { LAND } from './lands.js'; import { who, okWho } from './look.js'; import { renew } from './goods.js';
const MOST = 1e9, GOOD = (r) => r && typeof r.name === 'string' && !badName(r.name) && LAND.includes(r.land) && Number.isFinite(r.best) && r.best > 0 && r.best < MOST;
/** The best journey of a player, wherever it began. */
export const top = (d) => Math.floor(Math.max(0, d?.best || 0, ...(d?.bests || []).map((n) => +n || 0), ...(d?.mbests || []).map((n) => +n || 0)));
const places = (L, v) => { L.forEach((r, i) => { r.n = i && v(L[i - 1]) === v(r) ? L[i - 1].n : i + 1; }); return L; };   // equal scores share a place
/** Rows from outside are never trusted: what is not a proper row is left out. mine: my own row, which may be newer than the table. */
export function table(rows, mine, far = null) {   // far: the countries and my place, counted by the server over everybody, not only over the rows that came along
  const M = new Map(); for (const r of [...rows, mine]) if (GOOD(r)) { const o = M.get(r.id); if (!o || r.best > o.best || r === mine) M.set(r.id, { id: r.id, name: clean(r.name), land: r.land, who: okWho(r.who), best: Math.max(Math.floor(r.best), o?.best || 0), me: r.id === mine?.id }); }
  const people = places([...M.values()].sort((a, b) => b.best - a.best || (a.name < b.name ? -1 : 1)), (r) => r.best), L = new Map(), own = people.find((r) => r.me);
  for (const p of people) { const l = L.get(p.land) || { land: p.land, best: 0, count: 0, me: p.land === own?.land }; l.best += p.best; l.count++; L.set(p.land, l); if (p === own) own.home = l.count; }   // the people come best first: the count so far is the place at home
  if (far) { L.clear(); for (const [land, [best, count]] of Object.entries(far.lands || {})) if (LAND.includes(land) && best > 0) L.set(land, { land, best, count, me: land === own?.land }); if (own && far.me?.n > people.length - 1) { own.n = far.me.n; own.home = 0; } }
  return { people, own, lands: places([...L.values()].sort((a, b) => b.best - a.best || (a.land < b.land ? -1 : 1)), (r) => r.best) };
}
/** The table of the day: whoever has rowed the journey of this day, best first. d on a row is [day, score]. */
export function daily(rows, mine, key) { const now = (r) => Array.isArray(r?.d) && r.d[0] === key && Number.isFinite(+r.d[1]) ? { ...r, best: +r.d[1], d: null } : null; return table(rows.map(now).filter(Boolean), now(mine) || (mine ? { ...mine, best: 0 } : null)); }
/** Where a score would stand. */
export const would = (people, best) => 1 + people.filter((r) => r.best > best).length;

export class Local {
  constructor(players, career) { this.p = players; this.c = career; this.shared = false; }
  id(me) { return me.id; }
  async rows() { return Object.values(this.p.driver.people || {}).map((p) => { const d = this.c.read(p.id); return { id: p.id, name: p.name, land: p.land, best: top(d), d: [d?.daily?.k | 0, d?.daily?.best | 0], who: d ? who(renew({ ...d, own: d.own || ['lars'] }), p.land) : 'lars' }; }); }
  async put() { /* it is here already */ } async drop() { /* goes with the account */ }
}
export class Page {
  constructor(db, uid) { this.db = db; this.uid = uid; this.shared = true; this.line = Promise.resolve(); }
  static async open(claude = globalThis.claude) { try { if (!claude?.use) return null; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = await user?.id(); return db && id ? new Page(db, id) : null; } catch { return null; } }
  id(me) { return this.uid + '/' + fold(me.name); }
  async rows() { const C = this.db.collection('scores'); let q; try { q = await C.orderBy('top', 'desc').limit(300).get(); } catch { q = await C.get(); } return q.docs.flatMap((s) => Object.entries(s.data()?.rows || {}).map(([k, r]) => ({ ...r, id: s.id + '/' + k }))); }
  // one paper per visitor, with a line for each of their players; written only when something is new, one change after the other
  change(f) { return this.line = this.line.catch(() => {}).then(async () => { const ref = this.db.doc('scores/' + this.uid); let s; for (let i = 0; i < 3; i++) { s = await ref.get(); if (!s.metadata?.fromCache) break; await new Promise((r) => setTimeout(r, 1500)); } if (s.metadata?.fromCache) return false; const rows = { ...(s.exists ? s.data()?.rows : null) }; if (!f(rows)) return false; await ref.set({ rows, top: Math.max(0, ...Object.values(rows).map((r) => +r.best || 0)) }); return true; }); }
  put(me, best, w = 'lars', day = null) { const k = fold(me.name); return this.change((R) => { const o = R[k]; if (o && o.best >= best && o.land === me.land && o.name === me.name && (o.who || 'lars') === w && !(day && (o.d?.[0] !== day[0] || !(o.d[1] >= day[1]))) || !o && Object.keys(R).length >= 12) return false; R[k] = { name: me.name, land: me.land, ...(w === 'lars' ? {} : { who: w }), best: Math.max(best, +o?.best || 0), ...(day ? { d: o?.d?.[0] === day[0] ? [day[0], Math.max(day[1], +o.d[1] || 0)] : day } : o?.d ? { d: o.d } : {}) }; return true; }); }
  drop(me) { const k = fold(me.name); return this.change((R) => { if (!R[k]) return false; delete R[k]; return true; }); }
}
/** One table for everybody. A score only gets into it by its tape (tape.js): the server rows the journey again and counts for itself. Tapes wait here until there is a line. */
export class World {
  constructor(players, career, store) { Object.assign(this, { p: players, c: career, store, shared: true, world: true }); this.line = Promise.resolve(); }
  id(me) { return me.id.slice(0, 10); }
  get box() { try { const L = JSON.parse(this.store.getItem('everybodyrows.tapes') || '[]'); return Array.isArray(L) ? L.filter((o) => o?.tape?.t) : []; } catch { return []; } }
  set box(L) { for (;;) { try { this.store.setItem('everybodyrows.tapes', JSON.stringify(L)); return; } catch { if (!L.length) return; L = L.slice(1); } } }   // no room: the oldest one goes
  /** What the server has counted for somebody. */
  proof(me) { const q = this.known; if (q?.id === me?.id) return q; try { const o = JSON.parse(this.store.getItem('everybodyrows.proof') || 'null'); if (o?.id === me?.id) return this.known = o; } catch { /* asked anew */ } return this.known = { id: me?.id, best: 0, d: null }; }
  learn(me, { best, d }) { if (!me || !Number.isFinite(best)) return; this.known = { id: me.id, best, d: Array.isArray(d) ? d : null }; try { this.store.setItem('everybodyrows.proof', JSON.stringify(this.known)); } catch { /* asked anew next time */ } }
  /** A journey is over. Only the best one is worth sending, and the best one of the day. */
  give(tape) { if (!tape || !(tape.s > 0)) return; const me = this.p.me, q = me ? this.proof(me) : { best: 0 }, who = me?.id || ''; if (tape.d ? q.d?.[0] === tape.d && q.d[1] >= tape.s : q.best >= tape.s) return; const L = this.box, old = L.find((o) => o.who === who && (o.tape.d || 0) === (tape.d || 0)); if (old && old.tape.s >= tape.s) return; this.box = [...L.filter((o) => o !== old), { who, tape }].slice(-4); }
  /** Sends what is waiting. A guest's journey goes along with the account he makes. */
  put(me, best, look) { return this.line = this.line.catch(() => {}).then(async () => { for (const o of this.box) { if (o.who && o.who !== me.id) continue; let r = null; try { r = await this.p.driver.run(o.tape, look); } catch (e) { if (!['tape', 'rules'].includes(e.code)) throw e; this.old = e.code === 'rules'; if (this.old) throw e; } this.box = this.box.filter((q) => q.tape.t !== o.tape.t); if (r && this.p.me?.id === me.id) { this.turn = (this.turn || 0) + 1; this.learn(me, r); } } }); }
  async rows() { const k = this.c.day().k, turn = this.turn, t = await this.p.driver.table(k), M = new Map(); for (const [id, name, land, who, best] of t.top || []) M.set(id, { id, name, land, who, best }); for (const [id, name, land, who, score] of t.day?.top || []) M.set(id, { ...(M.get(id) || { id, name, land, who, best: 0 }), d: [t.day.k, score] }); if (t.me && this.p.me && t.me.id === this.id(this.p.me) && turn === this.turn) /* an answer that was on its way while a journey was counted is out of date */ this.learn(this.p.me, t.me); const L = [...M.values()]; L.far = { lands: t.lands, n: t.n, me: t.me }; return L; }
  async drop() { /* the server lets go of everything together with the account */ }
}
export class Scores {
  constructor(players, career, page = Page.open()) { this.p = players; this.c = career; this.d = this.local = new Local(players, career); this.last = null; this.found = Promise.resolve(page).then((d) => { if (d) { this.d = d; this.last = null; this.push(); } return d; }, () => null); }
  get shared() { return this.d.shared; }
  get mine() { const me = this.p.me; if (me && this.d.world) { const q = this.d.proof(me); return { id: this.d.id(me), name: me.name, land: me.land, best: q.best, d: q.d, who: who(this.c.d, me.land) }; } return me ? { id: this.d.id(me), name: me.name, land: me.land, best: top(this.c.d), d: this.day, who: who(this.c.d, me.land) } : null; }
  get day() { const q = this.c.day(); return q.best > 0 ? [q.k, q.best] : null; }
  push() { const me = this.p.me, b = top(this.c.d); if (!me || !b && !this.day && !this.d.world) return Promise.resolve(); this.last = null; return this.d.put(me, b, who(this.c.d, me.land), this.day).then(() => { this.refused = false; }, (e) => { this.refused = true; console.warn('scores', e); }); }
  give(tape) { try { if (this.d.world && tape) this.d.give(tape.pack()); } catch (e) { console.warn('tape', e.message); } }
  drop(me) { this.last = null; return this.d.drop(me).catch(() => {}); }
  /** The people as they were when last read, without asking anybody. */
  seen(day) { if (!this.last) return null; const r = this.last.rows; return (day ? daily(r, this.mine, day.key) : table(r, this.mine)).people; }
  /** The table as it is now; what was read a moment ago is good enough. */
  async pull(age = 15000) {
    if (this.d === this.local) await Promise.race([this.found, new Promise((r) => setTimeout(r, globalThis.claude?.use ? 8000 : 0))]);   // the page may take a moment to open its table
    if (!this.last || Date.now() - this.last.at > age) this.last = { at: Date.now(), rows: await Promise.race([this.d.rows(), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 10000))]) }; return { ...table(this.last.rows, this.mine, this.last.rows.far), world: !!this.d.world, old: !!this.d.old, today: daily(this.last.rows, this.mine, this.c.day().k), shared: this.shared, refused: !!this.refused && !!this.p.me };
  }
}
