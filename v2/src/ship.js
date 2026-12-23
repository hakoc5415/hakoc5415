import * as THREE from 'three';
import { paint, at, merge, flat, box, cyl, ball, cone, dome, rng } from './geo.js';

const RED = '#d01c34', WHITE = '#fff3df', NAVY = '#17305e', GOLD = '#f6b437', WOOD = '#8a4526', DARK = '#4a2015', STEEL = '#c9d3d8';
const LEN = 5.4, BEAM = 1.5;
const widthAt = (u) => BEAM * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.5)), 0.72);
const liftAt = (u) => (u < 0 ? 2.1 : 1.15) * Math.pow(Math.abs(u), 4.2);

function hull() {
  const prof = [[0, -.6], [.5, -.5], [.82, -.2], [.95, .1], [1, .42], [1.03, .72]];
  const cols = [DARK, WOOD, DARK, RED, WHITE];
  const S = 30, parts = [];
  for (let j = 0; j < prof.length - 1; j++) {
    const v = [];
    const pt = (i, k, s) => { const u = -1 + (2 * i) / S; return [s * widthAt(u) * prof[k][0], prof[k][1] + liftAt(u), u * LEN]; };
    for (const s of [1, -1]) for (let i = 0; i < S; i++) {
      const a = pt(i, j, s), b = pt(i + 1, j, s), c = pt(i + 1, j + 1, s), d = pt(i, j + 1, s);
      if (s > 0) v.push(...a, ...c, ...b, ...a, ...d, ...c); else v.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    parts.push(paint(g, cols[j]));
  }
  // deck planks
  for (let i = 0; i < 15; i++) {
    const u = -.84 + i * .12, w = widthAt(u) * 1.8;
    parts.push(paint(at(box(w, .06, .58), 0, .12 + liftAt(u) * .8, u * LEN), i % 2 ? '#a65a32' : '#934c2a'));
  }
  // shields along the rail
  for (const s of [1, -1]) for (let i = 0; i < 8; i++) {
    const u = -.62 + i * .17, x = s * (widthAt(u) + .07), y = .62 + liftAt(u), c = [RED, WHITE, NAVY, GOLD][i % 4];
    parts.push(paint(at(cyl(.36, .36, .07, 14), x, y, u * LEN, 0, 0, Math.PI / 2), c));
    parts.push(paint(at(cyl(.24, .24, .09, 14), x, y, u * LEN, 0, 0, Math.PI / 2), i % 4 === 1 ? RED : WHITE));
    parts.push(paint(at(ball(.1, 1), x + s * .05, y, u * LEN), GOLD));
  }
  // benches
  for (const z of ROWS) parts.push(paint(at(box(2.5, .12, .34), 0, .4, z), DARK));
  // dragon neck
  const neck = new THREE.CatmullRomCurve3([[0, 1.7, -4.75], [0, 2.8, -5.7], [0, 3.9, -5.95], [0, 4.6, -5.75], [0, 4.95, -6.05]].map((p) => new THREE.Vector3(...p)));
  parts.push(paint(new THREE.TubeGeometry(neck, 14, .27, 7), WOOD));
  for (let i = 0; i < 9; i++) {
    const p = neck.getPoint(.15 + i * .09);
    parts.push(paint(at(cone(.13, .5, 4), 0, p.y + .1, p.z + .36, 1.1, 0, 0), RED));
  }
  const H = [0, 5.02, -6.3];
  parts.push(paint(at(ball(.44, 1), ...H, 0, 0, 0, [.85, .85, 1.1]), WOOD));
  parts.push(paint(at(box(.42, .24, .85), 0, H[1] + .02, H[2] - .62, .06), WOOD));
  parts.push(paint(at(box(.36, .13, .7), 0, H[1] - .27, H[2] - .5, .36), DARK));
  parts.push(paint(at(box(.3, .06, .6), 0, H[1] - .16, H[2] - .55, .2), RED));
  for (const s of [1, -1]) {
    parts.push(paint(at(ball(.12, 1), s * .3, H[1] + .16, H[2] - .28), GOLD));
    parts.push(paint(at(ball(.06, 1), s * .38, H[1] + .17, H[2] - .33), '#1a0d0a'));
    parts.push(paint(at(cone(.12, .75, 5), s * .3, H[1] + .5, H[2] + .3, .75, 0, -s * .3), GOLD));
    for (let i = 0; i < 3; i++) parts.push(paint(at(cone(.045, .16, 4), s * .17, H[1] - .13, H[2] - .55 - i * .17, Math.PI), WHITE));
  }
  return merge(parts);
}

export const ROWS = [-2.9, -1.45, 0, 1.45];
const HAIR = ['#e8a23a', '#c4552b', '#f1d08a', '#6b3a22', '#d9d2c4', '#b8421f', '#f0b95b', '#3a2a24'];
const SHIRT = [RED, NAVY, RED, WHITE, RED, RED, NAVY, RED];

function helmet(c) {
  const p = [paint(at(dome(.34), 0, .1, 0), c), paint(at(cyl(.355, .355, .08, 10), 0, .12, 0), GOLD)];
  for (const s of [1, -1]) {
    p.push(paint(at(cone(.1, .3, 6), s * .4, .3, 0, 0, 0, -s * 1.05), WHITE));
    p.push(paint(at(cone(.075, .34, 6), s * .56, .5, 0, 0, 0, -s * .1), WHITE));
  }
  return p;
}
function head(i) {
  const skin = ['#f6c3a0', '#eab08a', '#f9cfb0', '#c98a5e'][i % 4], hair = HAIR[i];
  const p = [paint(ball(.31, 1), skin), ...helmet(i % 3 === 1 ? RED : i % 3 === 2 ? NAVY : STEEL)];
  for (const s of [1, -1]) p.push(paint(at(ball(.045, 0), s * .115, .03, .29), '#1b1414'));
  p.push(paint(at(ball(.06, 0), 0, -.05, .32), skin));
  if (i % 4 === 2) { // braids
    for (const s of [1, -1]) p.push(paint(at(cyl(.08, .05, .62, 6), s * .29, -.3, .08), hair), paint(at(cyl(.07, .07, .07, 6), s * .29, -.55, .08), RED));
  } else {
    p.push(paint(at(ball(.27, 1), 0, -.2, .1, 0, 0, 0, [1, .8, .85]), hair), paint(at(cone(.2, .42, 6), 0, -.42, .16, Math.PI), hair));
  }
  return merge(p);
}
function torso(i) {
  const c = SHIRT[i], stripe = c === WHITE ? RED : WHITE;
  return merge([
    paint(at(cyl(.3, .36, .72, 8), 0, .36, 0), (x, y) => (Math.floor(y * 6.5) % 2 === 1 ? stripe : c)),
    paint(at(cyl(.29, .29, .16, 9), 0, .75, 0), c === RED ? NAVY : RED),
    paint(at(box(.17, .42, .07), .1, .5, .33), c === RED ? NAVY : RED),
    ...[1, -1].flatMap((s) => [
      paint(at(cyl(.095, .085, .66, 6), s * .31, .52, .29, 1.35, 0, 0), c),
      paint(at(ball(.1, 0), s * .29, .45, .62), '#f0b892'),
      paint(at(cyl(.12, .1, .7, 6), s * .17, .02, .36, 1.45, 0, 0), '#33251f'),
    ]),
  ]);
}
function oar(side) {
  // pivot = rail; the blade reaches outboard along +x
  const g = merge([
    paint(at(cyl(.05, .05, 3.5, 6), .75, 0, 0, 0, 0, Math.PI / 2), '#e9b77c'),
    paint(at(box(.95, .05, .36), 2.7, 0, 0), WHITE),
    paint(at(box(.32, .06, .37), 2.86, 0, 0), RED),
  ]);
  if (side < 0) g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI));
  return g;
}

