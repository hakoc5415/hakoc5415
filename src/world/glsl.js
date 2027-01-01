// What every surface shares: one sky, one moon, one fox that gives light, one haze.
import * as T from 'three'
export const RIB = 512                                   // the way just flown, one sample per unit, as a ring
export const U = {
  uTime: { value: 0 }, uStorm: { value: 0 }, uFox: { value: new T.Vector3() }, uGlow: { value: 1 }, uRib: { value: null }, uMoon: { value: new T.Vector3(-.55, .42, .62).normalize() }, uEye: { value: new T.Vector3() },
  uZen: { value: new T.Color(.0045, .014, .052) }, uHor: { value: new T.Color(.060, .122, .235) }, uWarm: { value: new T.Color(.40, .17, .15) }, uWarmDir: { value: new T.Vector3(.8, 0, -.6).normalize() }, uMoonC: { value: new T.Color(.70, .80, 1.0) }, uHaze: { value: .00115 },
  uA1: { value: new T.Color(.10, 1., .42) }, uA2: { value: new T.Color(.62, .12, .55) }, uA3: { value: new T.Color(.85, .10, .22) }, uS1: { value: new T.Color(.10, 1., .42) }, uS2: { value: new T.Color(.62, .12, .55) }, uS3: { value: new T.Color(.85, .10, .22) }, uSkyA: { value: null }, uSkyK: { value: .5 }, uExp: { value: 1 }, uMist: { value: new T.Vector3(0, 0, 1) }, uAut: { value: 0 }, uRidge: { value: null }
}
export const HEAD = /* glsl */`
precision highp float; precision highp sampler2D;
uniform float uTime, uStorm, uGlow, uHaze, uSkyK, uExp, uAut; uniform vec3 uMist, uFox, uMoon, uEye, uZen, uHor, uWarm, uWarmDir, uMoonC, uA1, uA2, uA3, uS1, uS2, uS3; uniform sampler2D uRib, uSkyA;
#define PI 3.14159265
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n1(float x){ float i=floor(x),f=x-i; f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
float n2(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
vec3 sky(vec3 d){                                        // the air itself, without stars
  float y=max(d.y,0.); vec3 c=mix(uHor,uZen,1.-exp(-y*4.6)); float s=dot(normalize(d.xz+1e-5),uWarmDir.xz)*.5+.5; c+=uWarm*exp(-y*8.)*(.05+.95*s*s*s*s); return c; }
// the ribbon: where it hangs d units behind the fox
float rRise(float d){ return 9.*(1.-exp(-d*.012))+d*.060; }
float rHigh(float d){ return .9+5.2*(1.-exp(-d*.045))+34.*smoothstep(20.,260.,d); }
float rBack(float d){ return -d*.20-26.*smoothstep(14.,200.,d); }
float rFade(float d){ return smoothstep(-.5,3.,d)*exp(-d*.0052)*(1.-smoothstep(300.,420.,d)); }
vec4 rib(float x){ return texture2D(uRib,vec2(x/${RIB}.,.5)); }
vec3 glow(vec3 p,vec3 n,float wrap){                     // light of fox and ribbon on a surface
  vec3 o=vec3(0.); vec3 L=uFox+vec3(0.,1.2,0.)-p; float q=dot(L,L); o+=(uA1*.92+vec3(.07,.05,.09))*uGlow*clamp((dot(n,L)*inversesqrt(q)+wrap)/(1.+wrap),0.,1.)*13./(q+6.);
  float d=uFox.x-p.x; d-=3.4; if(d>-26.){ float e=max(d,0.); vec4 r=rib(min(p.x,uFox.x-1.)); vec2 v=vec2(r.x+rRise(e)+rHigh(e)*.35-p.y,rBack(e)-p.z); float k=dot(v,v); float w=d<0.?exp(d*.16):1.; float a=clamp((dot(n,normalize(vec3(.15,v.x,v.y)))+wrap)/(1.+wrap),0.,1.); o+=uA1*r.y*w*a*(.35+rHigh(e)*.16)*exp(-e*.0045)*26./(k+60.); }
  return o; }
// a sea of mist in the valleys: how much of it lies between the eye and this point. Its top heaves, and the fox lights it from within
vec3 mist(vec3 c,vec3 p,float l){ if(uMist.y<.001) return c; float top=uMist.x+2.6*(n2(p.xz*vec2(.021,.034)+uTime*vec2(.05,.02))-.5)+1.2*(n2(p.xz*.09-uTime*.07)-.5); float a=max(uEye.y-top,0.)/uMist.z, b=max(p.y-top,0.)/uMist.z, d=b-a; float m=abs(d)>.02?(exp(-a)-exp(-b))/d:exp(-a); float k=(1.-exp(-uMist.y*min(l,260.)*m))*mix(.12,1.,smoothstep(2.,8.,length(p-uFox))); float f=exp(-length((p-uFox)*vec3(.10,.16,.13))); vec3 h=uHor*1.15+uZen*1.5+uMoonC*.20+uWarm*.10+uS1*uSkyK*.05+uA1*uGlow*f*.55; return mix(c,h,k); }
vec3 haze(vec3 c,vec3 p){ vec3 v=p-uEye; float l=length(v); c=mist(c,p,l); float low=exp(-max(p.y,0.)*.035); float k=1.-exp(-l*uHaze*(.45+.9*low)); return mix(c,sky(vec3(v.x,max(v.y,0.)*.6+l*.012,v.z)/l)*1.04,k); }
`
export const TAIL = /* glsl */`
#ifdef HDR
vec4 show(vec3 c,float a){ c=max(c*uExp,0.); float n=h2(gl_FragCoord.xy+fract(uTime)*61.)-.5; return vec4(c*(1.+n*.030)+n*.0006,a); }
vec4 lum(vec3 c){ c=max(c,0.); return vec4(min(c*c*(.72+.95*c*c),9.),1.); }
#else
vec4 lum(vec3 c){ return vec4(c,1.); }
vec4 show(vec3 c,float a){ c*=uExp*1.22; float lu=dot(c,vec3(.25,.6,.15)); c=max(mix(vec3(lu),c,1.16),0.); c=c*(1.+c*.10)/(1.+c*.74); c=pow(c,vec3(.4545)); c=mix(c,c*c*(3.-2.*c),.42); c+=(h2(gl_FragCoord.xy+fract(uTime)*61.)-.5)/200.; return vec4(c,a); }
#endif
`
/** set once, before the first material: does the picture hold real light (post.js)? */
export const light = (on) => { GL.hdr = on; add.blendDst = on ? T.OneFactor : T.OneMinusSrcColorFactor }
const GL = { hdr: false }
export const mat = (o) => { const m = new T.ShaderMaterial({ ...o, defines: { ...(o.defines || {}), ...(GL.hdr ? { HDR: 1 } : {}) }, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: HEAD + o.vertexShader, fragmentShader: HEAD + TAIL + o.fragmentShader }); return m }
export const add = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, blendEquation: T.AddEquation }     // light on light, never burnt out
export const img = async (url, o = {}) => {
  const b = await (await fetch(url)).blob(); const i = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); if (o.raw) return i
  const t = new T.Texture(i); t.colorSpace = T.NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = o.aniso || 1; t.needsUpdate = true; return t }
