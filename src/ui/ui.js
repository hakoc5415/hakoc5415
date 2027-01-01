// The words on the night, and the quiet rooms beside it: journey, notebook, rankings, settings, account.
import './ui.css'
import * as T from 'three'
import { PLACES, TAILS } from '../journey.js'
import { FOXES } from '../journey.js'
import { POWERS } from '../rules.js'
import { GOALS, open as openGoals, at as goalAt, words, close, SIGN, MARK, crystals, find, dayNight, GIFT, POWER_COST } from '../goals.js'
import { D, save, today } from '../store.js'
import { t, num, loc, lang, setLang, LANGS, rankOf } from './text.js'
import { card, small, share, where } from './card.js'
import { COUNTRIES, countryName } from './countries.js'

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const el = (id, html, cls = 'fade') => { const e = document.createElement('div'); e.id = id; e.className = cls; e.innerHTML = html; return e }
const css = (a) => { const m = Math.max(...a), q = a.map((v) => Math.round(255 * (.34 + .66 * (v / m) ** .5))); return `rgb(${q})` }
/** the small star that stands for a spark, and the snow crystal */
const STAR = '<svg class="star" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0c.9 5.700 3.400 8.700 10 10-6.600 1.300-9.100 4.300-10 10-.9-5.700-3.400-8.700-10-10C6.600 8.700 9.100 5.700 10 0z"/></svg>'
const SNOW = (on) => `<svg class="snow ${on ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500v21M2.900 6.750l18.200 10.500M21.100 6.750L2.900 17.250M12 5.500l-2.600-2.100M12 5.500l2.600-2.100M12 18.500l-2.600 2.100M12 18.500l2.600 2.100M6.400 8.750l-3.100 1.200M6.400 8.750l-.5-3.300M17.600 15.250l3.100-1.200M17.600 15.250l.5 3.300M17.600 8.750l3.100 1.200M17.600 8.750l.5-3.300M6.400 15.250l-3.100-1.200M6.400 15.250l-.5 3.300"/></svg>`
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const MAP = { reine: [9.38, 90.49], trollfjord: [20.33, 86.08], senja: [33.53, 74.59], tromso: [43.55, 72.65], lyngen: [51.31, 72.40], vidda: [75.38, 76.01], nordkapp: [82.98, 55.59], svalbard: [40.92, 32.17] }     // from tools/map.py, in percent

