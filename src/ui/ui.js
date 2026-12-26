// 介面：墨與紙。元件少、留白多；魂量不寫數字，看燈就好。
import upgrades from '../../data/upgrades.json';
import waves from '../../data/waves.json';
import enemies from '../../data/enemies.json';
import units from '../../data/units.json';
import { PH, MA, S, SAC_MIN, CHARGE_CD, SAC_CD, HY_T, HY_OUT, T } from '../sim/const.js';
const h = (t, c, s = '') => { const e = document.createElement(t); if (c) e.className = c; if (s) e.innerHTML = s; return e; };
const TC = ['#3FE0D0', '#3A8DFF', '#E6FBFF', '#FFC24A'], TN = ['一階', '二階', '三階', '四階'];
const disc = (fill, op) => `<path d="M50 3C73 1 97 21 97 49S78 98 50 97 2 77 3 50 27 5 50 3Z" fill="${fill}" opacity="${op}"/>`;
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export class UI {
  constructor(root) {
    this.root = root; const E = this.el = {}; this.c = {}; this.pics = [...Array(10)].map((_, i) => { const e = document.getElementById(`a-p${i >> 1}${i & 1}`); return e ? 'data:image/webp;base64,' + e.textContent.trim() : ''; }); // 族×2＋（0 小型、1 大型）
    E.hud = h('div', 'hud hide', `<div class="top"><div class="cnt"><b class="n">0</b><small>/ 100</small><div class="tiers">${TC.map(c => `<i style="color:${c}"><span></span></i>`).join('')}</div></div><div class="road"><i class="rl"></i><i class="rp"></i><svg class="rm"></svg></div><button class="pz" aria-label="暫停"></button></div>
      <div class="boss"><h3></h3><div><s></s><u></u></div><em></em></div>
      <div class="btns"><button class="bt b3 hide" aria-label="百鬼夜行"><svg viewBox="0 0 100 100">${disc('#14110F', .82)}<circle class="fl" cx="50" cy="50" r="46" fill="#FFC24A" opacity="0"/><circle class="arc" cx="50" cy="50" r="45" stroke="#FFC24A" pathLength="100"/></svg><span>百鬼\n夜行</span></button><button class="bt b2" aria-label="獻祭"><svg viewBox="0 0 100 100">${disc('#14110F', .78)}<circle class="arc" cx="50" cy="50" r="45" stroke="#3FE0D0" pathLength="100"/></svg><span>祭</span></button><button class="bt b1" aria-label="衝鋒"><svg viewBox="0 0 100 100">${disc('#14110F', .78)}<circle class="arc" cx="50" cy="50" r="45" stroke="#C9DAE8" pathLength="100"/></svg><span>衝</span></button></div><div class="hp"><i></i></div>`);
    E.stick = h('div', 'stick', '<i></i>'); E.ghost = h('div', 'ghost', '<i></i>'); E.word = h('div', 'word'); E.toast = h('div', 'toast'); E.dbg = h('pre', 'dbg hide');
    E.load = h('div', 'load', `<svg viewBox="0 0 120 170"><g class="g"><path d="M60 0V34" stroke="#EFE6D2" stroke-width="2.5"/><path d="M42 36H78L74 43H46Z" fill="#EFE6D2"/><path d="M46 43C22 60 22 104 46 122H74C98 104 98 60 74 43Z" fill="#14110F" stroke="#EFE6D2" stroke-width="2.5"/><path class="lf" d="M46 43C22 60 22 104 46 122H74C98 104 98 60 74 43Z" fill="#FF9A3D" style="clip-path:inset(100% 0 0 0);transition:clip-path .35s"/><path d="M32 66H88M28 83H92M32 100H88" stroke="#14110F" stroke-width="1.6" opacity=".7"/><path d="M45 122H75L72 129H48Z" fill="#EFE6D2"/><path d="M60 129V152M55 152H65" stroke="#EFE6D2" stroke-width="2.5"/></g></svg>`);
    root.append(E.hud, E.stick, E.ghost, E.word, E.toast, E.dbg, E.load);
    const q = s => E.hud.querySelector(s); Object.assign(this.c, { n: q('.cnt b'), t: [...E.hud.querySelectorAll('.tiers i')], rp: q('.rp'), rm: q('.rm'), hp: q('.hp'), hpi: q('.hp i'), boss: q('.boss'), bn: q('.boss h3'), bu: q('.boss u'), bs: q('.boss s'), be: q('.boss em'), b1: q('.b1'), b2: q('.b2'), b3: q('.b3') }); this.c.a1 = this.c.b1.querySelector('.arc'); this.c.a2 = this.c.b2.querySelector('.arc'); this.c.a3 = this.c.b3.querySelector('.arc'); this.c.f3 = this.c.b3.querySelector('.fl');
    this.v = { n: -1, t: [0, 0, 0, 0], road: -1, stage: -1, moved: 0, idle: 0 }; this.p = { x: 0, y: 0, z: 0 };
  }
  bindGame(g, input) {
    this.g = g; const b = (e, k) => { e.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); if (!input.enabled) return; input[k] = true; e.classList.add('dn'); e.classList.remove('nudge'); setTimeout(() => e.classList.remove('dn'), 130); }); }; b(this.c.b1, 'charge'); b(this.c.b2, 'sac'); b(this.c.b3, 'hy'); this.el.hud.querySelector('.pz').addEventListener('click', () => g.pause()); this.input = input;
  }
  loading(p) { const l = this.el.load.querySelector('.lf'); l.style.clipPath = `inset(${100 - p * 100}% 0 0 0)`; if (p >= 1) { setTimeout(() => this.el.load.classList.add('out'), 260); setTimeout(() => this.el.load.classList.add('hide'), 1400); } }
  fatal(e) { this.el.load.innerHTML = `<p style="padding:30px;text-align:center;line-height:1.8">這台裝置打不開遊戲<br><small>${String(e.message || e).slice(0, 160)}</small></p>`; this.el.load.classList.remove('hide', 'out'); }
  toast(s) { const t = this.el.toast; t.textContent = s; t.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => t.classList.remove('on'), 3800); }
  word(a, b, foe) { const e = this.el.word; e.className = 'word' + (foe ? ' foe' : ''); e.innerHTML = `<div><h2>${a}</h2><p>${b}</p></div>`; void e.offsetWidth; e.classList.add('on'); }
  over(cls, html) { this.close(); const e = this.ov = h('div', cls, html); this.root.append(e); return e; }
  close() { this.ov?.remove(); this.ov = null; }
  on(e, sel, fn) { e.querySelector(sel)?.addEventListener('click', ev => { ev.stopPropagation(); fn(ev); }); }
  show(m, w, g) {
    this.close(); this.el.hud.classList.toggle('hide', m !== 'play' && m !== 'pause'); this.el.ghost.classList.remove('on'); if (m !== 'play') this.el.word.classList.remove('on');
    if (m === 'title') { const sv = g?.saved?.(), st = g?.settings || {}; const e = this.over('title', `<h1>${[...'百鬼夜行'].map((c, i) => `<span style="animation-delay:${.15 + i * .16}s">${c}</span>`).join('')}</h1><div class="sub">提燈走進黑夜<br>倒下的都會跟上來</div><div class="opts"><button class="opt snd ${st.mute ? 'no' : ''}">聲音</button><button class="opt num ${st.num === false ? 'no' : ''}">數字</button></div><div class="go">${sv ? '<button class="pb start cont">接著走</button><button class="pb alt new">重新點燈</button>' : '<button class="pb start new">點燈</button>'}</div>`); this.on(e, '.cont', () => { g.unlock(); g.start(sv.now); g.setStage0?.(sv.stage0); }); this.on(e, '.new', () => { g.unlock(); g.start(); }); this.opts(e, g); }
    else if (m === 'pause') { const e = this.over('panel', `<h2>歇腳</h2><button class="pb res">繼續走</button><div class="row"><button class="pb alt snd">${g.settings.mute ? '開聲音' : '關聲音'}</button><button class="pb alt quit">回到開頭</button></div>`); this.on(e, '.res', () => g.resume()); this.on(e, '.quit', () => g.quit()); this.on(e, '.snd', ev => { g.setSettings({ mute: !g.settings.mute }); ev.target.textContent = g.settings.mute ? '開聲音' : '關聲音'; }); }
    else if (m === 'dead') { const e = this.over('panel', `<h2>燈熄了</h2><p>${waves.stages[w.stage].name}　擊倒 ${w.kills}　隊伍 ${w.nA}</p><button class="pb res">從這關再點燈</button><button class="pb alt quit">回到開頭</button>`); this.on(e, '.res', () => g.retry()); this.on(e, '.quit', () => g.go('title')); }
    else if (m === 'win') { const n = [0, 0, 0, 0]; for (let i = 0; i < MA; i++) if (w.alive[i]) n[w.tier[i] - 1]++; const e = this.over('panel end', `<div style="text-align:center"><h2>天亮了</h2><div class="stat"><div><b>${w.kills}</b><span>擊倒</span></div><div><b>${mmss(w.time)}</b><span>走了</span></div><div><b>${w.hyN}</b><span>百鬼夜行</span></div><div><b>${w.nA}</b><span>同行</span></div></div></div><div class="row"><button class="pb res">再走一夜</button><button class="pb alt quit">回到開頭</button></div>`); this.on(e, '.res', () => g.start()); this.on(e, '.quit', () => g.go('title')); }
    if (m === 'play') { this.v.stage = -1; this.v.moved = this.input?.touched ? 1 : 0; }
  }
  opts(e, g) { this.on(e, '.snd', ev => { g.unlock(); g.setSettings({ mute: !g.settings.mute }); ev.target.classList.toggle('no', !!g.settings.mute); }); this.on(e, '.num', ev => { g.setSettings({ num: g.settings.num === false }); ev.target.classList.toggle('no', g.settings.num === false); }); }
  choose(w, g) {
    const e = this.over('pick', `<h2>${w.upN === 1 ? '誰要跟上來' : '再點一盞'}</h2><div class="cards">${[0, 1, 2].map(i => { const u = upgrades.items[w.opts[i]]; if (!u) return ''; const pic = u.type === 'cmd' ? `<b>${u.name[0]}</b>` : `<img alt="" src="${this.pics?.[u.fam * 2 + (u.type === 'new' ? 0 : 1)] || ''}">`; return `<button class="card ${u.type}" data-i="${i}"><i></i><div><div class="pic">${pic}</div><div class="tx"><h3>${u.name}</h3><p>${u.desc}</p></div><em>${u.tag}</em></div></button>`; }).join('')}</div>`);
    const t0 = performance.now(); e.querySelectorAll('.card').forEach(c => c.addEventListener('click', () => { if (performance.now() - t0 < 420 || e.classList.contains('done')) return; e.classList.add('done'); c.classList.add('sel'); g.au?.ui?.('pick'); setTimeout(() => e.classList.add('out'), 330); setTimeout(() => g.pick(+c.dataset.i), 560); }));
  }
  road() { // 三關的路：石燈是關卡、紅點是 Boss
    let s = ''; for (let i = 0; i < 3; i++) { const x = (i + 1) / 3 * 100; s += `<path d="M0 -5L5 0L0 5L-5 0Z" style="transform:translate(calc(${x}% - 6px),50%)" fill="${this.v.stage > i ? '#EFE6D2' : '#C4243A'}"/>`; } this.c.rm.innerHTML = s;
  }
  hud(w, R, dt) {
    const c = this.c, v = this.v; if (w.nA !== v.n) { if (w.nA > v.n && v.n >= 0) { c.n.classList.add('pop'); clearTimeout(this.pt); this.pt = setTimeout(() => c.n.classList.remove('pop'), 120); } v.n = w.nA; c.n.textContent = w.nA; }
    this.k = (this.k || 0) + 1; if (this.k % 8 === 0) { const n = [0, 0, 0, 0]; for (let i = 0; i < MA; i++) if (w.alive[i]) n[w.tier[i] - 1]++; for (let i = 0; i < 4; i++) if (n[i] !== v.t[i]) { v.t[i] = n[i]; c.t[i].lastChild.textContent = n[i] || ''; c.t[i].classList.toggle('on', n[i] > 0); }
      if (v.stage !== w.stage) { v.stage = w.stage; this.road(); } const pr = Math.min(100, (w.stage + (w.phase === PH.BOSS ? 0.97 : w.phase === PH.CLEAR ? 1 : Math.min(1, w.stageT / waves.stageSpawn) * 0.96)) / 3 * 100); if (Math.abs(pr - v.road) > 0.2) { v.road = pr; c.rp.style.transform = `scaleX(${(pr / 100).toFixed(4)})`; } }
    const arc = (e, k) => e.setAttribute('stroke-dasharray', `${Math.max(0, Math.min(100, k * 100)).toFixed(1)} 100`); arc(c.a1, w.chargeT > 0 ? w.chargeT / 3 : 1 - Math.max(0, w.chargeCd) / CHARGE_CD); c.b1.classList.toggle('off', w.chargeCd > 0); const can = w.nA >= SAC_MIN; arc(c.a2, can ? 1 - Math.max(0, w.sacCd) / SAC_CD : w.nA / SAC_MIN * 0.98); c.b2.classList.toggle('off', w.sacCd > 0 || !can);
    const hy = w.gauge > 0 || w.hyT > 0 || w.quotaT > 0; c.b3.classList.toggle('hide', !hy); if (hy) { const k = w.hyT > 0 ? 1 - w.hyT / HY_T : w.gauge / units.gauge; arc(c.a3, k); const full = w.gauge >= units.gauge && w.hyT <= 0; c.b3.classList.toggle('full', full); c.f3.setAttribute('opacity', full ? 1 : 0); }
    // 血條只在受傷時貼著召喚師出現
    const o = R.cam.toScreen(R.rx, -0.35, R.rz + 0.3, innerWidth, innerHeight, this.p); c.hp.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px)`; const hk = w.shp / w.shpMax; c.hp.classList.toggle('on', hk < 0.985); c.hpi.style.transform = `scaleX(${hk.toFixed(3)})`;
    { const on = !!w.bossOn && w.phaseT > 1.6; c.boss.classList.toggle('on', on); this.el.hud.classList.toggle('bossing', on); } if (w.bossOn) { const b = enemies.bosses[w.bossKind], k = Math.max(0, w.hp[300] / w.maxhp[300]); if (v.bk !== w.bossKind) { v.bk = w.bossKind; c.bn.textContent = b.name; } c.bu.style.transform = c.bs.style.transform = `scaleX(${k.toFixed(3)})`; c.be.textContent = w.bellyN > 0 ? `肚子裡有 ${w.bellyN} 隻，打破它` : ''; }
    // 第一次玩：不用文字，浮出搖桿示範；敵人靠近時衝鋒鈕發光
    if (!v.moved && this.input) { v.idle += dt; this.el.ghost.classList.toggle('on', v.idle > 0.5 && !this.input.touched); if (this.input.touched) { v.moved = 1; this.el.ghost.classList.remove('on'); } } if (!v.nud && w.time > 9 && w.chargeCd <= 0 && w.nE > 8) { v.nud = 1; c.b1.classList.add('nudge'); setTimeout(() => c.b1.classList.remove('nudge'), 5000); } if (!v.nud2 && w.nA >= 60 && w.sacCd <= 0 && w.nE > 25) { v.nud2 = 1; c.b2.classList.add('nudge'); setTimeout(() => c.b2.classList.remove('nudge'), 5000); }
    c.b1.parentNode.parentNode.classList.toggle('dim', w.phase === PH.CLEAR || w.phase === PH.DEAD || w.hyT > 0 && w.hyT < HY_OUT);
  }
  event(t, a, b, c) { if (t === T.STAGE) { const s = waves.stages[a]; this.word(s.name, ['第一夜', '第二夜', '第三夜'][a]); } else if (t === T.BOSSIN) { const b2 = enemies.bosses[c]; this.word(b2.name, b2.title, true); } else if (t === T.FULL) this.word('百鬼', '滿一百'); else if (t === T.HY) this.word('夜行', '百鬼'); }
}
