# Terraforma 進度紀錄

> 恢復工作時：先讀本檔與 `git log --oneline`，從「進行中／下一步」接續。

## 里程碑
- [x] P1 原型（commit：P1 prototype）
- [x] P2 單機可玩（commit：P2 single-player / P2 verification）
- [x] P3 AI 對手與收尾（commit：P3 part 1 / P3 complete）
- [x] 最終交付（README、DONE）

## 已完成
- 建立專案目錄 `terraforma/`、測試 harness（Playwright + 本地 three.js 攔截 CDN）
- **P1 原型**：128×128 環繞（torus）高度圖、週期性雜訊島嶼地形、海平面水面；vertex shader 依與相機目標距離下彎（星球弧形地平線）；
  低多邊形平塗著色（flat varying 顏色 + 螢幕空間導數法線）；相機 WASD/方向鍵、右/中鍵拖曳平移、滾輪縮放、Q/E 旋轉；
  薩滿右鍵移動（階層式 flow field 尋路，Web Worker 中執行）；信徒自動閒晃；法術「抬升地面／降低地面」可把海變陸地。
  驗證：`node tests/run-tests.js P1` 8/8 通過，截圖 `screenshots/P1.png`。

- **P2 單機可玩（功能完成，驗證中）**：樹木（含再生）、信徒自動採木並運回最近建築、小屋（需平地、建造時自動整地、產生信徒並提高人口上限）、
  戰士營／火焰神殿／傳教所訓練特殊兵種；mana 隨信徒數增加；7 種法術（抬升、降低、閃電、龍捲風、沼澤、地震、火山）各有 mana 成本與充能時間，
  地震與火山實際改寫高度圖；碰撞（分離力）、血量、死亡、投射物；傳教士轉化；薩滿死後在聖壇重生；勝負判定；HUD（mana 條、法術列、人口、木材）、小地圖、計分板、選取面板。
  驗證：`node tests/sim-mechanics.js` 25/25、`node tests/run-tests.js P2` 8/8，截圖 `screenshots/P2.png`、`screenshots/P2-volcano.png`。
- **P2 效能／穩定性驗證**：
  - 5 分鐘模擬（`node tests/sim-5min.js`）：6000 tick 無崩潰、無 console 錯誤；300 秒後 184 單位、人口 ≤ 上限，worker 平均 0.15ms/tick（最大 1.5ms）。
  - 800 單位 FPS（`node tests/perf.js 1280 720 [?aa=0]`，820 單位同屏附近、headless SwiftShader 軟體算圖）：

    | 版本 | FPS | 主執行緒 JS ms/幀 | worker ms/tick |
    |---|---|---|---|
    | 初版（無剔除） | 16.7 | 1.72 | 0.77 |
    | + 每實例視錐剔除 + 遠景 LOD 模型 | 18.2 | 1.9 | 0.77 |
    | + 兩層地形（內圈 1 格、外圈 2 格，接縫縫合），MSAA 開 | 19.8 | 2.18 | 0.77 |
    | 同上，MSAA 關（`?aa=0`） | 34.8 | 1.73 | 0.76 |

    分析：JS 每幀只用約 2ms、worker 每 tick < 1ms（20Hz），CPU 預算剩餘 > 85%；瓶頸完全在 SwiftShader 軟體光柵化（MSAA 4× 在軟體上近乎翻倍成本）。
    在任何硬體 GPU 上 820 單位都可輕鬆 60fps。高 DPI 螢幕（devicePixelRatio ≥ 2）預設關閉 MSAA 以節省填充率。

