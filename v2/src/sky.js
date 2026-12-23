import * as THREE from 'three';
import { NOISE } from './geo.js';

// Poster-style sky: flat bands, a hard-edged sun, and curtains of northern
// lights that come up with the crew's streak.
export function buildSky() {
  const u = {
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() },
    uSunY: { value: .07 }, uAurora: { value: 0 }, uStars: { value: 0 }, uT: { value: 0 }, uCloud: { value: 1 },
  };
  const m = new THREE.Mesh(new THREE.SphereGeometry(420, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: /* glsl */`uniform vec3 uTop,uMid,uLow,uSunC;uniform float uSunY,uAurora,uStars,uT,uCloud;varying vec3 vP;${NOISE}
void main(){
 vec3 d=normalize(vP);float h=d.y;
 vec3 c=mix(uLow,uMid,smoothstep(0.,.24,h));c=mix(c,uTop,smoothstep(.16,.62,h));
 float r=length(vec2(d.x,(h-uSunY)))/ .085; float ahead=step(d.z,0.),day=clamp((uCloud-.2)/.8,0.,1.);
 c=mix(c,uSunC,ahead*day*.34*(1.-smoothstep(1.,2.1,r)));
 c=mix(c,uSunC,ahead*day*.22*(1.-smoothstep(3.2,3.24,r)));
 c=mix(c,uSunC*1.12,ahead*(1.-smoothstep(.97,1.,r)));
 float a=atan(d.x,-d.z);
 float cl=vn(vec2(a*5.+uT*.01,h*42.))*.65+vn(vec2(a*11.-uT*.012,h*70.))*.35;
 float band=smoothstep(.03,.12,h)*(1.-smoothstep(.2,.42,h));
 c=mix(c,mix(uSunC,uLow,.45),uCloud*band*smoothstep(.56,.6,cl)*.75);
 vec2 g=vec2(a*70.,h*70.);float st=h21(floor(g));vec2 q=fract(g)-.5;
 c+=uStars*step(.955,st)*(1.-smoothstep(.02,.16,length(q)))*smoothstep(.08,.3,h)*(.6+.4*sin(uT*2.+st*90.));
 float au=0.;vec3 ac=vec3(0.);
 for(int i=0;i<3;i++){float fi=float(i);
  float y0=.09+fi*.075+.035*sin(a*2.6+uT*.22+fi*2.)+.025*sin(a*7.-uT*.35+fi);
  float k=smoothstep(0.,.018,h-y0)*exp(-(h-y0)*(7.5-fi));
  k*=.45+.55*vn(vec2(a*26.+fi*9.+uT*.25,fi));
  ac+=k*mix(vec3(.05,1.,.5),vec3(.45,.12,.95),clamp((h-y0)*3.6+fi*.14,0.,1.));}
 c+=ac*uAurora;
 gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false; m.renderOrder = -10;
  return { mesh: m, u };
}

export function buildSea() {
  const u = {
    uDeep: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() },
    uT: { value: 0 }, uScroll: { value: 0 }, uAurora: { value: 0 }, uPush: { value: 0 }, uGlint: { value: 1 },
    uWave: { value: [0, 0, 0, 0].map(() => new THREE.Vector2(999, 0)) },
  };
  const g = new THREE.PlaneGeometry(260, 330, 60, 110); g.rotateX(-Math.PI / 2); g.translate(0, 0, -140);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */`uniform float uT,uScroll;varying vec3 vW;varying float vD,vH;
void main(){vec3 p=position;float z=p.z-uScroll;
 vH=sin(p.x*.32+uT*.9)*.5+sin(z*.28+uT*.6)*.5+sin((p.x+z)*.15-uT*.7)*.6;p.y+=vH*.13;
 vW=p;vec4 mv=modelViewMatrix*vec4(p,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: /* glsl */`uniform vec3 uDeep,uMid,uLow,uSunC;uniform float uT,uScroll,uAurora,uPush,uGlint;uniform vec2 uWave[4];varying vec3 vW;varying float vD,vH;${NOISE}
void main(){
 vec2 q=vec2(vW.x,vW.z-uScroll);
 vec3 c=mix(uDeep,uMid,smoothstep(8.,60.,vD));c=mix(c,uLow,smoothstep(45.,170.,vD));
 float fade=1.-smoothstep(25.,95.,vD);
 float n=vn(q*vec2(.7,2.1)+vec2(uT*.25,0.))*.6+vn(q*vec2(1.7,4.6)-vec2(uT*.3,0.))*.4;
 c=mix(c,uDeep*.62,fade*(1.-smoothstep(.36,.52,n))*.55);
 c=mix(c,mix(uMid,uLow,.55),fade*smoothstep(.63,.67,n)*.5);
 // path of the sun
 float w=1.5+vD*.075,col=exp(-pow(vW.x/w,2.));
 float gl=vn(vec2(q.x*1.1,q.y*3.)+uT*.35)*.55+vn(vec2(q.x*2.6,q.y*6.2)-uT*.5)*.45;
 float far=smoothstep(30.,150.,vD);
 c=mix(c,uSunC,uGlint*col*mix(smoothstep(.57,.61,gl)*smoothstep(9.,34.,vD),.75,far)*.95);
 c+=uAurora*vec3(.02,.42,.24)*(.35+.65*smoothstep(.45,.75,n))*exp(-pow((vW.x-6.*sin(vW.z*.04))/16.,2.))*smoothstep(4.,40.,vD);
 // wake and bow wave
 float z=vW.z,ax=abs(vW.x),edge=1.5+max(0.,z+4.6)*.27;
 float trail=step(-5.4,z)*exp(-pow((ax-edge)/(.22+max(0.,z+5.)*.05),2.));
 float foam=trail*smoothstep(.44,.5,vn(q*vec2(2.6,2.)+uT))*(1.-smoothstep(5.,11.,z));
 float r=length(vec2(vW.x,z*.8));
 for(int i=0;i<4;i++){float e=(r-uWave[i].x)/.34;foam+=uWave[i].y*exp(-e*e)*.9*(1.-smoothstep(4.,10.,r))*smoothstep(.44,.5,vn(q*2.4));}
 c=mix(c,vec3(1.,.97,.9),clamp(foam*(.55+uPush*.6),0.,.95));
 gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  return { mesh: m, u };
}
