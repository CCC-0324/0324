// 共用 GLSL。所有材質都讀同一組全域 uniform（G）。
import * as THREE from 'three';
export const srgb = h => new THREE.Color(h);
export const PAL = {
  night: srgb('#070B14'), slate: srgb('#1B2735'), fog: srgb('#2F4560'), moon: srgb('#C9DAE8'), cyan: srgb('#3FE0D0'), blue: srgb('#3A8DFF'), frost: srgb('#E6FBFF'), gold: srgb('#FFC24A'),
  ink: srgb('#120A12'), blood: srgb('#C4243A'), poison: srgb('#7A2BD6'), lamp: srgb('#FF9A3D'), paper: srgb('#EFE6D2'),
};
const v3 = () => ({ value: new THREE.Vector3() }), v4 = () => ({ value: new THREE.Vector4() });
export const G = {
  uT: { value: 0 }, uSim: { value: 0 }, uA: { value: 0 }, tAtlas: { value: null }, tLm: { value: null }, uLm: v4(), tField: { value: null }, uField: v4(), tNoise: { value: null },
  uMoonDir: { value: new THREE.Vector3(-0.42, 0.72, -0.55).normalize() }, uMoonCol: { value: new THREE.Color(0.62, 0.76, 0.98) }, uAmbT: { value: new THREE.Color(0.10, 0.15, 0.24) }, uAmbB: { value: new THREE.Color(0.020, 0.028, 0.045) },
  uLamp: v4(), uLampCol: { value: new THREE.Color(1, 0.36, 0.06) }, uCam: v3(), uFocus: v3(), uHp: { value: new THREE.Vector2() }, uFogCol: { value: new THREE.Color(0.030, 0.050, 0.085) }, uFogP: { value: new THREE.Vector4(26, 60, 0.0, 1) }, uWind: { value: new THREE.Vector2(0.8, 0.35) }, uDim: { value: 1 }, uB: v4(), uEdge: { value: new THREE.Vector4(18.5, 36, 0, 0) }, uDebug: { value: 0 }, uDimF: { value: 1 }, uEnv: { value: 1 }, uAr: { value: new THREE.Vector4(0, 0, 6, 0) }, uHc: { value: 0 }, uFlip: { value: 0 }, uInkW: v4(), uQk: v4(), uSl: v4(), uBz: v4(), tShd: { value: null }, uMapS: { value: new THREE.Vector4(1 / 40, 1 / 80, 0, 0) },
};
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
uniform float uT, uSim, uA, uDim, uDimF, uDebug, uEnv,uHc,uFlip; uniform sampler2D tAtlas, tLm, tField, tNoise, tShd; uniform vec4 uAr, uLm, uField, uLamp, uFogP, uB, uEdge, uBz, uMapS, uQk, uSl, uInkW; float gInk=1.; uniform vec3 uMoonDir, uMoonCol, uAmbT, uAmbB, uLampCol, uCam, uFocus, uFogCol; uniform vec2 uWind, uHp;
#define sat(x) clamp(x,0.,1.)
/* 畫面上落在主角身上的特效要讓開：沿視線投到地面，再量離主角身形橢圓多遠。0 在身上，1 在外面 */
float offHero(vec3 w){ vec2 g=uCam.xz+(w.xz-uCam.xz)*(uCam.y/max(1.,uCam.y-w.y)); return smoothstep(.80,1.25,length((g-uHp-vec2(0.,-1.05))/vec2(.85,1.55))); }
float sq(float x){ return x*x; } // 負數不能丟進 pow：有些 GPU 會算出 NaN，經過泛光變成白點
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
// 地面光照圖：疊加後壓縮，避免軍團腳下變成一片白
vec3 lmRaw(vec2 xz){ return texture(tLm,(xz-uLm.xy)*uLm.zw+.5).rgb; }
vec3 lmC(vec3 c){ float l=max(max(c.r,c.g),c.b)+1e-4; return c*((1.-exp(-l*.85))/l); }
// 杖頭燈在地上的光池：靠近召喚師的地方，橙光把軍團的青光推開
float lampQ(vec2 xz){ float q=sat(1.-length(xz-uLamp.xz)/7.8); return q*q*(3.-2.*q)*min(uLamp.w,1.5); }
vec3 light(vec2 xz){ float q=lampQ(xz); return lmC(lmRaw(xz))*(1.-.80*sat(q))+uLampCol*q*.42; }
vec4 field(vec2 xz){ return texture(tField,(xz-uField.xy)*uField.zw+.5); }
// 場景明度：交戰時壓暗，越往外越暗，讓角色站得出來
// uAr＝軍團中心、照亮半徑、人數比例：隊伍走到哪亮到哪，10 隻照亮腳邊、100 隻照亮半個畫面；圈外沉進夜裡。邊界用淡墨暈開，不是一條弧線
float env(vec2 p){ vec4 n=texture(tNoise,p*.052); float d=length(p-uAr.xy)/uAr.z+(n.r-.5)*.34+(texture(tNoise,p*.23).g-.5)*.12, i=smoothstep(1.24,.62,d); return mix(mix(.74,.24,uAr.w)*mix(1.,uEnv,.6),mix(1.04,1.55,uAr.w),i); }
vec4 noi(vec2 p){ return texture(tNoise,p); }
// 雲影：大片月光慢慢移動
float cloudSh(vec2 p){ return smoothstep(.30,.62,noi(p*.011+uT*vec2(.0045,.0022)).r); }
// 角色身上的月光：把身上的點沿月光投到地面，查場景的影子圖，走進牌樓影子時身體也會暗下來
float moonVis(vec3 w){ vec2 g=w.xz-uMoonDir.xz/uMoonDir.y*w.y*1.18; vec2 q=g*uMapS.xy+.5; vec2 b=smoothstep(vec2(.5),vec2(.488),abs(q-.5)); return (1.-.86*textureLod(tShd,q,1.).r*b.x*b.y)*mix(.72,1.06,cloudSh(g)); }
// 貼地霧與遠霧。d: 與焦點的水平距離
#ifndef VS
/* 換場的墨：只淹場景，軍團和燈留在墨上繼續走。形狀和 post 的墨相同；uInkW＝(量, 長寬比, 1/寬, 1/高)，回傳 (蓋住, 沾濕, 飛白) */
vec3 inkM(){ if(uInkW.x<.001) return vec3(0.); vec2 p=gl_FragCoord.xy*uInkW.zw-vec2(.5,.52); p.x*=uInkW.y; float n=texture(tNoise,p*.34+.31).r*.50+texture(tNoise,p*.93+.7).g*.28+texture(tNoise,p*2.7).b*.14+texture(tNoise,p*7.1).r*.08; float R=.5*length(vec2(uInkW.y,1.)), th=(1.-length(p)/R)*.80+smoothstep(.22,.78,n)*.30, u=uInkW.x*1.18; vec2 g=mat2(.80,.60,-.60,.80)*p; float gr=texture(tNoise,g*vec2(.42,5.2)+.17).g*.62+texture(tNoise,g*vec2(1.3,13.)).b*.38, k=smoothstep(th-.012+gr*.075,th+.030+gr*.075,u); return vec3(k,smoothstep(th-.20,th+.02,u),smoothstep(.60,.72,gr)*(smoothstep(th+.16,th+.04,u)*.9+.10)*k); }
vec3 inkMix(vec3 c, vec3 w){ vec3 m=inkM()*gInk; if(w.y>1.3) m=mix(m,vec3(smoothstep(0.,.45,uInkW.x),1.,0.)*gInk,step(.001,uInkW.x)); vec3 c0=c; c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(.30,.31,.34),m.y*.72); return mix(c,vec3(.0062,.0054,.0048)*(.8+.4*noi(w.xz*.3).r)+vec3(.016,.017,.019)*m.z+light(w.xz)*step(w.y,1.3)*(.17+.13*noi(w.xz*.37).g)*(.72+.42*noi(w.xz*1.7).r)+c0*.72*step(w.y,1.3)*smoothstep(.012,.11,lum(light(w.xz)))*(1.-smoothstep(.965,.998,uInkW.x)),m.x); }
#else
vec3 inkMix(vec3 c, vec3 w){ return c; }
#endif
vec3 fogMix(vec3 c, vec3 w){ float d=length((w.xz-uFocus.xz)*vec2(1.,.82)); float f=smoothstep(uFogP.x,uFogP.y,d); float ex=max(abs(w.x)-uEdge.x,0.)+max(abs(w.z)-uEdge.y,0.); f=1.-(1.-f)*exp(-ex*.055*max(.25,1.-w.y*.08)); vec3 fc=uFogCol*(1.+uFogP.z)+light(w.xz)*.10; if(uFogP.z>0.&&f>.03) fc*=.52+.96*smoothstep(.28,.74,noi(w.xz*vec2(.021,.040)+uT*vec2(.004,.0015)).r); /* 雲氣有濃有淡 */ if(uFlip>.5) return vec3(.78,.70,.55)*mix(.50,1.,smoothstep(.0004,.006,dot(c,vec3(.3,.6,.1))))*mix(1.,.62,smoothstep(.4,2.6,w.y))*(.88+.24*noi(w.xz*.07).r); c=mix(c,fc,f*uFogP.w); return uInkW.x>.001?inkMix(c,w):c; }
vec3 lampLight(vec3 w, vec3 n){ vec3 L=uLamp.xyz-w; float d=length(L); float a=sat(1.-d/8.); a*=a*uLamp.w; return uLampCol*a*(sat(dot(n,L/d))*.8+.2); }
`;
export const mat = ({ baked, ...o }) => { const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, ...(baked ? { defines: { BAKED: 1 } } : {}), ...o, uniforms: Object.assign({}, G, o.uniforms || {}), vertexShader: '#define VS\n' + COMMON + o.vertexShader, fragmentShader: COMMON + o.fragmentShader }); if (o.transparent) { m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; } /* 透明度通道存單位的高低（units.js 的 lift），特效不能改它 */ return m; };
export const QUAD = new THREE.BufferGeometry(); QUAD.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
export const fsMat = o => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, ...o, vertexShader: 'in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }' });
