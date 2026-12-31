import * as THREE from 'three';
import { LIGHT, loadTexture, files, door, breathe } from './light.js';
import { Pace } from './pace.js';
import { sight } from './sight.js';
import { Fans } from './fans.js';
import { Props } from './props.js';
import { Row } from './row.js';
import { CHAPTERS, LAST_CHAPTER } from './journey.js';
import { Career } from './goals.js';
import { Sound, guard } from './sound.js';
import { Players, Device, Server } from './account.js';
import { SERVER } from './server.js';
import { start as press } from './press.js'; import { Tape } from './tape.js'; import { who as looks } from './look.js';
import { UI } from './ui.js';
import { plan } from './daily.js'; import { dayKey } from './goals.js';
import { T } from './text.js';
import { G, setup, calm, move, beats, clamp, smooth, lerp, confetti, drums, model, dressed, faces } from './stage.js';
import { keep, drop } from './aside.js';
import NEEDS from './needs.json';
import { perks, MINE } from './goods.js';
import { WORLDS } from './worlds/index.js';
import { Me } from './me.js'; import { take as shoot, lit, model_, Backdrop } from './studio.js'; import { small as poster_ } from './menu.js';

const HOOK = /[?&]test/.test(location.search), TEST = HOOK && !/test=live/.test(location.search);
/* first of all the studio's own words (index.html, style.css). The game is gathered behind them, so nobody waits for them, and whoever touches them is through */
{ const st = document.getElementById('studio'), off = () => st.remove(); if (st) { if (HOOK && !/[?&]studio/.test(location.search)) off(); else { const go = () => requestAnimationFrame(() => requestAnimationFrame(() => st.classList.add('on'))); if (document.readyState === 'complete') go(); else addEventListener('load', go); setTimeout(go, 4000); st.addEventListener('animationend', (e) => { if (e.target === st) off(); }); st.addEventListener('pointerdown', off); } } }
const server = HOOK ? window.__SERVER || null : SERVER;   // the tests bring their own and never touch the real one
const canvas = document.getElementById('view'), store = safeStore(), career = new Career(store), players = new Players(store, career, server ? new Server(server, store) : new Device(store)), sound = guard(new Sound(G.base)), ui = new UI(career, players); Object.assign(G, { career, sound, ui, test: TEST, land: () => players.me?.land });
function safeStore() { try { localStorage.getItem('x'); return localStorage; } catch { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem(k, v) { m.set(k, String(v)); }, removeItem(k) { m.delete(k); } }; } }

let renderer, scene, cam, ready = false, world = null, run = null, mode = 'load', last = 0, stamp = 0, synced = false, wait = null, from = 0;
const eye = new THREE.Vector3(0, 4, 6), look = new THREE.Vector3(0, .5, -5), F = { eye: new THREE.Vector3(), look: new THREE.Vector3(), intro: 1 }; G.lookAt = look; let roll = 0, jump = true, angle = '';
const setMode = (m) => { mode = G.mode = m; globalThis.NATIVE?.awake(m === 'run' || m === 'meet' || m === 'wait'); }, setRun = (r) => { run = G.run = r; }; let tape = null;   // what the hands do, written down while one rows: the server counts from it (tape.js)

// ---------- the places. The one you are in and the one that comes next are in memory; the rest is on disk. One that could not be fetched is asked for anew the next time
const places = new Map();
function load(c) { let p = places.get(c); if (!p) { const t0 = performance.now(); p = { c, world: null }; p.ready = WORLDS[CHAPTERS[c].id]().then(async (w) => { if (p.gone) { w.drop(); return null; } p.world = w; p.ms = Math.round(performance.now() - t0); p.warm = world && world !== w ? warm(w) : null; return w; }); p.ready.catch(() => { if (places.get(c) === p) places.delete(c); }); places.set(c, p); } return p.ready; }
const waiting = []; door.ask = () => mode === 'run' && !TEST ? new Promise((r) => { waiting.push(r); }) : new Promise((r) => { const t0 = performance.now(), on = () => { if (mode === 'menu' && !gate && ui.m.leafing && performance.now() - t0 < 2500) setTimeout(on, 90); else r(); }; setTimeout(on, 0); });   // while a thumb leafs through the menu, building waits, but never without end
const quiet = () => { if (mode !== 'run' || !run) return true; const n = run.todo()[0]; return (!n || n.t - run.t > .26 || run.t - n.t > .3) && (!run.last || run.t - run.last.t > .06) && !run.hold; };
// everything the next place needs is handed to the graphics chip beforehand, piece by piece, so that nothing stops when you get there
async function warm(w) { const T = new Set(), M = new Set(), seen = new Set(); const look = (o, d) => { if (!o || typeof o !== 'object' || seen.has(o) || d > 7 || ArrayBuffer.isView(o) || o === renderer || o === scene || o === G || o.nodeType) return; seen.add(o); if (o.isTexture) { if (o.image && o.image.width !== 0 && !o.isRenderTargetTexture) T.add(o); return; }   /* width 0: was there already, and has been given back */ if (o.isMesh) M.add(o); if (o.isMaterial) { for (const u of Object.values(o.uniforms || {})) look(u.value, d + 1); return; } if (o.isBufferGeometry || o.isWebGLRenderTarget) return; for (const v of o instanceof Map || o instanceof Set ? o.values() : Object.values(o)) look(v, d + 1); }; look(w, 0);
  for (const t of T) { await breathe(); if (w.gone) return; try { renderer.initTexture(t); } catch (e) { console.warn('warm', e); } } const asked = []; if (renderer.extensions.has('KHR_parallel_shader_compile')) for (const m of M) { await breathe(); if (w.gone) return; try { asked.push(renderer.compileAsync(m, cam, scene).catch(() => {})); } catch (e) { console.warn('warm', e); } } await Promise.race([Promise.all(asked), new Promise((r) => setTimeout(r, 6000))]);   // the phone builds the programs by itself; nobody waits for it
  for (const m of M) { await breathe(); if (w.gone) return; try { once(m); } catch (e) { console.warn('warm', e); } } w.warm = [T.size, M.size]; }
