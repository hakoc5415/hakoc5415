// Keeps the picture even. It watches how long pictures take and, if a phone cannot keep up, draws the same scene with slightly fewer
// pixels; nothing is ever taken out of it. It goes back up when there is room, remembers what suited this phone, and leaves everything
// alone when fewer pixels do not help (a battery saver holding the screen at 30). Screens of 120 and more are drawn at every second beat:
// an even 60 is better than a hot phone.
export const STEPS = [1, .87, .76, .66, .57];
export class Pace {
  constructor(level = 0) { this.level = Math.max(0, Math.min(STEPS.length - 1, level | 0)); this.clear(); this.hz = 0; this.gaps = []; this.skip = false; this.odd = false; this.bad = new Set(); this.fixed = false; this.was = null; this.rest = 0; this.good = 0; }
  clear() { this.n = 0; this.sum = 0; this.slow = 0; }
  get scale() { return STEPS[this.level]; }
  // every beat of the screen comes in here; false means: leave this one out
  beat(ms) {
    if (ms > 0 && ms < 100 && this.gaps.length < 40) { this.gaps.push(ms); if (this.gaps.length === 40) { const g = [...this.gaps].sort((a, b) => a - b); this.hz = 1000 / g[8]; this.skip = this.hz > 105; } } if (!this.skip) return true; this.odd = !this.odd; return this.odd;
  }
  // how long the last picture took to come, and whether now is a moment nobody would notice a change. True when the size of the picture changed
  feed(ms, calm = true) {
    if (ms > 250 || this.fixed) return false; if (this.rest > 0) { this.rest--; return false; } this.n++; this.sum += ms; const want = this.hz > 70 && !this.skip ? 1000 / this.hz : 16.7; if (ms > want * 1.45) this.slow++; if (this.n < 50) return false;
    const mean = this.sum / this.n, slow = this.slow / this.n, late = mean > Math.max(want * 1.14, 18.4) || slow > .22;
    if (this.was) { const { mean: m0, from } = this.was; if (late && this.level - from >= 2 && mean > m0 * .93) { this.level = from; this.fixed = true; this.clear(); return true; } if (!late) this.was = null; }   // two steps down and not a bit faster: it is not the pixels
    if (late) { this.good = 0; if (this.level >= STEPS.length - 1) { this.clear(); return false; } if (!calm && mean < 34) return false; this.was ||= { mean, from: this.level }; this.bad.add(this.level); this.level++; this.clear(); this.rest = 12; return true; }
    this.good++; this.clear(); if (this.good > 14 && calm && this.level > 0 && !this.bad.has(this.level - 1)) { this.good = 0; this.level--; this.rest = 12; return true; } return false;
  }
}
