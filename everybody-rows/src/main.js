import * as THREE from 'three';
import { LIGHT, loadTexture, files } from './light.js';
import { Fans } from './fans.js';
import { Props } from './props.js';
import { Row } from './row.js';
import { CHAPTERS, LAST_CHAPTER } from './journey.js';
import { Career } from './goals.js';
import { Sound, guard } from './sound.js';
import { Players, Device, Server } from './account.js';
import { SERVER } from './server.js';
import { UI } from './ui.js';
import { G, setup, calm, move, beats, clamp, smooth, lerp, confetti } from './stage.js';
import { WORLDS } from './worlds/index.js';

const HOOK = /[?&]test/.test(location.search), TEST = HOOK && !/test=live/.test(location.search);
const canvas = document.getElementById('view'), store = safeStore(), career = new Career(store), players = new Players(store, career, SERVER ? new Server(SERVER, store) : new Device(store)), sound = guard(new Sound(G.base)), ui = new UI(career, players); Object.assign(G, { career, sound, ui, test: TEST });
function safeStore() { try { localStorage.getItem('x'); return localStorage; } catch { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem(k, v) { m.set(k, String(v)); }, removeItem(k) { m.delete(k); } }; } }

let renderer, scene, cam, ready = false, world = null, run = null, mode = 'load', last = 0, stamp = 0, scaleQ = 1, avg = 16.7, frames = 0, tried = null, fixed = false, synced = false, wait = null, from = 0;
const eye = new THREE.Vector3(0, 4, 6), look = new THREE.Vector3(0, .5, -5), F = { eye: new THREE.Vector3(), look: new THREE.Vector3(), intro: 1 }; G.lookAt = look; let roll = 0, jump = true, angle = '';
const setMode = (m) => { mode = G.mode = m; }, setRun = (r) => { run = G.run = r; };

// ---------- the places. The one you are in and the one that comes next are in memory; the rest is on disk
const places = new Map();
function load(c) { let p = places.get(c); if (!p) { const t0 = performance.now(); p = { c, world: null }; p.ready = WORLDS[CHAPTERS[c].id]().then(async (w) => { if (p.gone) { w.drop(); return null; } p.world = w; p.ms = Math.round(performance.now() - t0); return w; }); places.set(c, p); } return p.ready; }
function forget(keep) { for (const [c, p] of places) if (!keep.includes(c)) { places.delete(c); p.gone = true; if (p.world && p.world !== world) p.world.drop(); } }
function enter(c) {   // now
  const p = places.get(c); if (!p?.world) return false; if (world !== p.world) { const old = world; if (old) old.leave(); for (const q of G.pools) { q.begin(); q.end(); } world = G.world = p.world; world.ch = c; G.sparks.p.length = 0; G.rings.length = 0; world.enter(); sound.hits = world.hits || {}; jump = true; if (old) { const oc = old.ch; places.delete(oc); if (oc !== c) old.drop(); } } return true;
}

/* global TEXT_ASSETS */
if (typeof TEXT_ASSETS !== 'undefined' && TEXT_ASSETS) career.all = true;   // on the preview page every place is open; in the real game you row there first
async function boot() {
  renderer = G.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: TEST }); renderer.setClearColor(0x0b1020); renderer.info.autoReset = false; files.tell = (n) => ui.loading(1 - Math.exp(-n / 24)); scene = G.scene = new THREE.Scene(); cam = G.cam = new THREE.PerspectiveCamera(60, 1, .2, 2500); cam.layers.enable(1); G.at = new THREE.Vector3();
  const c = clamp(+(new URLSearchParams(location.search).get('chapter') || career.d.start || 0), 0, LAST_CHAPTER) | 0; from = c; G.crowd = Fans.load(G.base).then((q) => { G.fans = q; return q; }); const [env, f, pr] = await Promise.all([loadTexture(G.base + 'env.webp', false, { wrapS: THREE.RepeatWrapping }), G.crowd, Props.load(G.base), load(c), document.fonts ? document.fonts.ready : 0]); G.city = env; LIGHT.uEnv.value = env; G.fans = f; G.props = pr;
  setup(); size(); addEventListener('resize', () => { if (document.activeElement?.tagName === 'INPUT' && innerWidth === wide) return; size(); }); if (HOOK && !/[?&]gate/.test(location.search)) toMenu(); else toGate(); players.wake().then(() => { if (mode === 'menu') ui.m.fill(); }); ready = true; ui.loaded(); requestAnimationFrame(frame);
}
let wide = 0; function size() { wide = innerWidth; ui.lever.size(); const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2); let r = dpr * scaleQ; const cap = 2.6e6; if (w * h * r * r > cap) r = Math.sqrt(cap / (w * h)); renderer.setPixelRatio(r); renderer.setSize(w, h, false); cam.aspect = w / h; G.tall = h > w; G.rs = G.tall ? [Math.min(320, Math.round(w * .7)), Math.min(640, Math.round(h * .7))] : [Math.min(640, Math.round(w * .5)), Math.min(360, Math.round(h * .5))]; }

