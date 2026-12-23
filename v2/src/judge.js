// Pure timing + scoring rules. No DOM, no audio, no graphics, so it can be
// tested on its own (v2/test/judge.test.js) and later reused by the server to
// validate a run.
//
// Every world is worth exactly MAX_SCORE, whatever its length. The old game's
// open-ended formula is why real scores were rejected by the server's cap.
export const PERFECT = 0.06;
export const GOOD = 0.135;
export const MAX_SCORE = 10000;
export const CREW = 8;
const RECOVER_EVERY = 4; // clean strokes that bring one rower back

export class Judge {
  constructor(notes) {
    this.notes = notes.map((n) => ({ ...n, state: 'wait', gain: 0 }));
    this.weight = this.notes.reduce((s, n) => s + (n.d ? 2 : 1), 0);
    this.next = 0;
    this.holding = null;
    this.combo = 0;
    this.maxCombo = 0;
    this.crew = CREW;
    this.clean = 0;
    this.count = { perfect: 0, good: 0, miss: 0 };
    this.errors = [];
    this.bias = 0; // slow auto-calibration for audio/touch latency
  }

  get score() {
    const got = this.notes.reduce((s, n) => s + n.gain, 0);
    const accuracy = (MAX_SCORE * 0.9 * got) / this.weight;
    const flow = (MAX_SCORE * 0.1 * this.maxCombo) / this.notes.length;
    return Math.round(accuracy + flow);
  }

  get done() { return this.next >= this.notes.length && !this.holding; }
  get failed() { return this.crew <= 0; }

  _hit() {
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    if (++this.clean >= RECOVER_EVERY && this.crew < CREW) { this.crew++; this.clean = 0; }
  }

  _miss(n) {
    n.state = 'miss';
    this.combo = 0;
    this.clean = 0;
    this.crew = Math.max(0, this.crew - 1);
    this.count.miss++;
    return { kind: 'miss', note: n };
  }

  press(time) {
    if (this.holding) return null;
    const n = this.notes[this.next];
    if (!n) return { kind: 'stray' };
    const raw = time - n.t;
    const err = raw - this.bias;
    if (Math.abs(err) > GOOD) return { kind: 'stray' }; // a stroke between beats costs nothing
    this.bias = Math.max(-0.09, Math.min(0.09, this.bias + err * 0.08));
    const kind = Math.abs(err) <= PERFECT ? 'perfect' : 'good';
    this.count[kind]++;
    this.errors.push(err);
    n.gain = kind === 'perfect' ? 1 : 0.6;
    n.state = n.d ? 'hold' : 'hit';
    this.next++;
    this._hit();
    if (n.d) this.holding = n;
    return { kind, note: n, err };
  }

  release(time) {
    const n = this.holding;
    if (!n) return null;
    this.holding = null;
    const part = Math.max(0, Math.min(1, (time - this.bias - n.t) / n.d));
    const full = part > 0.85;
    n.gain += full ? 1 : part * 0.5;
    n.state = full ? 'hit' : 'dropped';
    if (!full) { this.combo = 0; this.clean = 0; }
    return { kind: full ? 'held' : 'dropped', note: n };
  }

  // Advance time; returns the misses and finished holds that happened.
  tick(time) {
    const out = [];
    const h = this.holding;
    if (h && time >= h.t + h.d) {
      this.holding = null;
      h.gain += 1;
      h.state = 'hit';
      out.push({ kind: 'held', note: h });
    }
    while (this.next < this.notes.length && time - this.bias > this.notes[this.next].t + GOOD) {
      out.push(this._miss(this.notes[this.next++]));
    }
    return out;
  }
}
