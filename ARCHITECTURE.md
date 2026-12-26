# 架構

單一 HTML 的 Three.js（WebGL2）遊戲。`npm run build` 把 `src/`、`data/`、`assets/` 打成 `dist/index.html`。

| 目錄 | 內容 |
| --- | --- |
| `src/sim` | 純邏輯，30 Hz 固定步，不得 import three，可在 Node 執行 |
| `src/render` | 畫面。只讀模擬狀態與事件，不回寫（唯一例外：4 階登場把周圍推開） |
| `src/core` | 主迴圈、輸入、存檔、標準鏡頭 |
| `src/ui`、`src/audio` | DOM 介面、WebAudio 合成 |
| `data` | 兵種、敵人、波次、升級 |
| `art` | Python 建模、貼圖、字型腳本，輸出到 `assets` |
| `tools` | 時鐘、打包、截圖、模擬、驗證 |

## 模擬（`src/sim`）
- `world.js`：所有陣列放在同一塊 `ArrayBuffer`（`LAYOUT`），純量列在 `SCALARS`。存檔＝複製這塊記憶體。加欄位就加在這兩張表。
- 單位索引：0–99 召喚物、100–299 敵人、300 Boss。`state` 見 `const.js` 的 `S`，`clip` 見 `C`（順序要和 `art/export.py` 的 `CLIPS` 一致）。
- 一步的順序：召喚師 → 空間格 → 指令 → 波次 → 召喚物 → 敵人 → Boss → 飛行物 → 警示區 → 分離 → 魂／轉化／合成 → 升級。
- 模擬用 `emit()` 寫進事件環（`evT`、`ev`），`render/director.js`、`audio`、`ui` 讀它做演出。
- 亂數只用 `w.rnd()`。畫面層可以用 `Math.random`，不影響結果。

## 模型格式（`assets/models.bin`）
整包 deflate。解開後：u32 標頭長度、JSON、資料。每個模型有靜態區（UV、顏色＋自發光、AO＋飄動＋區域＋高度）與索引。
- `vat`：小怪與召喚物。每格一列的位置（half float）與法線，逐列差分、位元組分平面後壓縮；`render/assets.js` 還原。
- `skin`：召喚師、Boss。骨頭、權重、各動作逐格旋轉／位移／縮放。
- `static`：場景物件。
- 重建：`.venv/bin/python art/build.py [名稱]`；貼圖：`art/atlas.py`、`art/fxtex.py`；字型：`art/font.py`（介面文字有新字時要重跑）。

## 一幀（`render/renderer.js`）
光照圖（256²，加法）→ 場景（MSAA、HDR）→ bloom → 合成。所有材質共用 `glsl.js` 的 `G` 與 `COMMON`：`light(xz)` 讀壓縮後的地面光，`fogMix` 處理霧。
半透明順序由 `renderOrder` 固定：地面 2、貼地圖形 5、粒子 20、光絲 22、數字 30、警示圈 40。
轉化用「燃燒線」：把頂點夾在某個高度，不用 `discard`。

## 網址參數
`?stress=1`、`?shot=S03`、`?seed=`、`?q=0..5`（鎖定畫質）、`?auto=1`（bot 自動玩）、`?fast=4`、`?debug=1`
