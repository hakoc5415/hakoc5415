// Everything flat on top of the picture: menu, the number of people, the drum rings, results.
import { LEADS, text, ordinal } from './goals.js';
const $ = (id) => document.getElementById(id), num = (n) => Math.floor(n).toLocaleString('en-US'), esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
const ICON = { check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>', krone: '<svg class="kr" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/></svg>' };
const WORD = { perfect: 'Perfect', good: 'Good', held: 'Loooong!', early: 'Let go too soon', off: 'Wait for the drum', hush: 'Shhh…', late: 'Missed', side: 'Other side' };
// the drum speaks the player's language
const LANG = (navigator.language || 'en').slice(0, 2), BOOM = { tr: 'GÜM', no: 'BOM', nb: 'BOM', nn: 'BOM', sv: 'BOM', da: 'BOM', de: 'BUM', es: 'BUM', fr: 'BOUM' }[LANG] || 'BOOM', say = (s) => BOOM === 'BOOM' ? s : s.replace(/boom/gi, (q) => q[0] === 'B' ? BOOM[0] + BOOM.slice(1).toLocaleLowerCase(LANG) : BOOM.toLocaleLowerCase(LANG));
export class UI {
  constructor(career) { this.c = career; this.tab = 'play'; this.last = {}; this.g = $('rings').getContext('2d'); this.marks = new Map(); }
  on(h) {
    this.h = h; const tap = (id, f) => $(id).addEventListener('click', f);
    tap('go', () => h.start()); tap('again', () => h.again()); tap('home', () => h.menu()); tap('quit', () => h.menu()); tap('revive', () => h.revive()); tap('pause', () => h.pause()); tap('resume', () => h.pause());
    for (const id of ['sound', 'sound2']) tap(id, () => { const on = h.sound(); this.soundIcon(on); }); tap('tabplay', () => this.setTab('play')); tap('tabcrew', () => this.setTab('crew')); this.soundIcon(this.c.d.sound);
    $('leads').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b) return; const d = this.c.d, k = b.dataset.k; if (k === 'shirt') { if (d.shirt) d.away = !d.away; else if (d.coins >= 200) { d.coins -= 200; d.shirt = true; d.away = true; } else return again(b, 'no'); } else if (d.own.includes(k)) d.lead = k; else if (d.coins >= LEADS[k].price) { d.coins -= LEADS[k].price; d.own.push(k); d.lead = k; } else return again(b, 'no'); this.c.save(); this.menuData(); });
  }
  soundIcon(on) { for (const id of ['sound', 'sound2']) { $(id).classList.toggle('off', !on); $(id).setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); } }
  screen(name) { document.body.dataset.screen = name; }
  loading(k) { $('bar').style.transform = `scaleX(${k})`; } loaded() { $('load').classList.add('gone'); setTimeout(() => $('load').remove(), 500); }
  fail(e) { $('loadtext').textContent = 'The game could not start on this device. Reload the page to try again.'; $('bar').parentElement.hidden = true; $('loadtext').title = String(e?.message || e); }
  setTab(t) { this.tab = t; document.body.dataset.tab = t; $('tabplay').setAttribute('aria-pressed', t === 'play'); $('tabcrew').setAttribute('aria-pressed', t === 'crew'); }
  goalRow(m) { const now = Math.min(m.n, Math.floor(m.done ? m.n : m.now ?? m.have ?? 0)), p = now / m.n; return `<li class="${m.done ? 'done' : ''}"><i>${m.done ? ICON.check : ''}</i><span>${esc(say(text(m)))}</span><b>${m.done || m.one ? '' : `${num(now)}/${num(m.n)}`}</b><u style="transform:scaleX(${m.done ? 1 : m.one ? 0 : p})"></u></li>`; }
  menuData() {
    const d = this.c.d; this.c.today(); $('best').textContent = d.best ? num(d.best) : '–'; $('bests').textContent = d.best ? `people in your biggest RO` : 'No RO yet. Start one'; $('purse').innerHTML = ICON.krone + num(d.coins); $('level').textContent = d.bestWave || '–';
    $('missions').innerHTML = d.m.map((m) => this.goalRow(m)).join(''); $('daily').innerHTML = this.goalRow({ ...this.c.goal, done: d.dayDone, now: d.dayHave || 0, one: 1 }); $('prize').innerHTML = d.dayDone ? (d.streak > 1 ? `${d.streak} days in a row` : 'Done. New one tomorrow') : `${ICON.krone}${this.c.goal.prize}${d.streak > 0 ? ` · ${d.streak}-day streak` : ''}`;
    $('leads').innerHTML = Object.entries(LEADS).map(([k, l]) => { const own = d.own.includes(k), on = d.lead === k; return `<button data-k="${k}" class="${on ? 'on' : ''} ${!own && d.coins < l.price ? 'poor' : ''}"><img src="assets/face_${k}.webp" alt=""><strong>${l.name}</strong><small>${l.line}</small><em>${on ? 'At the drum' : own ? 'Choose' : ICON.krone + l.price}</em></button>`; }).join('') + `<button data-k="shirt" class="wide ${d.away ? 'on' : ''} ${!d.shirt && d.coins < 200 ? 'poor' : ''}"><strong>White shirt</strong><em>${d.away ? 'Wearing it' : d.shirt ? 'Wear it' : ICON.krone + 200}</em></button>`;
  }
  menu() { this.screen('menu'); this.setTab('play'); this.menuData(); document.body.classList.remove('low', 'hush'); }
  play(run, first) { this.screen('run'); this.last = {}; this.shown = run.crew; this.passed = false; this.first = first && !run.revived; this.marks.clear(); this.unitAt = null; for (const id of ['toast', 'banner', 'word']) $(id).className = ''; $('hint').className = ''; document.body.classList.remove('low', 'hush'); $('street').textContent = ordinal(run.stat.street); if (run.k < 0 && !this.first) this.banner(run.waves[0].name, run.waves[0].line, 3000); }
  pause(on) { this.screen(on ? 'pause' : 'run'); if (on) $('pmissions').innerHTML = this.c.d.m.map((m) => this.goalRow(m)).join(''); }
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; } }
  hud(run, t) {
    this.shown += (run.crew - this.shown) * .16; if (Math.abs(run.crew - this.shown) < .6) this.shown = run.crew; const s = num(Math.round(this.shown)); this.set('count', s); if (this.last.len !== s.length) { this.last.len = s.length; $('count').style.fontSize = s.length > 6 ? '44px' : ''; }
    const k = Math.round(run.takt * 100) / 100; if (this.last.takt !== k) { this.last.takt = k; $('takt').style.transform = `scaleX(${k})`; document.body.classList.toggle('low', k < .36); }
    const best = this.c.d.best; if (best && run.peak > best && !this.passed) { this.passed = true; $('chase').className = 'won'; this.set('chase', 'Your biggest RO ever'); } else if (!this.passed) { if ($('chase').className) $('chase').className = ''; this.set('chase', best ? `${num(best - run.crew + 1)} more to beat your best` : 'people rowing'); }
    this.set('mult', run.mult > 1 ? `×${run.mult}` : ''); if (this.last.hush !== run.hush) { this.last.hush = run.hush; document.body.classList.toggle('hush', run.hush); }
    const w = run.wave; if (run.cheer && run.beat > 30 && this.last.told !== run.k) { this.last.told = run.k; const n = run.waves[run.k + 1]; this.banner(n.name, n.line, 2300); }
    if (this.first) { const n = run.stat.strokes, h = run.k === 0 && n < 4 && !run.hush && run.beat > .2 ? `Tap ${BOOM}, tap ${BOOM}, pull RO!` : run.hush && run.k === 0 ? `Wait… ${BOOM}, ${BOOM}, then the big RO` : ''; if (this.last.hint !== h) { this.last.hint = h; if (h) $('hint').textContent = h; $('hint').className = h ? 'show' : ''; } }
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
        if (n.type === 'L' || n.type === 'R') { if (since < .1) side = n.type; const s = n.type === 'L' ? -1 : 1; g.fillStyle = '#ffd36b'; for (const o of [0, 11]) { g.beginPath(); g.moveTo(s * (R - 6 - o), 0); g.lineTo(s * (R - 15 - o), -11); g.lineTo(s * (R - 15 - o), 11); g.fill(); } } g.restore(); });
      // the ball
      let i = N.findIndex((n) => n.t > t), bx, by; const top = (j) => Y - S[j] - 11; if (i >= 0) { const to = N[i], from = i ? N[i - 1] : null, hop = Math.min(from ? to.t - from.t : .52, .62), u = 1 - (to.t - t) / hop; const x0 = i ? X[i - 1] : X[0] - 62, y0 = i ? top(i - 1) : top(0) - 6; if (u < 0) { bx = x0; by = y0; } else { bx = x0 + (X[i] - x0) * u; by = y0 + (top(i) - y0) * u - 4 * u * (1 - u) * Math.min(62, 34 + hop * 60); } } else { const u = Math.min(1, (t - N[N.length - 1].t) * 3); bx = X[N.length - 1]; by = top(N.length - 1) - 40 * u * (2 - u); g.globalAlpha *= 1 - u; }
      if (by !== undefined && !quiet) { g.fillStyle = '#f0b545'; g.strokeStyle = '#0b1226'; g.lineWidth = 2.5; g.beginPath(); g.arc(bx, Math.max(12, by), 10, 0, 6.2832); g.fill(); g.stroke(); } g.globalAlpha = 1;
    }
    if (this.last.side !== side) { this.last.side = side; $('half').className = side; } if (this.marks.size > 60) this.marks.clear();
  }
  hit(n) { this.marks.set(n, n.hit); }
  word(s, cls) { $('word').textContent = s; $('word').className = cls; again($('word'), 'pop'); }
  stroke(q, joined, run) { if (q === 'perfect' || q === 'good' || q === 'held') { if (joined) this.float(`+${num(joined)}`, q === 'perfect' ? 'gold' : ''); again($('countbox'), 'pop'); } this.word(WORD[q], q); }
  miss(e) { this.word(WORD[e.why], 'miss'); if (e.lost) this.float(`−${num(e.lost)}`, 'bad'); again($('flash'), 'red'); again($('countbox'), 'hurt'); }
  big(e, run) { $('b1').textContent = 'RO!'; $('b2').textContent = `+${num(e.joined)} people${e.clean ? '. Not one miss' : ''}`; const b = $('banner'); b.style.animationDuration = '1.7s'; b.className = 'huge'; again(b, 'show'); again($('flash'), 'white'); this.word(e.perfect ? 'Perfect' : 'Good', e.perfect ? 'perfect' : 'good'); }
  float(s, cls) { const e = document.createElement('span'); e.textContent = s; e.className = cls || ''; const f = $('floats'); while (f.children.length > 3) f.firstChild.remove(); f.append(e); setTimeout(() => e.remove(), 900); }
  street(n) { $('street').textContent = ordinal(n); again($('sign'), 'pop'); }
  banner(a, b = '', ms = 2200) { $('b1').textContent = say(a); $('b2').textContent = say(b); const e = $('banner'); e.style.animationDuration = ms + 'ms'; e.className = ''; again(e, 'show'); }
  goal(g) { $('t1').textContent = g.type === 'daily' ? `Daily challenge done. +${g.prize} kroner` : 'Mission complete'; $('t2').textContent = say(text(g.m)); again($('toast'), 'show'); }
  over(run, r, o) {
    document.body.classList.remove('low', 'hush'); $('half').className = ''; this.screen('over'); $('oscore').textContent = num(r.score); $('omsg').textContent = r.record ? (r.was ? `people. Your biggest RO, ${num(r.score - r.was)} more than before` : 'people rowed with you. Now get more') : r.was - r.score < r.was * .15 ? `people. So close, ${num(r.was - r.score)} short of your best` : `people. Your best is ${num(r.was)}`; $('over').classList.toggle('record', r.record);
    $('owave').textContent = run.stat.wave; $('ostreet').textContent = ordinal(run.stat.street); $('operfect').textContent = num(run.stat.perfect); $('ocoins').textContent = '+' + num(r.earned); $('oup').hidden = !r.up; if (r.up) $('oup').textContent = 'All three missions done. Three new ones are waiting'; $('omissions').innerHTML = this.c.d.m.map((m) => this.goalRow(m)).join(''); $('revive').hidden = !o.canRevive; $('revive').innerHTML = `Pick up the beat ${ICON.krone}100`;
  }
}
