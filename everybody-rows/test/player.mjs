// People of different skill: how far off the beat they pull, how often they forget, how early they start rushing.
// react: somebody who does not feel the rhythm at all and always answers a little late.
export const PEOPLE = { react: [.05, .02, .12, 0], new: [.095, .065, .02, .3], casual: [.07, .035, .01, .5], good: [.046, .012, 0, .8], expert: [.028, .004, 0, 1] };
export const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r() * .999999)) * Math.cos(6.2832 * r());
export function player([sigma, forget, late, along = 0], r = Math.random) {
  let q = [], seen = new Set(), rel = 0, tap = 0; const fast = 8 - sigma * 38; return (run) => {
    if (run.rush && !run.rush.done && run.t > tap) { if (tap) run.press(run.t, 'L'); tap = run.t + (1 + gauss(r) * .12) / fast; } else if (!run.rush) tap = 0;   // a rush: as fast as the thumb goes
    for (const n of run.next(8, true)) if (n.type === 'still' && !seen.has(n) && n.t < run.t + .6) { seen.add(n); if (r() < forget * 2.5) q.push([n.t + late + gauss(r) * sigma, n, 'L']); }   // now and then somebody walks into the trap
    for (const n of run.next(8)) if (!seen.has(n) && n.t < run.t + .6 && r() < forget * 1.6) q.push([n.t - n.w.beat * (.6 + r()), n, 'L']);   // a nervous thumb: a press where there is nothing
    for (const n of run.next(8)) if (!seen.has(n) && n.t < run.t + .6) { seen.add(n); const drum = n.type === 'drum', rush = Math.max(1, .8 / (n.w.beat * 2)); if (r() < (drum ? 1 - along : forget * rush ** 2)) continue; const own = n.type === 'R' ? 'R' : 'L', slip = (n.type === 'R' || n.type === 'L') && r() < forget * .6; q.push([n.t + late + gauss(r) * sigma * rush ** .5, n, slip ? (own === 'L' ? 'R' : 'L') : own]); if (slip) q.push([n.t + late + .2, n, own]); }
    for (const [, n, side] of q.filter((p) => p[0] <= run.t)) { run.press(run.t, side); if (n.type === 'hold') rel = n.end + (r() < forget * 2 ? -.6 : .05); } q = q.filter((p) => p[0] > run.t); if (rel && run.t > rel) { run.release(run.t); rel = 0; }
  };
}
