// Who lives there. The night is quiet until the light comes: then window after window wakes up, the herd starts to run,
// grouse fly up, and the whale comes up to look. Shapes come from tools/props.py, trees.py, deer.py and whale.py.
import * as T from 'three'
import { mat, add, img, U } from './glsl.js'
import { rng } from '../rules.js'

const KINDS = ['rorbu', 'house', 'naust', 'rack', 'church', 'light', 'boat', 'ship', 'bridge', 'lavvo', 'post']
const PAINT = [[.36, .045, .030], [.36, .045, .030], [.40, .052, .034], [.42, .26, .065], [.74, .72, .67], [.70, .69, .66], [.14, .20, .25], [.20, .25, .17], [.44, .34, .16]]      // Falun red, ochre, white, slate blue, moss
const MAP_W = 1024, MAP_H = 128, MAP_Z0 = -3, MAP_DZ = 96                                                                                    // where lamps and windows light the snow of a place

const LIT = /* glsl */`
vec3 lit(vec3 al,vec3 n,vec3 p,float ao){ float mo=clamp(dot(n,uMoon)*.85+.15,0.,1.)*smoothstep(.05,.6,ao); vec3 amb=mix(uHor*.85,uZen*3.+uHor*.42,.5+.5*n.y)*(.10+.90*ao)+uWarm*.20*ao*clamp(dot(n,uWarmDir),0.,1.)+uS1*uSkyK*.05*ao*(.4+.6*n.y); return al*(amb+uMoonC*mo*.62+glow(p,n,.4)*(.25+.75*ao)); }
float wake(float x,float r){ return smoothstep(0.,1.,(uFox.x-x+25.-20.*r)*.22); }`

