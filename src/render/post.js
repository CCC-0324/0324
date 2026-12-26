// 後製：HDR 場景 → 半解析度起算的 bloom → 色調映射＋調色＋暗角＋噪點一次畫完
import * as THREE from 'three';
import { QUAD, fsMat, G } from './glsl.js';
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.Camera(); this.scene = new THREE.Scene(); this.q = new THREE.Mesh(QUAD, null); this.q.frustumCulled = false; this.scene.add(this.q); this.levels = 5; this.w = this.h = 0; this.type = THREE.HalfFloatType; this.fmt = THREE.RGBAFormat;
    const gl = r.getContext(); this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); if (!this.hdr) this.type = THREE.UnsignedByteType;
    this.maxS = 0; if (this.hdr) { const s = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES); this.maxS = s && s.length ? s[0] : 0; } else this.maxS = 4;
    const u = () => ({ t: { value: null }, px: { value: new THREE.Vector2() } });
    this.pre = fsMat({ uniforms: { ...u(), th: { value: 0.92 } }, fragmentShader: `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float th; vec3 f(vec2 d){ vec3 c=texture(t,vUv+d*px).rgb; c=mix(vec3(0.),clamp(c,vec3(0.),vec3(14.)),vec3(greaterThanEqual(c,vec3(0.)))); float l=max(max(c.r,c.g),c.b); float k=max(0.,l-th); k=k*k/(k+.55); return c*(k/max(l,1e-4))/(1.+l*.12); } void main(){ o=vec4((f(vec2(-1.,-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.,1.)))*.25,1.); }` });
    this.down = fsMat({ uniforms: u(), fragmentShader: `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture(t,vUv).rgb*4.; c+=texture(t,vUv+px*vec2(-1.,-1.)).rgb+texture(t,vUv+px*vec2(1.,-1.)).rgb+texture(t,vUv+px*vec2(-1.,1.)).rgb+texture(t,vUv+px).rgb; o=vec4(c/8.,1.); }` });
    this.up = fsMat({ uniforms: { ...u(), k: { value: 1 } }, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, fragmentShader: `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=texture(t,vUv+px*vec2(-1.,0.)).rgb*2.+texture(t,vUv+px*vec2(1.,0.)).rgb*2.+texture(t,vUv+px*vec2(0.,1.)).rgb*2.+texture(t,vUv+px*vec2(0.,-1.)).rgb*2.+texture(t,vUv+px*vec2(-.5,.5)).rgb+texture(t,vUv+px*vec2(.5,.5)).rgb+texture(t,vUv+px*vec2(.5,-.5)).rgb+texture(t,vUv+px*vec2(-.5,-.5)).rgb; o=vec4(c/12.*k,1.); }` });
    this.fin = fsMat({ uniforms: { t: { value: null }, b: { value: null }, uT: G.uT, uBloom: { value: 0.72 }, uVig: { value: 0.42 }, uExp: { value: 1.09 }, uTint: { value: new THREE.Vector4(0, 0, 0, 0) }, uDes: { value: 0 }, uAsp: { value: 1 }, uRaw: { value: 0 }, uHurt: { value: 0 }, uInk: { value: 0 }, uPan: { value: new THREE.Vector2() }, uPap: { value: 1 }, uFlip: G.uFlip, uWick: { value: new THREE.Vector3(.5, .5, 1) }, nz: G.tNoise }, fragmentShader: `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D t,b,nz; uniform vec2 uPan; uniform float uPap,uFlip,uT,uBloom,uVig,uExp,uDes,uAsp,uRaw,uHurt,uInk; uniform vec3 uWick; uniform vec4 uTint;
      vec3 tm(vec3 x){ return clamp((x*(2.35*x+.06))/(x*(2.20*x+.62)+.13),0.,1.); }
      void main(){ vec3 c=texture(t,vUv).rgb; if(uRaw>.5){ o=vec4(c,1.); return; }
        // 墨線：比旁邊暗的那一側積墨，亮的角色外面自然有一圈濃墨
        float pk=uPap*step(uFlip,.5); if(pk>.01){ vec2 e=vec2(textureSize(t,0)); e=vec2(1.5*max(1.,e.y/1100.))/e; vec3 lw=vec3(.30,.55,.15); float l0=sqrt(max(0.,dot(c,lw))), l1=dot(max(texture(t,vUv+e).rgb,vec3(0.)),lw), l2=dot(max(texture(t,vUv+vec2(-e.x,e.y)).rgb,vec3(0.)),lw), l3=dot(max(texture(t,vUv+vec2(e.x,-e.y)).rgb,vec3(0.)),lw), l4=dot(max(texture(t,vUv-e).rgb,vec3(0.)),lw); float mx=sqrt(max(max(l1,l2),max(l3,l4))); c*=1.-pk*.62*smoothstep(.07,.34,min(mx,.95)-l0); }
        c+=texture(b,vUv).rgb*uBloom; c*=uExp; vec2 q=vUv-.5; q.x*=mix(1.,uAsp,.5); q.y*=mix(1.,1./uAsp,.5); float v=dot(q,q)*mix(1.,.72,smoothstep(.0,-.45,vUv.y-.5)); vec2 pp=vec2(vUv.x*uAsp,vUv.y)/max(1.,uAsp)*1.25+uPan; float n0=texture(nz,pp*1.7).r, n1=texture(nz,pp*vec2(1.6,9.5)).g, n2=texture(nz,pp*vec2(10.5,2.1)+.37).b; c*=1.-uVig*smoothstep(.10,.62,v+(texture(nz,vUv*vec2(uAsp,1.)*.55).r-.5)*.20*uPap); c*=1.+.10*dot(vUv-.5,vec2(-.75,.95));
        // 分離色調：暗部偏石青、亮部偏月白
        float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(c,c*vec3(.82,.96,1.22),(1.-smoothstep(0.,.35,l))*.55); c=mix(c,vec3(l)*vec3(.75,.9,1.15),uDes); c=tm(c);
        // 紙：暗部收成幾階墨色，階與階之間照紙的吸水不勻暈開；整張有纖維紋
        if(pk>.01){ float L=sqrt(max(1e-4,dot(c,vec3(.30,.55,.15)))), j=(n0-.5)*1.3; float st=L*7.+j, qv=(floor(st)+smoothstep(.28,.72,fract(st))-j)/7.; float m=clamp(qv/L,.70,1.35); c*=mix(1.,m*m,pk*.60*(1.-smoothstep(.34,.62,L))); float fb=(n1+n2-1.)*.62+(n0-.5)*.35; c*=1.+fb*pk*.42*(1.-.55*smoothstep(.25,.8,L)); c=mix(c,c*vec3(1.06,1.,.90),pk*.5*smoothstep(.35,.85,L)); }
        c=mix(c,uTint.rgb,uTint.a); c+=vec3(.35,.02,.05)*uHurt*smoothstep(.12,.55,v);
        // 墨從四邊暈進來，燈的位置最後才淹沒；收的時候反過來，先從燈邊讓開
        if(uInk>.001){ vec2 p=vUv-vec2(.5,.52); p.x*=uAsp; float n=texture(nz,p*.34+.31).r*.50+texture(nz,p*.93+.7).g*.28+texture(nz,p*2.7).b*.14+texture(nz,p*7.1).r*.08; float R=.5*length(vec2(uAsp,1.)); float th=(1.-length(p)/R)*.80+smoothstep(.22,.78,n)*.30; float u=uInk*1.18; vec2 g=mat2(.80,.60,-.60,.80)*p; float gr=texture(nz,g*vec2(.42,5.2)+.17).g*.62+texture(nz,g*vec2(1.3,13.)).b*.38; float k=smoothstep(th-.012+gr*.075,th+.030+gr*.075,u), wet=smoothstep(th-.20,th+.02,u); c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(.30,.31,.34),wet*.72); float fly=smoothstep(.60,.72,gr)*smoothstep(th+.16,th+.04,u)*k; c=mix(c,vec3(.0062,.0054,.0048)*(.8+.4*n)+vec3(.016,.017,.019)*fly,k); /* 蓋滿的時候留一盞燈火，接到下一個場景 */ vec2 lq=vUv-uWick.xy; lq.x*=uAsp; lq.y*=.82; float ld=length(lq), fk=.86+.14*sin(uT*8.)*sin(uT*5.3); c+=(vec3(1.,.50,.12)*exp(-ld*ld*900.)*.85+vec3(1.,.9,.66)*exp(-ld*ld*9000.)+vec3(.30,.11,.02)*exp(-ld*ld*(46.+70.*n))*.55*(.72+.5*texture(nz,p*4.3).b))*k*fk*uWick.z*smoothstep(.45,.95,uInk); }
        c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453); o=vec4(c+(n-.5)*.018,1.); }` });
  }
  resize(w, h, samples, levels) {
    this.w = w; this.h = h; this.levels = levels; this.rt?.dispose(); this.bl?.forEach(t => t.dispose()); const s = Math.min(samples, this.maxS);
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: this.type, format: this.fmt, samples: s, depthBuffer: true, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.bl = []; let a = w, b = h;
    for (let i = 0; i < levels; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.bl.push(new THREE.WebGLRenderTarget(a, b, { type: this.type, format: this.fmt, depthBuffer: false })); } this.fin.uniforms.uAsp.value = w / h;
  }
  pass(m, src, dst, pw, ph) { this.q.material = m; m.uniforms.t.value = src; if (m.uniforms.px) m.uniforms.px.value.set(pw, ph); this.r.setRenderTarget(dst); this.r.render(this.scene, this.cam); }
  render(out = null) {
    const B = this.bl, r = this.r, ac = r.autoClear; r.autoClear = false; this.pass(this.pre, this.rt.texture, B[0], 0.5 / B[0].width, 0.5 / B[0].height);
    for (let i = 1; i < B.length; i++) this.pass(this.down, B[i - 1].texture, B[i], 1 / B[i - 1].width, 1 / B[i - 1].height);
    for (let i = B.length - 1; i > 0; i--) { this.up.uniforms.k.value = 0.86; this.pass(this.up, B[i].texture, B[i - 1], 1 / B[i].width, 1 / B[i].height); }
    this.fin.uniforms.b.value = B[0].texture; this.pass(this.fin, this.rt.texture, out); r.autoClear = ac;
  }
}
