// Screens of 120 pictures a second and more get every second one: an even 60 is better than a hot phone that starts to stumble.
// Many phones change the speed of their screen while one plays: slower when nobody touches it, twice as fast under a finger. So it is watched all the time.
// Nothing else is ever done here. In particular the picture never gets coarser: every phone sees the full quality, always.
const LOOK = 16;
export class Pace {
  constructor() { this.hz = 0; this.gaps = []; this.skip = false; this.odd = false; this.slow = 0; }
  // every beat of the screen comes in here; false means: leave this one out
  beat(ms) {
    if (ms > 0 && ms < 100) { this.gaps.push(ms); if (this.gaps.length === LOOK) this.look(); }
    if (!this.skip) return true; this.odd = !this.odd; return this.odd;
  }
  // a beat may come late when the phone is busy, never early: the short ones tell how fast the screen is. Fast at once, slow again only after a while
  look() { const g = this.gaps.sort((a, b) => a - b); this.hz = 1000 / g[LOOK >> 2]; this.gaps = []; if (this.hz > 105) { this.skip = true; this.slow = 0; } else if (this.skip && this.hz < 75) { if (++this.slow > 3) this.skip = false; } else this.slow = 0; }
}
