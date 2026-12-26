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

## 一幀（`render/renderer.js`）
1. `frame()`：召喚師位置由搖桿即時外推 → `Director` 讀事件生出特效 → 召喚師、Boss、百鬼夜行、場景更新 → 擾動場、光照圖收集 → 警示圈。
2. `draw()`：擾動場（`field.js`，霧被推開、水波、落葉掀動）→ 光照圖（`lightmap.js`，256² 加法，讀取時 `1-exp(-x)` 壓縮）→ 場景（HDR、MSAA）→ bloom → 合成（`post.js`，色調映射、分離色調、暗角、噪點一次做完）。

所有材質共用 `glsl.js` 的 `G`（全域 uniform）與 `COMMON`：`light(xz)` 讀地面光，`lampLight` 是杖頭燈，`fogMix` 處理霧，`field(xz)` 讀擾動。
半透明順序由 `renderOrder` 固定：地面 0–2、貼地圖形 5、粒子 20、光絲 22、數字 30、警示圈 40。
轉化用「燃燒線」：把頂點夾在某個高度，不用 `discard`。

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

## 模型製程
雕塑（SDF）→ marching cubes → 減面 → xatlas 展 UV → 從距離場烘焙貼圖 → 綁骨頭 → 匯出。

| 檔案 | 內容 |
| --- | --- |
| `art/sculpt.py` | `Sculpt`：`ell curve box rev ext spiral` 等零件，參數 `op`（u 併入、s 挖掉）、`k`（融合半徑）、`mat`、`bone`、`flut`（飄動）、`disp`（位移）。`s.cur` 換層：不同層的網格不相連。`s.x` 是直接指定的薄片（布、符紙），`s.paint` 給薄片專用貼圖，`s.dens` 讓臉部多分到面數 |
| `art/mats.py` | 材質函式 `fn(P,N,ao,cav,t) → rgb, glow, gloss, h` |
| `art/spirits.py`、`foes.py`、`titans.py` | 召喚物、敵人、召喚師與 Boss 的外型 |
| `art/allies.py`、`enemies.py`、`heroes.py` | 骨架與動作（外型已被上一列取代） |
| `art/props.py`、`ground.py`、`fxtex.py`、`atlas.py`、`font.py` | 場景物件、地面貼圖、特效貼圖、共用圖集、字型縮減（介面有新字要重跑） |
| `art/export.py`、`pack.py`、`lod.mjs`、`build.py` | 匯出、打包、遠距索引、總指令 |

重建：`.venv/bin/python art/build.py [名稱,名稱]`（名稱可省略＝只補缺的；一次呼叫就會平行跑，**不要同時開兩個**，會搶同一個 `models.bin`）。中間檔在 `.tmp/parts`。

### 模型格式（`assets/models.bin`）
整包 deflate。解開後：u32 標頭長度、JSON、資料。每個模型有靜態區（UV、顏色、AO＋飄動＋區域＋高度）與索引。
- `vat`（召喚物、敵人）：靜止頂點、權重、每格骨頭矩陣；`assets.js` 載入時展開成位置（RGBA16F）與法線（RGBA8）兩張頂點貼圖，每格一列。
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
| `node tools/sim.mjs 20`、`tools/play.mjs`、`tools/audio.mjs` | 平衡模擬、瀏覽器自動玩、聲音檢查 |

## 網址參數
`?stress=1`（或 `#stress`）、`?shot=S03`、`?seed=`、`?q=0..5`（鎖定畫質）、`?auto=1`（bot 自動玩）、`?fast=4`、`?debug=1`
