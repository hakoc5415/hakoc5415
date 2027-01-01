// Things to do, three at a time. one: in a single night, sum: over all nights, top: the most so far.
import { PLACES, TAILS } from './journey.js'
const G = (id, k, of, how, n) => ({ id, k, of, how, n })
export const GOALS = [
  G('a1', 'kHaloSum', 'halo', 'sum', 20), G('a2', 'kClean', 'clean', 'one', 3), G('a3', 'kPlace', 'reach', 'top', 1),
  G('b1', 'kArc', 'arc', 'one', 3), G('b2', 'kHigh', 'high', 'one', 300), G('b3', 'kChain', 'chain', 'one', 4),
  G('c1', 'kHeart', 'heart', 'one', 12), G('c2', 'kWhale', 'whale', 'sum', 1), G('c3', 'kKm', 'km', 'one', 30),
  G('d1', 'kPlace', 'reach', 'top', 2), G('d2', 'kClean', 'clean', 'one', 10), G('d3', 'kSkim', 'skim', 'one', 3),
  G('e1', 'kArcSum', 'arc', 'sum', 40), G('e2', 'kPlace', 'reach', 'top', 3), G('e3', 'kDry', 'dry', 'one', 25),
  G('f1', 'kChain', 'chain', 'one', 8), G('f2', 'kDeer', 'deer', 'sum', 1), G('f3', 'kHeart', 'heart', 'one', 30),
  G('g1', 'kPlace', 'reach', 'top', 5), G('g2', 'kKmSum', 'km', 'sum', 1000), G('g3', 'kChain', 'chain', 'one', 12),
  G('h1', 'kScore', 'score', 'one', 60000), G('h2', 'kClean', 'clean', 'one', 40), G('h3', 'kPlace', 'reach', 'top', 7)
]
/** the three that are open now */
export const open = (d) => GOALS.filter((g) => !d.done.includes(g.id)).slice(0, 3)
/** how far a goal is, with the numbers of the night that is running */
export const at = (g, d, now = {}) => { const a = now[g.of] || 0; return Math.min(g.n, g.how === 'sum' ? (d.sum[g.of] || 0) + a : g.how === 'top' ? Math.max(d.top[g.of] || 0, a) : a) }
export const words = (g, t, num) => t(g.k, { n: num(g.n), p: g.k === 'kPlace' ? PLACES[g.n].name : '' })
/** the night is over: add it up, say which goals are done and which tails open */
export const close = (d, now) => {
  const was = d.done.length, got = open(d).filter((g) => at(g, d, now) >= g.n); for (const k of ['halo', 'heart', 'arc', 'clean', 'km', 'whale', 'deer', 'skim']) d.sum[k] = (d.sum[k] || 0) + (now[k] || 0); for (const k of ['reach', 'chain', 'score', 'km', 'high']) d.top[k] = Math.max(d.top[k] || 0, now[k] || 0)
  d.done.push(...got.map((g) => g.id)); return { got, tails: TAILS.filter((q) => q.at > was && q.at <= d.done.length) } }
