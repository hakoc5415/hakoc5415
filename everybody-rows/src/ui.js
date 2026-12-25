// Everything flat on top of the picture: menu, story, the drum rings, results.
import { text } from './goals.js';
import { wish, worn } from './goods.js';
import { Shop, pic, nameOf } from './shop.js';
import { CHAPTERS, shows } from './journey.js';
import { LANG, T, W, num, fill } from './text.js';
import { G } from './stage.js';
import { Menu, $, again, three, horn, COIN, esc } from './menu.js';
import { Board } from './board.js';
import { Scores } from './scores.js';
import { Dial, FIRES } from './dial.js';
// browsers that draw the outline of a letter behind it
const UA = navigator.userAgent, CR = /Chrome\/(\d+)/.exec(UA); if (CR ? +CR[1] >= 123 : /AppleWebKit/.test(UA)) document.documentElement.classList.add('po');
// how far it is to the next place, without a word: a shield for everything behind you, the one you are at filling up, and the flag
const dots = (n, done, q) => `<span class="dots" role="img" aria-label="${done}/${n}">${Array.from({ length: n }, (_, i) => `<i class="${i < done ? 'done' : i === done && q !== undefined ? 'now' : ''}"${i === done && q ? ` style="--q:${q}"` : ''}></i>`).join('')}</span>`, ON = '<svg class="on" viewBox="0 0 34 16" role="img" aria-label="∞"><path d="M17 8c-3-4-5.500-5.500-8.500-5.500a5.500 5.500 0 000 11c3 0 5.500-1.500 8.500-5.500s5.500-5.500 8.500-5.500a5.500 5.500 0 010 11c-3 0-5.500-1.500-8.500-5.500z"/></svg>';
export class UI {
  constructor(career, players) { this.c = career; this.last = {}; this.dial = new Dial($('dial')); this.m = new Menu(career, players); this.scores = new Scores(players, career); this.m.board = new Board(this.m, this.scores); this.m.store = new Shop(this.m); }
  on(h) {
    this.h = h; const tap = (id, f) => $(id).addEventListener('click', f); this.m.on(h);
    tap('again', () => h.again()); tap('home', () => h.menu()); tap('quit', () => h.menu()); tap('revive', () => h.revive()); tap('first', () => h.first()); tap('pause', () => h.pause()); tap('resume', () => h.pause()); tap('oprize', () => { if (this.prize) this.m.store.tab = this.prize; this.m.open('crew'); }); tap('sound2', () => { h.sound(); this.soundIcon(); }); this.soundIcon();
  }
  soundIcon() { $('sound2').classList.toggle('off', !this.c.d.sound); $('sound2').setAttribute('aria-label', this.c.d.sound ? T.soundOff : T.soundOn); }
  screen(name) { document.body.dataset.screen = name; this.dial.size(); }
  loading(k) { if (!$('bar')) return; const n = Math.round(k * 100); $('bar').style.transform = `translateX(${n - 100}%)`; $('pct').textContent = '%' + n; if (LANG !== 'tr') $('pct').textContent = n + '%'; if (!this.tips_) { let i = Math.floor(Math.random() * T.tips.length); const next = () => { if ($('loadtext')) $('loadtext').textContent = T.tips[i++ % T.tips.length]; }; next(); this.tips_ = setInterval(next, 2600); } }
  loaded() { clearInterval(this.tips_); this.loading(1); $('load').classList.add('gone'); setTimeout(() => $('load').remove(), 340); }
  fail(e) { const l = $('load'); clearInterval(this.tips_); if (!l) { this.cut(false); return; } $('loadtext').textContent = T.fail; $('bar').parentElement.hidden = true; $('loadtext').title = String(e?.message || e); }
  goalRow(m) { return this.m.goalRow(m); }
  menu(from, live) { this.m.leave(); this.m.show(from, live); this.bare(); this.dial.clear(); } gate() { this.m.gate(); this.bare(); } bare() { document.body.classList.remove('low', 'hush', 'blaze', 'look'); $('story').className = ''; $('half').className = ''; this.soundIcon(); }
  play(run, first) { document.body.classList.toggle('blaze', !!run.blaze); this.screen('run'); this.last = {}; this.passed = 0; $('points').className = ''; this.told_ = null; this.tips = {}; this.tip_ = null; this.dial.clear(); for (const id of ['toast', 'banner', 'word']) $(id).className = ''; document.body.classList.remove('won'); $('hint').className = ''; document.body.classList.remove('low', 'hush', 'look'); }
  // a colour comes for the first time: what it wants, shown by the drum and a hand. The button wakes a moment later, so that a thumb in full swing does not press it
  teach(k, done) { const i = ['ro', 'two', 'long', 'rush', 'still'].indexOf(k), c = $('teach').firstElementChild, b = $('tok'); [$('tname').textContent, $('ttext').textContent] = T.teach[k]; c.className = 'card ' + k; $('teach').querySelector('.stage').className = 'stage ' + k; $('tdemo').replaceChildren(document.querySelector('#how .demo').children[i].cloneNode(true)); $('teach').hidden = false; b.disabled = true; setTimeout(() => { b.disabled = false; }, 650); b.onclick = () => { $('teach').hidden = true; $('tdemo').replaceChildren(); this.count(done); }; }
  // three, two, one: time to look where the rings are before the game goes on
  count(done, n = 3) { const e = $('ready'); if (!n) { e.className = ''; const go = () => document.hidden ? setTimeout(go, 300) : done(); go(); return; } e.textContent = n; again(e, 'on'); setTimeout(() => this.count(done, n - 1), 480); }
  pause(on) { this.screen(on ? 'pause' : 'run'); if (on) $('pmissions').innerHTML = this.c.d.m.map((m) => this.goalRow(m)).join(''); }
  // ---------- the story between two places
  cut(on, c, text) { const e = $('cut'); e.className = on ? text ? 'on told' : 'on' : ''; if (on && text && CHAPTERS[c]) { $('cn').textContent = fill(T.chapter, { n: c + 1 }); $('ct').textContent = W[CHAPTERS[c].id][0]; } }
  story(c) { this.aside(); const w = W[CHAPTERS[c].id], s = $('story'); $('sg').innerHTML = CHAPTERS[c].endless ? T.endless : `${fill(T.goal, { next: W[CHAPTERS[c + 1].id][0] })} ${dots(CHAPTERS[c].bpm.length, 0)}`; $('sg').className = CHAPTERS[c].endless ? '' : 'to'; $('sn').textContent = fill(T.chapter, { n: c + 1 }); $('st').textContent = w[0]; $('sl').textContent = w[1]; s.classList.toggle('after', performance.now() - (this.crowned || -1e4) < 2300); again(s, 'show'); this.told = c; this.last.unit = null; }
  horns(c, n) { this.aside(); $('h1').textContent = W.ends[CHAPTERS[c].id]; $('h2').innerHTML = three(n); this.crowned = performance.now(); again($('hornbox'), 'show'); }
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; } }
  hud(run, t, dt) {
    const w = run.wave, c = w.ch, M = G.world?.ch === c && G.world.meter, u = CHAPTERS[c].meter[2], v = M ? G.world.meter() : CHAPTERS[c].endless ? Math.max(1, w.round * 3 + w.j % 3 + 1) : shows(c, run.frac); if (this.last.unit !== c) { this.last.unit = c; this.shown = v; this.wrote = 1; $('unit').textContent = W.units[u]; $('ptsw').textContent = T.points; } this.shown += (v - this.shown) * .14; if (Math.abs(v - this.shown) < .6) this.shown = v; const s = (u === 'awake' || u === 'light' ? LANG === 'tr' ? '%' : '' : '') + num(Math.round(this.shown)) + ((u === 'awake' || u === 'light') && LANG !== 'tr' ? '%' : ''); if ((this.wrote += dt) >= .1) { this.wrote = 0; this.set('count', s); }   // ten times a second runs as smoothly to the eye as sixty, and costs a sixth
    const k = Math.round(run.takt * 100) / 100; if (this.last.takt !== k) { if (k < (this.last.takt ?? 1) - .02) again($('power'), 'less'); this.last.takt = k; $('takt').style.transform = `translateY(${((1 - k) * 17).toFixed(2)}px)`; document.body.classList.toggle('low', k < .36); }
    this.set('points', num(run.score)); const best = this.c.record(run.opt.chapter); if (best && run.score > best && !this.passed) { this.passed = run.t; $('points').classList.add('best'); this.banner(T.newBest, '', 1800); again($('flash'), 'white'); } this.set('chase', this.passed ? run.t - this.passed < 6 ? T.newBest : '' : best && run.score > best * .6 ? fill(T.toBest, { n: num(best - run.score + 1) }) : '');
    // the way to the next place: a shield for every wave of the chapter, and the flag at the end of it
    { const n = CHAPTERS[c].bpm.length, on = CHAPTERS[c].endless, key = w.k + '/' + c; if (this.last.way !== key) { this.last.way = key; $('way').classList.toggle('endless', !!on); $('pips').innerHTML = on ? ON : dots(n, w.j, 0); $('pway').innerHTML = on ? T.endless : `${fill(T.goal, { next: W[CHAPTERS[c + 1].id][0] })} ${dots(n, w.j)}`; this.piece = on ? null : $('pips').firstChild.children[w.j]; } if (this.piece) { const q = Math.round(Math.max(0, Math.min(1, (run.beat - (w.pre || 0)) / (w.big - (w.pre || 0)))) * 40) / 40; if (this.last.q !== q) { this.last.q = q; this.piece.style.setProperty('--q', q); } } }
    if (this.last.speed !== w.k) { const up = this.last.speed !== undefined; this.last.speed = w.k; $('speed').textContent = fill(T.speed, { n: w.k + 1 }); if (up) again($('speed'), 'up'); }
    if (this.last.shield !== run.shield) { this.last.shield = run.shield; $('shields').hidden = !run.shield; $('shieldn').textContent = run.shield; }
    if (this.last.look !== run.show) { this.last.look = run.show; document.body.classList.toggle('look', run.show); }
    if (this.last.hush !== run.hush) { this.last.hush = run.hush; document.body.classList.toggle('hush', run.hush); }
    if (!w.first && run.beat > .3 && run.beat < 4 && this.last.told !== w.k) { this.last.told = w.k; const L = W[CHAPTERS[c].id][2]; this.banner(T.faster, L[w.j % L.length], 2300); }
    // the first times a kind of ring comes, a few words say what it wants. After that the ear does it
    const n = run.coming(), K = n && (n.type === 'L' || n.type === 'R' ? 'side' : n.pair ? 'twice' : n.type), S = this.c.d.seen ||= {}, Q = { twice: 'two', hold: 'blue', rush: 'green', still: 'black' }[K] || K; if (n && n.pair !== 2 && n.t - t < 2.6 && n !== this.told_ && (S[Q] || 0) < (Q === K ? 2 : 4)) { S[Q] = (S[Q] || 0) + 1; this.told_ = n; } if (n && n.pair === 2 && this.told_?.u === n.u && this.told_.w === n.w) this.told_ = n; if (n && n === this.told_ && K === 'rush') this.rush_ = n; const h = run.hold && run.hold === this.held_ ? T.stay : run.rush && !run.rush.done && run.rush === this.rush_ ? T.tapon : n && n === this.told_ ? K === 'side' ? n.type === 'L' ? T.ringL : T.ringR : T['ring_' + K] : ''; if (n && n === this.told_ && K === 'hold') this.held_ = n; const tip = this.tip(run, t), say = h || tip; if (this.last.hint !== say) { this.last.hint = say; if (say) $('hint').textContent = say; if (!say) $('hint').classList.remove('show'); else $('hint').className = h ? 'show k_' + (run.hold ? 'hold' : run.rush && !run.rush.done ? 'rush' : K || 'ro') : 'show fire'; }
    const side = this.dial.draw(run, t, { mode: 'run', fire: T.fire, combo: T.combo, skin: this.c.d.drum, flame: this.c.d.flame }, dt); if (this.last.side !== side) { this.last.side = side; $('half').className = side || ''; }
  }
  // the same red button starts the game and starts it again
  idle(run, t, dt) { this.dial.draw(run, t, { mode: 'menu', skin: this.c.d.drum, flame: this.c.d.flame, label: T.goB, locked: this.m.locked }, dt); } rest(t, dt) { this.dial.draw(null, t, { mode: 'over', label: T.againB }, dt); }
  hit(n) { this.dial.hit(n); }
  // the first times, a few words about the flame beside the drum
  tip(run, t) { const S = this.c.d.seen ||= {}, W = run.stat, say = (k, n, words) => { if ((S[k] || 0) >= n || this.tips?.[k]) return; (this.tips ||= {})[k] = true; S[k] = (S[k] || 0) + 1; this.tip_ = [words, t + 3.2]; }; if (this.tip_ && t < this.tip_[1]) return this.tip_[0]; if (W.strokes >= 2 && !run.blaze) say('fire1', 3, T.tipfire); if (run.fire > .72 && !run.blaze) say('fire2', 3, T.tipnear); if ((W.wrong || W.missed) && run.takt < .97) say('heart', 3, T.tipheart); if (W.wrong > 1 && !run.blaze && run.fire > 0) say('fire3', 2, T.tipwrong); return this.tip_ && t < this.tip_[1] && t > this.tip_[1] - 3.3 ? this.tip_[0] : ''; }
  tap(e) { this.dial.stroke(e.ten); this.float('+' + num(e.points), e.ten ? 'gold' : ''); }
  rushed(e, best) { this.dial.full('rush'); this.word(fill(best ? T.tapbest : T.taps, { n: e.count }), best || e.good ? 'full' : ''); }   // the green one is over: how many times was it
  trap(e) { this.dial.hit(e.n); if (e.cost) { this.float('−' + num(e.cost), 'bad'); again($('countbox'), 'less'); } this.word(T.trap, 'miss'); again($('flash'), 'red'); again($('countbox'), 'hurt'); }