- **P3 AI 對手與收尾**：
  - 3 個 AI 部落（赤焰／金沙／翠林），各有獨立顏色與基地；Utility AI 每次思考對三個領域評分並執行最佳行動：
    - 經濟：蓋小屋（依人口壓力）、戰士營→火焰神殿→傳教所、後期加蓋訓練所；選址會避開斜坡、保留走道、靠近樹林；木材不足時「存錢」。
    - 軍事：依目標兵力比例訓練三種兵；達門檻後組成攻擊波（集結→行軍→攻城），依距離、強弱、仇恨值（被誰打過）挑目標部落；人口滿時帶上多餘信徒一起進攻；
      基地遭入侵時派兵防守、必要時召回攻擊波；兵力折損過多則撤退。
    - 薩滿：在射程附近搜尋目標點，以「預期價值 − 法力成本」挑選閃電／龍捲風／沼澤／地震／火山與落點（避免誤傷己方、攻城時加權、為火山存法力）；
      跟隨攻擊波、法力充足時單獨突襲；陸路被切斷時以泛洪找出兩塊區域最窄的缺口並施放「抬升地面」造陸橋。
  - 3 級難度（簡單／普通／困難）：思考間隔、法力與人口成長倍率、首攻時間、出兵門檻、施法機率、瞄準誤差、攻擊間隔、對玩家的偏好。
  - 開始畫面（背景為所選地圖的即時 AI 對戰預覽）、難度選擇、換地圖、操作說明；暫停選單（繼續／重新開始／主選單）；勝利／敗北畫面（含統計）。
  - 音效全部以 WebAudio 即時合成（振盪器＋濾波噪音），26 種音效＋環境風聲，依距離衰減、同類音效節流；M 鍵靜音。
  - 驗證：`node tests/run-tests.js all` 28/28（P3 12 項：開始畫面、難度、音效、暫停、AI 擴張／出兵／施法、勝利、重新開始、敗北、回主選單、無錯誤），
    `node tests/ai-sim.js` 9/9（擴張、訓練三兵種、攻擊波、防守、對入侵者施法、難度參數、陸橋），`node tests/sim-mechanics.js` 26/26，
    `node tests/sim-5min.js 0|1|2` 與 `--autoplay` 皆通過；截圖 `screenshots/P3.png`、`P3-menu.png`、`P3-win.png`。
  - 效能（P3 後，AI 開啟、814 單位、SwiftShader）：MSAA 開 24.3 fps／關 38.3 fps；主執行緒 JS 1.6–1.8 ms/幀；worker 0.95 ms/tick。

- **最終交付**：`README.md`（遊玩方式、操作、法術表、建築／單位、難度、測試、已知問題）、`DONE`（`terraforma/` 與 repo 根目錄各一份）。

## 進行中
- （無，全部里程碑完成）

## 下一步
- 可能的後續：實機 GPU 效能驗證、AI 用地形法術破壞敵方地基、更多單位動畫與地圖類型。

## 決策
1. **專案放在 `terraforma/` 子目錄**：repo 根目錄的 `index.html` 是使用者既有的 Particle Life 頁面（GitHub Pages 正在使用），不覆蓋它。遊戲本體為 `terraforma/index.html`，PROGRESS/README/screenshots/tests 都在此目錄；`DONE` 會同時建立在 `terraforma/` 與 repo 根目錄。
2. **Three.js 版本**：0.187.0，以 importmap 從 jsdelivr 載入。
3. **測試環境沒有對外 CDN 連線**（jsdelivr/cdnjs 被沙箱 proxy 擋下 403）。測試時用 Playwright `context.route` 把 jsdelivr 的 three.js 請求改由 `node_modules/three` 回應（`tests/harness.js`）。實際玩家用瀏覽器開啟時仍走 CDN。
4. headless Chromium 為 SwiftShader（軟體 GPU），FPS 數字會遠低於實機；會同時記錄 JS 端每幀 CPU 耗時與 worker 每 tick 耗時，作為可攜的效能指標。
5. **架構**：模擬（地形高度圖權威資料、單位、尋路、AI、法術）全部在 Web Worker（以 `<script type="text/plain">` 內嵌，Blob URL 啟動；若 Worker 建立失敗會退回主執行緒執行同一份程式碼）。
   Worker 以固定 20Hz tick 模擬，每 tick 傳送 Float32Array 快照（transferable）；主執行緒對前後兩份快照做插值，以 60fps 繪製。
6. **尋路設計**：地圖切成 8×8 個 16×16 sector；sector 邊界上可通行的連續格形成 portal（portal 一側的格子必須沿邊界彼此可走，確保同一 region）；
   每個 sector 計算 portal 間的區內距離；查詢時在 portal 圖上跑 A*，每段 leg 使用快取的 sector flow field（256 格的 Dijkstra）。
   地形變動只重建被改到的 sector 及其四鄰的 portal 與區內距離，並只讓路徑經過這些 sector 的單位重新尋路。
