import * as THREE from 'three';
import { LIGHT, loadTexture, files } from './light.js';
import { Fans } from './fans.js';
import { Props } from './props.js';
import { City, BLOCK, GAP, timesSquare } from './city.js';
import { Decals, Sparks } from './fx.js';
import { Row, BIG, isShip } from './row.js';
import { Career, EXTRA } from './goals.js';
import { Sound, guard } from './sound.js';
import { UI } from './ui.js';

const BASE = 'assets/', KINDS = ['lars', 'ingrid', 'bjorn'], HOOK = /[?&]test/.test(location.search), TEST = HOOK && !/test=live/.test(location.search);
const rnd = (a) => { const x = Math.sin(a * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); }, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const canvas = document.getElementById('view'), career = new Career(safeStore()), sound = guard(new Sound(BASE)), ui = new UI(career);
function safeStore() { try { localStorage.getItem('x'); return localStorage; } catch { return { getItem: () => null, setItem() {} }; } }

const pools = []; let renderer, scene, cam, fans, props, city, decals, sparks, hero, folk, P = {}, ready = false;
let mode = 'load', run = null, t = 0, last = 0, stamp = 0, scaleQ = 1, avg = 16.7, frames = 0, tried = null, fixed = false, overT = 0, synced = false;
let shipK = 0, flood = 0, dark = 0, flash = 0, kick = 0, shake = 0, sway = 0, bigT = -9, warmth = 0, S = 0; const eye = new THREE.Vector3(0, 4, 6), look = new THREE.Vector3(0, .5, -5), eyeT = new THREE.Vector3(), lookT = new THREE.Vector3();

async function boot() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: TEST }); renderer.setClearColor(0xc98d5c); renderer.info.autoReset = false; files.tell = (n) => ui.loading(Math.min(1, n / 31));
  const [env, f, pr, c] = await Promise.all([loadTexture(BASE + 'env.webp', false, { wrapS: THREE.RepeatWrapping }), Fans.load(BASE), Props.load(BASE), City.load(BASE, renderer), document.fonts ? document.fonts.ready : 0]);
  LIGHT.uEnv.value = env; fans = f; props = pr; city = c; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(60, 1, .2, 420); cam.layers.enable(1); city.vcam.layers.enable(2); scene.add(city.group);
  // layer 0: seen and mirrored in the road, 1: seen only, 2: mirrored only (a lighter double)
  const add = (p, layer = 0) => { pools.push(p); p.mesh.name = p.name; p.mesh.layers.set(layer); scene.add(p.mesh); return p; };
  hero = {}; folk = {}; for (const k of KINDS) { const a = add(fans.pool(k, 0, 2), 1), b = add(fans.pool(k, 1, 2), 2); hero[k] = (...q) => { a.put(...q); b.put(...q); }; const full = add(fans.pool(k, 1, 24), 1), near = add(fans.pool(k, 2, 40), 1), mid = add(fans.pool(k, 3, 60), 0), low = add(fans.pool(k, 4, 150), 1), mir = add(fans.pool(k, 3, 60), 2); folk[k] = (x, y, z, ...q) => { if (z > -9) { (z > -3.2 && Math.abs(x) < 6.5 ? full : near).put(x, y, z, ...q); mir.put(x, y, z, ...q); } else if (z > -17) mid.put(x, y, z, ...q); else low.put(x, y, z, ...q); }; }
  const max = { fence: 60, lamp: 12, taxi: 26, sedan: 26, truck: 16, van: 20, bus: 12, hotdog: 12, signal: 3, hydrant: 5, bin: 6, steam: 4, ship: 3, oar: 52, drum: 2 };
  for (const k in max) { const M = max[k]; if (!props.geo[k].lo) { const p = add(props.pool(k, M), ['hydrant', 'bin', 'steam'].includes(k) ? 1 : 0); P[k] = (...q) => p.put(...q); continue; } const small = ['fence', 'lamp', 'signal'].includes(k), full = add(props.pool(k, M), 1), low = add(props.pool(k, M, true), small ? 1 : 0), mir = small ? null : add(props.pool(k, M, true), 2), near = k === 'ship' ? -20 : small ? -12 : -26; P[k] = (x, y, z, ...q) => { if (z > near) { full.put(x, y, z, ...q); mir?.put(x, y, z, ...q); } else low.put(x, y, z, ...q); }; }
  decals = new Decals(260); sparks = new Sparks(340); for (const o of [decals, sparks]) { o.mesh.layers.set(1); scene.add(o.mesh); }
  size(); addEventListener('resize', size); toMenu(); ready = true; ui.loaded(); requestAnimationFrame(frame);
}
function size() { const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2); let r = dpr * scaleQ; const cap = 2.6e6; if (w * h * r * r > cap) r = Math.sqrt(cap / (w * h)); renderer.setPixelRatio(r); renderer.setSize(w, h, false); cam.aspect = w / h; const p = h > w; city.rs = p ? [Math.min(320, Math.round(w * .7)), Math.min(640, Math.round(h * .7))] : [Math.min(640, Math.round(w * .5)), Math.min(360, Math.round(h * .5))]; }