// ---------- modes
function demo() { const r = new Row(7, { chapter: from }); r.auto = true; r.t = r.waves[0].t0 + r.waves[0].pre * r.waves[0].beat - .3; return r; }
let gate = false, gateT = 0;
function idle(soft) {   // soft: a picture of the place already covers the screen
  setMode('menu'); wait = null; sound.silence(.6); calm(); setRun(demo()); G.vis = run.t; synced = false; const c = from, there = () => { enter(c); reveal = 3; }; if (places.get(c)?.world) { if (soft) there(); else { ui.cut(false); enter(c); } } else { if (!soft) ui.cut(true, c, true); load(c).then(() => { if (mode === 'menu' && from === c) there(); }).catch((e) => { console.error(e); ui.fail(e); }); } forget([c]); jump = true; tune();
}
function toMenu() { gate = false; idle(); ui.menu(from); }
function toGate() { gate = true; gateT = 0; idle(); ui.gate(); }
function tune() { if (mode === 'menu' && sound.ctx) { sound.theme(run.waves[0], run.t); } }   // in the menu the crew rows to the music of the place
function pick(c) { if (c === from || c > career.reached && !HOOK) return; from = c; career.d.start = c; career.save(); idle(true); }
function start(c = from) {
  gate = false; sound.unlock(); sound.silence(.1); from = typeof c === 'number' ? c : from; setMode('wait'); wait = null; const go = () => { calm(); setRun(new Row((Math.random() * 1e9) | 0, { chapter: from, bias: career.d.bias || 0 })); G.overT = 0; G.vis = 0; enter(from); jump = true; synced = false; setMode('run'); play(); sound.tone(110, 1.2, .16, 'sawtooth', 110.5); sound.tone(164.8, 1.1, .12, 'sawtooth', 165, .12); run.teach = career.d.taught || HOOK && !/teach/.test(location.search) ? -1 : 3; ui.play(run, run.teach > 0); reveal = 2; next(); };
  if (places.get(from)?.world) go(); else { ui.cut(true, from, true); forget([from]); load(from).then(go).catch((e) => { console.error(e); ui.fail(e); }); }
}
const next = () => { const c = run.wave.ch; forget([c, c + 1]); if (c < LAST_CHAPTER) setTimeout(() => { if (mode === 'run' && run.wave.ch === c) load(c + 1); }, TEST ? 0 : 2500); };
function over() { setMode('over'); G.overT = 0; const r = career.finish(run); sound.silence(.5); sound.miss(); setTimeout(() => { if (mode !== 'over') return; ui.over(run, r, { canRevive: run.revived === 0 && career.d.coins >= 100 }); if (r.record) { sound.good(); confetti(80); } }, TEST ? 30 : 1100); }
function revive() { if (!run || career.d.coins < 100) return; career.d.coins -= 100; career.save(); run.revive(); setMode('run'); synced = false; play(); ui.play(run, false); }
// lay the music under the game from this moment on; also used when a phone's sound wakes up late
function play() { sound.silence(.04); sound.begin(run.t); for (const n of run.notes) if (n.t > run.t + .02) n.snd = null; for (const w of [run.waves[run.k], run.waves[run.k + 1]]) if (w && w.end > run.t) sound.wave(w); }
function pause(on) { if (on && mode === 'run') { setMode('pause'); sound.ctx?.suspend(); ui.pause(true); } else if (!on && mode === 'pause') { setMode('run'); sound.ctx?.resume(); ui.pause(false); stamp = performance.now(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); players.flush(); if (mode === 'menu' || mode === 'over') sound.ctx?.suspend(); } else if (mode === 'menu' || mode === 'over') sound.ctx?.resume(); });

