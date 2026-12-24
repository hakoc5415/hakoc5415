import test from 'node:test'; import assert from 'node:assert/strict'; import { top, table, would, Page, Scores } from '../src/scores.js';
const R = (id, name, land, best) => ({ id, name, land, best });
test('people and countries are put in order, equal scores share a place', () => {
  const t = table([R('a', 'Ola', 'NO', 500), R('b', 'Kari', 'NO', 900), R('c', 'Ece', 'TR', 900), R('d', 'Ali', 'TR', 100), R('e', 'Bosse', 'SE', 1200)], R('d', 'Ali', 'TR', 400));
  assert.deepEqual(t.people.map((p) => [p.name, p.best, p.n]), [['Bosse', 1200, 1], ['Ece', 900, 2], ['Kari', 900, 2], ['Ola', 500, 4], ['Ali', 400, 5]]); assert.deepEqual(t.lands.map((l) => [l.land, l.best, l.count, l.n]), [['NO', 1400, 2, 1], ['TR', 1300, 2, 2], ['SE', 1200, 1, 3]]); assert.equal(t.own.home, 2); assert.equal(t.lands[1].me, true); assert.equal(would(t.people, 950), 2);
});
test('rows that are not proper rows are left out', () => {
  const t = table([R('a', '<img src=x>', 'NO', 5), R('b', 'Ola', 'XX', 5), R('c', 'Ola', 'NO', '5'), R('d', 'Ola', 'NO', NaN), R('e', 'Ola', 'NO', 1e12), R('f', 'Ola', 'NO', -4), R('g', 'x'.repeat(40), 'NO', 4), null, {}, R('h', 'Ola', 'NO', 7.9)]); assert.deepEqual(t.people.map((p) => [p.id, p.best]), [['h', 7]]); assert.equal(t.own, undefined);
});
test('the best journey counts wherever it began', () => { assert.equal(top({ best: 5, bests: [0, 9, 2] }), 9); assert.equal(top({}), 0); assert.equal(top({ best: 3, bests: [null, undefined] }), 3); });
const fake = (docs = new Map(), log = []) => { const snap = (id) => ({ id, exists: docs.has(id), data: () => docs.get(id), metadata: { fromCache: false } }), all = async () => ({ docs: [...docs.keys()].map(snap) }); return { docs, log, use: async (n) => n === 'db' ? { doc: (p) => { const id = p.split('/')[1]; return { get: async () => snap(id), set: async (d) => { log.push(id); docs.set(id, structuredClone(d)); } }; }, collection: () => ({ get: all, orderBy: () => ({ limit: () => ({ get: all }) }) }) } : { id: async () => 'u1' } }; };
test('the page keeps one paper per visitor and writes only what is new', async () => {
  const c = fake(new Map([['u2', { rows: { ece: { name: 'Ece', land: 'TR', best: 700 } }, top: 700 }]])), p = await Page.open(c), me = { name: 'Håkon', land: 'NO' }; await Promise.all([p.put(me, 100), p.put(me, 300), p.put(me, 200)]); assert.deepEqual(c.docs.get('u1'), { rows: { hakon: { name: 'Håkon', land: 'NO', best: 300 } }, top: 300 }); assert.equal(c.log.length, 2); await p.put({ ...me, land: 'SE' }, 300); assert.equal(c.docs.get('u1').rows.hakon.land, 'SE');
  await p.put({ name: 'Bror', land: 'NO' }, 50); const t = table(await p.rows(), { id: p.id(me), name: 'Håkon', land: 'SE', best: 300 }); assert.deepEqual(t.people.map((q) => q.name), ['Ece', 'Håkon', 'Bror']); assert.equal(t.own.n, 2); await p.drop(me); assert.deepEqual(Object.keys(c.docs.get('u1').rows), ['bror']); assert.equal(await Page.open({ use: async () => null }), null); assert.equal(await Page.open(undefined), null);
});
test('without a shared table the players of this device are shown', async () => {
  const players = { me: { id: 'ola', name: 'Ola', land: 'NO' }, driver: { people: { ola: { id: 'ola', name: 'Ola', land: 'NO' }, ece: { id: 'ece', name: 'Ece', land: 'TR' }, new: { id: 'new', name: 'New one', land: 'TR' } } } }, saves = { ola: { best: 10 }, ece: { best: 5, bests: [0, 80] } }, s = new Scores(players, { d: { best: 40 }, read: (id) => saves[id] || null }, Promise.resolve(null)), t = await s.pull(); assert.equal(t.shared, false); assert.deepEqual(t.people.map((p) => [p.name, p.best]), [['Ece', 80], ['Ola', 40]]); assert.equal(t.own.n, 2); assert.deepEqual(t.lands.map((l) => l.land), ['TR', 'NO']);
});
test('a score that cannot be saved is not passed off as saved', async () => {
  const players = { me: { id: 'ola', name: 'Ola', land: 'NO' }, driver: { people: {} } }, page = { shared: true, id: () => 'u1/ola', put: async () => { throw new Error('denied'); }, rows: async () => [] }, s = new Scores(players, { d: { best: 40 }, read: () => null }, Promise.resolve(page)); await s.found; await s.push(); const t = await s.pull(); assert.equal(t.refused, true); assert.equal(t.own.n, 1);
});
