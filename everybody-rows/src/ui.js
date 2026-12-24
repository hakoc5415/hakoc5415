// Everything flat on top of the picture: menu, story, the drum rings, results.
import { LEADS, text } from './goals.js';
import { CHAPTERS, shows } from './journey.js';
import { LANG, T, W, num, fill } from './text.js';
import { G } from './stage.js';
const $ = (id) => document.getElementById(id), esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), BOOM = W.boom;
const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
const ICON = { check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>', krone: '<svg class="kr" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/></svg>' };
const horn = (on) => `<svg class="hn ${on ? 'on' : ''}" viewBox="0 0 24 24"><path d="M4 4.500l5.500-1.500c.6 6.500 4.500 11 11.500 13.500-7.500 3.500-17 .5-17-12z"/></svg>`, three = (n) => `<span class="horns">${[1, 2, 3].map((i) => horn(i <= n)).join('')}</span>`;
export class UI {
  constructor(career) { this.c = career; this.tab = 'play'; this.last = {}; this.g = $('rings').getContext('2d'); this.marks = new Map(); document.documentElement.lang = LANG; for (const e of document.querySelectorAll('[data-t]')) e.textContent = T[e.dataset.t]; }
  on(h) {
    this.h = h; const tap = (id, f) => $(id).addEventListener('click', f);
    tap('go', () => h.start()); tap('again', () => h.again()); tap('home', () => h.menu()); tap('quit', () => h.menu()); tap('revive', () => h.revive()); tap('first', () => h.first()); tap('pause', () => h.pause()); tap('resume', () => h.pause()); tap('creditsb', () => { $('credits').hidden = false; }); tap('creditsx', () => { $('credits').hidden = true; });
    for (const id of ['sound', 'sound2']) tap(id, () => { const on = h.sound(); this.soundIcon(on); }); for (const t of ['play', 'goals', 'crew']) tap('tab' + t, () => this.setTab(t)); this.soundIcon(this.c.d.sound);
    $('chapters').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('locked')) return again(b, 'no'); h.pick(+b.dataset.c); });
    $('leads').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b) return; const d = this.c.d, k = b.dataset.k; if (k === 'shirt') { if (d.shirt) d.away = !d.away; else if (d.coins >= 200) { d.coins -= 200; d.shirt = true; d.away = true; } else return again(b, 'no'); } else if (d.own.includes(k)) d.lead = k; else if (d.coins >= LEADS[k].price) { d.coins -= LEADS[k].price; d.own.push(k); d.lead = k; } else return again(b, 'no'); this.c.save(); this.menuData(); });
  }
  soundIcon(on) { for (const id of ['sound', 'sound2']) { $(id).classList.toggle('off', !on); $(id).setAttribute('aria-label', on ? T.soundOff : T.soundOn); } }
  screen(name) { document.body.dataset.screen = name; }
  loading(k) { if ($('bar')) $('bar').style.transform = `scaleX(${k})`; } loaded() { $('load').classList.add('gone'); setTimeout(() => $('load').remove(), 500); }
  fail(e) { const l = $('load'); if (!l) { this.cut(false); return; } $('loadtext').textContent = T.fail; $('bar').parentElement.hidden = true; $('loadtext').title = String(e?.message || e); }
  setTab(t) { this.tab = t; document.body.dataset.tab = t; for (const k of ['play', 'goals', 'crew']) $('tab' + k).setAttribute('aria-pressed', t === k); }
  goalRow(m) { const now = Math.min(m.n, Math.floor(m.done ? m.n : m.now ?? m.have ?? 0)), p = now / m.n; return `<li class="${m.done ? 'done' : ''}"><i>${m.done ? ICON.check : ''}</i><span>${esc(text(m, LANG))}</span><b>${m.done || m.one ? '' : `${num(now)}/${num(m.n)}`}</b><u style="transform:scaleX(${m.done ? 1 : m.one ? 0 : p})"></u></li>`; }
  menuData(from = this.from || 0) {
    const d = this.c.d; this.from = from; this.c.today(); $('best').textContent = d.best ? num(d.best) : '–'; $('bests').textContent = d.best ? T.best : T.none; $('purse').innerHTML = ICON.krone + num(d.coins); $('hornsum').innerHTML = `${horn(true)}${d.horns.reduce((a, b) => a + (b || 0), 0)}<small>/${(CHAPTERS.length - 1) * 3}</small>`;
    $('chapters').innerHTML = CHAPTERS.map((c, i) => { const locked = i > d.reached; return `<button data-c="${i}" class="${i === from ? 'on' : ''} ${locked ? 'locked' : ''}" ${locked ? `aria-label="${esc(W[c.id][0])}. ${esc(T.locked)}"` : ''}><img src="assets/ch/${c.id}.webp" alt="" loading="lazy"><em>${i + 1}</em><strong>${esc(W[c.id][0])}</strong>${c.endless ? '<span class="horns inf">∞</span>' : three(d.horns[i] || 0)}</button>`; }).join(''); $('go').textContent = from ? fill(T.goon, { c: W[CHAPTERS[from].id][0] }) : T.begin; const on = $('chapters').querySelector('button.on'); if (on) { const go = () => { $('chapters').scrollLeft = on.offsetLeft - 60; }; go(); requestAnimationFrame(go); }
    $('missions').innerHTML = d.m.map((m) => this.goalRow(m)).join(''); $('daily').innerHTML = this.goalRow({ ...this.c.goal, done: d.dayDone, now: d.dayHave || 0, one: 1 }); $('prize').innerHTML = d.dayDone ? (d.streak > 1 ? fill(T.days, { n: d.streak }) : T.tomorrow) : `${ICON.krone}${this.c.goal.prize}${d.streak > 0 ? ' · ' + fill(T.streak, { n: d.streak }) : ''}`;
    $('leads').innerHTML = Object.entries(LEADS).map(([k, l]) => { const own = d.own.includes(k), on = d.lead === k; return `<button data-k="${k}" class="${on ? 'on' : ''} ${!own && d.coins < l.price ? 'poor' : ''}"><img src="assets/face_${k}.webp" alt=""><strong>${l.name}</strong><small>${T.lines[k]}</small><em>${on ? T.drum : own ? T.choose : ICON.krone + l.price}</em></button>`; }).join('') + `<button data-k="shirt" class="wide ${d.away ? 'on' : ''} ${!d.shirt && d.coins < 200 ? 'poor' : ''}"><strong>${T.shirt}</strong><em>${d.away ? T.wearing : d.shirt ? T.wear : ICON.krone + 200}</em></button>`;
  }
  menu(from) { this.screen('menu'); this.setTab('play'); this.menuData(from); document.body.classList.remove('low', 'hush'); $('story').className = ''; }
  play(run, first) { this.screen('run'); this.last = {}; this.passed = false; this.first = first && !run.revived; this.marks.clear(); for (const id of ['toast', 'banner', 'word']) $(id).className = ''; $('hint').className = ''; document.body.classList.remove('low', 'hush'); }
  pause(on) { this.screen(on ? 'pause' : 'run'); if (on) $('pmissions').innerHTML = this.c.d.m.map((m) => this.goalRow(m)).join(''); }
  // ---------- the story between two places
  cut(on, c, text) { const e = $('cut'); e.className = on ? text ? 'on told' : 'on' : ''; if (on && text && CHAPTERS[c]) { $('cn').textContent = fill(T.chapter, { n: c + 1 }); $('ct').textContent = W[CHAPTERS[c].id][0]; } }
  story(c) { const w = W[CHAPTERS[c].id], s = $('story'); $('sn').textContent = fill(T.chapter, { n: c + 1 }); $('st').textContent = w[0]; $('sl').textContent = w[1]; again(s, 'show'); this.told = c; this.last.unit = null; }
  horns(c, n) { $('h1').textContent = W.ends[CHAPTERS[c].id]; $('h2').innerHTML = three(n); again($('hornbox'), 'show'); }
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; } }
  hud(run, t) {
    const w = run.wave, c = w.ch, M = G.world?.ch === c && G.world.meter, u = CHAPTERS[c].meter[2], v = M ? G.world.meter() : CHAPTERS[c].endless ? Math.max(1, w.round * 3 + w.j % 3 + 1) : shows(c, run.frac); if (this.last.unit !== c) { this.last.unit = c; this.shown = v; $('unit').textContent = W.units[u]; $('count').style.fontSize = ''; } this.shown += (v - this.shown) * .14; if (Math.abs(v - this.shown) < .6) this.shown = v; const s = (u === 'awake' || u === 'light' ? LANG === 'tr' ? '%' : '' : '') + num(Math.round(this.shown)) + ((u === 'awake' || u === 'light') && LANG !== 'tr' ? '%' : ''); this.set('count', s);
    const k = Math.round(run.takt * 100) / 100; if (this.last.takt !== k) { this.last.takt = k; $('takt').style.transform = `scaleX(${k})`; document.body.classList.toggle('low', k < .36); }
    this.set('points', num(run.score)); const best = this.c.d.best, whole = run.opt.chapter === 0; if (whole && best && run.score > best && !this.passed) { this.passed = true; $('chase').className = 'won'; this.set('chase', T.newBest); } else if (!this.passed) { if ($('chase').className) $('chase').className = ''; this.set('chase', whole && best && best - run.score < best * .35 ? fill(T.toBest, { n: num(best - run.score + 1) }) : T.points); }
    this.set('mult', run.mult > 1 ? `×${run.mult}` : ''); if (this.last.hush !== run.hush) { this.last.hush = run.hush; document.body.classList.toggle('hush', run.hush); }
    if (!w.first && run.beat > .3 && run.beat < 4 && this.last.told !== w.k) { this.last.told = w.k; const L = W[CHAPTERS[c].id][2]; this.banner(L[w.j % L.length], '', 2300); }
    if (this.first) { const n = run.stat.strokes, h = run.k === 0 && n < 4 && !run.hush && run.beat > w.pre - 1 ? fill(T.tap, { b: BOOM }) : run.hush && run.k === 0 ? fill(T.waitBig, { b: BOOM }) : ''; if (this.last.hint !== h) { this.last.hint = h; if (h) $('hint').textContent = h; $('hint').className = h ? 'show' : ''; } }
    this.pads(run, t);
  }
  // three pads, always the same: BOOM  BOOM  RO! and a ball that bounces along and lands on each one exactly on its beat
  pads(run, t) {
    const g = this.g, c = g.canvas, d = Math.min(2.5, devicePixelRatio || 1), W = 360, H = 200; if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const U = []; for (const w of [run.waves[run.k], run.waves[Math.max(0, run.k + 1)]]) if (w) for (let i = 0; i < w.units; i++) { const N = w.notes.filter((n) => n.u === i), last = N[N.length - 1]; if (last.end + Math.min(.30, w.beat * .42) > t) U.push(N); if (U.length > 1) break; }
    const N = U[0]; let side = ''; if (N) {
      const big = N[2].type === 'big', S = N.map((n) => n.type === 'drum' ? (big ? 40 : 35) : big ? 66 : N.length > 3 ? 44 : 55), gap = N.length > 3 ? 9 : 14, total = S.reduce((a, s) => a + 2 * s, 0) + gap * (N.length - 1); let x = (W - total) / 2; const X = S.map((s) => { const q = x + s; x += 2 * s + gap; return q; }), Y = 126;
      const first = N[0].t, wait = first - t, show = Math.min(1, Math.max(.35, 1 - (wait - .5) * 1.2)), quiet = run.hush && wait > .1; g.globalAlpha = quiet ? .45 : show;
      g.save(); g.translate(W / 2, Y); g.scale(2.4, 1); const sh = g.createRadialGradient(0, 0, 15, 0, 0, 73); sh.addColorStop(0, 'rgba(8,12,30,.62)'); sh.addColorStop(.7, 'rgba(8,12,30,.34)'); sh.addColorStop(1, 'rgba(8,12,30,0)'); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, 73, 0, 6.2832); g.fill(); g.restore();
      N.forEach((n, i) => { const mk = this.marks.get(n), since = t - n.t, land = since >= 0 ? Math.max(0, 1 - since * 5.5) : 0, near = Math.max(0, 1 - Math.max(0, -since) * 3.2), R = S[i] * (1 + land * .13), drum = n.type === 'drum', bad = mk < 0, good = mk > 0; g.save(); g.translate(X[i], Y); g.beginPath(); g.arc(0, 0, R, 0, 6.2832);
        g.fillStyle = bad ? '#3a4055' : drum ? (since >= 0 ? '#fbfaf7' : `rgb(${16 + 40 * near},${26 + 44 * near},${58 + 60 * near})`) : since >= 0 || near > .6 ? '#ee1c40' : '#c8102e'; g.fill(); g.lineWidth = good ? 7 : 5; g.strokeStyle = bad ? '#8a90a3' : good ? '#f0b545' : '#fbfaf7'; g.stroke();
        if (n.type === 'hold') { const k = Math.max(0, Math.min(1, since / (n.end - n.t))); g.lineWidth = 10; g.strokeStyle = 'rgba(240,181,69,.35)'; g.beginPath(); g.arc(0, 0, R + 10, 0, 6.2832); g.stroke(); if (run.hold === n) { g.strokeStyle = '#f0b545'; g.beginPath(); g.arc(0, 0, R + 10, -Math.PI / 2, -Math.PI / 2 + 6.2832 * k); g.stroke(); } }
        g.fillStyle = drum && since >= 0 && !bad ? '#0b1226' : '#fbfaf7'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${drum ? (big ? 22 : BOOM.length > 3 ? 17 : 22) : n.type === 'hold' ? 25 : big ? 50 : N.length > 3 ? 31 : n.type === 'ro' ? 40 : 30}px Archivo, system-ui, sans-serif`; g.fillText(drum ? BOOM : n.type === 'hold' ? 'ROOO' : 'RO!', n.type === 'L' ? 11 : n.type === 'R' ? -11 : 0, 2);
        if (n.type === 'L' || n.type === 'R') { if (since < .1 && wait < 1.1) side = n.type; const s = n.type === 'L' ? -1 : 1; g.fillStyle = '#ffd36b'; for (const o of [0, 11]) { g.beginPath(); g.moveTo(s * (R - 6 - o), 0); g.lineTo(s * (R - 15 - o), -11); g.lineTo(s * (R - 15 - o), 11); g.fill(); } } g.restore(); });
      // the ball
      let i = N.findIndex((n) => n.t > t), bx, by; const top = (j) => Y - S[j] - 11; if (i >= 0) { const to = N[i], from = i ? N[i - 1] : null, hop = Math.min(from ? to.t - from.t : .52, .62), u = 1 - (to.t - t) / hop; const x0 = i ? X[i - 1] : X[0] - 62, y0 = i ? top(i - 1) : top(0) - 6; if (u < 0) { bx = x0; by = y0; } else { bx = x0 + (X[i] - x0) * u; by = y0 + (top(i) - y0) * u - 4 * u * (1 - u) * Math.min(62, 34 + hop * 60); } } else { const u = Math.min(1, (t - N[N.length - 1].t) * 3); bx = X[N.length - 1]; by = top(N.length - 1) - 40 * u * (2 - u); g.globalAlpha *= 1 - u; }
      if (by !== undefined && !quiet) { g.fillStyle = '#f0b545'; g.strokeStyle = '#0b1226'; g.lineWidth = 2.5; g.beginPath(); g.arc(bx, Math.max(12, by), 10, 0, 6.2832); g.fill(); g.stroke(); } g.globalAlpha = 1;
    }
    if (this.last.side !== side) { this.last.side = side; $('half').className = side; } if (this.marks.size > 60) this.marks.clear();
  }
  hit(n) { this.marks.set(n, n.hit); }
  word(s, cls) { $('word').textContent = s; $('word').className = cls; again($('word'), 'pop'); }
  stroke(q, points) { if (points) this.float(`+${num(points)}`, q === 'perfect' ? 'gold' : ''); if (q === 'perfect' || q === 'good' || q === 'held') again($('countbox'), 'pop'); this.word(T[q], q); }
  miss(e) { this.word(T[e.why], 'miss'); again($('flash'), 'red'); again($('countbox'), 'hurt'); }
  big(e, run) { $('b1').textContent = 'RO!'; $('b2').textContent = `+${num(e.points)}${e.clean ? '. ' + T.clean : ''}`; const b = $('banner'); b.style.animationDuration = '1.7s'; b.className = 'huge'; again(b, 'show'); again($('flash'), 'white'); this.word(e.perfect ? T.perfect : T.good, e.perfect ? 'perfect' : 'good'); }
  float(s, cls) { const e = document.createElement('span'); e.textContent = s; e.className = cls || ''; const f = $('floats'); while (f.children.length > 3) f.firstChild.remove(); f.append(e); setTimeout(() => e.remove(), 900); }
  banner(a, b = '', ms = 2200) { $('b1').textContent = a; $('b2').textContent = b; const e = $('banner'); e.style.animationDuration = ms + 'ms'; e.className = ''; again(e, 'show'); }
  goal(g) { $('t1').textContent = g.type === 'daily' ? fill(T.dailyDone, { n: g.prize }) : T.done; $('t2').textContent = text(g.m, LANG); again($('toast'), 'show'); }
  over(run, r, o) {
    document.body.classList.remove('low', 'hush'); $('half').className = ''; this.screen('over'); $('oscore').textContent = num(r.score); const M = T.omsg, name = W[CHAPTERS[r.at].id][0]; $('omsg').textContent = !r.whole ? fill(M[4], { c: run.opt.chapter + 1 }) : r.record ? r.was ? fill(M[1], { n: num(r.score - r.was) }) : M[0] : r.was - r.score < r.was * .15 ? fill(M[2], { n: num(r.was - r.score) }) : fill(M[3], { n: num(r.was) }); $('over').classList.toggle('record', r.record);
    $('oat').textContent = name; $('operfect').textContent = num(run.stat.perfect); $('ohorns').innerHTML = horn(true) + run.stat.stars; $('ocoins').textContent = '+' + num(r.earned); $('oup').hidden = !r.up; $('oup').textContent = T.up; $('omissions').innerHTML = this.c.d.m.map((m) => this.goalRow(m)).join(''); $('again').textContent = r.at ? fill(T.again, { c: name }) : T.begin; $('first').hidden = !r.at; $('revive').hidden = !o.canRevive; $('revive').innerHTML = `${T.revive} ${ICON.krone}100`;
  }
}
