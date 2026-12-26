// 隊伍行進：開始畫面與結算畫面。低角度迎面看一支隊伍從月下走來；開局時鏡頭從這裡升回俯視。
import * as THREE from 'three';
import { mat, G, PAL, QUAD } from './glsl.js';
import { spawnAlly } from '../sim/souls.js';
import { MA, NU, MC, MP, MZ, S, C, PH, F } from '../sim/const.js';
import { P } from './fx.js';
import { TIERC } from './units.js';
// 天空：月、雲、三層山影。只在低角度鏡頭出現
export class Sky {
  constructor(scene) {
    this.u = { uM: { value: new THREE.Vector4(0, 0.3, 0.16, 0) }, uDawn: { value: 0 } };
    this.mesh = new THREE.Mesh(QUAD, mat({ depthWrite: false, uniforms: this.u, vertexShader: `in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out vec3 d; void main(){ vec3 v=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.); d=transpose(mat3(viewMatrix))*v; gl_Position=vec4(position.xy,.99999,1.); }`,
      fragmentShader: `uniform vec4 uM; uniform float uDawn; in vec3 d; out vec4 o;
      float ridge(float a,float s,float k){ return noi(vec2(a*s,k)).r*.62+noi(vec2(a*s*2.9,k+.31)).g*.26+noi(vec2(a*s*8.7,k+.57)).b*.12; }
      void main(){ vec3 v=normalize(d); float az=atan(v.x,-v.z), el=v.y; float t=uT;
        vec3 zen=mix(vec3(.0028,.0058,.0125),vec3(.060,.130,.270),uDawn), hor=mix(uFogCol*1.15,vec3(1.05,.66,.36),uDawn); vec3 c=mix(hor,zen,pow(sat(el*1.75),.55)); c=mix(c,mix(vec3(.36,.46,.52),vec3(.085,.18,.33),sat(el*2.)),uDawn*sat(el*4.)*(1.-.45*exp(-abs(az-uM.x)*1.4)));
        vec2 mp=vec2(az-uM.x,(el-uM.y)*1.02)/uM.z; float r=length(mp); float halo=exp(-max(0.,r-1.)*.85); c+=mix(vec3(.060,.092,.145),vec3(.62,.44,.24),uDawn)*halo+vec3(.020,.030,.046)*exp(-r*.22);
        vec2 sg=vec2(az*42.,el*46.); vec2 si=floor(sg); float sh=hash(si); vec2 sf=fract(sg)-.5-.36*(vec2(hash(si+7.),hash(si+13.))-.5)*2.; c+=vec3(.62,.75,.9)*step(.90,sh)*smoothstep(.09,.0,length(sf))*(.35+.65*sin(t*1.3+sh*90.)*sin(t*.7+sh*31.))*(1.-uDawn)*sat(el*3.)*sat(r*.6-.7);
        float disc=smoothstep(1.,.985,r); float cr=noi(mp*.115+.23).r*.62+noi(mp*.31+.6).g*.38; vec3 mo=mix(vec3(.36,.46,.60),vec3(1.05,1.10,1.12),smoothstep(.34,.62,cr))*(.80+.20*sqrt(sat(1.-r*r))); mo=mix(mo,vec3(1.55,1.12,.66),uDawn*.94); c=mix(c,mo*1.02,disc);
        float w1=noi(vec2(az*.62+t*.0032,el*2.1+.1)).r*.6+noi(vec2(az*1.7-t*.005,el*6.+.4)).g*.4; float w2=noi(vec2(az*1.1+t*.006+.5,el*4.6+.7)).r*.55+noi(vec2(az*3.1+t*.009,el*13.)).b*.45; float up=noi(vec2(az*.62+t*.0032,el*2.1+.135)).r*.6+noi(vec2(az*1.7-t*.005,el*6.+.45)).g*.4;
        float a1=smoothstep(.46,.72,w1)*sat(1.25-el*1.1), a2=smoothstep(.55,.72,w2)*.55*sat(1.2-abs(el-uM.y)*2.2); float lit=sat((w1-up)*6.+.45); vec3 cc=mix(vec3(.0075,.0135,.026),vec3(.115,.160,.225),lit*.55+.45*halo)*(.35+1.15*halo+.25*exp(-r*.3)); cc=mix(cc,mix(vec3(.20,.27,.36),vec3(1.45,.92,.52),lit*(.45+.55*halo)),uDawn*.85); c=mix(c,cc,a1*.86); c=mix(c,mix(vec3(.02,.032,.054),vec3(.17,.23,.32),halo)*mix(1.,2.6,uDawn),a2*mix(.75,.5,disc));
        float m3=.035+.205*ridge(az,.33,.13), m2=.02+.150*ridge(az+.4,.52,.47), m1=-.005+.105*ridge(az-.2,.9,.81); float px=.0022; vec3 far=mix(uFogCol*1.05,vec3(.30,.33,.38),uDawn);
        float f3=smoothstep(px,-px,el-m3), f2=smoothstep(px,-px,el-m2), f1=smoothstep(px,-px,el-m1); vec3 rim=mix(vec3(.10,.14,.20),vec3(.9,.68,.36),uDawn)*halo;
        c=mix(c,mix(far*.62,far*1.25,sat(1.-el/m3))+rim*.35*smoothstep(-.012,0.,el-m3),f3); c=mix(c,mix(far*.36,far*1.15,pow(sat(1.-el/m2),1.3))+rim*.22*smoothstep(-.008,0.,el-m2),f2); c=mix(c,mix(far*.16,far*1.05,pow(sat(1.-el/max(m1,.01)),1.5)),f1); { float lx=az*64., li=floor(lx), h1=hash(vec2(li,3.)), h2=hash(vec2(li,9.)); vec2 lf=vec2(fract(lx)-.5-.5*(h2-.5),(el-(m2-.012-.05*h1))*64.); float tw=.65+.35*sin(t*(1.5+h2*3.)+h1*40.); c+=mix(vec3(.62,.80,1.),vec3(1.,.72,.42),step(.72,h2))*step(.66,h1)*step(m1+.006,el)*(exp(-dot(lf,lf)*42.)*.85+exp(-dot(lf,lf)*7.)*.10)*tw*(1.-uDawn*.8); }  // 遠處山腳的燈火
        for(int i=0;i<7;i++){ float k=float(i), sd=mod(k,2.)*2.-1., rw=ceil(k*.5), T=fract(t*.021+.30)*1.9-.95; vec2 bp=vec2(uM.x+T-rw*.020+.004*sin(t*.7+k*2.), uM.y+.035+.05*T+sd*rw*.0105+.003*sin(t*.9+k)); vec2 e=(vec2(az,el)-bp)/(.0115*(1.-.06*k)); float fl=sin(t*7.5+k*1.7)*(.55+.45*sin(t*.8+k)); float ax=abs(e.x); float y=e.y-(ax*(.30+.55*fl)-ax*ax*.42*(1.+fl)); float wd=.16*(1.-ax)+.035; c=mix(c,c*.10+vec3(.004,.007,.012),smoothstep(1.02,.92,ax)*smoothstep(wd+.10,wd,abs(y))); }  // 鳥群從月前飛過
        c=mix(c,hor*mix(.95,1.,uDawn),smoothstep(.035,-.02,el));
        o=vec4(c*uDim,1.); if(uDebug>.5) o=vec4(0.,0.,0.,1.); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false; scene.add(this.mesh);
  }
}
const ORDER = [F.LANTERN, F.FOX, F.LION, F.BELL, F.CROW];
export class Parade {
  constructor(R) { this.R = R; this.sky = new Sky(R.scene); this.on = null; this.slot = new Float32Array(MA * 4); this.d = 0; this.t = 0; }
  clear(w, allies) { for (let i = allies ? 0 : MA; i < NU; i++) w.alive[i] = 0; w.nE = 0; if (allies) w.nA = 0; w.cAlive.fill(0); w.pAlive.fill(0); w.zAlive.fill(0); w.bossOn = 0; w.hyT = 0; w.chargeT = 0; w.sacT = 0; w.shp = w.shpMax; w.nC = 0; }
  enter(w, mode) {
    this.on = mode; this.t = 0; this.d = 0; this.clear(w, mode === 'title'); w.phase = PH.PLAY; w.time = 60;
    if (mode === 'title') { const put = (f, t, n) => { for (let k = 0; k < n; k++) spawnAlly(w, f, t, 0, 0); }; put(0, 1, 9); put(1, 1, 7); put(2, 1, 5); put(0, 2, 4); put(1, 2, 3); put(4, 2, 3); put(3, 2, 3); put(4, 1, 3); put(0, 3, 1); put(1, 3, 2); put(2, 3, 1); put(3, 3, 1); put(4, 3, 1); put(0, 4, 1); put(2, 4, 1); put(1, 4, 1); put(3, 4, 1); }
    // 隊形：小的在前面蹦跳，越後面越大；鴉在上空
    const id = []; for (let i = 0; i < MA; i++) if (w.alive[i]) { id.push(i); w.state[i] = S.FREE; w.stT[i] = 0; w.charm[i] = w.lk[i] = 0; w.flash[i] = -9; w.clip[i] = C.WALK; w.clipT[i] = 0; w.gen[i]++; }
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77), key = i => w.tier[i] * 10 + (w.kind[i] === F.CROW ? 3 : 0) + rnd() * 11; const ks = new Map(id.map(i => [i, key(i)])); id.sort((a, b) => ks.get(a) - ks.get(b)); const sl = this.slot; let z = 1.5, k = 0;
    while (k < id.length) { const big = w.tier[id[k]] > 2 && w.kind[id[k]] !== F.CROW, n = w.tier[id[k]] === 4 ? 1 : big ? 2 : 3 + (rnd() > 0.55 ? 1 : 0); let mr = 0; const row = id.slice(k, k + n); k += n; for (const i of row) mr = Math.max(mr, w.r[i]); const wd = row.reduce((a, i) => a + w.r[i] * 2 + 0.28, 0); let x = -wd / 2 * (0.92 + rnd() * 0.3); for (const i of row) { x += w.r[i] + 0.14; const o = i * 4, cr = w.kind[i] === F.CROW; sl[o] = x + (rnd() - 0.5) * 0.4 + (cr ? (rnd() - 0.5) * 5 : 0); sl[o + 1] = z + (rnd() - 0.5) * 0.45; sl[o + 2] = cr ? 2.3 + rnd() * 1.8 : 0; sl[o + 3] = rnd(); x += w.r[i] + 0.14; } z += mr * 2 + 0.22; }
    this.len = z; const L = this.R.stage; this.z0 = mode === 'title' ? -7 : 2; this.sky.mesh.visible = true; w.armyR = 6; w.span = 10; w.syaw = 0; w.souls = w.need() * 0.9; this.place(w, 0); const R = this.R; R.rx = w.sx; R.rz = w.sz; R.ryaw = w.syaw; R.cam.snap(w.sx, w.sz, 10); R.cam.fk = 1; R.hero.fresh = true; R.units.lc.fill(255); R.dir.tail = w.evHead; R.dir.hurt = 0; R.dir.dimT = 1; R.field.first = true; R.sync(w);
    if (this.dawn0 === undefined) this.dawn0 = [G.uAmbT.value.clone(), G.uFogCol.value.clone()]; else { this.dawn0[0].copy(G.uAmbT.value); this.dawn0[1].copy(G.uFogCol.value); }
    if (L.gu) L.gu.uMoonP.value.w = 1;
  }
  leave() { if (!this.on) return; this.on = null; this.sky.u.uDawn.value = 0; if (this.dawn0) { G.uAmbT.value.copy(this.dawn0[0]); G.uFogCol.value.copy(this.dawn0[1]); } this.R.stage.gu.uMoonP.value.w = 0; }
  px(z) { return Math.sin(z * 0.16 + 0.5) * 1.15 + Math.sin(z * 0.37) * 0.25; }
  place(w, dt) {
    const head = this.z0 + this.d, t = w.time; w.sx = w.spx = this.px(head); w.sz = w.spz = head; w.syaw = w.spyaw = Math.atan(this.px(head + 0.5) - this.px(head - 0.5)) + 0.50; /* 臉朝鏡頭，燈才不會擋住斗笠 */ w.svx = 0; w.svz = 0.9;
    for (let i = 0; i < MA; i++) { if (!w.alive[i]) continue; const o = i * 4, s = this.slot, sd = s[o + 3], z = head - s[o + 1] + Math.sin(t * 0.8 + sd * 20) * 0.10, fly = s[o + 2], x = this.px(z) + s[o] + Math.sin(t * 0.55 + sd * 30) * 0.12; w.px[i] = w.x[i]; w.pz[i] = w.z[i]; w.x[i] = w.px[i] = x; w.z[i] = w.pz[i] = z; w.yaw[i] = w.pyaw[i] = Math.atan(this.px(z + 0.5) - this.px(z - 0.5)) + Math.sin(t * 0.9 + sd * 17) * 0.22; const hop = w.tier[i] < 2 && w.kind[i] === F.LANTERN ? Math.abs(Math.sin(t * 5 + sd * 9)) * 0.10 : 0; w.y[i] = w.py[i] = fly ? fly + Math.sin(t * 1.4 + sd * 12) * 0.22 : hop; }
  }
  // 鏡頭與隊伍每幀推進。mode：title / win
  update(w, dt, mode) {
    if (this.on !== mode) this.enter(w, mode); const R = this.R, port = R.cw < R.ch, v = 0.62; this.t += dt; w.time += dt; this.d += dt * v; const end = mode === 'title' ? 27 : 24; if (this.d > end) { R.dir.dimT = 0; if (R.dir.dim < 0.04) { this.d = 0; this.place(w, dt); R.rx = w.sx; R.rz = w.sz; R.cam.snap(w.sx, w.sz, 10); R.hero.fresh = true; R.field.first = true; R.dir.dimT = 1; } }
    this.place(w, dt); R.sync(w); const s = Math.sin(this.t * 0.11), c = R.cam; c.fk = 1; const f = c.free;
    if (port) { f.p.set(1.5 + s * 0.5, 1.75, 7.4); f.l.set(0.35, 2.55, -4.5); f.fov = 50; this.sky.u.uM.value.set(-0.23 - s * 0.02, 0.235, 0.135, 0); } else { f.p.set(3.1 + s * 0.8, 1.55, 7.0); f.l.set(0.7, 2.05, -5); f.fov = 38; this.sky.u.uM.value.set(-0.20 - s * 0.03, 0.225, 0.15, 0); }
    if (mode === 'win') { const k = Math.min(1, this.t / 7), e = k * k * (3 - 2 * k); this.sky.u.uDawn.value = e; G.uAmbT.value.copy(this.dawn0[0]).lerp(DAWN_A, e); G.uFogCol.value.copy(this.dawn0[1]).lerp(DAWN_F, e); }
    if (Math.random() < dt * 9) { const z = R.rz - Math.random() * 16, a = Math.random() * 6.28, r = 1.5 + Math.random() * 2.5; R.part.put(this.px(z) + Math.cos(a) * r, 0.2, z, 0.15, 0.35 + Math.random() * 0.4, 0.1, 3 + Math.random() * 2, 0.07, 0.03, P.STAR, TIERC[Math.floor(Math.random() * 3)], 1.0, 1, -0.03, 0.2, 0, 2); }
    R.frame(w, dt, 1, 0, v, 0);
  }
}
const DAWN_A = new THREE.Color(0.17, 0.23, 0.31), DAWN_F = new THREE.Color(0.17, 0.215, 0.25);
