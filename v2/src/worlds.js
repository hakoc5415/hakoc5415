import * as THREE from 'three';
import { paint, at, merge, flat, box, cyl, ball, cone, rng, NOISE } from './geo.js';
import { buildSky, buildSea } from './sky.js';
import { buildFans } from './fans.js';

const C = (h) => new THREE.Color(h);
const LEN = 240, FRONT = 20;

// Shared behaviour: wave slots that both water and crowds read.
function waves() {
  const s = [0, 1, 2, 3].map(() => ({ r: 999, a: 0 })); let i = 0;
  return {
    add(a) { s[i] = { r: 1, a }; i = (i + 1) % 4; },
    step(dt, speed, decay, out) { s.forEach((w, k) => { w.r += dt * speed; w.a *= Math.exp(-dt * decay); out[k].set(w.r, w.a); }); },
  };
}

// ---------------------------------------------------------------- fjord
function mountain(r, x, z, w, h, depth) {
  const g = cone(1, 1, 9 + Math.floor(r() * 3)); // unit cone, reshaped below
  const g2 = new THREE.ConeGeometry(1, 1, 10, 6), p = g2.attributes.position, seen = new Map(); g.dispose();
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join();
    if (!seen.has(key)) seen.set(key, [(r() - .5) * .34, (r() - .5) * .13, (r() - .5) * .34]);
    const j = seen.get(key), y = p.getY(i) + .5, k = y > .98 ? .3 : 1;
    p.setXYZ(i, p.getX(i) * (1.05 + .3 * (1 - y)) + j[0] * k, y + (y > .02 ? j[1] * k : 0), p.getZ(i) + j[2] * k);
  }
  g2.scale(w, h, depth); g2.rotateY(r() * .6 - .3); g2.translate(x, -.6, z);
  const snow = h * (.52 + r() * .14), lit = ['#2b6a70', '#24606a', '#317274'][Math.floor(r() * 3)], dark = ['#164a57', '#1a4f5a'][Math.floor(r() * 2)];
  return paint(g2, (px, py, pz) => {
    const jag = Math.sin(px * 1.3 + pz) * h * .055;
    if (py > snow + jag) return '#fff1de';
    if (py < h * .13) return '#2f7d5a';
    return (px - x) * Math.sign(x) < 0 ? lit : dark;
  });
}
function fjordShore() {
  const r = rng(21), parts = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const z = -i * (LEN / 13) - r() * 8;
      parts.push(mountain(r, s * (36 + r() * 6), z, 12 + r() * 4, 19 + r() * 17, 14 + r() * 6));
      if (i % 2 === 0) parts.push(mountain(r, s * (62 + r() * 14), z - 8, 24 + r() * 8, 40 + r() * 26, 24));
    }
    // shore shelf
    const shelf = new THREE.PlaneGeometry(18, LEN, 5, 60); shelf.rotateX(-Math.PI / 2); shelf.translate(0, 0, -LEN / 2);
    const p = shelf.attributes.position;
    for (let i = 0; i < p.count; i++) { const e = (p.getX(i) + 9) / 18, z = p.getZ(i), wrap = Math.min(1, -z / 6, (LEN + z) / 6); p.setXYZ(i, s * (11.5 + e * 18 + (e < .1 ? Math.sin(z * .37) * 1.1 * wrap : 0)), e < .1 ? -.5 : .35 + e * 3 + r() * .5 * wrap, z); }
    if (s < 0) { const ix = shelf.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; }
    parts.push(paint(shelf, (x, y) => (y < .5 ? '#c79a6b' : y < 1.6 ? '#3f9a62' : '#2f8257')));
    for (let i = 0; i < 95; i++) { // pines
      const x = s * (16.5 + r() * 9), z = -r() * LEN, h = 1.6 + r() * 1.9, y = .4 + (Math.abs(x) - 11.5) / 6;
      const c = r() < .5 ? '#1d5f4b' : '#23705a';
      parts.push(paint(at(cone(h * .33, h * .75, 6), x, y + h * .62, z), c), paint(at(cone(h * .24, h * .6, 6), x, y + h * 1.0, z), c));
    }
    for (let i = 0; i < 24; i++) { // boathouses on stilts
      const z = -6 - i * 9.6 - r() * 3, x = s * (12.4 + r() * 1.2), w = 2 + r() * .8, h = 1.5 + r() * .6, col = ['#cf2338', '#cf2338', '#e8a02f', '#fff0dc', '#b81c30'][Math.floor(r() * 5)];
      if (i % 4 === 3) continue;
      parts.push(paint(at(box(w, h, 2.7), x, .75 + h / 2, z), col));
      const roof = new THREE.CylinderGeometry(0.02, w * .82, 1.15, 4, 1); roof.rotateY(Math.PI / 4); roof.scale(1, 1, 1.28);
      parts.push(paint(at(roof, x, .75 + h + .52, z), '#233f57'));
      for (const dz of [-.7, .7]) parts.push(paint(at(box(.06, .55, .5), x - s * (w / 2 + .02), .85 + h / 2, z + dz), '#ffe08a'));
      parts.push(paint(at(box(.5, .6, .06), x, .85 + h / 2, z + 1.37), '#ffe08a'));
      for (const [dx, dz] of [[-.8, -1], [.8, -1], [-.8, 1], [.8, 1]]) parts.push(paint(at(cyl(.09, .09, 1.7, 5), x + dx, 0, z + dz), '#4a2a1c'));
    }
    for (const z of PIERS) { // piers where the supporters stand
      parts.push(paint(at(box(4.6, .2, 9), s * 10.6, .72, z), '#a5633a'));
      for (let k = -4; k <= 4; k += 2) parts.push(paint(at(cyl(.12, .12, 1.8, 5), s * 8.5, 0, z + k), '#4a2a1c'));
    }
  }
  return merge(parts);
}
const PIERS = [-14, -50, -86, -122, -158, -194, -226];

