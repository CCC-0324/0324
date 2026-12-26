// 沉鐘｜聲音：全部即時合成。母鐘在緣上是 C0（16.35 Hz），每下一階升一個八度
{
  const W = window.W; let water, rain, evt = 0, step = 0, last = {}, inside = 0, A, master, wet, windG, windF, pads = [], on = false, _ = 0;
  // 鐘歌：十六拍，只用五聲，所以快一倍、慢一倍疊在一起仍然和諧
  const SONG = W.SONG = [0, null, 7, 9, null, 7, 4, null, 2, 4, null, 0, null, 2, -3, null];
  const nt = (q, k) => { const m = [0, 2, 4, 7, 9]; return 261.63 * Math.pow(2, m[(q.s = ((q.s || 0) * 7 + k + 3) % 97) % 5] / 12); };
  const VOICE = {
    folk: [22, (a, v, p, q) => { const n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) a.tone(nt(q, i) * (Math.random() < .3 ? .5 : 1), .05 * v, .26, 'triangle', i * .17, .25, p); }],
    loom: [70, (a, v, p) => { for (let i = 0; i < 4; i++) a.hit(i % 2 ? 1400 : 700, .5 * v, .06, i * .21, p); }], kite: [45, (a, v, p) => { for (let i = 0; i < 3; i++) a.hit(2100, .5 * v, .04, i * .16, p); }],
    whale: [900, (a, v, p) => { a.tone(98, .2 * v, 4.5, 'sine', 0, 1, p, 55); a.tone(147, .07 * v, 3.6, 'triangle', .5, 1, p, 82); }], raptor: [260, (a, v, p) => a.tone(1500, .035 * v, .5, 'triangle', 0, .9, p, 900)],
    jelly: [60, (a, v, p) => a.tone(1046 + 260 * Math.floor(Math.random() * 3), .03 * v, 1.4, 'sine', 0, 1, p)], harp: [40, (a, v, p, q) => a.tone(nt(q, 1) * .5, .08 * v, 2.4, 'triangle', 0, .9, p)], grave: [25, (a, v, p, q) => a.tone(nt(q, 2) * 4, .02 * v, 1.6, 'sine', 0, 1, p)],
    market: [40, (a, v, p, q) => { const up = Math.random() < .5; [0, 1, 2].forEach(i => a.tone(392 * Math.pow(2, [0, 2, 4][up ? i : 2 - i] / 12), .05 * v, .3, 'triangle', i * .2, .3, p)); }], 'h-rim': [30, (a, v, p) => { a.hit(1700, .6 * v, .05, 0, p); a.hit(1700, .4 * v, .05, .22, p); }], 'h-rain': [20, (a, v, p) => a.tone(900 + Math.random() * 900, .04 * v, .16, 'sine', 0, .8, p, 500)]
  };
  W.audio = {
    get on() { return on; },
    start() {
      if (A) { A.resume(); on = true; master.gain.setTargetAtTime(W.deep ? 0 : .8, A.currentTime, .4); return; }
      A = W.audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); on = true; master = A.createGain(); master.gain.value = 0; master.gain.setTargetAtTime(.8, A.currentTime, 1.2);
      const cmp = A.createDynamicsCompressor(); master.connect(cmp); cmp.connect(A.destination); W.audio.out = cmp;
      const n = A.sampleRate * 5, ir = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
      const cv = A.createConvolver(); cv.buffer = ir; wet = A.createGain(); wet.gain.value = .55; wet.connect(cv); cv.connect(master);
      const nb = A.createBuffer(1, A.sampleRate * 4, A.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .985 + (Math.random() * 2 - 1) * .15; d[i] = b; }
      const s = A.createBufferSource(); s.buffer = nb; s.loop = true; windF = A.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = .7; windG = A.createGain(); windG.gain.value = .1; s.connect(windF); windF.connect(windG); windG.connect(master); s.start(); W.audio.nb = nb;
      const ch = (type, f, q) => { const F = A.createBiquadFilter(), g = A.createGain(); F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F); F.connect(g); g.connect(master); return [F, g]; }; water = ch('bandpass', 620, .4); rain = ch('highpass', 2600, .3);
      for (let i = 0; i < 4; i++) { const o = A.createOscillator(), g = A.createGain(), f = A.createBiquadFilter(); o.type = i % 2 ? 'triangle' : 'sine'; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(master); g.connect(wet); o.start(); pads.push([o, g]); }
    },
    hush(v) { if (A && on) master.gain.setTargetAtTime(v ? 0 : .8, A.currentTime, .5); },
    stop() { if (A) { master.gain.setTargetAtTime(0, A.currentTime, .2); } on = false; },
    tone(f, v = .1, dur = 2, type = 'sine', when = 0, w = .6, pan = 0, f2 = 0) { if (!on || f > 17000 || f < 12) return; const t = A.currentTime + when, o = A.createOscillator(), g = A.createGain(), q = A.createGain(); o.type = type; o.frequency.value = f; if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); q.gain.value = w; o.connect(g); if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(master); } else g.connect(master); g.connect(q); q.connect(wet); o.start(t); o.stop(t + dur + .1); },
    bell(L, v = 1) {
      if (!on) return; const f = 16.352 * Math.pow(2, L), dur = W.clamp(26 * Math.pow(2, -L * .62), .5, 20), loud = v * .34 * Math.pow(.86, L);
      [[1, 1], [2, .55], [2.4, .32], [3, .26], [4.02, .2], [5.43, .13], [6.8, .08], [9.1, .05]].forEach(([r, a], i) => this.tone(f * r, loud * a * (f * r < 40 ? 1.5 : 1) * (f * r > 5000 ? .35 : 1), dur / (1 + i * .35), 'sine', 0, .5));
    },
    pluck(f, v) { this.tone(f, v, 2.6, 'triangle', 0, .9); this.tone(f * 2.01, v * .3, 1.2, 'sine', 0, .9); },
    // 短促的噪聲：腳步、織機、槌聲
    hit(f, v, dur, when = 0, pan = 0) { if (!on) return; const t = A.currentTime + when, s = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(), p = A.createStereoPanner ? A.createStereoPanner() : A.createGain(); if (p.pan) p.pan.value = pan; s.buffer = this.nb; F.type = 'bandpass'; F.frequency.value = f; F.Q.value = 1.4; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(F); F.connect(g); g.connect(p); p.connect(master); s.start(t, Math.random() * 3); s.stop(t + dur + .05); },
    // 每階用自己的樂器唱同一首歌
    sing(n, f, v) {
      const T = [['triangle', .5, 3, .3], ['triangle', 2.6, 2.01, .3], ['sine', 1.6, 2, .18], ['sine', 3, 4.1, .22], ['sawtooth', .9, 1.003, .5], ['sine', .7, 2.76, .4], ['sine', 3.4, 2.4, .3], ['sine', 5, 2.71, .16], ['triangle', 1.8, 5.4, .14], ['sine', 6, 2, .08]][n], k = n === 4 ? .3 : 1;
      this.tone(f, v * k, T[1], T[0], 0, .9); this.tone(f * T[2], v * T[3] * k, T[1] * .6, 'sine', 0, .9);
    },
    frame(L, speed, dt) {
      if (!on) return; const t = A.currentTime, P = W.me.p, i = W.clamp(Math.round(L), 0, 9), base = 65.41;
      const hall = (W.walls || []).find(q => Math.hypot(P.x - q.x, P.z - q.z) < q.r && P.y > q.y - 1 && P.y < q.y + q.h + 3); inside = hall ? 1 : 0; const open = inside ? .22 : 1;
      windF.frequency.setTargetAtTime(180 + 500 * Math.min(1, speed / 90) + 30 * L, t, .3); windG.gain.setTargetAtTime((.05 + .16 * Math.min(1, speed / 90) + (L < .5 ? .07 : 0)) * open, t, .3); wet.gain.setTargetAtTime(inside ? .22 : .55, t, .5);
      const rr = Math.hypot(P.x, P.z), gy = Math.max(0, P.y - W.groundAt(P.x, P.z, P.y)), wd = Math.max(0, W.riverD(rr, Math.atan2(P.z, P.x)) - W.riverW(rr)), hyp = Math.hypot(wd, gy);
      water[1].gain.setTargetAtTime(.5 * open / (1 + (hyp / 28) ** 2), t, .4); rain[1].gain.setTargetAtTime(.9 * (hall && i === 5 ? .5 : open) * Math.exp(-Math.abs(L - 5) * 2.2) * (W.rainK ?? 1), t, .6);
      const col = [9, 4, 2, 9, 2, 7, 2, 4, 9, 7][i]; pads.forEach(([o, g], k) => { o.frequency.setTargetAtTime(base * Math.pow(2, [0, 7, col + 12, 12][k] / 12), t, 1.4); g.gain.setTargetAtTime([.03, .022, .011, .013][k] * (.75 + .25 * Math.sin(t * .13 * (k + 1))), t, .8); });
      // 十階的卡農：每一階都用自己的時鐘唱同一首歌，你聽到的是它們相對於你的速度與音高
      if (W.time.warp < 3) for (let n = Math.max(0, i - 2); n <= Math.min(9, i + 2); n++) { const lt = W.time.tau * Math.pow(2, -n), k = Math.floor(lt / .62); if (last[n] === k) continue; const jump = last[n] === undefined || Math.abs(k - last[n]) > 12; last[n] = k; if (jump) continue; const m = SONG[k % SONG.length]; if (m == null) continue; const d = L - n; this.sing(n, 261.63 * Math.pow(2, m / 12 + d), .085 * Math.pow(.5, Math.abs(d))); }
      // 有位置的聲音
      if ((evt -= dt) < 0) { evt = .5 + Math.random() * .8; const near = []; for (const q of W.things) { const vo = VOICE[q.id] || (q.id.startsWith('folk') ? VOICE.folk : 0); if (!vo) continue; const p = typeof q.p === 'function' ? q.p() : q.p; if (!p) continue; const d = Math.hypot(p[0] - P.x, p[1] - P.y, p[2] - P.z); if (d < vo[0]) near.push([vo[1], (1 - d / vo[0]) ** 2, W.clamp(((p[0] - P.x) * Math.cos(W.me.yaw) - (p[2] - P.z) * Math.sin(W.me.yaw)) / (d + 1), -.85, .85), q]); } if (near.length) { const q = near[Math.floor(Math.random() * near.length)]; q[0](this, q[1], q[2], q[3]); } }
      if (W.me.walk && W.me.ground && speed > 1) { step += speed * dt; if (step > 2.3) { step = 0; const hard = W.groundAt(P.x, P.z, P.y) - W.H(P.x, P.z) > .1; this.hit(hard ? 900 : 380, hard ? .32 : .5, hard ? .07 : .13); } }
    }
  };
  // 交談時各階慣用的音
  W.modes = [[0, 3, 5, 7, 10], [0, 2, 4, 7, 9], [0, 2, 5, 7, 9], [0, 3, 5, 7, 8], [0, 2, 4, 6, 9], [0, 2, 3, 7, 9], [0, 1, 5, 7, 8], [0, 4, 5, 7, 11], [0, 3, 7, 8, 10], [0, 7, 12, 19]];
  // 理由
  window.addEventListener('DOMContentLoaded', () => {
    W.C('song', 'soc', '鐘歌', { from: ['octave', 'l-lang', 'bell'], what: '十階的人從早到晚都在哼的同一首歌。你聽到的音樂不是配樂，而是他們唱的。', why: ['每一階用自己的時鐘唱。上面那階傳到你耳中，快一倍、高八度；下面那階慢一倍、低八度。同一首歌因此自己變成一首多聲部的卡農。', '旋律只用五個音，是因為這五個音不管快慢怎麼疊都不刺耳。世世代代唱下來，會打架的音早就被淘汰了。', '你往下移動時，會聽見所有聲部一起慢慢升高：不是歌變了，是你變慢了。', '每一階用不同的樂器：上面聲音短、下面聲音長，因為時間越慢的人越捨得等一個音消失。'], fact: '文藝復興時期的「增值卡農」正是同一旋律以不同速度同時進行。', rej: '原本是隨機撥弦的環境音樂，好聽，但問它「為什麼是這個音」時答不出來。' });
    W.C('voices', 'law', '你會聽見的聲音', { from: ['octave', 'song'], what: '水、雨、人語、織機、縱鯨、腳步，各有位置和距離。', why: ['鐘民的語言以音名表意，所以遠處的人聲聽起來就像零碎的旋律。那是真的在講話，不是音效。', '走進廳堂，風和歌都退到牆外，因為厚牆就是為了安靜而砌的。', '市集叫賣若往上揚表示可以議價，往下降表示不二價。站在攤位旁邊就分得出來。'], fact: '', rej: '' });
  });
}
