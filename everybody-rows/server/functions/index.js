// The one place where all rowers meet. One function with a handful of errands; the phones never touch the database themselves.
// A score is never taken from a phone: the phone sends the tape of the journey, and it is rowed again here by the same rules (rules/<number>.mjs).
// The table is kept as one paper, so that a glance at it costs one reading, however many people are in it.
import { onRequest } from 'firebase-functions/v2/https'; import { initializeApp } from 'firebase-admin/app'; import { getAuth } from 'firebase-admin/auth'; import { getFirestore } from 'firebase-admin/firestore';
import * as r1 from './rules/1.mjs';
const RULES = { [r1.RULES]: r1 }, { badName, clean, fold, okWho, LAND } = r1;
initializeApp(); const db = getFirestore(), auth = getAuth();
const TOP = 200, GOES = 3, SAVE = 20000, rowers = db.collection('er_rowers'), scores = db.collection('er_scores'), tables = db.collection('er_tables');
class No extends Error { constructor(code, status = 400) { super(code); this.status = status; } }
const id = (uid) => uid.slice(0, 10), whole = (n) => Math.max(0, Math.floor(Number.isFinite(+n) ? +n : 0)), key = (t) => { const d = new Date(t); return d.getUTCFullYear() * 1e4 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
/** A day somewhere on earth, now. */
const today = (k) => [-1, 0, 1].some((n) => key(Date.now() + n * 864e5) === k);

// ---------- the table: { top: [[id, name, land, look, score], …], lands: { NO: [points, people] }, n: people }, written as text
const paper = (s) => { const d = s.data(); return { top: d?.top ? JSON.parse(d.top) : [], lands: d?.lands ? JSON.parse(d.lands) : {}, n: d?.n || 0 }; };
const write = (tx, ref, p) => tx.set(ref, { top: JSON.stringify(p.top), lands: JSON.stringify(p.lands), n: p.n, at: Date.now() });
/** One row goes out, another one comes in; either may be missing. */
function swap(p, out, into) {
  if (out) { const l = p.lands[out.land]; if (l) { l[0] = Math.max(0, l[0] - out.best); l[1]--; if (l[1] <= 0) delete p.lands[out.land]; } p.n = Math.max(0, p.n - 1); p.top = p.top.filter((r) => r[0] !== out.id); }
  if (into) { const l = p.lands[into.land] ||= [0, 0]; l[0] += into.best; l[1]++; p.n++; p.top.push([into.id, into.name, into.land, into.who, into.best]); p.top.sort((a, b) => b[4] - a[4]); p.top.length = Math.min(p.top.length, TOP); }
  return p;
}
const row = (uid, s, best) => ({ id: id(uid), name: s.name, land: s.land, who: s.who || 'lars', best });
const DAYS = (k) => tables.doc('d' + k), WORLD = tables.doc('world');
/** Changes what is known of one person, in every table where he stands. f gets the old and gives back the new, or null: gone. */
async function redo(uid, f) {
  return db.runTransaction(async (tx) => {
    const ref = scores.doc(uid), s = await tx.get(ref), old = s.exists ? s.data() : null, now = await f(old, tx); if (now === undefined) return old; const days = [...new Set([old?.d?.[0], now?.d?.[0]].filter(Boolean))], inDay = (x, k) => x?.d?.[0] === k && x.d[1] > 0;
    const world = old?.best > 0 || now?.best > 0 ? paper(await tx.get(WORLD)) : null, papers = []; for (const k of days) papers.push([k, paper(await tx.get(DAYS(k)))]);
    if (world) write(tx, WORLD, swap(world, old?.best > 0 ? row(uid, old, old.best) : null, now?.best > 0 ? row(uid, now, now.best) : null));
    for (const [k, p] of papers) if (!now || inDay(now, k)) write(tx, DAYS(k), swap(p, inDay(old, k) ? row(uid, old, old.d[1]) : null, inDay(now, k) ? row(uid, now, now.d[1]) : null));
    if (now) tx.set(ref, { ...now, at: Date.now() }); else tx.delete(ref); glance.clear(); return now;
  });
}
// what was read a moment ago is good enough for the next one who asks
const glance = new Map(); async function look(ref, age = 15000) { const g = glance.get(ref.id); if (g && Date.now() - g.at < age) return g.p; const p = paper(await ref.get()); if (glance.size > 6) glance.clear(); glance.set(ref.id, { at: Date.now(), p }); return p; }
// one phone at a time, and not too often. Every copy of this program counts for itself: it only has to keep out a flood
const seen = new Map(); function calm(who, what, n, per) { const k = what + who, t = Date.now(), L = (seen.get(k) || []).filter((x) => t - x < per); if (L.length >= n) throw new No('TOO_MANY', 429); L.push(t); if (seen.size > 5000) seen.clear(); seen.set(k, L); }

const ERRANDS = {
  /** A name was taken (the password is kept by Firebase itself); now the player gets his place. */
  async join({ uid, email }, { name, land, save }) {
    name = clean(name); if (badName(name)) throw new No('NAME'); if (!LAND.includes(land)) throw new No('LAND'); if (!email || email.split('@')[0] !== fold(name)) throw new No('NAME'); const old = await rowers.doc(uid).get(); if (old.exists) return about(uid, old.data());
    const me = { name, land, since: Date.now(), who: 'lars', save: text(save), at: Date.now() }; await rowers.doc(uid).set(me); return about(uid, me);
  },
  async pull({ uid }) { const s = await rowers.doc(uid).get(); if (!s.exists) throw new No('NONE', 404); return { ...about(uid, s.data()), save: s.data().save }; },
  async push({ uid }, { save, who }) {
    calm(uid, 'push', 30, 6e5); const ref = rowers.doc(uid), s = await ref.get(); if (!s.exists) throw new No('NONE', 404); const w = okWho(who) || 'lars', was = s.data().who || 'lars'; await ref.update({ save: text(save), who: w, at: Date.now() }); if (w !== was) await redo(uid, (o) => o ? { ...o, who: w } : undefined); return { ok: true };
  },
  async land({ uid }, { land }) { if (!LAND.includes(land)) throw new No('LAND'); calm(uid, 'land', 5, 36e5); const ref = rowers.doc(uid); if (!(await ref.get()).exists) throw new No('NONE', 404); await ref.update({ land }); await redo(uid, (o) => o ? { ...o, land } : undefined); return { ok: true }; },
  /** Everything that is known of somebody goes, and the name is free again. */
  async drop({ uid, auth_time: at }) { if (Date.now() / 1000 - at > 600) throw new No('LOGIN_AGAIN', 401); await redo(uid, (o) => o ? null : undefined); await rowers.doc(uid).delete(); await auth.deleteUser(uid); return { ok: true }; },
  /** A journey: rowed again here, and counted. */
  async run({ uid }, { tape, who }) {
    calm(uid, 'run', 12, 6e4); const R = RULES[tape?.v]; if (!R) throw new No('RULES', 409); const q = R.replay(tape); if (typeof q === 'string') throw new No('TAPE'); const score = q.run.score, day = q.run.day?.key || 0; if (!R.human(q)) { console.warn('machine', id(uid), score); throw new No('TAPE'); } if (day && !today(day)) throw new No('DAY');
    const s = await rowers.doc(uid).get(); if (!s.exists) throw new No('NONE', 404); const { name, land } = s.data(), w = okWho(who) || 'lars';
    const now = await redo(uid, (o) => { const d = o?.d?.[0] === day ? o.d : [day, 0, 0], b = o?.best || 0; if (day ? d[2] >= GOES : score <= b) return undefined; if (day && score <= d[1] && o) return undefined; return { ...o, name, land, who: w, best: day ? b : Math.max(b, score), ...(day ? { d: [day, Math.max(score, d[1]), d[2] + 1] } : {}) }; });
    return { score, ...own(now) };
  },
};
const own = (s) => ({ best: s?.best || 0, d: s?.d ? s.d.slice(0, 2) : null }), about = (uid, { name, land, since }) => ({ id: uid, name, land, since });
const text = (save) => { const s = typeof save === 'string' ? save : JSON.stringify(save || {}); let o; try { o = JSON.parse(s); } catch { throw new No('SAVE'); } if (!o || typeof o !== 'object' || Array.isArray(o) || s.length > SAVE) throw new No('SAVE'); return s; };
/** The table for everybody; whoever says who he is also gets his own place. */
async function table(who, day) {
  const [w, d] = await Promise.all([look(WORLD), today(day) ? look(DAYS(day)) : null]), out = { top: w.top, lands: w.lands, n: w.n, day: d ? { k: day, top: d.top, n: d.n } : null }; if (!who) return out;
  const s = await scores.doc(who.uid).get(), me = s.data(); out.me = { id: id(who.uid), ...own(me) }; if (me?.best > 0) { const i = w.top.findIndex((r) => r[4] <= me.best); out.me.n = i >= 0 ? i + 1 : 1 + (await scores.where('best', '>', me.best).count().get()).data().count; } return out;
}
async function person(req) { const m = /^Bearer (.+)$/.exec(req.get('authorization') || ''); if (!m) return null; try { return await auth.verifyIdToken(m[1]); } catch (e) { throw new No(e.code === 'auth/id-token-expired' ? 'TOKEN_EXPIRED' : 'USER_NOT_FOUND', 401); } }
export const rows = onRequest({ region: 'europe-west1', cors: true, invoker: 'public', maxInstances: 5, concurrency: 40, cpu: 1, memory: '512MiB', timeoutSeconds: 30 }, async (req, res) => {
  try {
    const who = await person(req); if (req.method === 'GET') { res.set('Cache-Control', who ? 'no-store' : 'public, max-age=20'); res.json(await table(who, whole(req.query.day))); return; }
    if (req.method !== 'POST') throw new No('METHOD', 405); if (!who) throw new No('USER_NOT_FOUND', 401); const { op, ...what } = req.body || {}; if (!Object.hasOwn(ERRANDS, op)) throw new No('OP'); res.json(await ERRANDS[op](who, what));
  } catch (e) { if (!(e instanceof No)) console.error(e); res.status(e.status || 500).json({ error: { message: e instanceof No ? e.message : 'SERVER' } }); }
});
