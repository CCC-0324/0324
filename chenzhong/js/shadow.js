// 沉鐘｜陰影圖：沿當階的光向拍一張深度圖，只涵蓋觀者周圍
{
  const W = window.W; let rt, cam, list = null, tick = 0; const q0 = new THREE.Vector3(1e9, 0, 0); const R = 120;
  W.shadow = (r, scene) => {
    if (!W.shadowOn) return; if (!rt) { const n = W.q.high ? 2048 : 1024; rt = new THREE.WebGLRenderTarget(n, n); rt.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); cam = new THREE.OrthographicCamera(-R, R, R, -R, 1, 520); cam.layers.set(1); list = []; scene.traverse(o => { if (o.isMesh && o.material.userData && o.material.userData.depth && !o.userData.noShadow) { o.layers.enable(1); list.push([o, o.material, o.material.userData.depth]); } }); W.U.uSh.value = rt.depthTexture; W.U.uShOn.value = 1; }
    if (tick++ % (W.q.high ? 2 : 4) && !(q0.distanceToSquared(W.cam.position) > 900)) return; q0.copy(W.cam.position);
    const L = Math.max(0, W.U.uCamL.value), d = W.U.uSunDir.value.clone(), k = Math.pow(2, -L); d.x *= k; d.z *= k; d.y = Math.max(d.y, .32); d.normalize();
    const c = W.cam.position, f = new THREE.Vector3(0, 0, -1).applyQuaternion(W.cam.quaternion), t = 2 * R / rt.width * 4; const q = new THREE.Vector3(c.x + f.x * 70, W.lerp(c.y, W.groundAt(c.x, c.z, c.y), .6), c.z + f.z * 70); q.x = Math.round(q.x / t) * t; q.y = Math.round(q.y / t) * t; q.z = Math.round(q.z / t) * t;
    cam.position.copy(q).addScaledVector(d, 260); cam.up.set(0, 0, 1); cam.lookAt(q); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); W.U.uShM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); W.U.uShR.value = W.lerp(.0022, .011, Math.min(1, L));
    for (const [o, , m] of list) o.material = m; W.U.uShOn.value = 0; const tex = W.U.uSh.value; W.U.uSh.value = null; r.setRenderTarget(rt); r.clear(); r.render(scene, cam); r.setRenderTarget(null); W.U.uSh.value = tex; W.U.uShOn.value = 1; for (const [o, m] of list) o.material = m;
  };
  W.shadowOn = 1;
}