const DUSK = { top: C('#1f6f86'), mid: C('#ff8a5c'), low: C('#ffd79a'), sun: C('#fff4d2'), deep: C('#0f5a6b'), sea: C('#2f8b93'), fog: C('#ffbd86'), key: C('#ffe2bd'), sky: C('#ffc9a0'), ground: C('#3a7f8c'), sunY: .075 };
const NIGHT = { top: C('#0b1747'), mid: C('#1f3f86'), low: C('#4f9cb0'), sun: C('#d9fff0'), deep: C('#0a2a55'), sea: C('#17558a'), fog: C('#3b83a5'), key: C('#bfe9ff'), sky: C('#8fc6e8'), ground: C('#1d3f7a'), sunY: -.16 };

export function buildFjord() {
  const g = new THREE.Group(), sky = buildSky(), sea = buildSea(), shore = new THREE.Mesh(fjordShore(), flat()), shore2 = shore.clone();
  shore.frustumCulled = shore2.frustumCulled = false;
  const r = rng(8), spots = [];
  for (const s of [-1, 1]) for (const z of PIERS) for (let i = 0; i < 26; i++) spots.push([s * (9 + r() * 3.2), .82, z + (r() - .5) * 8.2]);
  const fans = buildFans(spots, { palette: ['#d01c34', '#d01c34', '#fff3df', '#17305e', '#d01c34', '#f6b437'], length: LEN, front: FRONT });
  const sun = new THREE.DirectionalLight('#fff', 2.3), hemi = new THREE.HemisphereLight('#fff', '#fff', 1.7);
  sun.position.set(-14, 16, 6);
  // gulls
  const gull = new THREE.InstancedMesh(paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -1, .35, .1, -.25, .05, .35, 0, 0, 0, .25, .05, .35, 1, .35, .1], 3)), '#fffaf0'), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 14);
  gull.frustumCulled = false; const o = new THREE.Object3D(), gs = [...Array(14)].map(() => [r(), r(), r(), r()]);
  g.add(sky.mesh, sea.mesh, shore, shore2, fans.mesh, sun, sun.target, hemi, gull);
  const wv = waves(), mix = (k, t, n) => t.copy(DUSK[k]).lerp(NIGHT[k], n);
  let push = 0;
  return {
    group: g, surface: 0, fog: new THREE.Fog('#fff', 34, 175), waves: wv,
    hit(a) { wv.add(a); push = 1; },
    update(t, dt, { scroll, turn, roar }) {
      push = Math.max(0, push - dt * 1.8);
      const S = sky.u, W = sea.u, F = fans.u;
      mix('top', S.uTop.value, turn); mix('mid', S.uMid.value, turn); mix('low', S.uLow.value, turn); mix('sun', S.uSunC.value, turn);
      S.uSunY.value = DUSK.sunY + (NIGHT.sunY - DUSK.sunY) * turn; S.uT.value = t; S.uStars.value = turn; S.uCloud.value = 1 - turn * .8;
      S.uAurora.value = turn * (.4 + .75 * roar);
      mix('deep', W.uDeep.value, turn); mix('sea', W.uMid.value, turn); mix('low', W.uLow.value, turn); mix('sun', W.uSunC.value, turn);
      W.uT.value = t; W.uScroll.value = scroll * 1.0; W.uAurora.value = S.uAurora.value; W.uPush.value = push; W.uGlint.value = 1 - turn * .72;
      wv.step(dt, 7.5, 1.7, W.uWave.value);
      F.uWave.value.forEach((v, i) => v.copy(W.uWave.value[i]).multiply({ x: 2.2, y: .9 }));
      mix('fog', this.fog.color, turn); F.uFog.value.copy(this.fog.color); F.uFogR.value.set(34, 175);
      mix('key', sun.color, turn); mix('sky', hemi.color, turn); mix('ground', hemi.groundColor, turn);
      sun.intensity = 2.5 - turn * .9; hemi.intensity = 1.75 - turn * .15;
      F.uLight.value.copy(sun.color).multiplyScalar(1.05 - turn * .2); F.uShade.value.copy(hemi.groundColor).multiplyScalar(1.3); F.uSun.value.copy(sun.position).normalize();
      F.uT.value = t; F.uScroll.value = scroll; F.uArms.value = .35 + roar * .65; F.uHop.value = .3 + roar * .7;
      const s = scroll % LEN; shore.position.z = s + FRONT; shore2.position.z = s + FRONT - LEN;
      for (let i = 0; i < 14; i++) {
        const [a, b, c, d] = gs[i], ph = t * (.25 + a * .2) + b * 6.3;
        o.position.set((a - .5) * 34 + Math.sin(ph) * 5, 8 + c * 9 + Math.sin(ph * 2) * .6, -18 - d * 55 + Math.cos(ph) * 5);
        o.rotation.set(0, -ph, Math.sin(ph) * .25); o.scale.set(.75, .75 * Math.sin(t * (5 + a * 3) + b * 9) * 1.5, .75); o.updateMatrix(); gull.setMatrixAt(i, o.matrix);
      }
      gull.instanceMatrix.needsUpdate = true;
    },
  };
}