// draw a thing once, on a single point in the corner that the next picture covers anyway: its program, its shape and its pictures are then in place
let bench = null, benchCam = null; function once(m) { bench ||= new THREE.Scene(); benchCam ||= new THREE.PerspectiveCamera(60, 1, .2, 2500); benchCam.layers.enableAll(); const v = m.visible, f = m.frustumCulled; m.visible = true; m.frustumCulled = false; bench.children = [m]; renderer.autoClear = false; renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); try { renderer.render(bench, benchCam); } finally { bench.children = []; renderer.setScissorTest(false); renderer.autoClear = true; m.visible = v; m.frustumCulled = f; } }
function forget(keep) { for (const [c, p] of places) if (!keep.includes(c)) { places.delete(c); p.gone = true; if (p.world && p.world !== world) { p.world.gone = true; p.world.drop(); } } }
function enter(c) {   // now
  const p = places.get(c); if (!p?.world) return false; if (world !== p.world) { const old = world; if (old) old.leave(); for (const q of G.pools) { q.begin(); q.end(); } world = G.world = p.world; world.ch = c; G.sparks.p.length = 0; G.rings.length = 0; world.enter(); sound.hits = world.hits || {}; jump = true; if (old) { const oc = old.ch; places.delete(oc); if (oc !== c) old.drop(); } } return true;
}

/* global TEXT_ASSETS */
if (typeof TEXT_ASSETS !== 'undefined' && TEXT_ASSETS) career.all = true;   // on the preview page every place is open; in the real game you row there first
let gone = false; function lost() { if (gone) return; gone = true; pause(true); career.save(); players.flush(); sound.silence(.1); const again = () => { try { if (+(sessionStorage.getItem('ro.lost') || 0) > performance.timeOrigin - 20000) return ui.word(T.fail, 'off'); sessionStorage.setItem('ro.lost', Date.now()); } catch { /* go on */ } location.reload(); }; if (document.hidden) document.addEventListener('visibilitychange', () => { if (!document.hidden) again(); }); else setTimeout(again, 400); }
async function boot() {
  renderer = G.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: TEST }); renderer.setClearColor(0x0b1020); if (TEST ? /[?&]pack\b/.test(location.search) : !(HOOK && /[?&]plain\b/.test(location.search))) G.press = press(renderer, () => mode === 'run'); /* the emulator that runs the tests packs pictures at a crawl: only when asked */ renderer.debug.checkShaderErrors = TEST; canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost(); }); renderer.info.autoReset = false; files.tell = (n) => ui.loading(1 - Math.exp(-n / 24)); scene = G.scene = new THREE.Scene(); cam = G.cam = new THREE.PerspectiveCamera(60, 1, .2, 2500); cam.layers.enable(1); G.at = new THREE.Vector3();
  const c = clamp(+(new URLSearchParams(location.search).get('chapter') || career.d.start || 0), 0, LAST_CHAPTER) | 0; from = c; G.crowd = Fans.load(G.base).then((q) => { G.fans = q; return q; }); const [env, f, pr] = await Promise.all([loadTexture(G.base + 'env.webp', false, { plain: true, wrapS: THREE.RepeatWrapping }), G.crowd, Props.load(G.base), load(c), G.crowd.then((q) => model(q, career.d.lead)).catch((e) => console.warn('drummer', e)), document.fonts ? Promise.race([Promise.all(['Aİğ', 'ROø'].map((q) => document.fonts.load('20px Strike', q))).then(() => document.fonts.ready), new Promise((r) => setTimeout(r, 5000))]).catch(() => 0) : 0]); G.city = env; LIGHT.uEnv.value = env; G.fans = f; G.props = pr;
  setup(); ui.dress(); size(); addEventListener('resize', () => { if (document.activeElement?.tagName === 'INPUT' && innerWidth === wide) return; size(); }); if (HOOK && !/[?&]gate/.test(location.search)) toMenu(); else toGate(); players.wake().then(() => { if (mode === 'menu') ui.m.fill(); }); ready = true; ui.loaded(); requestAnimationFrame(frame);
}
const pace = new Pace(), speed = {};
let wide = 0; function size() { wide = innerWidth; ui.dial.size(); ui.m.leaves.fit(); const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2); let r = dpr; const cap = 2.6e6; if (w * h * r * r > cap) r = Math.sqrt(cap / (w * h)); renderer.setPixelRatio(r); renderer.setSize(w, h, false); cam.aspect = w / h; G.tall = h > w; G.rs = G.tall ? [Math.min(320, Math.round(w * .7)), Math.min(640, Math.round(h * .7))] : [Math.min(640, Math.round(w * .5)), Math.min(360, Math.round(h * .5))]; }

