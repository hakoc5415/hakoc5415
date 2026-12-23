import test from 'node:test';
import assert from 'node:assert/strict';
import { Judge, MAX_SCORE, CREW } from '../src/judge.js';
import { SONGS } from '../src/song.js';

const play = (song, offset) => {
  const j = new Judge(song.notes);
  for (const n of song.notes) {
    j.tick(n.t + offset);
    if (offset !== null) j.press(n.t + offset);
    if (n.d) j.tick(n.t + n.d);
  }
  return j;
};
for (const song of Object.values(SONGS)) {
  test(`${song.id}: notes are ordered, playable and inside the song`, () => {
    for (let i = 1; i < song.notes.length; i++) {
      const p = song.notes[i - 1];
      assert.ok(song.notes[i].t - (p.t + p.d) > 0.2, `note ${i} too close`);
    }
    const last = song.notes.at(-1);
    assert.ok(last.t + last.d < song.end);
  });
  test(`${song.id}: a perfect run is worth exactly the maximum`, () => {
    const j = play(song, 0);
    assert.equal(j.score, MAX_SCORE);
    assert.equal(j.count.miss, 0);
  });
  test(`${song.id}: a steady 80 ms delay is learned by auto-calibration`, () => {
    const j = play(song, 0.08);
    assert.equal(j.count.miss, 0);
    assert.ok(j.count.perfect > j.count.good * 5);
  });
  test(`${song.id}: not playing loses the crew and scores zero`, () => {
    const j = new Judge(song.notes);
    j.tick(song.end);
    assert.equal(j.score, 0);
    assert.ok(j.failed);
  });
}
test('a miss drops one rower, four clean strokes bring it back', () => {
  const j = new Judge([0, 1, 2, 3, 4, 5].map((t) => ({ t: t + 1, d: 0 })));
  j.tick(1.5); assert.equal(j.crew, CREW - 1); assert.equal(j.combo, 0);
  for (const t of [2, 3, 4, 5]) j.press(t);
  assert.equal(j.crew, CREW);
});
test('releasing a long stroke early pays only part of it', () => {
  const j = new Judge([{ t: 1, d: 2 }]);
  j.press(1); assert.equal(j.release(2).kind, 'dropped');
  assert.ok(j.score > 0 && j.score < MAX_SCORE);
});
test('tapping between beats is free', () => {
  const j = new Judge([{ t: 1, d: 0 }]);
  assert.equal(j.press(0.5).kind, 'stray'); assert.equal(j.crew, CREW);
});