// ---------- the hand. Three ways, all of them right: touch when it says RO!, or put your thumb down before and pull when it says RO!,
// or never lift it and row: up with boom, boom, down with RO. Anywhere on the screen
let grip = null, frozen = null; const PULL = 16, seen = () => sound.running ? sound.latency : 0, when = (ts) => sound.running && sound.T0 === sound.T0 ? sound.now - clamp((performance.now() - ts) / 1000, 0, .2) - sound.latency : run.t + clamp((ts - stamp) / 1000, -.09, .06);   // judged on the sound card's clock, however slowly the picture is drawn
function ro(at) { if (frozen) { run.press(frozen.t + run.opt.bias); frozen = null; if (--run.teach === 0) { run.teach = -1; career.d.taught = true; career.save(); } } else run.press(at); drain(); }
canvas.addEventListener('pointerdown', (e) => {
  sound.unlock(); if (mode !== 'run') return; const at = when(e.timeStamp), g = grip = { id: e.pointerId, top: e.clientY, low: e.clientY, armed: true, tap: null }; if (frozen) { g.tap = { n: frozen, at }; return; }
  const n = run.todo()[0], off = run.off(at, n); if (run.open(at, n)) { if (off > -.08) { g.armed = false; g.low = e.clientY; ro(at); } else g.tap = { n, at }; } else { run.touch(at); drain(); }   // a little early: it may be a touch, it may be the start of a pull. Wait and see
});
canvas.addEventListener('pointermove', (e) => {
  if (!grip || e.pointerId !== grip.id || mode !== 'run') return; const g = grip, y = e.clientY; if (g.armed) g.top = Math.min(g.top, y); else { g.low = Math.max(g.low, y); if (y < g.low - PULL) { g.armed = true; g.top = y; } } const down = g.armed ? y - g.top : 0; ui.lever.drag(down); if (!g.armed || down < PULL) return;
  g.armed = false; g.low = y; g.tap = null; ui.lever.drag(0); ro(when(e.timeStamp));
});
const letGo = (e) => { if (!grip || e.pointerId !== grip.id) return; const g = grip; grip = null; ui.lever.drop(); if (mode !== 'run') return; if (g.tap && g.armed) ro(g.tap.at); if (run.hold) { run.release(when(e.timeStamp)); drain(); } }; for (const n of ['pointerup', 'pointercancel']) addEventListener(n, letGo);
const waited = () => { const g = grip; if (g?.tap && g.armed && !frozen && run.off(run.t, g.tap.n) > .04) { g.armed = false; ro(g.tap.at); g.tap = null; } };   // the finger just stayed: that was a touch
const teaching = () => { const n = run.teach > 0 && run.k >= 0 && run.todo()[0]; return n && n.type === 'ro' && run.t >= n.t - .17 ? n : null; };
addEventListener('keydown', (e) => { if (e.repeat || /INPUT/.test(e.target.tagName) || ui.m.stack.length) return; if (mode === 'menu' && /Arrow/.test(e.key)) return; if (mode === 'run' && [' ', 'ArrowDown', 's', 'Enter'].includes(e.key)) { e.preventDefault(); ro(when(e.timeStamp)); } else if ((e.key === ' ' || e.key === 'Enter') && document.activeElement?.tagName !== 'BUTTON') { if (mode === 'menu') { if (gate) toMenu(); else document.getElementById('go').click(); } else if (mode === 'over' && G.overT > 1.2) start(); } else if (e.key === 'Escape') pause(mode === 'run'); });
addEventListener('keyup', () => { if (run?.hold && mode === 'run' && !grip) { run.release(when(performance.now())); drain(); } });
ui.on({ start: () => start(), pick, menu: toMenu, enter: () => { if (gate) toMenu(); else ui.m.fill(); }, front: toGate, again: () => start(run ? run.wave.ch : from), first: () => start(0), revive, practice: () => { career.d.taught = false; career.save(); start(0); }, pause: () => pause(mode === 'run'), sound: () => { career.d.sound = !career.d.sound; career.save(); sound.toggle(career.d.sound); return career.d.sound; },
  tick: (big) => { sound.hit('knock', big ? .5 : .28, 0, big ? 1.25 : 1.9); if (big) sound.drum(.35, 1.3); }, buzz: () => buzz(30), spoken: () => ui.soundIcon(), changed: () => { sound.on = career.d.sound; sound.toggle(sound.on); from = clamp(career.d.start || 0, 0, career.reached) | 0; } }); sound.on = career.d.sound;
