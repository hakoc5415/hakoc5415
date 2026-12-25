// The score table on the screen: two lists, people and countries, and your own place always in sight.
import { $, esc, flag, landName, again } from './menu.js';
import { T, num, fill } from './text.js';
import { top, would } from './scores.js';
import { faces, tag } from './faces.js';
const medal = (n) => `<b class="rk ${n < 4 ? 'm' + n : ''}">${n}</b>`;
export class Board {
  constructor(menu, scores) {
    this.m = menu; this.s = scores; this.tab = 'people'; for (const k of ['people', 'lands']) $('b' + k).addEventListener('click', () => { this.tab = k; this.draw(); });
    $('bmine').addEventListener('click', () => { if (this.m.p.me) this.list()?.querySelector('.me')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); else this.m.form('new'); }); $('orank').addEventListener('click', () => this.m.open('board')); $('btry').addEventListener('click', () => this.open());
  }
  list() { return $('blist'); }
  async open() {
    const n = this.n = (this.n || 0) + 1; this.t = null; $('blist').innerHTML = ''; $('bnote').textContent = T.busy; $('btry').hidden = true; $('bmine').hidden = true; this.draw(); try { const t = await this.s.pull(); if (n !== this.n) return; this.t = t; } catch (e) { console.warn('scores', e); if (n === this.n) { $('bnote').textContent = T.noboard; $('btry').hidden = false; } return; } this.draw();
  }
  draw() {
    const P = this.tab === 'people'; for (const k of ['people', 'lands']) $('b' + k).setAttribute('aria-selected', this.tab === k); const t = this.t; if (!t) return; const L = P ? t.people : t.lands;
    $('blist').innerHTML = L.slice(0, 200).map((r) => P ? `<li class="${r.me ? 'me' : ''}">${medal(r.n)}<span class="fw">${tag(r.who, r.land)}${flag(r.land)}</span><span>${esc(r.name)}</span><strong>${num(r.best)}</strong></li>` : `<li class="${r.me ? 'me' : ''}">${medal(r.n)}${flag(r.land)}<span>${esc(landName(r.land))}<small>${fill(r.count === 1 ? T.player1 : T.playern, { n: r.count })}</small></span><strong>${num(r.best)}</strong></li>`).join('') || `<li class="none">${esc(T.firstone)}</li>`; $('blist').scrollTop = 0; faces($('blist'));
    $('bnote').textContent = (P ? '' : T.landsum + ' ') + (t.refused ? T.boardno : t.shared ? T.boardall : T.boardhere); this.mine(t, P);
  }
  // your own line: place, country, score. A guest sees where the score would stand
  mine(t, P) {
    const o = t.own, b = $('bmine'), best = top(this.m.c.d), me = this.m.p.me; b.hidden = false; if (o) { const l = t.lands.find((q) => q.me); b.innerHTML = P ? `${medal(o.n)}${flag(o.land)}<span>${esc(T.you)}<small>${esc(landName(o.land))}: ${fill(T.placen, { n: o.home })}</small></span><strong>${num(o.best)}</strong>` : `${medal(l.n)}${flag(l.land)}<span>${esc(landName(l.land))}<small>${esc(T.yourland)}</small></span><strong>${num(l.best)}</strong>`; }
    else if (me) b.innerHTML = `${flag(me.land)}<span>${esc(T.norowed)}</span>`; else b.innerHTML = `<span>${esc(best ? fill(T.wouldbe, { n: would(t.people, best) }) : T.guestboard)}<small>${esc(T.namefirst)}</small></span><svg viewBox="0 0 24 24"><path d="M9.500 5.500L16 12l-6.500 6.500"/></svg>`;
  }
  // after a journey: which place is it
  async told(score) { const e = $('orank'), n = this.q = (this.q || 0) + 1; e.hidden = true; try { await this.s.push(); const t = await this.s.pull(); if (n !== this.q || document.body.dataset.screen !== 'over') return; const o = t.own; $('orankt').textContent = o ? fill(T.youare, { n: o.n }) : fill(T.wouldbe, { n: would(t.people, Math.max(score, top(this.m.c.d))) }); $('orankl').innerHTML = o ? `${flag(o.land)} ${esc(landName(o.land))}: ${fill(T.placen, { n: o.home })}` : esc(T.namefirst); e.hidden = false; again(e, 'in'); } catch { /* no table now */ } }
}
