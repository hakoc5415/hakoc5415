// The unrolled coast of one place: heights, normals, open sky and moonlight are baked (tools/land.py), the fox lights it live.
import * as T from 'three'; import { mat, img } from './glsl.js'
const H_W = 1024, H_H = 192
let geo, snow, rock, fine = 1.35; const dark = new T.DataTexture(new Uint8Array(2), 1, 1, T.RGFormat, T.UnsignedByteType); dark.needsUpdate = true
const grid = (q) => {                                     // columns: close near the fox, wide apart far ahead
  const xs = []; for (let x = -72; x < 232; x += 1.6 * q) xs.push(x); for (let x = 232; x < 440; x += 3.2 * q) xs.push(x); for (let x = 440; x <= 1180; x += 6.4 * q) xs.push(x)
  const n = xs.length, R = H_H, pos = new Float32Array(n * R * 3), ix = []; let k = 0
  for (let r = 0; r < R; r++) for (let c = 0; c < n; c++) { pos[k++] = xs[c]; pos[k++] = 0; pos[k++] = r }
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < n - 1; c++) { const a = r * n + c, b = a + n; ix.push(a, a + 1, b, a + 1, b + 1, b) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6); return g }
/** how close the columns stand: 1 is as close as the data */
export const weave = (q) => { if (q === fine) return geo; fine = q; return geo = grid(q) }
export const pixels = (bmp) => { const c = new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0); return g.getImageData(0, 0, bmp.width, bmp.height).data }
export async function land(name, base = './', J) {
  const [hb, nt, mt] = await Promise.all([img(`${base}land/${name}.h.webp`, { raw: true }), img(`${base}land/${name}.n.webp`, { clamp: true, aniso: 8 }), img(`${base}land/${name}.m.webp`, { clamp: true })])
  snow ||= await img(base + 'land/snow.webp', { aniso: 4 }); rock ||= await img(base + 'land/rock.webp', { aniso: 4 }); geo ||= grid(fine)
  const px = pixels(hb), f = new Float32Array(H_W * H_H); for (let i = 0; i < f.length; i++) f[i] = J.lo + (px[i * 4] * 256 + px[i * 4 + 1]) / 65535 * (J.hi - J.lo)
  const ht = new T.DataTexture(f, H_W, H_H, T.RedFormat, T.FloatType); ht.minFilter = ht.magFilter = T.NearestFilter; ht.needsUpdate = true
  const rz = new Float32Array(J.rows.slice(0, H_H)), zt = new T.DataTexture(rz, H_H, 1, T.RedFormat, T.FloatType); zt.needsUpdate = true
  const m = mat({ uniforms: { uH: { value: ht }, uZ: { value: zt }, uN: { value: nt }, uM: { value: mt }, uSnow: { value: snow }, uRock: { value: rock }, uTown: { value: dark }, uX0: { value: 0 }, uAt: { value: 0 }, uLen: { value: J.len } },
    vertexShader: /* glsl */`uniform sampler2D uH,uZ; uniform float uX0,uAt,uLen; varying vec3 vP; varying vec2 vT;
      void main(){ float x=clamp(uAt+position.x-uX0,0.,uLen); ivec2 c=ivec2(clamp(x/uLen*${H_W}.,0.,${H_W - 1}.),position.z); float fx=x/uLen*${H_W}.-float(c.x); float y=mix(texelFetch(uH,c,0).r,texelFetch(uH,ivec2(min(c.x+1,${H_W - 1}),c.y),0).r,fx); float z=texelFetch(uZ,ivec2(c.y,0),0).r; vP=vec3(x+uX0,y,z); vT=vec2((x/uLen*2048.+.5)/2048.,(position.z*2.+.5)/384.); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: /* glsl */`uniform sampler2D uN,uM,uSnow,uRock,uTown; uniform float uX0,uLen; varying vec3 vP; varying vec2 vT;
      void main(){ vec3 b=texture2D(uN,vT).rgb; vec2 nx=b.rg*2.-1.; vec3 n=normalize(vec3(nx.x,sqrt(max(.02,1.-dot(nx,nx))),nx.y)); float open=b.b, moon=texture2D(uM,vT).r; float dist=length(vP-uEye);
        float st=1.-n.y; vec3 sn=texture2D(uSnow,vP.xz*.085).rgb; vec3 s2=texture2D(uSnow,vP.zx*.0131+.3).rgb; vec2 rp=abs(n.x)>abs(n.z)?vP.zy:vP.xy; vec3 rk=texture2D(uRock,rp*.052).rgb; vec3 r2=texture2D(uRock,rp*.0125+.4).rgb;
        float ledge=n2(vec2((vP.x+vP.z)*.10,vP.y*.62+n2(vP.xz*.05)*6.)); float bare=smoothstep(.22,.33,st+(r2.b-.43)*.42+(rk.b-.43)*.20-(open-.6)*.10+(ledge-.55)*.17); bare=max(bare,smoothstep(.9,.15,vP.y)*.75*smoothstep(-.1,.1,.4-sn.b+.12));
        float ice=smoothstep(.66,.44,vP.y)*smoothstep(.030,.006,st); bare*=1.-ice; float fd=exp(-dist*.011); vec2 dn=mix((sn.rg-.5)*.95*fd+(s2.rg-.5)*.80+(texture2D(uSnow,vec2(vP.x*.034+vP.z*.012,vP.z*.075)).rg-.5)*.7*fd,(rk.rg-.5)*1.5+(r2.rg-.5)*2.4,bare); vec3 N=normalize(n+vec3(dn.x,0.,dn.y));
        vec3 al=mix(vec3(.56,.625,.72)*(.86+.3*(sn.b-.43)),vec3(.062,.066,.074)*smoothstep(.12,.95,r2.b)*2.1*(.35+1.5*rk.b),bare);
        float mo=clamp((dot(N,uMoon)+.06)/1.06,0.,1.)*moon; vec3 amb=mix(uHor,uZen*3.2,.5+.5*N.y)*(.10+.80*open*open); amb+=uWarm*.20*open*clamp(dot(N,normalize(uWarmDir+vec3(0.,.25,0.))),0.,1.);
        amb+=uS1*uSkyK*.055*open*(.4+.6*N.y);
        vec2 fs=(vP.xz-uFox.xz+vec2(.5,.15))*vec2(.50,1.05); float fh=max(0.,uFox.y-1.05-vP.y); float foot=1.-.62*exp(-dot(fs,fs)*(1.1/(1.+fh*.5)))*exp(-fh*.55); vec3 c=al*(amb+uMoonC*mo*.74)*foot; vec3 g=glow(vP,N,.35); c+=al*g*1.12*(.4+.6*foot); if(vP.z<-3.&&vP.z>-99.){ vec2 tw=texture2D(uTown,vec2((vP.x-uX0)/uLen,(-3.-vP.z)/96.)).rg; tw*=tw; c+=al*vec3(1.,.50,.20)*(tw.r+tw.g*smoothstep(0.,1.,(uFox.x-vP.x+15.)*.10))*3.1*(.55+.45*N.y); }
        if(bare<.5){ vec3 V=normalize(uEye-vP); vec2 q=vP.xz*13.; vec2 id=floor(q); float h=h2(id); vec3 m=normalize(vec3(h2(id+7.)-.5,.55,h2(id+13.)-.5)); vec3 hv=normalize(V+uMoon); float sp=pow(max(dot(m,hv),0.),220.)*step(.72,h)*smoothstep(.34,.05,length(fract(q)-.5)); vec3 fl=normalize(V+normalize(uFox+vec3(-4.,3.,0.)-vP)); float sg=pow(max(dot(m,fl),0.),160.)*step(.55,h)*smoothstep(.34,.05,length(fract(q)-.5)); float nr=smoothstep(42.,8.,dist); c+=(vec3(.9,.95,1.)*sp*mo*2.6+g*sg*7.)*nr*(1.-bare*2.); }
        if(ice>.01){ vec3 V=normalize(vP-uEye); vec2 q=vP.xz; float cr=0.; for(int k=0;k<2;k++){ float z=k==0?.11:.27; vec2 w=q*z+vec2(n2(q*z*1.7),n2(q*z*1.7+9.))*.9; vec2 i=floor(w),f=fract(w); float a=9.,b2=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); float d2=length(g+vec2(h2(i+g),h2(i+g+31.))-f); if(d2<a){b2=a;a=d2;} else if(d2<b2)b2=d2; } cr+=smoothstep(.045,.0,b2-a)*(k==0?.7:.35); } float dr=smoothstep(.40,.72,n2(q*vec2(.05,.09)+4.)*.7+n2(q*.31)*.3); vec3 nn=normalize(vec3((sn.r-.5)*.10,1.,(sn.g-.5)*.10)); vec3 r=reflect(V,nn); r.y=abs(r.y); float fr=.04+.96*pow(1.-clamp(-dot(nn,V),0.,1.),5.); vec3 rc=sky(r)+texture2D(uSkyA,vec2(atan(r.x,-r.z)/3.6+.5,sqrt(clamp(r.y,0.,1.)))).rgb; vec3 ic=mix(vec3(.010,.040,.055)+uHor*.20+g*.10,rc,fr)+(amb*.30+g*.5)*cr*(1.-dr); vec3 hv=normalize(uMoon-V); ic+=uMoonC*pow(max(dot(nn,hv),0.),300.)*1.2; vec3 sw=vec3(.56,.625,.72)*(amb+uMoonC*.5*moon+g); c=mix(c,mix(ic,sw,dr*.85),ice); } c=haze(c,vP); gl_FragColor=show(c,1.); }` })
  const me = new T.Mesh(geo, m); me.frustumCulled = false
  return { J, tex: [ht, zt, nt, mt], mesh: me, height: f, rows: rz, place(x0) { m.uniforms.uX0.value = x0 }, town(t) { m.uniforms.uTown.value = t || dark }, at(x) { m.uniforms.uAt.value = Math.floor(x / 6.4) * 6.4 }, free() { ht.dispose(); nt.dispose(); mt.dispose(); m.dispose() },
    h(x, z) { let r = 0; while (r < H_H - 2 && rz[r + 1] > z) r++; const c = Math.max(0, Math.min(H_W - 2, x / J.len * H_W)), i = c | 0, u = c - i, v = Math.max(0, Math.min(1, (rz[r] - z) / (rz[r] - rz[r + 1]))); const q = (a) => f[a * H_W + i] * (1 - u) + f[a * H_W + i + 1] * u; return q(r) * (1 - v) + q(r + 1) * v } }
}
