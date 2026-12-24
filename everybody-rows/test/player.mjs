// People of different skill: how far off the beat they pull, how often they forget, how early they start rushing.
// react: somebody who does not feel the rhythm at all and only answers when the lever turns red, a quarter of a second later.
export const PEOPLE = { react: [.05, .02, .12], new: [.105, .075, .02], casual: [.075, .045, .01], good: [.05, .016, 0], expert: [.03, .005, 0] };
export const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r() * .999999)) * Math.cos(6.2832 * r());
export function player([sigma, forget, late], r = Math.random) {
  let q = [], seen = new Set(), rel = 0; return (run) => {
    for (const n of run.todo(3)) if (!seen.has(n) && n.t < run.t + .6) { seen.add(n); const rush = Math.max(1, .8 / (n.w.beat * 2)); if (r() < forget * rush ** 2) continue; q.push([n.t + late + gauss(r) * sigma * rush ** .5, n]); }
    for (const [, n] of q.filter((p) => p[0] <= run.t)) { run.press(run.t); if (n.type === 'hold') rel = n.end + (r() < forget * 2 ? -.6 : .05); } q = q.filter((p) => p[0] > run.t); if (rel && run.t > rel) { run.release(run.t); rel = 0; }
  };
}
