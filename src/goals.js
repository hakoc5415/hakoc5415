// Things to do: the notebook (three at a time, each paid in sparks), three snow crystals in every place, the night of the day, the days in a row.
// one: in a single night, sum: over all nights, top: the most so far.
import { PLACES, TAILS } from './journey.js'
const G = (id, k, of, how, n, pay) => ({ id, k, of, how, n, pay })
export const GOALS = [
  G('a1', 'kHaloSum', 'halo', 'sum', 20, 30), G('a2', 'kClean', 'clean', 'one', 3, 30), G('a3', 'kSpark', 'spark', 'one', 40, 30), G('a4', 'kStorm', 'storm', 'one', 1, 50), G('a5', 'kPlace', 'reach', 'top', 2, 50), G('b1', 'kArc', 'arc', 'one', 3, 50),
  G('i1', 'kLamp', 'lamp', 'sum', 12, 60), G('b2', 'kHigh', 'high', 'one', 350, 50), G('b3', 'kChain', 'chain', 'one', 5, 60), G('b4', 'kPower', 'power', 'sum', 5, 60), G('b5', 'kDraft', 'draft', 'sum', 5, 60), G('c1', 'kHeart', 'heart', 'one', 15, 70), G('c2', 'kNear', 'near', 'sum', 10, 70), G('c3', 'kScenes', 'scenes', 'one', 5, 80),
  G('c4', 'kPlat', 'plat', 'sum', 5, 80), G('c5', 'kBounce', 'bounce', 'sum', 1, 80), G('i2', 'kVault', 'vault', 'sum', 1, 100), G('d1', 'kPlace', 'reach', 'top', 5, 100), G('d2', 'kClean', 'clean', 'one', 15, 100), G('d3', 'kSpark', 'spark', 'one', 150, 100), G('d4', 'kDeer', 'deer', 'sum', 1, 100), G('d5', 'kStorm', 'storm', 'one', 3, 120),
  G('e1', 'kArcSum', 'arc', 'sum', 60, 120), G('e2', 'kDry', 'dry', 'one', 30, 120), G('e3', 'kSaved', 'saved', 'sum', 1, 120), G('e4', 'kStar', 'star', 'sum', 15, 120), G('e5', 'kPlace', 'reach', 'top', 9, 150), G('f1', 'kChain', 'chain', 'one', 9, 150), G('f2', 'kHeart', 'heart', 'one', 40, 150), G('f3', 'kScenes', 'scenes', 'one', 10, 180),
  G('f4', 'kSkim', 'skim', 'one', 3, 120), G('f5', 'kPower', 'power', 'sum', 40, 180), G('g1', 'kScore', 'score', 'one', 60000, 200), G('g2', 'kNear', 'near', 'sum', 80, 200), G('g3', 'kBounce', 'bounce', 'sum', 10, 200), G('g4', 'kSpark', 'spark', 'one', 400, 250), G('g5', 'kKmSum', 'km', 'sum', 1500, 250), G('h1', 'kChain', 'chain', 'one', 12, 250),
  G('h2', 'kSaved', 'saved', 'sum', 8, 250), G('h3', 'kStorm', 'storm', 'one', 6, 300), G('h4', 'kScenes', 'scenes', 'one', 18, 350), G('h5', 'kScore', 'score', 'one', 200000, 500)
]
const SUMS = ['halo', 'heart', 'arc', 'clean', 'km', 'whale', 'deer', 'skim', 'power', 'draft', 'near', 'plat', 'bounce', 'saved', 'star', 'storm', 'spark', 'lamp', 'vault'], TOPS = ['reach', 'chain', 'score', 'km', 'high', 'scenes', 'spark']
/** the three that are open now */
export const open = (d) => GOALS.filter((g) => !d.done.includes(g.id)).slice(0, 3)
/** how far a goal is, with the numbers of the night that is running */
export const at = (g, d, now = {}) => { const a = now[g.of] || 0; return Math.min(g.n, g.how === 'sum' ? (d.sum[g.of] || 0) + a : g.how === 'top' ? Math.max(d.top[g.of] || 0, a) : a) }
export const words = (g, t, num) => t(g.n === 1 && ['kStorm', 'kBounce', 'kSaved', 'kVault'].includes(g.k) ? g.k + '1' : g.k, { n: num(g.n), p: g.k === 'kPlace' ? PLACES[g.n].name : '' })
/** the night is over: add it up, say which goals are done, what they pay and which tails open */
export const close = (d, now) => {
  const was = d.done.length, got = open(d).filter((g) => at(g, d, now) >= g.n); for (const k of SUMS) d.sum[k] = (d.sum[k] || 0) + (now[k] || 0); for (const k of TOPS) d.top[k] = Math.max(d.top[k] || 0, now[k] || 0)
  d.done.push(...got.map((g) => g.id)); return { got, pay: got.reduce((a, g) => a + g.pay, 0), tails: TAILS.filter((q) => q.at > was && q.at <= d.done.length) } }

// ---- snow crystals: three in every place: cross it, do what only this place has, make many points in one scene
export const SIGN = { reine: ['arc', 4], trollfjord: ['ship', 1], narvik: ['train', 1], senja: ['whale', 1], tromso: ['bridge', 1], lyngen: ['slide', 1], alta: ['lamp', 6], vidda: ['deer', 1], nordkapp: ['star', 5], svalbard: ['cave', 1] }
export const MARK = { reine: 2500, trollfjord: 3000, narvik: 3300, senja: 3500, tromso: 4000, lyngen: 4500, alta: 4800, vidda: 5000, nordkapp: 5500, svalbard: 6000 }
export const crystals = (d) => Object.values(d.crystals).reduce((a, q) => a + q.reduce((x, y) => x + (y ? 1 : 0), 0), 0)
/** what a night has found. passed, made: by place; signs: what happened where. Gives back the new ones: [place, which] */
export const find = (d, { passed, made, signs }) => { const fresh = []; for (const p of PLACES) { const q = d.crystals[p.id] || [0, 0, 0], [s, n] = SIGN[p.id], now = [passed.has(p.id), (signs[p.id + ':' + s] || 0) >= n, (made[p.id] || 0) >= MARK[p.id]]; now.forEach((v, i) => { if (v && !q[i]) { q[i] = 1; fresh.push([p.id, i]) } }); if (q.some(Boolean)) d.crystals[p.id] = q } return fresh }

// ---- the night of the day, and the days in a row
export const dayNight = (day) => { const n = +day.replace(/-/g, ''), r = Math.imul(n, 2654435761) >>> 0; return { seed: r, first: r % PLACES.length, goal: 4000 + (r >>> 8) % 9 * 1000 } }
export const GIFT = [40, 50, 60, 80, 100, 130, 200]
export const POWER_COST = [150, 300, 600, 1200, 2400]
