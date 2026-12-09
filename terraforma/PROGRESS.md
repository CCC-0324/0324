# Terraforma 進度紀錄

> 恢復工作時：先讀本檔與 `git log --oneline`，從「進行中／下一步」接續。

## 里程碑
- [x] P1 原型（commit：P1 prototype）
- [ ] P2 單機可玩
- [ ] P3 AI 對手與收尾
- [ ] 最終交付（README、DONE）

## 已完成
- 建立專案目錄 `terraforma/`、測試 harness（Playwright + 本地 three.js 攔截 CDN）
- **P1 原型**：128×128 環繞（torus）高度圖、週期性雜訊島嶼地形、海平面水面；vertex shader 依與相機目標距離下彎（星球弧形地平線）；
  低多邊形平塗著色（flat varying 顏色 + 螢幕空間導數法線）；相機 WASD/方向鍵、右/中鍵拖曳平移、滾輪縮放、Q/E 旋轉；
  薩滿右鍵移動（階層式 flow field 尋路，Web Worker 中執行）；信徒自動閒晃；法術「抬升地面／降低地面」可把海變陸地。
  驗證：`node tests/run-tests.js P1` 8/8 通過，截圖 `screenshots/P1.png`。

## 進行中
- P2：經濟（樹木、採木、小屋、生產信徒）、mana、兵種、戰鬥、5 個攻擊法術、重生、勝負、HUD/小地圖

## 下一步
- P2 完成後驗證 → commit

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

## 已知問題
- （尚無）