// ---------- modes
function demo() { const r = new Row(7, { chapter: from }); r.auto = true; r.t = r.waves[0].t0 + r.waves[0].pre * r.waves[0].beat - .3; return r; }
let gate = false, behind = 0;   // behind the cover the place is drawn a few times, so that everything is in its place when the cover goes
// the menu never builds a place. The one that is there lives on behind it; every other one is shown by its picture until the journey begins
function idle(c = from) { setMode('menu'); wait = null; if (places.get(c)?.world) enter(c); if (sound.ctx && !document.hidden) sound.wake(); sound.silence(.6); calm(); setRun(demo()); G.vis = run.t; synced = false; jump = true; tune(); return world?.ch === c; }
let home = null;   // where the menu was before the journey of the day set out from somewhere else
function toMenu() { gate = false; if (home !== null) { from = home; home = null; } ui.cut(false); const live = idle(); ui.menu(from, live); fetchAhead(from); }
function toGate() { gate = true; behind = 5; ui.cut(false); idle(); ui.gate(); }
function tune() { if (mode === 'menu' && sound.ctx) { sound.theme(run.waves[0], run.t); } }   // in the menu the crew rows to the music of the place
function pick(c) { if (c === from && mode === 'menu') { if (world?.ch === c) reveal = 3; return; } if (c === from || c > career.reached && !HOOK) return; from = c; career.d.start = c; career.save(); if (idle()) reveal = 3; else fetchAhead(c); }
// while somebody looks at the picture of a place its files are fetched, two at a time, and only fetched: opening them waits for the journey
let far = 0; async function fetchAhead(c) { const n = ++far; drop(); if (world?.ch === c || TEST) return; const L = NEEDS[c].map((f) => G.base + f.slice(7)).map((f) => TEXT_ASSETS ? f.replace('.bin', '.txt') : f), on = () => n === far && mode === 'menu'; const hand = async () => { while (L.length && on()) { if (!ui.m.still) { await new Promise((r) => setTimeout(r, 250)); continue; } const f = L.shift(); try { const r = await fetch(f, { priority: 'low' }); if (r.ok) { const b = await r.blob(); if (on()) keep(f, b); } } catch { return; } } }; hand(); hand(); }
const MEET = !HOOK || /[?&]meet/.test(location.search), CLOSE = 2.7;   // seconds in which one sees who drums; a touch ends them
let begin = null, met = 0, asked = 0; function start(c = from, close = false, { hard = false, day = null } = {}) {
  gate = false; sound.wake(); sound.silence(.1); const mine = ++asked; if (!day) home = null; else home ??= from; from = typeof c === 'number' ? c : from; if (!day) career.d.start = from; setMode('wait'); wait = null; const go = () => { drop(); calm(); setRun(new Row((Math.random() * 1e9) | 0, { chapter: from, hard, day, bias: career.d.bias || 0, perks: day ? {} : perks(career.d) })); tape = new Tape(run); G.overT = 0; G.vis = 0; enter(from); jump = true; synced = false; fingers.clear(); begin = () => { begin = null; if (day) career.setOut(day); jump = true; if (drop_?.mesh.parent) scene.remove(drop_.mesh); setMode('run'); play(); sound.tone(110, 1.2, .16, 'sawtooth', 110.5); sound.tone(164.8, 1.1, .12, 'sawtooth', 165, .12); fingers.clear(); ui.play(run); reveal = 2; next(); }; if (!close || !MEET) return begin(); setMode('meet'); G.meet = met = 0; ui.meet(); reveal = 2; sound.drum(.7, 1); setTimeout(() => { if (mode === 'meet') { sound.drum(.8, 1.02); sound.cheer(1.6, .22); } }, 420); };
  if (close && MEET) (drop_ ||= new Backdrop()).show(poster_(from)); const who = career.d.lead; if (places.get(from)?.world && G.hero[who]) go(); else { ui.cut(true, from, true); forget([from]); Promise.all([load(from), drums(who).catch((e) => console.warn('drummer', e))]).then(() => { if (mode === 'wait' && mine === asked) go(); }).catch((e) => { console.warn('place', e); if (mode !== 'wait' || mine !== asked) return; toMenu(); ui.m.say(T.nonet2); }); }
}
const lastOf = () => run?.day ? run.day.to : LAST_CHAPTER;   // beyond it nothing needs to be fetched
const next = () => { const c = run.wave.ch; forget([c, c + 1]); if (c < lastOf()) setTimeout(() => { if (mode === 'run' && run.wave.ch === c) load(c + 1).catch(() => {}); }, TEST ? 0 : 2500); };
// stopped: ended by hand in the pause. Everything rowed so far counts
function over(stopped = false, done = false) { const me = run; setMode('over'); G.done = done; G.overT = 0; const r = career.finish(run); ui.scores.give(tape); sound.silence(.5); if (stopped) sound.wake(); else if (done) { sound.good(); sound.cheer(2.6, .34); confetti(90); } else sound.miss(); setTimeout(() => { if (mode !== 'over' || run !== me) return; ui.over(run, r, { stopped, done, canRevive: !stopped && !run.day && run.revived === 0 && career.d.coins >= 100 }); if (r.record) { sound.good(); confetti(80); } }, TEST ? 30 : stopped ? 0 : 1100); }
function quit() { ui.off(); if (mode !== 'pause') return; if (run.stat.strokes) return over(true); if (run.day) { const q = career.day(); if (q.k === run.day.key && q.n > 0) { q.n--; career.save(); } } toMenu(); }   // nothing rowed yet: that was no go
function revive() { if (!run || career.d.coins < 100) return; career.d.coins -= 100; career.save(); tape.revive(); setMode('pause'); fingers.clear(); ui.play(run); sound.rest(true); resume(true); }
// lay the music under the game from this moment on; also used when a phone's sound wakes up late
function play() { sound.silence(.04); sound.begin(run.t); for (const n of run.notes) if (n.t > run.t + .02) n.snd = null; for (const w of [run.waves[run.k], run.waves[run.k + 1]]) if (w && w.end > run.t && w.ch <= lastOf()) sound.wave(w); }
// ---------- the first time a colour comes in a player's life the game stands still and shows what to do. Tests and tools go without, unless they ask for it
const TEACH = !HOOK || /[?&]teach/.test(location.search), kindOf = (n) => ({ hold: 'long', rush: 'rush', still: 'still' })[n.type] || (n.pair ? 'two' : 'ro'); let teaching = false;
function lesson() {
  const met = career.d.met ||= {}; if (Object.keys(met).length > 4 || run.hold || run.rush) return; for (let i = run.i; i < run.notes.length; i++) { const n = run.notes[i], left = n.t - run.t; if (left > 2.8) return; if (n.hit || n.type === 'drum' || n.type === 'big' || met[kindOf(n)]) continue; if (left > 1.2 && !quiet()) return;
    const k = kindOf(n); met[k] = 1; career.save(); fingers.clear(); setMode('pause'); teaching = true; sound.rest(true); ui.teach(k, () => { teaching = false; resume(); }); return; }
}
function pause(on) { if (teaching) return; if (on && mode === 'run') { fingers.clear(); run.hold = null; setMode('pause'); sound.rest(true); ui.pause(true); } else if (on && ui.counting) { ui.off(); ui.pause(true); } else if (!on) resume(); }
// back into the game, after three, two, one. fresh: the music has to be laid under it anew
function resume(fresh = false) { if (mode !== 'pause' || ui.counting) return; ui.pause(false); ui.count(() => { if (mode !== 'pause') return; setMode('run'); sound.rest(false); if (sound.mend() || fresh) { synced = false; play(); } stamp = performance.now(); }); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); if (mode === 'pause' && run.stat.strokes) { career.finish(run, true); ui.scores.give(tape); } players.flush(); if (mode !== 'pause') sound.rest(true); } else if (mode !== 'pause') sound.rest(false); });

