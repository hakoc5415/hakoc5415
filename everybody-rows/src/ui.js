// Everything flat on top of the picture: menu, the number of people, the drum rings, results.
import { LEADS, text, ordinal } from './goals.js';
import { FIRST_STREET, BIG } from './row.js';
const $ = (id) => document.getElementById(id), num = (n) => Math.floor(n).toLocaleString('en-US'), esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
const ICON = { check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>', krone: '<svg class="kr" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/></svg>' };
const WORD = { perfect: 'Perfect', good: 'Good', held: 'Loooong!', early: 'Let go too soon', off: 'Wait for the drum', hush: 'Shhh…', late: 'Missed', side: 'Other side' };
export class UI {
  constructor(career) { this.c = career; this.tab = 'play'; this.last = {}; this.g = $('rings').getContext('2d'); this.pulse = 0; this.boomAt = -9; }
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
  goalRow(m) { const now = Math.min(m.n, Math.floor(m.done ? m.n : m.now ?? m.have ?? 0)), p = now / m.n; return `<li class="${m.done ? 'done' : ''}"><i>${m.done ? ICON.check : ''}</i><span>${esc(text(m))}</span><b>${m.done || m.one ? '' : `${num(now)}/${num(m.n)}`}</b><u style="transform:scaleX(${m.done ? 1 : m.one ? 0 : p})"></u></li>`; }
  menuData() {
    const d = this.c.d; this.c.today(); $('best').textContent = d.best ? num(d.best) : '–'; $('bests').textContent = d.best ? `people in your biggest RO` : 'No RO yet. Start one'; $('purse').innerHTML = ICON.krone + num(d.coins); $('level').textContent = d.bestWave || '–';
    $('missions').innerHTML = d.m.map((m) => this.goalRow(m)).join(''); $('daily').innerHTML = this.goalRow({ ...this.c.goal, done: d.dayDone, now: d.dayHave || 0, one: 1 }); $('prize').innerHTML = d.dayDone ? (d.streak > 1 ? `${d.streak} days in a row` : 'Done. New one tomorrow') : `${ICON.krone}${this.c.goal.prize}${d.streak > 0 ? ` · ${d.streak}-day streak` : ''}`;
    $('leads').innerHTML = Object.entries(LEADS).map(([k, l]) => { const own = d.own.includes(k), on = d.lead === k; return `<button data-k="${k}" class="${on ? 'on' : ''} ${!own && d.coins < l.price ? 'poor' : ''}"><img src="assets/face_${k}.webp" alt=""><strong>${l.name}</strong><small>${l.line}</small><em>${on ? 'At the drum' : own ? 'Choose' : ICON.krone + l.price}</em></button>`; }).join('') + `<button data-k="shirt" class="wide ${d.away ? 'on' : ''} ${!d.shirt && d.coins < 200 ? 'poor' : ''}"><strong>White shirt</strong><em>${d.away ? 'Wearing it' : d.shirt ? 'Wear it' : ICON.krone + 200}</em></button>`;
  }
  menu() { this.screen('menu'); this.setTab('play'); this.menuData(); document.body.classList.remove('low', 'hush'); }
  play(run, first) { this.screen('run'); this.last = {}; this.shown = run.crew; this.passed = false; this.first = first && !run.revived; this.boomAt = -9; for (const id of ['toast', 'banner', 'word']) $(id).className = ''; $('hint').className = ''; document.body.classList.remove('low', 'hush'); $('street').textContent = ordinal(run.stat.street); }
  pause(on) { this.screen(on ? 'pause' : 'run'); if (on) $('pmissions').innerHTML = this.c.d.m.map((m) => this.goalRow(m)).join(''); }
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; } }
  hud(run, t) {
    this.shown += (run.crew - this.shown) * .16; if (Math.abs(run.crew - this.shown) < .6) this.shown = run.crew; const s = num(Math.round(this.shown)); this.set('count', s); if (this.last.len !== s.length) { this.last.len = s.length; $('count').style.fontSize = s.length > 6 ? '44px' : ''; }
    const k = Math.round(run.takt * 100) / 100; if (this.last.takt !== k) { this.last.takt = k; $('takt').style.transform = `scaleX(${k})`; document.body.classList.toggle('low', k < .36); }
    const best = this.c.d.best; if (best && run.peak > best && !this.passed) { this.passed = true; $('chase').className = 'won'; this.set('chase', 'Your biggest RO ever'); } else if (!this.passed) { if ($('chase').className) $('chase').className = ''; this.set('chase', best ? `${num(best - run.crew + 1)} more to beat your best` : 'people rowing'); }
    this.set('mult', run.mult > 1 ? `×${run.mult}` : ''); if (this.last.hush !== run.hush) { this.last.hush = run.hush; document.body.classList.toggle('hush', run.hush); if (run.hush) this.word('…', 'quiet'); }
    const w = run.wave; if (run.cheer && run.beat > 30 && this.last.told !== run.k) { this.last.told = run.k; const n = run.waves[run.k + 1]; this.banner(n.name, n.line, 2300); }
    if (this.first) { const n = run.stat.strokes, h = run.k === 0 && run.beat > -4 && n < 5 && !run.hush ? (n < 2 ? 'Two drum beats, then pull down on the RO!' : 'Pull when the ring meets the drum') : run.hush && run.k === 0 ? 'Hold your breath… then the big one' : ''; if (this.last.hint !== h) { this.last.hint = h; if (h) $('hint').textContent = h; $('hint').className = h ? 'show' : ''; } }
    this.rings(run, t);
  }
  rings(run, t) {   // each ring closes in on the drum and meets it on the RO
    const g = this.g, c = g.canvas, d = Math.min(2, devicePixelRatio || 1), N = 320; if (c.width !== N * d) c.width = c.height = N * d; g.setTransform(d, 0, 0, d, N / 2 * d, N / 2 * d); g.clearRect(-N / 2, -N / 2, N, N); const R0 = 52, w = run.wave; if (!w) return; const speed = 118 * Math.min(1.5, .68 / w.beat * .95), r = (T) => R0 + Math.max(-.06, T - t) * speed, arc = (rad, type) => { g.beginPath(); if (type === 'L') g.arc(0, 0, rad, Math.PI * .56, Math.PI * 1.44); else if (type === 'R') g.arc(0, 0, rad, -Math.PI * .44, Math.PI * .44); else g.arc(0, 0, rad, 0, 6.2832); };
    const sh = g.createRadialGradient(0, 0, 40, 0, 0, 158); sh.addColorStop(0, 'rgba(8,12,30,.62)'); sh.addColorStop(.6, 'rgba(8,12,30,.34)'); sh.addColorStop(1, 'rgba(8,12,30,0)'); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, 158, 0, 6.2832); g.fill();
    for (const n of run.next(9).reverse()) { const rad = r(n.t); if (rad > 157) continue; let a = Math.min(1, (157 - rad) / 34); if (n.type === 'big') { if (run.k > 2 && n.t - t > .45) continue; g.strokeStyle = `rgba(240,181,69,${a})`; g.lineWidth = 13; arc(rad); g.stroke(); continue; } const near = n.t - t < .16; if (n.type === 'hold') { const e = Math.min(157, r(n.end)); g.strokeStyle = `rgba(200,16,46,${a * .8})`; g.lineWidth = Math.max(1, e - rad); arc((e + rad) / 2); g.stroke(); } g.strokeStyle = n.type === 'L' || n.type === 'R' ? `rgba(255,214,120,${a})` : `rgba(255,255,255,${a})`; g.lineWidth = near ? 9 : 6; g.lineCap = 'round'; arc(rad, n.type); g.stroke(); }
    const H = run.hold; if (H) { const k = Math.max(0, Math.min(1, (t - H.t) / (H.end - H.t))); g.strokeStyle = '#f0b545'; g.lineWidth = 11; g.beginPath(); g.arc(0, 0, R0 + 12, -Math.PI / 2, -Math.PI / 2 + 6.2832 * k); g.stroke(); }
    // the drum itself: boom, boom, RO!
    let boom = false; for (const W of [w, run.waves[run.k + 1]]) for (const x of W.booms) if (t >= x.t && t - x.t < .16) boom = true; if (boom) this.boomAt = t; const since = t - this.boomAt, hit = Math.max(0, 1 - (t - (this.hitAt ?? -9)) * 5), b = Math.max(0, 1 - since * 5), R = R0 - 4 + b * 7 + hit * 12; g.fillStyle = run.hush ? 'rgba(20,26,48,.9)' : hit > .1 ? '#e31b3d' : '#c8102e'; g.beginPath(); g.arc(0, 0, R, 0, 6.2832); g.fill(); g.strokeStyle = '#fbfaf7'; g.lineWidth = 5; g.stroke();
    const n = run.next()[0], side = n && (n.type === 'L' || n.type === 'R') && n.t - t < 1.6 ? n.type : ''; g.fillStyle = '#fbfaf7'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${b > .05 && hit < .1 ? 24 : 33}px Archivo, system-ui, sans-serif`; g.fillText(run.hush ? '…' : H ? 'Hold' : hit < .1 && b > .05 ? 'Boom' : 'RO!', 0, 2);
    if (side) { g.fillStyle = 'rgba(255,214,120,.95)'; g.beginPath(); const s = side === 'L' ? -1 : 1; g.moveTo(s * 150, 0); g.lineTo(s * 128, -17); g.lineTo(s * 128, 17); g.fill(); }
  }
  word(s, cls) { $('word').textContent = s; $('word').className = cls; again($('word'), 'pop'); }
  stroke(q, joined, run) { if (q === 'perfect' || q === 'good' || q === 'held') { this.hitAt = run.t; if (joined) this.float(`+${num(joined)}`, q === 'perfect' ? 'gold' : ''); again($('countbox'), 'pop'); } this.word(WORD[q], q); }
  miss(e) { this.word(WORD[e.why], 'miss'); if (e.lost) this.float(`−${num(e.lost)}`, 'bad'); again($('flash'), 'red'); again($('countbox'), 'hurt'); }
  big(e, run) { this.hitAt = run.t; $('b1').textContent = 'RO!'; $('b2').textContent = `+${num(e.joined)} people${e.clean ? '. Not one miss' : ''}`; const b = $('banner'); b.style.animationDuration = '1.7s'; b.className = 'huge'; again(b, 'show'); again($('flash'), 'white'); this.word(e.perfect ? 'Perfect' : 'Good', e.perfect ? 'perfect' : 'good'); }
  float(s, cls) { const e = document.createElement('span'); e.textContent = s; e.className = cls || ''; const f = $('floats'); while (f.children.length > 3) f.firstChild.remove(); f.append(e); setTimeout(() => e.remove(), 900); }
  street(n) { $('street').textContent = ordinal(n); again($('sign'), 'pop'); }
  banner(a, b = '', ms = 2200) { $('b1').textContent = a; $('b2').textContent = b; const e = $('banner'); e.style.animationDuration = ms + 'ms'; e.className = ''; again(e, 'show'); }
  goal(g) { $('t1').textContent = g.type === 'daily' ? `Daily challenge done. +${g.prize} kroner` : 'Mission complete'; $('t2').textContent = text(g.m); again($('toast'), 'show'); }
  over(run, r, o) {
    document.body.classList.remove('low', 'hush'); this.screen('over'); $('oscore').textContent = num(r.score); $('omsg').textContent = r.record ? (r.was ? `people. Your biggest RO, ${num(r.score - r.was)} more than before` : 'people rowed with you. Now get more') : r.was - r.score < r.was * .15 ? `people. So close, ${num(r.was - r.score)} short of your best` : `people. Your best is ${num(r.was)}`; $('over').classList.toggle('record', r.record);
    $('owave').textContent = run.stat.wave; $('ostreet').textContent = ordinal(run.stat.street); $('operfect').textContent = num(run.stat.perfect); $('ocoins').textContent = '+' + num(r.earned); $('oup').hidden = !r.up; if (r.up) $('oup').textContent = 'All three missions done. Three new ones are waiting'; $('omissions').innerHTML = this.c.d.m.map((m) => this.goalRow(m)).join(''); $('revive').hidden = !o.canRevive; $('revive').innerHTML = `Pick up the beat ${ICON.krone}100`;
  }
}
