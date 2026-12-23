// Thousands of supporters in one draw call. All movement happens in the vertex
// shader (jumping, raised arms, the wave that runs out from every drum hit).
import * as THREE from 'three';
import { paint, at, merge, rng } from './geo.js';

// Close-up figure (about 70 triangles) and a distant one (18): the far half of
// the stadium is never seen well enough to justify more.
function person(far) {
  const tube = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n, 1, true), Z = { aArm: 0 };
  if (far) return merge([
    paint(at(tube(.2, .28, .8, 3), 0, .6, 0), '#fff', { aPart: 0, ...Z }),
    paint(at(new THREE.ConeGeometry(.24, .5, 4, 1, true), 0, 1.2, 0), '#fff', { aPart: 2, ...Z }),
    ...[1, -1].map((s) => paint(at(new THREE.PlaneGeometry(.15, .55), s * .27, .68, 0), '#fff', { aPart: 0, aArm: s })),
    ...[1, -1].map((s) => paint(at(new THREE.PlaneGeometry(.15, .55), s * .27, .68, 0, 0, Math.PI), '#fff', { aPart: 0, aArm: s })),
  ]);
  const p = [
    paint(at(tube(.19, .27, .76, 5), 0, .58, 0), '#fff', { aPart: 0, ...Z }),
    paint(at(tube(.13, .23, .14, 5), 0, 1.0, 0), '#fff', { aPart: 3, ...Z }),
    paint(at(new THREE.OctahedronGeometry(.23, 0), 0, 1.16, 0, 0, .4), '#fff', { aPart: 1, ...Z }),
    paint(at(new THREE.ConeGeometry(.25, .22, 6, 1, true), 0, 1.33, 0), '#fff', { aPart: 2, ...Z }),
  ];
  for (const s of [1, -1]) p.push(
    paint(at(tube(.075, .065, .42, 4), s * .27, .74, 0), '#fff', { aPart: 0, aArm: s }),
    paint(at(new THREE.OctahedronGeometry(.1, 0), s * .27, .48, 0), '#fff', { aPart: 1, aArm: s }));
  return merge(p);
}

export function buildFans(spots, { palette, length, front, far }) {
  const src = person(far), g = new THREE.InstancedBufferGeometry(), r = rng(11), n = spots.length;
  for (const k of ['position', 'normal', 'aPart', 'aArm']) g.setAttribute(k, src.attributes[k]);
  const pos = new Float32Array(n * 4), col = new Float32Array(n * 3), c = new THREE.Color();
  spots.forEach((s, i) => { pos.set([s[0], s[1], s[2], r()], i * 4); c.set(palette[Math.floor(r() * palette.length)]).toArray(col, i * 3); });
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(pos, 4));
  g.setAttribute('iCol', new THREE.InstancedBufferAttribute(col, 3));
  g.instanceCount = n;
  const u = {
    uT: { value: 0 }, uScroll: { value: 0 }, uArms: { value: 0 }, uHop: { value: 0 }, uLen: { value: length }, uFront: { value: front },
    uWave: { value: [0, 0, 0, 0].map(() => new THREE.Vector2(999, 0)) }, uCarry: { value: 0 },
    uFog: { value: new THREE.Color() }, uFogR: { value: new THREE.Vector2(30, 150) }, uSun: { value: new THREE.Vector3(0, 1, 0) },
    uLight: { value: new THREE.Color('#fff') }, uShade: { value: new THREE.Color('#557') },
  };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */`
attribute float aPart,aArm;attribute vec4 iPos;attribute vec3 iCol;
uniform float uT,uScroll,uArms,uHop,uLen,uFront,uCarry;uniform vec2 uWave[4];uniform vec3 uSun,uLight,uShade;
varying vec3 vC;varying float vD;
void main(){
 vec3 o=iPos.xyz;o.z=mod(o.z+uScroll,uLen)-uLen+uFront;
 float ph=iPos.w,near=uCarry*(1.-smoothstep(1.6,3.6,abs(o.x)+max(0.,abs(o.z)-4.8)));
 float d=length(vec2(o.x,o.z)),w=0.;
 for(int i=0;i<4;i++){float e=(d-uWave[i].x)/2.6;w+=uWave[i].y*exp(-e*e);}
 w=min(w,1.3);
 float up=clamp(max(near,max(uArms*(.55+.45*sin(uT*5.+ph*30.)),w*1.2)),0.,1.);
 vec3 p=position,n=normal;
 if(aArm!=0.){float a=-aArm*(.25+2.55*up),c=cos(-a),s=sin(-a);vec2 q=p.xy-vec2(aArm*.24,.93);p.xy=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+vec2(aArm*.24,.93);n.xy=vec2(c*n.x-s*n.y,s*n.x+c*n.y);}
 float sway=.12*sin(uT*2.4+ph*6.+o.x*.3);
 p.x+=sway*p.y*(1.-near);
 p.y+=uHop*abs(sin(uT*4.+ph*6.28))*.28*(1.-near)+w*.6*(1.-near);
 p*=.92+.18*ph;
 vec3 wp=(modelMatrix*vec4(p+o,1.)).xyz;
 vec3 skin=ph<.4?vec3(.94,.68,.5):ph<.8?vec3(.96,.76,.6):vec3(.6,.36,.22);
 float hq=fract(ph*7.);
 vec3 hat=hq<.4?vec3(.82,.05,.1):hq<.65?vec3(1.,.93,.83):hq<.85?vec3(.05,.1,.28):vec3(.95,.6,.1);
 vec3 base=aPart<.5?iCol:aPart<1.5?skin:aPart<2.5?hat:vec3(1.,.93,.83)*(ph<.5?1.:.35);
 float lane=uCarry*(1.-smoothstep(3.3,4.1,abs(o.x)))*(1.-smoothstep(-4.,2.,o.z));
 vC=base*mix(1.,.3,lane)*mix(uShade,uLight,.5+.5*dot(normalize(n),uSun))*(.55+.45*smoothstep(.1,1.,position.y));
 vec4 mv=viewMatrix*vec4(wp,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: /* glsl */`uniform vec3 uFog;uniform vec2 uFogR;varying vec3 vC;varying float vD;
void main(){gl_FragColor=vec4(mix(vC,uFog,smoothstep(uFogR.x,uFogR.y,vD)),1.);
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  return { mesh: m, u };
}
