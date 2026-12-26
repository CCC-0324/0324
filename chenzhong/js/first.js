// 沉鐘｜第一次來的人：四句話，做到一件才說下一件；老訪客與正在做別的事的人不打擾
{
  const W = window.W, KEY = 'chenzhong.first', on = id => document.getElementById(id).classList.contains('on'), tap = () => W.q.mobile; let i = -1, wait = 0, from = null, tau = 0, n = 0; W.C('first', 'craft', '進場的引導', { from: ['journey', 'octave'], what: '四句提示，做到一件才出現下一件。', why: ['一開始只給一句，是因為新的世界裡已經有太多東西要看。', '順序是移動、詢問、下潛、回頭看時間。最後一件最重要：親眼看見緣上比你多過了多久，才算懂了這個世界。', '你先做到的事會直接跳過；導覽或對話進行時不插話。'], fact: '', rej: '沒有做強制教學關卡，因為探索的順序應該由你決定。' });
  let asked = 0; for (const f of ['tell', 'choose', 'card']) { const o = W[f]; if (o) W[f] = (...a) => { if (i >= 0) asked = 1; return o(...a); }; }
  const S = [
    [() => W.q.mobile ? '左下搖桿移動，拖曳畫面轉頭。先到處走走看。' : 'WASD 移動，拖曳轉頭。先到處走走看。', () => W.me.p.distanceTo(from) > 14],
    [() => tap() ? '把畫面中央對準東西或人，會出現按鈕，按下去就能問。' : '把畫面中央對準東西或人，出現提示時按 E，就能問。', () => asked],
    [() => tap() ? '點左邊階尺上的數字，往下潛一階。' : '點左邊階尺上的數字，或按住 C，往下潛一階。', () => W.levelOf(W.me.p.y) > .8 && !W.tripping()],
    [() => '看左下角：你只過了一會兒，緣上過得比你多。越往下，差得越遠。', () => W.time.tau - tau > 60]
  ];
  W.onEnter = () => { let d = null; try { d = localStorage.getItem(KEY); } catch (e) { } if (d || W.saved && W.saved.p) return; i = 0; from = W.me.p.clone(); wait = 1.2; };
  W.firstFrame = dt => {
    if (i < 0) return; if (W.deep || W.riding || on('say') || on('book') || W.tripping() && i !== 2) return;
    while (i < S.length && (n || i < 3) && S[i][1]()) { i++; n = 0; wait = 1.6; tau = W.time.tau; }
    if (i >= S.length) { if ((wait -= dt) > 0) return; W.toast('接下來隨你。想要有人同行，就打開「剖面圖」，去找朵芮。', 8); i = -1; try { localStorage.setItem(KEY, '1'); } catch (e) { } return; }
    if ((wait -= dt) <= 0 && !on('toast')) { if (n >= 3) { i++; n = 0; wait = 2; tau = W.time.tau; return; } W.toast(S[i][0](), 8); n++; wait = 24; }
  };
}