const still = (wind) => mat({
  vertexShader: /* glsl */`attribute vec4 aN,aC,iP,iQ,iC; varying vec3 vN,vP,vA,vL; varying vec4 vK;
    void main(){ float kind=floor(aN.w*127.+.5), c=cos(iQ.x), s=sin(iQ.x); mat3 r=mat3(c,0.,-s,0.,1.,0.,s,0.,c); vec3 p=position*iP.w, n=aN.xyz;
      if(iQ.y>0.){ float b=sin(uTime*1.05+iP.x)*.045*iQ.y, q=sin(uTime*.8+iP.x*3.)*.02*iQ.y; mat2 m=mat2(cos(b),sin(b),-sin(b),cos(b)); p.zy=m*p.zy; n.zy=m*n.zy; p.y+=p.x*q+sin(uTime*.9+iP.x*2.)*.045*iQ.y; }
      vP=r*p+iP.xyz; vP.x+=iQ.w*uTime; vN=r*n; vA=kind==6.?iC.rgb:aC.rgb; vK=vec4(kind,aC.a,iQ.z,iC.a); vL=position; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
  fragmentShader: LIT + /* glsl */`varying vec3 vN,vP,vA,vL; varying vec4 vK;
    void main(){ vec3 n=normalize(vN); float k=floor(vK.x+.5), ao=vK.y; vec3 c; vec3 V=normalize(vP-uEye);
      if(k==1.){ float id=h2(floor(vL.xz*5.+vL.y*3.)+vK.z*17.); float on=max(step(1.-vK.w,id),wake(vP.x,fract(id*7.3+vK.z))); vec3 r=reflect(V,n); vec3 glass=sky(vec3(r.x,abs(r.y),r.z))*.35; c=mix(glass,vA*(1.15+.95*fract(id*3.7))*vec3(1.,.96+.08*id,.9+.25*fract(id*5.)),on); }
      else if(k==2.) c=vA*2.6;
      else { c=lit(vA,n,vP,ao); if(k==4.){ float fire=(1.-smoothstep(.10,.98,vL.y))*(.82+.12*sin(uTime*7.+vK.z*40.)+.06*sin(uTime*17.)); c+=vA*vec3(1.,.40,.11)*1.05*fire*mix(.25,1.,wake(vP.x,vK.z)); } }
      gl_FragColor=show(haze(c,vP),1.); }` })

const trees = (col, nor) => mat({ alphaToCoverage: true, side: T.DoubleSide, uniforms: { uCol: { value: col }, uNor: { value: nor } },
  vertexShader: /* glsl */`attribute vec4 iP,iQ; varying vec2 vT; varying vec3 vP,vR; void main(){ vec2 e=normalize(uEye.xz-iP.xz); vR=vec3(e.y,0.,-e.x); float fl=iQ.y; vec2 q=position.xy; vP=iP.xyz+vR*(q.x*fl)*iP.w+vec3(0.,(q.y*1.5-.02)*iP.w,0.); vP.xz+=sin(uTime*1.4+iP.x)*.006*q.y*q.y*iP.w*step(iQ.x,3.5); vT=vec2((mod(iQ.x,4.)+(q.x+.5)*.992+.004)/4.,(floor(iQ.x/4.)+1.-q.y*.992-.004)/2.); vR*=fl; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
  fragmentShader: LIT + /* glsl */`uniform sampler2D uCol,uNor; varying vec2 vT; varying vec3 vP,vR; void main(){ vec4 t=texture2D(uCol,vT); vec2 px=fwidth(vT)*vec2(1024.,768.); float a=t.a*(1.+.35*log2(max(1.,max(px.x,px.y)))); if(a<.06) discard; vec3 b=texture2D(uNor,vT).rgb; vec3 f=normalize(vec3(-vR.z,0.,vR.x)); if(dot(f,uEye-vP)<0.) f=-f; vec2 q=b.xy*2.-1.; vec3 n=normalize(vR*q.x+vec3(0.,1.,0.)*q.y+f*sqrt(max(.05,1.-dot(q,q)))); gl_FragColor=show(haze(lit(t.rgb*t.rgb,n,vP,b.z),vP),clamp(a,0.,1.)); }` })

const herdMat = () => mat({
  vertexShader: /* glsl */`attribute vec4 aN,aC,iP,iQ; varying vec3 vN,vP,vA;
    void main(){ float leg=floor(aN.w*127.+.5), ph=iQ.x, run=iQ.y; vec3 p=position, n=aN.xyz;
      if(leg>.5){ float back=step(2.5,leg), side=mod(leg-1.,2.); vec2 hip=vec2(back>.5?-.46:.32,.70); float f=ph+back*2.5+side*.55; float a=sin(f)*.58*run, kn=max(0.,cos(f))*1.05*run*(back>.5?1.:-1.); vec2 knee=vec2(back>.5?-.53:.34,.42);
        float u=smoothstep(.66,.60,p.y); vec2 q=p.xy-knee; float w=-kn*smoothstep(.46,.38,p.y); q=mat2(cos(w),sin(w),-sin(w),cos(w))*q; p.xy=q+knee; n.xy=mat2(cos(w),sin(w),-sin(w),cos(w))*n.xy; a*=u; p.xy=hip+mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xy-hip); n.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*n.xy; }
      else { float e=run*.10*sin(ph+.9), h=smoothstep(.40,.95,p.x); p.y+=p.x*e*.6+h*run*.05*sin(ph*1.+2.); if(run<.5){ float g=h*iQ.w*(1.-run*2.); p.y-=g*.72*smoothstep(.45,.95,p.x); p.x-=g*.10; } }
      p.y+=max(0.,sin(ph+.6))*.13*run; float s=iP.w, c=cos(iQ.z), d=sin(iQ.z); mat3 r=mat3(c,0.,-d,0.,1.,0.,d,0.,c); vP=iP.xyz+r*p*s; vN=r*n; vA=aC.rgb*(.75+.5*iQ.w); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
  fragmentShader: LIT + /* glsl */`varying vec3 vN,vP,vA; void main(){ vec3 n=normalize(vN); vec3 v=normalize(uEye-vP); float rim=pow(1.-max(dot(n,v),0.),3.); gl_FragColor=show(haze(lit(vA*1.1,n,vP,.55+.45*n.y)+rim*(uMoonC*.10+uHor*.25)*max(n.y+.3,0.),vP),1.); }` })

const whaleMat = (uW) => mat({ uniforms: { uW },
  vertexShader: /* glsl */`uniform mat4 uW; attribute vec4 aN,aC; varying vec3 vN,vP,vA; void main(){ vec3 p=position; float t=smoothstep(.1,-.5,p.x), b=sin(uTime*2.6+p.x*3.)*.10*t; p.y+=b*t; float s=smoothstep(.12,.32,abs(p.z)); p.y+=s*sin(uTime*1.9)*.05; vec4 q=uW*vec4(p,1.); vP=q.xyz; vN=mat3(uW)*aN.xyz; vA=aC.rgb; gl_Position=projectionMatrix*viewMatrix*q; }`,
  fragmentShader: LIT + /* glsl */`varying vec3 vN,vP,vA; void main(){ vec3 n=normalize(vN), v=normalize(uEye-vP), r=reflect(-v,n); float fr=.04+.96*pow(1.-max(dot(n,v),0.),5.); vec3 c=lit(vA,n,vP,1.)+(sky(vec3(r.x,abs(r.y),r.z))+texture2D(uSkyA,vec2(atan(r.x,-r.z)/3.6+.5,sqrt(clamp(r.y,0.,1.)))).rgb*.7)*fr*.9+uMoonC*pow(max(dot(r,uMoon),0.),50.)*.9; vec3 L=normalize(uFox-vP); c+=uA1*uGlow*pow(max(dot(r,L),0.),24.)*.35; float wet=smoothstep(1.2,0.,vP.y); c*=1.-.35*wet; gl_FragColor=show(haze(c,vP),1.); }` })

/** small lights: what glows around a lamp, and its long trembling image in the water. iM: colour, way: 0 steady, 1 wakes up, 2 red and blinking, 3 lighthouse, 4 a car on the bridge */
const WAY = /* glsl */`attribute vec4 iP,iM; float power(){ float w=floor(iM.w), r=fract(iM.w); if(w==1.) return wake(iP.x,r); if(w==2.) return .15+.85*step(.5,fract(uTime*.5+r)); if(w==3.) return .35+2.2*pow(max(0.,cos(uTime*.9)),24.)+2.2*pow(max(0.,-cos(uTime*.9)),24.); return 1.; }`
const halo = () => mat({ ...add, vertexShader: LIT + WAY + /* glsl */`varying vec2 vQ; varying vec3 vC; void main(){ vec3 p=iP.xyz; float w=floor(iM.w), r=fract(iM.w); if(w==4.){ float d=r>.5?1.:-1.; float x=mod(uTime*(2.2+r)+r*300.,104.)-52.; p.x+=x*d; p.y+=3.5*exp(-x*x/529.)+1.58; } vec4 m=viewMatrix*vec4(p,1.); float z=-m.z; float R=iP.w*(1.+z*.012); m.xy+=position.xy*R; vQ=position.xy; vC=iM.rgb*power()*exp(-z*.0035)*smoothstep(2.,8.,z); gl_Position=projectionMatrix*m; gl_Position.z-=.0006*gl_Position.w; }`,
  fragmentShader: /* glsl */`varying vec2 vQ; varying vec3 vC; void main(){ float r=length(vQ); if(r>1.) discard; float a=exp(-r*r*26.)*.9+exp(-r*5.)*.30*(1.-r); gl_FragColor=vec4(vC*a,1.); }` })
const streak = () => mat({ ...add, side: T.DoubleSide, vertexShader: LIT + WAY + /* glsl */`varying vec2 vQ; varying vec3 vC,vP; void main(){ vec2 d=uEye.xz-iP.xz; float D=length(d), h=max(iP.y,.05); d/=D; float at=D*h/(h+uEye.y), L=.7+D*.055+h*.5, W=.10+D*.0038+.10*iP.w; vec2 c=iP.xz+d*(at+L*.25); vec2 s=vec2(-d.y,d.x); vP=vec3(c.x+d.x*position.y*L+s.x*position.x*W,.035,c.y+d.y*position.y*L+s.y*position.x*W); vQ=position.xy; vC=iM.rgb*power()*exp(-D*.004); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
  fragmentShader: /* glsl */`varying vec2 vQ; varying vec3 vC,vP; void main(){ float w=n2(vec2(vP.x*1.5,vP.z*3.4)+uTime*vec2(.5,1.1)), q=n2(vec2(vP.x*4.,vP.z*7.)-uTime*vec2(.7,1.6)); float x=vQ.x+(w-.5)*1.1; float a=exp(-x*x*7.)*exp(-vQ.y*vQ.y*3.2)*(1.-vQ.y*vQ.y)*smoothstep(.30,.75,w*.6+q*.5); gl_FragColor=vec4(vC*a*.85,1.); }` })
const smoke = (puff, blow) => mat({ transparent: true, depthWrite: false, uniforms: { uPuff: { value: puff }, uBlow: blow },
  vertexShader: /* glsl */`uniform float uBlow; attribute vec4 iP; varying vec2 vQ; varying vec3 vP; varying float vA,vR; void main(){ float t=fract(uTime*.045+iP.w); float h=t*(3.4-uBlow*1.2); vec3 p=iP.xyz+vec3(-h*h*(.05+uBlow*.75)+.16*sin(h*3.+iP.x+uTime*.2),h,.12*sin(h*2.3+iP.z)); vec4 m=viewMatrix*vec4(p,1.); m.xy+=position.xy*(.10+.55*t); vP=p; vQ=position.xy; vA=smoothstep(0.,.05,t)*pow(1.-t,1.4); vR=iP.w*9.+iP.x; gl_Position=projectionMatrix*m; }`,
  fragmentShader: /* glsl */`uniform sampler2D uPuff; varying vec2 vQ; varying vec3 vP; varying float vA,vR; void main(){ float r=length(vQ); if(r>1.) discard; float t=texture2D(uPuff,vQ*.13+vec2(vR,vR*.7)).r; float a=(1.-r*r)*smoothstep(.1,.55,t)*vA*.34; vec3 c=uHor*1.5+uMoonC*.22+glow(vP,vec3(0.,1.,0.),1.)*.5; gl_FragColor=show(haze(c,vP),a); }` })
const beam = () => mat({ ...add, side: T.DoubleSide, vertexShader: /* glsl */`attribute vec4 iP; varying vec2 vQ; varying float vK; void main(){ float a=uTime*.9+iP.w; vec3 d=vec3(sin(a),.012,cos(a)); vec3 c=iP.xyz+d*position.x*70.; vec3 v=normalize(c-uEye); vec3 s=normalize(cross(d,v)); vec3 p=c+s*position.y*(.12+position.x*3.4); vQ=position.xy; vK=.5+.5*abs(dot(normalize(d.xz),normalize((uEye-iP.xyz).xz))); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: /* glsl */`varying vec2 vQ; varying float vK; void main(){ float a=pow(max(0.,1.-abs(vQ.y)),2.)*exp(-vQ.x*3.2)*smoothstep(1.,.7,vQ.x)*smoothstep(0.,.01,vQ.x); gl_FragColor=vec4(vec3(1.,.86,.60)*a*.16*vK,1.); }` })

const inst = (src, n, attr) => { const g = new T.InstancedBufferGeometry(); g.index = src.index; for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); for (const k in attr) g.setAttribute(k, new T.InstancedBufferAttribute(attr[k], 4)); g.instanceCount = n; return g }
const mesh = (g, m, order = 0) => { const q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; return q }
const quad = (x0, y0, x1, y1) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g }

export async function life(base, blow) {
  const shape = async (n) => {                            // see tools/props.py for the layout
    const b = await (await fetch(`${base}life/${n}.bin`)).arrayBuffer(), [v, f] = new Uint32Array(b, 0, 2), at = 8 + v * 12, a = new Uint8Array(b, at, v * 8), nn = new Int8Array(v * 4), cc = new Uint8Array(v * 4)
    for (let i = 0; i < v; i++) for (let k = 0; k < 4; k++) { nn[i * 4 + k] = a[i * 8 + k] << 24 >> 24; cc[i * 4 + k] = a[i * 8 + 4 + k] }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(b, 8, v * 3), 3)); g.setAttribute('aN', new T.BufferAttribute(nn, 4, true)); g.setAttribute('aC', new T.BufferAttribute(cc, 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(at + v * 8)), 1)); return g }
  const [deer, whaleG, tc, tn, puff, ...G] = await Promise.all([shape('deer'), shape('whale'), img(base + 'life/trees.webp', { clamp: true, aniso: 2 }), img(base + 'life/trees_n.webp', { clamp: true }), img(base + 'sky/puff.webp'), ...KINDS.map(shape)])
  const geo = Object.fromEntries(KINDS.map((k, i) => [k, G[i]])), M = { still: still(), tree: trees(tc, tn), herd: herdMat(), halo: halo(), streak: streak(), smoke: smoke(puff, blow), beam: beam() }
  const card = quad(-.5, 0, .5, 1), bb = quad(-1, -1, 1, 1), ray = quad(0, -1, 1, 1), group = new T.Group(), live = new Map()

  // the whale, one for the whole night
  const uW = { value: new T.Matrix4() }, whale = mesh(whaleG, whaleMat(uW)); whale.visible = false; group.add(whale); const W = { at: null, t: 0 }, m4 = () => new T.Matrix4()
  // grouse: white birds with a quick, humming wing beat
  const NB = 14, bg = inst(birdShape(), NB, { iR: Float32Array.from({ length: NB * 4 }, Math.random) }), uB = { value: new T.Vector4(0, 0, 0, -99) }
  const birds = mesh(bg, mat({ side: T.DoubleSide, uniforms: { uB }, vertexShader: /* glsl */`uniform vec4 uB; attribute vec4 iR; attribute float aW; varying vec3 vN,vP; void main(){ float t=uTime-uB.w-iR.w*.5; vec3 p=position*(.62+.2*iR.w); float gl=smoothstep(1.6,2.6,mod(t+iR.x*2.,3.2)); float f=sin(t*(26.+iR.x*6.)+iR.y*6.)*(1.-gl)*.95+gl*.28; float s=sign(p.z), z=abs(p.z); p.y+=aW*z*f*1.1; p.z=s*z*(1.-aW*.35*abs(f)); vec3 v=vec3(15.+iR.x*12.,2.6+3.8*iR.y,(iR.z-.72)*10.); vec3 o=uB.xyz+vec3((iR.y-.5)*9.,-.25,(iR.z-.5)*7.)+v*t+vec3(0.,-.42*t*t,0.)+.5*vec3(0.,sin(t*2.+iR.y*9.),cos(t*1.7+iR.x*9.)); vP=o+p; vN=normalize(vec3(-.2,1.,s*aW*f*.8)); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); if(t<0.||t>5.5) gl_Position=vec4(2.,2.,2.,1.); }`, fragmentShader: LIT + `varying vec3 vN,vP; void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n.y*=-.6; gl_FragColor=show(haze(lit(vec3(.80,.84,.90),n,vP,1.)*1.15,vP),1.); }` })); group.add(birds)

  const api = {
    group, whale: W, keys: () => [...live.keys()],
    build(key, land, x0, P) {
      if (live.has(key) || !P) return
      const r = rng(P.seed * 99 + 7), L = land.J.len, H = (x, z) => land.h(x - x0, z), put = {}, lamps = [], chim = [], beams = [], wood = [], taken = [], g = new T.Group(), ice = P.ice, share = P.awake ?? .16
      const light = new Uint8Array(MAP_W * MAP_H * 2), pool = (x, z, R, k, ch) => { const cx = (x - x0) / L * MAP_W, cz = (MAP_Z0 - z) / MAP_DZ * MAP_H, rx = R / L * MAP_W, rz = R / MAP_DZ * MAP_H; for (let b = Math.max(0, cz - rz * 2 | 0); b < Math.min(MAP_H, cz + rz * 2); b++) for (let a = Math.max(0, cx - rx * 2 | 0); a < Math.min(MAP_W, cx + rx * 2); a++) { const e = ((a + .5 - cx) / rx) ** 2 + ((b + .5 - cz) / rz) ** 2, i = (b * MAP_W + a) * 2 + ch; light[i] = Math.min(255, light[i] + 255 * k * Math.exp(-e * 1.6)) } }
      const place = (kind, x, y, z, o = {}) => (put[kind] ||= []).push({ x, y, z, s: 1, r: 0, bob: 0, d: r(), c: [1, 1, 1], share, v: 0, ...o })
      const lamp = (x, y, z, size, c, way = 0, wet = false) => lamps.push({ x, y, z, size, c, way, wet }), rise = (x, z, d = .8) => Math.max(Math.abs(H(x + d, z) - H(x - d, z)), Math.abs(H(x, z + d) - H(x, z - d))) / (2 * d), free = (x, z, d) => taken.every(([a, b, c]) => (a - x) ** 2 + (b - z) ** 2 > (d + c) ** 2), take = (x, z, d) => taken.push([x, z, d])
      const down = (x, z) => { const a = H(x + 1, z) - H(x - 1, z), b = H(x, z + 1) - H(x, z - 1); return Math.atan2(-a, Math.max(.05, -b) + .05) }, turn = (o, a, b) => [o.x + Math.cos(o.r) * a * o.s + Math.sin(o.r) * b * o.s, o.z - Math.sin(o.r) * a * o.s + Math.cos(o.r) * b * o.s], W1 = [1, .58, .24]

      for (const v of P.village || []) {
        const a = x0 + v.x - v.w / 2, b = x0 + v.x + v.w / 2; let n = 0
        if (v.church) { let best; for (let i = 0; i < 160; i++) { const x = a + r() * (b - a), z = -(6 + r() * 26), y = H(x, z), q = Math.abs(y - 3.2) * .25 + rise(x, z, 1.6) * 3 + Math.abs(x - x0 - v.x) * .006; if (y > 1 && (!best || q < best.q)) best = { x, y, z, q } } if (best) { const o = { s: 1.18, r: -.42, share: 0 }; place('church', best.x, best.y - .06, best.z, o); take(best.x, best.z, 2.2); const [lx, lz] = turn({ ...best, ...o }, .2, 1.1); pool(lx, lz, 3.4, .6, 1) } }
        let huts = 0; for (let x = a; x < b && huts < (v.huts || 0); x += 1.9 + r() * 1.5) {                                                            // cabins on poles, where the sea meets the land
          const shore = []; for (let q = -4.4; q > -72 && shore.length < 2; q -= .5) { const y = H(x, q); if (y > .2 && y < 1.2 && free(x, q, .9)) { if (H(x, q + 1.5) < -.05) shore.push([q + .15, 0]); else if (H(x, q - 1.5) < -.05) shore.push([q - .15, Math.PI]) } }
          for (const [z, back] of shore) { if (!free(x, z, .9) || r() < .18) continue
          const o = { x, z, s: 1.06 + r() * .16, r: back + (r() - .5) * .36 + (r() < .2 ? 1.5 : 0) }; place('rorbu', x, .02, o.z, o); take(x, z, .95); huts++; const [lx, lz] = turn(o, .2, .6); pool(lx, lz, 1.7, .45, 1); const way = 1 + r() * .99; lamp(lx, .62, lz, .55, W1.map((k) => k * .55), way, true)
          if (r() < .55) { const bx = x + 1 + r() * 2, bz = z + (back ? -1 : 1) * (2.2 + r() * 2.2); if (H(bx, bz) < -.4 && free(bx, bz, .8)) { const q = { x: bx, z: bz, s: 1.02, r: (r() - .5) * 1.6 + (r() < .5 ? 3.14 : 0), bob: 1, share: .5 }; place('boat', bx, .0, bz, q); take(bx, bz, .9); const [mx, mz] = turn(q, -.2, 0); lamp(mx, 1.24, mz, .5, [1, .80, .52].map((k) => k * .6), 0, true) } } } }
        for (let row = 0; row < (v.rows || 4) && n < v.n; row++) for (let x = a + r() * 2; x < b && n < v.n; x += 2.1 + r() * 2.2) {     // the village street, and the one above it
          let z = 0; for (let q = -4.8 - r() ** (v.deep || 1.6) * 40; q > -84; q -= .6) { const y = H(x, q); if (y > .8 && y < (v.h || 7) && rise(x, q) < (v.steep || .36) && free(x, q, .95)) { z = q; break } } if (!z) continue
          const y = H(x, z), low = y < 1.1 && r() < .4, o = { x, z, s: .98 + r() * .26, r: down(x, z) * .8 + (r() - .5) * .30 + (r() < .3 ? 1.57 : 0), c: PAINT[low ? r() * 3 | 0 : r() * PAINT.length | 0] }; take(x, z, .9 * o.s); n++; if (low) { place('naust', x, y - .05, z, { ...o, r: o.r - 1.57, share: .05 }); continue }
          place('house', x, y - .03, z, o); const [lx, lz] = turn(o, 0, .75); pool(lx, lz, 1.9, .5, 1); lamp(lx, y + .42, lz, .62, W1.map((k) => k * .34), 1 + r() * .99, y < 2.4); if (chim.length < 64 && r() < .45) { const [cx, cz] = turn(o, .14, -.04); for (let i = 0; i < 8; i++) chim.push(cx, y + 1.12 * o.s, cz, (i + r() * .5) / 8 + (x % 1)) }
          if (r() < .55) { const px = x + 1.3, pz = z + 1.1, py = H(px, pz); if (py > .4 && free(px, pz, .1)) { place('post', px, py, pz, { s: 1.15, r: r() * 6.28 }); lamp(px, py + .88, pz, 1.05, [1, .62, .30].map((k) => k * .95), 0, py < 3); pool(px, pz, 2.5, .62, 0) } } }
        for (let i = 0; i < (v.racks || 0) * 30 && v.racks; i++) { const x = a - 8 + r() * (b - a + 16), z = -(4.6 + r() * 22), y = H(x, z); if (y < .8 || y > 4 || rise(x, z, 1.2) > .25 || !free(x, z, 1.5)) continue; place('rack', x, y - .02, z, { s: 1, r: (r() - .5) * .9 }); take(x, z, 1.5); if ((put.rack || []).length >= v.racks) break } }
      for (let i = 0, t = 0; i < (P.boats || 0) && t < 900; t++) { const x = x0 + 60 + r() * (L - 120), z = -(6 + r() * 42); if (H(x, z) > -.8 || H(x + 2, z) > -.6 || H(x - 2, z) > -.6 || !free(x, z, 3)) continue; const o = { x, z, s: 1.05, r: (r() - .5) * 2.4, bob: 1, share: .8 }; place('boat', x, 0, z, o); take(x, z, 2); const [mx, mz] = turn(o, -.2, 0); lamp(mx, 1.28, mz, .7, [1, .84, .58].map((k) => k * .8), 0, true); i++ }
      if (P.ship) { const o = { x: x0 + P.ship, z: -23, s: 1.1, r: .05, bob: .12, share: .93, v: 1.1 }; place('ship', o.x - o.v * U.uTime.value, -.12, o.z, o); g.userData.ship = { x: o.x, z: o.z } }
      if (P.bridge) { const x = x0 + P.bridge; place('bridge', x, 0, -12, { s: 1 }); for (let i = -51; i < 52; i += 6) lamp(x + i, 1.5 + 3.5 * Math.exp(-((i / 23) ** 2)) + .65, -11.8, .7, [1, .66, .34].map((k) => k * .55), 0, true); for (let i = 0; i < 7; i++) lamp(x, 0, i % 2 ? -11.75 : -12.25, .5, i % 2 ? [1, .93, .76] : [.9, .10, .05], 4 + ((i * .618 + .1) % 1) * .98) }
      if (P.tower) { const x = x0 + P.tower; let z = -5; for (let q = 5; q < 26; q += .5) if (H(x, -q) > H(x, z) + .1) z = -q; const y = Math.max(H(x, z), .2); place('light', x, y - .1, z, { s: 1.5, share: .5 }); take(x, z, 3); lamp(x, y + 3.2, z, 3.2, [1, .86, .58], 3, true); beams.push(x, y + 3.2, z, 0, x, y + 3.2, z, Math.PI); pool(x - 1.5, z + 1, 2.6, .6, 0) }
      for (const c of P.tents || []) for (let k = 0, t = 0; k < (c.n || 6) && t < 200; t++) { const x = x0 + c.x + (r() - .5) * 20, z = -(5 + r() * 12), y = H(x, z); if (y < .75 || rise(x, z) > .3 || !free(x, z, 1.1)) continue; place('lavvo', x, y - .02, z, { s: 1.0 + r() * .25, r: r() * 6.28 }); take(x, z, 1.1); pool(x, z, 2.3, .55, 1); for (let i = 0; i < 8; i++) chim.push(x, y + 1.2, z, (i + r() * .5) / 8); k++ }
      const nz = (a, b) => { const i = Math.floor(a), j = Math.floor(b), q = (u, v) => { const s = Math.sin(u * 127.1 + v * 311.7 + P.seed * 9) * 43758.5453; return s - Math.floor(s) }, e = a - i, f = b - j, s = e * e * (3 - 2 * e), t = f * f * (3 - 2 * f); return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t }
      for (let i = 0, t = 0; i < (P.trees || 0) && t < P.trees * 14; t++) { const x = x0 + 60 + r() * (L - 120), z = -(4.1 + r() ** 1.5 * 96), y = H(x, z), line = P.line || 14; if (y < .8 || y > line || nz(x * .035, z * .06) * .7 + nz(x * .11, z * .16) * .3 < .47 + .22 * y / line || rise(x, z) > .85 || !free(x, z, .55)) continue; const sp = r() > (P.birch ?? .7), s = (sp ? 1.05 + r() * .75 : .62 + r() * .42) * (1 - .35 * y / line); wood.push(x, y - .03, z, s, (r() * 4 | 0) + (sp ? 4 : 0), r() < .5 ? 1 : -1, 0, 0); i++ }

      for (const k in put) { const S = put[k], n = S.length, P4 = new Float32Array(n * 4), Q = new Float32Array(n * 4), C = new Float32Array(n * 4); S.forEach((o, i) => { P4.set([o.x, o.y, o.z, o.s], i * 4); Q.set([o.r, o.bob, o.d, o.v], i * 4); C.set([...o.c, o.share], i * 4) }); const q = mesh(inst(geo[k], n, { iP: P4, iQ: Q, iC: C }), M.still); q.userData.kind = k; g.add(q) }
      if (wood.length) { const n = wood.length / 8, a = new Float32Array(n * 4), b = new Float32Array(n * 4); const o = [...Array(n).keys()].sort((i, j) => wood[j * 8 + 2] - wood[i * 8 + 2]); o.forEach((i, k) => { a.set(wood.slice(i * 8, i * 8 + 4), k * 4); b.set(wood.slice(i * 8 + 4, i * 8 + 8), k * 4) }); const q = mesh(inst(card, n, { iP: a, iQ: b }), M.tree); q.userData.kind = 'tree'; g.add(q) }
      const small = (S, m, order) => { if (!S.length) return; const a = new Float32Array(S.length * 4), b = new Float32Array(S.length * 4); S.forEach((o, i) => { a.set([o.x, o.y, o.z, o.size], i * 4); b.set([...o.c, o.way], i * 4) }); g.add(mesh(inst(bb, S.length, { iP: a, iM: b }), m, order)) }
      small(lamps, M.halo, 20); if (!ice) small(lamps.filter((l) => l.wet), M.streak, 4); if (chim.length) g.add(mesh(inst(bb, chim.length / 4, { iP: new Float32Array(chim) }), M.smoke, 21)); if (beams.length) g.add(mesh(inst(ray, 2, { iP: new Float32Array(beams) }), M.beam, 20))
      const herds = (P.deer || []).map((x) => { const n = 90, a = new Float32Array(n * 4), q = new Float32Array(n * 4), B = []; for (let i = 0; i < n; i++) { const c = Math.floor(r() * 7), bx = x0 + x + (c - 3) * 9 + (r() + r() - 1) * 9, bz = -(3.9 + (c * 5 % 7) * 1.5 + r() * 3.2); B.push({ x: bx, z: bz, v: 0, top: 9.5 + r() * 4, ph: r() * 6.28, s: .56 + r() * .15, d: r(), a: (r() - .5) * 2.4 + (r() < .4 ? 3.14 : 0), wait: r() * .7 }) } const hg = inst(deer, n, { iP: a, iQ: q }); hg.attributes.iP.setUsage(T.DynamicDrawUsage); hg.attributes.iQ.setUsage(T.DynamicDrawUsage); const m = mesh(hg, M.herd); m.userData.kind = 'deer'; g.add(m); return { iP: hg.attributes.iP, iQ: hg.attributes.iQ, B, x: x0 + x, H, first: true } })
      const map = new T.DataTexture(light, MAP_W, MAP_H, T.RGFormat, T.UnsignedByteType); map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true; land.town(map); group.add(g)
      live.set(key, { g, land, map, herds, x0, whales: (P.whales || []).map((x) => ({ x: x0 + x, done: U.uFox.value.x > x0 + x })), birds: (P.birds || []).map((x) => ({ x: x0 + x, done: U.uFox.value.x > x0 + x, y: Math.max(0, H(x0 + x, -4.2)) })) })
    },
    drop(key) { const l = live.get(key); if (!l) return; group.remove(l.g); l.g.traverse((m) => m.isMesh && m.geometry.dispose()); l.land.town(null); l.map.dispose(); live.delete(key) },
    /** s: the fox; tell(what, x): something happened */
    step(dt, s, tell = () => {}) {
      for (const l of live.values()) {
        for (const h of l.herds) { if (Math.abs(s.x - h.x) > 420 && !h.first) continue; h.first = false; let go = 0
          h.B.forEach((b, i) => { const near = s.x - b.x; if (near > -24 - b.d * 8 && near < 260) b.wait -= dt; const run = b.wait < 0; b.v += ((run ? b.top : 0) - b.v) * Math.min(1, dt * 1.6); if (run) { go++; const q = Math.exp(-dt * 2.6); b.a = b.a * q + (1 - q) * .10 * Math.sin(b.ph * .1 + b.d * 9); if (b.a > 3.2) b.a -= 6.283 } b.x += Math.cos(b.a) * b.v * dt; b.z = Math.min(-3.5, b.z - Math.sin(b.a) * b.v * dt); const k = Math.min(1, b.v / 7); b.ph += dt * (1.2 * (1 - k) + k * (9 + b.v * .55)); h.iP.setXYZW(i, b.x, h.H(b.x, b.z) - .015, b.z, b.s); h.iQ.setXYZW(i, b.ph, k, b.a, b.d) })
          h.iP.needsUpdate = h.iQ.needsUpdate = true; if (!h.said && go > 12) { h.said = true; tell('deer', h.x) } }
        for (const w of l.whales) if (!w.done && s.x > w.x - 62) { w.done = true; W.at = w.x - 4; W.t = 0; W.up = W.down = false; tell('whale', w.x) }
        for (const b of l.birds) if (!b.done && s.x > b.x - 17) { b.done = true; uB.value.set(b.x, b.y + .4, -4.5, U.uTime.value); tell('birds', b.x) }
      }
      if (W.at === null) return
      W.t += dt; const k = W.t / 3.3; whale.visible = k < 1; if (k >= 1) { W.at = null; return }
      const size = 8, y = -4 + Math.sin(k * Math.PI) * 9.4, tilt = 1.25 - 2.15 * k * k * (3 - 2 * k), x = W.at + W.t * 8; uW.value.copy(m4().makeTranslation(x, y, -13)).multiply(m4().makeRotationY(-.42)).multiply(m4().makeRotationZ(tilt)).multiply(m4().makeRotationX(.25 + k * 1.9)).multiply(m4().makeScale(size, size, size))
      if (!W.up && y > -1.2) { W.up = true; tell('blow', x + 1.5) } if (!W.down && k > .80) { W.down = true; tell('crash', x + 2) }
    }
  }
  return api
}
/** body, and two wings of two parts; aW: how much a corner belongs to the wing */
function birdShape() {
  const P = [], W = [], I = [], v = (x, y, z, w = 0) => (P.push(x, y, z), W.push(w), W.length - 1); const ring = [[.34, 0], [.22, .075], [.02, .105], [-.18, .07], [-.34, .03]].map(([x, r]) => [0, 1, 2, 3, 4, 5].map((i) => v(x, Math.sin(i / 6 * 6.2832) * r * .9, Math.cos(i / 6 * 6.2832) * r)))
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { const a = ring[i][k], b = ring[i + 1][k], c = ring[i + 1][(k + 1) % 6], d = ring[i][(k + 1) % 6]; I.push(a, b, c, a, c, d) } const t = [v(-.32, .01, .02), v(-.32, .01, -.02), v(-.54, .015, -.10), v(-.54, .015, .10)]; I.push(t[0], t[1], t[2], t[0], t[2], t[3])
  for (const s of [1, -1]) { const q = [v(.15, .04, .06 * s, .3), v(-.15, .04, .06 * s, .3), v(.17, .05, .30 * s, .8), v(-.12, .05, .32 * s, .8), v(.06, .05, .60 * s, 1), v(-.08, .05, .52 * s, 1)]; I.push(q[0], q[2], q[1], q[1], q[2], q[3], q[2], q[4], q[3], q[3], q[4], q[5]) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aW', new T.Float32BufferAttribute(W, 1)); g.setIndex(I); return g }