// ---------- the hand: a press anywhere, or on the left or right half of the screen, with as many fingers as you like
const fingers = new Set(), seen = () => sound.running ? sound.latency : 0, when = (ts) => sound.running && sound.T0 === sound.T0 ? sound.now - clamp((performance.now() - ts) / 1000, 0, .2) - sound.latency : run.t + clamp((ts - stamp) / 1000, -.09, .06);   // judged on the sound card's clock, however slowly the picture is drawn
function down(id, side, ts) { if (mode === 'meet' && G.meet > .35) return begin(); if (mode !== 'run' || held) return; fingers.add(id); ui.dial.tap(); const n = tape.press(when(ts), side); if (n && n.type === 'hold') n.finger = id; drain(); }
function up(id, ts) { fingers.delete(id); if (mode === 'run' && run.hold && run.hold.finger === id) { tape.release(when(ts)); drain(); } }   // a long RO belongs to the finger that began it; others may come and go
canvas.addEventListener('pointerdown', (e) => { down(e.pointerId, e.clientX < innerWidth / 2 ? 'L' : 'R', e.timeStamp); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (fingers.has(e.pointerId)) up(e.pointerId, e.timeStamp); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
const KEYS = { ArrowLeft: 'L', a: 'L', ArrowRight: 'R', d: 'R', ' ': '', ArrowDown: '', Enter: '' };
addEventListener('keydown', (e) => { if (e.repeat || /INPUT/.test(e.target.tagName) || ui.m.stack.length) return; if (mode === 'menu' && /Arrow/.test(e.key)) return; if (mode === 'run' && e.key in KEYS) { e.preventDefault(); down('key' + e.key, KEYS[e.key] || (run.todo()[0]?.type === 'R' ? 'R' : 'L'), e.timeStamp); } else if ((e.key === ' ' || e.key === 'Enter') && document.activeElement?.tagName !== 'BUTTON') { if (mode === 'menu') { if (gate) toMenu(); else document.getElementById('go').click(); } else if (mode === 'over' && G.overT > 1.2) document.getElementById('again').click(); } else if (mode === 'meet') begin(); else if (e.key === 'Escape') pause(mode === 'run' || !!ui.counting); });
addEventListener('keyup', (e) => { if (fingers.has('key' + e.key)) up('key' + e.key, e.timeStamp); });
const today = (close) => { const P = plan(dayKey()); if (career.goes) start(P.from, close, { day: P }); else toMenu(); };
ui.on({ start: () => start(ui.m.from, true, { hard: ui.m.hard }), daily: () => today(true), pick, menu: toMenu, enter: () => { if (gate) { toMenu(); sound.stroke(0); sound.good(); buzz(40); } else ui.m.fill(); }, front: toGate, again: () => run?.day ? today(false) : start(run ? run.wave.ch : from, false, { hard: !!run?.opt.hard }), revive, practice: () => { career.d.seen = {}; career.d.met = {}; career.save(); start(0); }, pause: () => pause(mode === 'run' || !!ui.counting), quit, sound: () => { career.d.sound = !career.d.sound; career.save(); sound.toggle(career.d.sound); return career.d.sound; },
  tick: (big) => { sound.hit('knock', big ? .5 : .28, 0, big ? 1.25 : 1.9); if (big) sound.drum(.35, 1.3); }, buzz: () => buzz(30), spoken: () => ui.soundIcon(), worn: (kind, k, paid) => { ui.dress(); if (paid) sound.good(); if (kind === 'lead' || k !== 'wear' && MINE.includes(kind) && career.d.lead === 'me') drums(career.d.lead).catch((e) => console.warn('drummer', e)); if (kind === 'tone') sound.try(k); }, made: () => { jump = true; }, changed: () => { ui.scores.push(); ui.dress(); drums(career.d.lead).catch(() => {}); sound.on = career.d.sound; sound.toggle(sound.on); from = clamp(career.d.start || 0, 0, career.reached) | 0; } }); sound.on = career.d.sound;
// every touch anywhere wakes the sound. Phones differ in which part of a touch they accept, so all of them are tried
for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, () => { if (mode === 'load' || mode === 'pause' || held) return; const fresh = !sound.ctx, was = sound.mend(); sound.unlock(); if ((fresh || was) && mode === 'menu') tune(); else if (was && mode === 'run') play(); }, { capture: true, passive: true });
const buzz = (ms) => { if (career.d.buzz !== false) try { if (globalThis.NATIVE) NATIVE.buzz(ms); else navigator.vibrate?.(ms); } catch { /* not allowed */ } };

// ---------- boom, boom, RO by the clock itself, exactly on the beat, before and whatever your hand does
function onBeat() {
  for (const n of beats()) { if (n.shown || n.t > G.vis) continue; n.shown = true; if (G.vis - n.t > .4) continue; const w = n.w, U = w.notes.filter((m) => m.u === n.u), sp = U[1].t - U[0].t, side = n.type === 'L' || n.type === 'R' ? n.type : null;
    if (n.type === 'drum') { const second = n === U[1]; move(null, second ? 1 : .64, Math.min(.24, sp * .62)); G.lastBoom = G.vis; G.kick = Math.max(G.kick, .22); G.rings.push({ t: G.t, a: .5 }); if (n.b >= w.c) { G.shake = Math.max(G.shake, .25); G.dark *= .8; } world.drum(second, n); continue; }
    if (n.type === 'still') { if (n.hit >= 0) G.dark = Math.max(G.dark, .5); continue; }   // everybody holds still
    if (n.hit < 0) continue; move(side, .30, n.type === 'big' ? .26 : Math.min(.22, sp * .7)); G.lastRo = G.vis; if (n.fx) pulled(n.fx); else n.wait = true; }
}
// ---------- what happened, turned into sound, water and light
function drain() {
  const loud = mode === 'run', ev = run.ev.splice(0); for (const e of ev) switch (e.type) {
    case 'wave': if (loud && run.waves[run.k + 1].ch <= lastOf()) sound.wave(run.waves[run.k + 1]); break;
    case 'done': if (loud) over(false, true); break;
    case 'chapter': if (loud && run.k > 0) arrive(e.w.ch); break;
    case 'closed': if (loud) { { const w = run.wave; ui.horns(e.c, e.stars, run.show ? Math.max(2, (w.big + 2.9 + w.tail - run.beat) * w.beat) : 2.4); } sound.good(); if (run.show) { sound.cheer(3.4, .30); setTimeout(() => { if (mode === 'run' && run.show) sound.cheer(2.6, .24); }, 2300); } } break;
    case 'drum': if (loud) { buzz(8); ui.hit(e.n); } G.rings.push({ t: G.t, a: e.perfect ? .9 : .5 }); break;
    case 'wrong': G.mood = Math.min(G.mood || 0, -.4); if (loud) { sound.off(); buzz(35); ui.wrong(e); G.shake = Math.max(G.shake, .18); } break;
    case 'blaze': G.mood = .7; G.flash = Math.max(G.flash, .7); G.rings.push({ t: G.t, a: 1.4, big: 1 }); if (loud) { sound.good(); sound.cheer(1.7, .34); buzz(90); confetti(70); ui.blaze(true, run.burn, run.hot); } break;
    case 'ashes': if (loud) ui.blaze(false); break;
    case 'pull': case 'big': G.mood = Math.max(G.mood || 0, e.perfect ? .4 : .15); if (loud) { buzz(e.type === 'big' ? 70 : e.perfect ? 22 : 12); ui.hit(e.n); } if (e.n.shown) pulled(e); else e.n.fx = e; break;   // the water waits for the beat
    case 'held': world.pulled({ ...e, perfect: false }, null); if (loud) ui.stroke('held', e.points); break;
    case 'tap': G.kick = Math.max(G.kick, .45); move(null, e.i % 2 ? .30 : .85, .10); if (e.i % 2) world.pulled({ ...e, perfect: false }, null); if (e.ten) { G.kick = 1; G.rings.push({ t: G.t, a: 1.1 }); } if (loud) { buzz(e.ten ? 40 : 14); sound.stroke(e.i); if (e.ten) sound.good(); ui.tap(e); } break;
    case 'rushed': if (loud) { const best = e.good && e.count > (career.d.rush || 0); if (best) { career.d.rush = e.count; career.save(); sound.cheer(1.2, .26); confetti(40); } ui.rushed(e, best); } break;
    case 'calm': if (loud) ui.stroke('calm', e.points); break;
    case 'trap': if (loud) { sound.miss(); buzz(60); ui.trap(e); G.shake = Math.max(G.shake, .3); } break;
    case 'shield': e.n.shown = true; if (loud) { sound.hit('metal', .8); buzz(25); ui.shield(e); } break;
    case 'early': if (loud) { sound.choke(e.n); ui.stroke('early', 0); } break;
    case 'miss': { G.mood = -.6; const side = e.n.type === 'L' || e.n.type === 'R' ? e.n.type : null; move(side, e.n.shown ? .56 : .30, .42, true); e.n.shown = true; if (e.n.type === 'big') G.bigT = -9; world.miss?.(e); if (loud) { sound.choke(e.n); sound.miss(); buzz(35); ui.miss(e); G.shake = Math.max(G.shake, .3); } break; }
    case 'over': if (loud) over(); break;
  }
}
function pulled(e) {   // the pull itself: water, light, and what it brings about in this place
  const n = e.n, loud = mode === 'run', side = n.type === 'L' || n.type === 'R' ? n.type : null; if (e.type === 'big') { G.bigT = G.t; G.flash = 1; G.shake = .8; G.kick = 1.6; for (let i = 0; i < 4; i++) G.rings.push({ t: G.t + i * .13, a: 1.4, big: 1 }); world.big(e); if (loud) { if (sound.struck === 'thunder') sound.thunder(.9, .04); sound.cheer(1.9, .32 + .1 * clamp(Math.log10(world.people() + 1) / 4)); ui.big(e, run); } return; }
  if (run.blaze && loud) { G.flash = Math.max(G.flash, .22); confetti(9); }
  G.kick = Math.max(G.kick, e.perfect ? .85 : .5); if (side) G.sway += side === 'L' ? 1 : -1; world.pulled(e, side); if (loud) { if (world.wet !== false) sound.splash(e.perfect ? 1 : .4); ui.stroke(e.perfect ? 'perfect' : 'good', e.points); }
}
// from one place to the next: white light over everything while the scenery is changed
function arrive(c) { const here = () => { wait = null; enter(c); reveal = 3; next(); }; if (places.get(c)?.world) return here(); if (wait !== c) ui.cut(true, c, true); wait = c; load(c).then(() => { if (wait === c && mode !== 'menu') here(); }).catch((e) => { console.warn('place', e); if (wait !== c) return; ui.cut(true, c, true, T.nonet); setTimeout(() => { if (wait === c) arrive(c); }, 2000); }); }   // no net: the song waits, and it is tried until it works
// the light goes only after the new place has really been drawn
let reveal = 0; function unveil() { if (reveal && --reveal === 0) { ui.cut(false); if (mode === 'menu') ui.m.ready(from); if (mode === 'run' && run.wave.pre && run.beat < run.wave.pre) ui.story(run.wave.ch); } }

let even = false;   // what the water mirrors is drawn afresh every second picture; where it lies on the water is always exact
function picture(dt) {
  G.dt = dt; for (const p of G.pools) p.begin(); G.decals.begin(); const w = G.w = run.wave, B = G.B = run.beat; G.vis = run.t - (mode === 'run' ? seen() : 0); if (mode !== 'over') onBeat(); G.beat = w ? (G.vis - w.t0) / w.beat : G.vis / .68; G.hush = run.hush && mode !== 'over' ? 1 : 0; G.since = G.t - G.bigT; G.at.copy(cam.position);
  G.dark += ((G.hush ? .85 : 0) - G.dark) * (1 - Math.exp(-dt * (G.hush ? 3.4 : 14))); G.flash *= Math.exp(-dt * 3.2); G.kick *= Math.exp(-dt * 6.5); G.shake *= Math.exp(-dt * 5); G.sway *= Math.exp(-dt * 2.6); G.roar = G.since > .5 && G.since < 2.6 && mode !== 'over' ? smooth((G.since - .5) / .3) * smooth((2.6 - G.since) / .4) : 0; LIGHT.uExpo.value = (1 - (world.dim ?? .62) * G.dark + G.flash * .6) * (world.expo ?? 1);
  if (mode === 'run' && w.last && w.ch < lastOf() && B > w.big + 2.7 + w.tail && !run.leaving) { run.leaving = true; ui.cut(true, w.ch + 1); } else if (B < w.big) run.leaving = false;
  if (mode !== 'over') sound.air(world.air || null); if (mode === 'run' && run.hush && !w.swelled) { w.swelled = true; sound.swell(w.t0 + w.big * w.beat); }
  world.draw(dt); G.decals.end(); const cut = jump || reveal > 0; camera(dt, w, B); const view = sight.from(cam, look); for (const p of G.pools) p.end(view); G.fans.time.value = G.t; faces(dt, run); G.fans.wind.value = world.wind ?? .10 + clamp(run.v / 30) * .25; G.sparks.update(dt, run.v * dt * (world.pace ?? 1)); renderer.info.reset(); if (cut || (even = !even)) world.mirror?.(G.rs); if (mode === 'meet') { const f = LIGHT.uFill.value, r = f.r, g = f.g, b = f.b, k = Math.max(0, .95 - (r + g + b) / 3); f.setRGB(r + k, g + k * .95, b + k * .9); renderer.render(scene, cam); f.setRGB(r, g, b); return; } renderer.render(scene, cam);
}
function camera(dt, w, B) {
  F.intro = mode === 'run' && w.pre && run.k >= 0 ? clamp((B + .0) / (w.pre + 1)) : mode === 'run' && run.k < 0 ? 0 : 1; const { fov, quick, roll: r = 0, shot = '' } = world.view(F); if (shot !== angle) { angle = shot; jump = true; } const k = jump ? 1 : 1 - Math.exp(-dt * quick); eye.lerp(F.eye, k); look.lerp(F.look, k); roll = lerp(roll, r, jump ? 1 : 1 - Math.exp(-dt * 6)); jump = false; const jit = G.shake * .14; cam.position.set(eye.x + G.sway * .10 + (Math.random() - .5) * jit, eye.y + (Math.random() - .5) * jit, eye.z - G.kick * .22); cam.fov = fov + G.kick * 1.6; cam.up.set(G.sway * .012 + Math.sin(roll), Math.cos(roll), 0).normalize(); cam.lookAt(look);
  if (mode === 'meet' && G.spot) before();
  if (TEST && window.RR.cam) { const [a, b, c, d, e, f, g] = window.RR.cam; cam.position.set(a, b, c); look.set(d, e, f); cam.fov = g || 40; cam.up.set(0, 1, 0); cam.lookAt(look); } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
// close to whoever drums: a slow half turn before the face, over the drum
let drop_ = null; const V4 = new THREE.Vector3(), V5 = new THREE.Vector3(); function before() {
  const [x, y, z, yaw, deck] = G.spot, M = world.meet || {}, u = smooth(G.meet / CLOSE), a = yaw + lerp(...(M.turn || [.95, .22]), u), d = lerp(...(M.far || [2.5, 1.75]), u) * (G.tall ? 1 : .86), h = tallOf() * .885, s = (v) => { v.set(v.x, v.y, v.z); if (deck > 0) v.applyMatrix4(LIGHT.uDeck.value[deck - 1]); return v; }; V4.set(x - Math.sin(a) * d, y + h + (M.up || .10), z - Math.cos(a) * d); V5.set(x, y + h - .17, z); s(V4); s(V5); cam.position.copy(V4); eye.copy(V4); look.copy(V5); cam.up.set(0, 1, 0); cam.fov = M.fov || 36; cam.lookAt(V5); if (!drop_.mesh.parent) { drop_.u.uLit.value = 0; drop_.mesh.layers.set(1); scene.add(drop_.mesh); } drop_.at(innerWidth / innerHeight, .5, .6);
}
const tallOf = () => model_(dressed()[0]).tall;
let beatAt = 0;
function frame(now) {
  if (!TEST) requestAnimationFrame(frame); const gap = now - beatAt; beatAt = now; if (!pace.beat(gap)) return; const real = now - last; last = now; if (globalThis.NATIVE?.test && mode === 'run' && world && real < 1000) { const q = speed[world.ch] ||= [0, 0, 0]; q[0]++; q[1] += real; if (real > 34) q[2]++; } tick(clamp(real / 1000, 0, .05));
}
let held = false; function hold(on) { if (on === held) return; held = on; sound.rest(on); if (!on) { stamp = performance.now(); synced = false; } }
function tick(dt) {
  for (let k = mode !== 'run' || wait !== null ? 8 : quiet() ? 1 : 0; k > 0 && waiting.length; k--) waiting.shift()();
  stamp = performance.now(); if (mode === 'wait' || !world) return; if (mode !== 'pause') G.t += dt;
  if (mode === 'run' && wait !== null) { hold(run.beat > run.wave.pre - 2.5); if (held) return; } else if (held && mode !== 'pause') hold(false);   // the next place is still on its way: the song waits
  if (mode === 'meet') { if (!reveal) met ||= performance.now() - 200; G.meet = TEST ? G.meet + dt : met ? (performance.now() - met) / 1000 : 0; if (G.meet > CLOSE) begin(); }   // by the clock, however slowly the picture is drawn
  if (mode === 'run' || mode === 'menu') {
    let d = dt; if (mode === 'run') sound.watch(dt); if (mode === 'run' && !TEST && sound.running) { let err = sound.now - (run.t + dt); if (!(Math.abs(err) < .35)) { play(); err = 0; } if (!synced || Math.abs(err) > .07) { d = Math.max(0, dt + err); synced = true; } else d = Math.max(0, dt + err * .12); }   // the sound card leads, the picture follows
    const was = run.s; if (mode === 'run' && tape?.run === run) tape.step(d, TEST ? 0 : sound.latency); else { run.slack = 0; run.step(Math.min(d, .5)); } if (run.auto) { for (const n of run.next(2)) if (run.t >= n.t) run.press(run.t, n.type === 'R' ? 'R' : 'L'); if (run.rush && !run.rush.done && run.t > (run.tapped || 0)) { run.tapped = run.t + .15; run.press(run.t, 'L'); } if (run.k > 0) { const v = run.v; setRun(demo()); run.v = v; run.ev.length = 0; G.vis = run.t; tune(); } } G.S += (run.s - was) * (mode === 'menu' ? .3 : 1); if (wait === null) drain(); if (mode === 'run' && TEACH) lesson(); if (mode === 'run') { for (const g of career.check(run)) { sound.good(); ui.goal(g); } sound.ahead(run.next(6, true), world.people()); ui.hud(run, G.vis, dt); } else if (mode === 'menu' && !gate && !ui.m.busy3d) ui.idle(run, G.vis, dt);
  } else if (mode === 'over') { G.overT += dt; ui.rest(G.t, dt); run.v *= Math.exp(-dt); G.S += run.v * dt; }
  if (mode === 'menu' && !reveal && ui.m.maker.on) return ui.m.maker.draw(dt);
  if (mode === 'menu' && !reveal && (gate ? behind-- <= 0 : ui.m.stack.length || ui.m.covers)) return;   // a still picture covers the place: nothing is drawn behind it, the phone is free for the thumb
  if (wait === null) { picture(mode === 'pause' ? 0 : dt); unveil(); }
}
boot().catch((e) => { console.error(e); ui.fail(e); });
// in the app: the phone's own button back. A sheet closes, a journey pauses, from the pause and the last screen it goes home; at home the game is put away
/* only in the app to try: pictures a second in every place, and how many came late */ G.speed = () => { let chip = ''; try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); chip = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/ANGLE \(|\)$|, OpenGL.*|Direct.*/g, '').slice(0, 40); } catch { /* it keeps that to itself */ } return [`${Math.round(pace.hz)} Hz`, ...Object.entries(speed).map(([c, [n, ms, late]]) => `${+c + 1}: ${Math.round(n / ms * 1000)}${late ? ' (' + late + ')' : ''}`), chip].join(' · '); };
const goBack = () => { if (ui.m.stack.length) { ui.m.close(); return true; } if (mode === 'run' || mode === 'meet') { if (mode === 'meet') begin(); pause(true); return true; } if (mode === 'pause') { quit(); return true; } if (mode === 'over') { toMenu(); return true; } return mode !== 'menu'; };
globalThis.NATIVE?.back(goBack);
if (HOOK) window.RR = { goBack, Me, shoot, lit, drums, model, waiting, quiet, G, players, toGate, get s() { return { mode, run, t: G.t, S: G.S, world, career, pace, places: [...places.values()].map((p) => [p.c, !!p.world, p.ms]), info: renderer?.info.render, memory: renderer?.info.memory }; }, tick, start, toMenu, pick, load, sound, ui, press: (side) => { tape.press(run.t, side); drain(); }, letGo: () => { tape.release(run.t); drain(); }, tape: () => tape, drain, renderer: () => renderer, get ready() { return ready; }, when, parts() { const o = {}; scene.traverse((q) => { if (!q.isMesh || !q.visible) return; const i = q.geometry.index, n = q.geometry.isInstancedBufferGeometry ? q.geometry.instanceCount : 1, k = (q.name || 'scene') + ':' + q.layers.mask; o[k] = (o[k] || 0) + (i || q.geometry.attributes.position).count / 3 * n; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, v]) => k + '=' + Math.round(v)).join(' '); }, lost: () => Object.fromEntries(G.pools.filter((p) => p.lost).map((p) => [p.name || p.mesh.name, p.lost])), over: () => { run.takt = 0; run.hurt(1); drain(); } };
