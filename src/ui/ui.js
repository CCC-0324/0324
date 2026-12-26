// 介面：墨與紙。元件少、留白多；魂量不寫數字，看燈就好。
import upgrades from '../../data/upgrades.json';
import waves from '../../data/waves.json';
import enemies from '../../data/enemies.json';
import units from '../../data/units.json';
import { PH, MA, S, SAC_MIN, CHARGE_CD, SAC_CD, HY_T, HY_OUT, T } from '../sim/const.js';
import { BIN } from '../render/director.js';
const h = (t, c, s = '') => { const e = document.createElement(t); if (c) e.className = c; if (s) e.innerHTML = s; return e; };
const TC = ['#3FE0D0', '#3A8DFF', '#E6FBFF', '#FFC24A'], TN = ['一階', '二階', '三階', '四階'];
const SEAL = ['燈', '狐', '獅', '鴉', '鈴'];
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const ban = (t, s) => `<h1 class="ban"><i></i>${[...t].map((c, i) => `<span style="animation-delay:${.15 + i * .16}s">${c}</span>`).join('')}<em class="seal"><b>${s}</b></em></h1>`;
export class UI {
  constructor(root) {
    this.root = root; const E = this.el = {}; this.c = {}; this.pics = [...Array(10)].map((_, i) => { const e = document.getElementById(`a-p${i >> 1}${i & 1}`); return e ? 'data:image/webp;base64,' + e.textContent.trim() : ''; }); // 族×2＋（0 小型、1 大型）
    E.hud = h('div', 'hud hide', `<div class="top"><div class="cnt"><b class="n">0</b><small>/ 100</small><div class="tiers">${TC.map(c => `<i style="color:${c}"><span></span></i>`).join('')}</div></div><div class="road"><i class="rl"></i><i class="rp"></i><div class="rm"></div><i class="rk"></i></div><button class="pz" aria-label="暫停"></button></div>
      <div class="boss"><h3></h3><div><s></s><u></u></div><em></em></div>
      <div class="btns"><button class="bt b3 hide" aria-label="百鬼夜行"><i class="d"></i><i class="f"></i><i class="a"></i><span>百鬼\n夜行</span></button><button class="bt b2" aria-label="獻祭"><i class="d"></i><i class="a"></i><span>祭</span></button><button class="bt b1" aria-label="衝鋒"><i class="d"></i><i class="a"></i><span>衝</span></button></div><div class="hp"><i></i></div>`);
    E.stick = h('div', 'stick', '<i></i>'); E.ghost = h('div', 'ghost', '<i></i>'); E.word = h('div', 'word'); E.toast = h('div', 'toast'); E.dbg = h('pre', 'dbg hide'); E.hints = [0, 1, 2].map(() => h('div', 'hint', '<i></i>'));
    E.load = h('div', 'load', `<svg viewBox="0 0 120 170"><g class="g"><path d="M60 0V34" stroke="#EFE6D2" stroke-width="2.5"/><path d="M42 36H78L74 43H46Z" fill="#EFE6D2"/><path d="M46 43C22 60 22 104 46 122H74C98 104 98 60 74 43Z" fill="#14110F" stroke="#EFE6D2" stroke-width="2.5"/><path class="lf" d="M46 43C22 60 22 104 46 122H74C98 104 98 60 74 43Z" fill="#FF9A3D" style="clip-path:inset(100% 0 0 0);transition:clip-path .35s"/><path d="M32 66H88M28 83H92M32 100H88" stroke="#14110F" stroke-width="1.6" opacity=".7"/><path d="M45 122H75L72 129H48Z" fill="#EFE6D2"/><path d="M60 129V152M55 152H65" stroke="#EFE6D2" stroke-width="2.5"/></g></svg>`);
    root.append(E.hud, ...E.hints, E.stick, E.ghost, E.word, E.toast, E.dbg, E.load);
    const q = s => E.hud.querySelector(s); Object.assign(this.c, { n: q('.cnt b'), t: [...E.hud.querySelectorAll('.tiers i')], rp: q('.rp'), rm: q('.rm'), hp: q('.hp'), hpi: q('.hp i'), boss: q('.boss'), bn: q('.boss h3'), bu: q('.boss u'), bs: q('.boss s'), be: q('.boss em'), b1: q('.b1'), b2: q('.b2'), b3: q('.b3') }); this.c.rk = q('.rk'); this.kv = [-1, -1, -1];
    this.v = { n: -1, t: [0, 0, 0, 0], road: -1, stage: -1, moved: 0, idle: 0 }; this.p = { x: 0, y: 0, z: 0 };
  }
  bindGame(g, input) {
    this.g = g; const b = (e, k) => { e.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); if (!input.enabled) return; input[k] = true; e.classList.add('dn'); e.classList.remove('nudge'); setTimeout(() => e.classList.remove('dn'), 130); }); }; b(this.c.b1, 'charge'); b(this.c.b2, 'sac'); b(this.c.b3, 'hy'); this.el.hud.querySelector('.pz').addEventListener('click', () => g.pause()); this.input = input;
  }
  loading(p) { const l = this.el.load.querySelector('.lf'); l.style.clipPath = `inset(${100 - p * 100}% 0 0 0)`; if (p >= 1) { setTimeout(() => this.el.load.classList.add('out'), 260); setTimeout(() => this.el.load.classList.add('hide'), 1400); } }
  fatal(e) { this.el.load.innerHTML = `<p style="padding:30px;text-align:center;line-height:1.8">這台裝置打不開遊戲<br><small>${String(e.message || e).slice(0, 160)}</small></p>`; this.el.load.classList.remove('hide', 'out'); }
  toast(s) { const t = this.el.toast; t.textContent = s; t.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => t.classList.remove('on'), 3800); }
  word(a, b, foe) { const e = this.el.word; e.className = 'word' + (foe ? ' foe' : ''); e.innerHTML = `<div><h2>${a}</h2><p>${b}</p></div>`; e.style.setProperty('--wd', (foe || 0) + 's'); void e.offsetWidth; e.classList.add('on'); }
  over(cls, html) { this.close(); const e = this.ov = h('div', cls, html); this.root.append(e); return e; }
  close() { this.ov?.remove(); this.ov = null; }
  on(e, sel, fn) { e.querySelector(sel)?.addEventListener('click', ev => { ev.stopPropagation(); fn(ev); }); }
  show(m, w, g) {
    this.close(); if (m !== 'play') for (const e of this.el.hints) { e.on = false; e.classList.remove('on'); } this.el.hud.classList.remove('pk'); this.el.hud.classList.toggle('hide', m !== 'play' && m !== 'pause'); this.el.ghost.classList.remove('on'); if (m !== 'play') this.el.word.classList.remove('on');
    if (m === 'title') { const sv = g?.saved?.(), st = g?.settings || {}; const e = this.over('title', `${ban('百鬼夜行', '燈')}<div class="sub">提燈走進黑夜<br>倒下的都會跟上來</div><div class="opts"><button class="opt snd ${st.mute ? 'no' : ''}">聲音</button><button class="opt num ${st.num === false ? 'no' : ''}">傷害數字</button></div><div class="go">${sv ? '<button class="pb start cont">接著走</button><button class="pb alt new">重新點燈</button>' : '<button class="pb start new">點燈</button>'}</div>`); this.on(e, '.cont', () => { g.unlock(); g.start(sv.now); g.setStage0?.(sv.stage0); }); this.on(e, '.new', () => { g.unlock(); g.start(); }); this.opts(e, g); }
    else if (m === 'pause') { this.el.hud.classList.add('pk'); const e = this.over('panel', `${ban('歇腳', '息')}<button class="pb res">繼續走</button><div class="row"><button class="pb alt snd">${g.settings.mute ? '開聲音' : '關聲音'}</button><button class="pb alt quit">回到開頭</button></div>`); this.on(e, '.res', () => g.resume()); this.on(e, '.quit', () => g.quit()); this.on(e, '.snd', ev => { g.setSettings({ mute: !g.settings.mute }); ev.target.textContent = g.settings.mute ? '開聲音' : '關聲音'; }); }
    else if (m === 'dead') { const e = this.over('panel lost', `${ban('燈熄了', '滅')}<p>${waves.stages[w.stage].name}　擊倒 ${w.kills}　隊伍 ${w.nA}</p><button class="pb res">從這關再點燈</button><button class="pb alt quit">回到開頭</button>`); this.on(e, '.res', () => g.retry()); this.on(e, '.quit', () => g.go('title')); }
    else if (m === 'win') { const n = [0, 0, 0, 0]; for (let i = 0; i < MA; i++) if (w.alive[i]) n[w.tier[i] - 1]++; const e = this.over('end', `${ban('天亮了', '歸')}<div class="bt2"><div class="stat"><div><b>${w.kills}</b><span>擊倒</span></div><div><b>${mmss(w.time)}</b><span>走了</span></div><div><b>${w.hyN}</b><span>百鬼夜行</span></div><div><b>${w.nA}</b><span>同行</span></div></div><div class="row"><button class="pb res">再走一夜</button><button class="pb alt quit">回到開頭</button></div></div>`); this.on(e, '.res', () => g.start()); this.on(e, '.quit', () => g.go('title')); }
    if (m === 'play') { this.v.stage = -1; this.v.moved = this.input?.touched ? 1 : 0; }
  }
  opts(e, g) { this.on(e, '.snd', ev => { g.unlock(); g.setSettings({ mute: !g.settings.mute }); ev.target.classList.toggle('no', !!g.settings.mute); }); this.on(e, '.num', ev => { g.setSettings({ num: g.settings.num === false }); ev.target.classList.toggle('no', g.settings.num === false); }); }
  choose(w, g) {
    const e = (this.el.hud.classList.add('pk'), this.over('pick', `<h2>${w.upN === 1 ? '誰要跟上來' : '再點一盞'}</h2><div class="cards">${[0, 1, 2].map(i => { const u = upgrades.items[w.opts[i]]; if (!u) return ''; const max = u.type === 'fam' ? 3 : u.max || 1, lv = w.taken[w.opts[i]]; const pic = u.type === 'cmd' ? `<b>${u.name[0]}</b>` : `<img alt="" src="${this.pics?.[u.fam * 2 + (u.type === 'new' ? 0 : 1)] || ''}">`; return `<button class="card ${u.type}" data-i="${i}"><i></i><div><div class="pic ${u.type === 'cmd' ? 'g' : ''}">${pic}</div><div class="tx"><h3>${u.name}</h3><p>${u.desc}</p></div><div class="ft"><span class="pips">${u.type === 'new' ? '' : Array.from({ length: max }, (_, k) => `<u class="${k < lv ? 'on' : k === lv ? 'nx' : ''}"></u>`).join('')}</span><em class="seal">${u.type === 'cmd' ? '令' : SEAL[u.fam]}</em></div><span class="tag">${u.tag}</span></div></button>`; }).join('')}</div>`));
    const t0 = performance.now(); e.querySelectorAll('.card').forEach(c => c.addEventListener('click', () => { if (performance.now() - t0 < 420 || e.classList.contains('done')) return; e.classList.add('done'); c.classList.add('sel'); g.au?.ui?.('pick'); setTimeout(() => e.classList.add('out'), 330); setTimeout(() => g.pick(+c.dataset.i), 560); }));
  }
  road() { // 三關的路：石燈是關卡、紅點是 Boss
    this.c.rm.innerHTML = [0, 1, 2].map(i => `<i class="${this.v.stage > i ? 'ok' : ''}" style="left:${((i + 1) / 3 * 100).toFixed(2)}%"></i>`).join('');
  }
  hud(w, R, dt) {
    const c = this.c, v = this.v; if (w.nA !== v.n) { if (w.nA > v.n && v.n >= 0) { c.n.classList.add('pop'); clearTimeout(this.pt); this.pt = setTimeout(() => c.n.classList.remove('pop'), 120); } v.n = w.nA; c.n.textContent = w.nA; }
    this.k = (this.k || 0) + 1; if (this.k % 8 === 0) { const n = [0, 0, 0, 0]; for (let i = 0; i < MA; i++) if (w.alive[i]) n[w.tier[i] - 1]++; for (let i = 0; i < 4; i++) if (n[i] !== v.t[i]) { v.t[i] = n[i]; c.t[i].lastChild.textContent = n[i] || ''; c.t[i].classList.toggle('on', n[i] > 0); }
      if (v.stage !== w.stage) { v.stage = w.stage; this.road(); } const pr = Math.min(100, (w.stage + (w.phase === PH.BOSS ? 0.97 : w.phase === PH.CLEAR ? 1 : Math.min(1, w.stageT / waves.stageSpawn) * 0.96)) / 3 * 100); if (Math.abs(pr - v.road) > 0.2) { v.road = pr; c.rp.style.clipPath = `inset(0 calc((100% - 20px) * ${(1 - pr / 100).toFixed(4)} + 10px) 0 0)`; c.rk.style.transform = `translateX(${pr.toFixed(2)}%)`; } }
    const arc = (i, e, k) => { k = Math.round(Math.max(0, Math.min(1, k)) * 200) / 2; if (k !== this.kv[i]) { this.kv[i] = k; e.style.setProperty('--k', k); } }; arc(0, c.b1, w.chargeT > 0 ? w.chargeT / 3 : 1 - Math.max(0, w.chargeCd) / CHARGE_CD); c.b1.classList.toggle('off', w.chargeCd > 0); const can = w.nA >= SAC_MIN; arc(1, c.b2, can ? 1 - Math.max(0, w.sacCd) / SAC_CD : w.nA / SAC_MIN * 0.98); c.b2.classList.toggle('off', w.sacCd > 0 || !can);
    const hy = w.gauge > 0 || w.hyT > 0 || w.quotaT > 0; c.b3.classList.toggle('hide', !hy); if (hy) { const k = w.hyT > 0 ? 1 - w.hyT / HY_T : w.gauge / units.gauge; arc(2, c.b3, k); const full = w.gauge >= units.gauge && w.hyT <= 0; c.b3.classList.toggle('full', full); }
    // 血條只在受傷時貼著召喚師出現
    const o = R.cam.toScreen(R.rx, -0.35, R.rz + 0.3, innerWidth, innerHeight, this.p); c.hp.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px)`; const hk = w.shp / w.shpMax; c.hp.classList.toggle('on', hk < 0.985); c.hpi.style.transform = `scaleX(${hk.toFixed(3)})`;
    { const on = !!w.bossOn && w.phaseT > 1.6; c.boss.classList.toggle('on', on); this.el.hud.classList.toggle('bossing', on); } if (w.bossOn) { const b = enemies.bosses[w.bossKind], k = Math.max(0, w.hp[300] / w.maxhp[300]); if (v.bk !== w.bossKind) { v.bk = w.bossKind; c.bn.textContent = b.name; } if (Math.abs(k - (v.bh ?? 9)) > 0.002) { v.bh = k; c.bu.style.clipPath = c.bs.style.clipPath = `inset(0 ${(100 - k * 100).toFixed(1)}% 0 0)`; } c.be.textContent = w.bellyN > 0 ? `肚子裡有 ${w.bellyN} 隻，打破它` : ''; }
    // 第一次玩：不用文字，浮出搖桿示範；敵人靠近時衝鋒鈕發光
    if (!v.moved && this.input) { v.idle += dt; this.el.ghost.classList.toggle('on', v.idle > 0.5 && !this.input.touched); if (this.input.touched) { v.moved = 1; this.el.ghost.classList.remove('on'); } } if (!v.nud && w.time > 9 && w.chargeCd <= 0 && w.nE > 8) { v.nud = 1; c.b1.classList.add('nudge'); setTimeout(() => c.b1.classList.remove('nudge'), 5000); } if (!v.nud2 && !c.b1.classList.contains('nudge') && w.nA >= 60 && w.sacCd <= 0 && w.nE > 25) { v.nud2 = 1; c.b2.classList.add('nudge'); setTimeout(() => c.b2.classList.remove('nudge'), 5000); }
    if ((v.ot = (v.ot || 0) - dt) <= 0) { v.ot = 0.1; let on = false; const W = innerWidth, H = innerHeight, p = this.p; for (let i = 0; i < w.zAlive.length && !on; i++) if (w.zAlive[i]) { R.cam.toScreen(w.zX[i] + w.zR[i], 0, w.zZ[i], W, H, p); const ex = p.x; R.cam.toScreen(w.zX[i], 0, w.zZ[i], W, H, p); if (p.z > 1) continue; const r = Math.abs(ex - p.x), dx = Math.max(0, W - 214 - p.x), dy = Math.max(0, H - 130 - p.y); on = p.x - r < W && p.y - r < H && dx * dx + dy * dy < r * r; } if (on !== v.over) { v.over = on; c.b1.parentNode.classList.toggle('over', on); } } // 警示圈跑到按鈕底下時，鈕底變透明，只留字和圈
    this.hints(w, R); { const g = (R.ink || 0) > 0.12; if (g !== v.gone) { v.gone = g; this.el.hud.classList.toggle('gone', g); } if (!!R.flip !== v.fl) { v.fl = !!R.flip; this.el.hud.classList.toggle('inkt', v.fl); } }
    c.b1.parentNode.parentNode.classList.toggle('dim', w.phase === PH.CLEAR || w.phase === PH.DEAD || w.hyT > 0 && w.hyT < HY_OUT);
  }
  // 畫面外的危險：Boss 或正在蓄勢的大招在畫面外時，邊上浮出紅墨箭頭指過去
  hints(w, R) {
    const W = innerWidth, H = innerHeight, L = this.hl || (this.hl = [{}, {}, {}]), p = this.p; let n = 0;
    const add = (x, z, big) => { if (n >= 3) return; R.cam.toScreen(x, 0.4, z, W, H, p); if (p.z > 1 || p.x > -8 && p.x < W + 8 && p.y > -8 && p.y < H + 8) return; const o = L[n++]; o.x = p.x; o.y = p.y; o.big = big; };
    if (w.phase !== PH.CLEAR && w.hyT <= 0) { if (w.bossOn && w.alive[300]) add(w.x[300], w.z[300], 1); for (let i = 0; i < w.zAlive.length && n < 3; i++) if (w.zAlive[i] && Math.hypot(w.zX[i] - w.sx, w.zZ[i] - w.sz) < w.zR[i] + 13) add(w.zX[i], w.zZ[i], 0); }
    for (let i = 0; i < 3; i++) { const e = this.el.hints[i], on = i < n; if (e.on !== on) { e.on = on; e.classList.toggle('on', on); } if (!on) continue; const o = L[i], cx = W / 2, cy = H / 2, dx = o.x - cx, dy = o.y - cy, mx = W / 2 - 34, my = H / 2 - 76, k = Math.min(mx / Math.max(1, Math.abs(dx)), my / Math.max(1, Math.abs(dy))); e.classList.toggle('big', !!o.big); e.style.transform = `translate(${(cx + dx * k).toFixed(1)}px,${(cy + dy * k).toFixed(1)}px) rotate(${(Math.atan2(dx, -dy) * 57.296).toFixed(1)}deg)`; }
  }
  event(t, a, b, c) { if (t === T.STAGE) { const s = waves.stages[a]; this.word(s.name, ['第一夜', '第二夜', '第三夜'][a]); } else if (t === T.BOSSIN) { const b2 = enemies.bosses[c]; this.word(b2.name, b2.title, BIN[c]); } else if (t === T.FULL) this.word('百鬼', '滿一百'); else if (t === T.HY) this.word('夜行', '百鬼'); }
}
