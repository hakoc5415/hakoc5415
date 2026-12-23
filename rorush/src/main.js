import * as THREE from 'three';
import { LIGHT, loadTexture, files } from './light.js';
import { Fans } from './fans.js';
import { Props } from './props.js';
import { City, BLOCK, GAP, timesSquare } from './city.js';
import { Decals, Sparks } from './fx.js';
import { Run, KIND, LANE, FIRST_STREET, RUSH_BEATS } from './rules.js';
import { Career, LEADS, text, ordinal } from './goals.js';
import { Sound } from './sound.js';
import { UI } from './ui.js';

const BASE = 'assets/', KINDS = ['lars', 'ingrid', 'bjorn'], TEST = /[?&]test/.test(location.search);
const rnd = (a) => { const x = Math.sin(a * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); }, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const canvas = document.getElementById('view'), career = new Career(safeStore()), sound = new Sound(BASE), ui = new UI(career);
function safeStore() { try { localStorage.getItem('x'); return localStorage; } catch { return { getItem: () => null, setItem() {} }; } }

const pools = []; let renderer, scene, cam, fans, props, city, decals, sparks, hero, crewP, farP, P = {}, ready = false;
let mode = 'load', run = null, t = 0, last = 0, camK = 0, shake = 0, scaleQ = 1, avg = 16.7, frames = 0, tried = null, fixed = false, menuS = BLOCK * 8 + 20;
const trail = [], crew = [], fallers = [], flying = [], look = new THREE.Vector3(), eye = new THREE.Vector3(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(); let overT = 0, rushK = 0, kick = 0, startT = 0, joinPop = 0, lastTap = 0;

async function boot() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: TEST }); renderer.autoClear = true; renderer.setClearColor(0xc98d5c); renderer.info.autoReset = false;
  files.tell = (n) => ui.loading(Math.min(1, n / 31)); const step = (p) => p;
  const [env, f, pr, c] = await Promise.all([step(loadTexture(BASE + 'env.webp', false, { wrapS: THREE.RepeatWrapping })), step(Fans.load(BASE)), step(Props.load(BASE)), step(City.load(BASE, renderer)), step(document.fonts ? document.fonts.ready : Promise.resolve())]);
  LIGHT.uEnv.value = env; fans = f; props = pr; city = c; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(60, 1, .2, 420); cam.layers.enable(1); city.vcam.layers.enable(2); scene.add(city.group);
  const add = (p, layer = 0) => { pools.push(p); p.mesh.layers.set(layer); p.mesh.name = p.name || 'x'; scene.add(p.mesh); return p; };
  // layer 0: seen and mirrored in the road, 1: seen only, 2: mirrored only (a lighter double)
  const both = (a, b) => ({ parts: [a, b], begin() { a.begin(); b.begin(); }, put(...q) { a.put(...q); b.put(...q); }, end() { a.end(); b.end(); } });
  hero = {}; crewP = {}; farP = {}; for (const k of KINDS) { const full = add(fans.pool(k, 1, 32), 1), mid = add(fans.pool(k, 2, 48), 0), low = add(fans.pool(k, 3, 110), 1), mir = add(fans.pool(k, 2, 32), 2); hero[k] = both(add(fans.pool(k, 0, 2), 1), add(fans.pool(k, 1, 2), 2)); crewP[k] = { begin() { for (const p of [full, mid, low, mir]) p.begin(); }, end() { for (const p of [full, mid, low, mir]) p.end(); }, put(x, y, z, ...q) { if (z > -11) { full.put(x, y, z, ...q); mir.put(x, y, z, ...q); } else if (z > -25) mid.put(x, y, z, ...q); else low.put(x, y, z, ...q); } }; farP[k] = { begin() {}, end() {}, put: crewP[k].put }; }
  const max = { coin: 90, fence: 60, lamp: 12, taxi: 26, sedan: 26, truck: 18, van: 22, bus: 18, ramp: 12, overhead: 24, barricade: 24, jersey: 20, cones: 20, bags: 20, hotdog: 18, signal: 3, hydrant: 5, bin: 6, steam: 4, ship: 1, oar: 20, drum: 5, horn: 3, cheese: 3 }; for (const k of Object.keys(props.geo)) { const M = max[k] || 12; if (!props.geo[k].lo) { P[k] = add(props.pool(k, M), ['hydrant', 'bin', 'steam'].includes(k) ? 1 : 0); continue; } const small = ['coin', 'fence', 'lamp', 'signal'].includes(k), full = add(props.pool(k, M), 1), low = add(props.pool(k, M, true), small ? 1 : 0), mir = small ? null : add(props.pool(k, M, true), 2), near = k === 'ship' ? -1e9 : small ? -12 : -26; P[k] = { begin() { full.begin(); low.begin(); mir?.begin(); }, end() { full.end(); low.end(); mir?.end(); }, put(x, y, z, ...q) { if (z > near) { full.put(x, y, z, ...q); mir?.put(x, y, z, ...q); } else low.put(x, y, z, ...q); } }; }
  decals = new Decals(190); sparks = new Sparks(300); for (const o of [decals, sparks]) { o.mesh.layers.set(1); scene.add(o.mesh); }
  size(); addEventListener('resize', size); toMenu(true); ready = true; ui.loaded(); requestAnimationFrame(frame);
}
function size() { const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2); let r = dpr * scaleQ; const cap = 2.6e6; if (w * h * r * r > cap) r = Math.sqrt(cap / (w * h)); renderer.setPixelRatio(r); renderer.setSize(w, h, false); cam.aspect = w / h; const p = h > w; city.rs = p ? [Math.min(320, Math.round(w * .7)), Math.min(640, Math.round(h * .7))] : [Math.min(640, Math.round(w * .5)), Math.min(360, Math.round(h * .5))]; }

