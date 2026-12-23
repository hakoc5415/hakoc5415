import * as THREE from 'three';
import { Judge, CREW, MAX_SCORE } from './judge.js';
import { SONGS } from './song.js';
import { Sound } from './audio.js';
import { buildShip } from './ship.js';
import { buildFjord, buildStadium } from './worlds.js';
import { buildTrack, buildSpray, HALF } from './track.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ro2_' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('ro2_' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .3, 900);
const ship = buildShip(), track = buildTrack(), spray = buildSpray(), sound = new Sound();
const worlds = { fjord: buildFjord(), stadium: buildStadium() };
scene.add(ship.root, track.group, spray.mesh);
const HIT_Z = .2;
let world, worldId;
function setWorld(id) {
  if (world) scene.remove(world.group);
  worldId = id; world = worlds[id]; scene.add(world.group); scene.fog = world.fog;
  document.body.dataset.world = id; store.set('world', id);
  for (const b of document.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', b.dataset.pick === id);
  const best = store.get('best_' + id, 0); $('best').textContent = best ? 'Best ' + best.toLocaleString('en') : 'Not rowed yet';
}
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
  camera.aspect = w / h; fit(); worlds.stadium.setPx(h * renderer.getPixelRatio() * .95 / Math.tan(camera.fov * Math.PI / 360) * .5);
}
// Portrait phones need a wide vertical field so both oar tips stay in view.
function fit() { camera.fov = Math.max(44, Math.min(78, 2 * Math.atan(.335 / camera.aspect) * 180 / Math.PI)); camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

// ---------- game state ----------
const S = { mode: 'title', view: 0, scroll: 0, speed: 4, surge: 0, roar: 0, shake: 0, punch: 0, turn: 0, t: 0, said: 9 };
let judge = null, song = null, manual = null, paused = false, shownCrew = CREW;

const say = (text, cls = '') => { const e = $('say'); e.textContent = text; e.className = cls; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; };
let tipText = null;
const tip = (text) => { if (text === tipText) return; tipText = text; $('tip').textContent = text || ''; $('tip').hidden = !text; };

async function begin() {
  if (S.mode === 'loading') return;
  S.mode = 'loading'; $('go').textContent = 'Tuning the drums…';
  const unlocked = sound.unlock(); // must be called inside the tap
  try { await sound.ready[worldId]; await unlocked; } catch (e) { S.mode = 'title'; $('go').textContent = 'No sound yet. Try again'; return; }
  song = SONGS[worldId]; judge = new Judge(song.notes); shownCrew = CREW;
  Object.assign(S, { mode: 'play', turn: 0, roar: 0, ended: false }); paused = false;
  document.body.dataset.mode = 'play'; $('go').textContent = 'Row'; $('score').textContent = '0'; $('streak').textContent = ''; $('bar').style.transform = 'scaleX(0)';
  world.combo?.(0); tip(worldId === 'fjord' ? 'Tap when the light reaches your oars' : 'Two drums, then you: RO!');
  sound.start(worldId, 1.4);
}
function toTitle() { sound.hold(false); sound.stop(); judge = null; S.mode = 'title'; paused = false; document.body.dataset.mode = 'title'; tip(null); setWorld(worldId); }

const COLORS = { fjord: ['#ffffff', '#e9fbff', '#ffe9c4'], stadium: ['#ffffff', '#e0142f', '#24459c', '#ffd36b'] };
function splash(strength) {
  const y = world.surface, st = worldId === 'stadium';
  for (const s of [-1, 1]) for (const z of [-2.6, 0, 1.6]) spray.burst(s * (HALF - .4), y + .1, z, Math.round(4 * strength + 1), { vx: s * 1.6, vy: st ? 7 : 5.2, colors: COLORS[worldId], life: st ? 1.5 : .7, g: st ? 7 : 15, drag: st ? 1.4 : 0, size: st ? 1.25 : 1 });
}
function react(ev) {
  if (!ev) return;
  const n = ev.note;
  if (ev.kind === 'perfect' || ev.kind === 'good') {
    const p = ev.kind === 'perfect', heat = Math.min(1, judge.combo / 30);
    ship.stroke(!!n.d); track.flash(); world.hit((p ? .8 : .45) + heat * .35); splash(p ? 1.6 : .8); sound.stroke(ev.kind, heat); if (n.d) sound.hold(true);
    S.surge = 1; S.punch = p ? 1 : .5;
    say(p ? 'RO!' : ev.err < 0 ? 'Early' : 'Late', p ? 'perfect' : 'good');
    navigator.vibrate?.(p ? 18 : 9);
    if (judge.combo === 10 || judge.combo === 25 || judge.combo === 50) milestone(judge.combo);
  } else if (ev.kind === 'held') { ship.letGo(); sound.hold(false); world.hit(1.1); splash(2.2); S.surge = 1; say('ROOO!', 'perfect'); }
  else if (ev.kind === 'dropped') { ship.letGo(); sound.hold(false); say('Hold on longer', 'miss'); }
  else if (ev.kind === 'miss') { S.shake = 1; say('Miss', 'miss'); }
  else if (ev.kind === 'stray') { ship.stroke(false); sound.stroke('stray', 0); setTimeout(() => ship.letGo(), 90); }
  $('score').textContent = judge.score.toLocaleString('en');
  $('streak').textContent = judge.combo > 2 ? judge.combo + ' in a row' : '';
  world.combo?.(judge.combo); shownCrew = judge.crew;
}
function milestone(n) {
  for (const s of [-1, 1]) spray.burst(s * 2.6, world.surface + .6, -1.5, 34, { vx: s * .6, vy: 13, spread: 5, life: 2.2, g: 7, drag: 1.1, size: 1.5, colors: ['#d01c34', '#ffffff', '#24459c', '#ffd36b'] });
  tip(n === 10 ? 'The crew is with you' : n === 25 ? worldId === 'fjord' ? 'The whole shore is singing' : 'The whole stadium is up' : 'Fifty strokes. Unstoppable');
  clearTimeout(S.tipT); S.tipT = setTimeout(() => tip(null), 1900);
}

function finish(sunk) {
  if (S.ended) return; S.ended = true; S.mode = 'done'; sound.hold(false); if (sunk) sound.stop(.6);
  const j = judge, sc = j.score, best = store.get('best_' + worldId, 0), record = sc > best && !sunk;
  if (sc > best) store.set('best_' + worldId, sc);
  $('r-title').textContent = sunk ? 'The crew lost the beat' : j.count.miss === 0 ? 'Not one oar out of time' : sc >= 8000 ? 'What a crossing' : 'You made it across';
  $('r-score').textContent = sc.toLocaleString('en');
  $('r-of').textContent = record ? 'New best, of ' + MAX_SCORE.toLocaleString('en') : 'of ' + MAX_SCORE.toLocaleString('en');
  $('r-p').textContent = j.count.perfect; $('r-g').textContent = j.count.good; $('r-m').textContent = j.notes.length - j.count.perfect - j.count.good; $('r-c').textContent = j.maxCombo;
  $('r-shields').querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', !sunk && sc >= [5000, 7500, 9300][i]));
  $('r-dots').innerHTML = j.errors.map((e, i) => `<b style="left:${(50 + e / .135 * 48).toFixed(1)}%;top:${15 + (i * 37) % 70}%"></b>`).join('');
  const mean = j.errors.length ? j.errors.reduce((a, b) => a + b, 0) / j.errors.length * 1000 : 0;
  $('r-lean').textContent = !j.errors.length ? 'No strokes landed this time' : Math.abs(mean) < 12 ? 'Right on the drum' : `You lean ${Math.abs(mean).toFixed(0)} ms ${mean < 0 ? 'early' : 'late'}`;
  setTimeout(() => { if (S.mode === 'done') { document.body.dataset.mode = 'done'; $('again').focus({ preventScroll: true }); } }, sunk ? 900 : 1500);
}

// ---------- input: the whole screen is the drum ----------
let clock = 0;
const eventLag = (e) => { const d = performance.now() - e.timeStamp; return d > 0 && d < 100 ? d / 1000 : 0; };
function press(e) { if (S.mode === 'play' && !paused) react(judge.press(clockNow() - (e ? eventLag(e) : 0))); }
function release(e) { if (S.mode === 'play' && !paused) { const ev = judge.release(clockNow() - (e ? eventLag(e) : 0)); if (ev) react(ev); } }
const clockNow = () => (manual !== null ? manual : sound.time(performance.now()));
addEventListener('pointerdown', (e) => { if (!e.target.closest('button,a')) press(e); });
addEventListener('pointerup', release); addEventListener('pointercancel', release);
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && S.mode === 'play') return pause();
  if ((e.code === 'Space' || e.code === 'Enter') && S.mode === 'play' && !paused && !e.target.closest?.('button')) { e.preventDefault(); if (!e.repeat) press(e); }
});
addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter') release(e); });
addEventListener('contextmenu', (e) => e.preventDefault());

