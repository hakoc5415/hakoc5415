// People of different skill: how far off the beat they pull, how often they forget, how often they pick the wrong side.
export const PEOPLE = { new: [.085, .07, .10], casual: [.062, .035, .05], good: [.042, .012, .02], expert: [.026, .004, .006] };
export const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r() * .999999)) * Math.cos(6.2832 * r());
export function player([sigma, forget, wrong], r = Math.random) {
  let q = [], seen = new Set(), rel = 0; return (run, dt) => {
    for (const n of run.next(6)) if (!seen.has(n) && n.t < run.t + .6) { seen.add(n); const gap = Math.min(...run.notes.filter((o) => o !== n && Math.abs(o.t - n.t) < 1).map((o) => Math.abs(o.t - n.t)), 1), rush = Math.max(1, .42 / gap); if (r() < forget * rush ** 2) continue; const bad = r() < wrong * rush; q.push([n.t + gauss(r) * sigma * rush ** .5, n.type === 'L' || n.type === 'R' ? (bad ? (n.type === 'L' ? 'R' : 'L') : n.type) : 'L', n]); }
    for (const p of q.filter((p) => p[0] <= run.t)) { run.press(run.t, p[1]); if (p[2].type === 'hold') rel = p[2].end + (r() < forget * 2 ? -.4 : .05); } q = q.filter((p) => p[0] > run.t); if (rel && run.t > rel) { run.release(run.t); rel = 0; }
  };
}