addEventListener('pointerup', () => { if (mode !== 'menu') return; const fresh = !sound.ctx; sound.unlock(); if (fresh) tune(); }, true);
const buzz = (ms) => { if (career.d.buzz !== false) try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };

// ---------- boom, boom, RO by the clock itself, exactly on the beat, before and whatever your hand does
function onBeat() {
  for (const n of beats()) { if (n.shown || n.t > G.vis) continue; n.shown = true; if (G.vis - n.t > .4) continue; const w = n.w, U = w.notes.filter((m) => m.u === n.u), sp = U[1].t - U[0].t, side = n.type === 'L' || n.type === 'R' ? n.type : null;
    if (n.type === 'drum') { const second = n === U[1]; move(null, second ? 1 : .64, Math.min(.24, sp * .62)); G.lastBoom = G.vis; G.kick = Math.max(G.kick, .22); G.rings.push({ t: G.t, a: .5 }); if (n.b >= w.c) { G.shake = Math.max(G.shake, .25); G.dark *= .8; } world.drum(second, n); continue; }
    if (n.hit < 0) continue; move(side, .30, n.type === 'big' ? .26 : Math.min(.22, sp * .7)); G.lastRo = G.vis; if (n.fx) pulled(n.fx); else n.wait = true; }
}
// ---------- what happened, turned into sound, water and light
function drain() {
  const loud = mode === 'run', ev = run.ev.splice(0); for (const e of ev) switch (e.type) {
    case 'wave': if (loud) sound.wave(run.waves[run.k + 1]); break;
    case 'chapter': if (loud && run.k > 0) arrive(e.w.ch); break;
    case 'closed': if (loud) { ui.horns(e.c, e.stars); sound.good(); } break;
    case 'along': if (loud) { buzz(8); ui.lever.along(); } G.rings.push({ t: G.t, a: .8 }); break;
    case 'soon': if (loud) { sound.off(); ui.soon(e.hush); } break;
    case 'pull': case 'big': if (loud) { buzz(e.type === 'big' ? 70 : e.perfect ? 22 : 12); if (!e.echo) ui.hit(e); } if (e.n.shown) pulled(e); else e.n.fx = e; break;   // the water waits for the beat
    case 'held': world.pulled({ ...e, perfect: false }, null); if (loud) ui.stroke('held', e.points); break;
    case 'early': if (loud) { sound.choke(e.n); ui.stroke('early', 0); } break;
    case 'miss': { const side = e.n.type === 'L' || e.n.type === 'R' ? e.n.type : null; move(side, e.n.shown ? .56 : .30, .42, true); e.n.shown = true; if (e.n.type === 'big') G.bigT = -9; world.miss?.(e); if (loud) { for (const m of run.unit(e.n)) if (m.type !== 'drum') sound.choke(m); sound.miss(); buzz(35); ui.miss(e); G.shake = Math.max(G.shake, .3); } break; }
    case 'over': if (loud) over(); break;
  }
}
function pulled(e) {   // the pull itself: water, light, and what it brings about in this place
  const n = e.n, loud = mode === 'run', side = n.type === 'L' || n.type === 'R' ? n.type : null; if (e.type === 'big') { G.bigT = G.t; G.flash = 1; G.shake = .8; G.kick = 1.6; for (let i = 0; i < 4; i++) G.rings.push({ t: G.t + i * .13, a: 1.4, big: 1 }); world.big(e); if (loud) { sound.cheer(1.9, .32 + .1 * clamp(Math.log10(world.people() + 1) / 4)); ui.big(e, run); } return; }
  G.kick = Math.max(G.kick, e.perfect ? .85 : .5); if (side) G.sway += side === 'L' ? 1 : -1; world.pulled(e, side); if (loud) { if (world.wet !== false) sound.splash(e.perfect ? 1 : .4); if (!e.echo) ui.stroke(e.perfect ? 'perfect' : 'good', e.points); }
}
// from one place to the next: white light over everything while the scenery is changed
function arrive(c) { const here = () => { wait = null; enter(c); reveal = 3; next(); }; if (places.get(c)?.world) return here(); wait = c; ui.cut(true, c, true); load(c).then(() => { if (wait === c) here(); }).catch((e) => { console.error(e); ui.fail(e); }); }
// the light goes only after the new place has really been drawn
let reveal = 0; function unveil() { if (reveal && --reveal === 0) { ui.cut(false); if (mode === 'menu') ui.m.ready(from); if (mode === 'run' && run.wave.pre && run.beat < run.wave.pre) ui.story(run.wave.ch); } }

