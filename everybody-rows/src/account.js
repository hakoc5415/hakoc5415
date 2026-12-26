// Who is playing. A guest, or a player with a name and a password. No e-mail address, no real name, nothing else is asked for.
// Two drivers with the same calls: Device keeps accounts in this browser, Server keeps them online (server/, over plain HTTPS; the password goes to Firebase and to nobody else).
export const NAME = [3, 16], PASS = 8;
import { fold, rude } from './words.js'; export { fold };
export const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
export class Refusal extends Error { constructor(code) { super(code); this.code = code; } }
/** What is wrong with a new name or password, as a code for the words on screen; '' when it is fine. */
export const badName = (s) => { const n = clean(s); return n.length < NAME[0] ? 'short' : n.length > NAME[1] ? 'long' : /[^\p{L}\p{N} ._-]/u.test(n) || fold(n).length < NAME[0] ? 'signs' : rude(n) ? 'rude' : ''; };
export const badPass = (s, name = '') => String(s || '').length < PASS ? 'pshort' : /^(.)\1*$/.test(s) || fold(s) === fold(name) || ['12345678', '123456789', 'password', 'qwertyui', 'sifre123'].includes(String(s).toLowerCase()) ? 'peasy' : '';
/** 0 to 4: how hard the password is to guess. */
export const strength = (s) => { s = String(s || ''); if (!s) return 0; const kinds = [/\p{Ll}/u, /\p{Lu}/u, /\d/, /[^\p{L}\d]/u].filter((r) => r.test(s)).length, n = new Set(s).size; return badPass(s) ? 1 : Math.min(4, 1 + (s.length >= 10) + (s.length >= 14 || n >= 10) + (kinds >= 3 || s.length >= 18)); };

const read = (store, k) => { try { return JSON.parse(store.getItem(k) || 'null'); } catch { return null; } }, write = (store, k, v) => { try { if (v === null) store.removeItem(k); else store.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

export class Device {
  constructor(store) { this.store = store; this.online = false; }
  get people() { return read(this.store, 'everybodyrows.people') || {}; } set people(p) { if (!write(this.store, 'everybodyrows.people', p)) throw new Refusal('full'); }
  async lock(pass, salt) { const S = globalThis.crypto?.subtle; if (!S) throw new Refusal('old'); const k = await S.importKey('raw', new TextEncoder().encode(String(pass).normalize('NFKC')), 'PBKDF2', false, ['deriveBits']); return hex(await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 210000 }, k, 256)); }   // the password itself is never written down
  async open(name, pass) { const p = this.people[fold(name)]; const got = await this.lock(pass, p?.salt || 'nobody'); if (!p || got !== p.lock) throw new Refusal('wrong'); return p; }
  async register({ name, pass, land }) { const id = fold(name); if (this.people[id]) throw new Refusal('taken'); const salt = hex(crypto.getRandomValues(new Uint8Array(16))), lock = await this.lock(pass, salt), P = this.people; if (P[id]) throw new Refusal('taken'); const p = { id, name: clean(name), land, since: Date.now(), salt, lock }; this.people = { ...P, [id]: p }; return this.me(p); }
  me({ id, name, land, since }) { return { id, name, land, since }; }
  async login(name, pass) { return { me: this.me(await this.open(name, pass)), save: null }; }
  async change(me, what) { const P = this.people; if (!P[me.id]) throw new Refusal('gone'); Object.assign(P[me.id], what); this.people = P; }
  async remove(me, pass) { await this.open(me.name, pass); const P = this.people; delete P[me.id]; this.people = P; }
  async pull() { return null; } async push() { /* the save is already here */ } leave() { /* nothing to forget */ }
}

