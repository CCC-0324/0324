# 架構

單一 HTML 的 Three.js（WebGL2）遊戲。`npm run build` 把 `src/`、`data/`、`assets/` 打成 `dist/index.html`，所有資源以 base64 內嵌，離線能開。

| 目錄 | 內容 |
| --- | --- |
| `src/sim` | 純邏輯，30 Hz 固定步，不得 import three，可在 Node 執行 |
| `src/render` | 畫面。只讀模擬狀態與事件，不回寫 |
| `src/core` | 主迴圈、輸入、存檔、標準鏡頭 |
| `src/ui`、`src/audio` | DOM 介面、WebAudio 合成 |
| `data` | 兵種、敵人、波次、升級 |
| `art` | Python 建模、貼圖、字型腳本，輸出到 `assets` |
| `tools` | 時鐘、打包、截圖、模擬、驗證 |

根目錄原有的 `index.html`、其他 HTML 與 PNG 不屬於這個專案，不要動。

## 模擬（`src/sim`）
- `world.js`：所有陣列放在同一塊 `ArrayBuffer`（`LAYOUT`），純量列在 `SCALARS`。存檔＝複製這塊記憶體。加欄位就加在這兩張表。
- 單位索引：0–99 召喚物、100–299 敵人、300 Boss。`state` 見 `const.js` 的 `S`，`clip` 見 `C`（順序要和 `art/export.py` 的 `CLIPS` 一致）。
- 一步的順序：召喚師 → 空間格 → 指令 → 波次 → 召喚物 → 敵人 → Boss → 飛行物 → 警示區 → 分離 → 魂／轉化／合成 → 升級。
- 模擬用 `emit()` 寫進事件環（`evT`、`ev`），`render/director.js`、`audio`、`ui` 讀它做演出。
- 亂數只用 `w.rnd()`。畫面層可以用 `Math.random`，不影響結果。
- `lookYaw`：最近一批敵人湧入的方向，待命的軍團前半看它、後半看背後。
- 四階登場的 2.4 秒內（`husT/husX/husZ`），陣裡的小怪放不出招，已經放的也取消；Boss 的招不受影響。
- 四階合成（`souls.js`）：落點離召喚師至少 3.4 m，在鏡頭這一側再遠一些；陣一展開就把 4.4 m 內的敵人往外推；落地後多站 0.55 秒面向鏡頭。

## 一幀（`render/renderer.js`）
1. `frame()`：召喚師位置由搖桿即時外推 → `Director` 讀事件生出特效 → 召喚師、Boss、百鬼夜行、場景更新 → 擾動場、光照圖收集 → 警示圈。
2. `draw()`：擾動場（`field.js`，霧被推開、水波、落葉掀動）→ 光照圖（`lightmap.js`，256² 加法，讀取時 `1-exp(-x)` 壓縮）→ 場景（HDR、MSAA）→ bloom → 合成（`post.js`，色調映射、分離色調、暗角、噪點、墨的換場 `uInk`、退色 `uDes` 一次做完）。

所有材質共用 `glsl.js` 的 `G`（全域 uniform）與 `COMMON`：`light(xz)` 讀地面光，`lampLight` 是杖頭燈，`fogMix` 處理霧，`field(xz)` 讀擾動。
半透明順序由 `renderOrder` 固定：地面 0–2、貼地圖形 5、粒子 20、光絲 22、數字 30、警示圈 40。
轉化用「燃燒線」：把頂點夾在某個高度，不用 `discard`。

### 鏡頭（`camera.js`）
- 玩家視野：`Cam.view` 是目標倍率、`vw` 是平滑後的值，`span = base × vw`。只影響畫面；模擬用的是 `w.span`。輸入在 `input.js`（兩指、滾輪、按鍵）→ `game.view()` → 存進設定。
- 滿員線：`w.sacD` 是獻祭後暫時降低的額度，`souls.js` 用 `100 - sacD` 判斷要補兵還是合成；參數在 `data/units.json` 的 `sac`。
- 名額：`souls.js` 的 `quota(w, 階)`。二、三階固定，四階是 `4 + w.hyN`，上限 `goldMax`（8）。`w.quotaT` 是名額第一次全滿的時刻，之後每次擊倒都直接加 `w.gauge`，和補兵、合成同時進行。介面的名額與暫停畫面的升階圖（`ui.js` 的 `rule()`）讀同一個函式。
- 第三關的難度：`data/enemies.json` 的 `stageHp`（小兵血量倍率）、`stageSummonerDmg`、最終頭目的血量與攻擊。
- 俯角 52°、FOV 32°，投影矩陣另加 0.34 的傾斜（`shear`）：角色看起來約 42°，地面不變。`uCam` 已含傾斜，算遮擋時不要再扣一次。
- `aim()` Boss 戰焦點偏移；`push()`／`punch()` 是彈簧式的位移與縮放；`shake()` 只留給持續震動；`cl` 是換場與倒下時的推近比例。
- 停格 `Director.stop` 只用在 Boss 倒下與百鬼夜行（規格規定），其他打擊感用 `push`、`punch`、慢動作。

