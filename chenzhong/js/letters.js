// 沉鐘｜送信、孩子、鐘禮：讓規則落到某個人身上
{
  const W = window.W, Geo = W.Geo, C = Math.cos, S = Math.sin; W.builders = W.builders || [];
  // from → to；give：拿到信時說的話，take：送到時發生的事
  const L = [
    { f: 'h-rim', t: 'h-sleep', n: '寄給還在睡的哥哥', give: '「第三版飛起來了。你下去之前說，回來要看第二版。」他把信摺成風箏的樣子交給你。', gw: '寄往深處的信有個格式：先寫「我現在是誰」，再寫正事。因為信到的時候，寄信人已經變成另一個年紀的人。', take: '守眠人把信塞到枕頭底下。「他才睡了四十天。寫信的人，已經多過了十年。」', tw: '第 7 階一天是緣上 128 天，四十天就是十年。守眠人不叫醒他，因為約好的是「治好才醒」，不是「想念就醒」。' },
    { f: 'h-day', t: 'h-green', n: '一首改了一個音的歌', give: '她沒有寫字，只哼了七個音，要你記住。「他會知道我改了哪一個。」', gw: '名字是旋律，承諾也是旋律。改一個音，比寫一千個字清楚，而且到了哪一階都不會走樣。', take: '田人聽你哼完，愣了一下，笑得把碗打翻。「她把我名字的最後一個音，換成她的。這是求婚。」', tw: '婚約叫「同沉」，意思是兩人住在同一個高度，用同樣的速度變老。答應的人得搬家，所以求婚的那方要先改自己的歌。' },
    { f: 'h-green', t: 'h-lamp', n: '第十一席的那碗飯', give: '他把昨天沒人動的那碗飯裝進竹筒。「冷了沒關係，下面的人會熱。」', gw: '每十一席留一席給走得慢的人。那一席不是象徵，飯真的會送下去。', take: '拾燈人把飯分成七小碗，開動前先說：「種的人叫朵嵐，煮的人叫梭米。」', tw: '第 8 階過一天，第 2 階過六十四天。吃飯前念出上面那些人的名字，是因為他們老得比較快，謝要趁早。' },
    { f: 'h-mist', t: 'h-rain', n: '把洞縮小一格的申請', give: '「今年大旱，我們想把網上的洞補小一格，只補四十天。」師傅寫得很慢，像是希望自己寫不完。', gw: '收霧會讓下面的時間坡度變薄，做了就回不來。凡是不能反悔的事，都得先問過下面的人。', take: '全場比了手勢，大多是「可以」。最後，最年輕的那個人站起來，替第五個碗比了「不」。', tw: '第五個碗屬於還沒出生的人，由最年輕的人代管。只要這一票說不，不可逆的事就不能做。四十天的旱可以熬，坡度不會自己長回來。' },
    { f: 'h-rain', t: 'h-dust', n: '找一枚藍釦子', give: '她用手比了一個圓，又指指自己的領口。旁邊的人替她說：「她先生的，上個月掉進水裡。」', gw: '傘人不說「弄丟了」，他們說「掉下去了」。在這個世界，不見的東西通常只是還在往下。', take: '掃塵人頭也沒抬，從第三排拿下一個罐子倒了倒。藍釦子在掌心轉了一圈。「三天前到的。」', tw: '所有東西最後都會往下落，掃塵人因此兼管全淵的失物。他們不收費，只問一句：這是誰的？' },
    { f: 'h-dust', t: 'h-rim', n: '半個字', give: '館員遞來一片紙，上面只有一個「等」字，和半個被燒掉的字。「查了很久，是緣市的筆跡。該還了。」', gw: '往上走的信不寫名字，只寫「給住在那裡的人」。因為信到的時候，收信人多半已經不在，但那個地方還在。', take: '工坊裡最老的人看了很久。「是我曾祖母寫的。我們一直以為她要大家等她。」他指著那半個字：「原來是『別等』。」', tw: '塵落到第 6 階要很久，一來一回，緣上可能已經換了三代。遲到的真話仍然有用，這是字塵館存在的理由。' },
    { f: 'h-sleep', t: 'h-day', n: '還欠一堂課', give: '剛醒來的人還站不太穩。「我治好了。請幫我跟琴老師說，我還欠一堂課的學費。」', gw: '沉療醒來的第一件事，是由守眠人陪著列出「我還欠誰什麼」。先有債，人才知道自己仍然和世界相連。', take: '堂裡沒有人認得那個名字。一個孩子翻出舊帳，念道：「欠一堂。」老師點頭：「那是我師父的師父。還是一堂。」', tw: '債不下沉：利息照欠債人的時鐘算。他睡了一年，這裡過了六十四年，欠的仍是一堂課，不會變成一輩子。' },
    { f: 'h-lamp', t: 'h-mist', n: '一盞沒有名字的燈', give: '「這盞落下來的時候沒有名條。」她讓你看燈芯。「但繩子是手紡的。也許有人認得。」', gw: '名錄堂不收「無名」。查不到，就一直查。因為一個人被忘記，等於上面所有人都得再失去他一次。', take: '紡人把燈芯湊近眼前，數了數。「每十一股空一股。是我姊姊紡的。」她安靜了一下。「她叫芮嵐。請寫，她教我留洞。」', tw: '規矩變成習慣，習慣就會變成簽名。那個刻意留下的空格，最後成了唯一能認出她的東西。' }
  ];
  const last = { who: '初人', line: '「給第四批下來的你：八封信都到了，我們數過。上面的人說你很慢，下面的人說你很快。我們只想問，要不要留下來吃飯？」', why: '初人不替你評分。在一個人人時間都不同的世界裡，最大的禮貌就是問對方：你有沒有空，和我待在同一個時刻。' };
  let have = null, done = []; try { done = JSON.parse(localStorage.getItem('chenzhong.letters') || '[]').filter(i => i >= 0 && i < 8); } catch (e) { }
  const save = () => { try { localStorage.setItem('chenzhong.letters', JSON.stringify(done)); } catch (e) { } };
  let beam; const hall = id => W.halls.find(h => h.id === id);
  const act = h => {
    if (have && have.t === h.id) { const q = have; have = null; const i = L.indexOf(q); if (!done.includes(i)) done.push(i); save(); beam.visible = false; [0, 2, 4, 7].forEach((s, k) => W.audio.tone(523.25 * Math.pow(2, s / 12), .07, 1.8, 'triangle', k * .13)); W.tell(h.name, `送達　${done.length} / 8 封`, q.take, q.tw, done.length === 8 ? () => fin() : null, '打開最後一封', 'letters'); return 1; }
    const q = L.find(q => q.f === h.id), to = hall(q.t); if (!to) return 1;
    if (have && have !== q) { const a = hall(have.t); W.tell('信架', '你手上還有一封信', `「${have.n}」要送到第 ${a.n} 階的${a.name}。先把它送到吧。`, '一次只帶一封，是信使的規矩。兩封信擺在一起，人就會開始比較誰比較重要。', () => W.travel(a.view()), '帶我過去', 'letters'); return 1; }
    have = q; mark(to); W.tell(`${h.name}　信架`, `送往第 ${to.n} 階・${to.name}`, q.give, q.gw, () => { W.unsay(); W.travel(to.view()); }, '帶我過去', 'letters'); return 1;
  };
  const mark = to => { beam.position.set(...to.w3([-4.2, 60, 13.4])); beam.visible = true; };
  const fin = () => W.tell('一封沒有寄件階的信', '第 9 階　靜海', last.line, last.why, () => { W.unsay(); W.goLevel(9); }, '去第 9 階', 'letters');
  W.lettersDone = () => done.length;

  W.builders.push(['立起信架', scene => {
    const g = new Geo(); g.cyl(.1, .14, 2, 7, { at: [0, 1, 0], color: '6a4632' }); g.box(.9, .62, .5, { at: [0, 1.6, 0], color: 'b8603a' }); g.box(1.15, .09, .75, { at: [0, 1.96, 0], rot: [.16, 0, 0], color: 'e8a050' }); g.box(.56, .06, .04, { at: [0, 1.68, .27], color: '2a1410' }); for (const x of [-.2, .04, .24]) g.box(.2, .3, .02, { at: [x, 1.8, .24], rot: [0, 0, x], color: 'fff0d0', em: .3 }); g.ball(.15, { at: [0, 2.25, 0], color: 'ffb060', em: 4 });
    const geo = g.build(), mat = W.mat({ side: THREE.DoubleSide });
    for (const h of W.halls) { const p = h.w3([-4.2, 0, 13.4]); p[1] = W.H(p[0], p[2]) - .05; const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.y = h.ry; scene.add(m); W.things.push({ id: 'letters', verb: '信架', n: () => have && have.t === h.id ? '把信交出去' : '看看有沒有信要送', p: [p[0], p[1] + 1.6, p[2]], r: 1, far: 16, act: () => act(h) }); }
    beam = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 120, 10, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float y,k; void main(){ y=uv.y; vec4 m=modelViewMatrix*vec4(position,1.0); k=smoothstep(8.0,40.0,-m.z); m.x+=position.x*max(-m.z*.012-1.0,0.0); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying float y,k; void main(){ gl_FragColor=vec4(vec3(1.0,.55,.2)*(1.0-y)*mix(.12,.5,k),1.0); }' })); beam.visible = false; beam.renderOrder = 41; scene.add(beam);
  }]);
  W.C('letters', 'soc', '信架與信使的規矩', { from: ['l-economy', 'l-lang', 'hall'], what: '每座廳堂門外都有一個信架。任何路過的人都可以把信帶到另一階。', why: ['不同高度的人活在不同的速度裡，信是少數能讓兩種速度碰面的東西，所以送信被當成公共責任，不是一種職業。', '一次只能帶一封。', '往下的信寫「我現在是誰」，往上的信寫「給住在那裡的人」。格式不同，是因為時間對兩邊做的事不同。', '八封信剛好對應八條規則。我希望你不是讀到法律，而是親手把它交給某個人。'], fact: '', rej: '沒有做成計分或限時任務。在這個世界「快」並不是優點，催你趕路會跟主題相反。' });
  W.C('bellrite', 'soc', '鐘禮', { from: ['bell', 'l-faith'], what: '母鐘響時，停著的人會一起轉身，面向淵心。', why: ['鐘聲從淵心傳來，轉身是為了聽清楚，後來才成了禮。', '所有階的人在同一次鐘響裡轉向同一個點。這是全世界唯一同時發生的動作。', '走路的人不必停。規矩寫明「不要為了恭敬而遲到」，那是緣人爭取來的。'], fact: '', rej: '' });
  W.C('kids', 'folk', '孩子', { from: ['f-kin', 'l-family'], what: '各階都看得到比較矮小、頭冠還沒長成的人。', why: ['頭冠在成年前才定型，所以孩子的冠跟著身體等比例縮小，旁人一眼就能認出誰還在「選階」的年紀。', '孩子說的話和大人不同：大人解釋規則，孩子問規則為什麼存在。你檢查這個世界時，可以把他們當成同伴。'], fact: '', rej: '' });
  W.kidTalks = [
    ['為什麼不能把上面的時間分一點給下面？', 'field'], ['我數過了，你眨眼比我們慢。你是從下面來的嗎？', 'sink'], ['我長大要去第八階。這樣我就可以看到大家的燈掉下來，然後跟你們說它到了。', 'grave'], ['媽媽說我如果去下面玩一天，回來要叫弟弟「哥哥」。', 'l-age'], ['鐘是誰敲的？大人都說沒有人。可是沒有人是誰？', 'bell'],
    ['我可以摸你的頭嗎？你的冠沒有洞，那你怎麼聽？', 'f-body'], ['我們在玩「初人」。當初人的要一直不動，好無聊。', 'folk9'], ['彩虹為什麼是直的不是彎的？喔，你說崖壁喔。那是時間啦，不是彩虹。', 'octave'], ['第十一格為什麼要空？我覺得裡面有住人。', 'loom'], ['你可以幫我送信嗎？我還不會寫字，你哼這個就好。', 'letters']
  ];
}
