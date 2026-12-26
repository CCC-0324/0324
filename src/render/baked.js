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
// 片段 shader 前段：取出底色、法線、發光等。放在 FRAG 裡 #ifdef BAKED 使用
export const BAKED = /* glsl */`
uniform sampler2D tTex;
vec3 tnorm(vec3 N,vec3 W,vec2 uv,vec2 m){ vec3 q0=dFdx(W),q1=dFdy(W); vec2 a=dFdx(uv),b=dFdy(uv); vec3 p1=cross(q1,N),p0=cross(N,q0); vec3 T=p1*a.x+p0*b.x,B=p1*a.y+p0*b.y; float d=max(dot(T,T),dot(B,B)); float s=d>0.?inversesqrt(d):0.; float z=sqrt(max(0.,1.-dot(m,m))); return normalize(T*(m.x*s)+B*(m.y*s)+N*z); }
`;