// -------------------------------------------------------------- stadium
export function buildStadium() {
  const g = new THREE.Group(), sky = buildSky(), r = rng(5);
  const RX = 33, RZ = 62, CZ = -34; // bowl
  sky.u.uTop.value.set('#0a1440'); sky.u.uMid.value.set('#1d2f7a'); sky.u.uLow.value.set('#7d3a7c'); sky.u.uSunC.value.set('#7d3a7c'); sky.u.uSunY.value = -1; sky.u.uCloud.value = 0; sky.u.uStars.value = 1;

  // the sea: supporters shoulder to shoulder across the whole pitch
  const spots = [];
  const back = [], PAL = ['#d6162f', '#d6162f', '#d6162f', '#d6162f', '#b80f26', '#fff3df', '#1c3a86'];
  const fill = (to, len, half) => { for (let z = 0; z < len; z++) for (let x = -half; x <= half; x++) if (r() > .05) to.push([x + (r() - .5) * .5, 0, -z + (r() - .5) * .5]); };
  fill(spots, 32, 17); fill(back, 54, 25);
  const fans = buildFans(spots, { palette: PAL, length: 32, front: 12 }), farFans = buildFans(back, { palette: PAL, length: 54, front: -20, far: true });
  fans.u.uCarry.value = 1;
  for (const k of Object.keys(fans.u)) if (k !== 'uLen' && k !== 'uFront') farFans.u[k] = farFans.mesh.material.uniforms[k] = fans.u[k];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 180), new THREE.MeshBasicMaterial({ color: '#3a0714' })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, .15, CZ);

  // stands: tiers of points with a wave shader
  const ring = (k, a) => [Math.cos(a) * RX * k, CZ + Math.sin(a) * RZ * k];
  const tiers = [], P = [], K = [];
  const N = 60;
  for (const [k0, k1, y0, y1, col] of [[1, 1.3, 1.2, 10, '#1b2a63'], [1.32, 1.66, 12.5, 26, '#16224f']]) {
    const v = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832, [x0, z0] = ring(k0, a), [x1, z1] = ring(k0, b), [x2, z2] = ring(k1, a), [x3, z3] = ring(k1, b);
      v.push(x0, y0, z0, x1, y0, z1, x3, y1, z3, x0, y0, z0, x3, y1, z3, x2, y1, z2);
      v.push(x0, y0 - 2.2, z0, x1, y0 - 2.2, z1, x1, y0, z1, x0, y0 - 2.2, z0, x1, y0, z1, x0, y0, z0);
    }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    tiers.push(paint(tg, (x, y) => (y < y0 - .5 ? '#d01c34' : col)));
    for (let row = 0; row < 17; row++) for (let i = 0; i < 250; i++) {
      const a = ((i + (row % 2) * .5) / 250) * 6.2832 + (r() - .5) * .008; if (r() < .04) continue;
      const e = (row + .5) / 17, [x, z] = ring(k0 + (k1 - k0) * e, a); if (z > 22) continue;
      P.push(x, y0 + (y1 - y0) * e + .75, z);
      // sectors hold up cards: a Nordic cross across the far end
      const far = a > 3.95 && a < 5.48, u = (a - 3.95) / 1.53, v2 = (row + (k0 > 1.1 ? 17 : 0)) / 34;
      const du = Math.abs(u - .4), dv = Math.abs(v2 - .5);
      let c = r() < .62 ? '#d6162f' : r() < .6 ? '#fff3df' : '#24459c';
      if (far) c = du < .035 || dv < .06 ? '#1c3a9c' : du < .075 || dv < .13 ? '#ffffff' : '#e0142f';
      const cc = C(c); K.push(cc.r, cc.g, cc.b);
    }
  }
  // roof ring and lamps
  { const v = []; for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832, [x0, z0] = ring(1.3, a), [x1, z1] = ring(1.3, b), [x2, z2] = ring(1.78, a), [x3, z3] = ring(1.78, b); v.push(x0, 34, z0, x3, 30, z3, x1, 34, z1, x0, 34, z0, x2, 30, z2, x3, 30, z3); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); tiers.push(paint(tg, '#2a3f8f')); }
  const bowl = new THREE.Mesh(merge(tiers), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  const pu = { uT: { value: 0 }, uWave: fans.u.uWave, uPx: { value: 1 }, uRoar: { value: 0 } };
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms: pu, vertexColors: true,
    vertexShader: `uniform float uT,uPx,uRoar;uniform vec2 uWave[4];varying vec3 vC;${NOISE}
void main(){vec3 p=position;float n=h21(p.xz),d=length(p.xz),w=0.;for(int i=0;i<4;i++){float e=(d-uWave[i].x*1.0)/7.;w+=uWave[i].y*exp(-e*e);}
 p.y+=abs(sin(uT*(3.+n*2.)+n*40.))*(.12+.3*uRoar)+w*1.1;
 float tw=step(.985,h21(vec2(n*77.,floor(uT*6.+n*9.))));
 vC=color*(.62+.25*n+min(w,1.)*.55)+tw*uRoar*vec3(1.2);
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=uPx*(1.05+tw*.8)/-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vC;void main(){vec2 q=gl_PointCoord-.5;if(dot(q,q)>.25)discard;gl_FragColor=vec4(vC,1.);
#include <colorspace_fragment>
}`,
  }));
  pts.frustumCulled = bowl.frustumCulled = false;

  // floodlight beams
  const bu = { uT: { value: 0 }, uOn: { value: .5 } }, beams = [], lamps = [];
  for (let i = 0; i < 12; i++) {
    const a = 3.35 + (i / 11) * 2.73, [x, z] = ring(1.36, a), top = new THREE.Vector3(x, 33, z), to = new THREE.Vector3(x * .12, 2, CZ + (z - CZ) * .2 + 16);
    const h = top.distanceTo(to), c = new THREE.CylinderGeometry(.5, 5.5, h, 10, 1, true); c.translate(0, -h / 2, 0);
    const uv = c.attributes.uv; const m = new THREE.Matrix4().compose(top, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), to.clone().sub(top).normalize()), new THREE.Vector3(1, 1, 1));
    c.applyMatrix4(m); c.setAttribute('uv', uv); beams.push(c.toNonIndexed());
    for (let k = -2; k <= 2; k++) { const l = ball(.55, 0); l.translate(x + k * 1.3 * -Math.sin(a), 33, z + k * 1.3 * Math.cos(a)); lamps.push(paint(l, '#fffbe8')); }
  }
  const beam = new THREE.Mesh(merge(beams), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: bu,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uOn;varying vec2 vU;void main(){gl_FragColor=vec4(vec3(.75,.85,1.)*pow(vU.y,2.2)*.17*uOn,1.);}',
  }));
  beam.frustumCulled = false;
  const lamp = new THREE.Mesh(merge(lamps), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); lamp.frustumCulled = false;

  // big screen at the far end
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const cx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Group(); screen.position.set(0, 31, CZ - RZ * 1.32);
  screen.add(new THREE.Mesh(box(37, 19.5, 1.4), new THREE.MeshBasicMaterial({ color: '#0a1029' })));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(35, 17.5), new THREE.MeshBasicMaterial({ map: tex, fog: false })); face.position.z = .8; screen.add(face);
  let shown = '';
  const show = (text, hot) => {
    if (shown === text + hot) return; shown = text + hot;
    cx.fillStyle = hot ? '#e0142f' : '#13245c'; cx.fillRect(0, 0, 512, 256);
    cx.fillStyle = hot ? '#fff' : '#ffd36b'; cx.font = `900 ${text.length > 4 ? 120 : 210}px Archivo, Arial Black, sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(text, 256, 140); tex.needsUpdate = true;
  };
  const sun = new THREE.DirectionalLight('#fff4e4', 2.6), hemi = new THREE.HemisphereLight('#c9d8ff', '#7a2036', 1.9); sun.position.set(6, 18, 9);
  g.add(sky.mesh, floor, fans.mesh, farFans.mesh, bowl, pts, beam, lamp, screen, sun, sun.target, hemi);
  const wv = waves(); let flash = 0, combo = 0;
  return {
    group: g, surface: 1.95, fog: new THREE.Fog('#5a1f4e', 60, 230), waves: wv, combo(n) { combo = n; },
    hit(a) { wv.add(a); flash = 1; },
    setPx(px) { pu.uPx.value = px; },
    update(t, dt, { scroll, roar, turn }) {
      flash = Math.max(0, flash - dt * 2.4);
      const F = fans.u; wv.step(dt, 24, 1.05, F.uWave.value);
      F.uT.value = t; F.uScroll.value = scroll * .55; F.uArms.value = .2 + turn * .2 + roar * .6; F.uHop.value = turn * .5 + roar * .5;
      F.uFog.value.set('#4a1238'); F.uFogR.value.set(20, 92); F.uSun.value.set(.3, .8, .5).normalize(); F.uLight.value.set('#fff0e0').multiplyScalar(1.12); F.uShade.value.set('#6a3a78');
      pu.uT.value = t; pu.uRoar.value = roar; sky.u.uT.value = t; sky.u.uAurora.value = roar * .35;
      bu.uOn.value = .35 + turn * .25 + roar * .5 + flash * .55;
      if (flash > .35) show('RO!', true); else show(combo >= 5 ? '×' + combo : '· · ·', false);
    },
  };
}
