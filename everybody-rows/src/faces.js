// The small round faces: in the menu, in the shop and in the score table. The game's own people have theirs as a picture; everybody who made a drummer
// is known by a short code, and the face is painted from it here, one after the other, only while it can be seen and nobody is rowing.
import { G } from './stage.js'; import { Me } from './me.js'; import { decode, okWho } from './look.js'; import { SHIRTS } from './goods.js'; import { take, develop, model_ } from './studio.js';
const done = new Map(), line = []; let busy = false, guest = null, pool = null; const NONE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="15" r="7.500" fill="#ffffff55"/><path d="M5 40c1-11 7-15 15-15s14 4 15 15z" fill="#ffffff55"/></svg>');
const SIZE = { ava: 168, bust: 384 }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const plain = (w, view = 'ava') => `assets/ui/${view}_${w}.webp`;
/** Is this face there already? */
export const ready = (w, land, view = 'ava') => { w = okWho(w); return !w.startsWith('me:') || done.has(view + w + land); };
/** Give a picture its face. w: 'lars', or 'me:' and the code; land: whose flag is on the cheeks. */
export function face(img, w, land, view = 'ava') {
  w = okWho(w); if (!w.startsWith('me:')) { img.dataset.f = ''; const u = plain(w, view); if (img.getAttribute('src') !== u) img.src = u; return; } const key = view + w + land; if (img.dataset.f === key && done.has(key)) return; img.dataset.f = key; if (done.has(key)) { img.src = done.get(key); return; }
  if (!img.getAttribute('src') || !img.dataset.on) img.src = NONE; if (!line.some((q) => q.key === key)) line.push({ key, w, land, view, imgs: [] }); line.find((q) => q.key === key).imgs.push(img); work();
}
/** All faces in a list: those further down wait until somebody scrolls to them. */
export function faces(box) { const L = box.querySelectorAll('img[data-w]'); if (typeof IntersectionObserver === 'undefined') { for (const i of L) face(i, i.dataset.w, i.dataset.l); return; } box.eyes?.disconnect(); const O = box.eyes = new IntersectionObserver((E) => { for (const e of E) if (e.isIntersecting) { O.unobserve(e.target); face(e.target, e.target.dataset.w, e.target.dataset.l); } }, { root: null, rootMargin: '60px' }); for (const i of L) O.observe(i); }
export const tag = (w, land) => `<img class="fc" alt="" data-w="${okWho(w)}" data-l="${land}" src="${okWho(w).startsWith('me:') ? NONE : plain(okWho(w))}">`;
async function work() {
  if (busy) return; busy = true; try { while (line.length) { if (!G.fans?.kinds.lars || !G.city || G.mode === 'run' || G.mode === 'wait' || G.mode === 'load') { await wait(400); continue; } const q = line.shift(); q.imgs = q.imgs.filter((i) => i.isConnected && i.dataset.f === q.key); if (!q.imgs.length) continue; try { await paint(q); } catch (e) { console.warn('face', e.message); if ((q.n = (q.n || 0) + 1) < 3) { line.push(q); await wait(1500); } } await wait(30); } } finally { busy = false; }
}
async function paint(q) {
  const l = decode(q.w.slice(3), q.land); if (!l) return; guest ??= new Me(G.fans, G.base); if (!await guest.wear(l)) return; pool ??= guest.pool(0, 1); const n = SIZE[q.view], R = take(pool, SHIRTS[l.wear] || 0, model_('me', guest), q.view, n), px = new Uint8Array(n * n * 4); try { if (G.renderer.readRenderTargetPixelsAsync) await G.renderer.readRenderTargetPixelsAsync(R, 0, 0, n, n, px); else G.renderer.readRenderTargetPixels(R, 0, 0, n, n, px); } finally { R.dispose(); }
  const c = develop(px, n), b = await new Promise((r) => c.toBlob(r, 'image/png')); if (!b) throw new Error('blob'); const u = URL.createObjectURL(b); done.set(q.key, u); for (const i of q.imgs) if (i.dataset.f === q.key) { i.src = u; i.dataset.on = 1; }
}