function picture(dt) {
  G.dt = dt; for (const p of G.pools) p.begin(); G.decals.begin(); const w = G.w = run.wave, B = G.B = run.beat; G.vis = run.t - (mode === 'run' ? seen() : 0); if (mode !== 'over') onBeat(); G.beat = w ? (G.vis - w.t0) / w.beat : G.vis / .68; G.hush = run.hush && mode !== 'over' ? 1 : 0; G.since = G.t - G.bigT; G.at.copy(cam.position);
  G.dark += ((G.hush ? .85 : 0) - G.dark) * (1 - Math.exp(-dt * (G.hush ? 3.4 : 14))); G.flash *= Math.exp(-dt * 3.2); G.kick *= Math.exp(-dt * 6.5); G.shake *= Math.exp(-dt * 5); G.sway *= Math.exp(-dt * 2.6); G.roar = G.since > .5 && G.since < 2.6 && mode !== 'over' ? smooth((G.since - .5) / .3) * smooth((2.6 - G.since) / .4) : 0; LIGHT.uExpo.value = (1 - (world.dim ?? .62) * G.dark + G.flash * .6) * (world.expo ?? 1);
  if (mode === 'run' && w.last && B > w.big + 2.7 && !run.leaving) { run.leaving = true; ui.cut(true, w.ch + 1); } else if (B < w.big) run.leaving = false;
  if (mode !== 'over') sound.air(world.air || null); if (mode === 'run' && run.hush && !w.swelled) { w.swelled = true; sound.swell(w.t0 + w.big * w.beat); }
  world.draw(dt); for (const p of G.pools) p.end(); G.decals.end(); camera(dt, w, B); G.fans.time.value = G.t; G.fans.wind.value = world.wind ?? .10 + clamp(run.v / 30) * .25; G.sparks.update(dt, run.v * dt * (world.pace ?? 1)); renderer.info.reset(); world.mirror?.(G.rs); renderer.render(scene, cam);
}
const FILM = [['run', 11, 1], ['menu', 9], ['run', 12], ['over', 9]];
function film(dt) { gateT += dt; const all = FILM.reduce((a, f) => a + f[1], 0); let t = gateT % all, i = 0; while (t >= FILM[i][1]) t -= FILM[i++][1]; const [as, d, fly] = FILM[i], real = G.mode, hush = G.hush, since = G.since; G.mode = as; G.hush = 0; G.since = 99; if (fly) F.intro = clamp(t / (d - 1)); const v = world.view(F); G.mode = real; G.hush = hush; G.since = since; F.eye.x += Math.sin(gateT * .23) * .22; F.eye.y += Math.sin(gateT * .31) * .08; return { ...v, shot: 'film' + i }; }
function camera(dt, w, B) {
  F.intro = mode === 'run' && w.pre && run.k >= 0 ? clamp((B + .0) / (w.pre + 1)) : mode === 'run' && run.k < 0 ? 0 : 1; const { fov, quick, roll: r = 0, shot = '' } = gate ? film(dt) : world.view(F); if (shot !== angle) { angle = shot; jump = true; } const k = jump ? 1 : 1 - Math.exp(-dt * quick); eye.lerp(F.eye, k); look.lerp(F.look, k); roll = lerp(roll, r, jump ? 1 : 1 - Math.exp(-dt * 6)); jump = false; const jit = G.shake * .14; cam.position.set(eye.x + G.sway * .10 + (Math.random() - .5) * jit, eye.y + (Math.random() - .5) * jit, eye.z - G.kick * .22); cam.fov = fov + G.kick * 1.6; cam.up.set(G.sway * .012 + Math.sin(roll), Math.cos(roll), 0).normalize(); cam.lookAt(look);
  if (TEST && window.RR.cam) { const [a, b, c, d, e, f, g] = window.RR.cam; cam.position.set(a, b, c); look.set(d, e, f); cam.fov = g || 40; cam.up.set(0, 1, 0); cam.lookAt(look); } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
function frame(now) {
  if (!TEST) requestAnimationFrame(frame); const real = now - last; last = now; tick(clamp(real / 1000, 0, .05));
  // if a phone cannot keep up, draw slightly fewer pixels; nothing is ever removed from the scene. If that does not help
  // (a battery saver holding the screen at 30), go straight back to full sharpness and leave it there.
  if (mode === 'run' && real < 200 && !fixed) { avg += (real - avg) * .03; if (++frames < 100) return; if (tried && avg > tried[0] * .92) { scaleQ = tried[1]; fixed = true; size(); } else if (avg > 20.5 && scaleQ > .6) { tried = [avg, scaleQ]; scaleQ *= .85; frames = 0; size(); } else { tried = null; frames = 0; } }
}
let held = false; function hold(on) { if (on === held) return; held = on; if (on) sound.ctx?.suspend(); else { sound.ctx?.resume(); stamp = performance.now(); synced = false; } }
function tick(dt) {
  stamp = performance.now(); if (mode === 'wait' || !world) return; if (mode !== 'pause') G.t += dt;
  if (mode === 'run') { const place = wait !== null && run.beat > run.wave.pre - 2.5; frozen = place || wait !== null ? null : teaching(); hold(place || !!frozen); if (place) return; if (frozen) { ui.hud(run, run.t, dt, true); picture(dt); unveil(); return; } waited(); } else if (held && mode !== 'pause') hold(false);   // the next place is still on its way, or the game waits for your first pulls: the song waits too
  if (mode === 'run' || mode === 'menu') {
    let d = dt; if (mode === 'run') sound.watch(dt); if (mode === 'run' && !TEST && sound.running) { let err = sound.now - (run.t + dt); if (!(Math.abs(err) < .35)) { play(); err = 0; } if (!synced || Math.abs(err) > .07) { d = Math.max(0, dt + err); synced = true; } else d = Math.max(0, dt + err * .12); }   // the sound card leads, the picture follows
    const was = run.s; run.slack = mode === 'run' && !TEST ? Math.min(.3, d + sound.latency) : 0; run.step(Math.min(d, .5)); if (run.auto) { for (const n of run.todo()) if (run.t >= n.t) run.press(run.t); if (run.k > 0) { const v = run.v; setRun(demo()); run.v = v; run.ev.length = 0; G.vis = run.t; tune(); } } G.S += (run.s - was) * (mode === 'menu' ? .3 : 1); if (wait === null) drain(); if (mode === 'run') { for (const g of career.check(run)) { sound.good(); ui.goal(g); } sound.ahead(run.next(6), world.people()); ui.hud(run, G.vis, dt); } else if (!gate) ui.idle(run, G.vis, dt);
  } else if (mode === 'over') { G.overT += dt; ui.rest(G.t, dt); run.v *= Math.exp(-dt); G.S += run.v * dt; }
  if (wait === null) { picture(mode === 'pause' ? 0 : dt); unveil(); }
}
boot().catch((e) => { console.error(e); ui.fail(e); });
if (HOOK) window.RR = { get frozen() { return frozen; }, G, players, toGate, get s() { return { mode, run, t: G.t, S: G.S, world, career, scaleQ, places: [...places.values()].map((p) => [p.c, !!p.world, p.ms]), info: renderer?.info.render, memory: renderer?.info.memory }; }, tick, start, toMenu, pick, load, sound, ui, press: () => { run.press(run.t); drain(); }, letGo: () => { run.release(run.t); drain(); }, drain, renderer: () => renderer, get ready() { return ready; }, when, parts() { const o = {}; scene.traverse((q) => { if (!q.isMesh || !q.visible) return; const i = q.geometry.index, n = q.geometry.isInstancedBufferGeometry ? q.geometry.instanceCount : 1, k = (q.name || 'scene') + ':' + q.layers.mask; o[k] = (o[k] || 0) + (i || q.geometry.attributes.position).count / 3 * n; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, v]) => k + '=' + Math.round(v)).join(' '); }, lost: () => Object.fromEntries(G.pools.filter((p) => p.lost).map((p) => [p.name || p.mesh.name, p.lost])), over: () => { run.takt = 0; run.hurt(1); drain(); } };
