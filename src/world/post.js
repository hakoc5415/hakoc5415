// From light to picture. The scene is drawn into a target of its own (real light, more than a screen can show), what is brighter than
// the screen spreads a little, and only then it becomes a picture: contrast, colour, a sharpened enlargement. The target may be smaller
// than the screen, so a weak phone keeps its speed without the picture going soft.
import * as T from 'three'
const VERT = `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`, P = 'precision highp float; varying vec2 vU; uniform sampler2D uS; uniform vec2 uPx;'
const pass = (frag, u = {}) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uS: { value: null }, uPx: { value: new T.Vector2() }, ...u }, vertexShader: VERT, fragmentShader: P + frag })
export class Post {
  constructor(r, light = false) {
    this.r = r; this.scene = new T.Scene(); this.cam = new T.Camera(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.tri = new T.Mesh(g); this.tri.frustumCulled = false; this.scene.add(this.tri); this.light = light
    this.bright = pass(`vec3 q(vec2 o){ vec3 c=texture2D(uS,vU+o*uPx).rgb; float l=max(c.r,max(c.g,c.b)); float k=clamp((l-.62)/.9,0.,1.); return c*k*k*(3.-2.*k)/(1.+l*.25); } void main(){ gl_FragColor=vec4((q(vec2(-1.,-1.))+q(vec2(1.,-1.))+q(vec2(-1.,1.))+q(vec2(1.,1.)))*.25,1.); }`)
    this.down = pass(`void main(){ vec3 c=texture2D(uS,vU).rgb*4.; c+=texture2D(uS,vU+uPx*vec2(-1.,-1.)).rgb+texture2D(uS,vU+uPx*vec2(1.,-1.)).rgb+texture2D(uS,vU+uPx*vec2(-1.,1.)).rgb+texture2D(uS,vU+uPx*vec2(1.,1.)).rgb; gl_FragColor=vec4(c*.125,1.); }`)
    this.up = pass(`uniform sampler2D uT; uniform float uK; void main(){ vec3 c=vec3(0.); c+=texture2D(uS,vU+uPx*vec2(-2.,0.)).rgb+texture2D(uS,vU+uPx*vec2(2.,0.)).rgb+texture2D(uS,vU+uPx*vec2(0.,-2.)).rgb+texture2D(uS,vU+uPx*vec2(0.,2.)).rgb; c+=2.*(texture2D(uS,vU+uPx*vec2(-1.,1.)).rgb+texture2D(uS,vU+uPx*vec2(1.,1.)).rgb+texture2D(uS,vU+uPx*vec2(-1.,-1.)).rgb+texture2D(uS,vU+uPx*vec2(1.,-1.)).rgb); gl_FragColor=vec4(texture2D(uT,vU).rgb+c/12.*uK,1.); }`, { uT: { value: null }, uK: { value: 1 } })
    this.last = pass(/* glsl */`uniform sampler2D uB; uniform float uSharp,uBloom,uT,uStorm,uFade; uniform vec3 uTint;
      vec3 a(vec3 c){ return sqrt(c/(1.+c)); }
      void main(){ vec3 m=a(texture2D(uS,vU).rgb); vec3 n=a(texture2D(uS,vU+vec2(0.,uPx.y)).rgb),s=a(texture2D(uS,vU-vec2(0.,uPx.y)).rgb),e=a(texture2D(uS,vU+vec2(uPx.x,0.)).rgb),w=a(texture2D(uS,vU-vec2(uPx.x,0.)).rgb);
        vec3 lo=min(m,min(min(n,s),min(e,w))),hi=max(m,max(max(n,s),max(e,w))); m=clamp(m+(4.*m-n-s-e-w)*uSharp,lo-.02,hi+.02); m=clamp(m,0.,.9995); m*=m; vec3 c=m/(1.-m);
        c+=texture2D(uB,vU).rgb*uBloom; c*=1.30;
        float l=dot(c,vec3(.25,.60,.15)); { float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b)); c=max(mix(vec3(l),c,1.28+.34*(1.-(hi-lo)/(hi+.001))+.25*uStorm),0.); } c*=mix(vec3(.90,.97,1.10),vec3(1.06,1.01,.94),smoothstep(.02,.9,l));               // cool shadows, warmer lights
        c=c*(1.+c*.14)/(1.+c*.80); c=min(pow(c,vec3(.4545)),1.); c=mix(c,c*c*(3.-2.*c),.50); vec2 q=vU-.5; c*=1.-dot(q,q)*.42; c=mix(c,uTint,uFade);
        float r=fract(sin(dot(gl_FragCoord.xy+uT*61.,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(c+(r-.5)/170.,1.); }`, { uB: { value: null }, uSharp: { value: .12 }, uBloom: { value: .5 }, uT: { value: 0 }, uStorm: { value: 0 }, uFade: { value: 0 }, uTint: { value: new T.Color(0, 0, 0) } })
    this.B = []; this.Q = [] }
  /** w, h: the target of the scene in points; samples: how smooth its edges are */
  size(w, h, samples = 4) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (this.rt && this.rt.width === w && this.rt.height === h && this.rt.samples === samples) return; this.free(); const o = { type: T.UnsignedInt101111Type, format: T.RGBFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, stencilBuffer: false }
    this.rt = new T.WebGLRenderTarget(w, h, { ...o, samples, depthBuffer: true }); let a = Math.ceil(w / 4), b = Math.ceil(h / 4); for (let i = 0; i < 4; i++) { this.B.push(new T.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); if (i < 3) this.Q.push(new T.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); a = Math.max(2, a >> 1); b = Math.max(2, b >> 1) } }
  free() { for (const t of [this.rt, ...this.B, ...this.Q]) t && t.dispose(); this.B = []; this.Q = []; this.rt = null }
  go(m, from, to) { m.uniforms.uS.value = from.texture; m.uniforms.uPx.value.set(1 / from.width, 1 / from.height); this.tri.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam) }
  /** scene light -> picture on the screen, or in `to` */
  finish(to = null) {
    const { B, Q, rt } = this; if (!this.light) { this.go(this.bright, rt, B[0]); for (let i = 1; i < 4; i++) this.go(this.down, B[i - 1], B[i]); for (let i = 2; i >= 0; i--) { this.up.uniforms.uT.value = B[i].texture; this.up.uniforms.uK.value = [1.0, .9, .8][i]; this.go(this.up, i === 2 ? B[3] : Q[i + 1], Q[i]) } this.last.uniforms.uB.value = Q[0].texture }
    else { this.go(this.bright, rt, B[0]); this.go(this.down, B[0], B[1]); this.go(this.down, B[1], B[2]); this.last.uniforms.uB.value = B[2].texture }
    this.go(this.last, rt, to); this.r.setRenderTarget(null) }
}
/** can this phone draw real light? */
export const hdr = (r) => r.extensions.has('EXT_color_buffer_float') || false
