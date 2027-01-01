// What stays from night to night. Kept apart from the first POLARA, whose data (aurora_*) is left as it is.
const KEY = 'polara2'
const fresh = () => ({ v: 2, map: 10, best: 0, bestKm: 0, nights: 0, reach: 0, first: 0, tail: 'own', done: [], sum: {}, top: {}, places: {}, cards: {}, hints: {}, story: false, sent: 0,
  sparks: 0, fox: 'red', foxes: ['red'], xp: 0, powers: {}, crystals: {}, day: { d: '', best: 0, tries: 0, won: false }, streak: { last: '', n: 0 }, set: { music: true, sound: true, volMusic: .5, volSound: .9, buzz: true, picture: 'auto', lang: '' } })
/** the day as players live it, not as Greenwich does */
export const today = (o = 0) => { const d = new Date(Date.now() + o * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v === 2) { if (!d.map) { const to = [0, 1, 3, 4, 5, 7, 8, 9]; d.reach = to[d.reach] ?? 0; d.first = to[d.first] ?? 0; d.map = 10 } const f = fresh();      // two places came in between
       return { ...f, ...d, set: { ...f.set, ...d.set } } } } catch { /* a broken or closed store: start fresh */ } return fresh() }
export const D = read()
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)) } catch { D.cards = Object.fromEntries(Object.entries(D.cards).slice(-3)); try { localStorage.setItem(KEY, JSON.stringify(D)) } catch { /* no room at all: the game goes on */ } } }
export const firstLang = () => { if (D.set.lang) return D.set.lang; let old = ''; try { old = (localStorage.getItem('aurora_lang') || '').replace(/"/g, '') } catch { /* closed */ } const ok = ['tr', 'en', 'no', 'fr', 'es', 'it']; if (ok.includes(old)) return old; for (const l of navigator.languages || [navigator.language || 'en']) { const s = l.slice(0, 2).toLowerCase(); if (ok.includes(s)) return s; if (s === 'nb' || s === 'nn') return 'no' } return 'en' }
