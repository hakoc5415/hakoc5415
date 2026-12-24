// Leafing through the places. Every place has a picture; they lie side by side and slide past together, like the pages of a book. While they move nothing
// else is done: the pictures are opened by another core of the phone and stand ready, the ones next to it sharp, the others small.
export class Leaves {
  constructor(box, count, url, live, shut = () => false, rest = () => 1e9) { Object.assign(this, { box, count, url, live, shut, rest, cur: -1, nxt: null, S: [] }); }   // url(i, sharp); live: the element that shows the living place
  get moving() { return !!this.nxt || performance.now() < (this.end || 0); }
  get covers() { return this.cur >= 0 || !!this.nxt; }
  slot(i) { return this.S[i] ??= (() => { const e = document.createElement('img'); e.alt = ''; e.draggable = false; e.decoding = 'async'; e.className = 'leaf'; this.box.append(e); return { i, e, q: 0, busy: 0 }; })(); }
  // a plain picture, exactly as large as it has to be to cover the screen: phones hand such a picture straight to the screen, without painting it first
  fit() { const W = innerWidth, H = innerHeight, r = W > H ? 2240 / 1040 : 1080 / 2340, w = Math.ceil(Math.max(W, H * r)), h = Math.ceil(w / r); for (const [k, v] of [['lw', w], ['lh', h], ['lx', (W - w) / 2], ['ly', (H - h) / 2]]) this.box.style.setProperty('--' + k, v + 'px'); if (this.wide !== W > H) { if (this.wide !== undefined) for (const s of this.S) if (s) s.q = 0; this.wide = W > H; if (this.cur >= 0) this.need(this.cur, 2); } }
  at(e, x, slow) { e.classList.toggle('go', !!slow); e.style.transform = x === null ? '' : `translate3d(${x}px,0,0)`; }
  // q 1: small, 2: sharp. Put up only while nothing moves
  async need(i, q) {
    if (i < 0 || i >= this.count) return; const s = this.slot(i); if (s.q === q || s.busy === q) return; s.busy = q; const u = this.url(i, q === 2); try {
      const im = new Image(); im.decoding = 'async'; im.src = u; await im.decode(); while (this.moving) await new Promise((z) => setTimeout(z, 60)); if (s.busy !== q) return; s.e.src = u; s.keep = im; s.q = q; s.e.classList.add('there'); await s.e.decode?.();   // opened by another core, then only handed over
    } catch (e) { console.warn('leaf', u, e.message); } finally { if (s.busy === q) s.busy = 0; }
  }
  // first the picture one looks at, then small ones of all the others, and only when the hand has been still for a while the neighbours sharp as well
  async ready(i) {
    const n = this.turn_ = (this.turn_ || 0) + 1, still = async (ms) => { while (n === this.turn_ && this.rest() < ms) await new Promise((r) => setTimeout(r, 120)); return n === this.turn_; };
    await this.need(i, 2); for (let d = 1; d < this.count; d++) for (const k of [i + d, i - d]) if (k >= 0 && k < this.count && !this.S[k]?.q) { if (!await still(d < 2 ? 0 : 500)) return; await this.need(k, 1); }
    for (const k of [i + 1, i - 1]) { if (!await still(800)) return; await this.need(k, 2); } for (const s of this.S) if (s && Math.abs(s.i - i) > 1 && s.q === 2) { if (!await still(1500)) return; await this.need(s.i, 1); }
  }
  // what lies there now: a picture, or the living place itself
  lock(i) { this.slot(i).e.classList.toggle('locked', !!this.shut(i)); }
  here() { return this.cur >= 0 ? this.slot(this.cur).e : this.live; }
  set(i) { this.fit(); this.cur = i; if (i >= 0) this.lock(i); for (const s of this.S) if (s) { s.e.classList.toggle('on', s.i === i); s.e.classList.remove('out'); if (s.i === i) this.at(s.e, null); } this.at(this.live, null); this.nxt = null; }
  drag(i, dx) { const W = innerWidth; if (this.nxt !== null && this.nxt !== i) this.hide(this.nxt); if (this.nxt !== i) this.lock(i); this.nxt = i; const s = this.slot(i); if (!s.q && !s.busy) this.need(i, 1); s.e.classList.add('on'); this.at(s.e, dx < 0 ? W + dx : dx - W); this.at(this.here(), dx); }
  hide(i) { const e = this.S[i]?.e; if (e) { e.classList.remove('on', 'go', 'out'); e.style.transform = ''; } this.nxt = null; }
  // let go: on to the next one, or back again
  slide(i, by) { const W = innerWidth, old = this.here(), s = this.slot(i); if (this.nxt !== i) this.drag(i, by > 0 ? -1 : 1); void s.e.offsetWidth; this.at(s.e, 0, true); this.at(old, -by * W, true); this.settle(old, () => { this.at(this.live, null); }); this.cur = i; this.nxt = null; }
  back(by) { const i = this.nxt; if (i === null) return; const e = this.slot(i).e, W = innerWidth; this.at(e, by * W, true); this.at(this.here(), 0, true); this.nxt = null; const now = this.cur; this.settle(e, () => { if (this.cur === now) this.at(this.here(), null); }); }
  settle(e, then) { this.end = performance.now() + 300; setTimeout(() => { if (this.cur >= 0 && e === this.slot(this.cur).e || this.nxt !== null && e === this.slot(this.nxt).e) return; if (e !== this.live) { e.classList.remove('on', 'go'); e.style.transform = ''; } then?.(); }, 290); }
  // the living place takes over from its picture
  fade() { if (this.cur < 0) return; const e = this.slot(this.cur).e; this.cur = -1; this.at(e, null); e.classList.add('out'); setTimeout(() => { if (this.cur < 0 || this.slot(this.cur).e !== e) e.classList.remove('on', 'out'); }, 460); }
}
