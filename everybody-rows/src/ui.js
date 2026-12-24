// Everything flat on top of the picture: menu, story, the drum rings, results.
import { text } from './goals.js';
import { CHAPTERS, shows } from './journey.js';
import { LANG, T, W, num, fill } from './text.js';
import { G } from './stage.js';
import { Menu, $, again, three, horn, COIN } from './menu.js';
import { Dial } from './dial.js';
export class UI {
  constructor(career, players) { this.c = career; this.last = {}; this.dial = new Dial($('dial')); this.m = new Menu(career, players); }
  on(h) {
    this.h = h; const tap = (id, f) => $(id).addEventListener('click', f); this.m.on(h);
    tap('again', () => h.again()); tap('home', () => h.menu()); tap('quit', () => h.menu()); tap('revive', () => h.revive()); tap('first', () => h.first()); tap('pause', () => h.pause()); tap('resume', () => h.pause()); tap('sound2', () => { h.sound(); this.soundIcon(); }); this.soundIcon();
  }
  soundIcon() { $('sound2').classList.toggle('off', !this.c.d.sound); $('sound2').setAttribute('aria-label', this.c.d.sound ? T.soundOff : T.soundOn); }
  screen(name) { document.body.dataset.screen = name; this.dial.size(); }
  loading(k) { if ($('bar')) $('bar').style.transform = `scaleX(${k})`; } loaded() { $('load').classList.add('gone'); setTimeout(() => $('load').remove(), 500); }
  fail(e) { const l = $('load'); if (!l) { this.cut(false); return; } $('loadtext').textContent = T.fail; $('bar').parentElement.hidden = true; $('loadtext').title = String(e?.message || e); }
  goalRow(m) { return this.m.goalRow(m); }
  menu(from) { this.m.show(from); this.bare(); this.dial.clear(); } gate() { this.m.gate(); this.bare(); } bare() { document.body.classList.remove('low', 'hush', 'blaze'); $('story').className = ''; $('half').className = ''; this.soundIcon(); }
  play(run, first) { document.body.classList.toggle('blaze', !!run.blaze); this.screen('run'); this.last = {}; this.passed = false; this.told_ = null; this.dial.clear(); for (const id of ['toast', 'banner', 'word']) $(id).className = ''; $('hint').className = ''; document.body.classList.remove('low', 'hush'); }
  pause(on) { this.screen(on ? 'pause' : 'run'); if (on) $('pmissions').innerHTML = this.c.d.m.map((m) => this.goalRow(m)).join(''); }
  // ---------- the story between two places
  cut(on, c, text) { const e = $('cut'); e.className = on ? text ? 'on told' : 'on' : ''; if (on && text && CHAPTERS[c]) { $('cn').textContent = fill(T.chapter, { n: c + 1 }); $('ct').textContent = W[CHAPTERS[c].id][0]; } }
  story(c) { const w = W[CHAPTERS[c].id], s = $('story'); $('sn').textContent = fill(T.chapter, { n: c + 1 }); $('st').textContent = w[0]; $('sl').textContent = w[1]; again(s, 'show'); this.told = c; this.last.unit = null; }
  horns(c, n) { $('h1').textContent = W.ends[CHAPTERS[c].id]; $('h2').innerHTML = three(n); again($('hornbox'), 'show'); }
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; } }
  hud(run, t, dt) {
    const w = run.wave, c = w.ch, M = G.world?.ch === c && G.world.meter, u = CHAPTERS[c].meter[2], v = M ? G.world.meter() : CHAPTERS[c].endless ? Math.max(1, w.round * 3 + w.j % 3 + 1) : shows(c, run.frac); if (this.last.unit !== c) { this.last.unit = c; this.shown = v; $('unit').textContent = W.units[u]; $('count').style.fontSize = ''; } this.shown += (v - this.shown) * .14; if (Math.abs(v - this.shown) < .6) this.shown = v; const s = (u === 'awake' || u === 'light' ? LANG === 'tr' ? '%' : '' : '') + num(Math.round(this.shown)) + ((u === 'awake' || u === 'light') && LANG !== 'tr' ? '%' : ''); this.set('count', s);
    const k = Math.round(run.takt * 100) / 100; if (this.last.takt !== k) { this.last.takt = k; $('takt').style.transform = `scaleX(${k})`; document.body.classList.toggle('low', k < .36); }
    this.set('points', num(run.score)); const best = this.c.record(run.opt.chapter); if (best && run.score > best && !this.passed) { this.passed = true; $('chase').className = 'won'; this.set('chase', T.newBest); this.banner(T.newBest, '', 1800); again($('flash'), 'white'); } else if (!this.passed) { if ($('chase').className) $('chase').className = ''; this.set('chase', best && run.score > best * .25 ? fill(T.toBest, { n: num(best - run.score + 1) }) : T.points); }
    if (this.last.hush !== run.hush) { this.last.hush = run.hush; document.body.classList.toggle('hush', run.hush); }
    if (!w.first && run.beat > .3 && run.beat < 4 && this.last.told !== w.k) { this.last.told = w.k; const L = W[CHAPTERS[c].id][2]; this.banner(L[w.j % L.length], fill(T.speed, { n: w.k + 1 }), 2300); }
    // the first times a kind of ring comes, a few words say what it wants. After that the ear does it
    const n = run.coming(), K = n && (n.type === 'L' || n.type === 'R' ? 'side' : n.pair ? 'twice' : n.type), S = this.c.d.seen ||= {}, Q = { twice: 'two', hold: 'blue', rush: 'green', still: 'black' }[K] || K; if (n && n.pair !== 2 && n.t - t < 2.6 && n !== this.told_ && (S[Q] || 0) < (Q === K ? 2 : 4)) { S[Q] = (S[Q] || 0) + 1; this.told_ = n; } if (n && n.pair === 2 && this.told_?.u === n.u && this.told_.w === n.w) this.told_ = n; if (n && n === this.told_ && K === 'rush') this.rush_ = n; const h = run.hold && run.hold === this.held_ ? T.stay : run.rush && !run.rush.done && run.rush === this.rush_ ? T.tapon : n && n === this.told_ ? K === 'side' ? n.type === 'L' ? T.ringL : T.ringR : T['ring_' + K] : ''; if (n && n === this.told_ && K === 'hold') this.held_ = n; if (this.last.hint !== h) { this.last.hint = h; if (h) $('hint').textContent = h; $('hint').className = h ? 'show' : ''; }
    const side = this.dial.draw(run, t, { mode: 'run' }, dt); if (this.last.side !== side) { this.last.side = side; $('half').className = side || ''; }
  }
  // the same red button starts the game and starts it again
  idle(run, t, dt) { this.dial.draw(run, t, { mode: 'menu', label: T.goB, locked: this.m.locked }, dt); } rest(t, dt) { this.dial.draw(null, t, { mode: 'over', label: T.againB }, dt); }
  hit(n) { this.dial.hit(n); }
  tap(e) { this.dial.stroke(e.i, e.n.want); this.float('+' + num(e.points), e.i > e.n.want ? 'gold' : ''); }
  trap(e) { this.dial.hit(e.n); if (e.cost) { this.float('−' + num(e.cost), 'bad'); again($('points'), 'less'); } this.word(T.trap, 'miss'); again($('flash'), 'red'); again($('countbox'), 'hurt'); }
