// 場景：地面、物件、霧。每關一套。
import * as THREE from 'three';
import { mat, G } from './glsl.js';
export class Stage {
  constructor(R) {
    this.R = R; this.group = new THREE.Group(); R.scene.add(this.group); this.i = -1;
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.ground = new THREE.Mesh(g, mat({ vertexShader: `in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out vec3 vW; void main(){ vW=vec3(position.x*150.+uFocus.x,0.,position.z*190.+uFocus.z); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`, fragmentShader: `in vec3 vW; out vec4 o; void main(){ vec2 p=vW.xz; vec3 n1=noi(p*.045).rgb,n2=noi(p*.21).rgb; float h=n1.r*.6+n2.g*.4; vec3 alb=mix(vec3(.020,.028,.040),vec3(.050,.068,.092),h); vec3 c=alb*(uAmbT*1.6+uMoonCol*.35)+alb*light(p)*3.2+light(p)*.06; c+=alb*lampLight(vW,vec3(0.,1.,0.))*4.; c=fogMix(c,vW); o=vec4(c*uDim,1.); if(uDebug>.5) o=vec4(0.,0.,0.,1.); }` })); this.ground.frustumCulled = false; this.ground.renderOrder = 2; this.group.add(this.ground);
  }
  set(i) { this.i = i; }
  update() {}
}