// ---------- modes
function toMenu(first) { mode = 'menu'; run = null; crew.length = trail.length = fallers.length = flying.length = 0; camK = 0; rushK = 0; ui.menu(); if (!first) sound.duck(.5, true); }
function start() {
  sound.unlock(); if (!sound.src) sound.music(true); sound.duck(1); sound.drum(.8); sound.ro(.5, .05);
  const lead = career.d.lead; run = new Run((Math.random() * 1e9) | 0, { mult: career.d.level, magnet: lead === 'ingrid' ? 11 : 7 }); if (lead === 'bjorn') run.addCrew(3); crew.length = trail.length = fallers.length = flying.length = 0; mode = 'run'; startT = t; overT = 0; rushK = 0; run.track.extend(200); ui.play(run, career.d.runs === 0); syncCrew();
}
function over() { mode = 'over'; overT = 0; const r = career.finish(run); sound.duck(.45, true); setTimeout(() => { if (mode === 'over') ui.over(run, r, { canRevive: run.revived === 0 && career.d.coins >= 100 }); if (mode === 'over' && r.record) { sound.good(); confetti(70); } }, TEST ? 50 : 900); }
function revive() { if (career.d.coins < 100 || !run) return; career.d.coins -= 100; career.d.coins -= run.coins; run.revive(); mode = 'run'; sound.duck(1); sound.good(); ui.play(run, false); syncCrew(); }
function pause(on) { if (on && mode === 'run') { mode = 'pause'; sound.ctx?.suspend(); ui.pause(true); } else if (!on && mode === 'pause') { mode = 'run'; sound.ctx?.resume(); ui.pause(false); last = performance.now(); if (run.rush) audioRush(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

// ---------- controls
let px = 0, py = 0, moved = true;
const act = (a, ts) => { if (mode !== 'run') return; if (run.rush) { strike(ts); return; } if (a === 'L' && run.move(-1) || a === 'R' && run.move(1)) sound.whoosh(); else if (a === 'U') run.jump(); else if (a === 'D') run.down(); };
canvas.addEventListener('pointerdown', (e) => { px = e.clientX; py = e.clientY; moved = false; sound.unlock(); if (run?.rush && mode === 'run') { strike(e.timeStamp); moved = true; } });
canvas.addEventListener('pointermove', (e) => { if (moved || mode !== 'run') return; const dx = e.clientX - px, dy = e.clientY - py; if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return; moved = true; if (Math.abs(dx) > Math.abs(dy)) act(dx < 0 ? 'L' : 'R', e.timeStamp); else act(dy < 0 ? 'U' : 'D', e.timeStamp); });
addEventListener('keydown', (e) => { if (e.repeat) return; const k = { ArrowLeft: 'L', a: 'L', ArrowRight: 'R', d: 'R', ArrowUp: 'U', w: 'U', ' ': 'U', ArrowDown: 'D', s: 'D' }[e.key]; if (k && mode === 'run') { e.preventDefault(); act(k, e.timeStamp); } else if ((e.key === ' ' || e.key === 'Enter') && document.activeElement?.tagName !== 'BUTTON') { if (mode === 'menu') start(); else if (mode === 'over' && overT > 1) start(); } else if (e.key === 'Escape') pause(mode === 'run'); });
function strike(ts) { const late = clamp((performance.now() - (ts || performance.now())) / 1000, 0, .1); run.tap(sound.latency + late); drain(run.ev.splice(0)); }
ui.on({ start, menu: () => toMenu(), again: start, revive, pause: () => pause(mode === 'run'), sound: () => { career.d.sound = !career.d.sound; career.save(); sound.toggle(career.d.sound); return career.d.sound; } }); sound.on = career.d.sound;

// ---------- the crew that runs behind you
const VIS = 10, SLOTS = []; for (let r = 0; SLOTS.length < VIS; r++) for (const x of r % 2 ? [-1.0, 0, 1.0] : [-.56, .56]) SLOTS.push([x, 1.15 + r * .98]);
const person = (i) => ({ kind: KINDS[((i % 3) + 3) % 3], seed: i * 1.7, jersey: rnd(i * 3.1) < .16 ? 1 : 0, skin: Math.floor(rnd(i * 7.7) * 4) / 3 * .9, scale: .95 + rnd(i * 5) * .09, ph: rnd(i * 2.3) });
let nextId = 5;
function syncCrew(from) { const n = Math.min(run.crew, VIS); while (crew.length < n) { const q = person(nextId++), sl = SLOTS[crew.length]; q.ox = from ? from.x - run.x - sl[0] : (rnd(nextId) - .5) * 2; q.oz = from ? from.z - sl[1] : 3; q.y0 = from?.y || 0; q.born = t; crew.push(q); } while (crew.length > n) { const q = crew.pop(), sl = SLOTS[crew.length]; fallers.push({ q, x: run.x + sl[0], z: sl[1] - .6, y: 0, t: 0 }); } }
const at = (d) => { let i = trail.length - 1; while (i > 0 && trail[i].s > d) i--; return trail[Math.max(i, 0)] || { x: 0, y: 0, c: 'run', k: 0 }; };

// ---------- what the rules report, turned into sound and light
function drain(ev) {
  for (const e of ev) switch (e.type) {
    case 'jump': sound.jump(); break; case 'slide': sound.slide(); break; case 'land': sound.land(); if (e.hard) shake = Math.max(shake, .25); break;
    case 'coin': sound.coin(); spark(e.o, [1, .72, .25], 3); ui.coin(run); break;
    case 'fan': { sound.join(e.o.n); joinPop = 1; syncCrew({ x: e.o.lane * LANE, z: -(e.o.s - run.s), y: e.o.y }); ui.join(e.o.n, run); break; }
    case 'drum': sound.drum(1); sound.ro(.35, .1); spark(e.o, [1, .3, .25], 9); break; case 'power': e.k === 'horn' ? sound.horn() : sound.good(); spark(e.o, [1, .85, .5], 9); ui.power(e.k); break;
    case 'bonus': if (e.kind === 'close') { sound.near(); kick = Math.max(kick, .35); ui.bonus(e.pts, e.combo); } break;
    case 'crash': sound.crash(); shake = 1; ui.crash(e.lost); smash(e.o); syncCrew(); buzz(60); break;
    case 'over': sound.crash(); shake = 1.2; buzz(120); syncCrew(); over(); break;
    case 'street': ui.street(e.n); if (e.n === 42) { ui.banner('Times Square', 'Everybody is watching'); confetti(110); sound.ro(.8); } break;
    case 'ready': sound.drum(1); break; case 'rush': sound.ro(.7); sound.duck(.16, true); audioRush(); ui.rush(true); buzz(40); break;
    case 'stroke': if (e.q === 'off') { ui.stroke('off'); break; } if (e.q === 'miss') { ui.stroke('miss'); break; } sound.ro(e.q === 'perfect' ? .95 : .55); kick = e.q === 'perfect' ? 1 : .5; ui.stroke(e.q, e.pts, e.streak); syncCrew(); buzz(e.q === 'perfect' ? 18 : 8); for (let i = 0; i < (e.q === 'perfect' ? 26 : 10); i++) { const s = i % 2 ? 1 : -1; sparks.add({ x: s * (4.5 + Math.random() * 2), y: .1, z: 2 - Math.random() * 14, vx: s * Math.random() * 2, vy: 2.5 + Math.random() * 3.5, vz: 3, g: 12, life: .8, size: .22, grow: 1.4, c: [.95, .9, .85], a: .6 }); } break;
    case 'rushEnd': sound.duck(1); ui.rush(false); ui.banner(e.all ? (e.perfect === RUSH_BEATS ? 'Perfect crew!' : 'All together!') : `${e.good} of ${RUSH_BEATS} strokes`, `+${e.pts.toLocaleString('en-US')}`); if (e.all) { confetti(90); sound.good(); } syncCrew(); break;
    case 'smash': if (KIND[e.o.kind].act !== 'ramp') { smash(e.o); if (Math.random() < .5) sound.crash(); shake = Math.max(shake, .3); } break; case 'regrouped': sound.ro(.5); break; case 'revive': break;
  }
}
const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };
function audioRush() { const R = run.rush; R.clock = !TEST && sound.ctx && sound.ctx.state === 'running' ? sound.ctx.currentTime - R.t : null; for (const b of R.beats) if (b.t > R.t) { sound.drum(.95, b.t - R.t, .92); } }
const spark = (o, c, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; sparks.add({ x: o.lane * LANE, y: o.y + .3, z: -(o.s - run.s), vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4 + 1, vz: -8, g: 5, life: .35, k: 2, size: .3, w: .22, rot: a - 1.57, c: c.map((v) => v * 3) }); } };
const confetti = (n) => { const C = [[.85, .03, .08], [.9, .9, .9], [.02, .06, .4], [1, .7, .15]]; for (let i = 0; i < n; i++) sparks.add({ x: (Math.random() - .5) * 13, y: 5 + Math.random() * 6, z: -4 - Math.random() * 22, vx: Math.random() - .5, vy: -1, vz: run && mode === 'run' ? -run.v * .55 : 0, g: 1.2, drag: .6, life: 3.4 + Math.random() * 1.5, k: 1, size: .13 + Math.random() * .09, rot: Math.random() * 6, spin: 4 + Math.random() * 7, c: C[i % 4] }); };
function smash(o) { const side = o.lane === 0 ? (Math.random() < .5 ? -1 : 1) : o.lane, big = KIND[o.kind].roof; flying.push({ k: o.kind, x: o.lane * LANE, y: 0, z: -(o.s - run.s) - (KIND[o.kind].len / 2), vx: side * (big ? 9 : 6) * (1 + Math.random() * .4), vy: big ? 7.5 : 6.5, vz: -run.v * .75, a: 0, b: 0, c: o.kind === 'ramp' ? 0 : o.yaw || 0, va: 2 + Math.random() * 2, vb: -side * (2.5 + Math.random() * 2), t: 0 }); for (let i = 0; i < 8; i++) sparks.add({ x: o.lane * LANE, y: .8, z: -(o.s - run.s), vx: (Math.random() - .5) * 9, vy: 2 + Math.random() * 5, vz: -run.v * .6, g: 12, life: .55, k: 2, size: .45, w: .16, rot: Math.random() * 6, c: [4, 2.6, 1.1] }); }

// ---------- one picture
const SEDAN = [[.5, .52, .56], [.05, .05, .06], [.55, .04, .04], [.06, .12, .3], [.75, .74, .7]];
function vehicle(k, x, y, s, yaw, S, seed = 0) { const z = -(s - S), L = KIND[k]?.len || 1; if (k === 'sedan') { const c = SEDAN[Math.floor(rnd(seed) * 5)]; P.sedan.put(x, y, z, yaw, 0, 0, 1, 0, c[0] * 2.4, c[1] * 2.4, c[2] * 2.4, 1); } else P[k].put(x, y, z, yaw); if (KIND[k]?.roof) decals.put(3, x, y, z + .2, 2.7, L * 1.25, .85); else if (k !== 'ramp') decals.put(0, x, y, z + .2, 2.8, 1.8, .7); }
function street(S) {
  const b0 = Math.floor((S - 12) / BLOCK), b1 = Math.floor((S + 150) / BLOCK);
  for (let b = b0; b <= b1; b++) {
    const s0 = b * BLOCK, len = BLOCK - GAP, z = (s) => -(s - S), ts = timesSquare(b), rows = b % 3 === 2 || ts;
    if (rushK < .1 || z(s0 + len) < -19) P.signal.put(7.5, .15, z(s0 + len - 1.2), 0);
    for (let i = 0; i < 4; i++) for (const sd of [1, -1]) { const s = s0 + 9 + i * 25 + (sd < 0 ? 12 : 0); if (z(s) < 7 && z(s) > -120) { P.lamp.put(sd * 7.35, .15, z(s), sd > 0 ? 0 : Math.PI); decals.put(2, sd * 5.4, 0, z(s), 7, 7, .16, 1, .72, .4); } }
    for (const sd of [1, -1]) { const s1 = s0 + 20 + 40 * rnd(b + sd); if (z(s1) < 6 && z(s1) > -70) { P.hydrant.put(sd * 7.25, .15, z(s1)); P.bin.put(sd * 7.35, .15, z(s1 + 15)); } }
    if (b % 2 === 0) { const s = s0 + 30 + 30 * rnd(b * 3), zz = z(s), x = rnd(b) < .5 ? -5.4 : 5.4; if (zz < 6 && zz > -110 && !rows) { P.steam.put(x, 0, zz); if (Math.random() < .4 && mode !== 'pause') sparks.add({ x, y: 1.8, z: zz, vx: .5 + Math.random() * .5, vy: 1.6 + Math.random(), life: 2.2, size: .8, grow: 3.4, c: [1.1, .92, .80], a: .20, fadeIn: 1, rot: Math.random() * 6 }); } }
    // people behind the barriers, and some blocks where the whole kerb sits down and rows
    for (const sd of [1, -1]) for (let i = 0; i < 41; i++) { const s = s0 + 2 + i * 2.32, zz = z(s); if (zz > 5 || zz < -86) continue; if (zz > -62) P.fence.put(sd * 6.98, .15, zz); const r = rnd(b * 97 + i * 3.7 + sd * 11); if (r < (ts ? .5 : .30)) { const q = person(b * 41 + i * 2 + sd), near = zz > -13, pool = near ? crewP : farP, wave = r < .1; pool[q.kind].put(sd * (7.75 + r * 1.6), .15, zz, sd > 0 ? Math.PI * .5 + .7 : -Math.PI * .5 - .7, wave ? 'wave' : 'cheer', t * (wave ? .9 : 1.9 + r) + q.ph, 'run', 0, 0, 0, q.scale, q.jersey, q.skin, q.seed); if (near) decals.put(0, sd * (7.75 + r * 1.6), .15, zz, 1., 1., .6); } }
    if (rows) { for (const sd of [1, -1]) for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) { const s = s0 + 14 + i * 1.35, zz = z(s); if (zz > 5 || zz < -70) continue; const q = person(b * 7 + i * 5 + j + sd * 3), pool = zz > -12 ? crewP : farP, x = sd * (4.75 + j * 1.0); pool[q.kind].put(x, 0, zz, Math.PI, 'seat', t * .85, 'run', 0, 0, 0, q.scale, q.jersey, q.skin, q.seed); if (zz > -30) decals.put(0, x, 0, zz + .2, 1.1, 1.5, .8); } }
    else for (const sd of [1, -1]) for (let i = 0; i < 9; i++) { const s = s0 + 8 + i * 9.6, r = rnd(b * 17 + i * 5.1 + sd * 2.3), zz = z(s); if (r > .58 || zz > 9 || zz < -125 || Math.abs(zz) < 0) continue; const k = r < .2 ? 'taxi' : r < .47 ? 'sedan' : 'van'; if (!P[k]) continue; vehicle(k, sd * 5.42, 0, s, sd > 0 ? 0 : Math.PI, S, b * 9 + i); }
  }
}
const DOG = { taxi: Math.PI, sedan: Math.PI, truck: Math.PI, van: Math.PI, bus: Math.PI };
function items(S) {
  const pulse = .5 + .5 * Math.sin(t * 6);
  for (const o of run.track.items) {
    if (o.dead) continue; const z = -(o.s - S), x = o.lane * LANE; if (z > 9 || z < -170) continue; const K = KIND[o.kind];
    if (K) { const mid = o.s + K.len / 2; if (o.kind === 'ramp') { P.ramp.put(x, 0, z); decals.put(3, x, 0, z - 3, 2.4, 6.5, .7); } else vehicle(o.kind, x, 0, mid, K.roof ? (o.vz ? 0 : DOG[o.kind]) : 0, S, o.id); if (o.vz && z < -6) decals.put(2, x, 0, z + 5, 3.2, 9, .35, 1, .9, .7); }
    else if (o.kind === 'coin') { if (z > -75) { let cx = x, cy = o.y, cz = z; if ((run.magnet > 0 || run.rush) && z > -9) { const k = smooth((z + 9) / 9); cx = lerp(x, run.x, k); cy = lerp(o.y, run.y + 1, k); } P.coin.put(cx, cy, cz, t * 4 + o.s * .3, 0, 0, 1, .25); if (cy < 1.2) decals.put(0, cx, 0, cz, .7, .5, .45); } }
    else if (o.kind === 'fan') { decals.put(1, x, o.y, z, 2.0 + pulse * .25, 2.0 + pulse * .25, .9, 1.5, .42, .30); for (let i = 0; i < o.n; i++) { const q = person(o.id * 5 + i), dx = o.n === 1 ? 0 : (i - (o.n - 1) / 2) * .62; (z > -16 ? crewP : farP)[q.kind].put(x + dx, o.y, z - (i % 2) * .3, Math.PI, 'cheer', t * 2.1 + q.ph, 'run', 0, 0, 0, q.scale, q.jersey, q.skin, q.seed); } if (z > -40) decals.put(0, x, o.y, z, 1.6, 1.2, .6); }
    else { const y = o.y + .12 * Math.sin(t * 3 + o.id); P[o.kind]?.put(x, y, z, t * 1.8, o.kind === 'drum' ? .35 : 0, 0, 1.25, .35 + pulse * .3); decals.put(2, x, 0, z, 2.6, 2.6, .7, 1.4, .8, .3); }
  }
}
const SHIP_Z = -7.6, SEATS = []; for (let i = 0; i < 8; i++) { const u = -.62 + 1.24 * i / 8 + .155 * .0; for (const sd of [1, -1]) SEATS.push([sd, u]); }
const halfBeam = (u) => 2.05 * (1 - Math.abs(u) ** 2.3) ** .75 * .96 + .03;
function longship(R, k) {
  const y = lerp(-3.4, .05, smooth(k)) + Math.sin(t * 2.1) * .05 * k, pitch = Math.sin(t * 1.7) * .012 + kick * .02, x = run.x * .6; P.ship.put(x, y, SHIP_Z, 0, pitch, Math.sin(t * 1.3) * .015);
  // stroke phase: 0 on every drum beat
  let ph = 0; if (R) { const B = R.beats; let i = 0; while (i < B.length && B[i].t <= R.t) i++; const a = i ? B[i - 1].t : B[0].t - .7, b = i < B.length ? B[i].t : a + .6; ph = clamp((R.t - a) / (b - a), 0, .999); if (!i) ph = .75 + .25 * clamp((R.t - a) / (b - a)); if (!i && R.t < a) ph = .75; }
  const hands = fans.clips.row_hands, fi = ph * (hands.length - 1), h0 = hands[Math.floor(fi)], h1 = hands[Math.ceil(fi)], hy = lerp(h0[0][1], h1[0][1], fi % 1), hz = lerp(h0[0][2], h1[0][2], fi % 1);
  SEATS.forEach(([sd, u], i) => { const w = halfBeam(u), sx = sd * Math.min(.74, halfBeam(u - .07) * .42), sz = SHIP_Z - u * 10.5, q = person(i * 7 + 2), S_ = q.scale, by = y + .14, on = smooth(k * 2.4 - i * .06 - .5); crewP[q.kind].put(x + sx, lerp(2.6, by, on), lerp(4, sz, on), Math.PI, 'row', ph, 'jump', .5, 1 - on, 0, S_, q.jersey, q.skin, q.seed);
    if (k > .5) { const hx = sx, hY = by + hy * S_, hZ = sz - hz * S_, px = sd * (w + .02), pY = y + .70, pZ = sz + .30; let dx = px - hx, dy = pY - hY, dz = pZ - hZ; const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L; P.oar.put(x + hx + dx * .35, hY + dy * .35, hZ + dz * .35, Math.atan2(-dz, dx), 0, Math.asin(dy)); } });
  return { x, y };
}
function picture(dt) {
  const S = run ? run.s : menuS + t * .0, all = [...Object.values(hero), ...Object.values(crewP), ...Object.values(farP), ...Object.values(P), decals]; for (const p of all) p.begin();
  const R = run?.rush, lead = career.d.lead, away = career.d.away ? 1 : 0; rushK = clamp(rushK + (R ? dt / .95 : -dt / .6)); const wet = smooth(rushK); city.flood.value = wet; city.wake.value = R ? clamp(R.power) : 0;
  city.update(S, t, sound.beat());
  let hx = 0, hy = 0, hz = 0;
  if (run) {
    hx = run.x; hy = run.y; items(S);
    let c = 'run', k = run.s / 4.4; if (mode === 'over' || run.over) { c = 'fall'; k = clamp(overT / .85); } else if (run.air) { c = 'jump'; k = clamp(.5 - run.vy / 19, .08, .95); if (run.y - run.ground > 2) k = .5; } else if (run.slide > 0) { c = 'slide'; k = t * 2; }
    if (c !== run.c0) { run.c1 = run.c0 || 'run'; run.k1 = run.k0; run.c0 = c; run.cT = t; } run.k0 = k; const mix = clamp(1 - (t - run.cT) / (c === 'fall' ? .08 : .12)), k1 = run.c1 === 'run' ? run.s / 4.4 : run.k1;
    const lean = clamp((run.lane * LANE - run.x) * .22, -.3, .3) * (run.air ? .4 : 1), yaw = -lean * 1.2, blink = run.safe > 0 && !R && run.stumble < .3 && Math.floor(t * 14) % 2 && run.stat.hits;
    if (rushK > .001) { const sh = longship(R, rushK), on = smooth(rushK * 1.6); hx = lerp(run.x, sh.x, on); hy = lerp(run.y, sh.y + .62, on) + Math.sin(Math.PI * on) * 1.2; hz = lerp(0, SHIP_Z + 8.4 - .15, on); let ph = 0; if (R) { const n = R.beats.find((b) => b.t > R.t - .12); ph = n ? clamp(1 - (n.t - R.t) / .5) : 0; } hero[lead].put(hx, hy, hz, 0, on > .5 ? 'drum' : 'jump', on > .5 ? ph : .5, 'run', k, on > .85 ? 0 : 0, 0, 1, away, 0, 0); }
    else { hero[lead].put(hx, hy, 0, yaw, c, k, run.c1 || 'run', k1 || 0, mix, lean, 1, away, 0, 0); decals.put(0, hx, run.ground, .25, 1.25 / (1 + (hy - run.ground) * .5), 1.7, .85 / (1 + (hy - run.ground))); }
    if (blink) decals.put(1, hx, run.ground, 0, 2.4, 2.4, .8, .5, 1, 2);
    if (mode === 'run') { trail.push({ s: S, x: hx, y: run.y, g: run.ground, c, k, lean }); if (trail.length > 400) trail.splice(0, 150); }
    const spread = 1 - rushK; if (spread > .02) crew.forEach((q, i) => { const sl = SLOTS[i], e = Math.exp(-dt * 7); q.ox *= e; q.oz *= e; const d = at(S - sl[1]), c = d.c === 'fall' ? 'run' : d.c; if (mode === 'over') { const st = clamp(overT * 1.4 - i * .05); crewP[q.kind].put(d.x + sl[0] + q.ox, d.g || 0, sl[1] + q.oz, 0, 'cheer', q.ph + t * .9, 'jog', S / 3 + q.ph, 1 - st, 0, q.scale, q.jersey, q.skin, q.seed); return; } if (d.c !== q.c0) { q.c1 = q.c0 || 'run'; q.cT = t; q.c0 = d.c; } const mx = clamp(1 - (t - (q.cT || 0)) / .12), run_ = S / 4.4 + q.ph, kk = c === 'run' ? run_ : d.k; crewP[q.kind].put(d.x + sl[0] + q.ox, (d.y || 0) + (rushK > 0 ? -rushK * 2 : 0), sl[1] + q.oz, -d.lean, c, kk, q.c1 === 'run' || !q.c1 ? 'run' : q.c1, run_, mx, d.lean, q.scale, q.jersey, q.skin, q.seed); decals.put(0, d.x + sl[0] + q.ox, d.g || 0, sl[1] + q.oz + .2, 1.2, 1.5, .75 * spread); });
    for (const f of fallers) { f.t += dt; f.z += run.v * dt * (mode === 'run' ? .75 : 0); crewP[f.q.kind].put(f.x, 0, f.z, 0, 'fall', clamp(f.t / .8), 'run', 0, 0, 0, f.q.scale, f.q.jersey, f.q.skin, f.q.seed); } while (fallers.length && (fallers[0].z > 9 || fallers[0].t > 4)) fallers.shift();
    for (const f of flying) { f.t += dt; f.vy -= 20 * dt; f.x += f.vx * dt; f.y = Math.max(0, f.y + f.vy * dt); f.z += (f.vz + run.v * (mode === 'run' ? 1 : 0)) * dt; f.a += f.va * dt; f.b += f.vb * dt; if (f.y === 0 && f.vy < 0) { f.vy *= -.3; f.va *= .5; f.vb *= .5; f.vx *= .6; } P[f.k]?.put(f.x, f.y + .4, f.z, f.c, f.a, f.b); } while (flying.length && (flying[0].t > 3 || flying[0].z > 12)) flying.shift();
  } else {
    // the welcome: your leader up front, the crew behind, all facing you
    hero[lead].put(0, 0, 0, Math.PI, ui.tab === 'crew' ? 'wave' : 'cheer', t * (ui.tab === 'crew' ? .8 : 1.1), 'run', 0, 0, 0, 1, away, 0, 0); decals.put(0, 0, 0, .1, 1.6, 1.4, .85); let i = 0; for (const [x, z] of [[-1.15, -1.5], [1.2, -1.7], [-2.2, -2.7], [2.35, -2.9], [.1, -3.1], [-1.2, -4.3], [1.35, -4.5], [-3.1, -4.6], [3.2, -4.9], [0, -5.8], [-2.2, -6.2], [2.3, -6.3]]) { const q = person(i * 4 + 9), c = i % 4 === 3 ? 'wave' : 'cheer'; crewP[KINDS[(KINDS.indexOf(lead) + 1 + i % 2 + (i > 6 ? i : 0)) % 3]].put(x, 0, z, Math.PI + x * -.08, c, t * (c === 'wave' ? .8 : 1.5 + .3 * q.ph) + q.ph, 'run', 0, 0, 0, q.scale, q.jersey, q.skin, q.seed); decals.put(0, x, 0, z + .1, 1.3, 1.3, .8); i++; }
  }
  street(S);   // last, so the crew never loses its place to somebody on the kerb
  for (const p of all) p.end();
  // camera
  kick *= Math.exp(-dt * 6); shake *= Math.exp(-dt * 5); joinPop *= Math.exp(-dt * 7); const portrait = cam.aspect < 1, v = run ? clamp((run.v - 11) / 14) : 0, jit = shake * .22; let fov = portrait ? 57 : 46;
  if (mode === 'menu') { const crewTab = ui.tab === 'crew'; eye.set(Math.sin(t * .25) * .22, portrait ? 1.55 : 1.5, portrait ? 4.7 : 5.0); look.set(0, portrait ? (crewTab ? .75 : .92) : 1.05, -2); fov = portrait ? 48 : 38; camK = 0; }
  else { const k = smooth((t - startT) / .95), rk = wet, over_ = mode === 'over' ? smooth(overT / 1.6) : 0; const Y = Math.max(run.ground, run.y * .55); const ex = lerp(run.x * .74, 2.3, rk), ey = lerp(portrait ? 4.35 + Y * .9 : 3.7 + Y * .9, portrait ? 6.9 : 5.6, rk), ez = lerp(portrait ? 7.3 : 6.4, portrait ? 9.8 : 9.0, rk); eye.set(ex, ey, ez); look.set(lerp(run.x * .86, 0, rk), lerp(1.15 + Y * .85, portrait ? 0 : .8, rk), lerp(-6.5, -6, rk)); fov += v * 7 + rk * 2 + kick * 4 * rk; if (k < 1) { const a = (1 - k) * Math.PI; const r = lerp(5.4, 5.7, k); eye.set(Math.sin(a) * r * -.9 + ex * k, lerp(1.6, ey, k), Math.cos(a) * -r * 1 * (k < 1 ? 1 : 1)); eye.z = Math.cos(a) * r; look.set(0, lerp(1.1, 1.35, k), lerp(0, -6, k)); if (k < .02) eye.z = -5; } if (over_) { eye.lerp(V1.set(run.x * .8 + 1.5, 3.3 + run.ground, portrait ? 6.2 : 5.4), over_); look.lerp(portrait ? V2.set(run.x, run.ground - 1.35, 0) : V2.set(run.x + 1.6, run.ground + .7, 0), over_); } }
  cam.fov = fov; cam.position.set(eye.x + (Math.random() - .5) * jit, eye.y + (Math.random() - .5) * jit, eye.z); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  fans.time.value = t; fans.wind.value = mode === 'run' ? .75 + v * .4 : .12; sparks.update(dt, mode === 'run' ? run.v * dt : 0);
  renderer.info.reset(); city.reflect(scene, cam, look, city.rs); renderer.render(scene, cam);
}
function frame(now) {
  if (!TEST) requestAnimationFrame(frame); let dt = clamp((now - last) / 1000, 0, .05); const real = now - last; last = now; tick(dt);
  // if a phone cannot keep up, draw slightly fewer pixels; nothing is ever removed from the scene. If that does not help
  // (a battery saver holding the screen at 30), go straight back to full sharpness and leave it there.
  if (mode === 'run' && real < 200 && !fixed) { avg += (real - avg) * .03; if (++frames < 100) return; if (tried && avg > tried[0] * .92) { scaleQ = tried[1]; fixed = true; size(); } else if (avg > 20.5 && scaleQ > .6) { tried = [avg, scaleQ]; scaleQ *= .85; frames = 0; size(); } else { tried = null; frames = 0; } }
}
function tick(dt) {
  if (mode !== 'pause') t += dt;
  if (mode === 'run') { const R = run.rush; if (R && R.clock !== null && sound.ctx?.state === 'running') dt = clamp(sound.ctx.currentTime - R.clock - R.t, 0, .1); const ev = run.step(dt); drain([...ev]); if (mode === 'run') { for (const g of career.check(run)) { sound.good(); ui.goal(g); } ui.hud(run, sound.latency); } } else if (mode === 'over') overT += dt;
  picture(mode === 'pause' ? 0 : dt);
}
boot().catch((e) => { console.error(e); ui.fail(e); });
if (TEST) window.RR = { KIND, P, lost: () => Object.fromEntries(pools.filter((p) => p.lost).map((p) => [p.name, p.lost])),  fans(n) { run.addCrew(n); syncCrew(); for (const q of crew) q.ox = q.oz = 0; }, look, eye, get s() { return { mode, run, t, crew, career, scaleQ, info: renderer?.info.render }; }, parts() { const o = {}; scene.traverse((q) => { if (!q.isMesh || !q.visible) return; const i = q.geometry.index, n = q.geometry.isInstancedBufferGeometry ? q.geometry.instanceCount : 1, t = (i || q.geometry.attributes.position).count / 3 * n; const k = (q.name || 'other') + ':' + q.layers.mask; o[k] = (o[k] || 0) + t; }); return o; }, tick, start, toMenu, sound, ui, act, strike, renderer: () => renderer, drain, get ready() { return ready; }, warp(s) { run.s = s; trail.length = 0; run.track.next = s + 30; run.track.items.length = 0; run.stat.street = FIRST_STREET + Math.floor(s / BLOCK); } };
