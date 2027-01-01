// The words on the night, and the quiet rooms beside it: journey, notebook, rankings, settings, account.
import './ui.css'
import * as T from 'three'
import { PLACES, TAILS } from '../journey.js'
import { GOALS, open as openGoals, at as goalAt, words, close } from '../goals.js'
import { D, save } from '../store.js'
import { t, num, loc, lang, setLang, LANGS } from './text.js'
import { card, small, share, where } from './card.js'
import { COUNTRIES, countryName } from './countries.js'

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const el = (id, html, cls = 'fade') => { const e = document.createElement('div'); e.id = id; e.className = cls; e.innerHTML = html; return e }
const css = (a) => { const m = Math.max(...a), q = a.map((v) => Math.round(255 * (.34 + .66 * (v / m) ** .5))); return `rgb(${q})` }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const MAP = { reine: [9.38, 90.49], trollfjord: [20.33, 86.08], senja: [33.53, 74.59], tromso: [43.55, 72.65], lyngen: [51.31, 72.40], vidda: [75.38, 76.01], nordkapp: [82.98, 55.59], svalbard: [40.92, 32.17] }     // from tools/map.py, in percent

export class UI {
  constructor(root, game, sound, on) {
    this.root = root; this.g = game; this.snd = sound; this.on = on; this.covered = false; this.user = null; this.v = new T.Vector3(); this.say = { now: null, until: 0, next: 0 }
    const logo = '<div class="name"><img class="rays" src="./ui/rays.webp" alt=""><img src="./ui/name.webp" alt="POLARA"></div>'
    root.append(
      this.title = el('title', `${logo}<div class="go"><b></b><span class="num"></span></div><div class="where"></div><nav class="menu"></nav>`), this.hud = el('hud', '<div class="score num"><span>0</span><i></i></div><div class="light"><i></i></div><button class="stop" data-do="pause"></button><div class="dim"></div><div class="plus"></div><div class="hint fade"></div>'),
      this.place = el('place', '<div><b></b><span></span></div>'), this.story = el('story', '<p></p>'), this.pauseE = el('pause', '<div></div>', 'fade veil'), this.restE = el('rest', '<div class="in"></div>'), this.panel = el('panel', '', 'fade panel'), this.shot = el('shot', '', 'fade'), this.dark = el('dark', '', ''))
    const q = (e, s) => e.querySelector(s); this.$ = { score: q(this.hud, '.score span'), chain: q(this.hud, '.score i'), light: q(this.hud, '.light i'), hint: q(this.hud, '.hint'), plus: q(this.hud, '.plus'), dim: q(this.hud, '.dim') }; this.last = { score: -1, chain: -1, light: -1, low: false, dim: -1 }
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (!b) return; this.snd.tap(); const [f, ...a] = b.dataset.do.split(':'); this[f]?.(...a, b) })
    this.wear(); this.words() }

  cover(v) { this.covered = v; this.root.classList.toggle('covered', v) }

  // ---- title -----------------------------------------------------------------------------------------------------
  words() { const P = PLACES[this.g.first ?? D.first]; this.title.querySelector('.go b').textContent = t('tap'); this.title.querySelector('.go span').textContent = D.best ? t('toBest', { n: num(D.best) }) : ''; this.title.querySelector('.where').innerHTML = `<b>${P.name}</b>${where(P)}`; this.title.querySelector('.menu').innerHTML = [['journey', 'journey'], ['notebook', 'notebook'], ['board', 'board'], ['settings', 'settings']].map(([k, f]) => `<button data-do="room:${f}">${t(k)}</button>`).join(''); this.hud.querySelector('.stop').setAttribute('aria-label', t('paused')) }
  home() { this.words(); this.mode = 'title'; this.title.classList.add('on'); this.hud.classList.remove('on') }
  /** the finger touches the night */
  press(d) {
    const g = this.g; if (!d) return g.press(false); if (this.covered || this.busy) return
    if (g.mode === 'title') { if (!D.story && !this.telling) return this.tellStory(); if (this.telling) { if (performance.now() - this.telling < 1500) return; this.telling = 0; D.story = true; save(); this.story.classList.remove('on') } this.title.classList.remove('on') }
    g.press(true) }
  tellStory() { this.telling = performance.now(); this.title.classList.remove('on'); const p = this.story.firstChild; p.innerHTML = [1, 2, 3].map((i) => `<span>${t('story' + i)}</span>`).join(''); this.story.classList.add('on'); [200, 2300, 5400].forEach((ms, i) => setTimeout(() => p.children[i]?.classList.add('on'), ms)) }
  /** the colour of words that shine is the colour of the tail */
  wear() { const q = TAILS.find((x) => x.id === D.tail) || TAILS[0]; this.g.st.tail = q.a; const P = PLACES[this.g.first ?? D.first] || PLACES[0]; document.documentElement.style.setProperty('--tail', css(q.a ? q.a[0] : P.a[0])) }

  // ---- the run ---------------------------------------------------------------------------------------------------
  tell(k, e, n) {
    if (k === 'run') { this.title.classList.remove('on'); this.hud.classList.add('on'); this.$.hint.classList.remove('on'); Object.assign(this.last, { score: -1, chain: -1 }); this.say = { now: null, until: 0, next: 0, held: 0, free: 0, lands: 0 }; if (this.again_) this.showPlace(0); else setTimeout(() => this.showPlace(0), 900) }
    else if (k === 'pause') this.pauseShow(e)
    else if (k === 'rest') { this.hud.classList.remove('on'); this.place.classList.remove('on'); this.resting = true }
    else if (k === 'place' && e[1] > 0) { this.showPlace(e[1]); D.reach = Math.max(D.reach, this.g.now().reach); save() }
    else if (k === 'arc' || (k === 'land' && e[3] === 2 && e[4] > .7)) this.float('×' + n.chain)
    else if (k === 'land') { this.say.lands++; if (e[3] === 0) this.say.hard = true } }
  showPlace(k) { const P = this.g.P(k); const b = this.place.querySelector('b'); b.textContent = P.name.toUpperCase(); b.className = P.name.length > 11 ? 'long' : ''; this.place.querySelector('span').textContent = where(P); this.place.classList.add('on'); clearTimeout(this.placeT); this.placeT = setTimeout(() => this.place.classList.remove('on'), 3600); if (D.tail === 'own') document.documentElement.style.setProperty('--tail', css(P.a[0])) }
  float(text) { const s = this.g.night.s, c = this.g.st.cam, v = this.v.set(s.x + 1.6, s.y + 2.4, 0).project(c), e = this.$.plus; e.textContent = text; e.style.transform = `translate(${((v.x + 1) / 2 * innerWidth) | 0}px,${((1 - v.y) / 2 * innerHeight) | 0}px)`; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go') }
  frame(dt) {
    const g = this.g, n = g.night, L = this.last; if (g.mode === 'run') {
      const sc = Math.round(n.score / 5) * 5; if (sc !== L.score) { this.$.score.textContent = num(sc); L.score = sc } if (n.chain !== L.chain) { const c = this.$.chain; c.textContent = n.chain > 1 ? '×' + n.chain : ''; c.classList.remove('up'); if (n.chain > L.chain && L.chain > 0) { void c.offsetWidth; c.classList.add('up') } L.chain = n.chain }
      const l = Math.round(n.light * 200) / 200; if (l !== L.light) { this.$.light.style.transform = `scaleX(${l})`; L.light = l } const low = n.light < .26; if (low !== L.low) { this.hud.classList.toggle('low', low); L.low = low } const dim = Math.round(Math.max(0, 1 - n.light / .34) * 20) / 20; if (dim !== L.dim) { this.$.dim.style.opacity = dim * .9; L.dim = dim }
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
    if (!H.hSea && g.way.water(s.x + 20) && g.way.water(s.x + 90)) return show('hSea', 4.2) }
  pause() { this.g.pause(true) }
  pauseShow(v) { this.pauseE.classList.toggle('on', v); this.snd.hush(v); if (v) this.pauseE.firstChild.innerHTML = `<p class="big">${t('paused')}</p><div class="list"><button class="first" data-do="resume">${t('resume')}</button><button data-do="toggle:music">${t('music')}: ${t(D.set.music ? 'on' : 'off')}</button><button data-do="toggle:sound">${t('sounds')}: ${t(D.set.sound ? 'on' : 'off')}</button><button data-do="finish">${t('finish')}</button></div>` }
  resume() { this.g.pause(false) }
  finish() { this.pauseE.classList.remove('on'); this.snd.hush(false); this.g.end() }
  toggle(k, b) { D.set[k] = !D.set[k]; save(); this.snd.set(D.set); if (this.g.mode === 'pause') this.pauseShow(true); else if (b) b.lastElementChild.textContent = t(D.set[k] ? 'on' : 'off') }

  // ---- the end of a night -----------------------------------------------------------------------------------------
  result() {
    const g = this.g, n = g.now(), rec = n.score > D.best && n.score > 0, was = D.best, r = close(D, n); D.nights++; D.best = Math.max(D.best, n.score); D.bestKm = Math.max(D.bestKm, Math.round(n.km)); D.reach = Math.max(D.reach, n.reach)
    for (const k of g.marks.keys()) { if (k > g.way.seg(g.night.s.x)) continue; const id = g.P(k).id, m = g.made(k); D.places[id] = Math.max(D.places[id] || 0, m) } save(); if (rec) this.send(n)
    const P = PLACES[n.reach], facts = [[n.halo, 'halosN'], [n.arc, 'arcsN'], [n.clean, 'softN']].filter((q) => q[0]).map(([v, k]) => `${num(v)} ${t(k)}`).join(', ')
    this.restE.firstChild.innerHTML = `<div class="soft">${t('asleep')}. ${P.name}, ${num(n.km, 1)} km</div><div class="score num">${num(n.score)}</div>${rec ? `<div class="rec">${t('record')}</div>` : was ? `<div class="soft num">${t('toBest', { n: num(was) })}</div>` : ''}<p class="facts num">${facts}</p>${r.got.length || r.tails.length ? `<div class="got">${r.got.map((q) => `<div><span>${esc(words(q, t, num))}</span><em>${t('taskDone')}</em></div>`).join('')}${r.tails.map((q) => `<div><span>${t('newTail')}</span><em>${t(q.k)}</em></div>`).join('')}</div>` : ''}<div class="list"><button class="first" data-do="again">${t('again')}</button><div class="row"><button data-do="postcard" hidden>${t('card')}</button><button data-do="toStart">${t('home')}</button></div></div>`
    this.restE.classList.add('on'); this.photos() }
  /** the moments of this night, as postcards; the best one is offered to share */
  async photos() {
    const g = this.g, id = this.night_ = (this.night_ || 0) + 1, M = [...g.moments.values()].sort((a, b) => b.v - a.v), same = () => this.night_ === id && g.mode === 'rest'; this.cardC = null; await wait(900)
    for (const [i, m] of M.slice(0, 3).entries()) { if (!same()) return; const P = g.P(m.k), made = g.made(m.k); if (i && D.cards[P.id] && D.cards[P.id].s >= made) continue; let c; try { const p = await g.photo(m.k); if (!p) continue; c = await card(p, P, made) } catch (e) { console.warn('postcard', e); continue } if (!same()) return; if (!D.cards[P.id] || made >= D.cards[P.id].s) { D.cards[P.id] = { s: made, img: small(c) }; save() } if (!i) { this.cardC = c; this.cardP = P; const b = this.restE.querySelector('[data-do=postcard]'); if (b) b.hidden = false } await wait(350) } }
  postcard() { if (!this.cardC) return; this.cover(true); this.shot.innerHTML = `<img alt="" src="${this.cardC.toDataURL('image/jpeg', .92)}"><div class="in"><p>${t('cardMade', { p: this.cardP.name })}</p><div class="list"><button class="first" data-do="shareCard">${t('share')}</button><button data-do="closeShot">${t('back')}</button></div></div>`; this.shot.classList.add('on') }
  async shareCard(b) { const r = await share(this.cardC, this.cardP); if (b && r !== 'shared') b.textContent = t(r === 'hold' ? 'holdSave' : 'saved') }
  closeShot() { this.shot.classList.remove('on'); this.cover(false) }
  /** how the next night is made */
  nightOf() { return { tame: !D.nights } }
  async begin(first, run) { if (this.busy) return; this.busy = true; this.night_++; this.dark.classList.add('on'); await wait(560); this.restE.classList.remove('on'); this.panel.classList.remove('on'); this.cover(false); await this.g.begin(first, this.nightOf()); this.wear(); this.again_ = run; if (run) this.g.go(); else this.home(); await wait(120); this.dark.classList.remove('on'); this.busy = false }
  again() { return this.begin(D.first, true) }
  toStart() { return this.begin(D.first, false) }

  // ---- rooms -----------------------------------------------------------------------------------------------------
  room(name) { this.in = name; this.cover(true); this.panel.innerHTML = ''; this[name + 'R'](); this.panel.classList.add('on') }
  leave(to) { if (typeof to === 'string' && to) return this.room(to); this.cover(false); this.panel.classList.remove('on'); this.words() }
  page(title, body, to = '') { this.panel.innerHTML = `<header><button data-do="leave:${to}">${t('back')}</button><h1>${title}</h1></header><div class="roll">${body}</div>` }

  journeyR(sel = D.first) {
    const i = +sel; const pts = PLACES.map((p) => MAP[p.id]), line = (a) => a.map(([x, y], k) => `${k ? 'L' : 'M'}${x * 10} ${y * 15.59}`).join('')
    this.panel.innerHTML = `<div id="journey"><div class="map"><div><img src="./ui/map.webp" alt=""><svg viewBox="0 0 1000 1559" preserveAspectRatio="none" fill="none"><path d="${line(pts)}" stroke="rgba(242,244,245,.34)" stroke-width="2.2" stroke-dasharray="1 11" stroke-linecap="round"/><path d="${line(pts.slice(0, D.reach + 1))}" stroke="var(--tail)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/></svg>${PLACES.map((p, k) => `<button class="${k > D.reach ? 'far' : ''} ${k === i ? 'sel' : ''} ${{ senja: 'left', tromso: 'up', vidda: 'down', nordkapp: 'left' }[p.id] || ''}" style="left:${MAP[p.id][0]}%;top:${MAP[p.id][1]}%" data-do="look:${k}"><span>${p.name.toUpperCase()}</span></button>`).join('')}</div></div><div class="about"></div></div><header><button data-do="leave">${t('back')}</button><h1>${t('journey')}</h1></header>`
    this.look(i); const m = this.panel.querySelector('.map'), to = () => { m.scrollTop = MAP[PLACES[i].id][1] / 100 * m.firstChild.offsetHeight - m.offsetHeight * .5 }; to(); requestAnimationFrame(to) }
  look(k) { const i = +k, P = PLACES[i]; this.panel.querySelectorAll('.map button').forEach((b, q) => b.classList.toggle('sel', q === i)); const open = i <= D.reach; this.panel.querySelector('.about').innerHTML = `<b${P.name.length > 11 ? ' class="long"' : ''}>${P.name.toUpperCase()}</b><div class="soft">${where(P)}</div><p>${t('p_' + P.id)}</p>${D.places[P.id] ? `<div class="soft num">${t('bestHere')}: ${num(D.places[P.id])}</div>` : ''}${!open ? `<div class="no">${t('locked')}</div>` : i === D.first ? `<button class="first" data-do="leave">${t('here')}</button>` : `<button class="first" data-do="start:${i}">${t('from')}</button>`}` }
  start(i) { D.first = +i; save(); return this.begin(+i, false) }

  notebookR() {
    const G = openGoals(D), done = D.done.length
    this.page(t('notebook'), `<div class="two"><section><h2>${t('tasks')}</h2>${G.length ? G.map((g) => { const a = goalAt(g, D), bar = g.how === 'sum' && g.n > 1; return `<div class="item"><span>${esc(words(g, t, num))}${bar ? `<i class="bar"><i style="transform:scaleX(${a / g.n})"></i></i>` : ''}</span><span class="num">${bar ? `${num(Math.floor(a))} / ${num(g.n)}` : ''}</span></div>` }).join('') : `<p>${t('allDone')}</p>`}<p class="soft num">${t('doneOf', { a: done, b: GOALS.length })}</p></section><section><h2>${t('tail')}</h2>${TAILS.map((q) => { const ok = done >= q.at; return `<button class="tail ${ok ? '' : 'off'}" ${ok ? `data-do="paint:${q.id}"` : ''}><canvas width="152" height="88" data-c="${q.css.join('|')}"></canvas><span>${t(q.k)}<small>${ok ? t(q.k + 'B') : t('opensAt', { n: q.at })}</small></span>${D.tail === q.id ? `<em>${t('worn')}</em>` : ''}</button>` }).join('')}</section></div><h2>${t('cards')}</h2><div class="cards">${PLACES.map((p) => `<figure>${D.cards[p.id] ? `<img src="${D.cards[p.id].img}" alt="${p.name}">` : `<figcaption>${p.name.toUpperCase()}</figcaption>`}</figure>`).join('')}</div>`)
    this.panel.querySelectorAll('.tail canvas').forEach(swatch) }
  paint(id) { D.tail = id; save(); this.wear(); const y = this.panel.querySelector('.roll').scrollTop; this.notebookR(); this.panel.querySelector('.roll').scrollTop = y }

  settingsR() {
    const row = (k, v, d) => `<button class="item" data-do="${d}"><span>${t(k)}</span><span>${v}</span></button>`, yn = (k) => t(D.set[k] ? 'on' : 'off')
    this.page(t('settings'), `<div class="two"><section>${row('music', yn('music'), 'toggle:music')}${row('sounds', yn('sound'), 'toggle:sound')}${row('buzz', yn('buzz'), 'toggle:buzz')}${row('picture', t({ auto: 'qAuto', high: 'qHigh', light: 'qLight' }[D.set.picture]), 'picture')}${row('language', LANGS.find((l) => l[0] === lang())[1], 'room:language')}</section><section>${row('account', this.user ? esc(this.user.name) : '', 'room:account')}${row('aboutTitle', 'Norient', 'room:about')}${row('privacy', '', 'room:privacy')}${row('sources', '', 'room:sources')}</section></div>`) }
  picture() { const q = ['auto', 'high', 'light']; D.set.picture = q[(q.indexOf(D.set.picture) + 1) % 3]; save(); this.on.picture(D.set.picture); this.settingsR() }
  languageR() { this.page(t('language'), `<div class="col">${LANGS.map(([id, n]) => `<button class="item" data-do="speak:${id}"><span>${n}</span><span>${id === lang() ? t('worn') : ''}</span></button>`).join('')}</div>`, 'settings') }
  speak(id) { D.set.lang = id; save(); setLang(id); this.words(); this.room('settings') }
  aboutR() { const s = [['aboutWhoH', 'aboutWhoB'], ['aboutMissionH', 'aboutMissionB'], ['aboutStudioH', 'aboutStudioB'], ['aboutAp1h', 'aboutAp1b'], ['aboutAp2h', 'aboutAp2b'], ['aboutAp3h', 'aboutAp3b'], ['aboutAp4h', 'aboutAp4b']]; this.page(t('aboutTitle'), `<div class="col"><p class="soft">${t('aboutSub')}</p>${s.map(([a, b]) => `<h2>${t(a)}</h2><p>${t(b)}</p>`).join('')}<p><button data-do="visit"><u>${t('aboutVisit')}</u></button></p></div>`, 'settings') }
  visit() { window.open('https://norientinndev.com', '_blank', 'noopener') }
  privacyR() { let s = ''; for (let i = 1; i < 20 && t('privH' + i) !== 'privH' + i; i++) s += `<h2>${t('privH' + i)}</h2><p>${t('privB' + i)}</p>`; this.page(t('privacy'), `<div class="col"><p class="soft">${t('privUpdated')}</p>${s}</div>`, 'settings') }
  sourcesR() { this.page(t('sources'), `<div class="col"><p>${t('sourcesB')}</p>${[['Kartverket', 'Høydedata / elevation data © Kartverket, CC BY 4.0. Terrain Tiles: Mapzen, AWS Open Data'], ['d3-celestial', 'Stars and Milky Way, © 2015 Olaf Frohn, BSD 3-Clause'], ['Poly Haven, ambientCG', 'Snow, rock and water surfaces, CC0'], ['three.js', '© three.js authors, MIT'], ['Schibsted Grotesk', '© The Schibsted Grotesk Project Authors, SIL Open Font License 1.1'], ['Six Caps', '© Vernon Adams, SIL Open Font License 1.1']].map(([a, b]) => `<div class="item"><span>${a}<small>${b}</small></span></div>`).join('')}<p class="soft" style="margin-top:22px">POLARA 2, Norient Innovation and Development AS</p></div>`, 'settings') }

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
  async send(n) { if (!this.user || n.score <= D.sent) return; try { const o = await import('../online.js'); await o.submitNight(Math.round(n.score), Math.round(n.km), n.reach); D.sent = n.score; save() } catch { /* stays for the next time */ } }

  // rankings
  async boardR(tab = 'players') {
    this.page(t('board'), `<div class="col"><div class="tabs"><button class="${tab === 'players' ? 'on' : ''}" data-do="boardR:players">${t('players')}</button><button class="${tab === 'lands' ? 'on' : ''}" data-do="boardR:lands">${t('countries')}</button></div><div class="rows"><p class="soft">${t('loadingW')}</p></div>${this.user ? '' : `<p><button data-do="room:account" style="padding:10px 0;font-weight:600">${t('joinBoard')}</button></p>`}</div>`); const rows = this.panel.querySelector('.rows'), L = loc()
    try { const o = await import('../online.js'), late = new Promise((_, no) => setTimeout(() => no(new Error('late')), 12000)), R = await Promise.race([tab === 'lands' ? o.fetchLands() : o.fetchNights(), late]); if (!rows.isConnected) return
      rows.innerHTML = R.length ? R.map((r, i) => tab === 'lands' ? `<div class="rank num"><span>${i + 1}</span><span>${esc(countryName(r.country, L))}</span><span>${num(r.s)}</span></div>` : `<div class="rank num ${this.user && this.user.uid === r.uid ? 'me' : ''}"><span>${i + 1}</span><span>${esc(r.name)}<small>${esc(countryName(r.country, L))}</small></span><span>${num(r.s)}</span></div>`).join('') : `<p>${t('boardEmpty')}</p>` } catch { if (rows.isConnected) rows.innerHTML = `<p>${t('boardOff')}</p>` } }
}
/** a small piece of sky in the colours of a tail */
function swatch(c) {
  const g = c.getContext('2d'), [a, b, d] = c.dataset.c.split('|'), W = c.width, H = c.height; g.globalCompositeOperation = 'lighter'; const n = (x) => { const i = Math.floor(x), f = x - i, h = (q) => { const s = Math.sin(q * 127.1) * 43758.5; return s - Math.floor(s) }, u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u }
  for (let x = 0; x < W; x++) { const u = x / W, y = H * (.80 - .28 * Math.sin(u * 2.6 + .3) + .06 * Math.sin(u * 9)), r = .25 + .75 * n(x * .16) * (.5 + .7 * n(x * .5)), h = H * (.35 + .5 * n(x * .05)); const q = g.createLinearGradient(0, y + 5, 0, y - h); q.addColorStop(0, 'transparent'); q.addColorStop(.12, a); q.addColorStop(.5, b); q.addColorStop(1, 'transparent'); g.globalAlpha = r * Math.min(1, Math.min(u, 1 - u) * 6); g.fillStyle = d && u > .6 ? q : q; g.fillRect(x, y - h, 1.2, h + 5) } }
