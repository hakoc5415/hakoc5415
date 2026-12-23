// The beat, drawn in the world: bars of light travel over the surface and are
// pulled under by the oars exactly on the beat.
import * as THREE from 'three';
import { paint, at, merge, ball, cyl, cone } from './geo.js';

export const SPEED = 12.5, HALF = 3.35;
const MAX = 26;

export function buildTrack() {
  const g = new THREE.Group();
  const quad = new THREE.PlaneGeometry(1, 1); quad.rotateX(-Math.PI / 2);
  const mk = (frag, extra, n) => {
    const ig = new THREE.InstancedBufferGeometry(); ig.index = quad.index; ig.setAttribute('position', quad.attributes.position); ig.setAttribute('uv', quad.attributes.uv);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); ig.setAttribute('iA', a); ig.setAttribute('iB', b); ig.instanceCount = 0;
    const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, ...extra },
      vertexShader: 'attribute vec4 iA,iB;varying vec2 vU;varying vec4 vB;varying float vL;void main(){vU=uv;vB=iB;vL=iA.w;vec3 p=vec3(position.x*iA.z,0.,position.z*iA.w);p.x+=iA.x;p.z+=iA.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: `uniform float uT;varying vec2 vU;varying vec4 vB;varying float vL;void main(){${frag}
#include <colorspace_fragment>
}`,
    }));
    m.frustumCulled = false; m.renderOrder = 3; g.add(m);
    return { m, a, b, ig, n: 0, put(x, z, w, l, r, gg, bb, al) { if (this.n >= n) return; a.setXYZW(this.n, x, z, w, l); b.setXYZW(this.n, r, gg, bb, al); this.n++; }, flush() { ig.instanceCount = this.n; a.needsUpdate = b.needsUpdate = true; this.n = 0; } };
  };
  const ribbons = mk('float e=abs(vU.x-.5)*2.;float ch=fract((vU.y*vL)*.55-abs(vU.x-.5)*1.6+uT*1.3);float a=(.58+.3*step(.6,ch))*step(e,1.);a+=smoothstep(.93,.95,e);gl_FragColor=vec4(vB.rgb,min(1.,a)*vB.a);', {}, 12);
  const bars = mk('float y=abs(vU.y-.5)*2.,x=abs(vU.x-.5)*2.;float body=1.-smoothstep(.42,.47,y);float rim=1.-smoothstep(.6,.66,y);float shine=1.-smoothstep(.1,.16,abs(y-.0));float glow=pow(max(0.,1.-y),1.4)*.55;vec3 c=mix(vec3(.004,.02,.07),vB.rgb,body);c=mix(c,vec3(1.,.96,.82),shine*body*.85);gl_FragColor=vec4(c,max(rim,glow*step(rim,.5)*.6)*vB.a);', {}, MAX);
  // floats at both ends of each bar read well at a distance
  const buoyGeo = merge([paint(at(cyl(.3, .3, .16, 12), 0, .12, 0), '#fff3df'), paint(at(cyl(.2, .2, .2, 12), 0, .13, 0), '#d01c34'), paint(at(ball(.09, 0), 0, .25, 0), '#f6b437')]);
  const buoys = new THREE.InstancedMesh(buoyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), MAX * 2); buoys.frustumCulled = false; g.add(buoys);
  // the target: where the oars bite
  const tu = { uHit: { value: 0 }, uHold: { value: 0 } };
  const target = new THREE.Mesh(quad.clone(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: tu, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uHit,uHold;varying vec2 vU;void main(){float x=abs(vU.x-.5)*2.,y=abs(vU.y-.5)*2.;
 float edge=smoothstep(.62,.7,y)*(1.-smoothstep(.9,.98,y));float side=smoothstep(.945,.955,x);float f=max(edge,side*step(y,.95));
 float a=f*(.85+.15*uHit)+(.14+.55*uHit+.25*uHold)*step(y,.8);gl_FragColor=vec4(mix(vec3(1.),vec3(1.,.72,.22),uHit*.6),a);
#include <colorspace_fragment>
}`,
  }));
  target.scale.set(HALF * 2 + .5, 1, .95); target.renderOrder = 2; target.frustumCulled = false; g.add(target);
  const o = new THREE.Object3D(), red = [1, .1, .16], ice = [.72, .9, 1], gold = [1, .5, .02];
  let flash = 0;
  return {
    group: g, flash() { flash = 1; },
    update(t, dt, notes, now, alpha, holding, onRed) {
      const long = onRed ? ice : red;
      flash = Math.max(0, flash - dt * 5);
      tu.uHit.value = flash; tu.uHold.value = holding ? 1 : 0; target.visible = alpha > .01; g.visible = alpha > .01;
      let nb = 0;
      const buoy = (z, s) => { for (const x of [-HALF, HALF]) { o.position.set(x, .06 + Math.sin(t * 4 + z) * .05, z); o.rotation.y = t; o.scale.setScalar(s); o.updateMatrix(); if (nb < MAX * 2) buoys.setMatrixAt(nb++, o.matrix); } };
      for (const n of notes) {
        const z = (now - n.t) * SPEED, tail = z - n.d * SPEED;
        if (tail > 9 || z < -62) continue;
        if (n.state === 'hit' || n.state === 'dropped') continue;
        const near = Math.min(1, (62 + z) / 16) * alpha, gone = n.state === 'miss' ? Math.max(0, 1 - z / 7) * .35 : 1;
        if (n.d) {
          const head = n.state === 'hold' ? 0 : z;
          if (head > tail) ribbons.put(0, (head + tail) / 2, HALF * 2, head - tail, ...long, near * gone * (n.state === 'hold' ? 1 : .8));
          bars.put(0, tail, HALF * 2, .8, ...long, near * gone);
        }
        if (n.state !== 'hold') { bars.put(0, z, HALF * 2, 1.9, ...(n.d ? long : gold), near * gone); buoy(z, near * gone * 1.35); }
      }
      bars.flush(); ribbons.flush(); ribbons.m.material.uniforms.uT.value = t; buoys.count = nb; buoys.instanceMatrix.needsUpdate = true;
    },
  };
}