### 光
- 物件月光影子每關開場烘一張（`Stage.shadow` → `tShd`、`uMapS`），地面與角色都用 `moonVis(world)` 取樣；`cloudSh()` 是移動的雲影。
- 光照圖的 alpha 是單位的接觸陰影。`uEnv` 交戰時把場景壓暗；`uHc` 軍團越滿，我方整體越往後退；`uHero` 讓召喚師不吃這兩個規則。
- 高物件後面有單位時變網點透明（`uSee`，圓洞）。

### 演出時間軸
- 事件由 `Director.on()` 觸發一次性特效；需要逐拍的放在 `entrance()`（Boss 登場，落定時間在 `BIN`）、`parade()`（百鬼夜行，時間在 `const.js` 的 `HY_SW`）、`rush()`（衝鋒）。
- `Director.sfx(t,…)` 同時送給聲音與介面。t 小於 99 是模擬事件；99 點亮石燈、100 地鳴、101 Boss 落定、102 光河掃過燈，只給聲音用。
- 過關：`waves.js` 的 `CLEAR_SWAP` 換場景，`Renderer.inkOf()` 算墨的比例；新關卡的地面還沒解完就先蓋著墨。
- 換場的墨有兩份：場景與敵人在 `fogMix` 裡被 `uInkW` 淹掉，軍團、召喚師與燈不淹（`gInk`），所以看得到隊伍走過去；合成那道的 `uInk` 只用在開場與載入。
- 截圖工具跳過的影格不能算進環形緩衝的壽命，用 `HOLD`。

### Boss 著色器
`gDry` 是乾筆程度（1 = 沒有溼亮高光），Boss 用 .85。身體擋到地上的警示圈時，順著視線算出背後的地面點，透出暗紅。`foe.js` 的 `Src.sub()` 從 `units.js` 的 `FRAG` 改字串做出 `BIG`、`BELLY`；目標字串不存在會直接丟錯。改 `FRAG` 後要看 Boss 還在不在。Boss 的皴擦主要烘在貼圖裡（`art/mats.py` 的 `cun()`，沿模型座標畫）；即時筆觸 `uBk` 只留一點，因為貼圖座標會讓筆觸在瓦片上變成方塊。

| 檔案 | 內容 |
| --- | --- |
| `units.js` | 召喚物與敵人的 instanced 批次；共用的單位 shader（`FRAG`） |
| `skin.js` | 骨架模型：動作逐格取樣、階層矩陣、GPU 蒙皮。`uFx.y=1` 時每個頂點只跟第一根骨頭（Boss 崩解） |
| `hero.js` | 召喚師：斗篷、圍巾、燈的擺動模擬 |
| `foe.js` | Boss：動作切換、面具脫落、肚裡的光（`BELLY`）、分段崩解 |
| `baked.js` | 烘焙貼圖載入、`bakedShade`、三個 Boss 共用貼圖（`BossTex`）、RG8 貼圖 |
| `fx.js` | 粒子、貼花、光絲、警示圈、傷害數字，全是固定容量環形緩衝 |
| `bolts.js`、`hyakki.js` | 飛行物；百鬼夜行光河 |
| `scene.js`、`layout.js` | 三個場景的地面 shader、物件合批、石燈、落葉；`layout.js` 是擺放表 |
| `parade.js` | 開始與結算的低角度行進畫面、天空與月亮 |
| `camera.js`、`quality.js` | 鏡頭；依每幀時間升降畫質 |

