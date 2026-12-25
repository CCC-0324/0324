// 沉鐘｜著色：每個像素都依「與觀者的階差」做八度偏移，再穿過分層的光塵霧
{
  const W = window.W, V3 = THREE.Vector3, arr = n => W.pal[n].map(v => new V3(...v));
  const U = W.U = {
    uCam: { value: new V3() }, uCamL: { value: 0 }, uClock: { value: W.clocks }, uSpan: { value: 1 },
    uAmb: { value: arr('amb') }, uGround: { value: arr('ground') }, uSunC: { value: arr('sun') }, uMist: { value: arr('mist') },
    uDens: { value: W.pal.dens.slice() }, uUV: { value: W.pal.uv.slice() }, uIR: { value: W.pal.ir.slice() },
    uSunDir: { value: new V3(0, 1, 0) }, uSunUp: { value: 1 }, uLamp: { value: 0 },
    uPL: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 1e6, 0, 1)) }, uPC: { value: Array.from({ length: 6 }, () => new V3()) },
    uShM: { value: new THREE.Matrix4() }, uSh: { value: null }, uShOn: { value: 0 }, uShR: { value: .4 },
    uRock: { value: arr('rock') }, uFloor: { value: arr('floor') }, uGrow: { value: 0 }
  };
  W.updateUniforms = (cam, sunPhase) => {
    const L = W.levelOf(cam.y), Lc = Math.max(L, -.6);
    U.uCam.value.copy(cam); U.uCamL.value = Lc;
    for (let i = 0; i < 10; i++) {
      const d = W.lerp(W.dayAt(i), .95, W.ss(2, 5, i)), n = (.1 + .9 * d) * (1 + .05 * i);
      U.uAmb.value[i].fromArray(W.pal.amb[i]).multiplyScalar(n);
      U.uSunC.value[i].fromArray(W.pal.sun[i]).multiplyScalar(Math.min(1, d * 1.5));
      const m = W.pal.mist[i], o = W.octave(m, W.pal.ir[i] * .45, W.pal.uv[i] * .5, W.adapt(Lc - i)), s = (.07 + .93 * d) * (i ? 1.15 : .72);
      U.uMist.value[i].set(o[0] * s, o[1] * s, o[2] * s);
    }
    const el = Math.sin(sunPhase), az = Math.cos(sunPhase);
    U.uSunDir.value.set(az * .92, Math.max(el, .02), az * .38).normalize(); U.uSunUp.value = W.ss(-.08, .12, el);
  };

  W.GLSL = {
    common: `
precision highp float; precision highp int; precision highp sampler2D;
#define SHTAP ${matchMedia('(pointer:coarse)').matches ? 5 : 10}
#define STEP 240.0
uniform vec3 uCam; uniform float uCamL; uniform vec3 uMist[10]; uniform float uDens[10];
float flatM(vec3 p){ float d=atan(p.z,p.x)-5.74; d=abs(atan(sin(d),cos(d))); return (1.0-smoothstep(.122,.17,d))*smoothstep(-545.0,-605.0,p.y)*smoothstep(-1085.0,-1025.0,p.y)*smoothstep(620.0,760.0,length(p.xz)); } // 平崖
float lvl(float y){ return clamp(-y/STEP,-1.0,9.0); }
#define PICK(A,L) mix(A[int(clamp(L,0.0,8.0))],A[int(clamp(L,0.0,8.0))+1],clamp(L-floor(clamp(L,0.0,8.0)),0.0,1.0))
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
// 光譜在「八度」座標上的取樣：紅=0、綠=0.2、藍=0.45，兩側是紅外與紫外
float spec(vec3 c,float ir,float uv,float p){
 if(p<-2.2) return 0.0; if(p<-.4) return ir*(p+2.2)/1.8;
 if(p<0.0) return mix(ir,c.r,(p+.4)/.4); if(p<.2) return mix(c.r,c.g,p/.2);
 if(p<.45) return mix(c.g,c.b,(p-.2)/.25); if(p<.8) return mix(c.b,uv,(p-.45)/.35);
 if(p<2.0) return uv*(2.0-p)/1.2; return 0.0; }
vec3 octave(vec3 c,float ir,float uv,float d){
 if(abs(d)<.004) return c; float g=exp2(clamp(d,-4.0,1.2)*.7);
 return vec3(spec(c,ir,uv,-d),spec(c,ir,uv,.2-d),spec(c,ir,uv,.45-d))*g; }
#ifndef MSTEP
#define MSTEP 4
#endif
vec3 mistOver(vec3 col,vec3 wp){
 vec3 d=wp-uCam; float D=length(d),T=1.0,a=0.0; vec3 acc=vec3(0.0);
 for(int i=0;i<MSTEP;i++){ float b=float(i+1)/float(MSTEP); b*=b; float m=(a+b)*.5; float y=uCam.y+d.y*m; float L=max(lvl(y),0.0);
  float ex=PICK(uDens,L)*(y>0.0?exp(-y/420.0):1.0); float tr=exp(-ex*D*(b-a)); acc+=T*(1.0-tr)*PICK(uMist,L); T*=tr; a=b; }
 return acc+col*T; }`,
    light: `
uniform vec3 uAmb[10]; uniform vec3 uGround[10]; uniform vec3 uSunC[10]; uniform float uUV[10]; uniform float uIR[10];
uniform vec3 uSunDir; uniform float uSunUp; uniform float uLamp; uniform vec4 uPL[6]; uniform vec3 uPC[6]; uniform mat4 uShM; uniform sampler2D uSh; uniform float uShOn,uShR;
// 陰影：光從哪來，圖就從哪拍。越深光越漫射，所以影子越軟、越垂直
vec3 shN=vec3(0.0); float shade(vec3 wp,vec3 N){ if(uShOn<.5) return 1.0; if(dot(shN,shN)>.1) N=shN; vec4 q=uShM*vec4(wp+N*.22,1.0); vec3 s=q.xyz*.5+.5; vec2 e=abs(q.xy); float f=smoothstep(.98,.8,max(e.x,e.y)); if(f<=0.0||s.z>1.0||s.z<0.0) return 1.0;
 vec3 ld=normalize(vec3(uShM[0][2],uShM[1][2],uShM[2][2])); float nl=clamp(-dot(N,ld),.0,1.0),tn=.5*min(3.5,sqrt(1.0-nl*nl)/max(nl,.05));
 float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.0; for(int i=0;i<SHTAP;i++){ float r=sqrt((float(i)+.5)/float(SHTAP)),t=a+float(i)*2.39996; o+=step(s.z-.0008-.0003*tn*2.0-r*uShR*tn,texture2D(uSh,s.xy+vec2(cos(t),sin(t))*r*uShR).r); } return mix(1.0,mix(1.0,o/float(SHTAP),smoothstep(.06,.3,nl)*.9+.1),f); }
vec3 sunAt(float L){ vec3 s=uSunDir; s.xz*=exp2(-max(L,0.0)); return normalize(s); } // 折射：越深，光越直
vec3 lightAt(vec3 wp,vec3 N,float ao,out float rim){
 float L=max(lvl(wp.y),0.0); float up=N.y*.5+.5; vec3 s=sunAt(L);
 float sh=shade(wp,N); vec3 c=mix(PICK(uGround,L),PICK(uAmb,L)*mix(mix(.62,.34,min(L,1.0)),1.0,sh),smoothstep(0.0,1.0,up))*ao;
 c+=PICK(uSunC,L)*uSunUp*max(dot(N,s),0.0)*(ao*.6+.4)*sh;
 for(int i=0;i<6;i++){ vec3 d=uPL[i].xyz-wp; float q=dot(d,d); c+=uPC[i]*(dot(N,d)/sqrt(q+.01)*.5+.5)*uPL[i].w/(q+uPL[i].w); }
 vec3 dc=uCam-wp; float dd=dot(dc,dc); c+=vec3(1.0,.82,.6)*uLamp*max(dot(N,dc)/sqrt(dd+.01),0.0)*60.0/(dd+60.0);
 rim=pow(1.0-abs(dot(normalize(dc),N)),3.0); return c; }
vec3 finish(vec3 col,float irK,float uvK,vec3 wp){
 float L=lvl(wp.y),Lp=max(L,0.0); float lum=dot(col,vec3(.4,.4,.2));
 float ir=(lum*.6+max(col.r,max(col.g,col.b))*.5)*irK*PICK(uIR,Lp); float uv=(col.b*.5+lum*.4)*uvK*PICK(uUV,Lp)*1.4;
 float fm=flatM(wp); col=mix(col,vec3(lum)*vec3(1.02,1.0,.97),fm*.92); float d=mix(uCamL-L,uCamL-3.4,fm); d*=1.0-fm*.6; vec3 o=octave(col,ir,uv,d*smoothstep(0.0,.55,abs(d))); // 眼睛的白平衡會抵消小幅偏移
 // 高處四階以上：岩壁自身的體溫被升頻到可見光，剩下極淡的暖環
 float th=smoothstep(3.1,4.1,d)*(1.0-smoothstep(4.6,6.0,d)); o+=mix(vec3(.32,.09,.03),vec3(.2,.24,.4),smoothstep(3.6,5.0,d))*th*.5;
 return mistOver(o,wp); }`,
    clock: `uniform float uClock[${W.NCLOCK}]; float clockAt(float y){ return uClock[int(clamp(floor((-y/STEP+1.0)*4.0+.5),0.0,${W.NCLOCK - 1}.0))]; }`
  };
  const G = W.GLSL;
  const wrap = (u, vs, fs, o = {}) => new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, U, u), vertexShader: G.common + G.clock + vs, fragmentShader: G.common + fs }, o));
  W.shader = wrap;

  // 一般物件：頂點色 + aux(自發光, 搖擺, 紅外反射, 相位)
  W.mat = (o = {}) => { const m = W.mat_(o); const d = W.mat_(Object.assign({}, o, { side: THREE.DoubleSide, depth: 1 })); m.userData.depth = d; return m; };
  W.mat_ = (o = {}) => wrap(o.u || {}, `
attribute vec3 color; attribute vec4 aux; varying vec3 vW,vN,vC; varying vec4 vA; varying vec3 vO;
#ifdef USE_INSTANCING
attribute vec4 iA; varying float vH;
#endif
${o.vpre || ''}
void main(){ vec3 p=position,n=normal; vC=color; vA=aux; vO=position; float ph=aux.w; vec4 ia=vec4(0.0);
 mat4 M=modelMatrix;
#ifdef USE_INSTANCING
 M=modelMatrix*instanceMatrix; ph+=iA.y; ia=iA;
 #ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
 #endif
#endif
 vec3 org=M[3].xyz; float t=clockAt(org.y);
 ${o.vert || ''}
 vec4 w=M*vec4(p,1.0); mat3 m3=mat3(M); vec3 s2=vec3(dot(m3[0],m3[0]),dot(m3[1],m3[1]),dot(m3[2],m3[2])); vN=normalize(m3*(n/s2));
 float swy=aux.y; if(swy>0.0){ w.x+=sin(t*1.1+w.x*.06+ph*6.28)*swy; w.z+=cos(t*.83+w.z*.07+ph*6.28)*swy*.8; }
 vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, G.light + `
varying vec3 vW,vN,vC; varying vec4 vA; varying vec3 vO; uniform float uClock[${W.NCLOCK}];
${o.fpre || ''}
void main(){
${o.depth ? 'gl_FragColor=vec4(1.0); return;' : ''}
 vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 alb=vC; float em=vA.x,alpha=1.0,ao=1.0;
 { float D=length(uCam-vW); float m=1.0-smoothstep(25.0,160.0,D); if(m>0.0){ mat3 rt=mat3(.36,.48,-.8,-.8,.6,0.0,.48,.64,.6); vec3 u=rt*vO; float q=vn(u*2.3+vA.w*17.0)*.52+vn(rt*u*5.3)*.28+vn(rt*(rt*u)*13.0)*.2; alb*=mix(1.0,.66+.68*q,m); N=normalize(N+(q-.5)*.5*m*vec3(1.0,.4,-1.0)); } }
 ${o.frag || ''}
 float rim; vec3 li=lightAt(vW,N,ao,rim); vec3 c=alb*li; c+=PICK(uAmb,max(lvl(vW.y),0.0))*rim*.10; c+=alb*em;
 gl_FragColor=vec4(finish(c,vA.z,1.0+em*.3,vW),alpha); }`, Object.assign({ side: o.side ?? THREE.FrontSide }, o.p || {}));

  // 地形：岩層、植被、積塵、裸階
  W.terrainMat = () => wrap({}, `
varying vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`, G.light + `
varying vec3 vW,vN; uniform vec3 uRock[10]; uniform vec3 uFloor[10]; uniform float uGrow;
void main(){ vec3 N=normalize(vN); shN=N; float dist=length(uCam-vW); float L=max(lvl(vW.y),0.0); float near=1.0-smoothstep(60.0,420.0,dist);
 float n1=vn(vW*.035),n2=vn(vW*.21+7.0),n3=near>0.0?vn(vW*1.7+3.0):.5,n4=near>.3?vn(vW*7.0):.5;
 // 凹凸：用噪聲梯度擾動法線
 float wl=1.0-smoothstep(.55,.85,normalize(vN).y); vec3 sc=mix(vec3(.6),vec3(.3,1.25,.3),wl); vec3 q=vW*sc+vec3(0,n1*2.0,0)*wl; float e=.35; vec3 gN=vec3(vn(q+vec3(e,0,0))-vn(q-vec3(e,0,0)),vn(q+vec3(0,e,0))-vn(q-vec3(0,e,0)),vn(q+vec3(0,0,e))-vn(q-vec3(0,0,e)));
 N=normalize(N-gN*mix(.2,.4,wl)*(.25+.75*near));
 float cl=1.0-smoothstep(12.0,90.0,dist); if(cl>0.0){ vec3 q2=vW*mix(vec3(2.9),vec3(1.5,5.5,1.5),wl); float e2=.3; vec3 g2=vec3(vn(q2+vec3(e2,0,0))-vn(q2-vec3(e2,0,0)),vn(q2+vec3(0,e2,0))-vn(q2-vec3(0,e2,0)),vn(q2+vec3(0,0,e2))-vn(q2-vec3(0,0,e2))); N=normalize(N-g2*mix(.24,.42,wl)*cl); }
 float flat_=smoothstep(.62,.86,normalize(vN).y+(n2-.5)*.16);
 // 岩層：越深，同一緣年內落下的塵在本地時間中越密，所以層理每階變細一半
 float fr=.09*exp2(min(L,5.0)*.55); float st=sin((vW.y+n1*22.0+n2*5.0)*fr*6.28)*.5+.5; float st2=vn(vec3(n1*3.0,vW.y*fr*4.0,2.0));
 if(near>0.0) st2=mix(st2,st2*.55+.45*vn(vec3(n1*5.0+vW.x*.12,vW.y*1.9,vW.z*.12)),near*.7);
 float fg=cl>0.0?vn(vW*vec3(9.0,16.0,9.0))*.6+vn(vW*vec3(27.0,40.0,27.0))*.4:.5; vec3 rock=PICK(uRock,L)*(.58+.3*st2+.2*st)*(.78+.44*n2)*(.88+.24*n3)*(1.0+(fg-.5)*.55*cl);
 rock=mix(rock,rock*vec3(1.15,.86,.74),smoothstep(.55,.8,n1)*.6);
 float fi=clamp(floor(L+.5),0.0,9.0); vec3 fl=uFloor[int(fi)]*(.62+.42*n2+.28*n3)*(.86+.28*n4)*(1.0+(fg-.5)*.5*cl);
 fl=mix(fl,PICK(uRock,L)*.8,smoothstep(.62,.8,vn(vW*.05+21.0))*.65);
 vec3 alb=mix(rock,fl,flat_); float ao=mix(.62+.38*st2,1.0,flat_);
 float fy=fract(L+.5)-.5; // 靠近崖腳的遮蔽
 ao*=mix(1.0,.72,smoothstep(.75,.35,N.y)*smoothstep(.0,.3,abs(fy)));
 float em=0.0; if(fi==4.0||fi==3.0){ em=smoothstep(.72,.8,vn(vW*.33+3.0))*flat_*.35; }
 if(vW.y<-2159.0){ float w=smoothstep(-2164.0,-2167.5,vW.y); alb=mix(alb,vec3(.42,.52,.5),w); }
 float rim; vec3 c=alb*lightAt(vW,N,ao,rim); c+=alb*em;
 gl_FragColor=vec4(finish(c,mix(1.0,1.7,flat_),1.0,vW),1.0); }`);
}
