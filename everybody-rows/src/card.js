// A picture to show to friends: the place you reached, your drummer in your own shirt, the score, and the question whether they can do better.
// It is drawn on the phone itself, nothing is sent anywhere. Then the phone's own menu takes over; where a page may not open it, one can save, copy, or hold the picture.
import * as THREE from 'three'; import { G, dressed, setLight } from './stage.js'; import { LIGHT } from './light.js'; import { blob } from './aside.js';
import { $, again } from './menu.js'; import { T, W, num, fill } from './text.js'; import { CHAPTERS } from './journey.js'; import { FIRES } from './dial.js'; import { worn } from './goods.js'; import { LAND } from './lands.js'; import { HOME } from './server.js';
const WI = 1080, HE = 1350, FACE = 'Strike, Archivo, system-ui, sans-serif', NAVY = '#101a3a', SNOW = '#fbfaf7', GOLD = '#ffd23f', TALL = { lars: 1.86, ingrid: 1.70, bjorn: 1.92, player: 1.84, mpw: 1.68, viking: 1.90, king: 1.90, odin: 1.98 };
const HORN = 'M3 4.200L9.600 2.500c.6 6.700 4.600 11.300 12.400 14.200C13.600 21 3.200 17.200 3 4.200z';
// a file of ours as something that can be painted, whatever the browser thinks of where it comes from
async function image(url) { const u = URL.createObjectURL(await blob(url)); try { const i = new Image(); i.src = u; await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 9000); } }
const pools = {};
/** The drummer with both arms up, taken by the game's own camera in the light of a studio, on nothing. */
export function portrait(size = 1000) {
  const r = G.renderer, [k, dress] = dressed(), q = pools[k] ??= G.fans.pool(k, 0, 1), S = new THREE.Scene(), C = new THREE.PerspectiveCamera(22, 1, .05, 50), h = (TALL[k] || 1.84) / 1.84, was = Object.fromEntries(Object.entries(LIGHT).map(([n, u]) => [n, u.value?.clone ? u.value.clone() : u.value])), bg = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), to = r.getRenderTarget(), R = new THREE.WebGLRenderTarget(size, size, { samples: 4 }), px = new Uint8Array(size * size * 4);
  try {
    q.begin(); q.put(0, 0, 0, Math.PI - .10, 'cheer', .04, 'cheer', .04, 0, 0, 1, dress, 0, .3); q.end(); q.mesh.layers.set(0); S.add(q.mesh); C.position.set(-.28, 1.60 * h, 3.95 * h); C.lookAt(0, 1.63 * h, 0); C.updateMatrixWorld();
    setLight({ uSunDir: [-.42, .52, .74], uSun: [3.0, 2.7, 2.25], uSky: [.50, .56, .72], uGround: [.30, .23, .22], uFill: [.42, .39, .38], uFogK: 0, uFogSky: 0, uEnv: G.city, uEnvMax: 16 }); LIGHT.uExpo.value = 1; LIGHT.uVeil.value = 0;
    r.setRenderTarget(R); r.setClearColor(0, 0); r.clear(); r.render(S, C); r.readRenderTargetPixels(R, 0, 0, size, size, px);
  } finally { r.setRenderTarget(to); r.setClearColor(bg, al); R.dispose(); S.remove(q.mesh); for (const n in was) { const v = LIGHT[n].value; if (v?.copy && was[n]?.clone) v.copy(was[n]); else LIGHT[n].value = was[n]; } }
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), D = g.createImageData(size, size), o = D.data; let seen = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = ((size - 1 - y) * size + x) * 4, j = (y * size + x) * 4, a = px[i + 3]; if (!a) continue; seen++; const m = 255 / a; o[j] = px[i] * m; o[j + 1] = px[i + 1] * m; o[j + 2] = px[i + 2] * m; o[j + 3] = a; } if (seen < size * size * .04) throw new Error('empty portrait'); g.putImageData(D, 0, 0); return c;
}
// letters as in the game: an edge, and the block behind them. They become smaller until they fit
function words(g, s, x, y, size, { max = WI - 90, fill: c = SNOW, edge = '#e0183c', side = '#b30f30', deep = '#7d0820', block = 1, align = 'center', turn = 0 } = {}) {
  g.font = `${size}px ${FACE}`; const w0 = g.measureText(s).width; if (w0 > max) { size *= max / w0; g.font = `${size}px ${FACE}`; } g.save(); g.translate(x, y); g.rotate(turn); g.textAlign = align; g.lineJoin = 'round'; g.lineWidth = size * (block ? .09 : .16);
  if (block) { g.shadowColor = '#0009'; g.shadowBlur = size * .2; g.shadowOffsetY = size * .16; } for (let i = 7; i > 0 && block; i--) { g.strokeStyle = g.fillStyle = i > 5 ? deep : side; g.strokeText(s, -size * .0105 * i, size * .0195 * i); g.shadowColor = 'transparent'; } g.strokeStyle = edge; g.strokeText(s, 0, 0); g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); return Math.min(w0, max);
}
/** card: { ch, score, horns, combo, beat, record, name, land } -> a canvas of 1080 x 1350 */
export async function draw(d) {
  const [back, logo, flags] = await Promise.all([image(`assets/ch/${CHAPTERS[d.ch].id}_t.webp`), image('assets/ui/ro.webp'), d.land ? image('assets/ui/flags.webp') : null, document.fonts?.load(`90px Strike`, 'AİğşŞıçøå0' + (d.name || '')).catch(() => 0), document.fonts?.load('700 30px Archivo', 'Aİğşøå').catch(() => 0)]);
  let who; try { who = portrait(); } catch (e) { console.warn('portrait', e.message); who = await image(`assets/ui/bust_${dressed()[0]}.webp`); }
  const c = document.createElement('canvas'); c.width = WI; c.height = HE; const g = c.getContext('2d'), fire = FIRES[worn(G.career.d, 'flame')].w; g.imageSmoothingQuality = 'high';
  g.drawImage(back, 0, 300, 1080, 1350, 0, 0, WI, HE); let s = g.createLinearGradient(0, 0, 0, HE); for (const [a, q] of [[0, '#0a122ab0'], [.22, '#0a122a30'], [.42, '#0a122a10'], [.62, '#0a122ad8'], [.74, '#0a122af5'], [1, '#0a122a']]) s.addColorStop(a, q); g.fillStyle = s; g.fillRect(0, 0, WI, HE);
  s = g.createRadialGradient(WI / 2, 560, 60, WI / 2, 560, 560); s.addColorStop(0, d.record ? '#ffb84070' : '#ffffff2e'); s.addColorStop(1, '#ffffff00'); g.fillStyle = s; g.fillRect(0, 0, WI, 1150);
  g.save(); g.shadowColor = '#000a'; g.shadowBlur = 40; g.shadowOffsetY = 12; const fallen = who.width < 600; g.drawImage(who, fallen ? 290 : 40, fallen ? 330 : 70, fallen ? 500 : 1000, fallen ? 500 : 1000); g.restore();
  s = g.createLinearGradient(0, 700, 0, 1010); s.addColorStop(0, '#0a122a00'); s.addColorStop(.55, '#0a122ab8'); s.addColorStop(1, '#0a122a'); g.fillStyle = s; g.fillRect(0, 700, WI, HE - 700);
  g.drawImage(logo, 40, 36, 300, 300 * logo.height / logo.width);
  const hot = d.record ? { fill: fire[0], edge: fire[1], side: fire[2], deep: fire[3] } : {}, line = { block: 0, edge: NAVY };
  if (d.record) words(g, T.myrecord, WI / 2, 778, 62, { ...line, fill: GOLD, turn: -.03 });
  words(g, num(d.score), WI / 2, 985, 236, { ...hot, turn: -.03 }); words(g, `${fill(T.chapter, { n: d.ch + 1 })}  ·  ${W[CHAPTERS[d.ch].id][0]}`, WI / 2, 1078, 50, line);
  // three numbers of this journey
  const cells = [[T.horns, num(d.horns), 1], [T.combon, '×' + d.combo], [T.onBeat, num(d.beat)]]; cells.forEach(([label, v, horn], i) => { const x = WI / 2 + (i - 1) * 300; g.font = `74px ${FACE}`; const w = g.measureText(v).width; if (horn) { g.save(); g.translate(x - w / 2 - 38, 1118); g.scale(2.7, 2.7); g.fillStyle = '#ffc24b'; g.fill(new Path2D(HORN)); g.restore(); } words(g, v, x + (horn ? 30 : 0), 1178, 74, { ...line, max: 250 }); g.font = '700 30px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#c3cde6'; g.fillText(label, x, 1219, 280); });
  if (d.name) { g.font = `44px ${FACE}`; const w = Math.min(g.measureText(d.name).width, 420), n = Math.max(0, LAND.indexOf(d.land)), fw = 54, x0 = 56, y = 1306; if (flags) { g.save(); g.beginPath(); g.roundRect ? g.roundRect(x0, y - 35, fw, 36, 6) : g.rect(x0, y - 35, fw, 36); g.clip(); const cw = flags.width / 16, rows = Math.ceil(LAND.length / 16), ch = flags.height / rows; g.drawImage(flags, (n % 16) * cw, Math.floor(n / 16) * ch, cw, ch, x0, y - 35, fw, 36); g.restore(); } words(g, d.name, x0 + (flags ? fw + 16 : 0), y, 44, { ...line, max: 420, align: 'left' }); void w; words(g, T.canyou, WI - 56, y, 52, { ...line, fill: GOLD, align: 'right', max: 480 }); }
  else words(g, T.canyou, WI / 2, 1308, 60, { ...line, fill: GOLD });
  return c;
}
const pack = (c, type, q) => new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no(new Error('blob')), type, q));
export class Card {
  constructor(menu) {
    this.m = menu; this.inside = !!globalThis.claude?.use; if (this.inside) globalThis.claude.use('downloads').then((d) => { this.saver = d; this.buttons(); }, () => 0);   // on the preview page the phone's menu is closed to us, and files go through the page's own hands
    $('sharebtn').addEventListener('click', () => this.open()); $('cmain').addEventListener('click', () => this.can ? this.share() : this.save()); $('csave').addEventListener('click', () => this.save()); $('ccopy').addEventListener('click', () => this.copy());
  }
  get can() { if (this.inside || this.barred || !this.file) return false; try { return !!navigator.canShare?.({ files: [this.file] }); } catch { return false; } }
  get saves() { return !this.inside || !!this.saver; }
  get sheet() { const u = navigator.userAgent; return this.inside && /iP(hone|ad|od)/.test(u) && !/Safari\//.test(u); }   // in the Claude app on an iPhone saving opens the phone's own menu: it is sharing
  buttons() { const b = !this.file, s = this.can, k = this.saves; $('cmain').disabled = b; $('cmain').textContent = b ? T.busy : s || this.sheet ? T.sharet : T.savet; $('cmain').hidden = !b && !s && !k; $('csave').hidden = b || !s || !k; $('ccopy').hidden = b || !globalThis.ClipboardItem || !navigator.clipboard?.write || !!this.nocopy; $('chold').hidden = b || s || this.sheet; }
  /** What the last journey was; the picture is only made when somebody asks for it. */
  set(d) { this.d = d; this.file = null; }
  async open() {
    const d = this.d; if (!d) return; const me = this.m.p.me; this.m.open('card'); $('cpic').alt = `${W[CHAPTERS[d.ch].id][0]}: ${num(d.score)}`; if (this.file && this.name === (me?.name || '') + me?.land) return this.buttons(); this.file = null; $('cpic').removeAttribute('src'); this.buttons();
    try { this.canvas = await draw({ ...d, name: me?.name, land: me?.land }); if (d !== this.d) return; const b = await pack(this.canvas, 'image/jpeg', .92); this.name = (me?.name || '') + me?.land; this.file = new File([b], `ro-${d.score}.jpg`, { type: 'image/jpeg' }); if (this.url) URL.revokeObjectURL(this.url); this.url = URL.createObjectURL(b); $('cpic').src = this.url; again($('cpic'), 'in'); } catch (e) { console.warn('card', e); this.m.close(); this.m.say(T.cardno); return; } this.buttons();
  }
  get text() { return fill(T.sharesay, { n: num(this.d.score), place: W[CHAPTERS[this.d.ch].id][0] }) + (HOME ? ' ' + HOME : ''); }
  async share() { try { await navigator.share({ files: [this.file], text: this.text }); } catch (e) { if (e.name === 'AbortError') return; console.warn('share', e.message); this.barred = true; this.buttons(); this.m.say(T.shareno); } }   // changed their mind, or this phone will not
  async save() {
    if (!this.inside) { const a = document.createElement('a'); a.href = this.url; a.download = this.file.name; document.body.append(a); a.click(); a.remove(); return this.m.say(T.savedt); }
    try { await this.saver.save({ filename: this.file.name, data: this.file }); if (!this.sheet) this.m.say(T.savedt); } catch (e) { if (e.code === 'declined' || e.code === 'rate_limited') return; console.warn('save', e.code, e.message); this.saver = null; this.buttons(); $('chold').hidden = false; this.m.say(T.holdt); }
  }
  async copy() { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': pack(this.canvas, 'image/png') })]); this.m.say(T.copiedt); } catch (e) { console.warn('copy', e.message); this.nocopy = true; this.buttons(); this.m.say(T.holdt); } }
}
