// The shop: powers that are felt on every journey, and looks to put on. One shelf at a time, so that it opens at once.
import { $, esc, again, COIN, CHECK } from './menu.js';
import { T, W, num, fill } from './text.js';
import { GOODS, POWERS, WORTH, has, worn, level, cost, take, placeOf } from './goods.js'; import { CHAPTERS } from './journey.js';
import { FIRES, skinSvg } from './dial.js';
import { face } from './faces.js'; import { MINE } from './goods.js';
const line = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`, CLOTH = { red: '#e0183c', white: '#fbfaf7', blue: '#1f4fd0', yellow: '#ffc21f', orange: '#ff7420', green: '#0f8f45', black: '#23262f' }, BITS = { flag: ['#e0183c', '#fbfaf7', '#1f4fd0', '#ffc24b'], snow: ['#ffffff', '#cfe6ff', '#e9f4ff', '#ffffff'], party: ['#f21a72', '#1cb4f2', '#ffcc0d', '#41d941'], north: ['#1af28c', '#0dbfd9', '#8c40f2', '#bfffcc'], gold: ['#ffb31a', '#ffd95a', '#d98008', '#ffe9a0'] };
const FL = 'M0 -1C.18 -.62 .64 -.44 .64 .16C.64 .64 .34 .94 0 .94C-.34 .94 -.64 .64 -.64 .16C-.64 -.12 -.50 -.30 -.36 -.50C-.33 -.22 -.20 -.12 -.10 -.18C.06 -.30 -.12 -.64 0 -1Z', AT = [[14, 12, 20], [40, 8, -30], [52, 26, 60], [24, 32, -15], [8, 44, 40], [44, 48, 10], [28, 54, 75], [56, 58, -50]];
const TONE = { classic: 'M4 8.500c0-2 3.600-3.500 8-3.500s8 1.500 8 3.500-3.600 3.500-8 3.500-8-1.500-8-3.500zM4 8.500V16c0 2 3.600 3.500 8 3.500s8-1.500 8-3.500V8.500', hands: 'M8.500 12V6.200a1.500 1.500 0 013 0V11m0-5.500a1.500 1.500 0 013 0V11m0-3.500a1.500 1.500 0 013 0V15a6 6 0 01-6 6c-2.600 0-4-1.200-5-3l-2.300-4.200a1.500 1.500 0 012.600-1.500L8.500 14M4 5L2.500 3.500M7 3V1.500', iron: 'M3 9h11c2 0 4 1 7 1-1 3-4 4-6 4v2l3 4H6l3-4v-2C6 14 4 12 3 9z', war: 'M4 11c0-2 3.600-3.500 8-3.500s8 1.500 8 3.500-3.600 3.500-8 3.500S4 13 4 11zM4 11v6c0 2 3.600 3.500 8 3.500s8-1.500 8-3.500v-6M10 9L3 2M14 9l7-7', thunder: 'M13 2L5 13.500h6L10 22l9-12.500h-6.500z' };
const POWER = { blaze: 'M12 2.500c1 3.500 5.500 5 5.500 10.500a5.500 5.500 0 01-11 0c0-2.300 1.200-3.700 2.200-5 .5 1.800 1.300 2.300 2 2 1.300-.6.300-4 1.300-7.500z', heart: 'M12 21S3 15.600 3 9.200A4.900 4.900 0 0112 6.600a4.900 4.900 0 019 2.600C21 15.600 12 21 12 21z', hands: TONE.hands, purse: 'M9 3h6l-1.500 4h-3zM10.500 7C6 10 4 13 4 16.500 4 19.500 6.500 21 12 21s8-1.500 8-4.500C20 13 18 10 13.500 7M12 11.500v6M10 13h3.500M10 16h3.500', start: 'M5 21l7-9M12 12c-2-1-2.500-3-1.500-5 .4 1 1 1.300 1.500 1 1-1 0-3.500 1.500-6 .5 2.500 4 4 4 7a4 4 0 01-5.500 3z', shield: 'M12 2.500l8 3v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6z' };
/** What a thing looks like, small. */
export function pic(kind, k, body = 'm') {
  if (MINE.includes(kind)) return `<img src="assets/ui/me/${kind === 'hair' ? `hair_${body}_${k}` : kind + '_' + k}.webp" alt="" decoding="async" draggable="false">`;
  if (kind === 'lead' && k === 'me') return '<img class="own" alt="" decoding="async" draggable="false">'; if (kind === 'lead') return `<img src="assets/ui/bust_${k}.webp" alt="" decoding="async" draggable="false">`; if (kind === 'drum') return skinSvg(k); if (kind === 'power') return line(POWER[k]); if (kind === 'tone') return line(TONE[k]);
  if (kind === 'wear') return `<svg class="shirt" viewBox="0 0 24 24"><path d="M8.200 2.800L2.500 6l2.200 5 2.300-1v11.200h10V10l2.300 1 2.200-5-5.700-3.200a3.900 3.900 0 01-7.600 0z" style="fill:${CLOTH[k]};stroke:#fbfaf7;stroke-width:1.300"/></svg>`;
  if (kind === 'flame') { const c = FIRES[k].t; return `<svg class="fl" viewBox="-1 -1.120 2 2.200">${[1, .7, .42].map((s, i) => `<path d="${FL}" transform="translate(0 ${.94 * (1 - s)}) scale(${s})" style="fill:${c[i]};stroke:none"/>`).join('')}</svg>`; }
  return `<svg class="bits" viewBox="0 0 66 66">${AT.map(([x, y, a], i) => k === 'snow' ? `<circle cx="${x}" cy="${y}" r="${3 + i % 3}" style="fill:${BITS[k][i % 4]};stroke:none"/>` : `<rect x="${x - 5}" y="${y - 3.500}" width="10" height="7" transform="rotate(${a} ${x} ${y})" style="fill:${BITS[k][i % 4]};stroke:none"/>`).join('')}</svg>`;
}
const PLUS = line('M12 8.500a3.700 3.700 0 100-7.400 3.700 3.700 0 000 7.400zM4.500 21c.5-5 3.300-8 7.500-8 1.300 0 2.500.3 3.500.900M18.500 15v7M15 18.500h7');
export const nameOf = (kind, k) => T.goods[kind][k];
/** What it takes to have it: kroner, or the horns of a place. */
export const priceOf = (kind, k) => { const c = placeOf(kind, k); return c < 0 ? COIN + num(GOODS[kind][k]) : esc(CHAPTERS[c].endless ? T.prizeat9 : T.prizeat); };
export const howToWin = (kind, k) => { const c = placeOf(kind, k); return c < 0 ? '' : `${W[CHAPTERS[c].id][0]}: ` + fill(CHAPTERS[c].endless ? T.prizeget9 : T.prizeget, { what: nameOf(kind, k) }); };
export class Shop {
  constructor(menu) {
    this.m = menu; this.tab = 'power'; $('stabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-s]'); if (!b) return; this.tab = b.dataset.s; this.draw(); $('shelf').scrollTop = 0; });
    $('shelf').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (b) this.buy(b.dataset.kind, b.dataset.k); });
  }
  get kinds() { return ['power', 'lead', 'mine', ...Object.keys(GOODS).filter((k) => k !== 'lead' && !MINE.includes(k))]; }
  html(kind) {
    const d = this.m.c.d; if (kind === 'power') return Object.entries(POWERS).map(([k, P]) => { const n = level(d, k), c = cost(d, 'power', k), at = Math.min(n + 1, P.length); return `<button class="pow ${c === undefined ? 'full' : d.coins < c ? 'poor' : ''}" data-kind="power" data-k="${k}"><i>${pic('power', k)}</i><span><strong>${esc(T.goods.power[k])}</strong><small>${esc(fill(T.does[k], { n: WORTH[k](at) }))}</small><u>${P.map((_, i) => `<s class="${i < n ? 'on' : ''}"></s>`).join('')}</u></span><em>${c === undefined ? CHECK : COIN + num(c)}</em></button>`; }).join('');
    // your own drummer: at the top as you are, below what can be had for it
    if (kind === 'mine') { const b = d.me?.face[0], P = (q, k) => pic(q, k, b); return `<div class="self"><span class="pic">${d.me ? pic('lead', 'me') : PLUS}</span><div><p>${esc(T.mk.why)}</p><button type="button" class="btn red" data-kind="make" data-k="1">${esc(d.me ? T.mk.change : T.mk.title2)}</button></div></div>` + (b ? MINE.filter((q) => q !== 'beard' || b === 'm').map((q) => `<h3>${esc(T.mk[q])}</h3>` + Object.entries(GOODS[q]).filter(([, c]) => c).map(([k, c]) => { const own = has(d, q, k), on = worn(d, q) === k; return `<button class="ware ${on ? 'on' : ''} ${!own && d.coins < c ? 'poor' : ''}" data-kind="${q}" data-k="${k}" ${on ? 'aria-current="true"' : ''}><span class="pic">${P(q, k)}</span><strong>${esc(nameOf(q, k))}</strong><em>${on ? T.inuse : own ? T.choose : priceOf(q, k)}</em></button>`; }).join('')).join('') : ''); }
    const now = worn(d, kind), list = Object.entries(GOODS[kind]); if (kind === 'lead') list.unshift(list.pop()); return list.map(([k, c]) => { if (k === 'me' && kind === 'lead' && !d.me) return `<button class="ware new" data-kind="make" data-k="1"><span class="pic">${PLUS}</span><strong>${esc(nameOf(kind, k))}</strong><em>${esc(T.mk.make)}</em></button>`; const own = has(d, kind, k), on = now === k; return `<button class="ware ${on ? 'on' : ''} ${!own && d.coins < c ? 'poor' : ''}" data-kind="${kind}" data-k="${k}" ${on ? 'aria-current="true"' : ''}><span class="pic">${pic(kind, k)}</span><strong>${esc(nameOf(kind, k))}</strong><em>${on ? T.inuse : own ? T.choose : COIN + num(c)}</em></button>`; }).join('');
  }
  draw() {
    const put = this.m.put; put('spurse', COIN + num(this.m.c.d.coins)); put('stabs', this.kinds.map((k) => `<button type="button" role="tab" data-s="${k}" aria-selected="${k === this.tab}">${esc(T.shelf[k])}</button>`).join('')); $('shelf').className = 'scroll s_' + this.tab; put('shelf', this.html(this.tab) + (this.tab === 'wear' ? `<p class="lead">${esc(T.wearfor)}</p>` : '')); const o = $('shelf').querySelector('img.own'); if (o) face(o, this.m.own, this.m.landOf, 'bust');
  }
  buy(kind, k) {
    if (kind === 'make') return this.m.maker.open(); if (MINE.includes(kind) && has(this.m.c.d, kind, k)) this.m.c.d.lead = 'me'; 
    const d = this.m.c.d, c = cost(d, kind, k), r = take(d, kind, k), at = () => document.querySelector(`#shelf [data-kind="${kind}"][data-k="${k}"]`); if (r === 'poor') { again(at(), 'no'); if (placeOf(kind, k) >= 0) return this.m.say(howToWin(kind, k)); this.m.say(fill(T.short, { n: num(c - d.coins) })); return; } if (!r) return; if (MINE.includes(kind)) d.lead = 'me';
    const M = r === 'bought' ? this.m.c.medals() : []; this.m.c.save(); this.m.h.worn(kind, k, r === 'bought'); this.m.fill(); this.draw(); again(at(), 'got'); if (r === 'bought') { again($('spurse'), 'pay'); this.m.say(M.length ? `${T.wonq.medal}: ${T.medals[M[0].k][0]}` : fill(T.gotit, { what: nameOf(kind, k) })); }
  }
}
