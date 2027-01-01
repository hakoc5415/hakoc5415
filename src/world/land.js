// The unrolled coast of one place: heights, normals, open sky, moonlight and bare rock are baked (tools/land.py, tools/skin.py), the fox lights it live.
import * as T from 'three'
import { mat, img } from './glsl.js'
const H_W = 1024, H_H = 192, R0 = 10                         // columns and rows of the heights; the first rows lie behind every camera
let base_, snow, rock, fine = 1.35
const dark = new T.DataTexture(new Uint8Array(2), 1, 1, T.RGFormat, T.UnsignedByteType); dark.needsUpdate = true

/** one net for all places. Column by column, so that each land draws only the columns that are its own */
const grid = (q) => {
  const xs = []; for (let x = -60; x < 190; x += 1.6 * q) xs.push(x); for (let x = 190; x < 400; x += 3.2 * q) xs.push(x); for (let x = 400; x <= 1120; x += 6.4 * q) xs.push(x)
  const n = xs.length, R = H_H - R0, pos = new Float32Array(n * R * 3), ix = new Uint32Array((n - 1) * (R - 1) * 6); let k = 0; for (let c = 0; c < n; c++) for (let r = 0; r < R; r++) { pos[k++] = xs[c]; pos[k++] = 0; pos[k++] = r + R0 }
  k = 0; for (let c = 0; c < n - 1; c++) for (let r = 0; r < R - 1; r++) { const a = c * R + r, b = a + R; ix[k++] = a; ix[k++] = b; ix[k++] = a + 1; ix[k++] = b; ix[k++] = b + 1; ix[k++] = a + 1 }
  return { xs, per: (R - 1) * 6, pos: new T.BufferAttribute(pos, 3), ix: new T.BufferAttribute(ix, 1) } }
const own = () => { const g = new T.BufferGeometry(); g.setAttribute('position', base_.pos); g.setIndex(base_.ix); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6); return g }
/** how close the columns stand: 1 is as close as the data. Gives back true when the net has changed */
export const weave = (q) => { if (q === fine) return false; fine = q; if (base_) base_ = grid(q); return !!base_ }
export const pixels = (bmp) => { const c = new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0); return g.getImageData(0, 0, bmp.width, bmp.height).data }

const VERT = /* glsl */`uniform sampler2D uH,uZ; uniform float uX0,uAt,uLen; uniform vec2 uEdge; varying vec3 vP; varying vec2 vT; varying float vE;
  void main(){ float wx=clamp(uAt+position.x,uEdge.x,uEdge.y), x=clamp(wx-uX0,0.,uLen); ivec2 c=ivec2(clamp(x/uLen*${H_W}.,0.,${H_W - 1}.),position.z); float fx=x/uLen*${H_W}.-float(c.x); float y=mix(texelFetch(uH,c,0).r,texelFetch(uH,ivec2(min(c.x+1,${H_W - 1}),c.y),0).r,fx); float z=texelFetch(uZ,ivec2(c.y,0),0).r; float e0=clamp((wx-uEdge.x)/64.,0.,1.), e1=clamp((uEdge.y-wx)/64.,0.,1.), k0=e0*e0*(3.-2.*e0), k1=e1*e1*(3.-2.*e1); vE=(y+4.)*(6.*e0*(1.-e0)*k1-6.*e1*(1.-e1)*k0)/64.; y=mix(-4.,y,k0*k1); vP=vec3(x+uX0,y,z); vT=vec2((x/uLen*2048.+.5)/2048.,(position.z*2.+.5)/384.); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`
