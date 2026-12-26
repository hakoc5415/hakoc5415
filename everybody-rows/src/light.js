// One evening for everything: the same sun, sky, street glow, haze and film curve in every shader.
import * as THREE from 'three'; import { aside, picture, grab } from './aside.js'; import { pack, able, strips, over } from './press.js';
export const LIGHT = {
  uSunDir: { value: new THREE.Vector3(-.28, .26, -.92).normalize() }, uSun: { value: new THREE.Color(5.2, 3.1, 1.5) },
  uSky: { value: new THREE.Color(.62, .72, .95) }, uGround: { value: new THREE.Color(.36, .26, .19) }, uFill: { value: new THREE.Color(1.05, .92, .86) },
  uEnv: { value: null }, uFogC: { value: new THREE.Color(.80, .50, .36) }, uFogK: { value: .0074 }, uExpo: { value: 1 }, uFogE: { value: 2.1 }, uFogSky: { value: 0 }, uEnvMax: { value: 16 }, uVeil: { value: 0 }, uVeilC: { value: new THREE.Color(.6, .65, .7) }, uDeck: { value: [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()] },
};
// things that ride on a ship: a number of tens added to their size says on which deck they stand
export const DECK_GLSL = /* glsl */`uniform mat4 uDeck[3]; mat4 deckOf(float size) { int i = int(size * .1 + .001) - 1; return i < 0 ? mat4(1.) : uDeck[i]; } float sizeOf(float s) { return s - floor(s * .1 + .001) * 10.; }`;
export const ENV_GLSL = /* glsl */`
uniform sampler2D uEnv; uniform float uExpo, uEnvMax, uFogK, uFogE, uFogSky, uVeil; uniform vec3 uVeilC, uSunDir, uSun, uSky, uGround, uFill, uFogC;
float p5(float x) { float y = x * x; return y * y * x; }
vec3 env(vec3 d, float lod) { vec3 e = textureLod(uEnv, vec2(atan(d.x, -d.z) * .1591549 + .5, .5 - asin(clamp(d.y, -1., 1.)) * .3183099), lod).rgb; return e * e * uEnvMax; }
// filmic curve + display gamma, shared by every surface so the picture grades as one
vec3 film(vec3 x) { x *= uExpo * .62; x = clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); x = mix(x * 12.92, 1.055 * pow(x, vec3(1. / 2.4)) - .055, step(.0031308, x)); x = mix(x, x * x * (3. - 2. * x), .28); return clamp(mix(vec3(dot(x, vec3(.3, .59, .11))), x, 1.08), 0., 1.); }
// distance. In the city a coloured evening haze; under an open sky everything fades into the very sky behind it
vec3 haze(vec3 c, vec3 w) {
  if (uFogSky > .5) { vec3 d = w - cameraPosition; float l = length(d); d /= l; float f = 1. - exp(-pow(l * uFogK, uFogE)); c = mix(c, env(normalize(vec3(d.x, max(d.y, 0.) * .6 + .015, d.z)), 2.5) * uFogC, clamp(f, 0., 1.)); return uVeil > .001 ? mix(c, uVeilC, 1. - exp(-pow(l * uVeil * .075, 1.4))) : c; }
  float d = max(cameraPosition.z - w.z, 0.) + max(abs(w.x) - 13., 0.) * 1.6; float f = 1. - exp(-pow(d * uFogK, uFogE)); return mix(c, mix(uFogC, vec3(.50, .44, .58), smoothstep(6., 60., w.y)), clamp(f, 0., 1.)); }
`;
export const files = { done: 0, tell: null }; const got = (v) => { files.done++; files.tell?.(files.done); return v; };
// The next place is made ready while you play. Whatever keeps the phone busy asks here first, and is let in between two ROs, one piece per picture
export const door = { ask: null }, breathe = () => door.ask ? door.ask() : new Promise((r) => setTimeout(r, 0));
/* global TEXT_ASSETS */
export async function bin(url, now = false) { const rest = now ? () => 0 : breathe;   // now: somebody is waiting for it, a few small pieces
    // some hosts only hand out text: ./build.sh text stores the models as base64
  const text = typeof TEXT_ASSETS !== 'undefined' && TEXT_ASSETS, r = await grab(text ? url.replace('.bin', '.txt') : url); if (!r.ok) throw new Error(url); if (!text) { const b = await r.arrayBuffer(); await rest(); return got(b); }
  const raw = await r.arrayBuffer(), far = await aside('text', { buf: raw }); if (far) { await rest(); return got(far[0]); }
  const s = (raw.byteLength ? new TextDecoder().decode(raw) : await (await fetch(url.replace('.bin', '.txt'))).text()).trim(); if (Uint8Array.fromBase64) { await rest(); return got(Uint8Array.fromBase64(s).buffer); }
  const u = new Uint8Array(Math.floor(s.length * 3 / 4) - (s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0)), N = 1 << 18; for (let i = 0, o = 0; i < s.length; i += N) { await rest(); const q = atob(s.slice(i, i + N)); for (let j = 0; j < q.length; j++) u[o++] = q.charCodeAt(j); } return got(u.buffer);
}
// plain: a picture that packing would change more than an eye forgives, or that is looked at point by point
export async function loadTexture(url, srgb, { plain = false, ...opts } = {}) {
  let img = await picture(url); if (!img) { img = new Image(); img.src = url; await img.decode(); } got();
  if (img.width * img.height >= 1 << 18 && (plain ? strips() && img.close && !opts.minFilter : able())) { const t = await pack({ plain, w: img.width, h: img.height, srgb: !!srgb, wrapS: opts.wrapS, wrapT: opts.wrapT, anisotropy: opts.anisotropy ?? 4, cut: !!img.close, put: over(img) }, breathe); if (t) { img.close?.(); return t; } }
  const t = new THREE.Texture(img); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; Object.assign(t, opts); t.needsUpdate = true; if (img.close) t.onUpdate = () => { img.close(); t.onUpdate = null; }; return t;
}

