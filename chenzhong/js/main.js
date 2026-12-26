// 沉鐘｜主迴圈、潛者的移動
{
  const W = window.W, V = THREE.Vector3, $ = id => document.getElementById(id);
  const mobile = matchMedia('(pointer:coarse)').matches, low = /[?&]low/.test(location.search) || W.forceLow;
  W.q = { high: !mobile && !low, mobile };
  W.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cv = $('c'); let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('load').innerHTML = '<p>這台裝置無法開啟 WebGL2，看不到 3D 世界。右上角的「理由」仍可閱讀。</p>'; W.initUI && W.initUI(); throw e; }
  R.autoClear = true; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.info.autoReset = true;
  const scene = W.scene = new THREE.Scene(), cam = W.cam = new THREE.PerspectiveCamera(66, 1, .3, 9000), post = W.post = new W.Post(R, W.q.high);
  W.R = R; let dpr = Math.min(devicePixelRatio || 1, mobile ? 1.35 : 1.6);
  const size = W.resize = () => { const w = innerWidth, h = innerHeight; R.setPixelRatio(1); const a = Math.max(2, Math.floor(w * dpr)), b = Math.max(2, Math.floor(h * dpr)); R.setSize(a, b, false); post.size(a, b); cam.aspect = w / h; cam.fov = w < h ? 78 : 66; cam.updateProjectionMatrix(); };
  addEventListener('resize', size);

  // ---- 潛者 ----
  const P = W.me = { p: new V(), v: new V(), yaw: 0, pitch: 0, walk: false, ground: false, eye: 1.7, sit: 0, lamp: 0 };
  W.keys = {}; W.joy = [0, 0]; W.lift = 0;
  // 觀點：懸在虛空邊緣，沿著崖面斜看，讓崖、台、對岸同時入鏡
  W.vo = {};
  W.view = n => { const o = Object.assign({ a: W.va[n], f: n === 0 ? .1 : n === 9 ? .1 : .12, h: n === 0 ? 34 : n === 9 ? 22 : 34, turn: .95, pitch: -.10 }, W.vo[n]); const q = W.floorPoint(n, o.a, o.f); return { p: [q[0], Math.max(q[1], W.SEA) + o.h, q[2]], yaw: Math.atan2(q[0], q[2]) + o.turn, pitch: o.pitch }; };
  W.place = (n) => { const v = W.view(n); P.p.set(...v.p); P.yaw = v.yaw; P.pitch = v.pitch; P.v.set(0, 0, 0); };
  let trip = null;
  W.travel = (to, dur) => { if (W.deep) W.leaveDeep(); const a = P.p.clone(), b = new V(...to.p); const dy = Math.abs(a.y - b.y), ra = Math.hypot(a.x, a.z), dist = a.distanceTo(b); W.setWalk(false); let dyaw = to.yaw - P.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); trip = { a, b, t: 0, dur: dur || W.clamp(2.5 + dist / 260, 3, 11), y0: P.yaw, dy: dyaw, p0: P.pitch, p1: to.pitch || 0, done: to.done }; };
  W.setWalk = w => { P.walk = w; W.onMode && W.onMode(w); };
  W.tripping = () => !!trip;
  const dir = new V(), f = new V(), r = new V();
  const old3 = new V(), move = dt => {
    old3.copy(P.p); if (W.riding) return W.rideMove(dt);
    if (trip) {
      trip.t = Math.min(1, trip.t + dt / trip.dur); const s = trip.t, e = s * s * s * (s * (s * 6 - 15) + 10), q = trip, old = P.p.clone();
      const ta = Math.atan2(q.a.z, q.a.x), tb = Math.atan2(q.b.z, q.b.x); let dt_ = Math.atan2(Math.sin(tb - ta), Math.cos(tb - ta));
      const ra = Math.hypot(q.a.x, q.a.z), rb = Math.hypot(q.b.x, q.b.z), y = W.lerp(q.a.y, q.b.y, e), big = Math.abs(q.a.y - q.b.y) > 60 || Math.abs(dt_) * ra > 300;
      // 大幅移動時先離開崖壁，沿虛空走
      const inner = Math.min(ra, rb, 560), rr = big ? W.lerp(W.lerp(ra, rb, e), inner, Math.max(0, Math.sin(Math.PI * e)) ** .7) : W.lerp(ra, rb, e), th = ta + dt_ * e;
      P.p.set(Math.cos(th) * rr, y, Math.sin(th) * rr); if (rr > 60) P.p.y = Math.max(P.p.y, W.H(P.p.x, P.p.z) + 3); P.v.copy(P.p).sub(old).divideScalar(Math.max(dt, .001));
      P.yaw = q.y0 + q.dy * e; P.pitch = W.lerp(q.p0, q.p1, e); if (s >= 1) { const d = trip.done; trip = null; P.v.set(0, 0, 0); d && d(); } return;
    }
    const K = W.keys, fx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + W.joy[0], fz = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - W.joy[1], up = (K.Space ? 1 : 0) - (K.KeyC || K.ControlLeft ? 1 : 0) + W.lift, fast = K.ShiftLeft || K.ShiftRight || W.fast;
    if ((fx || fz || up) && P.sit) W.sit(false);
    f.set(-Math.sin(P.yaw) * (P.walk ? 1 : Math.cos(P.pitch)), P.walk ? 0 : Math.sin(P.pitch), -Math.cos(P.yaw) * (P.walk ? 1 : Math.cos(P.pitch))); r.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
    dir.set(0, 0, 0).addScaledVector(f, fz).addScaledVector(r, fx); if (dir.lengthSq() > 1) dir.normalize();
    if (P.walk) {
      const sp = fast ? 13 : 5.2; P.v.x += (dir.x * sp - P.v.x) * Math.min(1, dt * 9); P.v.z += (dir.z * sp - P.v.z) * Math.min(1, dt * 9); P.v.y -= W.G * 2.2 * dt; if (P.ground && up > 0) { P.v.y = 6; P.ground = false; }
      const nx = P.p.x + P.v.x * dt, nz = P.p.z + P.v.z * dt, h0 = W.groundAt(P.p.x, P.p.z, P.p.y), h1 = W.groundAt(nx, nz, P.p.y); const hd = Math.hypot(P.v.x, P.v.z) * dt;
      if (h1 - (P.p.y - P.eye) < Math.max(.6, hd * 1.7)) { P.p.x = nx; P.p.z = nz; } else { P.v.x *= .2; P.v.z *= .2; }
      P.p.y += P.v.y * dt; const h = W.groundAt(P.p.x, P.p.z, P.p.y); if (P.p.y < h + P.eye) { P.p.y += (h + P.eye - P.p.y) * Math.min(1, dt * 16); if (P.p.y < h + P.eye - .5) P.p.y = h + P.eye - .5; P.v.y = 0; P.ground = true; } else if (P.p.y - P.eye - h > .4) P.ground = false;
      else if (P.ground && P.v.y <= 0) P.p.y = Math.max(h + P.eye, P.p.y - 6 * dt);
    } else {
      const sp = fast ? 120 : 30; dir.y += up; dir.multiplyScalar(sp); P.v.lerp(dir, 1 - Math.exp(-dt * 3.2)); P.p.addScaledVector(P.v, dt);
      const h = W.groundAt(P.p.x, P.p.z, P.p.y) + 1.6; if (P.p.y < h) { P.p.y = h; if (P.v.y < 0) P.v.y = 0; }
    }
    if (W.deep) return;
    for (const q of W.solids || []) { if (q.hall) continue; const dx = P.p.x - q.x, dz = P.p.z - q.z, d2 = dx * dx + dz * dz, R_ = q.r + .4; if (d2 < R_ * R_ && Math.abs(P.p.y - q.y) < 5) { const d = Math.sqrt(d2) || .01; P.p.x = q.x + dx / d * R_; P.p.z = q.z + dz / d * R_; } }
    // 廳堂的圓牆：只有門口能進出
    for (const q of W.walls || []) { if (P.p.y < q.y - 3 || P.p.y > q.y + q.h) continue; const dx = P.p.x - q.x, dz = P.p.z - q.z, d = Math.hypot(dx, dz) || .01, d0 = Math.hypot(old3.x - q.x, old3.z - q.z); if (d > q.r + 4 && d0 > q.r + 4) continue; let a = Math.atan2(dx, dz) - q.ry; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (a < .15) continue; const inn = d0 < q.r, w = inn ? q.r - .75 : q.r + .75; if (inn ? d > w : d < w) { P.p.x = q.x + dx / d * w; P.p.z = q.z + dz / d * w; } }
    const rr = Math.hypot(P.p.x, P.p.z); if (rr > 3900) { P.p.x *= 3900 / rr; P.p.z *= 3900 / rr; } P.p.y = Math.min(P.p.y, 420);
  };
  W.platforms = []; // {x,z,r,y}：可以站的人造平台
  W.groundAt = (x, z, y) => { if (W.deep) return -2404; let h = Math.max(W.H(x, z), W.SEA - .4); for (const q of W.platforms) { const dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz < q.r * q.r && (!q.ri || dx * dx + dz * dz > q.ri * q.ri) && y > q.y - 1 && q.y > h) h = q.y; } return h; };

  // W.systems 每個系統：fn(dt 本地秒, tau, camL)
  let lastBell = 0, shake = 0; W.bellR = 1e9;
  W.ringBell = v => { const L = Math.max(0, W.levelOf(P.p.y)); W.audio.bell(L, v); W.bellR = 0; W.bellAt = performance.now(); shake = L < 1.2 ? 1 : .25; W.onBell && W.onBell(L); };

  // ---- 建造 ----
  const steps = [['鑿開十階的淵', () => scene.add(W.terrain = W.buildTerrain(W.q))], ['點燃餘燼色的太陽', () => scene.add(W.buildSky())], ['懸上鐘冠', () => { scene.add(W.buildBell()); scene.add(W.buildCord()); }], ['注滿靜海', () => scene.add(W.buildSea())], ...(W.builders || [])];
  W.boot = async () => {
    size(); const bar = $('bar'), msg = $('msg');
    for (let i = 0; i < steps.length; i++) { msg.textContent = steps[i][0]; bar.style.width = (i / steps.length * 100) + '%'; await new Promise(r => setTimeout(r, 16)); try { steps[i][1](scene); } catch (e) { console.error('build', steps[i][0], e); } }
    bar.style.width = '100%'; msg.textContent = '對準母鐘的音高'; await new Promise(r => setTimeout(r, 16));
    try { const wait = Promise.all([R.compileAsync(scene, cam), W.scene2 && R.compileAsync(W.scene2, cam)]); await Promise.race([wait, new Promise(r => setTimeout(r, 12000))]); } catch (e) { console.warn('compile', e); }
    W.place(0); W.initUI(); const s = W.saved; if (s && s.p) { P.p.fromArray(s.p); P.yaw = s.yaw; P.pitch = s.pitch; W.time.tau = s.tau; W.time.body = s.body; W.time.rimSpent = s.rim; W.setWalk(!!s.walk); }
    lastBell = Math.floor(W.time.tau / W.DAY - .405); document.body.classList.add('ready'); loop(performance.now());
  };
  let last = 0, acc = 0, frames = 0, lodT = 0; const lodP = new THREE.Vector3(1e9, 0, 0); const e = new THREE.Euler(0, 0, 0, 'YXZ');
  const step = W.step = dt => {
    move(dt); const L = W.lerp(W.levelOf(P.p.y), W.FLAT.L, W.flatMask(P.p.x, P.p.y, P.p.z)), ld = W.tick(dt, L), T = W.time;
    const bc = Math.floor(T.tau / W.DAY - .405); if (bc > lastBell) { lastBell = bc; const now = performance.now(); if (!W._lb || now - W._lb > 420) { W._lb = now; if (!W.deep) W.ringBell(1); } }
    W.bellR += dt * 170; shake *= Math.exp(-dt * 1.6);
    W.cordU.value = (T.tau / 60 * Math.PI * 2) % (Math.PI * 200);
    // 太陽：本地一日短於約 20 秒時，太陽融成一圈平均的光
    const ph = T.tau / W.DAY * Math.PI * 2 - Math.PI / 2, per = W.DAY * Math.pow(2, -Math.max(L, 0)) / T.warp, bl = W.ss(24, 5, per);
    cam.position.copy(P.p); if (P.sit) cam.position.y -= .75; e.set(P.pitch, P.yaw, 0); if (!W.calm) { cam.position.y += Math.sin(performance.now() * .05) * shake * .12; }
    cam.quaternion.setFromEuler(e); W.updateUniforms(cam.position, ph);
    W.sky.uniforms.uPh.value = (T.tau / W.DAY * 4 * (1 - bl)) % 500; const nt = 1 - W.ss(-.16, .2, Math.sin(ph)); W.sky.uniforms.uNight.value = W.lerp(nt, .35, bl);
    const U = W.U; if (bl > 0) { U.uSunDir.value.lerp(new V(0, 1, 0), bl).normalize(); U.uSunUp.value = W.lerp(U.uSunUp.value, .6, bl); }
    U.uLamp.value += ((P.lamp ? 1 : 0) - U.uLamp.value) * Math.min(1, dt * 5);
    W.sea.uniforms.uRip.value = W.bellR;
    for (const s of W.systems) s(ld, T.tau, L, dt);
    if ((lodT -= dt) < 0 || lodP.distanceToSquared(cam.position) > 400) { lodT = .3; lodP.copy(cam.position); for (const m of W.lod || []) { const c = m.boundingSphere; const d = c.center.distanceTo(cam.position) - c.radius, u = m.userData; m.visible = d < u.far; if (u.idx) { const w = u.idx[d > u.lodD ? 1 : 0]; if (m.geometry.index !== w) m.geometry.setIndex(w); } if (u.full) m.count = Math.ceil(u.full * (1 - .7 * W.ss(.25, 1, d / u.far))); } }
    if (W.deep) W.deepFrame(dt); W.uiFrame && W.uiFrame(dt, L); W.audio.frame(L, P.v.length(), dt);
  };
  const loop = t => {
    requestAnimationFrame(loop); if (W.paused) { last = t; return; } const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; step(dt);
    post.out.uniforms.time.value = t * .001 % 10; post.out.uniforms.shear.value = W.calm ? 0 : Math.min(1, P.v.length() / 160) + shake * .4; post.render(W.scene, cam);
    acc += dt; if (++frames >= 50) { const ms = acc / frames; W.ms = ms; acc = frames = 0; if (!W.noAdapt) { if (ms > .036 && dpr > .6) { dpr *= .82; size(); } else if (ms > .036 && W.shadowOn && !W._cut) { W.shadowOn = 0; W.U.uShOn.value = 0; } else if (ms > .036 && !W._cut) { W._cut = 1; (W.lod || []).forEach(m => m.userData.far *= .6); } } }
  };

  // ---- 輸入 ----
  addEventListener('keydown', ev => { if (ev.target.closest && ev.target.closest('input,textarea')) return; if (!W.started) return; if (['Space', 'ArrowUp', 'ArrowDown'].includes(ev.code) && !document.body.classList.contains('reading')) ev.preventDefault(); W.keys[ev.code] = true; if (!ev.repeat && W.onKey) W.onKey(ev.code); });
  addEventListener('keyup', ev => { W.keys[ev.code] = false; }); addEventListener('blur', () => { W.keys = {}; });
  const look = (dx, dy, k) => { if (trip) { trip.y0 -= dx * k; trip.p1 = W.clamp(trip.p1 - dy * k, -1.5, 1.5); trip.p0 -= dy * k; return; } P.yaw -= dx * k; P.pitch = W.clamp(P.pitch - dy * k, -1.54, 1.54); };
  const ptr = new Map(); let moved = 0;
  cv.addEventListener('pointerdown', ev => { if (!W.started) return; cv.setPointerCapture(ev.pointerId); ptr.set(ev.pointerId, [ev.clientX, ev.clientY]); moved = 0; });
  cv.addEventListener('pointermove', ev => { if (document.pointerLockElement === cv) { look(ev.movementX, ev.movementY, .0022); return; } const q = ptr.get(ev.pointerId); if (!q) return; const dx = ev.clientX - q[0], dy = ev.clientY - q[1]; moved += Math.abs(dx) + Math.abs(dy); q[0] = ev.clientX; q[1] = ev.clientY; look(dx, dy, ev.pointerType === 'touch' ? .0052 : .0036); });
  const end = ev => { if (ptr.delete(ev.pointerId) && moved < 6 && ev.type === 'pointerup' && W.onTap) W.onTap(ev.clientX, ev.clientY); }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('dblclick', () => { if (!mobile) try { const p = cv.requestPointerLock(); p && p.catch && p.catch(() => {}); } catch (e) { } });
}
