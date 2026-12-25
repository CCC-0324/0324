// 沉鐘｜啟動；重新發佈時保留潛者的位置與時間
{
  const W = window.W, hot = window.claude && window.claude.hot;
  try { hot && hot.snapshot && hot.snapshot(() => ({ p: W.me.p.toArray(), yaw: W.me.yaw, pitch: W.me.pitch, walk: W.me.walk, tau: W.time.tau, body: W.time.body, rim: W.time.rimSpent, in: !!W.started })); } catch (e) { }
  const go = d => { W.saved = d && d.p ? d : null; W.boot(); };
  if (hot && hot.ready) hot.ready(go); else go(hot && hot.data);
}
