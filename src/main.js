// Starts the game, keeps its clock, and keeps it smooth: the picture gets a little coarser before it ever gets slow.
import { Game } from './game.js'
import { UI } from './ui/ui.js'
import { Sound } from './sound.js'
import { D, firstLang, save } from './store.js'
import { setLang, t } from './ui/text.js'

const canvas = document.getElementById('c'), root = document.getElementById('ui'), load = document.getElementById('load')
setLang(firstLang()); D.first = Math.min(D.first, D.reach)
const progress = (p) => load.style.setProperty('--p', Math.round(p * 100) + '%')

// the picture: how fine it may be, and how fine it is. What a phone can do is remembered for the next night.
const STEPS = [1, .86, .74, .63, .54, .46]; let game
const size = () => { const how = D.set.picture, full = how === 'high' ? 2.5 : how === 'light' ? 1.2 : 2, most = Math.sqrt((how === 'high' ? 3.4e6 : how === 'light' ? .9e6 : 2.1e6) / (innerWidth * innerHeight)), k = how === 'auto' ? D.step || 0 : 0; game.st.detail(how === 'light' || k > 2 ? 1 : 0); game.st.size(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, full, most) * STEPS[k]) }

async function start() {
  let ui; const sound = new Sound('./', D.set)
  game = new Game(canvas, (...a) => sound.hear(...a), (...a) => ui && ui.tell(...a))
  ui = new UI(root, game, sound, { picture: () => { D.step = 0; size() } }); if (import.meta.env.DEV) window.P = { game, ui, sound, D }
  await game.load('./', D.first, progress); ui.wear(); size()
  addEventListener('resize', size)

  // one finger, or one key
  let finger = null; const down = (e) => { sound.wake(); if (e.target !== canvas && !e.target.closest?.('#story')) return; if (finger !== null) return; finger = e.pointerId; ui.press(true) }, up = (e) => { if (e.pointerId === finger) { finger = null; ui.press(false) } }
  addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('contextmenu', (e) => e.preventDefault())
  const KEY = new Set(['Space', 'ArrowUp', 'KeyW', 'Enter']); addEventListener('keydown', (e) => { if (e.code === 'Escape') return game.mode === 'run' ? game.pause(true) : game.pause(false); if (!KEY.has(e.code) || e.repeat || /INPUT|SELECT|BUTTON/.test(document.activeElement?.tagName)) return; e.preventDefault(); sound.wake(); ui.press(true) }); addEventListener('keyup', (e) => { if (KEY.has(e.code)) ui.press(false) })
  const leave = () => { ui.press(false); finger = null; game.pause(true); sound.hush(true) }; document.addEventListener('visibilitychange', () => document.hidden ? leave() : game.mode !== 'pause' && sound.hush(false)); addEventListener('pagehide', leave)
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); leave() }); canvas.addEventListener('webglcontextrestored', () => location.reload())

  ui.home(); load.classList.add('off'); setTimeout(() => load.remove(), 950); ui.restore()
  let last = performance.now(), n = -30, sum = 0, slow = 0
  const loop = (now) => {
    requestAnimationFrame(loop); const real = (now - last) / 1000; last = now; if (document.hidden) return; const dt = Math.min(.05, Math.max(.001, real))
    if (!ui.covered) { game.step(dt); game.draw() } ui.frame(dt); sound.frame(dt, game, ui.covered)
    // forty pictures at a time; the first ones after a start and single hiccups do not count
    if (D.set.picture !== 'auto' || ui.covered || (game.mode !== 'run' && game.mode !== 'title') || real > .25) return; if (++n > 0) sum += real; if (n < 40) return
    const ms = sum / n * 1000; n = sum = 0; slow = ms > 20.5 ? slow + 1 : 0; if ((slow > 1 || ms > 32) && (D.step || 0) < STEPS.length - 1) { D.step = Math.min(STEPS.length - 1, (D.step || 0) + (ms > 32 ? 2 : 1)); slow = 0; n = -12; save(); size() } }
  requestAnimationFrame(loop); window.ready = true }

if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:' && !window.Capacitor?.isNativePlatform?.() && window.top === window) navigator.serviceWorker.register('./sw.js').catch(() => {})

start().catch((e) => { console.error(e); load.querySelector('p').textContent = /webgl|context/i.test(String(e)) ? t('noGl') : t('errNet'); window.failed = String(e.stack || e) })
