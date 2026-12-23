// Small helpers for flat-shaded, vertex-coloured, merged geometry.
// Merging is the performance plan: a whole fjord is one draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Bake a colour (or a colour per triangle centre) into a geometry.
export function paint(geo, color, extra) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    c.set(typeof color === 'function' ? color(x, y, z) : color);
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  for (const [name, v] of Object.entries(extra || {})) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n).fill(v), 1));
  g.computeVertexNormals();
  return g;
}
export const at = (geo, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
  return geo.applyMatrix4(m);
};
export const merge = (list) => mergeGeometries(list, false);
export const flat = (opts) => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...opts });

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, s = 7) => new THREE.CylinderGeometry(a, b, h, s);
export const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
export const cone = (r, h, s = 6) => new THREE.ConeGeometry(r, h, s);
export const dome = (r, s = 9) => new THREE.SphereGeometry(r, s, 4, 0, Math.PI * 2, 0, Math.PI / 2);

export const NOISE = /* glsl */`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
