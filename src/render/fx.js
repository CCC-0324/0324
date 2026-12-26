// 粒子、貼地圖形、光絲、傷害數字。全部是固定容量的 instanced 環形緩衝，CPU 只寫入新生的。
import * as THREE from 'three';
import { mat, G } from './glsl.js';
const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const PMA = { side: THREE.DoubleSide, /* 貼地的面朝下繞，單面會整個被剔除 */ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation };
export const HOLD = { on: false }; // 標準鏡頭跳過繪製的那幾格不能清掉待上傳範圍，否則特效永遠不會出現
class Ring { // 環形實例緩衝
  constructor(geo, names, cap) {
    this.cap = cap; this.st = names.length * 4; this.d = new Float32Array(cap * this.st); this.ib = new THREE.InstancedInterleavedBuffer(this.d, this.st, 1).setUsage(THREE.DynamicDrawUsage); names.forEach((n, i) => geo.setAttribute(n, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4))); this.geo = geo; geo.instanceCount = 0; this.h = 0; this.a = 0; this.b = 0; this.full = false; this.lim = cap; this.dirty = false; this.last = -99;
  }
  next() { const i = this.h; this.h = (this.h + 1) % this.lim; if (this.h === 0) this.full = true; if (!this.dirty) { this.a = i; this.b = i; this.dirty = true; this.wrap = false; } else if (i < this.a) this.wrap = true; else this.b = Math.max(this.b, i); return i * this.st; }
  flush(t, life = 6) { if (HOLD.on) return; const s = this.st; if (this.dirty) { this.ib.clearUpdateRanges(); if (this.wrap) this.ib.addUpdateRange(0, this.lim * s); else this.ib.addUpdateRange(this.a * s, (this.b - this.a + 1) * s); this.ib.needsUpdate = true; this.dirty = false; this.last = t; } this.geo.instanceCount = t - this.last > life ? 0 : this.full ? this.lim : this.h; }
  live(t) { let n = 0; for (let i = 0; i < this.lim; i++) { const o = i * this.st, k = t - this.d[o + 3]; if (this.d[o + 7] > 0 && k >= 0 && k < this.d[o + 7]) n++; } return n; } // 還活著的粒子數（量測用）
  setLimit(n) { n = Math.min(this.cap, n); if (n !== this.lim) { this.lim = n; this.h = 0; this.full = false; } }
}