繪圖環境被收回：`main.js` 的 `webglcontextrestored` → `R.restore(w)`。用 GPU 畫出來的貼圖（烘焙、RG8、地面）要在這裡重畫；新增這類貼圖時記得加進去。

### 墨與紙
- `uFlip`：停格時整個畫面換成墨稿。0 平常、1 大招、2 Boss 倒下。各材質在 shader 尾端自己處理，合成那一道不知道內容。
- 後製最後一道（`post.js` 的 `uPap`／`uPan`）：暗部收成幾階墨色、亮處外圍積墨線、紙纖維黏在地面上跟著鏡頭走。
- 貼地圖形（`art/fxtex.py`）用 `brushed/enso/stroke` 畫。線條類的格子（2、3、4、6、8、15）放大後會糊，`fx.js` 用紙紋重新咬邊。
- 字型（`art/font.py`）：標題用 Yuji Boku，缺的「吞、鄉」借「呑、郷」；數字與英文留給思源宋體（毛筆的 1 像 7）；內文用霞鶩文楷。介面出現新字要重跑。

### 敵人為什麼數得出隻數
`units.js` 的 `FRAG`：紅色只留在頭上（`uHd` = 頭的起點高度、終點高度、身體保留多少紅），身體是墨，頭頂一片骨色月光，輪廓依視角收成墨線；`vSd` 是每隻固定的亂數，決定深淺與偏色。`uHd.z ≥ .99`（自爆者與 Boss）不套這些規則。
- 站位：`combat.js` 的 `separate()` 讓敵人彼此隔 1.40 倍半徑，前後（z）再拉開三成五。斜俯視時後排的身體才不會被前排整個蓋住。
- 地面：`lightmap.js` 給每隻敵人一團灰白（`MIST`），`scene.js` 的 `crowd()` 在暗的地面把底色抬到霧藍。只動地面；把霧疊在身體上會變成灰白平片（第 42 輪輸 6 組）。
- 體型：`units.js` 頂點著色器把小鬼分成高瘦墨面、矮胖長角、一般款，用 `fract(vSd*9.13)` 選，和片段裡的墨面同一個數。
- 樹冠：`scene.js` 的 `uSee` 網點淡出，蓋到單位時幾乎全退。

### 留白：單位之間的那條空隙（`units.js` 的 `lift()`、`post.js` 的「留白」）
單位不透明，所以 HDR 畫面的透明度通道拿來存「比腳下地面高多少」：1 是地面與場景，敵人往下減、我方往上加，Boss 只寫兩成。後製比較自己的值和模糊後的值：
- 敵人身後的地面透出一圈淡墨白（紅圈內改成紅），我方身後壓一圈濃墨。只畫在比自己低的東西上，所以不會蓋到前面的單位。
- 泛光降採樣會一起傳透明度，升採樣只加顏色、保留透明度。用 `mat()` 建的半透明材質都不寫透明度；自己另建材質時要照做，不然會在畫面上留下方塊。
- 強度跟著 `uDim`；鏡頭低於 6 公尺（近看、過場）時關掉。
- 密群內部降到 42%，外緣保留。整體調弱試過，輸 6 組（第 48 輪）。

因為地面有淡霧與留白，敵人要靠「黑」站出來：角、肩背、輪廓都是墨，不加月光邊；`hz0` 用靜止高度 `vM.w` 抓角。以前地面暗的時候加過亮角尖，第 53 輪拿掉。

### 警示圈（`fx.js` 的 `Warnings`）
- 小兵的圈重疊時併成一團：`uN` 是鄰圈陣列，裡面的線不畫，填色照遠近分給各自的圈，並且封頂。
- 畫兩次：正常一次、被身體擋住的部分（`uGh`）只描外框，不把自己人染紅。主角的身體範圍再扣掉。
- 敵方的符陣一律用桔梗印（格 8），術士紅、退靈師紫；八卦（格 2）只給我方。

### 場景的生氣（`life.js`、`renderer.js`）
- `Flock` 月下鶴群、`Slabs` Boss 落地翻起的石板（`sink()`：警示圈壓過來就沉回去）；`uQk` 是震動由近到遠晃過物件的波。
- `units.live()` 是待命小動作。實例的 `iE.z = 側翻角 + 20 × 收翅階數（0–8）`。
- 著色器規則：平方用 `sq()`，不要對可能是負的數用 `pow`，在部分裝置上會變成 NaN 黑塊。

