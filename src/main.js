// Starts the game, keeps its clock, and keeps it smooth: the picture gets a little coarser before it ever gets slow.
import { Game } from './game.js'
import { UI } from './ui/ui.js'
import { Sound } from './sound.js'
import { D, firstLang } from './store.js'
import { setLang, t } from './ui/text.js'

const canvas = document.getElementById('c'), root = document.getElementById('ui'), load = document.getElementById('load')
setLang(firstLang()); D.first = Math.min(D.first, D.reach)
const progress = (p) => load.style.setProperty('--p', Math.round(p * 100) + '%')

// the picture: how fine it may be, and how fine it is
const STEPS = [1, .86, .74, .63, .54, .46]; let step = 0, game
const size = () => { const full = D.set.picture === 'high' ? 2.5 : D.set.picture === 'light' ? 1.15 : 2, most = Math.sqrt((D.set.picture === 'high' ? 3.4e6 : 2.1e6) / (innerWidth * innerHeight)); game.st.size(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, full, most) * (D.set.picture === 'auto' ? STEPS[step] : 1)) }

async function start() {
  let ui; const sound = new Sound('./', D.set)
  game = new Game(canvas, (...a) => sound.hear(...a), (...a) => ui && ui.tell(...a))
  ui = new UI(root, game, sound, { picture: () => { step = 0; size() } }); if (import.meta.env.DEV) window.P = { game, ui, sound, D }
  await game.load('./', D.first, progress); ui.wear(); size()
  addEventListener('resize', size)

  // one finger, or one key
  let finger = null; const down = (e) => { sound.wake(); if (e.target !== canvas && !e.target.closest?.('#story')) return; if (finger !== null) return; finger = e.pointerId; ui.press(true) }, up = (e) => { if (e.pointerId === finger) { finger = null; ui.press(false) } }
  addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('contextmenu', (e) => e.preventDefault())
  const KEY = new Set(['Space', 'ArrowUp', 'KeyW', 'Enter']); addEventListener('keydown', (e) => { if (e.code === 'Escape') return game.mode === 'run' ? game.pause(true) : game.pause(false); if (!KEY.has(e.code) || e.repeat || /INPUT|SELECT|BUTTON/.test(document.activeElement?.tagName)) return; e.preventDefault(); sound.wake(); ui.press(true) }); addEventListener('keyup', (e) => { if (KEY.has(e.code)) ui.press(false) })
  const leave = () => { ui.press(false); finger = null; game.pause(true); sound.hush(true) }; document.addEventListener('visibilitychange', () => document.hidden ? leave() : game.mode !== 'pause' && sound.hush(false)); addEventListener('pagehide', leave)
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); leave() }); canvas.addEventListener('webglcontextrestored', () => location.reload())

  ui.home(); load.classList.add('off'); setTimeout(() => load.remove(), 950); ui.restore()
  let last = performance.now(), slow = 0, n = 0, sum = 0
  const loop = (now) => {
    requestAnimationFrame(loop); const real = (now - last) / 1000; last = now; if (document.hidden) return; const dt = Math.min(.05, Math.max(.001, real))
    if (!ui.covered) { game.step(dt); game.draw() } ui.frame(dt); sound.frame(dt, game, ui.covered)
    // measured in the run only, over forty pictures; single hiccups do not count
    if (D.set.picture === 'auto' && game.mode === 'run' && !ui.covered) { sum += Math.min(real, .1); if (++n === 40) { const ms = sum / n * 1000; sum = n = 0; slow = ms > 21 ? slow + 1 : 0; if (slow >= 2 && step < STEPS.length - 1) { step++; slow = 0; size() } } } }
  requestAnimationFrame(loop); window.ready = true }

start().catch((e) => { console.error(e); load.querySelector('p').textContent = /webgl|context/i.test(String(e)) ? t('noGl') : t('errNet'); window.failed = String(e.stack || e) })
