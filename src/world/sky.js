// The sky: air, real stars where they really stand, the Milky Way, the moon, and northern lights seen in depth.
import * as T from 'three'; import { mat, add, img, U, HEAD } from './glsl.js'
const AW = 512, AH = 192
export async function sky(base = './') {
  const g = new T.Group(); const milky = await img(base + 'sky/milky.webp'), rot = new T.Matrix3()
  const moonT = { value: 0 }
  const dome = new T.Mesh(new T.SphereGeometry(1, 48, 24), mat({ side: T.BackSide, depthWrite: false, depthTest: true, depthFunc: T.LessEqualDepth, uniforms: { uMilky: { value: milky }, uRot: { value: rot }, uDisc: moonT },
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*10.,1.); gl_Position=p.xyww; }`,
    fragmentShader: /* glsl */`uniform sampler2D uMilky; uniform mat3 uRot; uniform float uDisc; varying vec3 vD;
      void main(){ vec3 d=normalize(vD); vec3 c=sky(d); vec3 q=uRot*d; float ra=atan(q.y,q.x)/(2.*PI); float m=texture2D(uMilky,vec2(fract(ra),.5-asin(clamp(q.z,-1.,1.))/PI)).r; c+=vec3(.060,.066,.086)*m*m*smoothstep(.02,.35,d.y)*clamp(1.-uHor.b*1.4,0.,1.);
        if(d.y>-.02){ vec2 u=vec2(atan(d.x,-d.z)/3.6+.5,sqrt(clamp(d.y,0.,1.))); c+=texture2D(uSkyA,u).rgb*smoothstep(-.02,.06,d.y); }
        float a=dot(d,uMoon); if(uDisc>.01){ float r=acos(clamp(a,-1.,1.)); vec3 e=normalize(cross(uMoon,vec3(0.,1.,0.))); vec3 f=cross(e,uMoon); vec2 k=vec2(dot(d,e),dot(d,f))/.021; float s=smoothstep(1.04,.97,length(k)); float sea=n2(k*2.1+3.)*.6+n2(k*4.7+9.)*.4; c=mix(c,vec3(1.35,1.32,1.22)*(.62+.5*sea)*uDisc,s*(a>0.?1.:0.)); c+=vec3(.55,.62,.78)*uDisc*(.030/(r*9.+.06)+.30*exp(-r*26.))*(a>0.?1.:0.)*.35; c+=vec3(.5,.56,.7)*uDisc*.06*smoothstep(.022,.0,abs(r-.384)); }
        gl_FragColor=show(c,1.); }` })); dome.renderOrder = 9;             /* last of the solid things: only where nothing stands before it */ dome.frustumCulled = false; g.add(dome)
  const raw = new Int16Array(await (await fetch(base + 'sky/stars.bin')).arrayBuffer()), n = raw.length / 5, P = new Float32Array(n * 3), S = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = raw[i * 5 + k] / 32000; S[i * 2] = raw[i * 5 + 3] / 1000 - 2; S[i * 2 + 1] = raw[i * 5 + 4] / 1000 }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(P, 3)); sg.setAttribute('aS', new T.BufferAttribute(S, 2)); const dpr = { value: 1 }
  const stars = new T.Points(sg, mat({ ...add, depthTest: true, uniforms: { uRot: { value: rot }, uDpr: dpr },
    vertexShader: /* glsl */`uniform mat3 uRot; uniform float uDpr; attribute vec2 aS; varying vec3 vC; varying float vR;
      void main(){ vec3 d=transpose(uRot)*position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(d*10.,1.); gl_Position=p.xyww; float f=pow(2.512,-(aS.x-1.)); float k=clamp(pow(f,.42),.10,2.6); float tw=.80+.20*sin(uTime*(3.+h1(position.x*91.)*6.)+position.y*700.)*smoothstep(.9,.1,d.y); vec3 c=mix(mix(vec3(.68,.80,1.),vec3(1.),smoothstep(-.1,.5,aS.y)),vec3(1.,.74,.48),smoothstep(.6,1.6,aS.y)); float ex=exp(-.10/max(d.y,.03)); vC=c*k*tw*ex*clamp(1.25-dot(sky(d),vec3(.3,.5,.2))*3.4,0.,1.); vR=(1.5+1.9*k)*uDpr; gl_PointSize=vR; if(d.y<.005) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=exp(-r*r*5.)*(1.-r); gl_FragColor=lum(vC*a*1.25); }` })); stars.renderOrder = -9; stars.frustumCulled = false; g.add(stars)
  // northern lights high above: marched through once, small, every second picture; sky and water read the same picture
  const rt = new T.WebGLRenderTarget(AW, AH, { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); U.uSkyA.value = rt.texture
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U, uShift: { value: 0 } }, vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: HEAD + /* glsl */`varying vec2 vU; uniform float uShift;
    float crv(float x,float k){ float t=uTime; return (n1(x*.55+k*7.+uShift*.05+t*.011)-.5)*2.1+(n1(x*1.35-t*.021+k*3.)-.5)*.95+sin(x*2.7+t*.05+k)*.14; }
    void main(){ float el=vU.y*vU.y, az=(vU.x-.5)*3.6, ce=sqrt(max(0.,1.-el*el)); vec3 d=vec3(sin(az)*ce,el,-cos(az)*ce); vec3 o=vec3(0.);
      if(uSkyK>.003&&el>.02){ for(int i=0;i<4;i++){ float k=float(i), D=1.75+k*1.25+k*k*.35; float t=D/max(-d.z,.12),x=0.; for(int j=0;j<4;j++){ x=t*d.x; t=mix(t,(D+crv(x,k))/max(-d.z,.12),.72); } x=t*d.x; float dx=(crv(x+.05,k)-crv(x-.05,k))*10.; float edge=min(1.2/(abs(-d.z-dx*d.x)+.16),4.5); float h=t*el; float base=.92+.26*(n1(x*.9+k*5.)-.5); float y=h-base; float r1=n1(x*6.5+uTime*.16+k*11.), r2=n1(x*19.-uTime*.25+k*3.), big=n1(x*.42+uTime*.03+k*17.+uShift*.02); float ray=.28+.72*r1*r1*(.5+.9*r2)*1.7; float lo=smoothstep(-.02,.10,y); float up=exp(-max(y,0.)*mix(4.6,1.5,r1*big)); float a=lo*up*ray*edge*smoothstep(.10,.85,big)*1.25*(i==0?1.:i==1?.8:.5); vec3 c=mix(uS2*.8+uS1*.3,uS1,smoothstep(.0,.13,y)); c=mix(c,uS2*.45+uS3*.55,smoothstep(.28,1.15,y)); o+=c*a*.20; o+=uS1*exp(-abs(y-.15)*2.2)*smoothstep(.2,.8,big)*.030; }
        o*=smoothstep(.02,.10,el)*smoothstep(-.05,.35,-d.z); if(uStorm>.01){ vec2 z=vec2(d.x-.10,-d.z-.30)/max(el+.12,.1); float r=length(z), a=atan(z.y,z.x); float ray=n1(a*9.+uTime*.55)*n1(a*23.-uTime*.9)*1.6+.35*n1(a*4.-uTime*.3); float cr=ray*exp(-r*.42)*smoothstep(.02,.35,r); vec3 k=mix(uS1,mix(uS2,uS3,.5+.5*sin(a*2.+uTime)),smoothstep(.3,1.9,r+.5*n1(a*5.+uTime*.4))); o+=(k*cr*1.25+vec3(.8,1.,.9)*exp(-r*7.)*.5)*uStorm*smoothstep(.0,.12,el); } } gl_FragColor=vec4(o*uSkyK*1.5,1.); }` })); q.frustumCulled = false
  const sc = new T.Scene(); sc.add(q); const cam = new T.Camera(); let odd = 0
  return { group: g, dpr, moonDisc: moonT, draw(r, force) { if (!force && (odd ^= 1)) return; q.material.uniforms.uShift.value = U.uFox.value.x * .004; const o = r.getRenderTarget(); r.setRenderTarget(rt); r.render(sc, cam); r.setRenderTarget(o) },
    turn(lat, heading, lst) {                              // world (x along the way, -z to its left) -> right ascension and declination
      const r = Math.PI / 180, L = lat * r, A = heading * r, S = lst * 15 * r; const wx = [Math.sin(A), Math.cos(A)], wz = [Math.sin(A + Math.PI / 2), Math.cos(A + Math.PI / 2)]           // east, north of x and z
      const col = ([e, n, u]) => { const X = -Math.sin(L) * n + Math.cos(L) * u, Y = e, Z = Math.cos(L) * n + Math.sin(L) * u; return [X * Math.cos(S) - Y * Math.sin(S), X * Math.sin(S) + Y * Math.cos(S), Z] }
      const a = col([...wx, 0]), b = col([0, 0, 1]), c = col([...wz, 0]); rot.set(a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]) } }
}
