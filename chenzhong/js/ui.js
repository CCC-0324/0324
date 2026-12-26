// 沉鐘｜介面：階尺、兩個時鐘、指認、理由書
{
  const W = window.W, $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const find = id => W.codex.find(c => c.id === id), num = n => n.toLocaleString('zh-TW');
  W.things = []; // {id, n, p:[x,y,z] 或 fn→[x,y,z], r, far, act?}
  let near = null, seen = new Set(), group = 'law', toastT = 0;
  try { seen = new Set(JSON.parse(localStorage.getItem('chenzhong-seen') || '[]')); } catch (e) { }
  const saw = id => { if (!seen.has(id)) { seen.add(id); try { localStorage.setItem('chenzhong-seen', JSON.stringify([...seen])); } catch (e) { } } };
  W.toast = (t, s = 4.5) => { $('toast').textContent = t; $('toast').classList.add('on'); toastT = s; };
  W.card = (id, title) => {
    const c = find(id); if (!c) return; saw(id); const kids = W.codex.filter(k => (k.from || []).includes(id));
    const link = k => `<button data-go="${k.id}">${esc(k.n)}</button>`;
    $('doc').innerHTML = `<p class="g">${W.groups[c.g]}</p><h2>${esc(c.n)}</h2><p class="w">${esc(c.what)}</p><h3>為什麼這樣設計</h3><ol>${c.why.map(x => `<li>${esc(x)}</li>`).join('')}</ol>${c.fact ? `<h3>依據</h3><p>${esc(c.fact)}</p>` : ''}${c.rej ? `<h3>沒有選的方案</h3><p>${esc(c.rej)}</p>` : ''}${(c.from || []).length ? `<h3>由此推導而來</h3><p class="l">${c.from.map(find).filter(Boolean).map(link).join('')}</p>` : '<h3>由此推導而來</h3><p>沒有。這是世界的根。</p>'}${kids.length ? `<h3>它又導致了</h3><p class="l">${kids.map(link).join('')}</p>` : ''}${c.lv != null ? `<p><button class="go" data-lv="${c.lv}">前往這一階</button></p>` : W.findThing && W.findThing(c.id) ? `<p><button class="go" data-see="${c.id}">帶我去看</button></p>` : ''}`;
    $('book').classList.add('one'); open_(true); $('doc').scrollTop = 0;
  };
  let sayTour, sayWhy, sayMore, sayFolk, sayText;
  // 廳堂與信件用：理由直接寫在對話框裡，不跳出理由書
  W.tell = (who, ages, line, why, more, mt, id) => { W.say(who, ages, line, id, more, null, mt); sayTour = false; sayText = why; $('bye').textContent = '離開'; $('whysay').textContent = '為什麼是這樣'; };
  W.choose = (who, ages, line, opts, why, id) => { W.tell(who, ages, line, why, null, null, id); $('opts').innerHTML = opts.map((o, i) => `<button data-o="${i}">${esc(o[0])}</button>`).join(''); $('opts').onclick = e => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); opts[+b.dataset.o][1](); } }; };
  W.say = (who, ages, line, why, more, folk, mt) => { $('opts').innerHTML = ''; sayText = null; $('more').textContent = mt || '再聊'; $('whysay').textContent = folk ? '為什麼這樣說' : '設計理由'; $('bye').textContent = folk ? '告辭' : '離開導覽'; sayTour = !folk; $('who').textContent = who; $('ages').textContent = ages; $('line').textContent = line; sayWhy = why; sayMore = more; sayFolk = folk; $('more').hidden = !more; $('whofolk').hidden = !folk; $('say').classList.add('on'); };
  W.unsay = () => $('say').classList.remove('on');
  const list = () => { const q = $('q').value.trim(), row = c => `<button data-go="${c.id}"><b>${esc(c.n)}</b><span>${esc(c.what)}</span></button>`; $('index').classList.toggle('map', group === 'map' && !q); $('tabs').innerHTML = [['map', '剖面圖'], ...Object.entries(W.groups)].filter(([k]) => k === 'map' || W.codex.some(c => c.g === k)).map(([k, n]) => `<button data-g="${k}" aria-pressed="${k === group && !q}">${n}</button>`).join(''); if (q) { const f = W.searchCodex(q); $('items').innerHTML = f.map(row).join('') || '<p>找不到。換個說法，或直接輸入東西的名字，例如「傘木」「鐘」「債」。</p>'; $('count').textContent = f.length ? `最相關的 ${f.length} 則` : ''; return; } $('items').innerHTML = group === 'map' ? W.atlas() : W.codex.filter(c => c.g === group).map(row).join(''); if (group === 'map') { W.atlasMe(); $('atlas').onclick = e => { const g = e.target.closest('[data-n]'); if (g && W.started) W.goLevel(+g.dataset.n); }; } $('count').textContent = `${W.codex.length} 則設計，讀過 ${W.codex.filter(c => seen.has(c.id)).length} 則`; };
  const open_ = v => { $('book').classList.toggle('on', v); document.body.classList.toggle('reading', v); if (v) { W.keys = {}; try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { } } };
  W.map = () => { if ($('book').classList.contains('on') && group === 'map') return open_(false); group = 'map'; $('q').value = ''; $('book').classList.remove('one'); list(); open_(true); };
  W.book = () => { if (group === 'map') group = 'law'; if ($('book').classList.contains('on') && !$('book').classList.contains('one')) return open_(false); $('book').classList.remove('one'); list(); open_(true); };
  W.sit = v => { W.me.sit = v ? 1 : 0; W.time.warp = v ? W.deep ? 1 : W.riding ? 5 : 40 : 1; W.sitT = 0; $('sit').setAttribute('aria-pressed', !!v); if (v) W.toast(W.deep ? '聽。' : W.riding ? '你坐了下來。籠子裡的時間過得快一些。再按一次起身。' : '靜坐中，時間會越流越快。坐得夠久再回到緣上，城會換過一代。移動即可起身。'); };
  const ago = s => { const d = s / W.DAY; if (d < 1) return `${Math.floor(d * 24)} 時`; if (d < W.YEAR) return `${num(+(d < 10 ? d.toFixed(1) : Math.floor(d)))} 日`; const y = Math.floor(d / W.YEAR); return `${num(y)} 年 ${Math.floor(d % W.YEAR)} 日`; };
  const act = {
    off: () => W.rideOff(), walk: () => { if (W.tripping() || W.riding) return; W.setWalk(!W.me.walk); W.toast(W.me.walk ? '落地行走。空白鍵跳躍。' : '漂浮。空白鍵上升，C 下降。', 2.5); },
    sit: () => W.sit(!W.me.sit), bookb: () => W.book(), light: () => { W.me.lamp ^= 1; $('light').setAttribute('aria-pressed', !!W.me.lamp); },
    snd: () => { W.audio.on ? W.audio.stop() : W.audio.start(); $('snd').setAttribute('aria-pressed', W.audio.on); $('snd').textContent = W.audio.on ? '聲音開' : '聲音關'; }
    , more: () => sayMore && sayMore(), whysay: () => { if (sayText) { $('line').textContent = sayText; sayText = null; $('whysay').textContent = '相關的規則'; return; } if (!sayTour) W.unsay(); W.card(sayWhy); }, whofolk: () => { W.unsay(); W.card(sayFolk); }, bye: () => sayTour ? W.tourEnd() : W.unsay(), tourb: () => W.tour(0), mapb: () => W.map(), drop: () => W.drop(), watch: () => W.follow()
  }; W.act = act;
  W.onMode = w => { $('walk').textContent = w ? '改為漂浮' : '改為行走'; };
  W.onKey = k => { if (k === 'Escape') { open_(false); W.unsay(); return; } if (k === 'KeyK' || k === 'Tab') return W.book(); if (k === 'KeyM') return W.map(); if ($('book').classList.contains('on')) return; if (k === 'KeyF') act.walk(); if (k === 'KeyR') act.sit(); if (k === 'KeyL') act.light(); if (k === 'KeyQ') W.drop(); if (k === 'KeyG') W.follow(); if (k === 'KeyT') W.tour(0); if (k === 'KeyM') act.snd(); if (k === 'KeyE') W.look(); if (/^Digit\d$/.test(k)) W.goLevel(+k[5]); W.onKey2 && W.onKey2(k); };
  W.goLevel = n => { W.riding && W.rideOff(1); open_(false); W.unsay(); W.travel(Object.assign({ done: () => { W.toast(`第 ${n} 階・${W.names[n]}　此處 1 日等於緣上 ${num(2 ** n)} 日`); } }, W.view(n))); };
  W.look = () => { if (W.deep && !near) return; if (W.riding && !near) return W.rideOff(); if (near) { near.act && near.act() !== undefined || W.card(near.id); } else W.card(W.codex.find(c => c.lv === W.clamp(Math.round(W.levelOf(W.me.p.y)), 0, 9)).id); };
  const v = new THREE.Vector3(), F = new THREE.Vector3(); let pickT = 0, gaugeT = 0, uiT = 0, lastLv = -1;
  const pick = (mx = 0, my = 0, tap) => {
    let best = null, bs = 1e9; F.set(0, 0, -1).applyQuaternion(W.cam.quaternion);
    for (const t of W.things) { if (!t.deep !== !W.deep) continue; const p = typeof t.p === 'function' ? t.p() : t.p; if (!p) continue; v.set(...p).sub(W.cam.position); const D = v.length(); if (D > (t.far || 260)) continue; if (v.dot(F) < 0) continue; const ang = t.r / D; v.set(...p).project(W.cam); const s = Math.hypot((v.x - mx) * W.cam.aspect, v.y - my) * .65; if (s < Math.max(ang, tap ? .07 : .045)) { const sc = s / Math.max(ang, .03) + D / (t.far || 260) * .8; if (sc < bs) { bs = sc; best = t; } } }
    return best;
  };
  W.onTap = (x, y) => { const t = pick(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, true); if (t) { near = t; W.look(); } };
  // 測時儀：準星指到的地方，時間比你快或慢幾倍
  W.aim = () => { if (W.deep) return '';
    F.set(0, 0, -1).applyQuaternion(W.cam.quaternion); const c = W.cam.position, me = W.U.uCamL.value; let y = null, s = 4, p = 0;
    if (near && near.r < 70) { const q = typeof near.p === 'function' ? near.p() : near.p; if (q && near.id !== 'sun' && near.id !== 'eye') y = q[1]; }
    if (y == null) while (s < 3800) { const x = c.x + F.x * s, yy = c.y + F.y * s, z = c.z + F.z * s; if (yy > 460) break; if (yy < Math.max(W.H(x, z), W.SEA)) { let a = p, b = s; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; c.y + F.y * m < Math.max(W.H(c.x + F.x * m, c.z + F.z * m), W.SEA) ? b = m : a = m; } y = c.y + F.y * b; break; } p = s; s += Math.max(3, s * .045); }
    if (y == null) return ''; const L = W.levelOf(y), r = Math.pow(2, me - L), t = r > 1.04 ? `比你快 ${r < 10 ? r.toFixed(1) : Math.round(r)} 倍` : r < .96 ? `比你慢 ${1 / r < 10 ? (1 / r).toFixed(1) : Math.round(1 / r)} 倍` : '與你同時'; return `第 ${Math.max(0, L).toFixed(1)} 階　${t}`;
  };
  // 從理由書直接飛到實物前：挑離你最近的一個，從淵心那側看過去
  W.findThing = id => { let best = null; const c = W.me.p; for (const t of W.things) { if (t.deep || t.id !== id || t.act && t.n && !/^folk/.test(id)) continue; const p = typeof t.p === 'function' ? t.p() : t.p; if (!p) continue; const d = Math.hypot(p[0] - c.x, (p[1] - c.y) * 1.5, p[2] - c.z); if (!best || d < best.d) best = { d, p, r: t.r }; } return best; };
  W.seeThing = id => {
    const h = (W.halls || []).find(h => h.id === id), t = W.findThing(id); if (!h && !t) return; let to;
    if (h) to = h.view(); else { const p = t.p, folk = /^folk/.test(id), D = folk ? 4 : Math.min(Math.max(t.r * 2.8, 9), 420), k = Math.hypot(p[0], p[2]) || 1, sx = k < 30 ? -.8 : -p[0] / k, sz = k < 30 ? -.6 : -p[2] / k; let q = [p[0] + sx * D, p[1] + (folk ? .4 : D * .28), p[2] + sz * D]; for (let i = 0; i < 9; i++) { const a = [0, .5, -.5, 1, -1, 1.5, -1.5, 2.2, 3.1][i], x = p[0] + (sx * Math.cos(a) - sz * Math.sin(a)) * D, z = p[2] + (sx * Math.sin(a) + sz * Math.cos(a)) * D; if (W.solids.every(s => Math.hypot(s.x - x, s.z - z) > s.r + 1.5 || Math.abs(s.y - p[1]) > 25) && W.H(x, z) < p[1] + D * .6) { q = [x, q[1], z]; break; } } q[1] = Math.max(q[1], W.H(q[0], q[2]) + 1.8, W.SEA + 2); to = { p: q, yaw: Math.atan2(q[0] - p[0], q[2] - p[2]), pitch: Math.atan2(p[1] - q[1], Math.hypot(p[0] - q[0], p[2] - q[2])) }; }
    if (W.tourEnd && $('say').classList.contains('on')) $('say').classList.remove('on'); $('book').classList.remove('on'); document.body.classList.remove('reading'); W.travel(to);
  };
  { const tr = W.travel; W.travel = (...a) => { W.riding && W.rideOff(1); tr(...a); }; }
  W.uiFrame = (dt, L) => {
    if (W.me.sit) { W.sitT += dt; W.time.warp = W.deep ? 1 : W.riding ? 5 : Math.min(1200, 40 * Math.pow(1.16, Math.max(0, W.sitT - 4))); }
    if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
    if ((pickT -= dt) < 0) { pickT = .12; const t = W.started && !W.tripping() ? pick() : null; if (t !== near) { near = t; const e = $('near'); if (t) { e.textContent = (t.verb === '' ? '' : (t.verb || '問這是什麼') + '：') + (typeof t.n === 'function' ? t.n() : t.n || find(t.id).n); e.classList.add('on'); } else e.classList.remove('on'); } }
    if ((gaugeT -= dt) < 0) { gaugeT = .2; const g = W.started && !W.tripping() && !$('say').classList.contains('on') ? W.aim() : null; $('gauge').textContent = g || ''; }
    $('mark').style.top = W.clamp((L + .35) / 9.7, 0, 1) * 100 + '%';
    if ((uiT -= dt) > 0) return; uiT = .1; const T = W.time, l = Math.max(L, -2), k = Math.pow(2, l);
    $('lv').textContent = W.deep ? '10　無聲處' : `${Math.max(0, Math.round(l))}　${W.names[W.clamp(Math.round(l), 0, 9)]}`; $('mine').textContent = ago(T.body); $('rim').textContent = ago(T.rimSpent); $('rate').textContent = l < -.03 ? `此處比緣還快 ${(1 / k).toFixed(2)} 倍` : `此處 1 日＝緣上 ${k < 10 ? k.toFixed(1) : num(Math.round(k))} 日`; const y = W.rimYear(); $('year').textContent = `鐘曆 ${num(Math.floor(y))} 年 第 ${Math.floor((y % 1) * W.YEAR) + 1} 響`;
    const n = W.clamp(Math.round(l), 0, 9); if (n !== lastLv) { lastLv = n; document.querySelectorAll('#ruler button').forEach((b, i) => b.setAttribute('aria-current', i === n)); }
  };
  W.initUI = () => {
    $('ruler').innerHTML = W.names.map((n, i) => `<button data-lv="${i}" style="top:${(i + .35) / 9.7 * 100}%" aria-label="前往第 ${i} 階 ${n}"><i>${i}</i><span>${n}</span></button>`).join('') + '<div id="mark"></div>';
    $('q').addEventListener('input', list);
    document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.lv) { if (!W.started) return; W.goLevel(+b.dataset.lv); } else if (b.dataset.ride) { if (!W.started) return; open_(false); W.ride(b.dataset.ride === '1'); } else if (b.dataset.see) { if (!W.started) return; W.seeThing(b.dataset.see); } else if (b.dataset.go) W.card(b.dataset.go); else if (b.dataset.g) { group = b.dataset.g; $('q').value = ''; list(); } else if (act[b.id]) act[b.id](); if (!e.target.closest('#book')) b.blur(); });
    $('close').onclick = () => open_(false); $('back').onclick = () => { $('book').classList.remove('one'); list(); };
    $('near').onclick = () => W.look();
    $('enter').onclick = () => { W.started = true; document.body.classList.add('in'); try { W.audio.start(); $('snd').setAttribute('aria-pressed', true); $('snd').textContent = '聲音開'; } catch (e) { } W.toast(W.q.mobile ? '左下搖桿移動，拖曳畫面轉頭。點左側階尺可直接下潛。' : 'WASD 移動，拖曳轉頭，空白鍵升、C 降，Shift 加速。點左側階尺可直接下潛。', 9); W.onEnter && W.onEnter(); };
    if (W.saved && W.saved.in) $('enter').click();
    // 觸控
    const j = $('joy'), kn = $('knob'); let id = null; const mv = e => { const r = j.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } W.joy = [x, y]; W.fast = l > .93; kn.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
    j.addEventListener('pointerdown', e => { id = e.pointerId; j.setPointerCapture(id); mv(e); }); j.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); const up = () => { id = null; W.joy = [0, 0]; W.fast = false; kn.style.transform = ''; }; j.addEventListener('pointerup', up); j.addEventListener('pointercancel', up);
    for (const [b, s] of [['up', 1], ['dn', -1]]) { $(b).addEventListener('pointerdown', e => { W.lift = s; $(b).setPointerCapture(e.pointerId); }); for (const x of ['pointerup', 'pointercancel']) $(b).addEventListener(x, () => W.lift = 0); }
  };
}
