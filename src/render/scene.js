// 場景：地面、物件、薄霧、落葉、石燈。每關一套，物件幾何開場就建好，地面貼圖在換關前才備妥。
import * as THREE from 'three';
import { mat, G, PAL, QUAD } from './glsl.js';
import { SHADE } from './units.js';
import { loadImage, staticAttrs, lod } from './assets.js';
import { LAYOUTS } from './layout.js';
import { P } from './fx.js';
import { PH } from '../sim/const.js';
import waves from '../../data/waves.json';

const IS = 12;
class Props { // 一種物件一次 instanced 繪製，只送畫面附近的
  constructor(g, scene) {
    this.g = g; this.cap = 1; this.items = []; const geo = this.geo = staticAttrs(new THREE.InstancedBufferGeometry(), g); geo.setAttribute('position', new THREE.BufferAttribute(g.position, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(g.normal, 4, true));
    let r = 0; for (let i = 0; i < g.position.length; i += 3) r = Math.max(r, Math.hypot(g.position[i], g.position[i + 2])); this.rad = r;
  }
  init(cap, scene) {
    this.cap = cap; this.d = new Float32Array(cap * IS); this.ib = new THREE.InstancedInterleavedBuffer(this.d, IS, 1).setUsage(THREE.DynamicDrawUsage); ['iA', 'iB', 'iC'].forEach((n, i) => this.geo.setAttribute(n, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4))); this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, mat({ side: THREE.DoubleSide, vertexShader: `in vec3 position,normal; in vec2 uv; in vec4 aCol,aMisc,iA,iB,iC; uniform mat4 viewMatrix,projectionMatrix; out vec2 vUv; out vec4 vCol; out vec3 vN,vW; out vec4 vM; flat out vec4 vI;
      void main(){ float cy=cos(iB.x),sy=sin(iB.x),ct=cos(iB.y),st=sin(iB.y); vec3 p=position*iA.w,n=normal; p=vec3(p.x*ct-p.y*st,p.x*st+p.y*ct,p.z); n=vec3(n.x*ct-n.y*st,n.x*st+n.y*ct,n.z); vec3 w=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy)+iA.xyz; float f=aMisc.y*aMisc.y; if(f>.001){ vec2 g=field(w.xz).ga; float t=uT*1.6+w.x*.6+w.z*.4; vec2 wind=uWind*(.10+.10*sin(t)+.05*sin(t*2.7+iB.z*9.)); w.xz+=f*(wind+vec2(sin(t*5.),cos(t*4.3))*min(1.,g.y)*.16); w.y-=f*min(1.,g.y)*.10; } vN=vec3(n.x*cy+n.z*sy,n.y,-n.x*sy+n.z*cy); vUv=uv; vCol=aCol; vM=aMisc; vW=w; vI=iC; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: SHADE + `in vec2 vUv; in vec4 vCol; in vec3 vN,vW; in vec4 vM; flat in vec4 vI; out vec4 o; void main(){ vec3 at=texture(tAtlas,vUv).rgb; vec3 V=normalize(uCam-vW),N=normalize(vN); if(!gl_FrontFacing) N=-N; N=bump(N,vW,vUv,at.b,.05); vec3 alb=pow(vCol.rgb,vec3(2.2))*vI.w; float fl=.85+.15*sin(uT*11.+vI.y*7.)*sin(uT*7.3+vI.y);
        vec3 c=shade(alb,at,N,vW,V,vM.x,vCol.a*vI.x,mix(vec3(.05,.75,.62),vec3(.8,.97,1.),.35),fl,.7,vec3(0.),0.); c=fogMix(c,vW); o=vec4(c*uDim,1.); if(uDebug>.5) o=vec4(0.,0.,0.,1.); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.visible = false; scene.add(this.mesh);
  }
  // items: [x,y,z,scale,yaw,tilt,seed,燈號,明度]
  cull(B, lit, far) { let n = 0; lod(this.geo, this.g, far); const d = this.d, r = this.rad; for (const it of this.items) { const R = r * it[3] + 2; if (it[0] < B.x0 - R || it[0] > B.x1 + R || it[2] < B.z0 - R - 4 || it[2] > B.z1 + R + 3) continue; const o = n++ * IS; d[o] = it[0]; d[o + 1] = it[1]; d[o + 2] = it[2]; d[o + 3] = it[3]; d[o + 4] = it[4]; d[o + 5] = it[5]; d[o + 6] = it[6]; d[o + 8] = it[7] >= 0 ? lit[it[7]] : -it[7] - 1; d[o + 9] = it[6] * 10; d[o + 11] = it[8]; } this.geo.instanceCount = n; this.mesh.visible = n > 0; if (n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * IS); this.ib.needsUpdate = true; } }
}
// 地面共用：由高度差得到法線、月光、軍團光（帶方向）、燈、積水反光
const GND = /* glsl */`
uniform sampler2D tMap,tMask,tDet; uniform vec4 uMapS; in vec3 vW; out vec4 o;
vec2 mapUv(vec2 p){ return clamp(p*uMapS.xy+.5,.001,.999); }
float cloudSh(vec2 p){ return smoothstep(.30,.62,noi(p*.011+uT*vec2(.0045,.0022)).r); }
vec3 lit(vec3 alb,vec3 N,float ao,float wet,float rough){
  vec2 p=vW.xz; vec3 V=normalize(uCam-vW); float sh=cloudSh(p); vec3 l0=lmRaw(p); vec3 lx=lmRaw(p+vec2(.9,0.)),lz=lmRaw(p+vec2(0.,.9)); vec2 g=vec2(lum(lx-l0),lum(lz-l0)); float gl=length(g); vec2 ld=g/(gl+.03); vec3 L=lmC(l0);
  float ndl=sat(dot(N,uMoonDir)); vec3 c=alb*(uMoonCol*pow(ndl,2.)*(.14+.86*sh*sh)*ao+mix(uAmbB,uAmbT,N.y)*(.55+.5*ao));
  float dirl=1.+dot(N.xz,ld)*2.8; c+=alb*L*max(.10,dirl)*4.2*ao+L*.012; c+=alb*lampLight(vW,N)*3.4*ao;
  vec3 R=reflect(-V,N); float fr=.05+.55*pow(1.-sat(dot(N,V)),3.); float sp=pow(sat(dot(R,uMoonDir)),mix(14.,70.,wet)); c+=uMoonCol*sp*(.10+1.5*wet)*fr*3.*(.25+.75*sh)*ao*(1.-rough);
  vec2 rp=p+R.xz*(.75/max(R.y,.25)); c+=light(rp)*wet*(.10+fr*1.6); float ls=pow(sat(dot(R,normalize(uLamp.xyz-vW))),26.); c+=uLampCol*uLamp.w*ls*(.10+.9*wet)*.9/(1.+.06*dot(uLamp.xyz-vW,uLamp.xyz-vW));
  return c; }`;
const TEMPLE = GND + /* glsl */`
void main(){ vec2 p=vW.xz,u=mapUv(p); vec2 e=vec2(1./1024.,1./2048.); vec2 m=texture(tMap,u).rg; float hx=texture(tMap,u+vec2(e.x,0.)).g-m.g, hz=texture(tMap,u+vec2(0.,e.y)).g-m.g; vec3 k=texture(tMask,u).rgb; vec3 d=texture(tDet,p*.21).rgb, d2=texture(tDet,p*.077+.3).rgb; float pv=smoothstep(.35,.65,k.r);
  float dt=mix(mix(d.g,d.b,smoothstep(.35,.7,d2.g+k.g*.5)*.8),d.r,pv); float bx=dFdx(dt),bz=dFdy(dt);
  vec3 N=vec3(-hx*7.5,1.,-hz*7.5); vec3 q1=dFdx(vW),q2=dFdy(vW); N.xz-=vec2(bx/max(1e-4,length(q1)),-bz/max(1e-4,length(q2)))*mix(.022,.012,pv)*(1.-k.b*.8); N=normalize(N);
  float gap=smoothstep(.30,.44,m.g+(d.r-.5)*.34+(d2.g-.5)*.10); pv*=mix(1.,gap,smoothstep(.35,.65,k.r)*.92); float a=m.r*(.55+.9*dt); vec3 stone=mix(vec3(.030,.042,.058),vec3(.185,.225,.275),a*a*1.25), soil=mix(vec3(.012,.016,.022),vec3(.090,.094,.098),a), leaf=vec3(.150,.105,.050);
  vec3 alb=mix(soil,stone,pv); float lf=smoothstep(.50,.62,m.r)*(1.-pv)*smoothstep(.3,.6,d.b+d2.b*.4); alb=mix(alb,leaf*(.5+dt),lf*.75); alb=mix(alb,vec3(.022,.060,.056)*(.5+1.3*d.b),k.g*mix(.85,.55,pv)*smoothstep(.25,.6,d.b+.35*k.g));
  float wet=smoothstep(.45,.75,k.b)*smoothstep(.75,.25,m.g); alb*=1.-.45*wet; float ao=mix(.50,1.,smoothstep(.10,.55,m.g)); N=normalize(mix(N,vec3(0.,1.,0.)+vec3(d.r-.5,0.,d.g-.5)*.05,wet*.85));
  vec2 out2=max(vec2(0.),abs(p)-vec2(19.,39.)); alb*=1.-.6*sat((out2.x+out2.y)*.2);
  vec3 c=lit(alb,N,ao,wet,.55+.3*k.g); c=fogMix(c,vW); o=vec4(c*uDim,1.); if(uDebug>.5) o=vec4(0.,0.,0.,1.); }`;
export const GROUNDS = [TEMPLE, TEMPLE, TEMPLE];
export class Stage {
  constructor(R) {
    this.R = R; this.group = new THREE.Group(); R.scene.add(this.group); this.i = -1; this.tex = [null, null, null]; this.job = [null, null, null]; this.t = 0;
    const vs = `in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out vec3 vW; void main(){ vW=vec3(position.x*170.+uFocus.x,0.,position.z*210.+uFocus.z); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`; const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.gu = { tMap: { value: null }, tMask: { value: null }, tDet: { value: null }, uMapS: { value: new THREE.Vector4(1 / 40, 1 / 80, 0, 0) } };
    this.grounds = GROUNDS.map(f => { const m = new THREE.Mesh(g, mat({ uniforms: this.gu, vertexShader: vs, fragmentShader: f })); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; this.group.add(m); return m; });
    // 貼地薄霧：一層，單位從霧裡穿出來，被推開的地方會露出地面
    this.fu = { uFl: { value: new THREE.Vector4(0.55, 0.5, 1, 0) } }; const fg = new THREE.PlaneGeometry(1, 1); fg.rotateX(-Math.PI / 2);
    this.fog = new THREE.Mesh(fg, mat({ uniforms: this.fu, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `uniform vec4 uFl; in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out vec3 vW; void main(){ vW=vec3(position.x*170.+uFocus.x,uFl.x,position.z*210.+uFocus.z); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`, fragmentShader: `uniform vec4 uFl; in vec3 vW; out vec4 o; void main(){ if(uDebug>.5){ o=vec4(1./64.,0.,0.,0.); return; } vec2 p=vW.xz; vec4 f=field(p); vec2 w=uWind*uT; float n=noi(p*.030+w*.010).r*.62+noi(p*.083-w*.017+f.r*.05).g*.38; n=smoothstep(.36,.78,n); float ex=max(abs(p.x)-uEdge.x,0.)+max(abs(p.y)-uEdge.y,0.); float cut=sat(f.r*1.15); float a=uFl.y*n*(1.-cut*.92)*uFl.z; a=max(a,sat(ex*.10)*.85); float rim=smoothstep(.12,.5,f.r)*smoothstep(1.1,.5,f.r)*n; a=sat(a+rim*.10*uFl.z);
      vec3 L=light(p); vec3 c=uFogCol*(1.5+1.6*n)+L*(.30+.35*n)+lampLight(vW,vec3(0.,1.,0.))*.35; float d=length((p-uFocus.xz)*vec2(1.,.82)); a*=1.-smoothstep(uFogP.x*.7,uFogP.y*.8,d)*.6; o=vec4(c*a*uDim,a); }` })); this.fog.frustumCulled = false; this.fog.renderOrder = 10; this.group.add(this.fog);
    // 落葉：貼在地上的小葉片，以焦點為中心循環鋪滿；軍團走過時被掀起
    const lg = new THREE.InstancedBufferGeometry(), NL = 520, sd = new Float32Array(NL * 4); for (let i = 0; i < NL * 4; i++) sd[i] = Math.random(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -1, .42, .10, -.15, .30, .02, .5, 0, .08, 1, -.34, .03, .45, -.42, .12, -.1]), 3)); lg.setIndex([0, 5, 1, 1, 5, 4, 1, 4, 2, 2, 4, 3]); lg.setAttribute('s', new THREE.InstancedBufferAttribute(sd, 4)); lg.instanceCount = NL;
    this.leaves = new THREE.Mesh(lg, mat({ side: THREE.DoubleSide, uniforms: { uSpan: { value: 34 } }, vertexShader: `uniform float uSpan; in vec3 position; in vec4 s; uniform mat4 viewMatrix,projectionMatrix; out vec3 vC,vW,vN; void main(){ vec2 b=vec2(uSpan,uSpan*1.5); vec2 h=(s.xy-.5)*b; h=mod(h-uFocus.xz+b*.5,b)-b*.5+uFocus.xz; float k=min(1.3,field(h).a); float t=uT*(3.+3.*s.z)+s.w*40.; float air=smoothstep(.02,.5,k); vec3 p=position*(.10+.09*s.z); float a=s.w*6.28+air*t*.6,ca=cos(a),sa=sin(a); float tl=air*sin(t)*1.3+.12*(s.x-.5),ct=cos(tl),st=sin(tl); p=vec3(p.x*ct-p.y*st,p.x*st+p.y*ct,p.z); vec3 n=vec3(-st,ct,0.); p=vec3(p.x*ca+p.z*sa,p.y,-p.x*sa+p.z*ca); n=vec3(n.x*ca,n.y,-n.x*sa); vec3 w=vec3(h.x,.05,h.y)+p; w.y+=air*(.35+.9*s.z)*k*(.7+.3*sin(t*.7)); w.xz+=vec2(sin(t*.5+s.x*9.),cos(t*.43+s.y*9.))*air*.55; vN=n; vW=w; vC=mix(vec3(.21,.135,.055),vec3(.10,.10,.085),s.z)*(.5+.9*s.w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `in vec3 vC,vW,vN; out vec4 o; void main(){ vec3 N=normalize(vN); if(N.y<0.) N=-N; vec3 c=vC*(uMoonCol*pow(sat(dot(N,uMoonDir)),1.5)*.7+uAmbT)+vC*light(vW.xz)*2.6+vC*lampLight(vW,N)*4.; c=fogMix(c,vW); o=vec4(c*uDim,1.); if(uDebug>.5) o=vec4(0.,0.,0.,1.); }` })); this.leaves.frustumCulled = false; this.leaves.renderOrder = 1; this.group.add(this.leaves);
    // 物件：三關共用一套幾何
    this.props = {}; const max = {}; for (const L of LAYOUTS) { const c = {}; for (const it of L.items) c[it[0]] = (c[it[0]] || 0) + 1; for (const k in c) max[k] = Math.max(max[k] || 0, c[k]); } for (const k in max) { if (!R.models[k]) continue; const p = this.props[k] = new Props(R.models[k]); p.init(max[k], this.group); }
    this.lit = new Float32Array(40); this.litT = new Float32Array(40);
  }
  async load() { const t = await loadImage('a-gdetail', { repeat: true, aniso: 4 }); this.gu.tDet.value = t; this.pk = { sc: new THREE.Scene(), cam: new THREE.Camera(), u: { t: { value: null } } }; const q = new THREE.Mesh(QUAD, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: this.pk.u, vertexShader: 'in vec3 position; out vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; in vec2 u; out vec4 o; uniform sampler2D t; void main(){ o=vec4(texture(t,vec2(u.x*.5,u.y)).g,texture(t,vec2(u.x*.5+.5,u.y)).g,0.,1.); }' })); q.frustumCulled = false; this.pk.sc.add(q); await this.prepare(0); }
  // 解碼地面貼圖，明度與高度打包成 RG8；換關前先叫
  prepare(i) {
    if (this.tex[i]) return Promise.resolve(); if (this.job[i]) return this.job[i]; const id = document.getElementById(`a-g${i}a`) ? i : 0;
    return this.job[i] = (async () => { const src = await loadImage(`a-g${id}a`, { aniso: 1 }), m = await loadImage(`a-g${id}m`, { aniso: 1 }); src.generateMipmaps = false; src.minFilter = THREE.LinearFilter; const rt = new THREE.WebGLRenderTarget(1024, 2048, { format: THREE.RGFormat, type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }); const r = this.R.gl, old = r.getRenderTarget(); this.pk.u.t.value = src; r.setRenderTarget(rt); r.render(this.pk.sc, this.pk.cam); r.setRenderTarget(old); src.dispose(); this.tex[i] = { rt, m }; this.job[i] = null; if (this.want === i) this.apply(i); })();
  }
  apply(i) { const t = this.tex[i]; this.gu.tMap.value = t.rt.texture; this.gu.tMask.value = t.m; for (let k = 0; k < 3; k++) if (k !== i && this.tex[k]) { this.tex[k].rt.dispose(); this.tex[k].m.dispose(); this.tex[k] = null; } }
  set(i) {
    this.want = i; if (this.tex[i]) this.apply(i); else this.prepare(i); if (this.i === i) return; this.i = i; const L = LAYOUTS[i]; this.L = L; this.grounds.forEach((g, k) => { g.visible = k === i; }); this.leaves.visible = !!L.leaves; for (const k in this.props) { this.props[k].items = []; this.props[k].mesh.visible = false; } let n = 0; this.lamps = [];
    for (const [m, x, z, yaw = 0, s = 1, y = 0, tilt = 0, glow = 0, tone = 1] of L.items) { if (!this.props[m]) continue; let li = -1 - glow; if (glow === 'lamp') { li = n++; this.lamps.push([x, z, s]); } this.props[m].items.push([x, y, z, s, yaw, tilt, ((x * 12.9898 + z * 78.233) * 0.1 % 1 + 1) % 1, li, tone]); } this.lit.fill(0);
    const e = waves.stages[i]; G.uEdge.value.set(e.hw + 1.5, e.hl + 2, 0, 0); const f = L.fog; G.uFogCol.value.setRGB(...f.col); G.uFogP.value.set(f.near, f.far, 0, 1); this.fu.uFl.value.set(f.y, f.k, 1, 0); G.uMoonCol.value.setRGB(...L.moon); G.uAmbT.value.setRGB(...L.ambT); G.uAmbB.value.setRGB(...L.ambB); G.uWind.value.set(...L.wind);
  }
  update(dt, w) {
    this.t += dt; const R = this.R, B = R.cam.box; if (!this.L) return; if (w.phase === PH.CLEAR && w.stage < 2 && w.stage === this.i) this.prepare(this.i + 1);
    const rr = w.armyR + 3.2, boss = w.bossOn && w.time - w.bossStart < 2.2; for (let i = 0; i < this.lamps.length; i++) { const l = this.lamps[i], d = Math.hypot(l[0] - R.rx, l[1] - R.rz), on = d < rr && !boss ? 1 : 0, k = this.lit[i]; if (on && k < 0.05) { R.part.burst(4, l[0], 1.35 * l[2], l[1], 0.5, 1.8, 0.8, 0.22, P.SPIRIT, PAL.frost, 1, 1, -1.5, 1.2, 0, 2); R.dir.sfx?.(99, l[0], l[1], 0, 0, 0, 0, w); } this.lit[i] += (on - k) * (1 - Math.exp(-dt * (boss ? 9 : on ? 4 : 0.45))); }
    if (R.q.L.deco === 0) this.leaves.visible = false; for (const k in this.props) if (this.props[k].items.length) this.props[k].cull(B, this.lit, R.cam.span > 15.5);
  }
  lights(L) { const c = this.lc || (this.lc = PAL.cyan.clone().lerp(PAL.frost, 0.45)); for (let i = 0; i < this.lamps.length; i++) if (this.lit[i] > 0.02) { const l = this.lamps[i]; L.add(l[0], l[1], 4.6 * l[2], c, this.lit[i] * (0.62 + 0.07 * Math.sin(this.t * 9 + i * 3))); } }
}