// One pool of droplets / confetti, reused for everything.
export function buildSpray() {
  const N = 260, m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.11, 0), new THREE.MeshBasicMaterial({ fog: false }), N), o = new THREE.Object3D(), P = [];
  m.frustumCulled = false; const c = new THREE.Color();
  for (let i = 0; i < N; i++) { P.push({ l: 0 }); m.setColorAt(i, c.set('#fff')); }
  let i = 0;
  return {
    mesh: m,
    burst(x, y, z, n, { vx = 0, vy = 5, spread = 2, life = .7, size = 1, colors = ['#ffffff'], g = 14, drag = 0 }) {
      for (let k = 0; k < n; k++) {
        const p = P[i]; Object.assign(p, { x: x + (Math.random() - .5) * .7, y, z: z + (Math.random() - .5) * 1.2, vx: vx + (Math.random() - .5) * spread, vy: vy * (.45 + Math.random() * .75), vz: 2 + (Math.random() - .5) * spread, l: life * (.6 + Math.random() * .6), s: size * (.6 + Math.random() * .8), g, drag, r: Math.random() * 6 });
        p.L = p.l; m.setColorAt(i, c.set(colors[(Math.random() * colors.length) | 0])); i = (i + 1) % N;
      }
      m.instanceColor.needsUpdate = true;
    },
    update(dt) {
      for (let k = 0; k < N; k++) {
        const p = P[k];
        if (p.l > 0) { p.l -= dt; const f = Math.exp(-p.drag * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; o.position.set(p.x, p.y, p.z); o.rotation.set(p.r + p.l * 7, p.l * 5, 0); const s = p.s * Math.min(1, p.l / p.L * 2.5); o.scale.set(s, s * (p.drag ? .25 : 1), s); } else o.scale.setScalar(0);
        o.updateMatrix(); m.setMatrixAt(k, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