export class UI {
  constructor(root, game, sound, on) {
    this.root = root; this.g = game; this.snd = sound; this.on = on; this.covered = false; this.user = null; this.v = new T.Vector3(); this.say = { now: null, until: 0, next: 0 }
    const logo = '<div class="name"><img class="rays" src="./ui/rays.webp" alt=""><img src="./ui/name.webp" alt="POLARA"></div>'
    root.append(
      this.title = el('title', `${logo}<div class="go"><b></b><span class="num"></span></div><div class="top"></div><div class="extra"></div><div class="where"></div><nav class="menu"></nav>`), this.hud = el('hud', `<div class="score num"><span>0</span><i></i></div><div class="light"><i></i></div><div class="fire"><i></i></div><div class="has"></div><div class="purse num">${STAR}<span>0</span></div><button class="stop" data-do="pause"></button><div class="dim"></div><div class="plus"></div><div class="call"></div><div class="hint fade"></div>`),
      this.place = el('place', '<div><b></b><span></span></div>'), this.story = el('story', '<p></p>'), this.pauseE = el('pause', '<div></div>', 'fade veil'), this.askE = el('ask', '<div></div>'), this.restE = el('rest', '<div class="in"></div>'), this.panel = el('panel', '', 'fade panel'), this.shot = el('shot', '', 'fade'), this.dark = el('dark', '', ''))
    const q = (e, s) => e.querySelector(s); this.$ = { score: q(this.hud, '.score span'), chain: q(this.hud, '.score i'), light: q(this.hud, '.light i'), hint: q(this.hud, '.hint'), plus: q(this.hud, '.plus'), dim: q(this.hud, '.dim'), fire: q(this.hud, '.fire i'), has: q(this.hud, '.has'), purse: q(this.hud, '.purse span'), call: q(this.hud, '.call') }; this.last = { score: -1, chain: -1, light: -1, low: false, dim: -1, fire: -1, has: '', spark: -1 }
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (!b) return; this.snd.tap(); const [f, ...a] = b.dataset.do.split(':'); this[f]?.(...a, b) })
    root.addEventListener('input', (e) => this.slid(e)); this.g.ask = () => this.mayAsk(); this.words() }

  cover(v) { this.covered = v; this.root.classList.toggle('covered', v) }

  // ---- title -----------------------------------------------------------------------------------------------------
  words() {
    const P = PLACES[this.g.first ?? D.first], q = (c) => this.title.querySelector(c), R = rankOf(D.xp), day = today(), gift = D.streak.last !== day, left = D.day.d === day ? 3 - D.day.tries : 3, won = D.day.d === day && D.day.won; q('.go b').textContent = t('tap'); q('.go span').textContent = D.best ? t('toBest', { n: num(D.best) }) : ''; q('.where').innerHTML = `<b>${P.name}</b>${where(P)}`
    q('.top').innerHTML = `<div class="purse">${STAR}<span>${num(D.sparks)}</span></div>${D.nights ? `<div class="rank_">${R.name}</div>` : ''}`; q('.extra').innerHTML = D.nights ? `${gift ? `<button data-do="take"><b>${t('gift')}</b><span>${STAR}${num(GIFT[this.giftDay()])}</span></button>` : ''}<button data-do="room:daily"><b>${t('daily')}</b><span>${won ? t('dailyDone') : left ? t('tries', { n: left }) : t('tomorrow')}</span></button>` : ''
    q('.menu').innerHTML = [['journey', 'journey'], ['foxes', 'foxes'], ['notebook', 'notebook'], ['board', 'board'], ['settings', 'settings']].map(([k, f]) => `<button data-do="room:${f}">${t(k)}</button>`).join(''); this.hud.querySelector('.stop').setAttribute('aria-label', t('paused')) }
  /** how far the row of days has come: 0 is the first day */
  giftDay() { return Math.min(GIFT.length - 1, D.streak.last === today(-1) ? D.streak.n : 0) }
  take() { const n = GIFT[this.giftDay()]; D.streak.n = D.streak.last === today(-1) ? D.streak.n + 1 : 1; D.streak.last = today(); D.sparks += n; save(); this.snd.hear('gift'); this.words() }
  home() { this.words(); this.mode = 'title'; this.title.classList.add('on'); this.hud.classList.remove('on') }
  /** the finger touches the night */
  press(d) {
    const g = this.g; if (!d) return g.press(false); if (this.covered || this.busy) return
    if (g.mode === 'title') { if (!D.story && !this.telling) return this.tellStory(); if (this.telling) { if (performance.now() - this.telling < 1500) return; this.telling = 0; D.story = true; save(); this.story.classList.remove('on') } this.title.classList.remove('on') }
    g.press(true) }
  tellStory() { this.telling = performance.now(); this.title.classList.remove('on'); const p = this.story.firstChild; p.innerHTML = [1, 2, 3].map((i) => `<span>${t('story' + i)}</span>`).join(''); this.story.classList.add('on'); [200, 2300, 5400].forEach((ms, i) => setTimeout(() => p.children[i]?.classList.add('on'), ms)) }
  /** the colour of words that shine is the colour of the tail */
  wear() { this.g.st.fox.wear(FOXES.find((f) => f.id === (this.trying || D.fox)) || FOXES[0]); const q = TAILS.find((x) => x.id === D.tail) || TAILS[0]; this.g.st.tail = q.a; const P = PLACES[this.g.first ?? D.first] || PLACES[0]; document.documentElement.style.setProperty('--tail', css(q.a ? q.a[0] : P.a[0])) }

  // ---- the run ---------------------------------------------------------------------------------------------------
  tell(k, e, n) {
    if (k === 'run') { this.title.classList.remove('on'); this.hud.classList.add('on'); this.$.hint.classList.remove('on'); this.$.call.className = 'call'; Object.assign(this.last, { score: -1, chain: -1, spark: -1, fire: -1, has: '' }); this.say = { now: null, until: 0, next: 0, held: 0, free: 0, lands: 0 }; this.markX = D.bestX && !this.g.daily && D.bestFrom === this.g.first ? D.bestX : 0; if (this.again_) this.showPlace(0); else setTimeout(() => this.showPlace(0), 900) }
    else if (k === 'pause') this.pauseShow(e)
    else if (k === 'rest') { this.hud.classList.remove('on'); this.place.classList.remove('on'); this.askE.classList.remove('on'); this.resting = true }
    else if (k === 'ask') this.askShow()
    else if (k === 'place' && e[1] > 0) { this.showPlace(e[1]); D.reach = Math.max(D.reach, this.g.daily ? 0 : this.g.now().reach); save() }
    else if (k === 'arc' || (k === 'land' && e[3] === 2 && e[4] > .7)) this.float('×' + n.chain)
    else if (k === 'near') this.float(t('nearW')) ; else if (k === 'star') this.float('+10', true) ; else if (k === 'spark' && e[1].v > 1) this.float('+5', true)
    else if (k === 'storm') this.call(t('storm'), true) ; else if (k === 'slide') this.call(t('slide')) ; else if (k === 'saved') { this.call(t('saved'), true); this.float('+15', true) } else if (k === 'bounce') this.call(t('bounce'), true) ; else if (k === 'power') this.call(t('w' + e[1][0].toUpperCase() + e[1].slice(1)), true)
    if (k === 'land') { this.say.lands++; if (e[3] === 0) this.say.hard = true } }
  /** a word across the sky */
  call(text, good) { const e = this.$.call; e.textContent = text.toLocaleUpperCase(loc()); e.className = 'call'; void e.offsetWidth; e.className = 'call go' + (good ? ' good' : '') }
  showPlace(k) { const P = this.g.P(k); const b = this.place.querySelector('b'); b.textContent = P.name.toUpperCase(); b.className = P.name.length > 11 ? 'long' : ''; this.place.querySelector('span').textContent = where(P); this.place.classList.add('on'); clearTimeout(this.placeT); this.placeT = setTimeout(() => this.place.classList.remove('on'), 3600); if (D.tail === 'own') document.documentElement.style.setProperty('--tail', css(P.a[0])) }
  float(text, gold) { const s = this.g.night.s, c = this.g.st.cam, v = this.v.set(s.x + 1.6, s.y + 2.4, 0).project(c), e = this.$.plus; e.textContent = text; e.style.transform = `translate(${((v.x + 1) / 2 * innerWidth) | 0}px,${((1 - v.y) / 2 * innerHeight) | 0}px)`; e.className = 'plus'; void e.offsetWidth; e.className = 'plus go' + (gold ? ' gold' : '') }
  frame(dt) {
    const g = this.g, n = g.night, L = this.last; if (g.mode === 'run') {
      const sc = Math.round(n.score / 5) * 5; if (sc !== L.score) { this.$.score.textContent = num(sc); L.score = sc } if (n.chain !== L.chain) { const c = this.$.chain; c.textContent = n.chain > 1 ? '×' + n.chain : ''; c.classList.remove('up'); if (n.chain > L.chain && L.chain > 0) { void c.offsetWidth; c.classList.add('up') } L.chain = n.chain }
      const l = Math.round(n.light * 200) / 200; const f = Math.round((n.storm > 0 ? n.power : n.power) * 100) / 100; if (f !== L.fire) { this.$.fire.style.transform = `scaleX(${f})`; L.fire = f; this.hud.classList.toggle('storming', n.storm > 0) } const sp = n.count.spark; if (sp !== L.spark) { this.$.purse.textContent = num(sp); L.spark = sp }
      const H = n.has, hs = (H.shield ? 'shield' + H.shield : '') + POWERS.filter((p) => p !== 'shield' && H[p] > 0).map((p) => p + Math.ceil(H[p])).join(); if (hs !== L.has) { L.has = hs; this.$.has.innerHTML = (H.shield ? `<span class="p shield">${SIGNS.shield}${H.shield > 1 ? H.shield : ''}</span>` : '') + POWERS.filter((p) => p !== 'shield' && H[p] > 0).map((p) => `<span class="p ${p}">${SIGNS[p]}${Math.ceil(H[p])}</span>`).join('') }
      if (this.markX && n.s.x > this.markX) { this.markX = 0; this.float(t('bestMark'), true) }
      if (l !== L.light) { this.$.light.style.transform = `scaleX(${l})`; L.light = l } const low = n.light < .26; if (low !== L.low) { this.hud.classList.toggle('low', low); L.low = low } const dim = Math.round(Math.max(0, 1 - n.light / .34) * 20) / 20; if (dim !== L.dim) { this.$.dim.style.opacity = dim * .9; L.dim = dim }
      this.teach(dt, n) }
    else if (g.mode === 'rest' && this.resting && g.restT > g.restD + 1.1) { this.resting = false; this.result() } }
  /** every rule is said once, at the moment it matters */
  teach(dt, n) {
    const S = this.say, H = D.hints, g = this.g, s = n.s, now = g.t, E = this.$.hint; if (g.hold && !g.held) S.held += dt; else if (S.held > .3 && !s.on) S.free += dt
    const show = (k, sec, done) => { S.now = k; S.until = sec ? now + sec : 0; S.done = done; E.textContent = t(k); E.classList.add('on') }, hide = () => { H[S.now] = 1; S.now = null; S.next = now + 1.1; E.classList.remove('on'); save() }
    if (S.now) { if (S.until ? now > S.until : S.done()) hide(); return } if (now < S.next || g.runT < 1.2) return
    if (!H.hHold) return show('hHold', 0, () => S.held > .7); if (!H.hLet) { S.free = 0; return show('hLet', 0, () => S.free > .9 || s.on) }
    const part = n.parts.get(Math.max(0, n.k)), ahead = (L, d) => L.some((q) => q.x > s.x + 12 && q.x < s.x + d)
    if (!H.hHalo && ahead(part.halos, 70)) return show('hHalo', 3.6); if (!H.hSnow && n.light < .62 && !s.on) return show('hSnow', 5); if (!H.hSlope && (S.hard || S.lands > 2)) return show('hSlope', 4.6); if (!H.hCloud && ahead(part.clouds, 95)) return show('hCloud', 3.6)
    if (!H.hPower && ahead(part.powers.filter((p) => !p.got), 80)) return show('hPower', 3.6); if (!H.hStorm && n.storm > 0) return show('hStorm', 3.4); if (!H.hSlide && n.ava) return show('hSlide', 3.6); if (!H.hPlat && part.q.plats.some((p) => p.x0 > s.x && p.x0 < s.x + 90)) return show('hPlat', 4); if (!H.hDraft && part.q.drafts.some((p) => p.x0 > s.x && p.x0 < s.x + 70)) return show('hDraft', 3.6); if (!H.hSpark && n.count.spark > 6) return show('hSpark', 3.8)
    if (!H.hSea && g.way.water(s.x + 20) && g.way.water(s.x + 90)) return show('hSea', 4.2) }
  pause() { this.g.pause(true) }
  pauseShow(v) { this.pauseE.classList.toggle('on', v); this.snd.hush(v); if (v) this.pauseE.firstChild.innerHTML = `<p class="big">${t('paused')}</p><div class="list"><button class="first" data-do="resume">${t('resume')}</button><label class="vol"><span>${t('volMusic')}</span><input type="range" min="0" max="1" step="0.05" value="${D.set.volMusic}" data-v="volMusic"></label><label class="vol"><span>${t('volSound')}</span><input type="range" min="0" max="1" step="0.05" value="${D.set.volSound}" data-v="volSound"></label><button data-do="finish">${t('finish')}</button></div>` }
  /** the phone's back button: one step back from wherever we are. false: there is nothing behind this */
  back() { if (document.getElementById('studio')) return true; if (this.shot.classList.contains('on')) { this.closeShot(); return true } if (this.panel.classList.contains('on')) { const b = this.panel.querySelector('header [data-do]'); if (b) b.click(); else this.leave(); return true } const m = this.g.mode; if (m === 'run') this.g.pause(true); else if (m === 'pause') this.g.pause(false); else if (m === 'ask') this.sleep(); else if (m === 'rest' && this.restE.classList.contains('on')) this.toStart(); else return false; return true }
  resume() { this.g.pause(false) }
  finish() { this.pauseE.classList.remove('on'); this.snd.hush(false); this.g.end() }
  toggle(k, b) { D.set[k] = !D.set[k]; save(); this.snd.set(D.set); if (this.g.mode === 'pause') this.pauseShow(true); else if (b) b.lastElementChild.textContent = t(D.set[k] ? 'on' : 'off') }

  // ---- once more -------------------------------------------------------------------------------------------------------
  price() { return 60 + 20 * Math.min(10, Math.floor(this.g.runT / 30)) }
  /** may this night go on for sparks? once, after a while, and never in the night of the day */
  mayAsk() { const g = this.g; return !g.daily && g.night.lives < 1 && g.runT > 15 && D.sparks + g.night.count.spark >= this.price() }
  askShow() { this.askE.firstChild.innerHTML = `<p class="big">${t('askT')}</p><div class="list"><button class="first" data-do="shine">${t('askY', { n: num(this.price()) })}</button><button data-do="sleep">${t('askN')}</button></div><i class="time"></i>`; this.askE.classList.add('on'); clearTimeout(this.askT); this.askT = setTimeout(() => this.sleep(), 5200) }
  shine() { clearTimeout(this.askT); if (this.g.mode !== 'ask') return; this.paid = (this.paid || 0) + this.price(); this.askE.classList.remove('on'); this.g.revive() }
  sleep() { clearTimeout(this.askT); if (this.g.mode !== 'ask') return; this.askE.classList.remove('on'); this.g.rest() }

  // ---- the end of a night -----------------------------------------------------------------------------------------
  result() {
    const g = this.g, n = g.now(), day = today(), was = D.best, rec = !g.daily && n.score > D.best && n.score > 0, before = rankOf(D.xp), paid = this.paid || 0; this.paid = 0; D.nights++; if (!g.daily) { D.reach = Math.max(D.reach, n.reach); D.bestKm = Math.max(D.bestKm, Math.round(n.km)) } if (rec) { D.best = n.score; D.bestX = g.night.s.x; D.bestFrom = g.first }
    const r = close(D, { ...n, reach: g.daily ? 0 : n.reach }); D.xp += n.score; const after = rankOf(D.xp), up = after.i > before.i ? (after.i - before.i) * 40 + after.i * 20 : 0
    // what each place has seen tonight
    const last = g.way.seg(g.night.s.x), passed = new Set(), made = {}; for (let k = 0; k <= last; k++) { const id = g.P(k).id, m = g.made(k); if (k < last) passed.add(id); made[id] = Math.max(made[id] || 0, m); D.places[id] = Math.max(D.places[id] || 0, m) } const snow = find(D, { passed, made, signs: g.signs })
    let won = 0; if (g.daily) { if (D.day.d !== day) D.day = { d: day, best: 0, tries: 0, won: false }; D.day.tries++; D.day.best = Math.max(D.day.best, n.score); if (!D.day.won && n.score >= dayNight(day).goal) { D.day.won = true; won = 150 } }
    const sum = n.spark + r.pay + up + snow.length * 30 + won; D.sparks = Math.max(0, D.sparks + sum - paid); save(); if (rec) this.send(n); if (g.daily) this.sendDay(n)
    const P = PLACES[g.q(last).p], got = [...(won ? [[t('dailyDone'), won]] : []), ...(up ? [[`${t('newRank')}: ${after.name}`, up]] : []), ...snow.map(([p, i]) => [`${PLACES.find((q) => q.id === p).name}: ${this.crystalText(p, i)}`, 30, SNOW(true)]), ...r.got.map((q) => [words(q, t, num), q.pay]), ...r.tails.map((q) => [`${t('newTail')}: ${t(q.k)}`, 0])]
    this.restE.firstChild.innerHTML = `<div class="soft">${g.daily ? t('daily') : t('asleep')}. ${P.name}, ${num(n.km, 1)} km</div><div class="score num">${num(n.score)}</div>${rec ? `<div class="rec">${t('record')}</div>` : g.daily ? `<div class="soft num">${t('today')}: ${num(D.day.best)}</div>` : was ? `<div class="soft num">${t('toBest', { n: num(was) })}</div>` : ''}<div class="earn">${STAR}<b>+${num(sum)}</b><span>${num(D.sparks)}</span></div><div class="xp"><span>${after.name}</span><i><i style="--a:${before.i === after.i ? before.part : 0};--b:${after.part}"></i></i></div>${got.length ? `<div class="got">${got.slice(0, 5).map(([w, v, ic]) => `<div><span>${ic || ''}${esc(w)}</span><em>${v ? STAR + num(v) : ''}</em></div>`).join('')}</div>` : ''}<div class="list"><button class="first" data-do="again">${g.daily && D.day.tries >= 3 ? t('home') : t('again')}</button><div class="row"><button data-do="room:foxes">${t('foxes')}</button><button data-do="postcard" hidden>${t('card')}</button><button data-do="toStart">${t('home')}</button></div></div>`
    this.restE.classList.add('on'); this.snd.hear(rec ? 'record' : 'count'); this.photos() }
  crystalText(p, i) { return i === 0 ? t('c_pass') : i === 1 ? t('c_' + p, { n: SIGN[p][1] }) : t('c_score', { n: num(MARK[p]) }) }
  /** the moments of this night, as postcards; the best one is offered to share */
  async photos() {
    const g = this.g, id = this.night_ = (this.night_ || 0) + 1, M = [...g.moments.values()].sort((a, b) => b.v - a.v), same = () => this.night_ === id && g.mode === 'rest'; this.cardC = null; await wait(900)
    for (const [i, m] of M.slice(0, 3).entries()) { if (!same()) return; const P = g.P(m.k), made = g.made(m.k); if (i && D.cards[P.id] && D.cards[P.id].s >= made) continue; let c; try { const p = await g.photo(m.k); if (!p) continue; c = await card(p, P, made) } catch (e) { console.warn('postcard', e); continue } if (!same()) return; if (!D.cards[P.id] || made >= D.cards[P.id].s) { D.cards[P.id] = { s: made, img: small(c) }; save() } if (!i) { this.cardC = c; this.cardP = P; const b = this.restE.querySelector('[data-do=postcard]'); if (b) b.hidden = false } await wait(350) } }
  postcard() { if (!this.cardC) return; this.cover(true); this.shot.innerHTML = `<img alt="" src="${this.cardC.toDataURL('image/jpeg', .92)}"><div class="in"><p>${t('cardMade', { p: this.cardP.name })}</p><div class="list"><button class="first" data-do="shareCard">${t('share')}</button><button data-do="closeShot">${t('back')}</button></div></div>`; this.shot.classList.add('on') }
  async shareCard(b) { const r = await share(this.cardC, this.cardP); if (b && r !== 'shared') b.textContent = t(r === 'hold' ? 'holdSave' : 'saved') }
  closeShot() { this.shot.classList.remove('on'); this.cover(false) }
  /** how the next night is made */
  nightOf() { const P = D.powers; return { tame: !D.nights, shield: (P.shield || 0) >= 5 ? 1 : 0, len: P } }
  async begin(first, run, o) { if (this.busy) return; this.busy = true; this.night_++; this.dark.classList.add('on'); await wait(560); this.restE.classList.remove('on'); this.panel.classList.remove('on'); this.cover(false); this.trying = null; await this.g.begin(first, { ...this.nightOf(), ...(o || {}) }); this.wear(); this.again_ = run; if (run) this.g.go(); else this.home(); await wait(120); this.dark.classList.remove('on'); this.busy = false }
  again() { const g = this.g; if (g.daily) return D.day.d === today() && D.day.tries >= 3 ? this.toStart() : this.runDay(); return this.begin(D.first, true) }
  runDay() { const q = dayNight(today()); return this.begin(q.first, true, { ...this.nightOf(), tame: false, shield: 0, len: {}, seed: q.seed, daily: true }) }
  toStart() { return this.begin(D.first, false) }

  // ---- rooms -----------------------------------------------------------------------------------------------------
  room(name) { this.in = name; if (name !== 'foxes' && this.trying) { this.trying = null; this.wear() } if (name === 'foxes' && this.g.mode !== 'title') return this.begin(D.first, false).then(() => this.room('foxes')); this.panel.classList.toggle('half', name === 'foxes'); this.g.st.lift = name === 'foxes' ? 1 : 0; this.cover(name !== 'foxes'); this.title.classList.toggle('on', name !== 'foxes'); this.panel.innerHTML = ''; this[name + 'R'](); this.panel.classList.add('on') }
  leave(to) { this.g.st.lift = 0; if (typeof to === 'string' && to) return this.room(to); this.cover(false); this.panel.classList.remove('on'); if (this.trying) { this.trying = null; this.wear() } if (this.g.mode === 'title') this.title.classList.add('on'); this.words() }
  page(title, body, to = '') { this.panel.innerHTML = `<header><button data-do="leave:${to}">${t('back')}</button><h1>${title}</h1></header><div class="roll">${body}</div>` }

  journeyR(sel = D.first) {
    const i = +sel; const pts = PLACES.map((p) => MAP[p.id]), line = (a) => a.map(([x, y], k) => `${k ? 'L' : 'M'}${x * 10} ${y * 15.59}`).join('')
    this.panel.innerHTML = `<div id="journey"><div class="map"><div><img src="./ui/map.webp" alt=""><svg viewBox="0 0 1000 1559" preserveAspectRatio="none" fill="none"><path d="${line(pts)}" stroke="rgba(242,244,245,.34)" stroke-width="2.2" stroke-dasharray="1 11" stroke-linecap="round"/><path d="${line(pts.slice(0, D.reach + 1))}" stroke="var(--tail)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/></svg>${PLACES.map((p, k) => `<button class="${k > D.reach ? 'far' : ''} ${k === i ? 'sel' : ''} ${{ senja: 'left', tromso: 'up', vidda: 'down', nordkapp: 'left' }[p.id] || ''}" style="left:${MAP[p.id][0]}%;top:${MAP[p.id][1]}%" data-do="look:${k}"><span>${p.name.toUpperCase()}${k <= D.reach ? `<em class="c3">${(D.crystals[p.id] || [0, 0, 0]).map((v) => SNOW(v)).join('')}</em>` : ''}</span></button>`).join('')}</div></div><div class="about"></div></div><header><button data-do="leave">${t('back')}</button><h1>${t('journey')}</h1></header>`
    this.look(i); const m = this.panel.querySelector('.map'), to = () => { m.scrollTop = MAP[PLACES[i].id][1] / 100 * m.firstChild.offsetHeight - m.offsetHeight * .5 }; to(); requestAnimationFrame(to) }
  look(k) { const i = +k, P = PLACES[i]; this.panel.querySelectorAll('.map button').forEach((b, q) => b.classList.toggle('sel', q === i)); const open = i <= D.reach; this.panel.querySelector('.about').innerHTML = `<b${P.name.length > 11 ? ' class="long"' : ''}>${P.name.toUpperCase()}</b><div class="soft">${where(P)}</div><p>${t('p_' + P.id)}</p>${open ? `<div class="c3l">${[0, 1, 2].map((i) => `<div class="${D.crystals[P.id]?.[i] ? 'on' : ''}">${SNOW(D.crystals[P.id]?.[i])}<span>${this.crystalText(P.id, i)}</span></div>`).join('')}</div>` : ''}${!open ? `<div class="no">${t('locked')}</div>` : i === D.first ? `<button class="first" data-do="leave">${t('here')}</button>` : `<button class="first" data-do="start:${i}">${t('from')}</button>`}` }
  start(i) { D.first = +i; save(); return this.begin(+i, false) }

  // foxes, tails, powers: chosen while the fox sits there and wears them
  foxesR(tab = this.tab || 'foxes') {
    this.tab = tab; const C = crystals(D), head = `<header><button data-do="leave">${t('back')}</button><div class="tabs">${['foxes', 'tails', 'powers'].map((k) => `<button class="${k === tab ? 'on' : ''}" data-do="foxesR:${k}">${t(k)}</button>`).join('')}</div><div class="purse">${STAR}<span>${num(D.sparks)}</span></div></header>`; let body = ''
    if (tab === 'foxes') { const on = this.trying || D.fox, f = FOXES.find((q) => q.id === on), own = D.foxes.includes(f.id), can = f.need ? C >= f.need : D.sparks >= f.cost; body = `<div class="pick">${FOXES.map((q) => `<button class="${q.id === on ? 'on' : ''} ${D.foxes.includes(q.id) ? '' : 'off'}" data-do="tryFox:${q.id}" aria-label="${t(q.k)}"><i style="background:linear-gradient(135deg,${paintOf(q.soul ? [.35, .95, .7] : q.base)} 55%,${paintOf(q.soul ? [.5, .4, 1] : q.pale)} 56%)"></i></button>`).join('')}</div><h2 class="name_">${t(f.k)}</h2><p>${t(f.k + 'B')}</p>${own ? (D.fox === f.id ? `<p class="done_">${t('worn')}</p>` : `<button class="first" data-do="wearFox:${f.id}">${t('wear')}</button>`) : f.need ? `<p class="soft">${t('crystalsOf', { a: C, b: f.need })}</p>${can ? `<button class="first" data-do="buyFox:${f.id}">${t('wear')}</button>` : ''}` : can ? `<button class="first" data-do="buyFox:${f.id}">${t('buy', { n: num(f.cost) })}</button>` : `<p class="soft">${STAR}${num(f.cost)}. ${t('lack', { n: num(f.cost - D.sparks) })}</p>`}` }
    else if (tab === 'tails') { const done = D.done.length; body = TAILS.map((q) => { const ok = done >= q.at; return `<button class="tail ${ok ? '' : 'off'}" ${ok ? `data-do="paint:${q.id}"` : ''}><canvas width="152" height="88" data-c="${q.css.join('|')}"></canvas><span>${t(q.k)}<small>${ok ? t(q.k + 'B') : t('opensAt', { n: q.at })}</small></span>${D.tail === q.id ? `<em>${t('worn')}</em>` : ''}</button>` }).join('') }
    else body = POWERS.map((p) => { const K = 'w' + p[0].toUpperCase() + p.slice(1), l = D.powers[p] || 0, c = POWER_COST[l]; return `<button class="item power" ${l < 5 && D.sparks >= c ? `data-do="raise:${p}"` : ''}><span class="p ${p}">${SIGNS[p]}</span><span>${t(K)}<small>${t(K + 'B')}</small><i class="lv">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</i></span><span class="num ${l < 5 && D.sparks >= c ? 'can' : ''}">${l < 5 ? STAR + num(c) : t('full')}</span></button>` }).join('')
    const y = this.panel.querySelector('.roll')?.scrollTop || 0; this.panel.innerHTML = `${head}<div class="roll">${body}</div>`; this.panel.querySelectorAll('.tail canvas').forEach(swatch); if (this.was === tab) this.panel.querySelector('.roll').scrollTop = y; this.was = tab }
  tryFox(id) { this.trying = id; this.wear(); this.foxesR() }
  wearFox(id) { D.fox = id; this.trying = null; save(); this.wear(); this.foxesR() }
  buyFox(id) { const f = FOXES.find((q) => q.id === id); if (D.foxes.includes(id)) return; if (f.need ? crystals(D) < f.need : D.sparks < f.cost) return; if (!f.need) D.sparks -= f.cost; D.foxes.push(id); this.snd.hear('gift'); this.wearFox(id) }
  raise(p) { const l = D.powers[p] || 0, c = POWER_COST[l]; if (l >= 5 || D.sparks < c) return; D.sparks -= c; D.powers[p] = l + 1; save(); this.snd.hear('gift'); this.foxesR() }

  // the night of the day
  dailyR() { const day = today(), q = dayNight(day), T = D.day.d === day ? D.day : { tries: 0, best: 0, won: false }, left = 3 - T.tries; this.page(t('daily'), `<div class="col"><p class="big">${new Intl.DateTimeFormat(loc(), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</p><p>${t('dailyB', { n: num(q.goal) })}</p><p class="soft">${PLACES[q.first].name}. ${T.best ? `${t('today')}: ${num(T.best)}. ` : ''}${T.won ? t('dailyDone') : left > 0 ? t('tries', { n: left }) : t('tomorrow')}</p>${left > 0 ? `<div class="list"><button class="first" data-do="runDay">${t('play')}</button></div>` : ''}<h2>${t('streak', { n: D.streak.n })}</h2><div class="days">${GIFT.map((g, i) => `<div class="${i < (D.streak.last === day || D.streak.last === today(-1) ? D.streak.n : 0) ? 'on' : ''}">${STAR}<span>${g}</span></div>`).join('')}</div></div>`) }

  notebookR() {
    const G = openGoals(D), done = D.done.length
    this.page(t('notebook'), `<div class="two"><section><h2>${t('tasks')}</h2>${G.length ? G.map((g) => { const a = goalAt(g, D), bar = g.how === 'sum' && g.n > 1; return `<div class="item"><span>${esc(words(g, t, num))}${bar ? `<i class="bar"><i style="transform:scaleX(${a / g.n})"></i></i>` : ''}</span><span class="num">${bar ? `${num(Math.floor(a))} / ${num(g.n)} &nbsp; ` : ''}${STAR}${g.pay}</span></div>` }).join('') : `<p>${t('allDone')}</p>`}<p class="soft num">${t('doneOf', { a: done, b: GOALS.length })}</p></section><section><h2>${rankOf(D.xp).name}</h2>${(() => { const R = rankOf(D.xp); return `<div class="item"><span>${R.left ? t('toRank', { r: R.next, n: num(R.left) }) : t('topRank')}<i class="bar"><i style="transform:scaleX(${R.part})"></i></i></span></div>` })()}<h2>${t('crystal')}</h2><div class="item"><span>${t('crystalsOf', { a: crystals(D), b: 24 })}<i class="bar"><i style="transform:scaleX(${crystals(D) / 24})"></i></i></span></div></section></div><h2>${t('cards')}</h2><div class="cards">${PLACES.map((p) => `<figure>${D.cards[p.id] ? `<img src="${D.cards[p.id].img}" alt="${p.name}">` : `<figcaption>${p.name.toUpperCase()}</figcaption>`}</figure>`).join('')}</div>`)
    }
  paint(id) { D.tail = id; save(); this.wear(); this.foxesR('tails') }

  settingsR() {
    const row = (k, v, d) => `<button class="item" data-do="${d}"><span>${t(k)}</span><span>${v}</span></button>`, yn = (k) => t(D.set[k] ? 'on' : 'off'), vol = (k) => `<label class="item vol"><span>${t(k)}</span><input type="range" min="0" max="1" step="0.05" value="${D.set[k]}" data-v="${k}"></label>`
    this.page(t('settings'), `<div class="two"><section>${vol('volMusic')}${vol('volSound')}${row('buzz', yn('buzz'), 'toggle:buzz')}${row('picture', t({ auto: 'qAuto', high: 'qHigh', light: 'qLight' }[D.set.picture]), 'picture')}${row('language', LANGS.find((l) => l[0] === lang())[1], 'room:language')}</section><section>${row('account', this.user ? esc(this.user.name) : '', 'room:account')}${row('aboutTitle', 'Norient', 'room:about')}${row('privacy', '', 'room:privacy')}${row('sources', '', 'room:sources')}</section></div>`) }
  /** a slider moves */
  slid(e) { const k = e.target.dataset?.v; if (!k) return; D.set[k] = +e.target.value; this.snd.set(D.set); clearTimeout(this.slideT); this.slideT = setTimeout(() => { save(); if (k === 'volSound') this.snd.tap() }, 160) }
  picture() { const q = ['auto', 'high', 'light']; D.set.picture = q[(q.indexOf(D.set.picture) + 1) % 3]; save(); this.on.picture(D.set.picture); this.settingsR() }
  languageR() { this.page(t('language'), `<div class="col">${LANGS.map(([id, n]) => `<button class="item" data-do="speak:${id}"><span>${n}</span><span>${id === lang() ? t('worn') : ''}</span></button>`).join('')}</div>`, 'settings') }
  speak(id) { D.set.lang = id; save(); setLang(id); this.words(); this.room('settings') }
  aboutR() { const h = (k, b) => `<h2>${k}</h2><p>${t(b)}</p>`; this.page(t('aboutTitle'), `<div class="about_"><section><img class="nlogo" src="./ui/norient.webp" alt="Norient Innovation and Development AS" width="664" height="200"><p class="big">${t('nTag')}</p><p>${t('nWho')}</p><div class="facts">${[['14', 'nN1'], ['30+', 'nN2'], ['15+', 'nN3']].map(([n, k]) => `<div><b>${n}</b><span>${t(k)}</span></div>`).join('')}</div>${h('Norient Studio', 'nStu')}</section><section>${h(t('nDoH'), 'nDo')}${h(t('nMisH'), 'nMis')}${h(t('nVisH'), 'nVis')}${h(t('nValH'), 'nVal')}${h('EUROLFIN', 'nEur')}<div class="list"><button class="first" data-do="visit">${t('aboutVisit')}</button><button data-do="write">${t('nWrite')}</button></div></section></div>`, 'settings') }
  write() { location.href = 'mailto:norientinndev@gmail.com?subject=POLARA' }
  visit() { window.open('https://norientinndev.com', '_blank', 'noopener') }
  privacyR() { let s = ''; for (let i = 1; i < 20 && t('privH' + i) !== 'privH' + i; i++) s += `<h2>${t('privH' + i)}</h2><p>${t('privB' + i)}</p>`; this.page(t('privacy'), `<div class="col"><p class="soft">${t('privUpdated')}</p>${s}</div>`, 'settings') }
  sourcesR() { this.page(t('sources'), `<div class="col"><p>${t('sourcesB')}</p>${[['Kartverket', 'Høydedata / elevation data © Kartverket, CC BY 4.0. Terrain Tiles: Mapzen, AWS Open Data'], ['d3-celestial', 'Stars and Milky Way, © 2015 Olaf Frohn, BSD 3-Clause'], ['Poly Haven, ambientCG', 'Snow, rock and water surfaces, CC0'], ['VSCO 2 CE, VCSL', 'Recorded instruments, Versilian Studios, CC0'], ['freesound.org', 'Snow, wind, sea, thunder, fireworks: lwdickens, chrscrwfrd18, klangfabrik, Adam_N, soundmary, monotraum, Carlvus, hybu and others, CC0'], ['three.js', '© three.js authors, MIT'], ['Schibsted Grotesk', '© The Schibsted Grotesk Project Authors, SIL Open Font License 1.1'], ['Six Caps', '© Vernon Adams, SIL Open Font License 1.1. Changed: Turkish capitals added']].map(([a, b]) => `<div class="item"><span>${a}<small>${b}</small></span></div>`).join('')}<p class="soft" style="margin-top:22px">POLARA 2, Norient Innovation and Development AS</p></div>`, 'settings') }

  // account
  accountR(mode) {
    if (this.user) return this.page(t('account'), `<div class="col"><p class="big">${esc(this.user.name)}</p><p class="soft">${esc(countryName(this.user.country, loc()))}</p><button class="item" data-do="logout"><span>${t('logout')}</span></button><button class="item" data-do="room:erase"><span>${t('delAccount')}</span></button></div>`, 'settings')
    const reg = mode !== 'login', c = COUNTRIES.map(([v]) => [v, countryName(v, loc())]).sort((a, b) => a[1].localeCompare(b[1], loc())), mine = (navigator.language || '').split('-')[1], pick = COUNTRIES.find((q) => q[1] === mine)?.[0] || 'Türkiye'
    this.page(t(reg ? 'signup' : 'login'), `<form><p>${t('why')}</p><div class="pair"><label>${t('username')}<input name="name" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="20" required></label><label>${t('password')}<input name="pass" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" minlength="6" required></label></div><div class="last">${reg ? `<label>${t('country')}<select name="country">${c.map(([v, n]) => `<option value="${esc(v)}" ${v === pick ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}<div><button type="submit">${t(reg ? 'signupBtn' : 'login')}</button><button type="button" class="alt" data-do="${reg ? 'toLogin' : 'room:account'}">${t(reg ? 'toLogin' : 'toReg')}</button></div></div><p class="err" role="alert"></p></form>`, 'settings')
    const f = this.panel.querySelector('form'), err = (k) => { f.querySelector('.err').textContent = k ? t(k) : '' }
    f.onsubmit = async (e) => { e.preventDefault(); const name = f.name.value.trim(), pass = f.pass.value; if (name.length < 3) return err('errShortName'); if (!/^[a-zA-Z0-9_-]{3,20}$/.test(name)) return err('errUserFormat'); if (pass.length < 6) return err('errShortPass'); f.querySelector('.err').textContent = t('loadingW'); try { const o = await import('../online.js'); this.user = reg ? await o.register(name, pass, f.country.value, 0) : await o.login(name, pass); D.signed = true; save(); if (D.best) this.send({ score: D.best, km: D.bestKm, reach: D.reach }); this.accountR() } catch (x) { err(x?.key || 'errNet') } } }
  toLogin() { this.accountR('login') }
  async logout() { const o = await import('../online.js'); await o.logout(); this.user = null; D.signed = false; save(); this.accountR() }
  eraseR() { this.page(t('delAccount'), `<div class="col"><p>${t('delConfirm')}</p><div class="list"><button data-do="erase">${t('yes')}</button><button data-do="room:account">${t('no')}</button></div><p class="err soft"></p></div>`, 'account') }
  async erase() { const e = this.panel.querySelector('.err'); e.textContent = t('loadingW'); try { const o = await import('../online.js'); await o.deleteAccount(); this.user = null; D.signed = false; save(); this.room('account') } catch { e.textContent = t('errNet') } }
  async restore() { let old = false; try { old = !!localStorage.getItem('aurora_user') } catch { /* closed */ } if (!D.signed && !old) return; try { const o = await import('../online.js'); this.user = await o.restoreSession(); if (this.user) { D.signed = true; save(); if (D.best > D.sent) this.send({ score: D.best, km: D.bestKm, reach: D.reach }) } } catch { /* no net: later */ } }
  async sendDay(n) { if (!this.user) return; try { const o = await import('../online.js'); await o.submitDay(Math.round(n.score), today().replace(/-/g, '')) } catch { /* only today mattered */ } }
  async send(n) { if (!this.user || n.score <= D.sent) return; try { const o = await import('../online.js'); await o.submitNight(Math.round(n.score), Math.round(n.km), n.reach); D.sent = n.score; save() } catch { /* stays for the next time */ } }

  // rankings
  async boardR(tab = 'players') {
    this.page(t('board'), `<div class="col"><div class="tabs"><button class="${tab === 'players' ? 'on' : ''}" data-do="boardR:players">${t('players')}</button><button class="${tab === 'day' ? 'on' : ''}" data-do="boardR:day">${t('today')}</button><button class="${tab === 'lands' ? 'on' : ''}" data-do="boardR:lands">${t('countries')}</button></div><div class="rows"><p class="soft">${t('loadingW')}</p></div>${this.user ? '' : `<p><button data-do="room:account" style="padding:10px 0;font-weight:600">${t('joinBoard')}</button></p>`}</div>`); const rows = this.panel.querySelector('.rows'), L = loc()
    try { const o = await import('../online.js'), late = new Promise((_, no) => setTimeout(() => no(new Error('late')), 12000)), R = await Promise.race([tab === 'lands' ? o.fetchLands() : tab === 'day' ? o.fetchDay(today().replace(/-/g, '')) : o.fetchNights(), late]); if (!rows.isConnected) return
      rows.innerHTML = R.length ? R.map((r, i) => tab === 'lands' ? `<div class="rank num"><span>${i + 1}</span><span>${esc(countryName(r.country, L))}</span><span>${num(r.s)}</span></div>` : `<div class="rank num ${this.user && this.user.uid === r.uid ? 'me' : ''}"><span>${i + 1}</span><span>${esc(r.name)}<small>${esc(countryName(r.country, L))}</small></span><span>${num(r.s)}</span></div>`).join('') : `<p>${t('boardEmpty')}</p>` } catch { if (rows.isConnected) rows.innerHTML = `<p>${t('boardOff')}</p>` } }
}
/** a small piece of sky in the colours of a tail */
function swatch(c) {
  const g = c.getContext('2d'), [a, b, d] = c.dataset.c.split('|'), W = c.width, H = c.height; g.globalCompositeOperation = 'lighter'; const n = (x) => { const i = Math.floor(x), f = x - i, h = (q) => { const s = Math.sin(q * 127.1) * 43758.5; return s - Math.floor(s) }, u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u }
  for (let x = 0; x < W; x++) { const u = x / W, y = H * (.80 - .28 * Math.sin(u * 2.6 + .3) + .06 * Math.sin(u * 9)), r = .25 + .75 * n(x * .16) * (.5 + .7 * n(x * .5)), h = H * (.35 + .5 * n(x * .05)); const q = g.createLinearGradient(0, y + 5, 0, y - h); q.addColorStop(0, 'transparent'); q.addColorStop(.12, a); q.addColorStop(.5, b); q.addColorStop(1, 'transparent'); g.globalAlpha = r * Math.min(1, Math.min(u, 1 - u) * 6); g.fillStyle = d && u > .6 ? q : q; g.fillRect(x, y - h, 1.2, h + 5) } }
const paintOf = (c) => `rgb(${c.map((v) => Math.round(255 * Math.min(1, (v * 1.5) ** .4545)))})`
/** the signs of the powers, as in the pearls */
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, SIGNS = {
  magnet: svg('<path d="M6 12V11a6 6 0 0112 0v1M6 15v4M18 15v4"/>'), shield: svg('<path class="f" d="M15.500 3.500a9 9 0 100 17 10.500 10.500 0 010-17z"/>'), comet: svg('<circle class="f" cx="16.500" cy="7.500" r="3.500"/><path d="M13.500 10.500L4 20M12 7.500L3.500 14M16.500 12L11 20.500"/>'), slow: svg('<path d="M7 4h10L7 20h10z"/>'), double: svg('<path d="M4 8l7 8M11 8l-7 8M14 10a3 3 0 116 0c0 2.500-6 3.500-6 6h6"/>') }