const WHY = [[/EMAIL_EXISTS/, 'taken'], [/EMAIL_NOT_FOUND|INVALID_LOGIN|INVALID_PASSWORD|INVALID_EMAIL/, 'wrong'], [/TOO_MANY/, 'many'], [/WEAK_PASSWORD/, 'pshort'], [/USER_DISABLED|USER_NOT_FOUND|TOKEN_EXPIRED|INVALID_REFRESH|INVALID_ID_TOKEN/, 'gone'], [/^NONE$/, 'none'], [/^RULES$/, 'rules'], [/^(TAPE|DAY)$/, 'tape']];
export class Server {
  constructor(cfg, store, ask = (...a) => fetch(...a)) { Object.assign(this, { cfg, store, ask, online: true, wait: 12000 }); this.auths = cfg.auth || 'https://identitytoolkit.googleapis.com/v1/accounts:'; this.tokens = cfg.tokens || 'https://securetoken.googleapis.com/v1/token'; }
  get key() { return read(this.store, 'everybodyrows.key'); } set key(k) { write(this.store, 'everybodyrows.key', k); }
  mail(name) { return fold(name) + '@' + this.cfg.mail; }
  async send(url, opt) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); let r, j = null; try { r = await this.ask(url, { ...opt, signal: c.signal }); const s = await r.text(); try { j = s ? JSON.parse(s) : {}; } catch { j = null; } } catch { throw new Refusal('offline'); } finally { clearTimeout(t); }
    if (r.ok && j) return j; const m = String(j?.error?.message || j?.error?.status || r.status); throw new Refusal(WHY.find(([k]) => k.test(m))?.[1] || (r.status === 429 ? 'many' : 'server'));
  }
  auth(what, body) { return this.send(this.auths + what + '?key=' + this.cfg.key, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
  keep(j) { this.key = { id: j.localId || j.user_id, now: j.idToken || j.id_token, again: j.refreshToken || j.refresh_token, end: Date.now() + (+(j.expiresIn || j.expires_in) || 3600) * 1000 }; return this.key.now; }
  async token(fresh = false) { const k = this.key; if (!k) throw new Refusal('gone'); if (!fresh && k.end - Date.now() > 60000) return k.now; return this.keep(await this.send(this.tokens + '?key=' + this.cfg.key, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(k.again) })); }
  // a ticket may be refused because the clock of the phone is wrong: then a new one is fetched, once
  async call(url, opt, fresh = false) { const t = await this.token(fresh); try { return await this.send(url, { ...opt, headers: { ...opt.headers, Authorization: 'Bearer ' + t } }); } catch (e) { if (e.code !== 'gone' || fresh) throw e; return this.call(url, opt, true); } }
  errand(op, what) { return this.call(this.cfg.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op, ...what }) }); }
  me({ id, name, land, since }) { return { id, name, land, since }; }
  async register({ name, pass, land, save }) { const j = await this.auth('signUp', { email: this.mail(name), password: pass, returnSecureToken: true }); this.keep(j); try { return this.me(await this.errand('join', { name: clean(name), land, save: JSON.stringify(save || {}) })); } catch (e) { try { await this.auth('delete', { idToken: j.idToken }); } catch { /* the name stays reserved; signing in repairs it */ } this.key = null; throw e; } }
  async login(name, pass, land = 'NO') { this.keep(await this.auth('signInWithPassword', { email: this.mail(name), password: pass, returnSecureToken: true })); try { let d; try { d = await this.errand('pull'); } catch (e) { if (e.code !== 'none') throw e; d = await this.errand('join', { name: clean(name), land, save: '{}' }); } return { me: this.me(d), save: d.save ? JSON.parse(d.save) : null }; } catch (e) { this.key = null; throw e; } }
  async change(me, what) { await this.errand('land', what); }
  async remove(me, pass) { this.keep(await this.auth('signInWithPassword', { email: this.mail(me.name), password: pass, returnSecureToken: true })); await this.errand('drop'); this.key = null; }
  async pull() { const d = await this.errand('pull'); return d.save ? JSON.parse(d.save) : null; } async push(me, save, who) { await this.errand('push', { save: JSON.stringify(save), who }); } leave() { this.key = null; }
  run(tape, who) { return this.errand('run', { tape, who }); }
  async table(day) { const url = this.cfg.api + '?day=' + day, plain = () => this.send(url, { method: 'GET' }); if (!this.key) return plain(); try { return await this.call(url, { method: 'GET' }); } catch (e) { if (e.code !== 'gone') throw e; return plain(); } }
}

/** The one the game talks to: remembers who is signed in and moves the career along with the player. */
export class Players {
  constructor(store, career, driver) { this.store = store; this.career = career; this.driver = driver; this.me = read(store, 'everybodyrows.me'); if (this.me) career.open(this.me.id); career.saved = () => this.later(); }
  get online() { return this.driver.online; }
  remember(me) { this.me = me; write(this.store, 'everybodyrows.me', me); }
  async register(form) { const name = badName(form.name) || badPass(form.pass, form.name); if (name) throw new Refusal(name); const me = await this.driver.register({ ...form, save: this.career.d }); this.career.move(me.id); this.remember(me); return me; }   // a guest's journey comes along
  async login(name, pass) { if (!fold(name) || !pass) throw new Refusal('wrong'); const { me, save } = await this.driver.login(name, pass); this.career.join(me.id, save); this.remember(me); this.later(); return me; }
  async land(land) { await this.driver.change(this.me, { land }); this.remember({ ...this.me, land }); }
  logout() { this.flush(); this.driver.leave(); this.remember(null); this.career.open(); }
  async remove(pass) { const me = this.me; await this.driver.remove(me, pass); clearTimeout(this.timer); this.timer = 0; this.career.wipe(me.id); this.remember(null); this.career.open(); }
  later() { if (!this.me || !this.online) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), this.driver.wait || 4000); }
  flush() { if (!this.timer) return; clearTimeout(this.timer); this.timer = 0; const me = this.me; if (me) this.driver.push(me, this.career.d, this.looks?.()).catch(() => { /* no network: it goes along with the next change */ }); }
  async wake() { if (!this.me || !this.online) return; try { const s = await this.driver.pull(this.me); if (s) this.career.blend(s); } catch (e) { if (e.code === 'gone' || e.code === 'none') this.logout(); /* deleted on another phone; the ticket here would be good for an hour yet */ } }   // played on another phone meanwhile
}