// ---------- the people in the boat. Fixed places on the street, widest at the drum and pointed at the bow; or benches in the longships
const SLOTS = []; for (let j = 0; j < 19; j++) for (const x of [-3.5, -2.5, -1.5, -.5, .5, 1.5, 2.5, 3.5]) SLOTS.push({ x: x * .98, z: -1.75 - j * 1.10 - (Math.abs(x) - .5) * .16, p: j + 2.7 * (Math.abs(x) - .5) + (x > 0 ? .01 : 0), j }); SLOTS.sort((a, b) => a.p - b.p); SLOTS.length = 92;
const SHIP_Z = -7.6, SHIP_GAP = 24.5, halfBeam = (u) => 2.05 * (1 - Math.abs(u) ** 2.3) ** .75 * .96 + .03;
const SEATS = []; for (let s = 0; s < 3; s++) for (let i = 0; i < 8; i++) for (const sd of [1, -1]) { const u = -.62 + 1.24 * i / 8; SEATS.push({ x: sd * Math.min(.74, halfBeam(u - .07) * .42), z: SHIP_Z - s * SHIP_GAP - u * 10.5, sd, u, s, w: halfBeam(u) }); }
const crew = [], leaving = [], rings = [], flying = [], traffic = new Map(); let nextId = 3, pace = 0;
const person = (i) => ({ id: i, kind: KINDS[((i % 3) + 3) % 3], seed: i * 1.7, jersey: rnd(i * 3.1) < .13 ? 1 : rnd(i * 4.3) < clamp((i - 40) / 160, 0, .34) ? 2 + Math.floor(rnd(i * 6.1) * 5) : 0, skin: Math.floor(rnd(i * 7.7) * 4) / 3 * .9, scale: .95 + rnd(i * 5) * .09, ph: rnd(i * 2.3), lag: rnd(i * 9.1), side: i % 2 ? 1 : -1 });
const fits = () => shipK > .5 || run?.wave?.ship ? SEATS.length : SLOTS.length;
function sync(dt) { const n = Math.min(mode === 'over' ? Math.max(run.crew, Math.min(run.peak, 44)) : run.crew, fits()); pace -= dt; while (crew.length < n && pace <= 0) { const q = person(nextId++), sl = SLOTS[Math.min(crew.length, SLOTS.length - 1)]; q.side = Math.sign(sl.x); q.fz = sl.z + (rnd(nextId) - .5) * 7; q.t0 = t; q.dur = .85 + rnd(nextId * 3) * .5; crew.push(q); pace += n - crew.length > 14 ? .018 : .05; } if (pace < 0) pace = 0; while (crew.length > n) { const q = crew.pop(); q.t1 = t; leaving.push(q); } }
function seat(n) { crew.length = leaving.length = rings.length = flying.length = 0; for (let i = 0; i < n; i++) { const q = person(nextId++); q.t0 = -99; q.dur = 1; crew.push(q); } }

// ---------- boom, boom, RO, as the bodies do it: on the first boom everybody comes forward, on the second they reach out, on the RO they pull.
// One movement per side of the boat, each body a hair behind the next. 0: arms far out. .30: pulled through, lying back. on to 1: forward again
const still = { from: 1, to: 1, t0: -9, dur: .1, miss: false }, body = { L: [still, still], R: [still, still] }; let vis = 0;
const at = (g, T) => lerp(g.from, g.to, smooth((T - g.t0) / g.dur));
function move(side, to, dur, miss = false) { for (const s of side ? [side] : ['L', 'R']) { const g = body[s][0]; let from = at(g, vis); if (to <= .30) { from = from >= .999 ? 0 : from > .30 ? .30 * (1 - (from - .30) / .70) : from; } else if (from < .30) from = to >= .999 && from < .05 ? 1 : .30 + .70 * (1 - from / .30); if (from > to && to > .30) to = from; body[s] = [{ from, to, t0: vis, dur, miss }, g]; } }
function phase(q, side, late = 0) { const [g, was] = body[side], T = vis - late - q.lag * (g.miss ? .30 : .045), v = T >= g.t0 ? at(g, T) : at(was, T), w = g.miss && T >= g.t0 ? v * (.45 + .5 * q.ph) : v; return w >= .999 ? 0 : w; }
const toShip = (p) => p < .30 ? p / .30 * .42 : .42 + (p - .30) / .70 * .58;
// you at the drum: sticks down on every boom, both arms up on the RO
let lastRo = -9; function drumPhase() { const T = vis; let a = -9, b = 1e9; for (const n of beats()) if (n.type === 'drum') { if (n.t <= T) a = Math.max(a, n.t); else b = Math.min(b, n.t); } const since = T - a, till = b - T; return till < .16 ? lerp(.5, 1, smooth(1 - till / .16)) : Math.min(.5, since / .26 * .5); }
const beats = () => { const o = []; for (const w of [run.waves[run.k], run.waves[Math.max(0, run.k + 1)]]) if (w) o.push(...w.notes); return o; };
// what the clock brings by itself, exactly on the beat, before and whatever your hand does
function onBeat() {
  for (const n of beats()) { if (n.shown || n.t > vis) continue; n.shown = true; if (vis - n.t > .4) continue; const w = n.w, U = w.notes.filter((m) => m.u === n.u), sp = U[1].t - U[0].t, side = n.type === 'L' || n.type === 'R' ? n.type : null;
    if (n.type === 'drum') { const second = n === U[1]; move(null, second ? 1 : .64, Math.min(.24, sp * .62)); kick = Math.max(kick, .22); rings.push({ t, a: .5 }); if (n.b >= w.c) { shake = Math.max(shake, .25); dark *= .8; } continue; }
    if (n.hit < 0) continue; move(side, .30, n.type === 'big' ? .26 : Math.min(.22, sp * .7)); lastRo = vis; if (n.fx) pulled(n.fx); else n.wait = true; }
}