### 我方四個階級的剪影（`units.js` 頂點段）
一、二階共用小模型：一階壓矮加寬，二階抽高、尾巴拉長。三、四階用大模型。貼圖另外有 `gLod`：遠看、三四階讀較低的層級，紋理才不會碎。三階在片段段用月光方向收成亮、中、暗三塊；四階鋪金箔，各家族用 `uHd.z` 分開處理（2 狐、3 獅、4 塔、1 鴉與鈴女）。

### 敵人站位（`sim/combat.js`）
敵人彼此的間距隨離召喚師的距離變大：6.5 公尺內 1.40，11.5 公尺外 1.95。中間緊、外圈鬆，滿場 200 隻才數得出來，又不影響近身的壓力。

## 模型製程
雕塑（SDF）→ marching cubes → 減面 → xatlas 展 UV → 從距離場烘焙貼圖 → 綁骨頭 → 匯出。

| 檔案 | 內容 |
| --- | --- |
| `art/sculpt.py` | `Sculpt`：`ell curve box rev ext spiral` 等零件，參數 `op`（u 併入、s 挖掉）、`k`（融合半徑）、`mat`、`bone`、`flut`（飄動）、`disp`（位移）。`s.cur` 換層：不同層的網格不相連。`s.x` 是直接指定的薄片（布、符紙），`s.paint` 給薄片專用貼圖，`s.dens` 讓臉部多分到面數 |
| `art/mats.py` | 材質函式 `fn(P,N,ao,cav,t) → rgb, glow, gloss, h` |
| `art/spirits.py`、`foes.py`、`titans.py` | 召喚物、敵人、召喚師與 Boss 的外型 |
| `art/allies.py`、`enemies.py`、`heroes.py`、`moves.py`、`moves_ally.py` | 骨架與動作；小鬼有三種跑法（`walk`、`walk2`、`walk3`）；`tilt()` 讓俯視時臉看得到 |
| `art/ui.py` | 介面的筆刷、圓相、墨漬、印章、紙紋（`assets/u_*.webp` → CSS 變數 `--u-*`） |
| `art/props.py`、`ground.py`、`fxtex.py`、`atlas.py`、`font.py` | 場景物件、地面貼圖、特效貼圖、共用圖集、字型縮減（介面有新字要重跑） |
| `art/export.py`、`pack.py`、`lod.mjs`、`build.py` | 匯出、打包、遠距索引、總指令 |

重建：`.venv/bin/python art/build.py [名稱,名稱]`（名稱可省略＝只補缺的；一次呼叫就會平行跑，**不要同時開兩個**，會搶同一個 `models.bin`）。中間檔在 `.tmp/parts`。

### 模型格式（`assets/models.bin`）
整包 deflate。解開後：u32 標頭長度、JSON、資料。每個模型有靜態區（UV、顏色、AO＋飄動＋區域＋高度）與索引。
- `vat`（召喚物、敵人）：靜止頂點、權重、每格骨頭矩陣；`assets.js` 載入時展開成位置（RGBA16UI，省一半記憶體）與法線（RGBA8）兩張頂點貼圖，每格一列。
- `skin`（召喚師、Boss）：骨頭、權重、各動作逐格旋轉／位移／縮放。
- `static`：場景物件。
- `tx>0` 表示有烘焙貼圖 `assets/t_名稱.webp`：六格橫排（底色、法線 x、法線 y、遮蔽、發光、光滑）。載入時用 GPU 併成一張 2W×H 的 RGBA8。
- 光滑通道兼存材質類別：<.11 火焰、.12–.25 透光紙、≥.3 一般（換算後 >.72 當金屬）。

座標：Blender Z 朝上、模型面向 −Y；匯出成 (x, z, −y)，遊戲裡 yaw 0 面向 +z。

