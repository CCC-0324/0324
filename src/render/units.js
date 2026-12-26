// 單位批次：每個模型一次 instanced 繪製，動作讀頂點貼圖，前後兩步位置在 GPU 內插。
import * as THREE from 'three';
import { mat, PAL } from './glsl.js';
import { staticAttrs, lod } from './assets.js';
import { BAKED } from './baked.js';
import { MA, MC, MM, NU, BOSS, S, C, CONV_T, SAC_STEP, F, DT, HY_OUT } from '../sim/const.js';
import { hyFront, hyPhase } from '../sim/commands.js';
import { SLP, LAN } from './hyakki.js';
const HA = [0, 0, 0, 0], HB = [0, 0, 0, 0];

const STRIDE = 28, SMALL = ['lantern_s', 'fox_s', 'lion_s', 'crow_s', 'bell_s'], LARGE = ['lantern_l', 'fox_l', 'lion_l', 'crow_l', 'bell_l'], FOES = ['grunt', 'shield', 'caster', 'assassin', 'bomber', 'exorcist'];
export const FACE = [0.98, 0.86, 1.42, 0.55, 0.92, 1.22], FOE_SCALE = [1.06, 1.42, 1.16, 1.18, 1.25, 1.28];
export const SHADE = /* glsl */`
float gMV=1.;   // 這個像素照到多少月光（角色才算，物件自己就是影子的來源）
// 由圖集高度導出的凹凸：沿螢幕軸各多取一點，避免 2×2 區塊
vec3 bump(vec3 N,vec3 W,vec2 uv,float h0,float k){ vec2 ux=dFdx(uv),uy=dFdy(uv); float hx=texture(tAtlas,uv+ux).b-h0,hy=texture(tAtlas,uv+uy).b-h0; vec3 dx=dFdx(W),dy=dFdy(W),r1=cross(dy,N),r2=cross(N,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hx*r1+hy*r2); return normalize(abs(det)*N-g*k); }
// 共用上色：底色×圖集、月光、半球光、光照圖染色、邊緣光、自發光
vec3 shade(vec3 alb, vec3 atl, vec3 N, vec3 W, vec3 V, float ao, float glow, vec3 emC, float pulse, float rough, vec3 rimC, float foe){
  vec3 A=alb*(.30+1.05*atl.r); float ndl=dot(N,uMoonDir); vec3 lm=light(W.xz+N.xz*.55); float hgt=sat(1.-W.y*.38);
  vec3 c=A*(uMoonCol*gMV*(sat(ndl*.75+.25)*sat(ndl*.75+.25)*1.05)*mix(.45,1.,ao)+mix(uAmbB,uAmbT,N.y*.5+.5)*1.7*ao);
  c+=A*lm*(1.15*(.55-.45*N.y)*hgt+.18)*mix(.35,1.,ao);                                  // 從地面往上打的光
  c+=A*lampLight(W,N)*2.2*ao;
  c+=A*uMoonCol*sat(dot(N,vec3(.30,.42,.857))+.15)*.26*mix(.4,1.,ao);                                    // 正面補光，讓臉看得見
  float fr=1.-sat(dot(N,V)); float f3=fr*fr*fr; vec3 H=normalize(uMoonDir+V); float sp=pow(sat(dot(N,H)),mix(60.,8.,rough))*(1.-rough)*1.5;
  c+=uMoonCol*mix(vec3(1.),vec3(.62,.38,.42),foe)*mix(.30,1.,gMV)*(sp*ao+f3*sat(N.y*.5+.55)*sat(dot(N,uMoonDir)*.6+.55)*.62*mix(.4,1.,ao));       // 月光細亮邊
  c+=rimC*f3*(.55+.45*ao);
  float crack=mix(atl.g,atl.g*atl.g,foe); float e=glow*(mix(.22,.015,foe)+mix(1.05,.95,foe)*crack)+smoothstep(.72,1.,glow)*mix(.75,.95,foe); vec3 core=mix(emC,mix(vec3(1.,.98,.95),emC*1.6+vec3(.55,.16,.10),foe),smoothstep(.82,1.,glow)*mix(.55,.45,foe)+smoothstep(.75,1.,crack*glow)*.25);
  c+=core*e*pulse; return c;
}
`;
const VERT = /* glsl */`
uniform highp usampler2D tPos; uniform vec3 uPMin,uPSize; in vec2 uv; in vec4 aCol,aMisc; in vec4 iA,iB,iC,iD,iE,iF,iG; uniform mat4 viewMatrix,projectionMatrix;
out vec2 vUv; out vec4 vCol; out vec3 vN,vW; out vec4 vM; out vec4 vX; out vec3 vE; flat out float vHy,vSd,vSq; uniform float uFoe;
void fetchV(ivec2 a,out vec3 p,out vec3 n){ uvec4 q=texelFetch(tPos,a,0); p=uPMin+uPSize*(vec3(q.xyz)/65535.); vec2 o=vec2(float(q.w>>8),float(q.w&255u))/127.-1.; n=vec3(o.x,1.-abs(o.x)-abs(o.y),o.y); if(n.y<0.) n.xz=(1.-abs(n.zx))*vec2(n.x<0.?-1.:1.,n.z<0.?-1.:1.); n=normalize(n); }
void clip(vec4 c,out vec3 p,out vec3 n){ int v=gl_VertexID; float cnt=c.y, dur=abs(c.z), t=(uSim-c.w)/dur; float f; int a,b; if(c.z>0.){ f=fract(t)*cnt; a=int(f); b=(a+1)%int(cnt); } else { f=clamp(t,0.,1.)*(cnt-1.); a=int(f); b=min(a+1,int(cnt)-1); } float k=fract(f); int r=int(c.x);
  vec3 p1,n1; fetchV(ivec2(v,r+a),p,n); fetchV(ivec2(v,r+b),p1,n1); p=mix(p,p1,k); n=mix(n,n1,k); }
void main(){
  vec3 p,n; clip(iC,p,n); float bl=sat((uSim-iD.w)/.09); if(bl<1.&&iD.y>0.){ vec3 q,m; clip(vec4(iD.xyz,iD.w-iG.w),q,m); p=mix(q,p,bl); n=mix(m,n,bl); }
  float seed=iE.w, fl=aMisc.y; float T=uT*2.2+seed*40.;                                          // 尾、符紙、流蘇各自飄動
  p+=fl*fl*vec3(sin(T*1.7+p.y*7.),.35*sin(T*2.3+p.x*5.),cos(T*1.3+p.y*6.))*.075;
  vec4 P=mix(iA,iB,uA); float yaw=iA.z+(iB.z-iA.z)*uA; 
  vSd=fract(iE.w*3.71); vHy=step(20.,iF.x); float top=iF.x, bot=iF.y;                                                                      // 燃燒線：把頂點壓到線上，不用 discard
  float h=p.y; vX=vec4(0.); if(h>top){ vX.x=1.; p.y=top; p.xz*=.86; } if(h<bot){ vX.x=1.; p.y=bot; p.xz*=.86; } vX.y=min(abs(h-top),abs(h-bot));
  p*=iE.x; float tk=floor(iE.z/20.+.5), rl=iE.z-tk*20.; if(tk>.5){ float q=tk/8., ax=abs(p.x); p.z-=ax*q*1.05; p.x*=1.-.62*q; p.y*=1.-.25*q; } if(iE.z!=0.){ float rc=cos(rl), rs=sin(rl), hc=iE.x*.42; p.y-=hc; p.xy=vec2(p.x*rc-p.y*rs,p.x*rs+p.y*rc); p.y+=hc; n.xy=vec2(n.x*rc-n.y*rs,n.x*rs+n.y*rc); } /* 側翻：夜鴉轉彎傾身、小靈體打滾 */ float lean=iF.z; float cy=cos(yaw), sy=sin(yaw); p.z+=p.y*lean; vec3 w=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy); vN=vec3(n.x*cy+n.z*sy,n.y,-n.x*sy+n.z*cy); vSq=uFoe>.5?uSl.w*smoothstep(uSl.z,uSl.z*.86,length(P.xy-uSl.xy)):0.; w.y=w.y*(1.-.90*vSq)-.55*smoothstep(.45,1.,vSq)*step(1.,uSl.z); /* 沉進墨裡 */ w+=vec3(P.x,P.w*(1.-vSq)+.03*vSq,P.y);
  vUv=uv; vCol=aCol; vM=aMisc; vW=w; vE=iG.rgb*(.84+.30*fract(seed*7.13)); vX.z=iE.y; vX.w=iF.w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
export const FRAG = SHADE + '#ifdef BAKED\n' + BAKED + '#else\nfloat gFire=0.,gPaper=0.,gEye=0.,gAl=0.;\n#endif\n' + /* glsl */`
uniform float uFoe,uHero; in vec2 vUv; in vec4 vCol; in vec3 vN,vW; in vec4 vM; in vec4 vX; in vec3 vE; flat in float vHy,vSd,vSq; uniform vec3 uHd; out vec4 o;
void main(){
  vec3 V=normalize(uCam-vW), N=normalize(vN); if(!gl_FrontFacing) N=-N; gMV=moonVis(vW);
#ifdef BAKED
  vec3 Ng=N; vec3 c=bakedShade(N,V,Ng,vW,vUv,vE,vX.w,vX.w*9.,uFoe,vM.y); float nv=sat(dot(N,V));
#else
  float reg=floor(vM.z*255./16.+.5); float pulse=(.86+.14*sin(uT*3.1+vW.x*.7+vW.z*.9))*(1.+vX.w);
  vec3 at=texture(tAtlas,vUv,-.25).rgb; float nv=sat(dot(N,V)); N=bump(N,vW,vUv,at.b,.035); float rough=reg==7.?.25:reg==2.||reg==14.?.55:reg==11.?.35:.8; vec3 alb=pow(max(vCol.rgb,vec3(0.)),vec3(2.2)); float gw=vCol.a;
  vec3 c=shade(alb,at,N,vW,V,vM.x,gw,vE,pulse,rough,vE*(uFoe>.5?.16:.34),uFoe);
  // 紙：火在裡面，正面透亮、邊緣沉下去；火焰：白芯往外轉深
  if(uFoe<.5&&gw>.12){ float fk=.86+.14*sin(uT*7.3+vX.w*9.+vW.x*3.1)*sin(uT*4.1+vW.z*2.7); if(reg<.5){ float hot=pow(nv,1.4)*smoothstep(.10,.62,gw)*(.60+.95*at.g)*fk*1.55; c=c*(.10+.16*nv)+vE*(.045+.10*nv*gw)+vE*hot*.78*(1.+vX.w)+vec3(1.,1.,.93)*smoothstep(.45,1.05,hot)*.55; } else if(reg==2.||reg==14.){ c+=vE*(.05+1.5*at.g*at.g*gw)*fk*(1.+vX.w); } else if(reg==6.){ float hot=pow(nv,1.7)*(.45+.75*at.r)*fk; c=c*.30+vE*vE*(.16+.30*nv)*(1.+vX.w)+mix(vE,vec3(1.,.99,.96),smoothstep(.45,1.05,hot))*hot*.72*(1.+vX.w); } }
#endif
  if(uFoe>.5) c*=mix(.42,1.18,smoothstep(.05,1.25,vW.y)); /* 敵人：頭亮腳暗 */ if(uFoe>.5){ float hi=max(c.r,max(c.g,c.b)),st=1.-min(c.r,min(c.g,c.b))/max(.01,hi); c*=mix(vec3(1.),vec3(.62,.40,.42),smoothstep(.14,.42,hi)*smoothstep(.45,.10,st)); } /* 骨白的角與甲往暗紅收，不和我方霜白混 */ if(uFoe>.5){ float hi=max(c.r,c.b), hdl=smoothstep(uHd.x,uHd.y,vW.y), ac=smoothstep(.05,.26,hi-c.g*1.5)*mix(uHd.z,1.,hdl), l=dot(c,vec3(.3,.55,.15)), bone=smoothstep(.20,.42,l)*smoothstep(.55,.30,ac); vec3 c0=c; c=mix(vec3(.019,.013,.021)+vec3(.50,.40,.55)*l*l,c*vec3(1.15,.75,1.),ac); c=mix(c,vec3(.52,.44,.36)*l*1.5,bone*.55); if(uHd.z<.99){ float vb=fract(vSd*5.17); vec3 tn=mix(vec3(1.26,.90,.80),vec3(1.02,.90,1.08),step(.5,vb)); c*=mix(mix(.26,.92,smoothstep(.35,.65,vSd)),1.2,hdl); c+=vec3(.40,.46,.60)*(.25+gMV)*sat(Ng.y*1.4-.15)*smoothstep(.84,.62,nv)*smoothstep(.30,.50,nv)*mix(.35,1.,hdl)*.30*(1.-.8*ac); c+=(uMoonCol*gMV+.10)*tn*sat((Ng.y-.20)*1.5)*mix(.040,.235,hdl)*(.6+.8*vSd)*(1.-.85*ac); c+=(uMoonCol*gMV+.12)*vec3(.92,.94,1.12)*smoothstep(.50,.95,Ng.y)*smoothstep(.6,1.3,vW.y)*.085*step(.4,uHd.z); /* 大型怪：肩背一片冷灰頂光 */ c*=mix(1.,.10,smoothstep(.52,.16,nv)*(1.-.7*ac)); /* 輪廓收成一筆墨：前後相疊時中間隔著黑線，數得出隻數 */ c+=vec3(.50,.47,.52)*smoothstep(mix(uHd.x,uHd.y,1.15),mix(uHd.x,uHd.y,1.9),vW.y)*.34*(1.-.7*ac); if(uHd.z<.55&&(uHd.z<.40||uHd.z>.44)){ float hm=smoothstep(.95,.80,vM.w+step(.45,uHd.z)*step(uHd.z,.55)*.10)*smoothstep(.655,.715,vM.w)*mix(1.,.12,smoothstep(.80,.90,vM.w)*step(uHd.z,.25)), lm=smoothstep(.03,.22,gAl), ey=smoothstep(.25,.6,gEye); vec3 mc=uHd.z>.40&&uHd.z<.44?vec3(.30,.11,.62):vec3(.62,.036,.062); c=mix(c,mix(vec3(.030,.006,.012),mc,lm*.62+.38)*(.42+.75*sat(dot(N,uMoonDir)*.6+.5))*mix(.62,1.12,vSd)*smoothstep(.14,.40,nv),hm*.90*(1.-ey)); c=mix(c,vec3(1.,.80,.52)*(.75+.35*nv),ey*hm); } /* 每隻一張血朱鬼面（退靈師是毒紫）：一個臉就是一隻 */ } /* 紅色集中在臉，身體是墨；頭頂肩頭一片月光，從上面數得出隻數 */ } /* 身體是墨，只留血朱與毒紫 */ if(uFoe>.5&&vX.w>-.1) c+=uMoonCol*gMV*pow(1.-nv,2.6)*sat(dot(N,uMoonDir)*.6+.5)*smoothstep(.1,.9,vW.y)*mix(.30,.07,step(uHd.z,.99)); if(uFoe>.5&&vX.w<-.1){ float q=smoothstep(-.1,-.5,vX.w); c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.9,.85,1.),.55*q)*(1.-.58*q)+vE*q*.10*pow(1.-nv,2.); } /* 屍體：褪色、壓暗 */ if(uFoe<.5&&uHero<.5){ c*=mix(mix(.50,.30,uHc),mix(.86,.74,uHc),smoothstep(.8,3.4+uHc*1.8,length(vW.xz-uLamp.xz))); float gd=smoothstep(.05,.35,vE.r-vE.b); if(gd>0.){ float hi=max(c.r,max(c.g,c.b)), st=1.-min(c.r,min(c.g,c.b))/max(.01,hi), gy=smoothstep(.42,.16,st)*gd; float l4=dot(c,vec3(.32,.55,.13)); c=mix(c,vec3(.006,.008,.015)+vec3(.24,.28,.42)*l4*l4*.62,gy*.96); if(uHd.z>1.5){ float fm=gd*smoothstep(uHd.x,uHd.y,vM.w)*smoothstep(.30,.18,gEye)*(1.-smoothstep(0.,.05,vM.y)); c=mix(c,mix(vec3(.014,.011,.012),vec3(.84,.76,.60)*(.50+.50*sat(dot(N,uMoonDir)*.7+.45)),smoothstep(.16,.34,gAl))*smoothstep(.12,.40,nv),fm*.94); gAl=fm; } else gAl=0.; c+=(vE*1.1+vec3(.35,.28,.12))*smoothstep(.25,.7,gEye)*gd*.8; float tip=smoothstep(.15,.85,vM.y)*(1.-gy)*gd; c*=1.-.62*(1.-gy)*gd*(1.-smoothstep(.10,.62,vM.y)); c+=vE*tip*(.34+.70*hi)+vec3(1.,.90,.62)*tip*tip*(.24+.50*sq(sq(sat(sin(uT*1.7-vM.y*2.6+vX.w*3.)))))*(.4+.6*nv)+vE*pow(1.-nv,2.0)*gy*1.05*sat(N.y*.6+.75); } /* 四階：灰的身體收成夜墨，金紋與尾羽亮起來 */ c=mix(c,vec3(dot(c,vec3(.32,.55,.13)))*vec3(1.12,1.02,.84),.27*gd)*mix(vec3(1.),mix(vec3(.68,.62,.55),vec3(1.),gAl),gd); if(gd>0.){ float lp=dot(c,vec3(.32,.55,.13)), hole=gFire*(1.-smoothstep(0.,.06,vM.y)), fk=.88+.12*sin(uT*8.3+vX.w*9.)*sin(uT*5.1+vW.y*3.); c=mix(c,mix(vec3(.018,.011,.010),vE*.80+vec3(.12,.09,.03),smoothstep(.10,.50,lp)*pow(nv,1.6)),gPaper*gd*.85); c=mix(c,(vE*.95+vec3(.75,.66,.42)*pow(nv,1.4))*fk,hole*gd*.92); gFire=hole; } /* 四階燈籠：紙邊沉成墨、火從眼口透出來 */ float hi=max(c.r,max(c.g,c.b)), hm=.55*gFire*gd+.34*gAl*gd+mix(.40,.62,smoothstep(1.2,3.2,length(vW.xz-uLamp.xz))); if(hi>hm) c*=(hm+(hi-hm)*.45)/hi; } /* 貼近召喚師的靈體壓暗，讓出主角；金色單位收斂；亮部不炸白 */ if(uHero>.5){ float f=1.-nv; c=c*1.24+uLampCol*min(1.,uLamp.w*1.4)*vec3(1.,1.05,1.3)*pow(f,2.6)*.80*smoothstep(.0,.9,vW.y)+uMoonCol*pow(f,3.)*sat(N.y*.6+.4)*.25; float hi=max(c.r,max(c.g,c.b)); if(hi>.60&&vX.w<.5) c*=(.60+(hi-.60)*.55)/hi; } /* 召喚師：披風看得見、暖色輪廓光 */ if(uFoe>.5){ float z=min(1.,vX.z); c=c*(1.-.45*z*nv)+(vec3(.92,.84,.72)*smoothstep(.62,.12,nv)*.85+vec3(.20,.008,.016)*nv)*z; float hi=max(c.r,max(c.g,c.b)); if(hi>.78) c*=(.78+(hi-.78)*.5)/hi; } /* 挨打：身體沉成墨、輪廓一筆紙白，不整隻塗粉紅 */ else c=mix(c+(c*1.5+vE*.30*pow(1.-nv,2.5)+vec3(.42,.38,.36)*pow(1.-nv,2.5))*vX.z,vec3(1.,.97,.95)*1.05,vX.z*vX.z*vX.z*.16);                                                            // 命中白閃
  float wk=smoothstep(1.,2.,vX.z); if(vHy>.5) c=mix(c*(1.-wk*.75),vE*(.13+.85*pow(1.-nv,1.5))+vec3(.55,.88,1.)*pow(1.-nv,4.)*.42+(vE*.7+vec3(.2))*smoothstep(.75,1.,wk)*.34,min(1.,wk*3.)); /* 百鬼夜行：身體溶成光，只剩輪廓與臉 */ else if(wk>0.){ float li=smoothstep(.10,.42,dot(c,vec3(.33))/(.30+.35*max(c.r,max(c.g,c.b)))); c=mix(c,mix(vec3(.018,.020,.028),vec3(1.08,1.02,.90)+vE*.22,max(li,.12)*smoothstep(.05,.34,nv)),wk); } /* 閃光值超過 1：整隻變成宣紙上的一筆墨稿，五官和尾根留著 */
  float bn=.05+.16*noi(vW.xz*.9+vW.y*.7).r, burn=max(vX.x,smoothstep(bn,bn*.35,vX.y)); if(vX.y<2.){ if(uFoe>.5) c=mix(c,vec3(.012,.008,.010)+vec3(.03,.62,.56)*smoothstep(bn*2.6,bn,vX.y)*.8,smoothstep(bn*6.,bn*1.6,vX.y)); c=mix(c,uFoe>.5?vec3(1.0,2.3,2.1):vE*1.6+vec3(.5,.9,.85),burn); } /* 線上焦黑、線邊魂青、線心白熱；不用橘紅，暖光只留給燈 */
  if(uFoe>.5) c=mix(c,vec3(.070,.098,.150)*(.55+.75*gMV)+light(vW.xz)*.10,smoothstep(.80,.02,vW.y)*.62*step(uHd.z,.99)*(1.-vSq)); /* 腳下一層淺霧：前面那隻的頭疊在後面那隻的霧腳上，一隻一隻分得開 */ if(uFoe>.5) c*=mix(1.,.70,smoothstep(6.,13.,length(vW.xz-uLamp.xz))); /* 遠處的敵群退一階，前排才分得出隻數 */ if(uFoe>.5&&uBz.w>0.){ vec2 bd=vW.xz-uBz.xy; bd.y=bd.y<0.?bd.y*.55:bd.y*1.5; c*=1.-uBz.w*.62*smoothstep(uBz.z*2.7,uBz.z*1.3,length(bd)); }
  if(uFoe<.5&&uHero<.5&&vHy<.5){ float g4=smoothstep(.05,.35,vE.r-vE.b), tl=smoothstep(.015,.16,vM.y)*(1.-g4)*(1.-wk); float Lt=dot(c,vec3(.3,.55,.15)); vec3 fz=mix(vE,vec3(.10,.27,.86),smoothstep(.35,.60,vE.r)*.92); c=mix(c,fz*(.07+.62*Lt),tl*.80); /* 尾巴、流蘇收成單色大塊，臉和身體才跳得出來 */ float ed=smoothstep(.44,.14,nv)*(1.-wk); { float wm=sat((c.r-c.b)*5.)*(1.-g4)*(1.-wk)*smoothstep(3.6,2.2,length(vW.xz-uLamp.xz)); c=mix(c,dot(c,vec3(.3,.55,.15))*mix(vE,vec3(1.),.45)*1.25,wm*.72); } /* 靈體是冷的：站在燈邊也不染成膚色 */ float fr=smoothstep(.35,.60,vE.r)*(1.-g4), up=sat(Ng.y*.9+.35); c+=vec3(.05,.42,.62)*fr*smoothstep(.40,.52,nv)*smoothstep(.78,.60,nv)*up*.75*(1.-wk); /* 白階的石獅、白塔：墨線裡面再一道青藍邊光，不和石燈籠混 */ c=mix(c,mix(vec3(.005,.010,.024)+c*.08,(vE*.80+vec3(.10,.07,.02))*(.30+.80*up),g4*smoothstep(.10,.55,up)),ed*mix(.92,mix(.62,.84,step(1.5,uHd.z)),g4)); } /* 我方：輪廓一筆深藍的墨，擠在一起也分得開；四階是一筆金箔 */
  { float L=dot(c,vec3(.3,.55,.15)), e=log2(max(L,.003))*1.15, qa=uFoe>.5?1.:mix(.8,.30,smoothstep(.05,.35,vE.r-vE.b)), n=((noi(vUv*7.).g-.5)*.9+(noi(vUv*23.).r-.5)*.45)*qa, x=e+n, q=floor(x), f=x-q; q+=smoothstep(.62,.80,f)+.32*f; c*=exp2((q-.16*qa-x)*.72*qa/1.15); } /* 墨分幾階：明暗收成一層層暈染，邊界用紙紋咬開，不是平滑的塑膠 */
  c=mix(c,vec3(.010,.009,.014)+vec3(.10,.008,.014)*smoothstep(.12,.40,c.r-c.g),vSq*.92); /* 被陣壓住：一灘墨影 */
  vec3 cf=c; c=fogMix(c,vW); if(uFlip>.5&&uDebug<.5){ c=uFoe>.5?(uFlip>1.5?vec3(.40,.35,.27):vec3(.010,.007,.008))+vec3(.62,.03,.06)*smoothstep(.10,.45,cf.r-max(cf.g,cf.b))*(uFlip>1.5?.25:1.):uHero>.5?mix(cf*.55,vec3(1.35,.42,.05),smoothstep(.30,.75,cf.r-cf.b*.8)*smoothstep(.55,1.,cf.r)):mix(mix(vec3(.012,.010,.014),cf*1.35,smoothstep(.06,.24,max(cf.r,max(cf.g,cf.b))-min(cf.r,min(cf.g,cf.b)))),mix(vec3(.88,.83,.72),vE*vE*.22+vec3(.004,.02,.02),smoothstep(.30,.80,1.-nv)),vHy*step(vE.r,vE.b)); o=vec4(c,1.); return; } o=vec4(c*mix(uDim,1.,vHy),1.); if(uDebug>.5) o=vec4(0.,0.,0.,1.);
}`;

class Batch {
  constructor(g, cap, foe) {
    this.g = g; this.cap = cap; this.data = new Float32Array(cap * STRIDE); this.n = 0; const geo = staticAttrs(new THREE.InstancedBufferGeometry(), g); this.ib = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1).setUsage(THREE.DynamicDrawUsage);
    ['iA', 'iB', 'iC', 'iD', 'iE', 'iF', 'iG'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4))); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(geo, mat({ vertexShader: VERT, fragmentShader: FRAG, baked: !!g.tex, side: THREE.DoubleSide, uniforms: { tTex: { value: g.tex || null }, tPos: { value: g.posTex }, uPMin: { value: g.pMin }, uPSize: { value: g.pSize }, uFoe: { value: foe ? 1 : 0 }, uHd: { value: new THREE.Vector3(0, 1, 1) } } })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 0; this.geo = geo;
  }
  flush(far) { lod(this.geo, this.g, far); this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, this.n * STRIDE); this.ib.needsUpdate = true; } }
}
export const TIERC = [PAL.cyan, PAL.blue, PAL.frost, PAL.gold];
export class Units {
  constructor(models, scene) {
    this.b = {}; for (const n of SMALL) this.b[n] = new Batch(models[n], 100, false); for (const n of LARGE) this.b[n] = new Batch(models[n], 20, false); for (const n of FOES) { this.b[n] = new Batch(models[n], 264, true); const k = FOES.indexOf(n), H = models[n].h * FOE_SCALE[k], q = [0.22, 0.45, 0.5, 0.3, 1, 0.42][k]; this.b[n].mesh.material.uniforms.uHd.value.set(H * 0.60, H * 0.80, q); }
    this.b.fox_l.mesh.material.uniforms.uHd.value.set(0.515, 0.555, 2); /* 金狐的臉是一張宣紙面具 */ this.list = Object.values(this.b); for (const b of this.list) scene.add(b.mesh);
    this.pc = new Uint8Array(NU); this.pcT = new Float32Array(NU); this.lc = new Uint8Array(NU).fill(255); this.lcT = new Float32Array(NU); this.gen = new Uint16Array(NU); this.f0 = new Float32Array(NU).fill(-9); this.sv = new Float32Array(NU); this.sq = new Int16Array(MA); this.hide = 0; this.bk = new Float32Array(MA); this.bt = new Float32Array(MA).fill(-9); this.bx = new Float32Array(MA); this.bz = new Float32Array(MA); this.L = [0, 0, 0, 0, 0, 0]; this.L0 = [0, 0, 0, 0, 0, 0];
  }
  put(b, i, w, seed, sc, r, g, bl, glow, top, bot, lean, flash, clip, clipT, pc, pcT, bT) {
    if (b.n >= b.cap) return; const d = b.data, o = b.n++ * STRIDE, cs = b.g.clips, W = cs[6] ? i % 5 : 0, W2 = W < 2 ? 1 : W < 4 ? 6 : 7, c = cs[clip === 1 ? W2 : clip], q = pc < 6 ? cs[pc === 1 ? W2 : pc] : c, loop = c[3], ph = loop ? seed * c[2] : 0;
    d[o + 8] = c[0]; d[o + 9] = c[1]; d[o + 10] = loop ? c[2] : -c[2]; d[o + 11] = clipT - ph; d[o + 12] = q[0]; d[o + 13] = pc < 6 ? q[1] : 0; d[o + 14] = q[3] ? q[2] : -q[2]; d[o + 15] = bT;
    d[o + 16] = sc; d[o + 17] = flash; d[o + 18] = 0; d[o + 19] = seed; d[o + 20] = top; d[o + 21] = bot; d[o + 22] = lean; d[o + 23] = glow; d[o + 24] = r; d[o + 25] = g; d[o + 26] = bl; d[o + 27] = pcT; return o;
  }
  // 待命的小動作（只影響畫面）：1 階偶爾回頭、打滾、撞一下旁邊的同伴。out＝轉身、側移 x、側移 z、高度、側翻、前傾
  live(w, i, tm, out) {
    out.fill(0); const s = w.spin[i], per = 4.2 + 4.6 * (s * 13.7 % 1), c = (tm + s * 57) / per, k = Math.floor(c), f = (c - k) * per; let h = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; h -= Math.floor(h); const sg = h * 97 % 1 < 0.5 ? -1 : 1, yw = w.yaw[i], ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    if (h < 0.36) { const u = f / 1.5; if (u < 1) { const q = ss(0, 0.18, u) * (1 - ss(0.72, 1, u)); out[0] = sg * (1.5 + 0.9 * (h * 7 % 1)) * q; out[3] = 0.10 * Math.sin(Math.min(1, u / 0.18) * 3.14); } }
    else if (h < 0.66) { const u = f / 0.85; if (u < 1) { const e = ss(0, 1, u), m = Math.sin(u * 3.14) * 0.55 * sg; out[4] = -sg * 6.283 * e; out[1] = Math.cos(yw) * m; out[2] = -Math.sin(yw) * m; out[3] = 0.16 * Math.sin(u * 3.14); } }
    else if (h < 0.9) { const u = f / 0.55; if (u < 1) { let j = -1, bd = 1.7; for (let q = 0; q < MA; q++) if (q !== i && w.alive[q] && w.state[q] === S.FREE && w.kind[q] !== F.CROW) { const d = (w.x[q] - w.x[i]) ** 2 + (w.z[q] - w.z[i]) ** 2; if (d < bd) { bd = d; j = q; } } if (j >= 0) { const d = Math.sqrt(bd) || 1, dx = (w.x[j] - w.x[i]) / d, dz = (w.z[j] - w.z[i]) / d, m = Math.sin(u * 3.14) ** 2 * 0.30; out[1] = dx * m; out[2] = dz * m; out[5] = 0.35 * Math.sin(u * 3.14); let dy = Math.atan2(dx, dz) - yw; while (dy > 3.1416) dy -= 6.2832; while (dy < -3.1416) dy += 6.2832; out[0] = dy * ss(0, 0.3, u) * (1 - ss(0.6, 1, u)); if (u > 0.45 && u < 0.6 && tm - this.bt[j] > 0.6) { this.bt[j] = tm; this.bx[j] = dx; this.bz[j] = dz; } } } }
    return out;
  }
  sync(w) {
    for (const b of this.list) b.n = 0;
    const rush = w.chargeT > 0; this.sq.fill(-1); if (w.sacN > 0) for (let k = w.sacI; k < w.sacN; k++) this.sq[w.sacQ[k]] = k;
    for (let i = 0; i < BOSS; i++) {
      if (!w.alive[i]) continue; const st = w.state[i]; if (st === S.GONE) continue;
      // 動作切換時留下前一個動作做 0.09 秒過渡
      if (this.gen[i] !== w.gen[i]) { this.gen[i] = w.gen[i]; this.pc[i] = 255; this.lc[i] = w.clip[i]; this.lcT[i] = w.clipT[i]; this.sv[i] = 0; }
      else if (this.lc[i] !== w.clip[i] || this.lcT[i] !== w.clipT[i]) { this.pc[i] = this.lc[i]; this.pcT[i] = w.time - this.lcT[i]; this.lc[i] = w.clip[i]; this.lcT[i] = w.clipT[i]; }
      const v = Math.hypot(w.x[i] - w.px[i], w.z[i] - w.pz[i]) / DT, acc = v - this.sv[i]; this.sv[i] += acc * 0.10; const inert = Math.max(-0.30, Math.min(0.30, acc * 0.055)); // 起步前傾、煞車後仰
      const ally = i < MA, k = w.kind[i], seed = w.spin[i]; let b, sc, col, spin = 0, orb = 0, mm = -1, lift = 0, glow = 0, lean = 0, top = 9, bot = -9; const ft = w.flash[i]; if (ft > this.f0[i] + 0.38 || ft < this.f0[i]) this.f0[i] = ft; const hitT = w.time - this.f0[i], kick = Math.max(0, 1 - hitT / 0.12); let flash = 0.95 * Math.max(0, 1 - hitT / 0.06); // 連續挨打時最多每 0.38 秒閃一次
      if (ally) {
        const t = w.tier[i]; b = this.b[(t > 2 ? LARGE : SMALL)[k]]; sc = w.r[i] * 2 * (t === 1 ? 1.06 : 1); col = TIERC[t - 1]; glow = t > 2 ? 0.05 : 0; if (rush) lean = 0.40; if (w.charm[i] > 0) glow = -0.45; /* 被奪走的靈體維持本色但黯淡，紫煙由 director 畫 */ if (w.lk[i] > 0 && st === S.ROOT) { col = (this.rc ||= TIERC.map(c => c.clone().lerp(PAL.poison, 0.25)))[t - 1]; } flash *= 0.28; /* 被縛：只染一點紫，本色要認得出來 */
        if (st === S.RISE) { const q = w.stT[i]; glow += 1.5 * (1 - q / 0.55); flash = q < 0.07 ? 1.9 : 0; } if (st === S.SAC) { const L = Math.max(0, this.sq[i] * SAC_STEP - w.sacT), q = Math.min(1, w.stT[i] / 0.2); lift = q * 0.35 + 0.03 * Math.sin(w.time * 60 + i); glow += 0.5 + q * 0.6; const n = Math.max(0, 1 - L / 0.16); sc *= 1 + 0.05 * q + 0.32 * n * n; flash = Math.max(q < 0.5 ? 1 - q * 2 : 0, n * 1.95); } /* 浮起、輪到自己前 0.16 秒鼓脹發白 */ if (st === S.MERGE) { const q = Math.min(1, w.stT[i] / 0.5); sc *= 1 - q * q * 0.58; glow += 0.4 + q * 2; flash = q * q * 1.9; spin = q * q * 9; lean = 0.5 * q; orb = q * q * 5.5; for (let m = 0; m < MM; m++) if (w.mAlive[m] && (w.mA[m] === i || w.mB[m] === i || w.mC[m] === i)) mm = m; }
      } else {
        b = this.b[FOES[k]]; sc = FOE_SCALE[k]; col = PAL.blood; if (k === 5 || k === 2) col = k === 5 ? PAL.poison : PAL.blood;
        // 攻擊前裂縫變亮，兼作警示
        glow = st === S.ATK ? Math.max(0, 1 - Math.abs(w.stT[i] - 0.2) / 0.2) * 1.8 : st === S.FUSE ? 1.2 + 2 * (Math.sin(w.stT[i] * w.stT[i] * 60) > 0 ? 1 : 0) : st === S.CAST ? 0.6 + w.stT[i] : k === 4 ? 0.25 + 0.55 * Math.max(0, Math.sin(w.time * 6 + seed * 6.3)) : 0; if (st === S.FUSE) flash = Math.max(flash, Math.sin(w.stT[i] * w.stT[i] * 60) > 0.3 ? 0.45 : 0);
      }
      if (st === S.HY) { // 浮起 → 溶成光、只留輪廓 → 光點落回隊形
        const T = w.hyT, u = this.hy.pos(w, i, T, HA), big = w.tier[i] > 3, crow = k === F.CROW, q = this.hy.land(w, i, T); let fl = 0, sc2 = sc, clip = C.IDLE, y0 = 0, y1 = 0, X = w.x[i], Z = w.z[i], spin2 = 0;
        if (u) { sc2 = sc * (crow ? 1.5 : big ? 1.08 : 1.12); fl = big ? 0 : 1.30 + 0.14 * Math.sin(w.time * 9 + i * 1.7); glow += big ? 1.4 : 2.0; clip = C.WALK; }
        else if (T < HY_OUT) { const f = e => e * e * 2.6; if (T > 1.6) continue; const e = Math.max(0, T - 0.12 - (i % 9) * 0.02), dx = X - w.sx, dz = Z - w.sz, an = e * e * 1.5, c = Math.cos(an), s2 = Math.sin(an), pl = 1 - 0.25 * Math.min(1, e); { let rx = (dx * c - dz * s2) * pl, rz = (dx * s2 + dz * c) * pl; const m = Math.hypot(rx, rz) || 1, need = (rz > 0 ? 3.4 : 2.0) * Math.min(1, e * 2.5); if (m < need) { rx *= need / m; rz *= need / m; } X = w.sx + rx; Z = w.sz + rz; } y1 = f(e); y0 = f(Math.max(0, e - DT)); spin2 = e * e * 3; fl = big ? 0 : Math.max(0, Math.min(1.36, (e - 0.25) * 2.2)); glow += 0.6 + e * 1.6; }
        else { if (q < 0) continue; X = w.sx + w.slotx[i]; Z = w.sz + w.slotz[i]; const fall = v => v < 1 ? 7.5 * (1 - v * v) : 0; y1 = fall(q); y0 = fall(q - DT / 0.4); fl = q < 1 ? 1.95 : Math.max(0, 1.9 - (q - 1) * 3.2); sc2 = sc * (q < 1 ? 0.55 + 0.2 * q : 1 + 0.16 * Math.sin(Math.min(1, (q - 1) * 1.4) * 3.14)); glow += 1.2 * Math.max(0, 2 - q); }
        const o = this.put(b, i, w, seed, sc2, col.r, col.g, col.b, glow, 29, bot, u ? 0.35 : 0, fl, clip, 0, 255, 0, -9); if (o === undefined) continue; const d = b.data; // top=29：不受全場壓暗影響
        if (u) { const v = this.hy.pos(w, i, T - DT, HB), q2 = v && Math.abs(v[2] - u[2]) < 0.1 ? v : u; d[o] = q2[0]; d[o + 1] = q2[1]; d[o + 2] = u[2]; d[o + 3] = q2[3]; d[o + 4] = u[0]; d[o + 5] = u[1]; d[o + 6] = u[2]; d[o + 7] = u[3]; }
        else { d[o] = d[o + 4] = X; d[o + 1] = d[o + 5] = Z; d[o + 2] = w.pyaw[i] + spin2; d[o + 6] = w.yaw[i] + spin2; d[o + 3] = y0 + (T < HY_OUT ? w.py[i] : 0); d[o + 7] = y1 + (T < HY_OUT ? w.y[i] : 0); } continue;
      }
      const o = this.put(b, i, w, seed, sc, col.r, col.g, col.b, glow, top, bot, lean, flash, w.clip[i], w.clipT[i], this.pc[i], this.pcT[i], w.clipT[i]); if (o === undefined) continue; const d = b.data; d[o + 22] += inert + (ally && st === S.FREE ? Math.min(0.17, Math.max(0, v - 0.6) * 0.045) : 0); if (spin) { d[o + 2] += spin; d[o + 6] += spin; }
      if (kick) { d[o + 22] -= 0.42 * kick; d[o + 16] *= 1 + 0.07 * kick; } // 挨打往後一頓
      d[o] = w.px[i]; d[o + 1] = w.pz[i]; d[o + 2] = w.pyaw[i]; d[o + 3] = w.py[i]; d[o + 4] = w.x[i]; d[o + 5] = w.z[i]; d[o + 6] = w.yaw[i]; d[o + 7] = w.y[i]; if (lift) { d[o + 3] += lift; d[o + 7] += lift; } if (mm >= 0) { const c = Math.cos(orb), s = Math.sin(orb); for (const k of [0, 4]) { const X = d[o + k] - w.mX[mm], Z = d[o + k + 1] - w.mZ[mm]; d[o + k] = w.mX[mm] + X * c - Z * s; d[o + k + 1] = w.mZ[mm] + X * s + Z * c; } } // 繞著中心絞緊
      if (ally && k === F.CROW) { let dy = w.yaw[i] - w.pyaw[i]; while (dy > 3.1416) dy -= 6.2832; while (dy < -3.1416) dy += 6.2832; this.bk[i] += (Math.max(-0.75, Math.min(0.75, dy / DT * 0.16)) - this.bk[i]) * 0.18; d[o + 18] = this.bk[i] + 0.0001; if (st === S.DIVE) { const q = Math.min(1, w.stT[i] / 0.42); d[o + 18] += 20 * Math.round(8 * Math.sin(Math.min(1, q * 1.6) * 1.571) * (1 - Math.max(0, q - 0.72) / 0.28)); } } // 俯衝：翅膀往後收，快落地才張開
      else if (ally && st === S.FREE) {
        const q = w.time - this.bt[i]; if (q >= 0 && q < 0.5) { const g = z => z < 0 ? 0 : 0.24 * Math.sin(Math.min(1, z / 0.5) * 3.14), a = g(q - DT), c = g(q); d[o] += this.bx[i] * a; d[o + 1] += this.bz[i] * a; d[o + 4] += this.bx[i] * c; d[o + 5] += this.bz[i] * c; d[o + 22] -= 0.22 * Math.sin(q / 0.5 * 3.14); }
        if (w.tier[i] === 1 && w.clip[i] === C.IDLE && w.hyT <= 0) { const A = this.live(w, i, w.time - DT, this.L0), B2 = this.live(w, i, w.time, this.L); if (B2[0] || B2[3] || B2[1] || B2[2]) { d[o] += A[1]; d[o + 1] += A[2]; d[o + 2] += A[0]; d[o + 3] += A[3]; d[o + 4] += B2[1]; d[o + 5] += B2[2]; d[o + 6] += B2[0]; d[o + 7] += B2[3]; d[o + 18] = B2[4]; d[o + 22] += B2[5]; } }
      }
      if (w.stage === 2 && !ally) { const e = Math.abs(w.x[i]) - 8.2, g = w.time - w.born[i]; if (e > 0 && g < 1.1) { const f = q => -2.1 * Math.max(0, 1 - q / 0.9) ** 2; d[o + 3] += f(g - DT); d[o + 7] += f(g); } } // 從橋緣的雲裡爬上來
    }
    if (w.hyT > 0) { const ph = hyPhase(w.hyT); if (ph >= 0) { const s = Math.floor(ph), L = w.axis, sg = s % 2 ? 1 : -1, P = hyFront(w, w.hyT), P0 = hyFront(w, w.hyT - DT), Q = P0 !== null && Math.floor(hyPhase(w.hyT - DT)) === s ? P0 : P, sl = SLP[L][s], yw = L ? (sg > 0 ? 0 : Math.PI) : sg * Math.PI / 2; // 巨燈籠領頭，一次比一次大；身體半側向鏡頭
      const o = this.put(this.b.lantern_l, 0, w, 0.3, LAN[s], PAL.gold.r, PAL.gold.g, PAL.gold.b, 2.6 + 0.4 * Math.sin(w.time * 6), 29, -9, 0.22, 0, C.WALK, 0, 255, 0, -9); if (o !== undefined) { const d = this.b.lantern_l.data; const by = v => v * sl - (L ? 3.6 : 4.0) * (L && v > 0 ? Math.exp(-(Math.max(0, v - 4) ** 2) / 14) : Math.exp(-v * v / 30)); d[o] = L ? w.sx + by(Q) : w.sx + Q; d[o + 1] = L ? w.sz + Q : w.sz + by(Q); d[o + 4] = L ? w.sx + by(P) : w.sx + P; d[o + 5] = L ? w.sz + P : w.sz + by(P); d[o + 2] = d[o + 6] = yw * 0.6; d[o + 3] = d[o + 7] = 0.5 + 0.25 * Math.sin(w.time * 3); } } }
    // 屍體與轉化：敵人外殼由腳往上燒掉，我方由腳往上長出來
    let ember = 0; for (let c = 0; c < MC; c++) {
      if (!w.cAlive[c]) continue; const k = w.cKind[c], b = this.b[FOES[k]], cv = w.cState[c] ? w.cConv[c] : -1; let bot = -9, sc = FOE_SCALE[k], glow = -0.75, flash = 0, col = PAL.blood; const h = b.g.h;
      let u = 0, line = -9, sq = 1; // 五拍（CONV_T 的比例）：0–.09 定格發白｜–.70 火線由腳往頭燒，殼裡是一團光｜–.97 只剩鬼面、整隻縮小憋住｜1 破殼（RISE 事件）｜落地回彈（RISE 動作）
      const ct = cv >= 0 ? cv / CONV_T : -1;
      if (cv >= 0) { col = PAL.lamp; u = Math.max(0, ct - 0.09) / 0.61; glow = ct < 0.09 ? -0.6 : 0.2 + ct; flash = ct < 0.09 ? 1.3 * (1 - ct / 0.09) : 0; const hold = Math.max(0, Math.min(1, (ct - 0.70) / 0.16)); sq = 1 - 0.15 * hold; if (u > 0) { u = Math.min(1, u); line = (u * u * 0.6 + u * 0.4) * FACE[k] * sc - 0.05; bot = line / sc; } } else { const f = w.cT[c]; if (f < 0.09) flash = 1.2 * (1 - f / 0.09); if (f > 0.35 && ember < 8 && (w.cX[c] - w.sx) ** 2 + (w.cZ[c] - w.sz) ** 2 < 70) { ember++; glow = -0.55 + 0.75 * (0.5 + 0.5 * Math.sin(w.time * 7.8 + c)); col = PAL.cyan; /* 體內還有魂 */ } if (f > 5.4) { bot = (f - 5.4) / 0.6 * h * 0.62 - 0.05; col = PAL.blood; } }
      const o = this.put(b, c, w, 0.5, sc * sq, col.r, col.g, col.b, glow, 9, bot, 0, flash, cv >= 0.12 ? C.HIT : C.DIE, cv >= 0.12 ? w.time - cv + 0.12 - 0.0 : w.time - w.cT[c], cv >= 0.12 ? C.DIE : 255, 9, cv >= 0.12 ? w.time - cv + 0.12 : -99); if (o === undefined) continue; const d = b.data;
      d[o] = d[o + 4] = w.cX[c]; d[o + 1] = d[o + 5] = w.cZ[c]; d[o + 2] = d[o + 6] = w.cYaw[c]; const up = q => q > 0.12 ? 0.55 * (1 - (1 - Math.min(1, (q - 0.12) / 0.34)) ** 3) + 0.03 * Math.sin(q * 14) : 0, sp = q => q > 0.12 ? 0.5 * Math.sin(Math.min(1, (q - 0.12) / 0.93) * 3.14) ** 2 : 0; const swept = w.hyT > 0 && w.cT[c] < w.hyT - 0.9, hop = q => swept ? (q > 0 && q < 0.85 ? 2.6 * Math.sin(q / 0.85 * 3.14) : 0) : q > 0 && q < 0.34 ? 0.55 * Math.sin(q / 0.34 * 3.14) : 0; if (swept && cv < 0) { const q = Math.min(0.85, w.cT[c]) * 9; d[o + 2] += q; d[o + 6] += q; } const cs = 1.05 / CONV_T, c0 = (cv - DT) * cs, c1 = cv * cs; d[o + 3] = cv > 0 ? up(c0) : hop(w.cT[c] - DT); d[o + 7] = cv > 0 ? up(c1) : hop(w.cT[c]); d[o + 2] += cv > 0 ? sp(c0) : 0; d[o + 6] += cv > 0 ? sp(c1) : 0;
      if (u > 0) { // 燒掉的地方露出我方靈體
        const f = w.cFam[c], B = this.b[SMALL[f]], as = 0.36 * 2 * 1.06 * sq, cy = TIERC[0], q = this.put(B, c, w, 0.5, as, cy.r, cy.g, cy.b, 0.9 + (1 - sq) * 3, ct > 0.70 ? 9 : line / as, -9, 0, 1.22 + (1 - sq) * 0.9, C.IDLE, 0, 255, 9, -99); if (q !== undefined) { const e = B.data; for (let k = 0; k < 8; k++) e[q + k] = d[o + k]; }
      }
    }
    const far = w.span > 15.5 && !this.near; for (const b of this.list) b.flush(far);
  }
}
