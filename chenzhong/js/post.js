// 沉鐘｜後製：HDR → 多層泛光 → 色調映射
{
  const W = window.W;
  W.Post = class {
    constructor(r, high) {
      this.r = r; this.high = high; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.s = new THREE.Scene(); this.s.add(this.q); this.q.frustumCulled = false;
      const M = (f, u) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.0,1.0); }', fragmentShader: 'precision highp float; varying vec2 v; ' + f });
      this.down = M('uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c=min(texture2D(t,v+o*px).rgb,vec3(40.0)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.75,2.2,l); } return c; } void main(){ gl_FragColor=vec4(s(vec2(0))*.25+(s(vec2(1,1))+s(vec2(-1,1))+s(vec2(1,-1))+s(vec2(-1,-1)))*.125+(s(vec2(1.8,0))+s(vec2(-1.8,0))+s(vec2(0,1.8))+s(vec2(0,-1.8)))*.0625,1.0); }', { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
      this.up = M('uniform sampler2D t,b; uniform vec2 px; void main(){ vec3 c=vec3(0.0); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c+=texture2D(t,v+vec2(x,y)*px).rgb*(x==0?2.0:1.0)*(y==0?2.0:1.0); gl_FragColor=vec4(texture2D(b,v).rgb+c/16.0*.95,1.0); }', { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
      this.out = M(`uniform sampler2D t,b; uniform float bl,fade,time,shear; uniform vec3 tint; uniform vec2 res;
vec3 aces(vec3 x){ x*=.72; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.0,1.0); }
void main(){ vec2 c=v-.5; float r2=dot(c,c); vec3 col; if(shear>.002){ vec2 o=c*shear*.02; col=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b); } else col=texture2D(t,v).rgb;
 col+=texture2D(b,v).rgb*bl; col*=1.0-r2*.62; col=aces(col*1.12); col=pow(col,vec3(1.0/2.2)); col=mix(vec3(dot(col,vec3(.3,.55,.15))),col,1.1);
 float n=fract(sin(dot(gl_FragCoord.xy+fract(time)*61.0,vec2(12.9898,78.233)))*43758.5453); col+=(n-.5)*.016; col=mix(col,tint,fade); gl_FragColor=vec4(col,1.0); }`, { t: { value: null }, b: { value: null }, bl: { value: .5 }, fade: { value: 0 }, time: { value: 0 }, shear: { value: 0 }, tint: { value: new THREE.Color(0, 0, 0) }, res: { value: new THREE.Vector2() } });
    }
    size(w, h) {
      (this.m || []).forEach(x => x.dispose()); this.u && this.u.forEach(x => x.dispose()); this.rt && this.rt.dispose();
      const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
      this.rt = new THREE.WebGLRenderTarget(w, h, Object.assign({}, o, { depthBuffer: true, samples: this.high ? 4 : 0 }));
      this.m = []; this.u = []; let a = w, b = h; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.m.push(new THREE.WebGLRenderTarget(a, b, o)); if (i < 4) this.u.push(new THREE.WebGLRenderTarget(a, b, o)); }
    }
    pass(m, rt) { this.q.material = m; this.r.setRenderTarget(rt); this.r.render(this.s, this.cam); }
    render(scene, cam) { W.shadow && !W.deep && W.shadow(this.r, scene);
      const r = this.r; r.setRenderTarget(this.rt); r.render(scene, cam); let src = this.rt;
      this.m.forEach((d, i) => { this.down.uniforms.t.value = src.texture; this.down.uniforms.px.value.set(1 / src.width, 1 / src.height); this.down.uniforms.first.value = i ? 0 : 1; this.pass(this.down, d); src = d; });
      for (let i = 3; i >= 0; i--) { this.up.uniforms.t.value = src.texture; this.up.uniforms.b.value = this.m[i].texture; this.up.uniforms.px.value.set(1 / src.width, 1 / src.height); this.pass(this.up, this.u[i]); src = this.u[i]; }
      this.out.uniforms.t.value = this.rt.texture; this.out.uniforms.b.value = src.texture; this.pass(this.out, null);
    }
  };
}
