// Who is just ahead of you. All scores of the table and of the game's own people make a ladder; while you row you climb it, and one at a time is shown:
// the face, and how many points are missing. Plain data, no screen in here.
export const CAST = [['lars', 5000], ['ingrid', 14000], ['bjorn', 28000], ['player', 50000], ['mpw', 85000], ['viking', 140000], ['king', 220000], ['odin', 350000]];
// on the journey of the day the same eight stand at a share of what can be had that day
export const SHARE = [.05, .10, .17, .26, .38, .52, .68, .86];
/** rows: everybody else [{ id, name, land, who, score }]; mine: my own record from this place; top: my best score of all, the one in the table; lead: who drums for me (does not race against himself); par: the most of the day, on that journey. */
export function ladder({ rows = [], mine = 0, top = mine, lead = '', par = 0 }) {
  const near = (a, b, k) => Math.abs(a - b) < k * Math.max(a, b), L = rows.filter((r) => r.score > 0).map((r) => ({ ...r, kind: 'player', big: r.score >= top })); if (mine > 0) L.push({ kind: 'me', id: 'me', score: mine });
  // the game's own people fill the gaps, never close to somebody real
  CAST.forEach(([k, n], i) => { const score = par ? Math.round(par * SHARE[i] / 100) * 100 : n; if (k !== lead && !L.some((r) => near(r.score, score, .14))) L.push({ kind: 'cast', id: k, who: k, score, big: score > mine }); }); L.sort((a, b) => a.score - b.score);
  // below the own record nobody needs to be counted one by one
  const out = []; for (const r of L) { const p = out[out.length - 1]; if (r.kind !== 'me' && r.score < (r.kind === 'player' ? top : mine) && p && (r.score - p.score < Math.max(2500, r.score * .16) || near(r.score, mine, .06))) continue; out.push(r); } return out;
}
/** Whom I am most likely to meet: the nearest above my best, and a few below. people: the table, best first. */
export const soon = (people, best, up = 5, down = 3) => { const L = people.filter((r) => !r.me), i = L.filter((r) => r.best > best).length; return L.slice(Math.max(0, i - up), i + down); };
export class Chase {
  constructor(L) { this.L = L; this.i = 0; }
  get next() { return this.L[this.i] || null; }
  /** Everybody passed since the last time, the lowest first. Whoever has been passed stays behind, even if points are lost again. */
  step(score) { let o = null; while (this.i < this.L.length && score > this.L[this.i].score) (o ||= []).push(this.L[this.i++]); return o; }
}
