// Water: a mirror that is never still. Sky, mountains and the ribbon are found again in it.
import * as T from 'three'; import { mat, img, U } from './glsl.js'
export async function sea(base = './') {
  const wave = await img(base + 'sea/wave.webp', { aniso: 4 }); const g = new T.PlaneGeometry(1, 1, 1, 1); g.rotateX(-Math.PI / 2)
  const rd = new T.DataTexture(new Float32Array(1024), 1024, 1, T.RedFormat, T.FloatType); rd.minFilter = rd.magFilter = T.NearestFilter; const rx = { value: new T.Vector2(0, 1638.4) }
  const m = new T.Mesh(g, mat({ uniforms: { uWave: { value: wave }, uRid: { value: rd }, uRx: rx, uIce: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: /* glsl */`uniform sampler2D uWave,uRid; uniform vec2 uRx; varying vec3 vP;
      float ridge(float x){ float i=clamp((x-uRx.x)/uRx.y,0.,1.)*1023.; int a=int(i); return mix(texelFetch(uRid,ivec2(a,0),0).r,texelFetch(uRid,ivec2(min(a+1,1023),0),0).r,fract(i)); }
      void main(){ vec3 v=vP-uEye; float l=length(v); v/=l; vec2 p=vP.xz; vec2 w=(texture2D(uWave,p*.045+uTime*vec2(.011,.006)).rg+texture2D(uWave,p*.017-uTime*vec2(.004,.007)).rg+texture2D(uWave,p*.16+uTime*vec2(-.02,.03)).rg*.6-1.3); float near=exp(-l*.006); w*=.16*mix(.16,1.,near);
        vec3 n=normalize(vec3(w.x,1.,w.y)); vec3 r=reflect(v,n); r.y=abs(r.y)+.002; float f=.02+.98*pow(1.-clamp(dot(n,-v),0.,1.),5.); f=mix(f,1.,.05);
        vec3 c=sky(r); vec2 u=vec2(atan(r.x,-r.z)/3.6+.5,sqrt(clamp(r.y,0.,1.))); c+=texture2D(uSkyA,u).rgb*1.15;
        if(r.z<-.02){ float t=(150.+p.y)/-r.z; float x=vP.x+r.x*t, y=r.y*t; float h=ridge(x); float s=smoothstep(h+5.,h-4.,y); vec3 mt=(uMoonC*.12+uHor*.32)*(.35+.65*n2(vec2(x*.07,y*.16))); c=mix(c,mix(mt,sky(r),.25),s); }
        // the curtain in the mirror: meet the plane it hangs in
        float d=max(uFox.x-vP.x,0.); float bz=rBack(d); float t=(bz-p.y)/r.z; if(r.z<0.?t>0.:false){ float x=vP.x+r.x*t; float e=uFox.x-3.4-x; if(e>-1.5&&e<420.){ float q=max(e,0.); vec4 b=rib(min(x,uFox.x-1.)); float y=r.y*t, y0=b.x+rRise(q), H=rHigh(q); float k=(y-y0)/H; float a=smoothstep(-.35,.05,k)*exp(-max(k,0.)*2.2); c+=mix(uA1,uA2,smoothstep(.3,1.2,k))*a*b.y*rFade(q+2.)*smoothstep(-1.,26.,e)*.95; } }
        vec3 deep=uZen*.9+vec3(.001,.004,.006); vec3 o=mix(deep,c,f); o+=glow(vP,vec3(0.,1.,0.),.2)*.10; vec3 hv=normalize(uMoon-v); o+=uMoonC*pow(max(dot(n,hv),0.),420.)*1.6;
        o=haze(o,vP); gl_FragColor=show(o,1.); }` })); m.renderOrder = 4; m.scale.set(2400, 1, 1500); m.frustumCulled = false
  return { mesh: m, at(x) { m.position.set(x + 600, 0, -420) }, ridge(line, x0, len) { const d = rd.image.data, n = line.length; for (let i = 0; i < 1024; i++) { const t = i / 1023 * (n - 1), a = t | 0; d[i] = line[a] + (line[Math.min(n - 1, a + 1)] - line[a]) * (t - a) } rd.needsUpdate = true; rx.value.set(x0, len) } }
}