const FRAG = /* glsl */`uniform sampler2D uN,uM,uSnow,uRock,uTown; uniform float uX0,uLen; uniform vec2 uEdge; varying vec3 vP; varying vec2 vT; varying float vE;
  vec3 frozen(vec3 c,vec3 amb,vec3 g,vec3 sn,float moon,float ice){                     // lakes: black ice, white cracks, blown snow, and the sky in it
    vec3 V=normalize(vP-uEye); vec2 q=vP.xz, w=q*.11+vec2(n2(q*.19),n2(q*.19+9.))*.9, i=floor(w), f=fract(w); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); float d=length(o+vec2(h2(i+o),h2(i+o+31.))-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; }
    float cr=smoothstep(.045,0.,b-a)*.8, dr=smoothstep(.40,.72,n2(q*vec2(.05,.09)+4.)*.7+sn.b*.45); vec3 nn=normalize(vec3((sn.r-.5)*.10,1.,(sn.g-.5)*.10)), r=reflect(V,nn); r.y=abs(r.y); float fr=.04+.96*pow(1.-clamp(-dot(nn,V),0.,1.),5.);
    vec3 rc=sky(r)+texture2D(uSkyA,vec2(atan(r.x,-r.z)/3.6+.5,sqrt(clamp(r.y,0.,1.)))).rgb; vec3 k=mix(vec3(.008,.040,.058)+uHor*.20+g*.10,rc,fr)+(amb*.30+g*.5)*cr*(1.-dr); vec3 hv=normalize(uMoon-V); k+=uMoonC*pow(max(dot(nn,hv),0.),300.)*1.4; vec3 sw=vec3(.56,.625,.72)*(amb+uMoonC*.5*moon+g); return mix(c,mix(k,sw,dr*.85),ice); }
  void main(){
    if(vP.y<.72){ float e=min(vP.x-uEdge.x,uEdge.y-vP.x)-3.; if(e<16.&&e<8.*n2(vP.xz*.11)+4.*n2(vP.xz*.37)+1.6*n2(vP.xz*1.3)) discard; }
    vec3 b=texture2D(uN,vT).rgb, m=texture2D(uM,vT).rgb; vec2 nx=b.rg*2.-1.; vec3 n=normalize(vec3(nx.x-vE,sqrt(max(.02,1.-dot(nx,nx))),nx.y)); float open=b.b, moon=m.r, dist=length(vP-uEye), st=1.-n.y, fd=exp(-dist*.011);
    vec3 sn=texture2D(uSnow,vP.xz*.085).rgb, sw=texture2D(uSnow,vec2(vP.x*.034+vP.z*.012,vP.z*.075)).rgb; vec2 rp=abs(n.x)>abs(n.z)?vP.zy:vP.xy; vec3 rk=texture2D(uRock,rp*.036).rgb;
    float bare=smoothstep(.215,.325,m.g*.9-.1+(rk.b-.43)*.26); bare=max(bare,smoothstep(.9,.15,vP.y)*.75*smoothstep(-.1,.1,.52-sn.b)); float ice=smoothstep(.66,.44,vP.y)*smoothstep(.030,.006,st); bare*=1.-ice;
    // who was here before: a ski track, or the small feet of a hare or a fox, along the near side of the way
    vec2 tr=vec2(0.); float trk=0.; if(vP.z>.8&&vP.z<17.&&dist<60.&&bare<.5&&uAut<.5){ float w=vP.x/170., i=floor(w), h=h1(i+3.), f=fract(w), z0=6.2+2.8*sin(vP.x*.031+h*40.)+1.3*sin(vP.x*.083+h*9.), dz=vP.z-z0, e=smoothstep(0.,.08,f)*smoothstep(1.,.92,f)*(1.-ice)*smoothstep(60.,34.,dist);
      if(h<.46){ float a=abs(abs(dz)-.17); trk=smoothstep(.085,.045,a)*e; tr=vec2(0.,sign(abs(dz)-.17)*sign(dz)*smoothstep(.0,.05,a)*smoothstep(.10,.05,a))*e; float po=vP.x*.42, side=step(.5,fract(po*.5)); trk=max(trk,e*.8*smoothstep(.075,.03,length(vec2((fract(po)-.5)/.42,dz-(side*2.-1.)*.52)))); }
      else if(h<.86){ float k=h<.66?1.15:.62, u=vP.x*k, q=floor(u), sd=mod(q,2.)*2.-1.; vec2 o=vec2((fract(u)-.5)/k,dz-sd*.085*(h<.66?1.:2.2)); if(h>=.66) o.y=abs(dz)-.10; float d=length(o*vec2(h<.66?1.:.62,1.)); trk=smoothstep(.115,.07,d)*e; tr=normalize(o+1e-4)*smoothstep(.05,.09,d)*smoothstep(.14,.10,d)*e; } }
    vec2 dn=mix((sn.rg-.5)*.95*fd+(sw.rg-.5)*(.45+.65*fd),(rk.rg-.5)*2.5,bare); vec3 N=normalize(n+vec3(dn.x,0.,dn.y));
    vec3 al=mix(vec3(.56,.625,.72)*(.86+.3*(sn.b-.43)+.16*(sw.b-.43)),vec3(.066,.068,.074)*(.20+1.9*m.b)*(.30+1.6*rk.b),bare);
    float tun=0.; if(uAut>.01){ float q=n2(vP.xz*.045)*.55+n2(vP.xz*.17+7.)*.28+sn.b*.34; tun=uAut*smoothstep(.40,.56,q+.25*st)*(1.-bare*.7)*(1.-ice); float w=n2(vP.xz*.07+21.), u=n2(vP.xz*.31+3.), g3=n2(vP.xz*vec2(2.1,3.4)), g4=n2(vP.xz*6.3+5.); vec3 he=mix(vec3(.190,.040,.020),vec3(.265,.150,.042),smoothstep(.35,.7,w)); he=mix(he,vec3(.070,.072,.026),smoothstep(.45,.75,u)*.85); float nr=exp(-dist*.030); he*=mix(.86,.30+.75*g3+.55*g4*g4,nr)*mix(.92,.55+.75*sn.r,.35+.65*nr); he=mix(he,vec3(.50,.55,.64),smoothstep(.60,.86,n2(vP.xz*.9+3.)*.55+sn.b*.45)*.30*exp(-dist*.02)); al=mix(al,he,tun); }
    N=normalize(N+vec3(tr.x,0.,tr.y)*.9); al*=1.-.42*trk;
    float mo=clamp((dot(N,uMoon)+.06)/1.06,0.,1.)*moon; vec3 amb=mix(uHor,uZen*3.2,.5+.5*N.y)*(.10+.80*open*open)+uWarm*.24*open*clamp(dot(N,uWarmDir)*.94+.24*N.y,0.,1.)+uS1*uSkyK*.060*open*(.4+.6*N.y);
    vec2 fs=(vP.xz-uFox.xz+vec2(.5,.15))*vec2(.50,1.05); float fh=max(0.,uFox.y-1.05-vP.y), foot=1.-.62*exp(-dot(fs,fs)*(1.1/(1.+fh*.5)))*exp(-fh*.55); vec3 g=glow(vP,N,.35), c=al*((amb+uMoonC*mo*.80)*foot+g*1.12*(.4+.6*foot));
    if(vP.z<-3.&&vP.z>-99.){ vec2 tw=texture2D(uTown,vec2((vP.x-uX0)/uLen,(-3.-vP.z)/96.)).rg; tw*=tw; c+=al*vec3(1.,.48,.17)*(tw.r+tw.g*smoothstep(0.,1.,(uFox.x-vP.x+15.)*.10))*3.6*(.55+.45*N.y); }
    if(dist<40.&&bare<.5&&tun<.5){ vec3 V=normalize(uEye-vP); vec2 q=vP.xz*13., id=floor(q); float h=h2(id), dot_=smoothstep(.34,.05,length(fract(q)-.5)); vec3 mi=normalize(vec3(h2(id+7.)-.5,.55,h2(id+13.)-.5)); float sp=pow(max(dot(mi,normalize(V+uMoon)),0.),220.)*step(.72,h), sg=pow(max(dot(mi,normalize(V+normalize(uFox+vec3(-4.,3.,0.)-vP))),0.),160.)*step(.55,h); c+=(vec3(.9,.95,1.)*sp*mo*4.+g*sg*10.)*dot_*smoothstep(40.,8.,dist)*(1.-bare*2.); }
    if(ice>.01) c=frozen(c,amb,g,sn,moon,ice);
    gl_FragColor=show(haze(c,vP),1.); }`

