// 場景：地面、物件、薄霧、落葉、石燈。每關一套，物件幾何開場就建好，地面貼圖在換關前才備妥。
import * as THREE from 'three';
import { mat, G, PAL, QUAD } from './glsl.js';
import { SHADE } from './units.js';
import { loadImage } from './assets.js';
import { LAYOUTS } from './layout.js';
import { P } from './fx.js';
import { PH } from '../sim/const.js';
import waves from '../../data/waves.json';

// 每關的所有物件烘成一個大網格，依 z 排序；一次繪製，只畫看得到的那一段。緩衝區開場就配好，換關只改內容。
class Bake {
  constructor(models, layouts, scene) {
    this.M = models; let V = 0, I = 0; for (const L of layouts) { let v = 0, n = 0; for (const it of L.items) { const g = models[it[0]]; if (!g) continue; v += g.nv; n += g.n0 + g.n1; } V = Math.max(V, v); I = Math.max(I, n); }
    const g = this.geo = new THREE.BufferGeometry(); this.V = V; const B = (A, n, k, norm) => { const b = new THREE.BufferAttribute(new A(n * k), k, norm); b.setUsage(THREE.DynamicDrawUsage); return b; };
    g.setAttribute('position', B(Int16Array, V, 4, true)); // 公尺 ÷ 128，解析度 4 mm
     g.setAttribute('normal', B(Int8Array, V, 4, true)); g.setAttribute('uv', B(Uint16Array, V, 2, true)); g.setAttribute('aCol', B(Uint8Array, V, 4, true)); g.setAttribute('aMisc', B(Uint8Array, V, 4, true)); g.setAttribute('aI', B(Uint8Array, V, 4, true)); g.setIndex(B(Uint32Array, I, 1)); this.r = [[], []]; this.lit = { value: new Float32Array(40) }; this.n = 0;
    this.mesh = new THREE.Mesh(g, mat({ side: THREE.DoubleSide, uniforms: { uLit: this.lit, uAl: { value: new THREE.Vector3(1, 1, 1) } }, vertexShader: `in vec3 position,normal; in vec2 uv; in vec4 aCol,aMisc,aI; uniform float uLit[40]; uniform mat4 viewMatrix,projectionMatrix; out vec2 vUv; out vec4 vCol; out vec3 vN,vW; out vec4 vM; out vec3 vI;
      void main(){ vec3 w=position*128.; float f=aMisc.y*aMisc.y; if(f>.001){ vec2 g=field(w.xz).ga; float t=uT*1.6+w.x*.6+w.z*.4; vec2 wind=uWind*(.10+.10*sin(t)+.05*sin(t*2.7+aI.x*9.)); float k=min(1.,g.y); w.xz+=f*(wind+vec2(sin(t*5.),cos(t*4.3))*k*.16); w.y-=f*k*.10; } int li=int(aI.y*255.+.5); vN=normal; vUv=uv; vCol=aCol; vM=aMisc; vW=w; vI=vec3(aI.w*4.*(li<40?uLit[li]:1.),aI.x*10.,aI.z*2.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: SHADE + `uniform vec3 uAl; in vec2 vUv; in vec4 vCol; in vec3 vN,vW; in vec4 vM; in vec3 vI; out vec4 o; void main(){ vec3 at=texture(tAtlas,vUv).rgb; vec3 V=normalize(uCam-vW),N=normalize(vN); if(!gl_FrontFacing) N=-N; N=bump(N,vW,vUv,at.b,.05); vec3 alb=pow(vCol.rgb,vec3(2.2))*vI.z*uAl; float fl=.85+.15*sin(uT*11.+vI.y*7.)*sin(uT*7.3+vI.y);
        vec3 c=shade(alb,at,N,vW,V,vM.x,vCol.a*vI.x,mix(vec3(.05,.75,.62),vec3(.8,.97,1.),.35),fl,.7,vec3(0.),0.); c=fogMix(c,vW); o=vec4(c*uDim,1.); if(uDebug>.5) o=vec4(0.,0.,0.,1.); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; scene.add(this.mesh);
  }
  // items: [模型, x, z, 朝向, 大小, 高度, 傾斜, 燈號或發光, 明度]，分批寫入避免卡住畫面
  *fill(items, lampId) {
    const g = this.geo, A = g.attributes, ps = A.position.array, nr = A.normal.array, uv = A.uv.array, co = A.aCol.array, mi = A.aMisc.array, ai = A.aI.array, ix = g.index.array, ord = items.map((it, i) => [it, i]).filter(q => this.M[q[0][0]]).sort((a, b) => a[0][2] - b[0][2]); this.r = [[], []]; let v = 0, n = 0, w = 0; const base = [], rad = [];
    for (const [it, id] of ord) {
      const m = this.M[it[0]], [, x, z, yaw = 0, s = 1, y = 0, tl = 0, glow = 0, tone = 1] = it, cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tl), st = Math.sin(tl), P = m.position, N = m.normal, sd = Math.round((((x * 12.9898 + z * 78.233) * 0.1 % 1 + 1) % 1) * 255), li = glow === 'lamp' ? lampId[id] : 255, gk = Math.min(255, Math.round((glow === 'lamp' ? 1 : glow) / 4 * 255)), tn = Math.min(255, Math.round(tone / 2 * 255)); let r = 0;
      for (let i = 0; i < m.nv; i++) { const o = v + i, a = P[i * 3] * s, b = P[i * 3 + 1] * s, c = P[i * 3 + 2] * s, px = a * ct - b * st, py = a * st + b * ct; ps[o * 4] = (px * cy + c * sy + x) * 255.99; ps[o * 4 + 1] = (py + y) * 255.99; ps[o * 4 + 2] = (-px * sy + c * cy + z) * 255.99; r = Math.max(r, Math.abs(a), Math.abs(c)); const e = N[i * 4], f = N[i * 4 + 1], h = N[i * 4 + 2], nx = e * ct - f * st; nr[o * 4] = nx * cy + h * sy; nr[o * 4 + 1] = e * st + f * ct; nr[o * 4 + 2] = -nx * sy + h * cy; ai[o * 4] = sd; ai[o * 4 + 1] = li; ai[o * 4 + 2] = tn; ai[o * 4 + 3] = gk; }
      uv.set(m.uv, v * 2); co.set(m.col, v * 4); mi.set(m.misc, v * 4); base.push(v); rad.push(r + 1); v += m.nv; w += m.nv; if (w > 9000) { w = 0; yield; }
    }
    for (let q = 0; q < 2; q++) { ord.forEach(([it], k) => { const m = this.M[it[0]], a = q && m.n1 ? m.n0 : 0, c = q && m.n1 ? m.n1 : m.n0, b = base[k]; for (let i = 0; i < c; i++) ix[n + i] = m.index[a + i] + b; this.r[q].push([it[2] - rad[k], it[2] + rad[k], n, n + c]); n += c; }); yield; }
    this.used = [v, n];
  }
  upload() { const [v, n] = this.used, A = this.geo.attributes; for (const k in A) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, v * A[k].itemSize); A[k].needsUpdate = true; } this.geo.index.clearUpdateRanges(); this.geo.index.addUpdateRange(0, n); this.geo.index.needsUpdate = true; }
  cull(B, far) { const L = this.r[far ? 1 : 0]; let a = 1e9, b = 0; for (const e of L) if (e[1] > B.z0 - 3 && e[0] < B.z1 + 4) { if (e[2] < a) a = e[2]; if (e[3] > b) b = e[3]; } this.mesh.visible = b > a; if (b > a) this.geo.setDrawRange(a, b - a); }
}
// 地面共用：由高度差得到法線、月光、軍團光（帶方向）、燈、積水反光
const GND = /* glsl */`
uniform sampler2D tMap,tMask,tDet; uniform vec4 uMapS; in vec3 vW; out vec4 o;
vec2 mapUv(vec2 p){ return clamp(p*uMapS.xy+.5,.001,.999); }
float cloudSh(vec2 p){ return smoothstep(.30,.62,noi(p*.011+uT*vec2(.0045,.0022)).r); }
vec3 lit(vec3 alb,vec3 N,float ao,float wet,float rough){
  vec2 p=vW.xz; vec3 V=normalize(uCam-vW); float sh=cloudSh(p); vec3 l0=lmRaw(p); vec3 lx=lmRaw(p+vec2(.9,0.)),lz=lmRaw(p+vec2(0.,.9)); vec2 g=vec2(lum(lx-l0),lum(lz-l0)); float gl=length(g); vec2 ld=g/(gl+.03); float lq=lampQ(p); vec3 L=lmC(l0)*(1.-.80*sat(lq)); ao*=1.-.66*sat(texture(tLm,(p-uLm.xy)*uLm.zw+.5).a*1.25);
  vec2 lp=p-uLamp.xz; float la=atan(lp.y,lp.x), lr=length(lp); float spoke=mix(1.,.62+.38*smoothstep(-.75,-.35,cos(la*6.+sin(uT*1.3)*.35)),smoothstep(.5,1.6,lr)); // 燈骨在地上拖出六道淡影
  float ndl=sat(dot(N,uMoonDir)); vec3 c=alb*(uMoonCol*pow(ndl,2.)*(.14+.86*sh*sh)*ao+mix(uAmbB,uAmbT,N.y)*(.55+.5*ao));
  float dirl=1.+dot(N.xz,ld)*2.8; c+=alb*L*max(.10,dirl)*4.2*ao+L*.012; c*=1.-.42*sat(lq); c+=mix(alb,vec3(lum(alb))*1.15,.7)*lampLight(vW,N)*(8.5+5.*lq)*spoke*ao+uLampCol*lq*lq*.022;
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
// 沉水渡口：木棧道＋淺水。水面映出軍團的光（沿視線往上找光源，拉成長條），走過有漣漪
const FERRY = GND + /* glsl */`
void main(){ vec2 p=vW.xz,u=mapUv(p); vec2 e=vec2(1./1024.,1./2048.); vec2 m=texture(tMap,u).rg; vec3 k=texture(tMask,u).rgb; vec3 d=texture(tDet,p*.21).rgb,d2=texture(tDet,p*.077+.3).rgb; vec3 V=normalize(uCam-vW);
  float pv=smoothstep(.40,.50,m.g+(d.r-.5)*.10); vec3 c;
  if(pv>.02){ float hx=texture(tMap,u+vec2(e.x,0.)).g-m.g,hz=texture(tMap,u+vec2(0.,e.y)).g-m.g; vec3 N=normalize(vec3(-hx*5.,1.,-hz*5.)+vec3(d.r-.5,0.,d.g-.5)*.35); float a=m.r*(.62+.7*d.r); vec3 alb=mix(vec3(.020,.024,.030),vec3(.165,.160,.150),a*a*1.2); alb=mix(alb,vec3(.022,.060,.056)*(.5+1.2*d.b),k.g*.7*smoothstep(.3,.6,d.b+.3*k.g)); float w2=.35*smoothstep(.4,.7,d2.g); float ao=smoothstep(.40,.62,m.g); c=lit(alb,N,.35+.65*ao,w2,.5); }
  vec3 cd=c;
  if(pv<.98){
    vec3 f0=field(p).rgb; float es=.20; float gx=field(p+vec2(es,0.)).g-field(p-vec2(es,0.)).g,gz=field(p+vec2(0.,es)).g-field(p-vec2(0.,es)).g; vec2 w1=noi(p*.050+uT*vec2(.010,.017)).rg-.5,w2=noi(p*.145-uT*vec2(.022,.013)).rg-.5; float calm=1.; vec3 N=normalize(vec3(-gx*1.7+w1.x*.20+w2.x*.17,1.,-gz*1.7+w1.y*.20+w2.y*.17));
    float dep=.35+.65*k.b; vec2 rf=p-N.xz*.55*dep; vec2 mr=texture(tMap,mapUv(rf)).rg; vec3 mud=mix(vec3(.010,.016,.018),vec3(.075,.085,.080),mr.r*(.6+.6*texture(tDet,rf*.21).g)); float sh=cloudSh(p); vec3 L=light(p-N.xz*.4);
    vec3 under=mud*(uMoonCol*(.10+.35*sh)+uAmbT*.8+L*3.2)*exp(-dep*vec3(1.9,1.15,1.0)); under+=vec3(.004,.016,.022)*(1.+.8*sh)+L*vec3(.010,.050,.055)*dep;
    vec3 R=reflect(-V,N); vec2 rd=R.xz/max(R.y,.3); float fr=.10+.9*pow(1.-sat(dot(N,V)),4.); vec3 rf2=vec3(0.); rf2+=lmRaw(p+rd*.35)*.55; rf2+=lmRaw(p+rd*.95)*.42; rf2+=lmRaw(p+rd*1.8)*.28; rf2+=lmRaw(p+rd*3.0)*.16; rf2=lmC(rf2*1.1); float br=.55+.9*smoothstep(-.10,.16,N.z+N.x*.4); c=under+rf2*br*.34;
    vec3 sky=mix(uAmbT*.55,uMoonCol*.20,smoothstep(.45,.95,R.y)*sh); c+=sky*fr*1.5; vec3 H=normalize(V+uMoonDir); float nh=sat(dot(N,H)); vec2 w3=noi(p*.46+uT*vec2(.05,-.04)).rg-.5; vec3 N3=normalize(N+vec3(w3.x,0.,w3.y)*.16); float n3=sat(dot(N3,H)); c+=uMoonCol*(pow(n3,900.)*1.5+pow(nh,90.)*.055)*(.12+.88*sh); vec3 lv=normalize(uLamp.xyz-vW); float lh=sat(dot(N,normalize(V+lv))); float la=uLamp.w/(1.+.05*dot(uLamp.xyz-vW,uLamp.xyz-vW)); c+=uLampCol*la*(pow(lh,160.)*2.6+pow(lh,18.)*.22);
    float cr=smoothstep(.05,.26,f0.g)-smoothstep(.26,.7,f0.g)*.5; c+=(L*.55+uMoonCol*.10)*cr*.6; float sh2=smoothstep(.20,.34,m.g+w2.x*.10+f0.g*.10)*(1.-smoothstep(.34,.46,m.g)); c+=(uMoonCol*.09+L*.35)*sh2*(.4+.8*d.g);   // 水線
    float und=0.; for(int i=1;i<4;i++){ und=max(und,smoothstep(.42,.5,texture(tMap,mapUv(p-vec2(0.,float(i)*.13))).g)*(1.-float(i)*.22)); } c*=1.-und*.55; }
  c=mix(c,cd,pv); c=fogMix(c,vW); o=vec4(c*uDim,1.); if(uDebug>.5) o=vec4(0.,0.,0.,1.); }`;
// 斷橋雲海：白石橋面；邊緣外是往下看的雲海，巨大的月亮沉在雲裡
const BRIDGE = GND + /* glsl */`
uniform vec4 uMoonP; float cl(vec2 q,float t){ vec2 w=vec2(.012,.006)*t; float n=noi(q*.0125+w).r*.55+noi(q*.031-w*1.4).g*.30+noi(q*.081+w*2.).r*.15; return n; }
void main(){ vec2 p=vW.xz,u=mapUv(p); vec2 e=vec2(1./1024.,1./2048.); vec2 m=texture(tMap,u).rg; vec3 k=texture(tMask,u).rgb; vec3 d=texture(tDet,p*.21).rgb,d2=texture(tDet,p*.077+.3).rgb; vec2 im=step(abs(p),vec2(19.8,39.8)); float dk=smoothstep(.17,.23,m.g)*im.x*im.y; vec3 c=vec3(0.);
  if(dk>.01){ float hx=texture(tMap,u+vec2(e.x,0.)).g-m.g,hz=texture(tMap,u+vec2(0.,e.y)).g-m.g; vec3 N=normalize(vec3(-hx*9.,1.,-hz*9.)+vec3(d.r-.5,0.,d2.r-.5)*.10); float a=m.r*(.80+.36*d.r); vec3 alb=mix(vec3(.030,.042,.060),vec3(.30,.35,.405),a*a*1.05); alb=mix(alb,vec3(.045,.085,.090)*(.6+d.b),k.g*.45*smoothstep(.3,.6,d.b+.3*k.g)); float wet=smoothstep(.45,.75,k.b)*.75; alb*=1.-.35*wet; float ao=mix(.55,1.,smoothstep(.34,.56,m.g)); N=normalize(mix(N,vec3(0.,1.,0.),wet*.8)); c=lit(alb,N,ao,wet,.35); }
  if(dk<.99){ vec2 rd=p-uCam.xz; float iy=1./uCam.y; vec2 dir=rd*iy; vec3 L=light(p);
    float t=uT; vec2 q1=p+dir*5.,q2=p+dir*17.,q3=p+dir*60.; float n1=cl(q1*1.5,t*1.3),n2=cl(q2+40.,t); float n1s=cl(q1*1.5+vec2(-1.6,-2.0),t*1.3),n2s=cl(q2+40.+vec2(-2.6,-3.4),t); float a1=smoothstep(.50,.72,n1),a2=smoothstep(.36,.66,n2);
    vec2 mc=q3-uMoonP.xy; float md=length(mc); float r=uMoonP.z; float lim=sat(1.-md/r); vec3 mo=vec3(0.); float disc=smoothstep(r,r-.5,md); vec2 mu=mc/r; float cra=noi(mu*.23+.1).r*.6+noi(mu*.61+.4).g*.4; mo=vec3(.80,.90,1.)*(.62+.75*smoothstep(.30,.68,cra))*(.72+.28*sqrt(lim))*disc*1.05; float halo=exp(-max(0.,md-r)*.045);
    vec3 abyss=vec3(.0035,.0075,.0165)+vec3(.030,.052,.085)*halo*.9; c=mix(c,c,1.); vec3 b=abyss+mo; float hl=.22+1.35*halo; float lit2=sat((n2-n2s)*7.+.42),lit1=sat((n1-n1s)*7.+.42);
    vec3 c2=mix(vec3(.010,.019,.036),vec3(.115,.165,.235),lit2)*hl; b=mix(b,c2+mo*.10,a2*.90); vec3 c1=mix(vec3(.013,.024,.044),vec3(.150,.205,.280),lit1)*(.45+.75*halo)+L*vec3(.16)*(.4+.8*lit1); b=mix(b,c1,a1*.86);
    float wl=0.,wt=0.; vec2 dn=normalize(rd); for(int i=1;i<=6;i++){ float s=float(i)*.30; vec2 pw=p-vec2(dn.x*.6,dn.y)*-s; pw=p+vec2(rd.x*iy,rd.y*iy)*s*1.2; float g=smoothstep(.17,.23,texture(tMap,mapUv(pw)).g)*step(abs(pw.y),39.8); if(g>.5&&wl<.5){ wl=1.; wt=float(i)/6.; } }
    if(wl>.5){ float st=noi(vec2(p.x*.09,wt*.7+p.x*.01)).g; vec3 wall=mix(vec3(.105,.130,.165),vec3(.020,.030,.046),smoothstep(0.,1.,wt))*(.5+.9*st)*(.6+.4*step(.18,fract(p.x*.42+floor(wt*2.4)*.5)))*(1.-.4*step(.93,fract(wt*2.4))); wall=wall*(uMoonCol*.55+uAmbT*1.2)*1.5+wall*L*1.1; b=mix(wall,b,smoothstep(.45,1.,wt)*a1*.8+smoothstep(.75,1.,wt)*.5); }
    c=mix(b,c,dk); }
  c=fogMix(c,vW); o=vec4(c*uDim,1.); if(uDebug>.5) o=vec4(0.,0.,0.,1.); }`;
export const GROUNDS = [TEMPLE, FERRY, BRIDGE];
export class Stage {
  constructor(R) {
    this.R = R; this.group = new THREE.Group(); R.scene.add(this.group); this.i = -1; this.tex = [null, null, null]; this.job = [null, null, null]; this.t = 0;
    const vs = `in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out vec3 vW; void main(){ vW=vec3(position.x*170.+uFocus.x,0.,position.z*210.+uFocus.z); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`; const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.gu = { tMap: { value: null }, tMask: { value: null }, tDet: { value: null }, uMapS: { value: new THREE.Vector4(1 / 40, 1 / 80, 0, 0) }, uMoonP: { value: new THREE.Vector4(0, 0, 30, 0) } };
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
    this.bake = new Bake(R.models, LAYOUTS, this.group); this.ready = -1;
    this.lit = this.bake.lit.value;
  }
  async load() { const t = await loadImage('a-gdetail', { repeat: true, aniso: 4 }); this.gu.tDet.value = t; this.pk = { sc: new THREE.Scene(), cam: new THREE.Camera(), u: { t: { value: null } } }; const q = new THREE.Mesh(QUAD, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: this.pk.u, vertexShader: 'in vec3 position; out vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; in vec2 u; out vec4 o; uniform sampler2D t; void main(){ o=vec4(texture(t,vec2(u.x*.5,u.y)).g,texture(t,vec2(u.x*.5+.5,u.y)).g,0.,1.); }' })); q.frustumCulled = false; this.pk.sc.add(q); await this.prepare(0); }
  // 解碼地面貼圖，明度與高度打包成 RG8；換關前先叫
  prepare(i) {
    if (this.tex[i]) return Promise.resolve(); if (this.job[i]) return this.job[i]; const id = document.getElementById(`a-g${i}a`) ? i : 0;
    return this.job[i] = (async () => { const src = await loadImage(`a-g${id}a`, { aniso: 1 }), m = await loadImage(`a-g${id}m`, { aniso: 1 }); src.generateMipmaps = false; src.minFilter = THREE.LinearFilter; const rt = new THREE.WebGLRenderTarget(1024, 2048, { format: THREE.RGFormat, type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }); const r = this.R.gl, old = r.getRenderTarget(); this.pk.u.t.value = src; r.setRenderTarget(rt); r.render(this.pk.sc, this.pk.cam); r.setRenderTarget(old); src.dispose(); this.tex[i] = { rt, m }; this.job[i] = null; if (this.want === i) this.apply(i); })();
  }
  async redo() { const i = this.want ?? 0; for (let k = 0; k < 3; k++) { if (this.tex[k]) { this.tex[k].rt.dispose(); this.tex[k].m.dispose(); } this.tex[k] = null; this.job[k] = null; } await this.prepare(i); this.apply(i); }
  apply(i) { const t = this.tex[i]; this.gu.tMap.value = t.rt.texture; this.gu.tMask.value = t.m; for (let k = 0; k < 3; k++) if (k !== i && this.tex[k]) { this.tex[k].rt.dispose(); this.tex[k].m.dispose(); this.tex[k] = null; } }
  lampsOf(L) { const out = {}; let n = 0; L.items.forEach((it, i) => { if (it[7] === 'lamp') out[i] = n++; }); return out; }
  // 物件網格分段寫入。非同步時每段之間讓出主執行緒；sync 直接做完
  bakeTo(i, sync) {
    if (this.ready === i) return null; const L = LAYOUTS[i], it = this.bake.fill(L.items, this.lampsOf(L)); this.baking = i; this.ready = -1; const end = () => { this.bake.upload(); this.ready = i; };
    if (sync) { while (!it.next().done); end(); return null; } return (async () => { while (this.baking === i) { if (it.next().done) { end(); return; } await new Promise(r => setTimeout(r)); } })();
  }
  set(i) {
    this.want = i; if (this.tex[i]) this.apply(i); else this.prepare(i); if (this.i === i) return; this.i = i; const L = LAYOUTS[i]; this.L = L; this.grounds.forEach((g, k) => { g.visible = k === i; }); this.leaves.visible = !!L.leaves; this.lamps = L.items.filter(it => it[7] === 'lamp').map(it => [it[1] + (it[9]?.[0] || 0), it[2] + (it[9]?.[1] || 0), it[4] || 1, it[9]?.[2] || 1.35]); this.lit.fill(0); this.bakeTo(i, true);
    const e = L.edge || [waves.stages[i].hw + 1.5, waves.stages[i].hl + 2]; G.uEdge.value.set(e[0], e[1], 0, 0); const f = L.fog; G.uFogCol.value.setRGB(...f.col); G.uFogP.value.set(f.near, f.far, 0, 1); this.fu.uFl.value.set(f.y, f.k, 1, 0); G.uMoonCol.value.setRGB(...L.moon); G.uAmbT.value.setRGB(...L.ambT); G.uAmbB.value.setRGB(...L.ambB); G.uWind.value.set(...L.wind); this.bake.mesh.material.uniforms.uAl.value.set(...(L.tint || [1, 1, 1]));
  }
  update(dt, w) {
    this.t += dt; const R = this.R, B = R.cam.box; if (!this.L) return; if (w.phase === PH.CLEAR && w.phaseT < 0 && w.stage < 2 && w.stage === this.i) { this.prepare(this.i + 1); this.R.boss.decode(this.i + 1); }
    const rr = w.armyR + 3.2, boss = w.bossOn && w.time - w.bossStart < 2.2; for (let i = 0; i < this.lamps.length; i++) { const l = this.lamps[i], d = Math.hypot(l[0] - R.rx, l[1] - R.rz), on = d < rr && !boss ? 1 : 0, k = this.lit[i]; if (on && k < 0.05) { R.part.burst(4, l[0], l[3] * l[2], l[1], 0.5, 1.8, 0.8, 0.22, P.SPIRIT, PAL.frost, 1, 1, -1.5, 1.2, 0, 2); R.dir.sfx?.(99, l[0], l[1], 0, 0, 0, 0, w); } this.lit[i] += (on - k) * (1 - Math.exp(-dt * (boss ? 9 : on ? 4 : 0.45))); }
    if (R.q.L.deco === 0) this.leaves.visible = false; this.bake.cull(B, R.cam.span > 15.5 && R.cam.fk < 0.01); if (this.i === 2) { const q = this.gu.uMoonP.value; q.set(R.cam.x * 0.45 + 34, R.cam.z * 0.6 - 26, q.w > 0 || R.cam.fk > 0.05 ? 0.01 : 27, q.w); }
  }
  lights(L) { const c = this.lc || (this.lc = PAL.cyan.clone().lerp(PAL.frost, 0.45)); for (let i = 0; i < this.lamps.length; i++) if (this.lit[i] > 0.02) { const l = this.lamps[i]; L.add(l[0], l[1], 4.6 * l[2], c, this.lit[i] * (0.62 + 0.07 * Math.sin(this.t * 9 + i * 3))); } }
}
