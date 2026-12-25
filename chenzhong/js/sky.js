// 沉鐘｜天空、鐘冠、主索、靜海
{
  const W = window.W, G = W.GLSL;
  W.buildSky = () => {
    const m = W.shader({ uPh: { value: 0 }, uNight: { value: 0 } }, `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.0); gl_Position=p.xyww; }`, `
varying vec3 vD; uniform vec3 uSunDir; uniform float uSunUp,uPh,uNight; uniform vec3 uAmb[10];
void main(){ vec3 d=normalize(vD); float cl=max(uCamL-.35,0.0)*1.12; float k=exp2(cl); vec3 col=vec3(0.0);
 // 天空被折射壓縮成頭頂的一個小圓：sin(θ緣)=2^階·sin(θ本地)
 float sh=length(d.xz)*k; {
  float in_=1.0-smoothstep(.985,1.0,sh); if(cl<=0.0) in_=1.0; in_=mix(1.0,in_,smoothstep(0.0,.25,cl));
  float el=cl<=0.0?max(d.y,0.0):sqrt(max(1.0-sh*sh,0.0)); vec3 s=vec3(d.xz/max(length(d.xz),1e-5)*min(sh,1.0),el).xzy; s=normalize(s);
  float day=1.0-uNight; vec3 zen=mix(vec3(.012,.008,.022),vec3(.20,.085,.105),day),hor=mix(vec3(.07,.022,.03),vec3(.86,.36,.21),day);
  vec3 c=mix(hor,zen,pow(clamp(s.y,0.0,1.0),.42)); float cs=dot(s,uSunDir);
  c+=vec3(.9,.28,.10)*pow(max(cs,0.0),6.0)*.5*uSunUp+vec3(1.0,.45,.2)*pow(max(cs,0.0),60.0)*.6*uSunUp;
  float disc=smoothstep(cos(.030),cos(.027),cs); float limb=sqrt(max(1.0-pow(acos(min(cs,1.0))/.030,2.0),0.0));
  c+=disc*uSunUp*vec3(9.0,3.2,1.0)*(.45+.55*limb)*(.86+.28*vn(s*70.0));
  // 高雲
  if(s.y>.03){ vec2 u=s.xz/(s.y+.12); float f=vn(vec3(u*1.6+uPh*.4,1.0))*.6+vn(vec3(u*4.3+uPh*.7,4.0))*.3+vn(vec3(u*11.0,9.0))*.1; c=mix(c,mix(vec3(.05,.02,.03),vec3(1.0,.5,.36),day)*(.6+.6*f),smoothstep(.52,.86,f)*.55*smoothstep(.03,.25,s.y)); }
  vec3 g=floor(s*190.0); float st=step(.9972,h31(g)); c+=st*uNight*vec3(1.0,.8,.7)*(h31(g+3.0)*1.6+.3);
  // 夜裡的兩顆鄰星
  vec3 pd=normalize(vec3(-.5,.42,.75)); float pc=dot(s,pd); vec3 pl=vec3(.9,.62,.5)*(.4+.6*smoothstep(-.02,.03,dot(s-pd,normalize(vec3(.6,.3,-.2))))); c=mix(c,pl*(.12+.5*uNight)+c*.6,smoothstep(cos(.05),cos(.048),pc));
  c=octave(c,dot(c,vec3(.5))*1.4,c.b*.25,clamp(uCamL,-.6,4.0)*.55); float eye=1.0+min(uCamL,6.0)*.7*step(.02,uCamL);
  col=c*in_*eye; if(uCamL>.6){ float r=sh; col+=vec3(.6,.7,1.0)*exp(-pow((r-1.0)*3.0,2.0))*.5*day*min(uCamL,3.0)*.4; }
 }
 // 頭頂的光塵層整片發著螢光
 float gl=smoothstep(.05,1.0,uCamL); vec3 am=PICK(uAmb,max(uCamL,0.0)); col+=am*gl*mix(.42,.95,smoothstep(-.05,.75,d.y))*(.88+.24*vn(d*vec3(3.0,7.0,3.0)+uPh*.05));
 // 沿視線把霧加進來：往上到緣為止，往下很遠
 vec3 wp; if(d.y>0.0){ float up=max(-uCam.y,0.0)+60.0; wp=uCam+d*min(up/max(d.y,.001),6000.0); } else wp=uCam+d*5200.0;
 gl_FragColor=vec4(mistOver(col,wp),1.0); }`, { side: THREE.BackSide, depthWrite: false, depthTest: true, defines: { MSTEP: 10 } });
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); s.frustumCulled = false; s.renderOrder = 9; W.sky = m; return s;
  };

  // 鐘冠：直徑 24 公尺的實心鐘，裝在口徑 240 公尺的號角裡；八條纜繫在緣上的塔
  W.buildBell = () => {
    const g = new THREE.Group(), b = new W.Geo(), bronze = '8a5a34', dark = '3a2a2c', bone = 'c9b59a';
    const horn = [], N = 26; for (let i = 0; i <= N; i++) { const f = i / N; horn.push([13 + 107 * Math.pow(f, 2.6), 118 - 150 * f]); }
    const inner = horn.slice().reverse().map(p => [Math.max(p[0] - 3, .1), p[1] - .5]);
    b.lathe([...inner, ...horn.slice()].reverse(), 72, { color: (x, y, z) => { const a = Math.atan2(z, x), r = .75 + .25 * Math.cos(a * 24), e = W.ss(-20, -32, y); return W.col(bronze).map((v, i) => v * r * (1 + e * [1.1, .8, .5][i])); } });
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; b.tube([0, .3, .6, .85, 1].map(f => { const r = 14 + 107 * Math.pow(f, 2.6), y = 119 - 150 * f; return [Math.cos(a) * r, y + 1, Math.sin(a) * r]; }), .9, 5, { color: dark, n: 14 }); }
    [[.35, 1.3], [.62, 1.6], [.84, 2], [1, 2.6]].forEach(([f, t]) => b.torus(14 + 107 * Math.pow(f, 2.6), t, 6, 72, { at: [0, 118 - 150 * f, 0], rot: [Math.PI / 2, 0, 0], color: dark }));
    // 號角口緣的 512 分刻：一年的日子
    for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, m = i % 8 === 0; b.box(m ? 3.4 : 1.6, m ? 10 : 5, 1.6, { at: [Math.cos(a) * 122, -32, Math.sin(a) * 122], rot: [0, -a, 0], color: m ? 'e2b46a' : bronze, em: m ? 1.2 : 0 }); }
    // 真正的鐘
    b.lathe([[0, 152], [3, 152], [6, 149], [7.6, 144], [8.4, 138], [9.6, 132], [12, 127], [12, 126], [10.4, 126], [8, 134], [6, 143], [0, 146]].reverse(), 40, { color: 'c98f4a' });
    b.cyl(9, 15, 8, 24, { at: [0, 158, 0], color: dark }); b.cyl(4, 9, 14, 16, { at: [0, 168, 0], color: bone }); b.ball(3, { at: [0, 178, 0], color: 'ffb070', em: 3 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.tube([[Math.cos(a) * 14, 157, Math.sin(a) * 14], [Math.cos(a) * 24, 140, Math.sin(a) * 24], [Math.cos(a) * 20, 118, Math.sin(a) * 20], [Math.cos(a) * 15, 112, Math.sin(a) * 15]], 1.3, 6, { color: bone, n: 12 }); }
    const m = new THREE.Mesh(b.build(), W.mat({ side: THREE.DoubleSide })); g.add(m); W.bellMesh = m;
    // 懸纜
    const c = new W.Geo(); W.pylons = [];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + .2, r = W.edge(0, a) + 60, x = Math.cos(a) * r, z = Math.sin(a) * r, y = W.H(x, z); W.pylons.push([x, y, z, a]);
      for (const s of [-1, 1]) { const pts = []; for (let k = 0; k <= 14; k++) { const f = k / 14, rr = W.lerp(r, 18, f), yy = W.lerp(y + 262, 150 + s * 6, f) - 150 * 4 * f * (1 - f) * .62; pts.push([Math.cos(a) * rr - Math.sin(a) * s * 9 * (1 - f), yy, Math.sin(a) * rr + Math.cos(a) * s * 9 * (1 - f)]); } c.tube(pts, 1.5, 5, { n: 40, color: 'b98f6a' }); if (s > 0) for (let k = 1; k < 14; k++) c.ball(2.4, { at: [pts[k][0], pts[k][1] - 4, pts[k][2]], color: 'ffb870', em: 2.6, s: 6, t: 4 }); }
      const M = new THREE.Matrix4().makeRotationY(-a).setPosition(x, y, z);
      for (const s of [-1, 1]) c.tube([[16, -10, s * 30], [8, 70, s * 17], [2, 170, s * 10], [0, 262, s * 9]], f => 7 - 4.4 * f, 7, { m: M, n: 18, color: bone });
      for (const [h, w] of [[52, 40], [112, 27], [176, 20], [240, 19]]) c.box(3, 4, w, { m: M, at: [8 - h / 32, h, 0], color: dark });
      c.lathe([[0, 292], [2, 286], [7, 276], [11, 262], [8, 258], [0, 257]].reverse(), 14, { m: M, color: '8a4a34' }); c.ball(2.6, { m: M, at: [0, 296, 0], color: 'ff9a5a', em: 4 });
      c.tube([[0, 262, 0], [90, 120, 0], [190, -6, 0]], 1.6, 5, { m: M, color: 'b98f6a', n: 12 });
    }
    g.add(new THREE.Mesh(c.build(), W.mat()));
    return g;
  };

  // 主索：波沿索而下，頻率（緣時）不變、波速每階減半 → 波長每階減半
  W.buildCord = () => {
    const TOP = 130, BOT = -2112, R = 5, K = 240 / (900 * Math.LN2) * Math.PI * 2, P = [], C = [], A = [], N = [], I = []; let y = TOP, i = 0;
    while (y > BOT) { const L = Math.max(-y / 240, 0), dy = Math.max(1.6, 14 * Math.pow(2, -L * .6)); for (let k = 0; k <= 9; k++) { const a = k / 9 * Math.PI * 2; P.push(Math.cos(a) * R, y, Math.sin(a) * R); N.push(Math.cos(a), 0, Math.sin(a)); C.push(...W.col('d8b98e')); A.push(0, 0, 1, a); } if (y - dy > BOT) for (let k = 0; k < 9; k++) { const b = i * 10 + k; I.push(b, b + 1, b + 10, b + 1, b + 11, b + 10); } y -= dy; i++; }
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(P, 3)); g.setAttribute('normal', new F(N, 3)); g.setAttribute('color', new F(C, 3)); g.setAttribute('aux', new F(A, 4)); g.setIndex(I);
    W.cordU = { value: 0 }; W.cordK = K;
    W.cordOffset = y => { const L = Math.max(-y / 240, 0), l = 900 * Math.pow(2, -L), a = Math.min(l * .02, 11) * W.ss(120, -60, y), f = W.cordU.value - K * Math.pow(2, L); return [Math.sin(f) * a, Math.cos(f * .5 + 1) * a * .6]; };
    const m = new THREE.Mesh(g, W.mat({ u: { uCord: W.cordU }, vpre: 'uniform float uCord;', vert: `float LL=max(-p.y/240.0,0.0); float l=900.0*exp2(-LL); float am=min(l*.02,11.0)*smoothstep(120.0,-60.0,p.y); float f=uCord-${K.toFixed(6)}*exp2(LL); p.x+=sin(f)*am; p.z+=cos(f*.5+1.0)*am*.6;`,
      frag: `float tw=sin(vA.w*3.0+vO.y*.55); alb*=.55+.45*smoothstep(-.6,.5,tw); ao=.6+.4*smoothstep(-.8,.2,tw); float ring=smoothstep(.49,.5,abs(fract(vO.y/240.0+.5)-.5)*-1.0+.5+.0); float mk=1.0-smoothstep(1.2,1.6,abs(fract(vO.y/30.0+.5)-.5)*30.0); alb=mix(alb,vec3(1.0,.62,.25),mk*.8); em+=mk*.9;` }));
    m.frustumCulled = false; return m;
  };

  W.buildSea = () => {
    const g = new THREE.CircleGeometry(760, 128, 0, Math.PI * 2); g.rotateX(-Math.PI / 2);
    const m = W.shader({ uRip: { value: 0 } }, `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, G.light + `
varying vec3 vW; uniform float uClock[${W.NCLOCK}]; uniform float uRip;
void main(){ float t=uClock[40]; vec3 V=normalize(uCam-vW); float D=length(uCam-vW); vec2 p=vW.xz; float r=length(p);
 float a=.35/(1.0+D*.004); vec2 g=vec2(vn(vec3(p*.35,t*.25))-vn(vec3(p*.35+9.0,t*.25)),vn(vec3(p*.35+4.0,t*.25))-vn(vec3(p*.35-6.0,t*.25)))*a*.22;
 float w=(r-uRip); float rp=exp(-w*w*.004)*sin(w*.9)*.10; g+=p/max(r,1.0)*rp;
 vec3 N=normalize(vec3(g.x,1.0,g.y)); float F=.03+.97*pow(1.0-max(dot(N,V),0.0),5.0); vec3 R=reflect(-V,N);
 vec3 sky=mix(uMist[8]*1.1,uAmb[9]*1.15,smoothstep(0.0,.8,R.y)); float shore=smoothstep(500.0,640.0,r)+smoothstep(215.0,190.0,r);
 vec3 deep=mix(vec3(.02,.07,.11),vec3(.16,.34,.36),clamp(shore,0.0,1.0))*uAmb[9]; vec3 c=mix(deep,sky,F);
 vec3 hz=vec3(0.0); float gl=pow(max(R.y,0.0),900.0); c+=uAmb[9]*gl*2.0; 
 gl_FragColor=vec4(finish(c,.4,.6,vW),1.0); }`);
    const s = new THREE.Mesh(g, m); s.position.y = W.SEA; W.sea = m; return s;
  };
}
