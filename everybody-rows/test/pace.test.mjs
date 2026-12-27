import test from 'node:test'; import assert from 'node:assert/strict'; import { Pace } from '../src/pace.js';
const play = (hz, secs, need = 5) => { const p = new Pace(), T = 1000 / hz, shown = []; let pend = 0; for (let t = 0; t < secs * 1000; t += T) { pend += T; if (p.beat(T)) { shown.push(pend); pend = 0; } } return { p, last: shown.slice(-100) }; };
test('a screen of 60 is drawn at every beat', () => { const { p, last } = play(60, 10); assert.equal(p.skip, false); assert.ok(last.every((g) => Math.abs(g - 16.67) < .1)); });
test('a screen of 90 is drawn at every beat', () => { assert.equal(play(90, 10).p.skip, false); });
test('a screen of 120 is drawn at an even 60', () => { const { p, last } = play(120, 10); assert.ok(p.skip); assert.ok(last.every((g) => Math.abs(g - 16.67) < .1)); });
test('there is nothing in it that could make the picture coarser', () => { const p = new Pace(); assert.equal(p.scale, undefined); assert.equal(p.feed, undefined); });
// the speed of the screen changes while one plays
const change = (list) => { const p = new Pace(), out = []; let pend = 0; for (const [hz, secs, need = 0] of list) { const T = 1000 / hz; for (let t = 0; t < secs * 1000; t += T) { const g = T + (need && t % (T * 5) < T ? need : 0); pend += g; if (p.beat(g)) { out.push(pend); pend = 0; } } out.push(null); } const parts = [[]]; for (const g of out) if (g === null) parts.push([]); else parts[parts.length - 1].push(g); return { p, parts }; };
test('a finger makes the screen twice as fast: soon it is an even 60 again', () => { const { p, parts } = change([[60, 4], [120, 3]]); assert.ok(p.skip); assert.ok(parts[1].slice(24).every((g) => Math.abs(g - 16.67) < .1)); });
test('and when it slows down again, no picture is left out for long', () => { const { p, parts } = change([[120, 4], [60, 4]]); assert.equal(p.skip, false); assert.ok(parts[1].slice(-100).every((g) => Math.abs(g - 16.67) < .1)); });
test('a busy phone is not taken for a slow screen', () => { assert.ok(change([[120, 3], [120, 5, 14]]).p.skip); });