function pause(on = !paused) {
  if (S.mode !== 'play' || on === paused) return; paused = on; document.body.dataset.paused = on ? '1' : '';
  if (on) { judge.holding && react(judge.release(clockNow())); sound.ctx.suspend(); } else sound.ctx.resume();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
$('go').onclick = begin; $('again').onclick = begin; $('home').onclick = toTitle; $('quit').onclick = () => { pause(false); toTitle(); }; $('resume').onclick = () => pause(false); $('pause').onclick = () => { pause(true); };
$('mute').onclick = () => { sound.mute(!sound.muted); $('mute').setAttribute('aria-pressed', sound.muted); $('mute').setAttribute('aria-label', sound.muted ? 'Turn sound on' : 'Turn sound off'); };
document.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => setWorld(b.dataset.pick); });

// ---------- frame ----------
const look = new THREE.Vector3(), ease = (x) => x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k;
function step(dt) {
  S.t += dt; const t = S.t, playing = S.mode === 'play' || S.mode === 'done';
  let now = -9;
  if (judge && playing) {
    now = clock = clockNow();
    if (S.mode === 'play') {
      for (const ev of judge.tick(now)) react(ev);
      if (judge.failed) finish(true); else if (now > song.end) finish(false);
      $('bar').style.transform = `scaleX(${Math.max(0, Math.min(1, now / song.end))})`;
      if (worldId === 'fjord') { if (now > 8 && now < 10) tip(null); if (now > 21.3 && now < 23.5) tip('Long light: press and hold'); if (now > 28.5 && now < 29) tip(null); } else { if (now > 7 && now < 8) tip(null); if (now > song.start - .5 && now < song.start + .5) tip('Now all together'); if (now > song.start + 2.5 && now < song.start + 3) tip(null); }
    }
    S.turn += ((now > song.turn ? 1 : 0) - S.turn) * Math.min(1, dt * (worldId === 'fjord' ? .55 : 1.6));
  } else S.turn += ((worldId === 'stadium' ? .6 : 0) - S.turn) * Math.min(1, dt * 2);

  S.view += ((playing ? 1 : 0) - S.view) * Math.min(1, dt * 1.9); if (Math.abs(S.view - (playing ? 1 : 0)) < .002) S.view = playing ? 1 : 0;
  S.surge = Math.max(0, S.surge - dt * 1.7); S.punch = Math.max(0, S.punch - dt * 6); S.shake = Math.max(0, S.shake - dt * 3);
  S.roar += ((judge && playing ? Math.min(1, judge.combo / 30) : .35) - S.roar) * Math.min(1, dt * 1.6);
  S.speed = playing ? 5.5 + S.surge * 5 + S.roar * 3 : 2.4; S.scroll += S.speed * dt;
  const beat = song && playing ? now / song.beat : t * 1.2;

  world.update(t, dt, { scroll: S.scroll, turn: S.turn, roar: S.roar, now });
  const wide = Math.max(0, Math.min(1, (camera.aspect - .8) / .8));
  const v = ease(S.view), bob = worldId === 'stadium' ? .1 : .16;
  ship.root.position.y = world.surface + .12 + Math.sin(t * 1.25) * bob * .6 + S.surge * .06;
  ship.root.rotation.set(Math.sin(t * .95) * .018 - S.surge * .022, lerp(2.52, 0, v), Math.sin(t * .8) * .028);
  ship.root.position.z = lerp(-2.4, 0, v); ship.root.position.x = lerp(.9 + wide * 3, 0, v);
  ship.update(t, dt, { sailUp: 1 - Math.min(1, S.view * 1.5), crew: shownCrew, roar: judge && playing ? S.roar : .55, beat });
  track.group.position.set(0, world.surface + .3, HIT_Z);
  track.update(t, dt, judge ? judge.notes : [], now, playing && S.mode === 'play' ? Math.max(0, (S.view - .6) / .4) : 0, !!judge?.holding, worldId === 'stadium');
  spray.update(dt);

  const jolt = calm ? 0 : 1, y0 = world.surface;
  camera.position.set(Math.sin(t * .23) * .25 * (1 - v) + Math.sin(t * 61) * .09 * S.shake * jolt, y0 + lerp(1.5, 7.1, v) + Math.sin(t * 53) * .07 * S.shake * jolt, lerp(18 + wide * 1.5, 11.3 + wide * 1.2, v) - S.punch * .28 * jolt);
  look.set(0, y0 + lerp(4.4 - wide * .4, .95 + wide * .9, v), lerp(-2, -5.4, v)); camera.lookAt(look);
  renderer.render(scene, camera);
}
let last = 0; const frames = [];
function loop(n) {
  requestAnimationFrame(loop); if (manual !== null) return;
  const raw = (n - last) / 1000; last = n; if (raw < 1) { frames.push(raw * 1000); if (frames.length > 600) frames.shift(); }
  if (!paused) step(Math.min(.05, Math.max(0, raw)));
}
setWorld(store.get('world', 'fjord') === 'stadium' ? 'stadium' : 'fjord'); resize(); document.body.dataset.mode = 'title'; requestAnimationFrame(loop);

// Hooks for the automated screenshots and performance checks.
window.RO = {
  S, frames, info: renderer.info, sound, setWorld, song: () => song, judge: () => judge,
  // Play silently to time `to`, hitting every note except those `skip` picks.
  sim(id, to, skip = () => false, dt = 1 / 60) {
    if (S.simId !== id || manual === null || manual > to) { setWorld(id); song = SONGS[id]; judge = new Judge(song.notes); shownCrew = CREW; S.simId = id; Object.assign(S, { mode: 'play', turn: 0, roar: 0, ended: false, view: 1, tipT: 0 }); document.body.dataset.mode = 'play'; tip(null); manual = -.5; }
    const draw = renderer.render; renderer.render = () => {};
    while (manual < to) { manual = Math.min(to, manual + dt); if (to - manual < dt) renderer.render = draw; const n = judge.notes[judge.next]; if (S.mode === 'play' && !judge.holding && n && manual >= n.t && !skip(judge.next)) react(judge.press(n.t)); step(dt); }
    renderer.render = draw;
  },
  free() { manual = null; toTitle(); },
};
