import test from 'node:test'; import assert from 'node:assert/strict'; import { Pace } from '../src/pace.js';
const play = (hz, secs, need = 5) => { const p = new Pace(), T = 1000 / hz, shown = []; let pend = 0; for (let t = 0; t < secs * 1000; t += T) { pend += T; if (p.beat(T)) { shown.push(pend); pend = 0; } } return { p, last: shown.slice(-100) }; };
test('a screen of 60 is drawn at every beat', () => { const { p, last } = play(60, 10); assert.equal(p.skip, false); assert.ok(last.every((g) => Math.abs(g - 16.67) < .1)); });
test('a screen of 90 is drawn at every beat', () => { assert.equal(play(90, 10).p.skip, false); });
test('a screen of 120 is drawn at an even 60', () => { const { p, last } = play(120, 10); assert.ok(p.skip); assert.ok(last.every((g) => Math.abs(g - 16.67) < .1)); });
test('there is nothing in it that could make the picture coarser', () => { const p = new Pace(); assert.equal(p.scale, undefined); assert.equal(p.feed, undefined); });
