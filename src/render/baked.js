// 烘焙貼圖：六格橫排的 webp → 一張 2W×H 的 RGBA8（左：底色＋發光，右：法線xy＋遮蔽＋光滑），附 mipmap
import * as THREE from 'three';
import { QUAD } from './glsl.js';
import { loadImage } from './assets.js';
let sc, cam, u;
function init() { sc = new THREE.Scene(); cam = new THREE.Camera(); u = { t: { value: null } }; const m = new THREE.Mesh(QUAD, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'in vec3 position; out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; vec3 s(float k){ vec2 z=vec2(textureSize(t,0)); return texelFetch(t,ivec2((fract(v.x*2.)+k)*z.y,v.y*z.y),0).rgb; } void main(){ if(v.x<.5) o=vec4(s(0.),s(4.).g); else o=vec4(s(1.).g,s(2.).g,s(3.).g,s(5.).g); }' })); m.frustumCulled = false; sc.add(m); }
export async function loadBaked(gl, models) {
  if (!sc) init(); for (const [n, g] of Object.entries(models)) if (g.tx) g.tex = await packOne(gl, n);
}
async function packOne(gl, n) {
  const src = await loadImage(`a-t_${n}`, { aniso: 1 }); src.generateMipmaps = false; src.minFilter = src.magFilter = THREE.NearestFilter; const h = src.image.height, rt = new THREE.WebGLRenderTarget(h * 2, h, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2 });
  const old = gl.getRenderTarget(); u.t.value = src; gl.setRenderTarget(rt); gl.render(sc, cam); gl.setRenderTarget(old); src.dispose(); u.t.value = null; return rt.texture;
}
// 光滑通道兼存材質類別：<.11 火、.12~.25 透光的紙、>=.3 一般（.3~1 → 光滑 0~1，.72 以上當金屬）
export const BAKED = /* glsl */`
uniform sampler2D tTex;
vec3 tnorm(vec3 N,vec3 W,vec2 uv,vec2 m){ vec3 q0=dFdx(W),q1=dFdy(W); vec2 a=dFdx(uv),b=dFdy(uv); vec3 p1=cross(q1,N),p0=cross(N,q0); vec3 T=p1*a.x+p0*b.x,B=p1*a.y+p0*b.y; float d=max(dot(T,T),dot(B,B)); float s=d>0.?inversesqrt(d):0.; float z=sqrt(max(0.,1.-dot(m,m))); return normalize(T*(m.x*s)+B*(m.y*s)+N*z); }
vec3 bakedShade(out vec3 N,vec3 V,vec3 Ng,vec3 W,vec2 uv,vec3 E,float flare,float ph,float foe){
  vec4 ta=texture(tTex,vec2(uv.x*.5,uv.y),-.7), tb=texture(tTex,vec2(uv.x*.5+.5,uv.y),-.7); N=tnorm(Ng,W,uv,tb.xy*2.-1.); float nv=sat(dot(N,V)), ao=tb.b, g=ta.a; vec3 alb=pow(ta.rgb,vec3(2.2));
  float fl=1.-smoothstep(.07,.115,tb.a), pa=smoothstep(.115,.14,tb.a)*(1.-smoothstep(.21,.27,tb.a)), gs=sat((tb.a-.3)/.7), me=smoothstep(.68,.76,gs);
  float pulse=(.86+.14*sin(uT*3.1+W.x*.7+W.z*.9))*(1.+flare), fk=.86+.14*sin(uT*7.3+ph+W.x*3.1)*sin(uT*4.1+W.z*2.7);
  vec3 c=shade(alb,vec3(.667,1.,.5),N,W,V,ao,g*(1.-fl)*(1.-pa),E,pulse,1.-gs*.9,E*(foe>.5?.16:.34),foe);
  if(me>.01){ vec3 R=reflect(-V,N); vec3 sky=mix(uAmbT*2.6,uMoonCol*.55,smoothstep(.1,.9,R.y))+uMoonCol*2.6*pow(sat(dot(R,uMoonDir)),24.); vec3 gr=light(W.xz+R.xz*.8)*1.25+uAmbB*1.2+uAmbT*.25; vec3 env=mix(gr,sky,smoothstep(-.25,.30,R.y))+lampLight(W,R)*1.6; c=mix(c,alb*env*(1.35+1.1*(1.-nv)*(1.-nv))*mix(.25,1.,ao)+E*g*pulse,me); }
  if(pa>.01){ float lum=.35+.95*dot(alb,vec3(.3,.5,.2)); float hot=pow(nv,1.1)*smoothstep(.06,.80,g)*fk*1.35; vec3 q=c*(.34+.16*nv)+E*(.03+.12*nv*g)+E*hot*lum*.95*(1.+flare)+vec3(1.,1.,.93)*smoothstep(.50,1.12,hot*lum)*.62; c=mix(c,q,pa); }
  if(fl>.01){ float h=g*(.30+.70*pow(nv,1.4))*fk; vec3 dp=mix(vec3(.012,.115,.32),E*vec3(.60,.27,.05),smoothstep(.05,.35,E.r-E.b)); vec3 q=dp*(.22+.55*nv)*(.5+.5*ao)+E*smoothstep(.10,.62,h)*.60*(1.+flare)+mix(E,vec3(1.,.99,.96),foe>.5?.35:.75)*smoothstep(.50,.92,h)*.85*(1.+flare); c=mix(c,q,fl); }
  return c;
}
`;