// ---- 粒子 ----
export const P = { GLOW: 0, SPARK: 1, SMOKE: 2, FLAME: 3, SHARD: 4, LEAF: 5, RING: 6, FEATHER: 7, PAPER: 8, BOLT: 9, SLASH: 10, SPLAT: 11, BUBBLE: 12, DUST: 13, STAR: 14, SPIRIT: 15 };
export class Particles {
  constructor(tex, scene) {
    const g = quad(); this.r = new Ring(g, ['pA', 'pB', 'pC', 'pD', 'pE'], 3000);
    this.mesh = new THREE.Mesh(g, mat({ ...PMA, uniforms: { t: { value: tex } }, vertexShader: `in vec3 position; in vec4 pA,pB,pC,pD,pE; uniform mat4 viewMatrix,projectionMatrix; out vec2 u; out vec4 c; out float ag; out vec3 vW; flat out float vk;
      void main(){ float t=uT-pA.w, L=pB.w, k=t/L; if(k<0.||k>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
        float dr=pE.y; float e=dr>.01?(1.-exp(-dr*t))/dr:t; vec3 v0=pB.xyz; vec3 p=pA.xyz+v0*e; p.y-=.5*pE.x*t*t; vec3 vel=v0*exp(-dr*t); vel.y-=pE.x*t; float sd=pC.w;
        if(pE.w>1.5){ p.xz+=vec2(sin(t*2.6+sd*40.),cos(t*2.1+sd*31.))*.35*k; } if(p.y<.04&&pE.x>0.){ p.y=.04; }
        float s=mix(pC.x,pC.y,pE.w>.5&&pE.w<1.5?k:1.-(1.-k)*(1.-k)); vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec2 q=position.xy; vec3 w;
        if(pE.w>.5&&pE.w<1.5){ vec3 d=vel; float m=length(d); d=m>1e-3?d/m:U; vec3 V=normalize(uCam-p); vec3 S=normalize(cross(d,V)); w=p+S*q.x*s*.34+d*q.y*(s*.5+m*.045); }
        else { float a=pE.z*t+sd*6.283*step(.01,abs(pE.z)); vec2 r=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a)); float fl=pE.w>2.5?abs(cos(t*5.+sd*20.))*.85+.15:1.; w=p+(R*r.x*fl+U*r.y)*s; }
        float cell=pC.z; u=(vec2(mod(cell,4.),floor(cell/4.))+vec2(q.x*.5+.5,.5-q.y*.5)*.98+.01)/4.; float f=smoothstep(0.,.08,k)*(1.-smoothstep(.45,1.,k)); c=vec4(pD.rgb,f); ag=pD.w; if(ag>.5&&pD.b>pD.r*.7){ float nr=smoothstep(.8,2.8,length(p.xz-uLamp.xz)); c.a*=mix(.38,1.,nr); } vW=w; vk=k; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `uniform sampler2D t; in vec2 u; in vec4 c; in float ag; in vec3 vW; flat in float vk; out vec4 o; void main(){ vec2 s=texture(t,u).rg; float a=s.r*c.a; if(uDebug>.5){ o=vec4(1./64.,0.,0.,0.); return; } vec3 k=c.rgb*(.85+1.3*s.g); k=mix(k*(.35+.9*lum(light(vW.xz)))+c.rgb*light(vW.xz)*.5,k,ag); o=vec4(k*a*uDim,a*(1.-ag)); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; scene.add(this.mesh); this.k = 1;
  }
  // add=1 加亮，0 一般透明；mode 0 看板 1 沿速度拉長 2 飄動 3 翻面飄（葉、紙、羽）
  put(x, y, z, vx, vy, vz, life, s0, s1, cell, col, k = 1, add = 1, grav = 0, drag = 0, spin = 0, mode = 0) {
    const o = this.r.next(), d = this.r.d; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = G.uT.value + 0.0001; d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = vz; d[o + 7] = life; d[o + 8] = s0; d[o + 9] = s1; d[o + 10] = cell; d[o + 11] = Math.random(); d[o + 12] = col.r * k; d[o + 13] = col.g * k; d[o + 14] = col.b * k; d[o + 15] = add; d[o + 16] = grav; d[o + 17] = drag; d[o + 18] = spin; d[o + 19] = mode;
  }
  burst(n, x, y, z, sp, up, life, s, cell, col, k, add, grav, drag, spin, mode, dx = 0, dz = 0) { n = Math.max(1, Math.round(n * this.k)); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = sp * (0.35 + Math.random() * 0.75); this.put(x + Math.cos(a) * 0.12, y, z + Math.sin(a) * 0.12, Math.cos(a) * q + dx, up * (0.4 + Math.random() * 0.8), Math.sin(a) * q + dz, life * (0.6 + Math.random() * 0.6), s * (0.6 + Math.random() * 0.7), s * 0.25, cell, col, k, add, grav, drag, (Math.random() - 0.5) * spin, mode); } }
}

// ---- 貼地圖形 ----
export const D = { SHOCK: 0, CRACK: 1, RUNE: 2, SLAM: 3, SWIRL: 4, INK: 5, SOUND: 6, HALO: 7, BIND: 8, ARROW: 9, CONE: 10, GUARD: 11, PROW: 12, SCORCH: 13, CLAW: 14, TOMOE: 15 };
export class Decals {
  constructor(tex, scene) {
    const g = quad(); this.r = new Ring(g, ['a', 'b', 'c', 'e'], 384);
    this.mesh = new THREE.Mesh(g, mat({ ...PMA, depthTest: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { t: { value: tex } }, vertexShader: `in vec3 position; in vec4 a,b,c,e; uniform mat4 viewMatrix,projectionMatrix; out vec2 u; out vec4 v; out float ag; out vec2 vW; flat out vec4 vR; out vec2 vQ; void main(){ float k=(uT-a.w)/b.z; if(k<0.||k>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; } float ez=1.-pow(1.-k,e.z); float s=mix(b.x,b.y,ez); float yw=a.z+e.w*k; vec2 q=position.xy*s; vec3 w=vec3(a.x+q.x*cos(yw)+q.y*sin(yw),e.x+.03,a.y-q.x*sin(yw)+q.y*cos(yw)); u=(vec2(mod(b.w,4.),floor(b.w/4.))+(position.xy*.5+.5)*.98+.01)/4.; v=vec4(c.rgb,smoothstep(0.,e.y,k)*(1.-smoothstep(.35,1.,k))); ag=c.w; vW=w.xz; vQ=position.xy; vR=vec4(s,b.w,k,fract(a.w*7.31)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `uniform sampler2D t; in vec2 u; in vec4 v; in float ag; in vec2 vW; flat in vec4 vR; in vec2 vQ; out vec4 o; void main(){ vec2 s=texture(t,u).rg;
        if(vR.y<.5){ float r=length(vQ), th=min(.13,.56/vR.x), t1=fract(atan(vQ.x,vQ.y)*.15915+vR.w*3.7); /* 毛筆圈：一筆起、越走越乾，收尾留缺口 */
          float W=th*(1.55-1.05*t1)*(1.-.35*vR.z), q=(r-.88+W*.35+.018*sin(t1*9.+vR.w*6.))/W; float B=texture(tNoise,vec2(q*.085+vR.w,t1*.42+vR.w*.5)).r*.60+texture(tNoise,vec2(q*.31+.3,t1*.9)).g*.40; float dry=mix(.14,.44,t1)+vR.z*.24; float b1=smoothstep(dry,dry+.15,B+.16*(1.-q*q))*smoothstep(1.,.72,abs(q))*smoothstep(0.,.012,t1)*smoothstep(.965,.86,t1);
          float W2=th*.30, q2=(r-.88+th*2.6)/W2, b2=smoothstep(1.,.3,abs(q2))*smoothstep(.10,.30,t1)*smoothstep(.72,.45,t1)*smoothstep(.42,.60,B); float fl=1.+1.4*exp(-vR.z*16.); s=vec2((b1*.86+b2*.42)*fl,b1*smoothstep(.1,.8,q)); } if(uDebug>.5){ o=vec4(1./64.,0.,0.,0.); return; } float a=s.r*v.a; vec3 c=v.rgb*(1.+s.g*.7)*mix(1.,.60,ag); o=vec4(c*a*uDim,a*(1.-ag)); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh);
  }
  // ease>1 先快後慢；y 離地高度
  put(x, z, yaw, r0, r1, life, cell, col, k = 1, add = 1, y = 0, fin = 0.05, ease = 3, spin = 0) { const o = this.r.next(), d = this.r.d; d[o] = x; d[o + 1] = z; d[o + 2] = yaw; d[o + 3] = G.uT.value + 0.0001; d[o + 4] = r0; d[o + 5] = r1; d[o + 6] = life; d[o + 7] = cell; d[o + 8] = col.r * k; d[o + 9] = col.g * k; d[o + 10] = col.b * k; d[o + 11] = add; d[o + 12] = y; d[o + 13] = fin; d[o + 14] = ease; d[o + 15] = spin; }
}

// ---- 警示圈：永遠畫在特效上面 ----
export class Warnings {
  constructor(tex, scene) {
    this.me = { value: new THREE.Vector2() }; this.nb = { value: Array.from({ length: 24 }, () => new THREE.Vector4()) }; this.nn = { value: 0 }; const g = quad(); this.d = new Float32Array(96 * 8); this.ib = new THREE.InstancedInterleavedBuffer(this.d, 8, 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('a', new THREE.InterleavedBufferAttribute(this.ib, 4, 0)); g.setAttribute('b', new THREE.InterleavedBufferAttribute(this.ib, 4, 4)); this.geo = g; this.n = 0;
    const mk = gh => new THREE.Mesh(g, mat({ ...PMA, depthFunc: gh ? THREE.GreaterDepth : THREE.LessEqualDepth, uniforms: { t: { value: tex }, uGh: { value: gh }, uMe: this.me, uN: this.nb, uNn: this.nn }, vertexShader: `in vec3 position; in vec4 a,b; uniform mat4 viewMatrix,projectionMatrix; out vec2 u,q,wp; flat out vec4 v; flat out vec2 wr; void main(){ v=b; wr=vec2(a.w,float(gl_InstanceID)); q=position.xy; float ty=b.z; vec2 p=position.xy*a.w; if(ty>2.5&&ty<3.5) p=vec2(position.x*a.w,(position.y*.5+.5)*b.y); if(ty>3.5&&ty<4.5) p=position.xy*a.w; float spin=ty<.5?b.x*.8:0.; float yw=a.z+spin; vec3 w=vec3(a.x+p.x*cos(yw)+p.y*sin(yw),.05,a.y-p.x*sin(yw)+p.y*cos(yw)); float cell=ty<.5?2.:ty<2.5?3.:ty<3.5?9.:ty<4.5?10.:ty<5.5?3.:ty<6.5?8.:11.; vec2 uvq=position.xy*.5+.5; if(cell==10.) uvq.y=1.-uvq.y; if(cell==9.) uvq.y=fract(1.-uvq.y); u=(vec2(mod(cell,4.),floor(cell/4.))+uvq*.98+.01)/4.; wp=w.xz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `uniform sampler2D t; uniform float uGh; uniform vec2 uMe; uniform vec4 uN[24]; uniform int uNn; in vec2 u,q,wp; flat in vec4 v; flat in vec2 wr; out vec4 o; void main(){ if(uDebug>.5){ o=vec4(1./64.,0.,0.,0.); return; } vec2 s=texture(t,u).rg; float k=v.x, ty=v.z; float r=ty>2.5&&ty<3.5?q.y*.5+.5:length(q); vec3 bl=vec3(.90,.03,.07), hot=vec3(1.,.30,.30); if(ty>5.5){ bl=v.z>6.5?vec3(.9,.12,.16):vec3(.42,.14,.86); hot=vec3(.8,.6,1.); }
        // 小兵的圈重疊時併成一團：只留外框，裡面照遠近分給各自的圈，不重複疊色
        float sm=step(v.w,.5)*(step(ty,2.5)+step(4.5,ty)*step(ty,5.5)), oth=-9.; if(sm>.5) for(int j=0;j<uNn;j++){ if(abs(uN[j].w-wr.y)<.5) continue; oth=max(oth,uN[j].z-length(wp-uN[j].xy)); } float in2=smoothstep(-.03,.05,oth), own=step(oth,(1.-r)*wr.x)*smoothstep(1.,.985,r); if(sm>.5) s*=own*mix(.55,1.,smoothstep(.5,.9,k));
        float fill=smoothstep(k+.01,k-.02,r), in1=smoothstep(0.,.12,k), late=smoothstep(.72,1.,k); float ed=exp(-sq((r-k)/.022))*s.g; float rim=smoothstep(.90,.95,r)*smoothstep(1.,.97,r); float inn=exp(-sq((r-.925)/.012))*step(ty,2.5)*(1.-in2); rim*=1.-in2; ed*=mix(1.,own,sm); vec3 c=mix(bl,hot,s.r*(.16+.25*late)+ed*.6+late*.12)+vec3(.55,.40,.36)*inn; float bk=smoothstep(.98,.90,r)*.30*(1.-uGh); float a=sat(s.r*(.62+.30*late)+s.g*(.07+.15*fill+.10*late)+ed*.55+rim*s.g*.25)*in1; a=max(a,inn*.7*in1)*(1.-.30*late*step(.5,fract(k*9.))); float bg=v.w; vec2 px=fwidth(q); float bw=ty>2.5&&ty<3.5?noi(q*vec2(.11,.43)+v.y).r:noi(vec2(atan(q.x,q.y)*.42,v.y*.37)).r; bw=.75+2.3*smoothstep(.25,.75,bw); float ds=ty>2.5&&ty<3.5?min(1.-abs(q.x),min(1.-q.y,1.+q.y)):1.-length(q); float ln=smoothstep(0.,1.2*max(px.x,px.y),ds)*(1.-smoothstep(.7,1.6,ds/(max(px.x,px.y)*2.2*bw)))*step(ty,3.5)*mix(.62,1.,smoothstep(.9,1.6,bw))*(1.-in2); a*=mix(.46,1.,bg); a*=mix(.62,.80,bg); a=max(a,bg*fill*mix(.12,.34,smoothstep(.70,1.,k))*smoothstep(-.02,.04,ds)*step(ty,4.5)); if(ty>5.5&&ty<6.5) a*=.42; a*=1.-.72*smoothstep(1.35,.55,length((wp-uMe)*vec2(1.,1.25))); if(sm>.5) a=max(a*own,own*in1*(.13+.10*late+fill*mix(.16,.34,late))); a=max(a,ln*in1*mix(.92,1.,bg)); if(ty>3.5&&ty<4.5){ float rr=length(q), an=abs(atan(q.x,q.y)), aw=fwidth(an)+.004, cone=smoothstep(.905,.905-aw,an)*smoothstep(1.,.985,rr), pw=max(px.x,px.y); float ed2=max(smoothstep(3.2*pw,1.6*pw,abs(an-.89)*rr),smoothstep(3.2*pw,1.6*pw,abs(rr-.985))*step(an,.905))*step(.10,rr)*step(rr,1.); float ar=fract(rr*3.2+uT*1.5); float arc=smoothstep(.0,.10,ar)*smoothstep(.42,.12,ar); float st=smoothstep(.52,.70,texture(tNoise,vec2(atan(q.x,q.y)*.9,rr*.35+uT*.8)).r); a=cone*in1*(.12+arc*(.18+.34*k)*(1.-.35*rr)+st*.22)+ed2*in1*.85; c=mix(bl,vec3(1.,.42,.40),sat(ed2+arc*.25)); } c=mix(c,mix(vec3(1.,.36,.28),vec3(1.,.50,.46),bg),ln*.88); a*=mix(1.,.55*max(s.r,max(inn,ln)),uGh); { vec2 hd=(wp-uMe-vec2(0.,-1.05))/vec2(.85,1.55); a*=1.-uGh*smoothstep(1.35,.75,length(hd)); } o=vec4(c*a*(1.+.35*late),max(a*.62,bk*in1)); }` }));
    this.mesh = mk(0); this.ghost = mk(1); for (const m of [this.mesh, this.ghost]) { m.frustumCulled = false; m.renderOrder = 40; scene.add(m); }
  }
  begin() { this.n = 0; this.nn.value = 0; }
  add(x, z, yaw, r, k, len, type, big = 0) { if (this.n >= 96) return; const o = this.n++ * 8, d = this.d; d[o] = x; d[o + 1] = z; d[o + 2] = yaw; d[o + 3] = r; d[o + 4] = k; d[o + 5] = len; d[o + 6] = type; d[o + 7] = big; if (!big && (type < 2.5 || type > 4.5 && type < 5.5) && this.nn.value < 24) this.nb.value[this.nn.value++].set(x, z, r, this.n - 1); }
  end() { this.geo.instanceCount = this.n; this.mesh.visible = this.ghost.visible = this.n > 0; if (this.n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, this.n * 8); this.ib.needsUpdate = true; } }
}

// ---- 光絲：三次曲線的帶子。魂飛向燈、燈光射屍體、俯衝殘光、合成抽絲 ----
export class Ribbons {
  constructor(scene) {
    const N = 12, pos = [], idx = []; for (let i = 0; i <= N; i++) pos.push(-1, i / N, 0, 1, i / N, 0); for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); this.r = new Ring(g, ['a', 'b', 'c', 'e', 'f', 'g'], 320);
    // a P0+birth, b P1+dur, c P2+width, e P3+tail, f rgb+mode, g(終點跟著燈, 亮度, 種子, 0)
    this.mesh = new THREE.Mesh(g, mat({ ...PMA, vertexShader: `in vec3 position; in vec4 a,b,c,e,f,g; uniform mat4 viewMatrix,projectionMatrix; out vec3 q; out vec3 col; void main(){ float t=(uT-a.w)/b.w; if(t<0.||t>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
        vec3 P0=a.xyz,P1=b.xyz,P2=c.xyz,P3=e.xyz; if(g.x>.5){ P3=uLamp.xyz; P2=uLamp.xyz+c.xyz; }
        float hd=f.w<.5?t*t*(3.-2.*t)*(1.+e.w):min(1.,t*4.); float s=f.w<.5?hd-(1.-position.y)*e.w:position.y*hd; float vis=step(0.,s)*step(s,1.0001); s=sat(s); float i=1.-s; vec3 p=P0*i*i*i+P1*3.*i*i*s+P2*3.*i*s*s+P3*s*s*s; vec3 d=normalize((P1-P0)*i*i+(P2-P1)*2.*i*s+(P3-P2)*s*s+1e-4);
        if(f.w>.5){ p+=vec3(sin(s*22.+uT*50.+g.z*9.),cos(s*17.-uT*44.),sin(s*13.+uT*38.))*.05*sin(s*3.14)*g.w; }
        vec3 V=normalize(uCam-p), S=normalize(cross(d,V)); float w=c.w*(f.w<.5?pow(position.y,.7)*(.25+.75*smoothstep(1.,.9,position.y)):(.6+.4*sin(position.y*3.14))*(1.-smoothstep(.4,1.,t))); p+=S*position.x*w*vis; q=vec3(position.x,position.y,t); col=f.rgb*g.y*(f.w<.5?1.:1.-t); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `in vec3 q; in vec3 col; out vec4 o; void main(){ if(uDebug>.5){ o=vec4(1./64.,0.,0.,0.); return; } float e=max(0.,1.-abs(q.x)); float k=e*e*(.35+.65*q.y); o=vec4((col*k+vec3(.9,1.,1.)*pow(e,6.)*k*lum(col)*.45)*uDim,0.); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 22; scene.add(this.mesh);
  }
  put(p0x, p0y, p0z, p1x, p1y, p1z, p2x, p2y, p2z, p3x, p3y, p3z, dur, width, tail, col, k, mode, toLamp, jag = 0, delay = 0) { const o = this.r.next(), d = this.r.d; d[o] = p0x; d[o + 1] = p0y; d[o + 2] = p0z; d[o + 3] = G.uT.value + 0.0001 + delay; d[o + 4] = p1x; d[o + 5] = p1y; d[o + 6] = p1z; d[o + 7] = dur; d[o + 8] = p2x; d[o + 9] = p2y; d[o + 10] = p2z; d[o + 11] = width; d[o + 12] = p3x; d[o + 13] = p3y; d[o + 14] = p3z; d[o + 15] = tail; d[o + 16] = col.r; d[o + 17] = col.g; d[o + 18] = col.b; d[o + 19] = mode; d[o + 20] = toLamp; d[o + 21] = k; d[o + 22] = Math.random(); d[o + 23] = jag; }
}

// ---- 傷害數字：同區域 0.2 秒合併，最多 40 個 ----
export class Digits {
  constructor(scene, font) {
    this.font = font; const c = document.createElement('canvas'); c.width = 640; c.height = 64; this.cv = c; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.NoColorSpace; this.tex.flipY = false; this.draw();
    const g = quad(); this.r = new Ring(g, ['a', 'b', 'c'], 200); this.S = 40; this.sx = new Float32Array(40); this.sz = new Float32Array(40); this.sv = new Float32Array(40); this.st = new Float32Array(40).fill(-9); this.sk = new Uint8Array(40); this.used = new Uint8Array(40); this.sh = new Float32Array(18).fill(-99); this.on = true;
    this.mesh = new THREE.Mesh(g, mat({ ...PMA, depthTest: false, uniforms: { t: { value: this.tex } }, vertexShader: `in vec3 position; in vec4 a,b,c; uniform mat4 viewMatrix,projectionMatrix; out vec2 u; out vec4 v; void main(){ float k=(uT-a.w)/b.x; if(k<0.||k>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; } float s=b.y*(1.+.5*exp(-k*16.)-.25*smoothstep(.6,1.,k)); vec4 p=projectionMatrix*viewMatrix*vec4(a.xyz+vec3(0.,.55+1.0*(1.-pow(1.-k,3.)),0.),1.); float asp=projectionMatrix[1][1]/projectionMatrix[0][0]; vec2 sc=vec2(projectionMatrix[0][0],projectionMatrix[1][1]); p.xy+=((position.xy*vec2(.62,1.)+vec2(b.w*.80,0.))*s)*sc; u=vec2((b.z+position.x*.5+.5)/10.,.5-position.y*.5); v=vec4(c.rgb,1.-smoothstep(.55,1.,k)); gl_Position=p; }`,
      fragmentShader: `uniform sampler2D t; in vec2 u; in vec4 v; out vec4 o; void main(){ if(uDebug>.5){ o=vec4(1./64.,0.,0.,0.); return; } vec2 s=texture(t,u).rg; float a=max(s.r,s.g*.94)*v.a; o=vec4(v.rgb*s.r*v.a*uDim,a); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 30; scene.add(this.mesh);
  }
  draw() { const x = this.cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 640, 64); x.font = `900 52px "${this.font}", serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; for (let i = 0; i < 10; i++) { x.lineWidth = 13; x.strokeStyle = '#0f0'; x.strokeText(i, i * 64 + 32, 34); } x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) { x.fillStyle = '#f00'; x.fillText(i, i * 64 + 32, 34); } x.globalCompositeOperation = 'source-over'; this.tex.needsUpdate = true; }
  hit(x, z, v, tier) { let f = -1, e = -1, n = 0; const t = G.uT.value; for (let i = 0; i < 6; i++) { const s = this.sh, o = i * 3; if (t - s[o + 2] < 0.5 && t >= s[o + 2] && (s[o] - x) ** 2 + (s[o + 1] - z) ** 2 < 4) return; } /* 剛冒過數字的地方先不再冒，免得疊成一團 */ for (let i = 0; i < 40; i++) { if (!this.used[i]) { if (e < 0) e = i; continue; } const dx = this.sx[i] - x, dz = this.sz[i] - z; n++; if (dx * dx + dz * dz < 5) { f = i; break; } } if (f >= 0) { this.sv[f] += v; if (tier > this.sk[f]) this.sk[f] = tier; return; } if (e < 0 || n >= 4 || (tier < 2 && Math.random() < 0.7)) return; this.used[e] = 1; this.sx[e] = x; this.sz[e] = z; this.sv[e] = v; this.st[e] = t; this.sk[e] = tier; }
  update(cols, big) { const t = G.uT.value; for (let i = 0; i < 40; i++) if (this.used[i] && t - this.st[i] > 0.2) { this.used[i] = 0; let v = Math.max(1, Math.round(this.sv[i] * 10)); if (this.sk[i] < 1) continue; { const o = (this.si = ((this.si || 0) + 1) % 6) * 3; this.sh[o] = this.sx[i]; this.sh[o + 1] = this.sz[i]; this.sh[o + 2] = t; } let n = 0, q = v; while (q > 0) { q = Math.floor(q / 10); n++; } n = Math.min(n, 6); const c = cols[this.sk[i] - 1], s = big * (0.58 + 0.13 * this.sk[i]); for (let k = n - 1; k >= 0; k--) { const o = this.r.next(), d = this.r.d; d[o] = this.sx[i]; d[o + 1] = 0.6; d[o + 2] = this.sz[i]; d[o + 3] = t + 0.0001; d[o + 4] = 0.75; d[o + 5] = s; d[o + 6] = v % 10; d[o + 7] = k - (n - 1) / 2; d[o + 8] = c.r; d[o + 9] = c.g; d[o + 10] = c.b; d[o + 11] = 1; v = Math.floor(v / 10); } } this.r.flush(t, 1); }
}