wrong(e) { if (e.cost) { this.float('−' + num(e.cost), 'bad'); again($('countbox'), 'less'); } this.dial.oops(); this.word(e.n ? e.n.type === 'L' ? T.pressL : T.pressR : T.wrongp, 'miss'); again($('edge'), 'bad'); }   // a press where there is no RO
  // what is worn: the colour of the fire and the sound of the drum
  dress() { const d = this.c.d, f = FIRES[worn(d, 'flame')], r = document.documentElement.style, [a, b, c, e] = f.w; for (const [k, v] of [['f0', a], ['f1', b], ['f2', c], ['f3', e], ['ga', b + 'a6'], ['gb', f.b + 'd9']]) r.setProperty('--' + k, v); G.sound.struck = worn(d, 'tone'); }
  shield(e) { this.dial.hit(e.n); this.word(T.shieldword, 'off'); this.last.shield = -1; }
  blaze(on, n = 10) { document.body.classList.toggle('blaze', on); if (on) { this.aside(); $('b1').textContent = T.blaze; $('b2').textContent = fill(T.twofold, { n }); const b = $('banner'); b.style.animationDuration = '2.6s'; b.className = 'huge hot'; again(b, 'show'); again($('flash'), 'white'); } }
  word(s, cls) { $('word').textContent = s; $('word').className = cls; again($('word'), 'pop'); }
  stroke(q, points) { if (points) this.float(`+${num(points)}`, q === 'perfect' ? 'gold' : ''); if (q !== 'early') again($('countbox'), 'pop'); if (q === 'held') this.dial.full(); if (q === 'calm') this.dial.full('still'); this.word(T[q], q); }
  miss(e) { this.dial.hit(e.n); this.word(T[e.why], 'miss'); again($('flash'), 'red'); again($('countbox'), 'hurt'); }
  big(e, run) { this.aside(); $('b1').textContent = 'RO!'; $('b2').textContent = `+${num(e.points)}${e.clean ? '. ' + T.clean : ''}`; const b = $('banner'); b.style.animationDuration = '1.7s'; b.className = 'huge'; again(b, 'show'); again($('flash'), 'white'); this.word(e.perfect ? T.perfect : T.good, e.perfect ? 'perfect' : 'good'); }
  float(s, cls) { const e = document.createElement('span'); e.textContent = s; e.className = cls || ''; const f = $('floats'); while (f.children.length > 3) f.firstChild.remove(); f.append(e); setTimeout(() => e.remove(), 900); }
  banner(a, b = '', ms = 2200) { this.aside(); $('b1').textContent = a; $('b2').textContent = b; const e = $('banner'); e.style.animationDuration = ms + 'ms'; e.className = ''; again(e, 'show'); }
  // what was finished while rowing: one after the other, in the letters of the game. It waits until the large words before it are gone
  goal(g) { (this.queue ||= []).push(g); if (!this.telling) this.tell(); }
  tell() {
    clearTimeout(this.telling); if (!this.queue?.length || !['run', 'pause'].includes(document.body.dataset.screen)) { this.telling = 0; this.queue = []; document.body.classList.remove('won'); return; } if (['banner', 'hornbox', 'story'].some((id) => { const e = $(id); return e.getAnimations().some((a) => a.playState === 'running'); }) || document.body.dataset.screen === 'pause') { document.body.classList.remove('won'); this.telling = setTimeout(() => this.tell(), 250); return; }
    const g = this.queue.shift(); this.told1 = g; $('t1').textContent = T.wonq[g.type]; $('t2').innerHTML = `${g.m ? esc(text(g.m, LANG)) + ' ' : ''}<span class="nb">${COIN}${g.prize}</span>`; document.body.classList.add('won'); this.since = performance.now(); again($('toast'), 'show'); this.telling = setTimeout(() => this.tell(), 2900);
  }
  // larger words come: a message that nobody has had time to read steps back and comes again after them
  aside() { if (!document.body.classList.contains('won')) return; $('toast').classList.remove('show'); document.body.classList.remove('won'); if (performance.now() - this.since < 1500) this.queue.unshift(this.told1); clearTimeout(this.telling); this.telling = setTimeout(() => this.tell(), 250); }
  over(run, r, o) {
    document.body.classList.remove('low', 'hush', 'blaze'); $('half').className = ''; this.screen('over'); $('oscore').textContent = num(r.score); const M = T.omsg, name = W[CHAPTERS[r.at].id][0]; $('omsg').textContent = !r.whole && !r.was ? fill(M[4], { c: run.opt.chapter + 1 }) : r.record ? r.was ? fill(M[1], { n: num(r.score - r.was) }) : M[0] : r.was - r.score < r.was * .15 ? fill(M[2], { n: num(r.was - r.score) }) : fill(M[3], { n: num(r.was) }); $('over').classList.toggle('record', r.record);
    const C = CHAPTERS[r.at], next = CHAPTERS[r.at + 1]; $('owhy').innerHTML = `<b>${T.why}</b>${C.endless ? '' : `${fill(T.left, { next: W[next.id][0] })} ${dots(C.bpm.length, run.wave.j, Math.max(.02, Math.min(1, run.beat / run.wave.big)).toFixed(2))}`}`;
    // what the points have become, and what they are good for
    { const d = this.c.d, g = wish(d); $('oturn').textContent = fill(T.turned, { p: num(r.score), n: num(r.earned) }) + (r.extra ? '. ' + fill(T.extra, { n: num(r.extra) }) : ''); $('oprize').classList.toggle('all', !g); if (g) { const what = nameOf(g.kind, g.k), k = Math.min(1, d.coins / g.price); $('opic').className = g.kind; $('opic').innerHTML = pic(g.kind, g.k); this.prize = g.kind; $('owish').textContent = fill(T.wish, { what }) + (k < 1 ? ` · ${num(d.coins)}/${num(g.price)}` : '. ' + T.got); $('oprize').classList.toggle('can', k >= 1); $('obar').style.width = '0%'; setTimeout(() => { $('obar').style.width = 100 * k + '%'; }, 350); } }
    this.m.board.told(r.score);
    $('oat').textContent = name; $('operfect').textContent = num(run.stat.perfect); $('ohorns').innerHTML = horn(true) + run.stat.stars; { const M = [...new Set(r.medals.map((m) => T.medals[m.k][0]))], L = [...(r.up ? [T.up] : []), ...(M.length ? [`${T.wonq.medal}: ${M.slice(0, 2).join(', ')}${M.length > 2 ? ' +' + (M.length - 2) : ''}`] : [])]; $('oup').hidden = !L.length; $('oup').textContent = L.join('. '); } $('omissions').innerHTML = this.c.d.m.map((m) => this.goalRow(m)).join(''); $('again').setAttribute('aria-label', fill(T.again, { c: name })); $('first').hidden = !r.at; $('revive').hidden = !o.canRevive; $('rtext').innerHTML = `${T.revive}<br><span class="nb">${COIN}100</span>`; $('revive').setAttribute('aria-label', T.revive + ' 100');
  }
}
