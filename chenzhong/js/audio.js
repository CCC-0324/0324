// 沉鐘｜聲音：全部即時合成。母鐘在緣上是 C0（16.35 Hz），每下一階升一個八度
{
  const W = window.W; let A, master, wet, windG, windF, pads = [], on = false, nextNote = 0, mel = 0;
  W.audio = {
    get on() { return on; },
    start() {
      if (A) { A.resume(); on = true; master.gain.setTargetAtTime(.8, A.currentTime, .4); return; }
      A = new (window.AudioContext || window.webkitAudioContext)(); on = true; master = A.createGain(); master.gain.value = 0; master.gain.setTargetAtTime(.8, A.currentTime, 1.2);
      const cmp = A.createDynamicsCompressor(); master.connect(cmp); cmp.connect(A.destination);
      const n = A.sampleRate * 5, ir = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
      const cv = A.createConvolver(); cv.buffer = ir; wet = A.createGain(); wet.gain.value = .55; wet.connect(cv); cv.connect(master);
      const nb = A.createBuffer(1, A.sampleRate * 4, A.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .985 + (Math.random() * 2 - 1) * .15; d[i] = b; }
      const s = A.createBufferSource(); s.buffer = nb; s.loop = true; windF = A.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = .7; windG = A.createGain(); windG.gain.value = .1; s.connect(windF); windF.connect(windG); windG.connect(master); s.start();
      for (let i = 0; i < 4; i++) { const o = A.createOscillator(), g = A.createGain(), f = A.createBiquadFilter(); o.type = i % 2 ? 'triangle' : 'sine'; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(master); g.connect(wet); o.start(); pads.push([o, g]); }
    },
    stop() { if (A) { master.gain.setTargetAtTime(0, A.currentTime, .2); } on = false; },
    tone(f, v = .1, dur = 2, type = 'sine', when = 0, w = .6) { if (!on || f > 17000 || f < 12) return; const t = A.currentTime + when, o = A.createOscillator(), g = A.createGain(), q = A.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); q.gain.value = w; o.connect(g); g.connect(master); g.connect(q); q.connect(wet); o.start(t); o.stop(t + dur + .1); },
    bell(L, v = 1) {
      if (!on) return; const f = 16.352 * Math.pow(2, L), dur = W.clamp(26 * Math.pow(2, -L * .62), .5, 20), loud = v * .34 * Math.pow(.86, L);
      [[1, 1], [2, .55], [2.4, .32], [3, .26], [4.02, .2], [5.43, .13], [6.8, .08], [9.1, .05]].forEach(([r, a], i) => this.tone(f * r, loud * a * (f * r < 40 ? 1.5 : 1) * (f * r > 5000 ? .35 : 1), dur / (1 + i * .35), 'sine', 0, .5));
    },
    pluck(f, v) { this.tone(f, v, 2.6, 'triangle', 0, .9); this.tone(f * 2.01, v * .3, 1.2, 'sine', 0, .9); },
    frame(L, speed, dt) {
      if (!on) return; const t = A.currentTime; windF.frequency.setTargetAtTime(180 + 500 * Math.min(1, speed / 90) + 30 * L, t, .3); windG.gain.setTargetAtTime(.05 + .16 * Math.min(1, speed / 90) + (L < .5 ? .07 : 0), t, .3);
      const i = W.clamp(Math.round(L), 0, 9), C = W.modes[i], base = 65.41;
      pads.forEach(([o, g], k) => { o.frequency.setTargetAtTime(base * Math.pow(2, C[(k * 2) % C.length] / 12) * (k === 3 ? 2 : 1), t, 1.4); g.gain.setTargetAtTime([.05, .035, .03, .018][k] * (.75 + .25 * Math.sin(t * .13 * (k + 1))), t, .8); });
      nextNote -= dt; if (nextNote < 0) { nextNote = [.9, .45, .9, 1.8, .45, 2.7][Math.floor(Math.random() * 6)] * 1.3; if (Math.random() < .62) { mel = W.clamp(mel + Math.floor(Math.random() * 5) - 2, 0, C.length * 2 - 1); this.pluck(base * 4 * Math.pow(2, Math.floor(mel / C.length)) * Math.pow(2, C[mel % C.length] / 12), .035); } }
    }
  };
  // 每階的音階：語言與音樂只看「音名」，不看八度，所以全世界共用同一個主音
  W.modes = [[0, 3, 5, 7, 10], [0, 2, 4, 7, 9], [0, 2, 5, 7, 9], [0, 3, 5, 7, 8], [0, 2, 4, 6, 9], [0, 2, 3, 7, 9], [0, 1, 5, 7, 8], [0, 4, 5, 7, 11], [0, 3, 7, 8, 10], [0, 7, 12, 19]];
}
