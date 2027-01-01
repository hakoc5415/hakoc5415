// Starts the game, keeps its clock, and keeps it smooth: the picture gets a little coarser before it ever gets slow.
import { Game } from './game.js'
import { UI } from './ui/ui.js'
import { Sound } from './sound.js'
import { U } from './world/glsl.js'
import { FOXES, PLACES } from './journey.js'
import { D, firstLang, save } from './store.js'
import { setLang, t } from './ui/text.js'
import { phone } from './ui/card.js'

const canvas = document.getElementById('c'), root = document.getElementById('ui'), load = document.getElementById('load')
setLang(firstLang()); D.first = Math.min(D.first, D.reach)
const progress = (p) => load.style.setProperty('--p', Math.round(p * 100) + '%')

// The picture. Words and edges are always as sharp as the screen; only the scene behind them is drawn a little coarser when a phone needs it.
// What a phone can do is remembered for the next night.
const FINE = [1, .88, .78, .69, .61, .54]; let game
const size = () => { const how = D.set.picture, full = how === 'high' ? 2.6 : how === 'light' ? 1.5 : 2, most = Math.sqrt((how === 'high' ? 3.7e6 : how === 'light' ? 1.1e6 : 2.1e6) / (innerWidth * innerHeight)), k = how === 'auto' ? D.step || 0 : how === 'light' ? 2 : 0; game.st.detail(how === 'light' || k > 2 ? 1 : 0); game.st.size(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, full, most), FINE[k], k > 3 || how === 'light' ? 2 : 4) }
/** The clock of the picture. A screen shows its pictures at even distances, the browser reports them a little unevenly: what is a whole
 *  number of pictures is taken as exactly that, and the small rest is made up for over the next ones. */
const clock = () => { const L = []; let beat = 1 / 60, owe = 0; return (real) => { L.push(real); if (L.length > 31) L.shift(); if (L.length > 8) { const q = [...L].sort((a, b) => a - b)[L.length >> 1]; beat += (q - beat) * .2 } if (real > .1) { owe = 0; return .05 } const n = Math.max(1, Math.round(real / beat)); if (Math.abs(real - n * beat) > .3 * beat) return Math.min(.05, real); owe += real - n * beat; const d = owe * .08; owe -= d; return Math.min(.05, Math.max(.001, n * beat + d)) } }

/** the very first time: how long does one picture take here? So the first night is smooth already. Later starts try one step finer than the last night ended with. */
const gauge = () => {
  if (D.step != null) { D.step = Math.max(D.base || 0, D.step - 1); return } D.step = D.base = 0; if (D.set.picture !== 'auto') return; const gl = game.st.r.getContext(), px = new Uint8Array(4), time = (n) => { const t = performance.now(); for (let i = 0; i < n; i++) { game.step(0); game.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) } return (performance.now() - t) / n }
  time(5); const ms = Math.min(time(4), time(4)); while (D.step < 3 && ms * (.35 + .65 * FINE[D.step] ** 2) > 12.5) D.step++; save() }

/** inside the app from the store: knocks, the phone's own way of sharing, its back button */
let native = null; const app = window.Capacitor?.isNativePlatform?.() ? import('./native.js').then((m) => { native = m.native }).catch((e) => console.warn('native', e)) : null