// ---------- modes
function fresh() { shipK = 0; bigT = -9; dark = flash = kick = shake = 0; traffic.clear(); body.L = [still, still]; body.R = [still, still]; lastRo = -9; vis = 0; }
function toMenu() { mode = 'menu'; sound.silence(.6); fresh(); run = new Row(7, { crew: 40 }); run.auto = true; seat(48); S = 20; warmth = .7; synced = false; ui.menu(); }
function start() { sound.unlock(); sound.silence(.1); fresh(); const lead = career.d.lead; run = new Row((Math.random() * 1e9) | 0, { crew: EXTRA[lead], bias: career.d.bias || 0 }); seat(run.crew); mode = 'run'; overT = 0; S = 6; warmth = 0; synced = false; play(); sound.tone(110, 1.2, .16, 'sawtooth', 110.5); sound.tone(164.8, 1.1, .12, 'sawtooth', 165, .12); ui.play(run, career.d.runs < 2); }
function over() { mode = 'over'; overT = 0; const r = career.finish(run); sound.silence(.5); sound.miss(); setTimeout(() => { if (mode !== 'over') return; ui.over(run, r, { canRevive: run.revived === 0 && career.d.coins >= 100 }); if (r.record) { sound.good(); confetti(80); } }, TEST ? 30 : 1100); }
function revive() { if (!run || career.d.coins < 100) return; career.d.coins -= 100; career.save(); run.revive(); mode = 'run'; synced = false; play(); ui.play(run, false); }
// lay the music under the game from this moment on; also used when a phone's sound wakes up late
function play() { sound.silence(.04); sound.begin(run.t); for (const n of run.notes) if (n.t > run.t + .02) n.snd = null; for (const w of [run.waves[run.k], run.waves[run.k + 1]]) if (w && w.end > run.t) sound.wave(w); }
function pause(on) { if (on && mode === 'run') { mode = 'pause'; sound.ctx?.suspend(); ui.pause(true); } else if (!on && mode === 'pause') { mode = 'run'; sound.ctx?.resume(); ui.pause(false); stamp = performance.now(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

// ---------- the hand: touch or pull down on the RO. Keep the finger down and it works like a real oar: up to reach, down to pull
let grip = null; const seen = () => sound.running ? sound.latency : 0, when = (ts) => sound.running && sound.T0 === sound.T0 ? sound.now - clamp((performance.now() - ts) / 1000, 0, .2) - sound.latency : run.t + clamp((ts - stamp) / 1000, -.09, .06);   // judged on the sound card's clock, however slowly the picture is drawn
function press(ts, side) { if (mode !== 'run') return; run.press(when(ts || performance.now()), side); drain(); }
canvas.addEventListener('pointerdown', (e) => { sound.unlock(); if (mode !== 'run') return; grip = { id: e.pointerId, top: e.clientY, low: e.clientY, armed: false, side: e.clientX < innerWidth / 2 ? 'L' : 'R' }; press(e.timeStamp, grip.side); });
canvas.addEventListener('pointermove', (e) => { if (!grip || e.pointerId !== grip.id || mode !== 'run') return; const y = e.clientY; if (!grip.armed) { grip.low = Math.max(grip.low, y); if (y < grip.low - 16 && !run.hold) { grip.armed = true; grip.top = y; } } else { grip.top = Math.min(grip.top, y); if (y > grip.top + 14) { grip.armed = false; grip.low = y; press(e.timeStamp, e.clientX < innerWidth / 2 ? 'L' : 'R'); } } });
const letGo = (e) => { if (grip && e.pointerId === grip.id) { grip = null; if (run?.hold && mode === 'run') { run.release(when(e.timeStamp)); drain(); } } }; for (const n of ['pointerup', 'pointercancel']) addEventListener(n, letGo);
addEventListener('keydown', (e) => { if (e.repeat) return; const L = e.key === 'ArrowLeft' || e.key === 'a', R = e.key === 'ArrowRight' || e.key === 'd', any = e.key === ' ' || e.key === 'ArrowDown' || e.key === 's'; if ((L || R || any) && mode === 'run') { e.preventDefault(); const n = run.next()[0]; press(e.timeStamp, L ? 'L' : R ? 'R' : n && n.type === 'R' ? 'x' : 'L'); } else if ((e.key === ' ' || e.key === 'Enter') && document.activeElement?.tagName !== 'BUTTON') { if (mode === 'menu') start(); else if (mode === 'over' && overT > 1.2) start(); } else if (e.key === 'Escape') pause(mode === 'run'); });
addEventListener('keyup', () => { if (run?.hold && mode === 'run' && !grip) { run.release(when(performance.now())); drain(); } });
ui.on({ start, menu: toMenu, again: start, revive, pause: () => pause(mode === 'run'), sound: () => { career.d.sound = !career.d.sound; career.save(); sound.toggle(career.d.sound); return career.d.sound; } }); sound.on = career.d.sound;
const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };

// ---------- what happened, turned into sound, water and light
function drain() {
  const loud = mode === 'run', ev = run.ev.splice(0); for (const e of ev) switch (e.type) {
    case 'wave': if (loud) sound.wave(run.waves[run.k + 1]); break;
    case 'drum': if (loud) { buzz(e.perfect ? 14 : 8); ui.hit(e.n); } rings.push({ t, a: e.perfect ? .9 : .5 }); break;
    case 'skip': if (loud) ui.hit(e.n); break;
    case 'pull': case 'big': if (loud) { buzz(e.type === 'big' ? 70 : e.perfect ? 22 : 12); ui.hit(e.n); } if (e.n.shown) pulled(e); else e.n.fx = e; break;   // the water waits for the beat
    case 'held': wake(null, .8); if (loud) ui.stroke('held', e.joined, run); break;
    case 'early': if (loud) { sound.choke(e.n); sound.off(); ui.stroke('early', 0, run); } break;
    case 'miss': { const side = e.n.type === 'L' || e.n.type === 'R' ? e.n.type : null; move(side, e.n.shown ? .56 : .30, .42, true); e.n.shown = true; if (e.n.type === 'big') bigT = -9; if (loud) { sound.choke(e.n); sound.miss(); buzz(35); ui.hit(e.n); ui.miss(e); shake = Math.max(shake, .3); } break; }
    case 'off': if (loud && !e.soft) { sound.off(); ui.stroke(e.hush ? 'hush' : 'off', 0, run); } break;
    case 'street': if (loud) ui.street(e.n); break; case 'over': if (loud) over(); break;
  }
}
function pulled(e) {   // the pull itself: water, light, and the people it brings
  const n = e.n, loud = mode === 'run', side = n.type === 'L' || n.type === 'R' ? n.type : null; if (e.type === 'big') { bigT = t; flash = 1; shake = .8; kick = 1.6; for (let i = 0; i < 4; i++) rings.push({ t: t + i * .13, a: 1.4, big: 1 }); wake(null, 2.2); push(75); if (loud) { sound.cheer(1.9, .32 + .1 * Math.min(1, run.crew / 200)); confetti(e.perfect ? 110 : 60); ui.big(e, run); } return; }
  wake(side, e.perfect ? 1.1 : .7); kick = Math.max(kick, e.perfect ? .85 : .5); if (side) sway += side === 'L' ? 1 : -1; push(e.perfect ? 20 : 15); if (loud) { sound.splash(e.perfect ? 1 : .4); ui.stroke(e.perfect ? 'perfect' : 'good', e.joined, run); }
}
const wake = (side, k) => { const long = shipK > .5, w = long ? 2.6 : hull + .1, len = long ? 20 : Math.min(20, 3 + rows * 1.1); for (let i = 0; i < 16 * k; i++) { const s = side ? (side === 'L' ? -1 : 1) : i % 2 ? 1 : -1, z = 1 - Math.random() * len; sparks.add({ x: s * (w + Math.random() * (long ? 2.6 : .7)), y: .1, z, vx: s * (.6 + Math.random() * 2), vy: 1.6 + Math.random() * 2.6 * Math.min(1.4, .5 + k * .6), vz: 1.5 + run.v * .3, g: 12, life: .55 + Math.random() * .3, size: .16 + Math.random() * .12, grow: 1.6, c: [1.0, .92, .84], a: .62 }); } };
const confetti = (n) => { const C = [[.85, .03, .08], [.9, .9, .9], [.02, .06, .4], [1, .7, .15]]; for (let i = 0; i < n; i++) sparks.add({ x: (Math.random() - .5) * 14, y: 5 + Math.random() * 6, z: -1 - Math.random() * 22, vx: (Math.random() - .5) * 1.4, vy: -.6, vz: 0, g: 1.1, drag: .6, life: 3 + Math.random() * 1.6, k: 1, size: .13 + Math.random() * .09, rot: Math.random() * 6, spin: 4 + Math.random() * 7, c: C[i % 4] }); };
// traffic in the way of the boat is simply rowed aside
let rows = 4, hull = 1.6; const bow = () => shipK > .5 ? SHIP_Z - 12 : -3.5 - rows * 1.1;
function push(reach) { const b = bow(); for (const list of traffic.values()) for (const o of list) { const z = -(o.s - S); if (!o.gone && z > b - reach && z < 6) away(o, z); } }
function away(o, z) { o.gone = true; const side = o.x < 0 ? -1 : o.x > 0 ? 1 : (rnd(o.s) < .5 ? -1 : 1), big = o.k === 'bus' || o.k === 'truck' || o.k === 'van'; flying.push({ ...o, z, side, vx: side * (big ? 5.5 : 7), vy: big ? 3.4 : 5, a: 0, b: 0, va: (rnd(o.s * 3) - .5) * 1.6, vb: -side * (big ? .7 : 1.3), t: 0 }); }

// ---------- the street
const SEDAN = [[.5, .52, .56], [.05, .05, .06], [.55, .04, .04], [.06, .12, .3], [.75, .74, .7]], LEN = { taxi: 4.7, sedan: 4.7, truck: 7.7, van: 7.7, bus: 11.8, hotdog: 2 }, spirit = new Map();
function vehicle(k, x, y, z, yaw, a, b, seed) { if (k === 'sedan') { const c = SEDAN[Math.floor(rnd(seed) * 5)]; P.sedan(x, y, z, yaw, a, b, 1, 0, c[0] * 2.4, c[1] * 2.4, c[2] * 2.4, 1); } else P[k](x, y, z, yaw, a, b); if (y < .5) decals.put(k === 'hotdog' ? 0 : 3, x, 0, z + .2, 2.7, LEN[k] * 1.25, .85 * (1 - y)); }
const jam = (b) => { let l = traffic.get(b); if (!l) { l = []; if (b > 0 || S > 40) for (let i = 0; i < 5; i++) { const r = rnd(b * 23 + i * 7.1), s = b * BLOCK + 8 + i * 20 + r * 9; for (const x of r < .35 ? [-2.4, 2.4] : [(Math.floor(r * 29) % 3 - 1) * 2.4]) l.push({ s, x, k: ['taxi', 'taxi', 'sedan', 'hotdog', 'taxi', 'bus', 'sedan', 'van'][Math.floor(rnd(s * 1.3 + x) * 8)], yaw: rnd(s) < .75 ? Math.PI : 0, id: s }); } traffic.set(b, l); if (traffic.size > 5) traffic.delete(traffic.keys().next().value); } return l; };
function street(beatPh, hush) {
  const b0 = Math.floor((S - 12) / BLOCK), b1 = Math.floor((S + 150) / BLOCK), z = (s) => -(s - S), bob = flood > .5 ? flood : 0;
  for (let b = b0; b <= b1; b++) {
    const s0 = b * BLOCK, len = BLOCK - GAP; if (!spirit.has(b)) { spirit.set(b, warmth); if (spirit.size > 8) spirit.delete(spirit.keys().next().value); } const W = spirit.get(b), rowsHere = timesSquare(b) || rnd(b * 5.7) < W, seats = Math.round(8 + 16 * Math.max(W, timesSquare(b) ? .35 : 0)), stand = .20 + .34 * W + (timesSquare(b) ? .12 : 0);
    if (z(s0 + len) < -9 || shipK < .1) P.signal(7.5, .15, z(s0 + len - 1.2), 0);
    for (let i = 0; i < 4; i++) for (const sd of [1, -1]) { const s = s0 + 9 + i * 25 + (sd < 0 ? 12 : 0); if (z(s) < 7 && z(s) > -120) { P.lamp(sd * 7.35, .15, z(s), sd > 0 ? 0 : Math.PI); decals.put(2, sd * 5.4, 0, z(s), 7, 7, .16 * (1 - dark * .6), 1, .72, .4); } }
    for (const sd of [1, -1]) { const s1 = s0 + 20 + 40 * rnd(b + sd); if (z(s1) < 6 && z(s1) > -70) { P.hydrant(sd * 7.25, .15, z(s1)); P.bin(sd * 7.35, .15, z(s1 + 15)); } }
    for (const sd of [1, -1]) for (let i = 0; i < 41; i++) { const s = s0 + 2 + i * 2.32, zz = z(s); if (zz > 5 || zz < -86) continue; if (zz > -62) P.fence(sd * 6.98, .15, zz); const r = rnd(b * 97 + i * 3.7 + sd * 11); if (r < stand) { const q = person(b * 41 + i * 2 + sd), calm = hush * (1 - .2 * q.ph); folk[q.kind](sd * (7.75 + (r * 9 % 1) * .8), .15, zz, sd > 0 ? Math.PI * .5 + .75 : -Math.PI * .5 - .75, 'cheer', calm > .5 ? .25 : beatPh + q.lag * .16, 'jog', .1, calm > .5 ? .55 : 0, 0, q.scale, q.jersey, q.skin, q.seed); if (zz > -14) decals.put(0, sd * 8, .15, zz, 1, 1, .6); } }
    // whole blocks of people who sat down at the kerb and row along with you
    if (rowsHere) for (const sd of [1, -1]) for (let i = 0; i < 38; i++) for (let j = 0; j < 2; j++) { const s = s0 + 5 + i * 2.32 + j * 1.0, zz = z(s); if (zz > 5 || zz < -72 || i > seats * 1.6) continue; const q = person(b * 7 + i * 5 + j + sd * 3), x = sd * (4.85 + j * .95); folk[q.kind](x, .02, zz, Math.PI, 'ro', phase(q, sd < 0 ? 'L' : 'R', Math.abs(zz) * .006), 'roar', beatPh, roarK, 0, q.scale, q.jersey, q.skin, q.seed); if (zz > -26) decals.put(0, x, 0, zz + .2, 1.1, 1.5, .8); }
    else for (const sd of [1, -1]) for (let i = 0; i < 9; i++) { const s = s0 + 8 + i * 9.6, r = rnd(b * 17 + i * 5.1 + sd * 2.3), zz = z(s); if (r > .58 || zz > 9 || zz < -125) continue; const f = Math.sin(t * 1.4 + i * 2 + sd) * bob; vehicle(r < .2 ? 'taxi' : r < .47 ? 'sedan' : 'van', sd * 5.42, .12 * bob + f * .05, zz, sd > 0 ? 0 : Math.PI, f * .012, f * .02, b * 9 + i); }
    for (const o of jam(b)) { if (o.gone) continue; const zz = z(o.s); if (zz > 8 || zz < -150) continue; if (zz > bow() - 6) { away(o, zz); continue; } const f = Math.sin(t * 1.4 + o.id) * bob; vehicle(o.k, o.x, .12 * bob + f * .05, zz, o.yaw, f * .012, f * .03, o.id); }
  }
}
let roarK = 0;
function longship(i, k, ph) {   // one ship and its oars
  const z = SHIP_Z - i * SHIP_GAP, y = lerp(-3.6, .05, smooth(k)) + Math.sin(t * 2.1 + i) * .05 * k, roll = Math.sin(t * 1.3 + i) * .015 + sway * .035, x = 0; P.ship(x, y, z, 0, Math.sin(t * 1.7 + i) * .012 + kick * .012, roll); if (k < .4) return y;
  const H = fans.clips.row_hands; for (const s of SEATS) { if (s.s !== i) continue; const q = crew[SEATS.indexOf(s)] || person(SEATS.indexOf(s)), p = toShip(phase(q, s.sd < 0 ? 'L' : 'R')), fi = p * (H.length - 1), a = H[Math.floor(fi)], b = H[Math.min(H.length - 1, Math.ceil(fi))], hy = lerp(a[0][1], b[0][1], fi % 1), hz = lerp(a[0][2], b[0][2], fi % 1); const hx = s.x, hY = y + .12 + hy * q.scale, hZ = s.z - hz * q.scale, px = s.sd * (s.w + .02); let dx = px - hx, dy = y + .70 - hY, dz = s.z + .30 - hZ; const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L; P.oar(x + hx + dx * .35, hY + dy * .35, hZ + dz * .35, Math.atan2(-dz, dx), 0, Math.asin(dy)); } return y;
}

function picture(dt) {
  for (const p of pools) p.begin(); decals.begin(); const w = run.wave, B = run.beat; vis = run.t - (mode === 'run' ? seen() + run.opt.bias : 0); if (mode !== 'over') onBeat(); const beatPh = w ? (vis - w.t0) / w.beat : vis / .68, hushing = run.hush && mode !== 'over' ? 1 : 0, sinceBig = t - bigT;
  const wantShip = w && run.k >= 0 && w.ship || (run.cheer && run.waves[run.k + 1]?.ship && B > 29.2); shipK = clamp(shipK + (wantShip && !(w.ship && B > 29.4 && run.cheer) ? dt / 1.1 : -dt / .9)); const K = smooth(shipK);
  dark += ((hushing ? .85 : 0) - dark) * (1 - Math.exp(-dt * (hushing ? 3.4 : 14))); flash *= Math.exp(-dt * 3.2); kick *= Math.exp(-dt * 6.5); shake *= Math.exp(-dt * 5); sway *= Math.exp(-dt * 2.6); roarK = sinceBig > .5 && sinceBig < 2.6 ? smooth((sinceBig - .5) / .3) * smooth((2.6 - sinceBig) / .4) : 0; if (mode === 'over') roarK = 0;
  warmth += ((mode === 'menu' ? .8 : clamp(run.k * .085 + run.streak * .006)) - warmth) * Math.min(1, dt * .8); LIGHT.uExpo.value = 1 - .62 * dark + flash * .75; city.power.value = 1 - .86 * dark + flash * 2.2; city.shout.value = sinceBig < 1.9 && (sinceBig * 5 | 0) % 2 === 0 || sinceBig < .4 ? 1 : 0;
  const wantFlood = Math.max(K, mode === 'menu' ? .30 : .16 + .26 * clamp(run.streak / 24)); flood += (wantFlood - flood) * Math.min(1, dt * 2.5); city.flood.value = flood; city.wake.value = clamp(run.v / 9) * (.35 + .65 * K); city.hull.value = lerp(hull, 2.3, K);
  sync(dt); rows = 1; let wide = .9; const n = crew.length, rowCount = Math.min(n, SLOTS.length); for (let i = 0; i < rowCount; i++) { rows = Math.max(rows, SLOTS[i].j + 1); wide = Math.max(wide, Math.abs(SLOTS[i].x)); } hull += (wide + .75 - hull) * Math.min(1, dt * 2);
  city.update(S, t, Math.max(kick * .8, w && !hushing ? Math.max(0, 1 - (beatPh - Math.floor(beatPh)) * 2.6) * .35 : 0));
  // ships first, so the crew knows how high the deck is
  const decks = [0, 0, 0], ships = Math.min(3, Math.max(1, Math.ceil(n / 16))); if (shipK > .01) for (let i = 0; i < ships; i++) decks[i] = longship(i, clamp(shipK * 1.25 - i * .12), 0);
  crew.forEach((q, i) => {
    const a = SLOTS[Math.min(i, SLOTS.length - 1)], b = SEATS[Math.min(i, SEATS.length - 1)], over_ = i >= SEATS.length ? 1 : 0, on = smooth(shipK * 2.2 - (i % 16) * .05 - .3), tx = lerp(a.x, b.x, on), tz = lerp(a.z, b.z, on), ty = lerp(.02, (decks[b.s] || 0) + .14, on) + Math.sin(Math.PI * on) * .9, side = tx < 0 ? 'L' : 'R', sc = q.scale; if (over_ && on > .6) return;
    const u = (t - q.t0) / q.dur; if (u < 1) {   // running in from the kerb
      const e = u, x = lerp(q.side * 7.6, tx, e), z = lerp(q.fz, tz, e), yaw = Math.atan2(-(tx - q.side * 7.6), -(tz - q.fz)); folk[q.kind](x, lerp(.05, ty, smooth(e)) + (on > .5 ? Math.sin(Math.PI * smooth((e - .55) / .45)) * .9 : 0), z, yaw, 'run', t * 1.55 + q.ph, 'cheer', t * 2, .15, 0, sc, q.jersey, q.skin, q.seed); decals.put(0, x, 0, z, 1.2, 1.4, .6); return; }
    const sit = smooth((t - q.t0 - q.dur) / .38), p = phase(q, side), breathe = p === 0 ? .006 * Math.sin(t * 2 + q.ph * 6) + .006 : 0; let A = 'ro', tA = p + breathe, C = 'roar', tC = beatPh * .5 + q.ph * .3, m = roarK * (.8 + .2 * q.ph); if (on > .5) { A = 'row'; tA = toShip(p); } if (sit < 1) { C = 'run'; tC = t + q.ph; m = 1 - sit; } if (mode === 'over') { C = 'roar'; tC = .75; m = smooth(overT * 1.2 - q.lag * .6) * .55; }
    folk[q.kind](tx, ty, tz, Math.PI + (q.ph - .5) * .16, A, tA, C, tC, m, 0, sc, q.jersey, q.skin, q.seed); if (on < .6) decals.put(0, tx, 0, tz + .25, 1.25, 1.7, .85 * (1 - on)); });
  for (const q of leaving) { const u = (t - q.t1) / 1.5, sl = SLOTS[Math.min(crew.length + leaving.indexOf(q), SLOTS.length - 1)], s = Math.sign(sl.x); q.x0 ??= sl.x; q.z0 ??= sl.z; folk[q.kind](lerp(q.x0, s * 7.8, clamp(u)), .05, q.z0 + u * 2.5, -s * Math.PI * .5, 'jog', t * .95 + q.ph, 'ro', 0, 1 - smooth(u * 4), 0, q.scale, q.jersey, q.skin, q.seed); } while (leaving.length && t - leaving[0].t1 > 1.5) leaving.shift();
  // you, at the drum
  const lead = career.d.lead, away_ = career.d.away ? 1 : 0, hy = lerp(0, decks[0] + .62, K) + Math.sin(Math.PI * K) * .8, hz = lerp(.62, SHIP_Z + 8.25, K); let c = 'drum', kt = mode === 'over' ? .5 : drumPhase(), m2 = 0; if (hushing && B < 25.6) m2 = smooth(dark * 1.3); { const u = vis - lastRo; if (u >= 0 && u < .55) m2 = Math.max(m2, smooth(u / .11) * smooth((.55 - u) / .24)); } if (roarK > 0) m2 = roarK; hero[lead](0, hy, hz, 0, c, kt, roarK > 0 ? 'cheer' : 'ready', roarK > 0 ? beatPh : t * .5, m2, 0, 1, away_, 0, 0);
  if (K < .7) { P.drum(0, .62 - K * 3, hz - .54, 0, 0, 0, 1.12); decals.put(0, 0, 0, hz - .5, 1.7, 1.5, .85 * (1 - K)); decals.put(0, 0, 0, hz + .1, 1.2, 1.2, .8 * (1 - K)); }
  // rings running out over the water from the drum
  for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i], u = (t - r.t) / (r.big ? 1.2 : .8); if (u > 1) { rings.splice(i, 1); continue; } if (u < 0) continue; const d = 2 + u * (r.big ? 34 : 15); decals.put(1, 0, .015, hz - .5, d, d, (1 - u) * .55 * r.a, 1.5, r.big ? .5 : .85, r.big ? .3 : .6); }
  for (const f of flying) { f.t += dt; f.vy -= 9 * dt; f.x += f.vx * dt; f.vx *= Math.exp(-dt * .5); f.y = Math.max(0, (f.y || 0) + f.vy * dt); f.z += run.v * dt; f.a += f.va * dt; f.b += f.vb * dt; if (!f.y) { f.va *= .9; f.vb *= .9; } vehicle(f.k, f.x, f.y, f.z, f.yaw, f.a, f.b, f.id); } while (flying.length && (flying[0].t > 4 || flying[0].z > 12)) flying.shift();
  street(beatPh, hushing); for (const p of pools) p.end(); decals.end(); camera(dt, K, hushing, sinceBig, w, B);
  fans.time.value = t; fans.wind.value = .10 + clamp(run.v / 30) * .25; sparks.update(dt, run.v * dt);
  renderer.info.reset(); city.reflect(scene, cam, look, city.rs); renderer.render(scene, cam);
}
function camera(dt, K, hush, sinceBig, w, B) {
  const tall = cam.aspect < 1, R = Math.min(rows, 13); let fov = tall ? 56 : 44, quick = 2.4;
  if (mode === 'menu') { eyeT.set(tall ? 2.5 : 3.4, 1.95 + Math.sin(t * .3) * .12, tall ? 3.6 : 3.4); lookT.set(tall ? -.35 : 1.2, tall ? -.75 : .55, -4.2); quick = 30; }
  else {
    const heat = w && run.k >= 0 ? (B < w.a ? 0 : B < w.b ? .5 : B < w.c ? 1 : 0) : 0; eyeT.set(0, (tall ? 3.7 : 3.1) + R * .15 + heat * .7, (tall ? 5.0 : 4.7) + R * .14 + heat * .5); lookT.set(0, .1, -3.2 - R * .24);
    if (K > 0) { eyeT.lerp(V1.set(2.3, tall ? 6.9 : 5.6, tall ? 9.8 : 9), K); lookT.lerp(V2.set(0, tall ? 0 : .8, -6), K); }
    if (hush) { eyeT.lerp(V1.set(K > .5 ? 1.5 : 1.25, K > .5 ? 3.9 : 2.35, K > .5 ? 5.6 : 3.5), .85); lookT.lerp(V2.set(0, K > .5 ? 1.2 : .85, -4), .85); quick = 1.5; }
    if (sinceBig < 2.4) { const u = smooth(sinceBig / .5) * smooth((2.4 - sinceBig) / .9); eyeT.y += u * (tall ? 4.6 : 3.4); eyeT.z += u * 2.6; lookT.z -= u * 4; quick = 5; }
    if (mode === 'over') { eyeT.set(1.6, 2.3, 4.6); lookT.set(tall ? 0 : 1.6, tall ? -.9 : .5, -2.5); quick = 1.8; }
  }
  const k = 1 - Math.exp(-dt * quick); eye.lerp(eyeT, k); look.lerp(lookT, k); const jit = shake * .14; cam.position.set(eye.x + sway * .10 + (Math.random() - .5) * jit, eye.y + (Math.random() - .5) * jit, eye.z - kick * .22); cam.fov = fov + kick * 1.6; cam.up.set(sway * .012, 1, 0).normalize(); cam.lookAt(look); if (TEST && window.RR.cam) { const [a, b, c, d, e, f, g] = window.RR.cam; cam.position.set(a, b, c); look.set(d, e, f); cam.fov = g || 40; cam.up.set(0, 1, 0); cam.lookAt(look); } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3();

function frame(now) {
  if (!TEST) requestAnimationFrame(frame); const real = now - last; last = now; tick(clamp(real / 1000, 0, .05));
  // if a phone cannot keep up, draw slightly fewer pixels; nothing is ever removed from the scene. If that does not help
  // (a battery saver holding the screen at 30), go straight back to full sharpness and leave it there.
  if (mode === 'run' && real < 200 && !fixed) { avg += (real - avg) * .03; if (++frames < 100) return; if (tried && avg > tried[0] * .92) { scaleQ = tried[1]; fixed = true; size(); } else if (avg > 20.5 && scaleQ > .6) { tried = [avg, scaleQ]; scaleQ *= .85; frames = 0; size(); } else { tried = null; frames = 0; } }
}
function tick(dt) {
  stamp = performance.now(); if (mode !== 'pause') t += dt;
  if (mode === 'run' || mode === 'menu') {
    let d = dt; if (mode === 'run') sound.watch(dt); if (mode === 'run' && !TEST && sound.running) { let err = sound.now - (run.t + dt); if (!(Math.abs(err) < .35)) { play(); err = 0; } if (!synced || Math.abs(err) > .07) { d = Math.max(0, dt + err); synced = true; } else d = Math.max(0, dt + err * .12); }   // the sound card leads, the picture follows
    const was = run.s; run.slack = mode === 'run' && !TEST ? Math.min(.3, d + sound.latency) : 0; run.step(Math.min(d, .5)); if (run.auto) { for (const n of run.next(2)) if (run.t >= n.t) run.press(run.t, n.type === 'R' ? 'R' : 'L'); if (run.k > 1) toLoop(); } S += run.s - was; drain(); if (mode === 'run') { for (const g of career.check(run)) { sound.good(); ui.goal(g); } sound.ahead(run.next(6), run.crew); ui.hud(run, vis); }
  } else if (mode === 'over') { overT += dt; run.v *= Math.exp(-dt); S += run.v * dt; }
  picture(mode === 'pause' ? 0 : dt);
}
function toLoop() { const v = run.v; run = new Row(7, { crew: 40 }); run.auto = true; run.v = v; run.ev.length = 0; vis = 0; }
boot().catch((e) => { console.error(e); ui.fail(e); });
if (HOOK) window.RR = { get s() { return { mode, run, t, S, crew, career, scaleQ, shipK, info: renderer?.info.render }; }, tick, start, toMenu, sound, ui, press: (side) => { run.press(run.t, side); drain(); }, letGo: () => { run.release(run.t); drain(); }, drain, renderer: () => renderer, get ready() { return ready; }, when, parts() { const o = {}; scene.traverse((q) => { if (!q.isMesh || !q.visible) return; const i = q.geometry.index, n = q.geometry.isInstancedBufferGeometry ? q.geometry.instanceCount : 1, k = (q.name || 'city') + ':' + q.layers.mask; o[k] = (o[k] || 0) + (i || q.geometry.attributes.position).count / 3 * n; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, v]) => k + '=' + Math.round(v)).join(' '); }, lost: () => Object.fromEntries(pools.filter((p) => p.lost).map((p) => [p.name, p.lost])), grow(n) { run.join(n); while (crew.length < Math.min(run.crew, fits())) { const q = person(nextId++); q.t0 = -99; q.dur = 1; crew.push(q); } } };