export async function land(name, base = './', J) {
  const [hb, nt, mt] = await Promise.all([img(`${base}land/${name}.h.webp`, { raw: true }), img(`${base}land/${name}.n.webp`, { clamp: true, aniso: 4 }), img(`${base}land/${name}.m.webp`, { clamp: true, aniso: 2 })])
  snow ||= await img(base + 'land/snow.webp', { aniso: 2 }); rock ||= await img(base + 'land/rock.webp', { aniso: 2 }); base_ ||= grid(fine)
  const px = pixels(hb), f = new Float32Array(H_W * H_H); for (let i = 0; i < f.length; i++) f[i] = J.lo + (px[i * 4] * 256 + px[i * 4 + 1]) / 65535 * (J.hi - J.lo)
  const ht = new T.DataTexture(f, H_W, H_H, T.RedFormat, T.FloatType); ht.minFilter = ht.magFilter = T.NearestFilter; ht.needsUpdate = true
  const rz = new Float32Array(J.rows.slice(0, H_H)), zt = new T.DataTexture(rz, H_H, 1, T.RedFormat, T.FloatType); zt.needsUpdate = true
  const m = mat({ uniforms: { uH: { value: ht }, uZ: { value: zt }, uN: { value: nt }, uM: { value: mt }, uSnow: { value: snow }, uRock: { value: rock }, uTown: { value: dark }, uX0: { value: 0 }, uAt: { value: 0 }, uLen: { value: J.len }, uEdge: { value: new T.Vector2(0, J.len) } }, vertexShader: VERT, fragmentShader: FRAG })
  const me = new T.Mesh(own(), m); me.frustumCulled = false; me.renderOrder = 1; let e0 = 0, e1 = J.len
  return {
    J, tex: [ht, zt, nt, mt], mesh: me, height: f, rows: rz, /** q: the scene this land is used for */ place(q) { m.uniforms.uX0.value = q.off; e0 = q.x0; e1 = q.x1; m.uniforms.uEdge.value.set(e0, e1) }, town(t) { m.uniforms.uTown.value = t || dark }, net() { me.geometry = own() },
    at(x) { const a = m.uniforms.uAt.value = Math.floor(x / 6.4) * 6.4, { xs, per } = base_; let i = 0, j = xs.length - 1; while (i < j && a + xs[i + 1] <= e0) i++; while (j > i && a + xs[j - 1] >= e1) j--; me.geometry.setDrawRange(i * per, (j - i) * per) },
    free() { ht.dispose(); nt.dispose(); mt.dispose(); zt.dispose(); m.dispose() },
    h(x, z) { let r = 0; while (r < H_H - 2 && rz[r + 1] > z) r++; const c = Math.max(0, Math.min(H_W - 2, x / J.len * H_W)), i = c | 0, u = c - i, v = Math.max(0, Math.min(1, (rz[r] - z) / (rz[r] - rz[r + 1]))), q = (a) => f[a * H_W + i] * (1 - u) + f[a * H_W + i + 1] * u; return q(r) * (1 - v) + q(r + 1) * v } } }