wrong(e) { if (e.cost) { this.float('−' + num(e.cost), 'bad'); again($('points'), 'less'); } this.dial.oops(); this.word(e.n ? e.n.type === 'L' ? T.pressL : T.pressR : T.wrongp, 'miss'); again($('edge'), 'bad'); }   // a press where there is no RO
  blaze(on) { document.body.classList.toggle('blaze', on); if (on) this.banner(T.blaze, T.twofold, 1700); }
  word(s, cls) { $('word').textContent = s; $('word').className = cls; again($('word'), 'pop'); }
  stroke(q, points) { if (points) this.float(`+${num(points)}`, q === 'perfect' ? 'gold' : ''); if (q !== 'early') again($('countbox'), 'pop'); if (q === 'held') this.dial.full(); if (q === 'full') this.dial.full('rush'); if (q === 'calm') this.dial.full('still'); this.word(T[q], q); }
  miss(e) { this.dial.hit(e.n); this.word(T[e.why], 'miss'); again($('flash'), 'red'); again($('countbox'), 'hurt'); }
  big(e, run) { $('b1').textContent = 'RO!'; $('b2').textContent = `+${num(e.points)}${e.clean ? '. ' + T.clean : ''}`; const b = $('banner'); b.style.animationDuration = '1.7s'; b.className = 'huge'; again(b, 'show'); again($('flash'), 'white'); this.word(e.perfect ? T.perfect : T.good, e.perfect ? 'perfect' : 'good'); }
  float(s, cls) { const e = document.createElement('span'); e.textContent = s; e.className = cls || ''; const f = $('floats'); while (f.children.length > 3) f.firstChild.remove(); f.append(e); setTimeout(() => e.remove(), 900); }
  banner(a, b = '', ms = 2200) { $('b1').textContent = a; $('b2').textContent = b; const e = $('banner'); e.style.animationDuration = ms + 'ms'; e.className = ''; again(e, 'show'); }
  goal(g) { $('t1').textContent = g.type === 'daily' ? fill(T.dailyDone, { n: g.prize }) : T.done; $('t2').textContent = text(g.m, LANG); again($('toast'), 'show'); }
  over(run, r, o) {
    document.body.classList.remove('low', 'hush', 'blaze'); $('half').className = ''; this.screen('over'); $('oscore').textContent = num(r.score); const M = T.omsg, name = W[CHAPTERS[r.at].id][0]; $('omsg').textContent = !r.whole && !r.was ? fill(M[4], { c: run.opt.chapter + 1 }) : r.record ? r.was ? fill(M[1], { n: num(r.score - r.was) }) : M[0] : r.was - r.score < r.was * .15 ? fill(M[2], { n: num(r.was - r.score) }) : fill(M[3], { n: num(r.was) }); $('over').classList.toggle('record', r.record);
    $('oat').textContent = name; $('operfect').textContent = num(run.stat.perfect); $('ohorns').innerHTML = horn(true) + run.stat.stars; $('ocoins').textContent = '+' + num(r.earned); $('oup').hidden = !r.up; $('oup').textContent = T.up; $('omissions').innerHTML = this.c.d.m.map((m) => this.goalRow(m)).join(''); $('again').setAttribute('aria-label', fill(T.again, { c: name })); $('first').hidden = !r.at; $('revive').hidden = !o.canRevive; $('rtext').innerHTML = `${T.revive}<br><span class="nb">${COIN}100</span>`; $('revive').setAttribute('aria-label', T.revive + ' 100');
  }
}
