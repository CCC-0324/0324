// 沉鐘｜河流與瀑布、雨、塵雪、光塵
{
  const W = window.W, G = W.GLSL; W.builders = W.builders || [];
  W.builders.push(['引五條河入淵', scene => {
    const P = [], N = [], U = [], I = []; let base = 0;
    for (let k = 0; k < 5; k++) {
      let r = 3000, s = 0, prev = null, wd = 9;
      while (r > 640) {
        const t = W.riverT(k, r), x = Math.cos(t) * r, z = Math.sin(t) * r; let y = W.H(x, z);
        if (y < W.SEA - 1) break;
        const w = W.riverW(r) * .82, L = -y / 240, steep0 = prev ? W.clamp((prev[1] - y) / Math.max(.1, prev[3] - r) / 3, 0, 1) : 0, wide = (wd = wd + (w * (L > 5.02 ? .55 : 1) * (1 + steep0 * .75) - wd) * .3), nx = -Math.sin(t), nz = Math.cos(t);
        const steep = prev ? W.clamp((prev[1] - y) / Math.max(.1, prev[3] - r) / 3, 0, 1) : 0; y += W.lerp(1.7, 2.2, steep); if (prev) { y = Math.min(y, prev[1] + .02); s += Math.hypot(x - prev[0], y - prev[1], z - prev[2]); }
        for (let j = 0; j <= 6; j++) { const q = j / 6 * 2 - 1; P.push(x + nx * wide * q, y - (steep > .4 ? q * q * 1.5 : 0) - Math.cos(t) * 0, z + nz * wide * q); N.push(Math.cos(t) * -steep, 1 - steep * .8, Math.sin(t) * -steep); U.push(q, s, steep, k); }
        if (prev) for (let j = 0; j < 6; j++) { const a = base - 7 + j; I.push(a, a + 1, base + j, a + 1, base + j + 1, base + j); }
        base += 7; prev = [x, y, z, r]; r -= steep > .2 ? 1.5 : (r > 1900 ? 16 : 4);
      }
    }
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(P, 3)); g.setAttribute('normal', new F(N, 3)); g.setAttribute('uv4', new F(U, 4)); g.setIndex(I);
    const m = W.shader({}, `attribute vec4 uv4; varying vec4 vU; varying vec3 vW,vN; void main(){ vU=uv4; vW=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0); }`, G.light + `
varying vec4 vU; varying vec3 vW,vN; uniform float uClock[${W.NCLOCK}];
float pat(float t){ float sp=mix(2.2,15.0,vU.z); float a=vU.x*vU.x; float y=vU.y-t*sp; return vn(vec3(vU.x*mix(3.0,9.0,vU.z)+vU.w*9.0,y*mix(.22,.055,vU.z),1.0))*.6+vn(vec3(vU.x*mix(7.0,22.0,vU.z),y*mix(.6,.12,vU.z),5.0))*.4; }
void main(){ float q=clamp((-vW.y/STEP+1.0)*4.0,0.0,${W.NCLOCK - 2}.0); int i=int(floor(q)); float p=mix(pat(uClock[i]),pat(uClock[i+1]),smoothstep(.3,.7,fract(q)));
 vec3 N=normalize(vN+vec3((p-.5)*.35,0.0,(p-.5)*.3)); float rim; vec3 li=lightAt(vW,N,1.0,rim); float L=max(lvl(vW.y),0.0); vec3 am=PICK(uAmb,L);
 float foam=smoothstep(mix(.66,.34,vU.z),mix(.86,.62,vU.z),p+abs(vU.x)*mix(.1,.05,vU.z)); vec3 V=normalize(uCam-vW); float F=.05+.95*pow(1.0-max(dot(N,V),0.0),4.0);
 vec3 c=mix(vec3(.05,.12,.13)*li+am*F*.8,vec3(.92)*li*.85+am*.12,foam); float al=mix(.88,.35+.65*foam,vU.z)*smoothstep(1.0,.72,abs(vU.x)+(p-.5)*.5*vU.z);
 gl_FragColor=vec4(finish(c,.5,1.0,vW),al); }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 20; scene.add(mesh);
    for (let n = 0; n < 9; n++) for (let k = 0; k < 5; k++) { const e = W.edge(n, W.rivers[k]) - 18, t = W.riverT(k, e); W.things.push({ id: 'falls', p: [Math.cos(t) * e, -240 * n - 120, Math.sin(t) * e], r: 60, far: 700 }); }
  }]);

  // 圍繞觀者的粒子盒：同一套粒子依所在高度變成種絮、雨、塵雪或光塵
  W.builders.push(['降下雨與塵', scene => {
    const n = W.q.high ? 9000 : 3600, B = [150, 90, 150], g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(n * 4), R = W.rng(77); for (let i = 0; i < n * 4; i++) a[i] = R(); g.setAttribute('b', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    //            種絮 雨  塵  光塵
    const T = [[.22, .02, 0, 0], [.12, .05, 0, .02], [.05, .10, 0, .08], [0, .10, 0, .5], [0, .22, 0, .8], [0, 1, 0, .18], [0, .03, 1, .1], [0, 0, .16, .22], [0, 0, .06, .7], [0, 0, 0, .16]].map(v => new THREE.Vector4(...v));
    const m = W.shader({ uMix: { value: T }, uFall: { value: new THREE.Vector4() }, uBlur: { value: 1 } }, `
attribute vec4 b; varying vec2 vQ; varying vec3 vC; varying float vA; varying vec3 vW; uniform vec4 uMix[10]; uniform vec4 uFall; uniform vec3 uAmb[10];
void main(){ vec3 B=vec3(${B.map(x => x.toFixed(1))}); vec3 s=b.xyz*B; float k=b.w; float L0=max(lvl(uCam.y),0.0); vec4 mx=PICK(uMix,L0); float tot=mx.x+mx.y+mx.z+mx.w; float pick=fract(k*7.31)*max(tot,1.0);
 int ty=pick<mx.y?1:pick<mx.y+mx.z?2:pick<mx.y+mx.z+mx.w?3:pick<tot?0:9; float t=uFall.w; vec3 p=s;
 if(ty==1) p.y-=uFall.x*(.9+.2*k); else if(ty==2){ p.y-=uFall.y*(.7+.6*k); p.xz+=vec2(sin(t*.5+k*40.0),cos(t*.4+k*31.0))*1.4; } else p+=vec3(sin(t*.21+k*50.0)*3.0+uFall.z*.25,sin(t*.3+k*77.0)*2.0,cos(t*.17+k*63.0)*3.0);
 p=mod(p-uCam+B*.5,B)-B*.5; vec3 w=uCam+p; float D=length(p); vW=w; float L=max(lvl(w.y),0.0); vec3 am=PICK(uAmb,L);
 vec2 sz=ty==1?vec2(.022,.75):ty==2?vec2(.05+.05*k):ty==3?vec2(.05+.06*fract(k*13.0)):vec2(.07); float px=D*.0011; float fade=1.0; if(sz.x<px){ fade=sz.x/px; sz.x=px; if(ty!=1) sz.y=px; }
 vC=ty==3?am*(1.6+2.6*(.5+.5*sin(t*(.6+k)+k*90.0))):ty==0?vec3(1.0,.75,.5)*am*1.1:am*(ty==2?1.05:.9); vA=(ty==9||ty>9)?0.0:(ty==1?.34:.85)*max(fade,.35)*smoothstep(B.x*.5,B.x*.32,max(abs(p.x),abs(p.z)))*smoothstep(B.y*.5,B.y*.36,abs(p.y))*smoothstep(.4,1.6,D);
 vQ=position.xy; vec4 v=viewMatrix*vec4(w,1.0); if(ty==1){ vec3 up=(viewMatrix*vec4(.04,1.0,.02,0.0)).xyz; vec3 rt=normalize(cross(up,vec3(0,0,1))); v.xyz+=rt*position.x*sz.x+up*position.y*sz.y; } else v.xy+=position.xy*sz; gl_Position=vA<=0.0?vec4(2.0,2.0,2.0,1.0):projectionMatrix*v; }`, `
varying vec2 vQ; varying vec3 vC; varying float vA; varying vec3 vW; void main(){ float a=max(1.0-dot(vQ,vQ),0.0); gl_FragColor=vec4(mistOver(vC,vW),a*vA); }`, { transparent: true, depthWrite: false });
    W.rainMix = T; W.rainFall = m.uniforms.uFall.value; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 30; scene.add(mesh); const f = m.uniforms.uFall.value;
    W.systems.push(ld => { const d = Math.min(ld, .4); f.x = (f.x + d * 17) % 90000; f.y = (f.y + d * 1.5) % 90000; f.z = (f.z + d * 1.3) % 60000; f.w = (f.w + d) % 5000; });
  }]);

  W.C('falls', 'land', '逐階的瀑布', { from: ['flux', 'shape'], what: '五條河從外圍山脈流來，沿著崖一階一階跌下。', why: ['水是上下階之間唯一不需要人搬運的貨物，所以聚落都貼著河建。', '五條而不是一條，是為了任何一岸的聚落走不到十五分鐘就能碰到水；也讓上游的人不能獨佔。', '河在第 5 階之後明顯變細，因為傘林把大部分的水留下了。', '從上方看瀑布，越往下水流得越慢、越密；站在底下仰看則相反。水並沒有改變，是時間變了。'], fact: '低重力（約地球的三分之一）讓水簾散得更開、落得更慢。', rej: '' });
  W.C('rain', 'land', '雨、塵雪與漂浮的光點', { from: ['flux', 'mist'], what: '同一片天落下的東西，在每一階呈現不同的樣子：緣上的種絮、第 5 階的豪雨、第 6 階的塵雪、第 4 與第 8 階的光點。', why: ['落下的量依「本地日」計算，每階翻倍，所以不是天氣不同，而是時間不同。', '我讓粒子只在你身邊 150 公尺內出現，你看到的每一滴都有實際位置，但不浪費算力在看不清的遠方。'], fact: '', rej: '' });
}