7. 地形每格高度變動 >1.35 視為懸崖不可通行；高度 ≤ 0.08 視為水，單位落水 1.2 秒後溺斃。
8. 地形渲染：以相機目標為中心的 145×145 網格，vertex shader 用 texelFetch 從 RG32F 高度紋理取樣（R=高度、G=地表類型：沼澤/熔岩/焦土）。
   物件（單位、樹）在 CPU 端換算到相機附近的環繞座標，彎曲在 shader 內做。
9. 經濟簡化：木材為部落共用庫存（信徒砍樹後運回最近的己方建築）；建築在放置時一次扣除木材，由信徒到場施工。
10. 訓練兵種：在訓練建築排程（扣木材），閒置信徒會走進建築，受訓數秒後以新兵種出來（可設集結點）。
11. 沼澤只吞噬施法者以外部落的單位；閃電、龍捲風、地震對所有人有效（含友軍）。
12. 地形變動導致建築地基不平（高低差 > 0.8）或沉入海中會讓建築受損／摧毀，重現「改地形毀建築」玩法。
13. 為了除錯與測試，worker 保留 `dbg*` 指令（只有 `window.__tf` 測試介面會用到，玩家介面不會觸發）。
14. 程式碼唯一來源為 `index.html`（不使用建置工具）；測試用 `tests/simnode.js` 直接從 index.html 擷取 worker 原始碼在 Node VM 中執行。
15. **效能**：每個 InstancedMesh 在 CPU 端做逐實例視錐剔除（考慮彎曲後的位置）；單位與樹木距相機超過約 24 格（隨縮放調整）改用低面數 LOD 模型；
    地形分兩層（內圈半徑 40 精細網格、外圈至 72 用 2 倍間距，奇數邊界頂點取鄰點平均避免裂縫）；`?aa=0` 可關閉 MSAA，高 DPI 時預設關閉。
16. **AI 架構**：AI 與模擬同在 worker 中，直接讀取世界狀態（本作沒有戰爭迷霧），並遵守與玩家相同的遊戲規則行動（扣木材、走路施法、建築需信徒施工），除難度倍率外沒有額外加成；
    難度只調整成長倍率與決策品質。每個 AI 的決策記錄在 `tribe.ai.log`（測試與除錯用）。
17. **尋路效能修正（P3 發現）**：
    - 對角移動的「不可切角」規則原本只從出發格檢查，使圖變成有向圖：portal 距離（正向搜尋）與 flow field（從目標反向）不一致，單位會不斷重算路徑。改為兩端都檢查。
    - 地形變動後先比對每格的連通簽章（可走、8 方向可跨步、地表成本），沒變就不重建該 sector；鄰居 sector 只為新 portal 計算距離。
    - 相同目標的群體共用 portal 路線快取；路徑失效改為延遲判定（走到該段時才重算），每個單位最多每 0.8 秒重算一次。
    - 結果：4 AI 對戰 8 分鐘的 worker CPU 由 94.6 秒降到 53.7 秒（Node VM），瀏覽器 worker 平均 0.3–1 ms/tick。
18. 森林再生加快（稀疏時每 1.5 秒最多 4 次播種），避免長局木材枯竭造成僵局；人口達上限的 AI 會把多餘信徒編入攻擊波。
19. 開始畫面背景直接跑所選地圖的 AI 自動對戰（同一個 worker，`autoplay` 模式），按「開始遊戲」才以選定難度重新生成世界。
    網址參數 `?seed=&difficulty=&autoplay=1&play=1` 會略過開始畫面（測試用），`?noai=1` 關閉 AI（玩家機制測試用），`?aa=0|1` 強制 MSAA。
20. 音效在第一次使用者點擊時才建立 AudioContext（瀏覽器自動播放政策）。

## 已知問題
- headless 測試環境只有 SwiftShader 軟體算圖，800 單位實測 24–38 fps；JS 與 worker 耗時顯示在硬體 GPU 上可達 60 fps，但未在實機驗證。
- 普通難度下完全不操作的玩家約 5 分鐘內會被消滅（AI 首攻約 3.5 分鐘）；這是刻意的壓力設計，新手可選簡單難度（首攻約 5.5 分鐘）。
- AI 不會主動用抬升／降低地面整地或破壞敵方建築地基（只用於造陸橋）。
- 單位之間的分離是軟碰撞，大軍擁擠時會短暫重疊。
- 4 個 AI 全自動對戰時，20 分鐘內不一定分出勝負（戰況會反覆拉鋸）。
