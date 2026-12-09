# Terraforma 進度紀錄

> 恢復工作時：先讀本檔與 `git log --oneline`，從「進行中／下一步」接續。

## 里程碑
- [ ] P1 原型
- [ ] P2 單機可玩
- [ ] P3 AI 對手與收尾
- [ ] 最終交付（README、DONE）

## 已完成
- 建立專案目錄 `terraforma/`、測試 harness（Playwright + 本地 three.js 攔截 CDN）

## 進行中
- P1：撰寫 index.html（地形、弧形地平線、相機、薩滿、信徒、抬升/降低）

## 下一步
- P1 驗證（截圖、console 無錯誤）→ commit

## 決策
1. **專案放在 `terraforma/` 子目錄**：repo 根目錄的 `index.html` 是使用者既有的 Particle Life 頁面（GitHub Pages 正在使用），不覆蓋它。遊戲本體為 `terraforma/index.html`，PROGRESS/README/screenshots/tests 都在此目錄；`DONE` 會同時建立在 `terraforma/` 與 repo 根目錄。
2. **Three.js 版本**：0.187.0，以 importmap 從 jsdelivr 載入。
3. **測試環境沒有對外 CDN 連線**（jsdelivr/cdnjs 被沙箱 proxy 擋下 403）。測試時用 Playwright `context.route` 把 jsdelivr 的 three.js 請求改由 `node_modules/three` 回應（`tests/harness.js`）。實際玩家用瀏覽器開啟時仍走 CDN。
4. headless Chromium 為 SwiftShader（軟體 GPU），FPS 數字會遠低於實機；會同時記錄 JS 端每幀 CPU 耗時與 worker 每 tick 耗時，作為可攜的效能指標。

## 已知問題
- （尚無）