async function start() {
  let ui; const sound = new Sound('./', D.set)
  game = new Game(canvas, (...a) => sound.hear(...a), (...a) => ui && ui.tell(...a))
  ui = new UI(root, game, sound, { picture: () => { D.step = 0; size() } }); if (import.meta.env.DEV) window.P = { game, ui, sound, D, U, FOXES, PLACES }
  await game.load('./', D.first, ui.nightOf(), progress); ui.wear(); size(); gauge(); size()
  addEventListener('resize', size)

  await app; if (native) { sound.shakeIt = native.buzz; phone.share = native.share; native.back(() => ui.back()) }

  // one finger, or one key
  // every finger counts: two thumbs may take turns, and a new touch is a new jump even while the other thumb still rests on the glass
  const on = new Set(), down = (e) => { sound.wake(); if (e.target !== canvas && !e.target.closest?.('#story')) return; on.add(e.pointerId); ui.press(true); try { canvas.setPointerCapture(e.pointerId) } catch { /* it is gone already */ } }, up = (e) => { if (on.delete(e.pointerId) && !on.size) ui.press(false) }
  addEventListener('pointerdown', down, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('contextmenu', (e) => e.preventDefault())
  // no page that scrolls, zooms or goes back under a thumb that wanders
  canvas.addEventListener('touchstart', (e) => e.cancelable && e.preventDefault(), { passive: false }); canvas.addEventListener('touchmove', (e) => e.cancelable && e.preventDefault(), { passive: false })
  const KEY = new Set(['Space', 'ArrowUp', 'KeyW', 'Enter']); addEventListener('keydown', (e) => { if (e.code === 'Escape') return game.mode === 'run' ? game.pause(true) : game.pause(false); if (!KEY.has(e.code) || e.repeat || /INPUT|SELECT|BUTTON/.test(document.activeElement?.tagName)) return; e.preventDefault(); sound.wake(); ui.press(true) }); addEventListener('keyup', (e) => { if (KEY.has(e.code)) ui.press(false) })
  const leave = () => { ui.press(false); on.clear(); game.pause(true); sound.hush(true) }; document.addEventListener('visibilitychange', () => document.hidden ? leave() : game.mode !== 'pause' && sound.hush(false)); addEventListener('pagehide', leave)
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); leave() }); canvas.addEventListener('webglcontextrestored', () => location.reload())

  ui.home(); load.classList.add('off'); setTimeout(() => load.remove(), 950); ui.restore()
  const even = clock(), raw = []; let last = performance.now(), tick = last, beat = 1 / 60, n = -30, sum = 0, slow = 0, still = 0
  const loop = (now) => {
    requestAnimationFrame(loop); const gap = (now - tick) / 1000; tick = now; if (document.hidden) { last = now; return }
    // how fast is this screen? A fast one (120 pictures a second and more) gets every second picture: sixty even ones look smoother than ninety uneven ones, and the phone stays cool
    if (gap > .002 && gap < .05) { raw.push(gap); if (raw.length > 40) { raw.sort((a, b) => a - b); beat = raw[8]; raw.length = 0 } } const every = D.set.picture === 'high' ? 1 : Math.max(1, Math.floor(.0172 / beat)); if (every > 1 && (now - last) / 1000 < (every - .5) * beat) return
    const real = (now - last) / 1000; last = now; if (real <= 0) return;      // the very first picture may carry a time from before the start
    const dt = even(real); if (real < .3) ui.rate = (ui.rate || 1 / real) * .97 + .03 / real; still = game.mode === 'pause' ? still + 1 : 0
    if (!ui.covered && still < 4) { game.step(dt); game.draw() } ui.frame(dt); sound.frame(dt, game, ui.covered); native?.awake(game.mode === 'run')
    // forty pictures at a time; the first ones after a start and single hiccups do not count
    if (D.set.picture !== 'auto' || ui.covered || (game.mode !== 'run' && game.mode !== 'title') || real > .25) return; if (++n > 0) sum += real; if (n < 40) return
    const ms = sum / n * 1000, goal = every * beat * 1000; n = sum = 0; slow = ms > goal * 1.2 ? slow + 1 : 0; if ((slow > 1 || ms > goal * 1.9) && D.step < FINE.length - 1) { D.step = Math.min(FINE.length - 1, D.step + (ms > goal * 1.9 ? 2 : 1)); slow = 0; n = -12; save(); size() } }
  requestAnimationFrame(loop); window.ready = true }

if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:' && !window.Capacitor?.isNativePlatform?.() && window.top === window) navigator.serviceWorker.register('./sw.js').catch(() => {})

start().catch((e) => { console.error(e); load.querySelector('p').textContent = /webgl|context/i.test(String(e)) ? t('noGl') : t('errNet'); window.failed = String(e.stack || e) })
