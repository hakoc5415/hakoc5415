// One evening for everything: the same sun, sky, street glow, haze and film curve in every shader.
import * as THREE from 'three';
export const LIGHT = {
  uSunDir: { value: new THREE.Vector3(-.28, .26, -.92).normalize() }, uSun: { value: new THREE.Color(5.2, 3.1, 1.5) },
  uSky: { value: new THREE.Color(.62, .72, .95) }, uGround: { value: new THREE.Color(.36, .26, .19) }, uFill: { value: new THREE.Color(1.05, .92, .86) },
  uEnv: { value: null }, uFogC: { value: new THREE.Color(.80, .50, .36) }, uFogK: { value: .0074 }, uExpo: { value: 1 },
};
export const ENV_GLSL = /* glsl */`
uniform sampler2D uEnv; uniform float uExpo; uniform vec3 uSunDir, uSun, uSky, uGround, uFill, uFogC; uniform float uFogK;
vec3 env(vec3 d, float lod) { vec3 e = textureLod(uEnv, vec2(atan(d.x, -d.z) * .1591549 + .5, asin(clamp(d.y, -1., 1.)) * .3183099 + .5), lod).rgb; return e * e * 16.; }
// filmic curve + display gamma, shared by every surface so the picture grades as one
vec3 film(vec3 x) { x *= uExpo * .62; x = clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); x = mix(x * 12.92, 1.055 * pow(x, vec3(1. / 2.4)) - .055, step(.0031308, x)); x = mix(x, x * x * (3. - 2. * x), .28); return clamp(mix(vec3(dot(x, vec3(.3, .59, .11))), x, 1.08), 0., 1.); }
vec3 haze(vec3 c, vec3 w) { float d = max(cameraPosition.z - w.z, 0.) + max(abs(w.x) - 13., 0.) * 1.6; float f = 1. - exp(-pow(d * uFogK, 2.1)); return mix(c, mix(uFogC, vec3(.50, .44, .58), smoothstep(6., 60., w.y)), clamp(f, 0., 1.)); }
`;
export const files = { done: 0, tell: null }; const got = (v) => { files.done++; files.tell?.(files.done); return v; };
/* global TEXT_ASSETS */
export async function bin(url) {   // some hosts only hand out text: ./build.sh text stores the models as base64
  const text = typeof TEXT_ASSETS !== 'undefined' && TEXT_ASSETS, r = await fetch(text ? url.replace('.bin', '.txt') : url); if (!r.ok) throw new Error(url); if (!text) return got(await r.arrayBuffer());
  const s = atob((await r.text()).trim()), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return got(u.buffer);
}
export async function loadTexture(url, srgb, opts = {}) {
  const img = new Image(); img.src = url; await img.decode(); got();
  const t = new THREE.Texture(img); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; Object.assign(t, opts); t.needsUpdate = true; return t;
}

