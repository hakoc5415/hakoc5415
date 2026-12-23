// Everything flat on top of the picture: menu, score, the drum ring, results.
import { LEADS, text, ordinal } from './goals.js';
import { FIRST_STREET, BLOCK } from './rules.js';
const $ = (id) => document.getElementById(id), num = (n) => Math.floor(n).toLocaleString('en-US'), esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
const ICON = { check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>', krone: '<svg class="kr" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/></svg>' };
export class UI {
  constructor(career) { this.c = career; this.tab = 'play'; this.last = {}; this.hintN = 9; }
  on(h) {
    this.h = h; const tap = (id, f) => $(id).addEventListener('click', f);
    tap('go', () => h.start()); tap('again', () => h.again()); tap('home', () => h.menu()); tap('quit', () => h.menu()); tap('revive', () => h.revive()); tap('pause', () => h.pause()); tap('resume', () => h.pause());
    for (const id of ['sound', 'sound2']) tap(id, () => { const on = h.sound(); this.soundIcon(on); });
    tap('tabplay', () => this.setTab('play')); tap('tabcrew', () => this.setTab('crew')); this.soundIcon(this.c.d.sound);
    $('leads').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b) return; const d = this.c.d, k = b.dataset.k; if (k === 'shirt') { if (d.shirt) d.away = !d.away; else if (d.coins >= 250) { d.coins -= 250; d.shirt = true; d.away = true; } else return again(b, 'no'); } else if (d.own.includes(k)) d.lead = k; else if (d.coins >= LEADS[k].price) { d.coins -= LEADS[k].price; d.own.push(k); d.lead = k; } else return again(b, 'no'); this.c.save(); this.menuData(); });
  }
  soundIcon(on) { for (const id of ['sound', 'sound2']) { $(id).classList.toggle('off', !on); $(id).setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); } }
  screen(name) { document.body.dataset.screen = name; }
  loading(k) { $('bar').style.transform = `scaleX(${k})`; } loaded() { $('load').classList.add('gone'); setTimeout(() => $('load').remove(), 500); }
  fail(e) { $('loadtext').textContent = 'The game could not start on this device. Reload the page to try again.'; $('bar').parentElement.hidden = true; $('loadtext').title = String(e?.message || e); }
  setTab(t) { this.tab = t; document.body.dataset.tab = t; $('tabplay').setAttribute('aria-pressed', t === 'play'); $('tabcrew').setAttribute('aria-pressed', t === 'crew'); }
  goalRow(m, extra = '') { const now = Math.min(m.n, Math.floor(m.done ? m.n : m.now ?? m.have ?? 0)), p = m.k === 'street' ? Math.max(0, (now - FIRST_STREET) / (m.n - FIRST_STREET)) : now / m.n; return `<li class="${m.done ? 'done' : ''}"><i>${m.done ? ICON.check : ''}</i><span>${esc(text(m))}${extra}</span><b>${m.done ? '' : m.one ? '' : `${num(now)}/${num(m.n)}`}</b><u style="transform:scaleX(${m.done ? 1 : m.one ? 0 : p})"></u></li>`; }
  menuData() {
    const d = this.c.d; this.c.today(); $('best').textContent = d.best ? num(d.best) : '–'; $('bests').textContent = d.best ? `Best, as far as ${ordinal(d.bestStreet)} St` : 'No score yet'; $('purse').innerHTML = ICON.krone + num(d.coins); $('level').textContent = '×' + d.level;
    $('missions').innerHTML = d.m.map((m) => this.goalRow(m)).join(''); const g = { ...this.c.goal, done: d.dayDone, now: d.dayHave || 0, one: 1 }; $('daily').innerHTML = this.goalRow(g); $('prize').innerHTML = d.dayDone ? (d.streak > 1 ? `${d.streak} days in a row` : 'Done. New one tomorrow') : `${ICON.krone}${g.prize}${d.streak > 0 ? ` · ${d.streak}-day streak` : ''}`;
    $('leads').innerHTML = Object.entries(LEADS).map(([k, l]) => { const own = d.own.includes(k), on = d.lead === k; return `<button data-k="${k}" class="${on ? 'on' : ''} ${!own && d.coins < l.price ? 'poor' : ''}"><img src="assets/face_${k}.webp" alt=""><strong>${l.name}</strong><small>${l.line}</small><em>${on ? 'Leading' : own ? 'Choose' : ICON.krone + l.price}</em></button>`; }).join('') + `<button data-k="shirt" class="wide ${d.away ? 'on' : ''} ${!d.shirt && d.coins < 250 ? 'poor' : ''}"><strong>White shirt</strong><em>${d.away ? 'Wearing it' : d.shirt ? 'Wear it' : ICON.krone + 250}</em></button>`;
  }
  menu() { this.screen('menu'); this.setTab('play'); this.menuData(); }
  play(run, first) { this.screen('run'); this.last = {}; this.shown = 0; this.passed = false; this.hintN = first ? 0 : 9; $('hint').className = ''; $('toast').className = ''; $('banner').className = ''; $('ring').hidden = true; document.body.classList.remove('rushing', 'shaken'); $('street').textContent = ordinal(run.stat.street); this.power(null); }
  pause(on) { this.screen(on ? 'pause' : 'run'); if (on) $('pmissions').innerHTML = this.c.d.m.map((m) => this.goalRow(m)).join(''); }
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; } }
  hud(run) {
    this.shown += (run.score - this.shown) * .25; if (run.score - this.shown < 2) this.shown = run.score; this.set('score', num(this.shown)); if (this.last.len !== $('score').textContent.length) { this.last.len = $('score').textContent.length; $('score').style.fontSize = this.last.len > 6 ? '33px' : ''; } this.set('mult', '×' + run.mult); this.set('crew', num(run.crew)); this.set('kr', num(run.coins));
    const m = Math.round(run.meter * 100) / 100; if (this.last.meter !== m) { this.last.meter = m; $('fill').style.transform = `scaleX(${m})`; }
    const best = this.c.d.best; if (best > 0) { if (run.score > best && !this.passed) { this.passed = true; this.banner('New best!', num(best) + ' beaten'); $('chase').textContent = 'New best'; $('chase').className = 'won'; } else if (!this.passed) { this.set('chase', num(best - run.score) + ' to your best'); if ($('chase').className) $('chase').className = ''; } } else this.set('chase', '');
    const sh = run.shaken > 0 ? Math.ceil(run.shaken * 10) / 10 : 0; if (this.last.sh !== sh) { if (!this.last.sh !== !sh) document.body.classList.toggle('shaken', sh > 0); if (sh > (this.last.sh || 0)) this.shMax = sh; this.last.sh = sh; $('regroup').style.transform = `scaleX(${sh / (this.shMax || 1)})`; }
    const pw = run.magnet > 0 ? run.magnet / run.opt.magnet : run.x2 > 0 ? run.x2 / run.opt.x2 : 0; if (pw || this.last.pw) { this.last.pw = pw; $('pw').style.transform = `scaleX(${pw})`; if (!pw) this.power(null); }
    const R = run.rush; if (R) { const n = R.beats.find((b) => !b.hit && b.t > R.t - .16); $('ring').hidden = !n; if (n) { const k = Math.max(0, n.t - R.t); $('close').style.transform = `scale(${1 + Math.min(1.6, k * 2.5)})`; $('close').style.opacity = k > .75 ? 0 : 1 - k; } this.set('strokes', `${R.good}/${R.beats.length}`); }
    if (this.hintN < 4) { const s = run.stat, h = [['Swipe left or right to change lane', s.lanes > 0], ['Swipe up to jump', s.jumps > 0], ['Swipe down to slide on your knees', s.slides > 0], ['Pick up fans. They keep you in the run', s.fans > 0]][this.hintN]; if (!this.hinting && performance.now() > (this.quiet || 0)) { this.hinting = true; this.hintAt = run.t; $('hint').textContent = h[0]; $('hint').className = 'show'; } if (this.hinting && (h[1] && run.t - this.hintAt > .8 || run.t - this.hintAt > 9)) { this.hinting = false; this.hintN++; $('hint').className = ''; } }
  }
  coin() { again($('krbox'), 'pop'); }
  join(n, run) { this.float(`+${n}`, 'fan'); again($('crewbox'), 'pop'); }
  crash(n) { this.float(`−${n} fans`, 'bad'); this.warned = (this.warned || 0) + 1; if (this.warned <= 3) this.banner('Regroup!', 'One more hit now ends the run'); again($('crewbox'), 'hurt'); again($('flash'), 'red'); }
  bonus(p, combo) { this.float(`Close! +${num(p)}`, combo > 3 ? 'hot' : ''); }
  float(s, cls) { const e = document.createElement('span'); e.textContent = s; e.className = cls || ''; const f = $('floats'); while (f.children.length > 2) f.firstChild.remove(); f.append(e); setTimeout(() => e.remove(), 900); }
  street(n) { $('street').textContent = ordinal(n); again($('sign'), 'pop'); }
  power(k) { $('power').hidden = !k; if (k) $('pname').textContent = k === 'horn' ? 'Viking horn: everyone comes running' : 'Brunost: double points'; }
  banner(a, b = '') { this.quiet = performance.now() + 2100; $('hint').className = ''; this.hinting = false; $('b1').textContent = a; $('b2').textContent = b; again($('banner'), 'show'); }
  goal(g) { $('t1').textContent = g.type === 'daily' ? `Daily challenge done. +${g.prize} kroner` : 'Mission complete'; $('t2').textContent = text(g.m); again($('toast'), 'show'); }
  rush(on) { document.body.classList.toggle('rushing', on); if (on) { this.banner('RO!', 'Tap on every drum beat'); $('ring').hidden = false; $('ringt').textContent = 'RO!'; } else $('ring').hidden = true; }
  stroke(q, pts, streak) { const w = { perfect: 'Perfect!', good: 'Good', off: 'Wait for it', miss: 'Missed' }[q]; $('ringt').textContent = q === 'perfect' || q === 'good' ? 'RO!' : '…'; $('word').textContent = w; $('word').className = q; again($('word'), 'pop'); if (q === 'perfect') again($('flash'), 'white'); if (q !== 'off' && q !== 'miss') again($('target'), 'hit'); }
  over(run, r, o) {
    document.body.classList.remove('shaken');
    this.screen('over'); $('oscore').textContent = num(r.score); $('omsg').textContent = r.record ? (r.was ? `New best. ${num(r.score - r.was)} more than before` : 'Your first score. Beat it') : r.was - r.score < r.was * .12 ? `So close. ${num(r.was - r.score)} short of your best` : `Your best is ${num(r.was)}`; $('over').classList.toggle('record', r.record);
    $('ostreet').textContent = ordinal(run.stat.street); $('ocrew').textContent = num(run.stat.maxCrew); $('ocoins').textContent = num(run.coins); $('operfect').textContent = num(run.stat.perfect); $('oup').hidden = !r.up; if (r.up) $('oup').textContent = `All three missions done. Every run now starts at ×${r.level}`; $('omissions').innerHTML = this.c.d.m.map((m) => this.goalRow(m)).join(''); $('revive').hidden = !o.canRevive; $('revive').innerHTML = `Keep running ${ICON.krone}100`;
  }
}
