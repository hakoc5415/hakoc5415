// What the fox paints: a thin sheet at its tail that climbs, unfolds and becomes the northern lights.
import * as T from 'three'; import { mat, add, U, RIB } from './glsl.js'
const FOLD = /* glsl */`
  vec3 fold(float s,float d){ float a=smoothstep(1.,55.,d), b=a*(1.+d*.013); float t=uTime; float z=(sin(s*.083+t*.21)*3.7+sin(s*.187-t*.29+1.7)*2.1)*b+sin(s*.43+t*.8)*.75*smoothstep(1.,24.,d); float x=(cos(s*.083+t*.21+.9)*3.2+cos(s*.187-t*.29+2.9)*2.3)*b*.9; return vec3(x,0.,z); }
  float tall(float s,float d){ float f=smoothstep(4.,60.,d); return mix(1.,.50+.55*n1(s*.06+3.)+.45*n1(s*.31+uTime*.12),f); }`
export function ribbon() {
  const data = new Uint16Array(RIB * 4), h = T.DataUtils.toHalfFloat, tex = new T.DataTexture(data, RIB, 1, T.RGBAFormat, T.HalfFloatType); tex.wrapS = T.RepeatWrapping; tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true; U.uRib.value = tex
  const sheet = (N, M) => { const pos = new Float32Array(N * M * 3), ix = []; let k = 0; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { pos[k++] = (i / (N - 1)) ** 1.6 * 430; pos[k++] = (j / (M - 1)) ** 1.5; pos[k++] = 0 } for (let i = 0; i < N - 1; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; ix.push(a, b, a + 1, a + 1, b, b + 1) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(ix); return g }
  const make = (soft) => { const m = new T.Mesh(sheet(soft ? 150 : 560, soft ? 5 : 7), mat({ ...add, side: T.DoubleSide, defines: soft ? { SOFT: 1 } : {}, vertexShader: FOLD + /* glsl */`varying vec2 vQ; varying vec3 vP; varying vec4 vR; varying float vD;
      void main(){ float d=position.x, s=uFox.x-3.4-d; vec4 r=rib(min(s,uFox.x-.6)); float v=position.y;
        #ifdef SOFT
          float H=rHigh(d)*1.5+2.; float y=r.x+rRise(d)-H*.34+v*H*1.35;
        #else
          float H=rHigh(d)*tall(s,d); float y=r.x+rRise(d)+v*H+sin(s*.12+uTime*.4)*.8*smoothstep(4.,40.,d);
        #endif
        vec3 f=fold(s,d); vP=vec3(s+f.x,y,rBack(d)+f.z+v*H*.12); vQ=vec2(s,v); vR=r; vD=d; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: /* glsl */`varying vec2 vQ; varying vec3 vP; varying vec4 vR; varying float vD;
      void main(){ float s=vQ.x,v=vQ.y; float far=smoothstep(3.,45.,vD); vec3 o;
        #ifdef SOFT
          float a=pow(max(sin(PI*pow(v,.62)),0.),2.2)*rFade(vD)*vR.y*(.5+.5*n1(s*.09+uTime*.1)); o=mix(uA1,uA1+uA2*.3,v)*a*.13;
        #else
          vec3 n=normalize(cross(dFdx(vP),dFdy(vP))); float ed=clamp(.55/max(abs(dot(n,normalize(vP-uEye))),.11),.55,4.6);
          float r1=n1(s*.95+uTime*.42), r2=n1(s*3.1-uTime*.7+v*.6), r3=n1(s*.23-uTime*.11); float ray=mix(1.,.12+1.55*r1*r1*(.45+.9*r2)+.55*r3*r3,far); ray*=mix(1.,.78+.44*n1(s*8.5+v),smoothstep(2.,20.,vD)*exp(-vD*.007));
          float lo=smoothstep(0.,mix(.46,.16,smoothstep(0.,50.,vD)),v); lo*=lo; float up=exp(-v*mix(1.9,3.7-1.7*r1,far))*(1.-smoothstep(.55,1.,v)); float nr=exp(-vD*.045); ray=mix(ray,(.30+1.25*pow(n1(v*7.+s*.03+n1(s*.12)*2.),2.)+.5*n1(v*19.-s*.05)),nr*.85); float a=lo*up*ray*vR.y*rFade(vD)*mix(ed,1.,nr)*1.05*(1.-nr*.35);
          vec3 c=mix(uA1*.55+uA2*.75,uA1,smoothstep(.03,.20,v)); c=mix(c,uA2*.55+uA3*.55,smoothstep(.30,.85,v)*far*.9); c=mix(c,vec3(.72,1.,.86),exp(-vD*.16)*.5+.28*smoothstep(.5,1.6,a)); o=c*a;
        #endif
        o*=exp(-length(vP-uEye)*uHaze*.4); gl_FragColor=vec4(1.-exp(-pow(max(o,0.),vec3(.66))*1.05),1.); }` })); m.frustumCulled = false; m.renderOrder = soft ? 19 : 20; return m }
  const g = new T.Group(); g.add(make(true), make(false)); let last = null
  return { mesh: g, copy: () => data.slice(), swap(d) { const was = data.slice(); data.set(d); tex.needsUpdate = true; return was }, put(x, y, light, extra = 0) { const a = Math.floor(x); if (last === null || a - last > RIB || a < last) last = a - 1; for (let i = last + 1; i <= a; i++) { const o = ((i % RIB) + RIB) % RIB * 4; data[o] = h(y); data[o + 1] = h(light); data[o + 2] = h(extra); data[o + 3] = h(0) } if (a > last) { last = a; tex.needsUpdate = true } }, clear(x, y) { for (let i = 0; i < RIB; i++) { data[i * 4] = h(y); data[i * 4 + 1] = 0 } last = Math.floor(x); tex.needsUpdate = true } }
}
