// The figures themselves: whoever waves has two whole hands. (For a long time six of them had three fingers on the left one, and nobody had counted.)
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const A = new URL('../assets/', import.meta.url), BONES = readFileSync(new URL('../tools/blender/mh.py', import.meta.url), 'utf8').match(/^BONES = \[([\s\S]*?)\]/m)[1].match(/'(\w+)'/g).map((s) => s.slice(1, -1)), L = BONES.indexOf('handL'), R = BONES.indexOf('handR');
function hands(file, level) {
  const b = readFileSync(new URL(file, A)), n = b.readUInt32LE(0), info = JSON.parse(b.subarray(4, 4 + n)), l = (info.lods || info)[level], o = 4 + n, idx = new Uint16Array(b.buffer.slice(b.byteOffset + o + l.idx[0], b.byteOffset + o + l.idx[0] + l.idx[1] * 2)), si = b.subarray(o + l.si[0]), sw = b.subarray(o + l.sw[0]), of = (v) => { let k = 0; for (let i = 1; i < 4; i++) if (sw[v * 4 + i] > sw[v * 4 + k]) k = i; return si[v * 4 + k]; }, c = [0, 0];
  for (let i = 0; i < idx.length; i += 3) { const q = [of(idx[i]), of(idx[i + 1]), of(idx[i + 2])]; if (q.every((k) => k === L)) c[0]++; else if (q.every((k) => k === R)) c[1]++; } return c;
}
for (const k of ['cast/player', 'cast/mpw', 'cast/mpm', 'cast/viking', 'cast/king', 'cast/odin', 'lars', 'ingrid', 'bjorn']) test(`${k} has two whole hands`, () => { const [l, r] = hands(k + '.bin', 0); assert.ok(l > 90 && r > 90, `${l} and ${r}`); assert.ok(Math.abs(l - r) < .25 * Math.max(l, r), `left ${l}, right ${r}`); });
// Faces that move: every corner that moves points at a line of the table, and the table is as long as it says. Whoever comes in crowds has other faces too
for (const k of ['cast/player', 'cast/mpw', 'cast/mpm', 'cast/viking', 'cast/king', 'cast/odin', 'lars', 'ingrid', 'bjorn']) test(`${k} can blink, shout and close his hands`, () => {
  const b = readFileSync(new URL(k + '.bin', A)), n = b.readUInt32LE(0), info = JSON.parse(b.subarray(4, 4 + n)), l = (info.lods || info)[0], m = info.mo || info[0].move, o = 4 + n, id = new Uint16Array(b.buffer.slice(b.byteOffset + o + l.mo[0], b.byteOffset + o + l.mo[0] + l.mo[1] * 2)), T = new Int8Array(b.buffer.slice(b.byteOffset + o + m.at[0], b.byteOffset + o + m.at[0] + m.at[1]));
  assert.equal(m.at[1], (m.n * 4 + m.n1 * m.s) * 3); assert.equal(Math.max(...id.reduce((a, v) => { a[0] = Math.max(a[0], v); return a; }, [0])), m.n); assert.equal(m.s, /(king|odin)$/.test(k.slice(5)) && !k.includes("viking") ? 0 : 5); assert.ok(m.grip.L[0] > .3 && m.grip.R[0] < -.3);
  for (const [r, what] of [[0, 'RO and fists'], [1, 'blink'], [2, 'glad'], [3, 'sad']]) { let far = 0; for (let i = r * m.n * 3; i < (r + 1) * m.n * 3; i++) far = Math.max(far, Math.abs(T[i])); assert.ok(far > 12, `${what}: ${far}`); }
});