## 工具
| 指令 | 用途 |
| --- | --- |
| `npm run verify`（`-- --only sim,budget`） | 完整驗證；項目見檔頭 |
| `npm run shots -- S03,S07 --tag 名稱` | 標準鏡頭與總覽，輸出到 `.tmp/shots/名稱` |
| `node tools/turn.mjs 0:1 grunt:0` | 轉台（族:0 小型／1 大型，或模型名稱） |
| `node tools/view.mjs 名稱 "動作@秒,…" "角度,…" 視野 階` | 單一模型的動作近看 |
| `node tools/portraits.mjs` | 重拍三選一卡片圖（模型有改就要重拍） |
| `tools/oldbuild.sh 版本`、`tools/ab.py`、`tools/pair.py`、`tools/seqsheet.py` | 重建舊版、盲比拼圖（答案在 `.tmp/ab_key.json`，不給評審）、兩張並排、連續格拼成一張 |
| `node tools/err.mjs S06`、`tools/scene.mjs`、`tools/strip.mjs` | 只查錯誤、只看場景、密集連續格 |
| `node tools/build.mjs 輸出路徑` | 打包到別處，驗證進行中也能測新版（shots 用 `--html`，其他工具用環境變數 `HTML`） |
| `node tools/sim.mjs 20`、`tools/play.mjs`、`tools/audio.mjs` | 平衡模擬、瀏覽器自動玩、聲音檢查 |

## 網址參數
`?stress=1`（或 `#stress`）、`?shot=S03`、`?seed=`、`?q=0..5`（鎖定畫質）、`?auto=1`（bot 自動玩）、`?fast=4`、`?debug=1`

### 單位著色的幾個約定（第 55–58 輪）
- `gHu`＝（底色藍−紅）／亮度，在 `baked.js` 算。暖白的紙臉約 −0.75 到 −0.09，金箔小於 −1，石、鬃、袍大於 0。用它找臉，不用部位編號（編號是逐頂點多數決，臉上不準）。
- 主角在 HDR 透明度寫 `1+1.8×(俯視程度)`，`post.js` 看到比敵我都高的值就在身後畫一圈宣紙色；敵人離地高的部位自己描一道冷灰白細邊（`kr`）。
- 其他地面特效在警示圈內退到兩成（`Decals` 的 `warn`）。扇形與長條的紅底在燈下多壓一層墨，維持血紅。
- `uHp` 是主角的畫面位置，`offHero(世界座標)` 在主角身形內回傳 0。光絲（`Ribbons`）與彈道（`Bolts`）乘上它，經過主角時自動斷開，不會橫切背部。新的長條特效都要乘。
- 金塔（`uHd.z` 為 4）的瓦面用 `gHu` 偏藍相認，不只看部位編號：編號在三角形之間會內插，只看編號會出現黑三角。正面的鬼瓦紙面具用和金獅同一套暖色範圍相認。
- 場景物件（`Bake`）朝上的淺色大面在著色器裡加淡墨暈染與墨脈並壓暗；要保持乾淨的淺色物件，亮度請低於 0.10 或讓面不朝上。
- `art/build.py` 會把沒指定的模型從快取接回 `models.bin`。用 git 退回 `art/*.py` 之後，要把退回的那幾個模型也重建，否則包進去的還是舊的試作版。

### 第 59–68 輪加上的約定
- 小鬼有三種模型：`grunt`（鬼面）、`umbra`（破傘）、`oxhead`（牛頭）。數值與動作相同，`const.js` 的 `skin(spin)` 決定長相；屍體把長相存在 `cKind` 的高四位（規則只看低四位）。新增一種要改：`art/foes.py`、`art/enemies.py` 的 `ALL` 與 `HEAD`、`art/moves.py` 的 `ALL`、`art/lod.mjs` 的 `FOE`、`units.js` 的 `GRUNTS`。
- `uAr` 是軍團的中心、點亮半徑與大小比例：`env()` 用它把軍團腳下提亮、外圍壓暗。`uDimF` 是特效專用的壓暗，和場景的 `uDim` 分開，獻祭時場景先暗、特效照亮。
- 敵人的墨線由 `post.js` 的 `cw`（周圍敵人密度）控制：稀疏或在暗處才畫，密群不畫。
- `units.js` 的 `clear()` 讓單位在畫面上避開主角與大單位，只影響畫面；衝鋒撞飛的屍體 `fly` 也是，規則裡的位置不變。
- 衝鋒在非 Boss 戰會把軍團送往移動方向（`combat.js` 的 `fwd`），附近沒有目標才退回一般找敵。
- `npm run verify` 同時開兩個瀏覽器：一個跑畫面、存檔、觸控、預算，一個跑長時間遊玩。這段期間不要另外截圖，會讓計時項目失準。
