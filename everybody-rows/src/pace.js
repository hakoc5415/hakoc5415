// Screens of 120 pictures a second and more get every second one: an even 60 is better than a hot phone that starts to stumble.
// Nothing else is ever done here. In particular the picture never gets coarser: every phone sees the full quality, always.
export class Pace {
  constructor() { this.hz = 0; this.gaps = []; this.skip = false; this.odd = false; }
  // every beat of the screen comes in here; false means: leave this one out
  beat(ms) {
    if (ms > 0 && ms < 100 && this.gaps.length < 40) { this.gaps.push(ms); if (this.gaps.length === 40) { const g = [...this.gaps].sort((a, b) => a - b); this.hz = 1000 / g[8]; this.skip = this.hz > 105; } }
    if (!this.skip) return true; this.odd = !this.odd; return this.odd;
  }
}