function backPrint() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 200;
  const x = c.getContext('2d');
  x.fillStyle = WHITE; x.font = '900 130px Archivo, Arial Black, sans-serif'; x.textAlign = 'center'; x.fillText('RO!', 128, 150);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildShip() {
  const mat = flat({ side: THREE.DoubleSide }), root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  body.add(new THREE.Mesh(hull(), mat));
  const r = rng(4);

  // rowers sit facing the stern, so the player looks straight at the crew
  const rowers = [];
  ROWS.forEach((z, row) => [-1, 1].forEach((s) => {
    const i = row * 2 + (s > 0 ? 1 : 0), g = new THREE.Group(), lean = new THREE.Group();
    g.position.set(s * .72, .46, z); g.add(lean);
    lean.add(new THREE.Mesh(torso(i), mat));
    const hd = new THREE.Mesh(head(i), mat); hd.position.y = 1.08; lean.add(hd);
    const pivot = new THREE.Group(); pivot.position.set(s * (widthAt(z / LEN) + .02), .88 + liftAt(z / LEN), z + .3);
    pivot.rotation.order = 'YZX';
    pivot.add(new THREE.Mesh(oar(s), mat));
    body.add(g, pivot);
    rowers.push({ s, z, g, lean, hd, pivot, up: 1, lag: r() * .03, wob: r() * 6 });
  }));

  // the drummer is the player
  const you = new THREE.Group(); you.position.set(0, .2, 3.75);
  you.add(new THREE.Mesh(merge([
    paint(at(cyl(.34, .42, .95, 9), 0, 1.0, 0), RED),
    paint(at(cyl(.4, .43, .14, 9), 0, .6, 0), DARK),
    paint(at(cyl(.33, .33, .16, 9), 0, 1.5, 0), NAVY),
    paint(at(cyl(.15, .15, .6, 7), -.18, .3, 0), '#33251f'), paint(at(cyl(.15, .15, .6, 7), .18, .3, 0), '#33251f'),
  ]), mat));
  const print = new THREE.Mesh(new THREE.PlaneGeometry(.8, .62), new THREE.MeshBasicMaterial({ map: backPrint(), transparent: true }));
  print.position.set(0, 1.08, .43); you.add(print);
  const yh = new THREE.Mesh(head(0), mat); yh.position.y = 1.86; yh.rotation.y = Math.PI; you.add(yh);
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group(); a.position.set(s * .38, 1.36, 0);
    a.add(new THREE.Mesh(merge([
      paint(at(cyl(.12, .1, .62, 7), 0, .31, 0), RED), paint(at(ball(.12, 1), 0, .66, 0), '#f6c3a0'),
      paint(at(cyl(.035, .035, .7, 5), 0, .72, -.3, 1.2, 0, 0), '#e9b77c'), paint(at(ball(.12, 1), 0, .86, -.64), WHITE),
    ]), mat));
    you.add(a); return a;
  });
  body.add(you);
  const drum = new THREE.Mesh(merge([
    paint(at(cyl(.56, .42, .72, 14), 0, 0, 0), (x, y, z) => (Math.floor((Math.atan2(z, x) + 4) * 2.2) % 2 ? RED : NAVY)),
    paint(at(cyl(.585, .585, .09, 14), 0, .35, 0), GOLD), paint(at(cyl(.52, .52, .1, 14), 0, .37, 0), WHITE),
  ]), mat);
  drum.position.set(0, .78, 2.75); body.add(drum);

  // sail: only up on the title screen, lowered when rowing starts
  const rig = new THREE.Group(); body.add(rig);
  rig.add(new THREE.Mesh(merge([paint(at(cyl(.1, .15, 8.2, 7), 0, 4.2, -.7), DARK), paint(at(cyl(.09, .09, 6.2, 6), 0, 7.5, -.8, 0, 0, Math.PI / 2), DARK), paint(at(ball(.2, 1), 0, 8.4, -.7), GOLD)]), mat));
  const sg = paint(new THREE.PlaneGeometry(5.8, 4.9, 14, 10), (x) => (Math.floor((x + 2.9) / .8286) % 2 ? WHITE : RED)), sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) { const u = sp.getX(i) / 2.9, v = sp.getY(i) / 2.45; sp.setXYZ(i, sp.getX(i) * (1 - .07 * (1 - v)), sp.getY(i) - 2.45, -1.05 * (1 - u * u) * (1 - v * v * .8)); }
  sg.computeVertexNormals();
  const sail = new THREE.Mesh(sg, mat);
  sail.position.set(0, 7.45, -.85); rig.add(sail);

  // torches on the prow, lit when the crew is on a streak
  const flameMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uOn: { value: 0 } },
    vertexShader: `varying float vY;uniform float uT,uOn;void main(){vec3 p=position;vY=p.y;float k=p.y*p.y;p.xz*=uOn;p.y*=uOn*(1.+.25*sin(uT*17.));p.x+=k*.18*sin(uT*13.+p.y*4.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying float vY;void main(){gl_FragColor=vec4(mix(vec3(1.,.78,.3),vec3(1.,.2,.06),vY),1.-vY*.75);}`,
  });
  const fg = new THREE.ConeGeometry(.24, 1, 7, 4); fg.translate(0, .5, 0);
  for (const s of [-1, 1]) for (const z of [-4.1, 4.2]) {
    const y = .72 + liftAt(z / LEN), x = s * (widthAt(z / LEN) + .05);
    body.add(new THREE.Mesh(paint(at(cyl(.17, .07, .5, 7), x, y + .2, z), DARK), mat));
    const f = new THREE.Mesh(fg, flameMat); f.position.set(x, y + .42, z); body.add(f);
  }

  let stroke = 9, beatDrum = 9, shout = 0, held = false, fire = 0;
  return {
    root, rig,
    stroke(hold) { stroke = 0; beatDrum = 0; shout = 1; held = hold; },
    letGo() { held = false; },
    // sailUp 0..1, crew = rowers still in rhythm, roar 0..1 = streak heat
    update(t, dt, { sailUp, crew, roar, beat }) {
      stroke += dt; beatDrum += dt; shout = Math.max(0, shout - dt * (held ? .5 : 3));
      rig.visible = sailUp > .02;
      rig.scale.y = Math.max(.02, sailUp);
      sail.scale.set(1, 1, 1 + .07 * Math.sin(t * 1.7));
      const PULL = held ? 1.1 : .2;
      for (let i = 0; i < 8; i++) {
        const w = rowers[i], active = i < crew;
        w.up += ((active ? 1 : 0) - w.up) * Math.min(1, dt * 6);
        const s = Math.max(0, stroke - w.lag);
        let k, wet;
        if (s < PULL || held) { const u = Math.min(1, s / PULL); k = 1 - (1 - u) * (1 - u); wet = 1; } else { const u = Math.min(1, (s - PULL) / .26); k = 1 - u * u * (3 - 2 * u); wet = 0; }
        const ready = Math.sin(beat * Math.PI * 2) * .03;
        // k: 0 = at the catch (leaning to the stern), 1 = end of the pull
        w.lean.rotation.x = (.36 - .78 * k + ready) * w.up + (1 - w.up) * (.5 + .06 * Math.sin(t * 2 + w.wob));
        w.lean.rotation.z = (1 - w.up) * -.25 * w.s;
        w.hd.rotation.x = (-.3 + .5 * k - shout * .3) * w.up + (1 - w.up) * .55;
        w.hd.scale.setScalar(1 + shout * .1 * w.up);
        w.pivot.rotation.y = w.s * (.42 - .84 * k) * w.up;
        w.pivot.rotation.z = w.s * -(.1 + .22 * wet) * w.up + (1 - w.up) * w.s * .5;
      }
      const hit = Math.max(0, 1 - beatDrum / .16);
      arms.forEach((a, n) => { a.rotation.x = -.35 - 1.35 * (held ? 1 : hit) - .12 * Math.sin(beat * 6.283 + n); a.rotation.z = (n ? 1 : -1) * -(.5 - .3 * hit); });
      yh.rotation.x = .12 * hit; drum.scale.set(1 + hit * .07, 1 - hit * .12, 1 + hit * .07);
      fire += (roar - fire) * Math.min(1, dt * 3);
      flameMat.uniforms.uT.value = t; flameMat.uniforms.uOn.value = fire * 1.7;
    },
  };
}
