// Heavy handwork for the phone's other cores: opening pictures and unpacking models. The core that draws the game and listens to your thumb never
// waits for it. A phone that does not offer this does the work the old way, in small pieces between two ROs.
const WORK = `
const open = async (b) => createImageBitmap(b), sheet = (w, h) => new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true, alpha: true });
const JOBS = {
  // base64 text, as bytes -> what it stands for
  text({ buf }) { const s = new Uint8Array(buf), T = new Uint8Array(256); for (let i = 0; i < 64; i++) T['ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.charCodeAt(i)] = i; let n = s.length; while (n && (s[n - 1] <= 32 || s[n - 1] === 61)) n--; const o = new Uint8Array(Math.floor(n * 3 / 4)); let j = 0; for (let i = 0; i < n; i += 4) { const v = T[s[i]] << 18 | T[s[i + 1]] << 12 | T[s[i + 2]] << 6 | T[s[i + 3]]; o[j++] = v >> 16; if (j < o.length) o[j++] = v >> 8; if (j < o.length) o[j++] = v; } return [o.buffer]; },
  // surfaces: the left half of each picture is colour and roughness, the right half the grain
  async layers({ blobs, n }) { const N = n * n * 4, col = new Uint8Array(N * blobs.length), nor = new Uint8Array(N * blobs.length), g = sheet(n * 2, n); for (let j = 0; j < blobs.length; j++) { const b = await open(blobs[j]); g.clearRect(0, 0, n * 2, n); g.drawImage(b, 0, 0, n * 2, n); b.close(); col.set(g.getImageData(0, 0, n, n).data, j * N); nor.set(g.getImageData(n, 0, n, n).data, j * N); } return [col.buffer, nor.buffer]; },
  // k x k moments of the sea, each n x n -> one block
  async block({ blobs, n, k }) { const b = await open(blobs[0]), g = sheet(n * k, n * k), N = n * n * 4, out = new Uint8Array(N * k * k); g.drawImage(b, 0, 0); b.close(); for (let f = 0; f < k * k; f++) out.set(g.getImageData((f % k) * n, Math.floor(f / k) * n, n, n).data, f * N); return [out.buffer]; },
};
onmessage = async ({ data: d }) => { try { const out = await JOBS[d.job](d); postMessage({ id: d.id, out }, out); } catch (e) { postMessage({ id: d.id, bad: String(e) }); } };`;
let hand = null, ids = 0; const open = new Map(), quit = (why) => { if (hand) { try { hand.terminate(); } catch { /* gone */ } } hand = false; for (const q of open.values()) q.no(new Error(why)); open.clear(); };
// null when it cannot be done aside: then do it here
export async function aside(job, data, move = []) {
  if (hand === false || typeof Worker === 'undefined' || job !== 'text' && (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined')) return null;
  try { if (!hand) { const url = URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })); hand = new Worker(url); hand.onmessage = ({ data: { id, out, bad } }) => { const q = open.get(id); if (!q) return; open.delete(id); if (bad) q.no(new Error(bad)); else q.ok(out); }; hand.onerror = (e) => { e.preventDefault?.(); quit('worker'); }; }
    const id = ++ids; return await new Promise((ok, no) => { const late = setTimeout(() => quit('slow'), 20000), end = (f) => (v) => { clearTimeout(late); f(v); }; open.set(id, { ok: end(ok), no: end(no) }); hand.postMessage({ id, job, ...data }, move); });
  } catch (e) { console.warn('aside', job, e.message); return null; }
}
// what was fetched ahead of time while somebody looked at the picture of a place
const kept = new Map(); export const keep = (url, b) => kept.set(url, b), drop = () => kept.clear(), has = (url) => kept.has(url), grab = async (url) => { const b = kept.get(url); if (b) { kept.delete(url); return new Response(b); } return fetch(url); };
export const blob = async (url) => { const r = await grab(url); if (!r.ok) throw new Error(url); return r.blob(); };
/** Some phones never answer (iPhones: letters that are asked for, pictures that are opened as an address of their own). Nothing is waited for without end. */
export const soon = (p, ms, what) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('late: ' + what)), ms); })]).finally(() => clearTimeout(t)); };
export const letters = (...L) => soon(Promise.all(L.map(([font, text]) => document.fonts?.load(font, text))), 2500, 'letters').catch(() => 0);
// iPhones before iOS 17 and Firefox before 98 open such pictures wrongly or slowly
const UA = typeof navigator === 'undefined' ? '' : navigator.userAgent, ios = /iP(hone|ad|od).*OS (\d+)_/.exec(UA), saf = /Version\/(\d+).*Safari/.exec(UA), fox = /Firefox\/(\d+)/.exec(UA);
const bitmaps = typeof createImageBitmap !== 'undefined' && !(ios && +ios[2] < 17) && !(saf && !/Chrome|Android/.test(UA) && +saf[1] < 17) && !(fox && +fox[1] < 98); let fine = bitmaps;
// a picture ready for the graphics chip, opened away from the game; close() it as soon as it is there
export async function picture(url) { if (!fine) return null; try { return await createImageBitmap(await blob(url), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { fine = false; console.warn('picture', e.message); return null; } }
/** A picture to paint with on a canvas. */
export async function image(url) {
  const b = await soon(blob(url), 15000, url); if (bitmaps) try { return await soon(createImageBitmap(b), 6000, url); } catch (e) { console.warn('image', e.message); }
  const u = URL.createObjectURL(b), i = new Image(); try { await soon(new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error(url)); i.src = u; }), 8000, url); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 9000); }
}
