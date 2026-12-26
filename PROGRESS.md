# 進度

發布連結：https://claude.ai/artifact/TosbGbvrpL2jX55k9zDxds （加 `#stress` 是壓力測試；slug `d918ff0d-3b2a-41f5-aed1-7be0ff881146`，每次更新同一個）

## 已完成
- 階段 A：骨架、時鐘、模擬核心、模型管線、單位批次、光照圖、粒子、後製、壓力測試頁、第一次發布
- 介面初版：開始、HUD、三選一、暫停、失敗、結算、操作引導

## 進行中
- 階段 C：召喚師與三個 Boss 模型、荒寺參道、光影調整

## 下一步
1. `art/heroes.py`：召喚師（斗笠、長斗篷、杖與燈）與三個 Boss，`src/render/hero.js` 骨架動畫與擺動
2. `art/props.py`、`art/ground.py`、`src/render/scene.js`：三個場景
3. `src/render/field.js`：霧被推開、水面漣漪、石燈點亮
4. `tools/shots.mjs`、`tools/verify.mjs`、評分表 `ART_LOG.md`

## 決策
- repo 根目錄原有的 HTML 與圖檔不屬於這個專案，全部不動；遊戲只輸出到 `dist/index.html`。
- 骨架變形在 Python 裡用 numpy 計算（線性混合權重，結果等同 Blender Armature），不逐格呼叫 depsgraph，重建 16 個模型只要數秒且結果固定。建模、雜訊、AO 用 bpy 的 bmesh／mathutils。
- 合成本身不另收魂，門檻的魂用來補新兵；這樣「名額全滿」才會落在 480–600 秒。
- FOV 32° 指畫面垂直方向，距離由短邊決定；直式時鏡頭較遠、透視較平，畫面長軸看得到約 60 m。
- 召喚師的畫面位置用搖桿速度即時外推，再修正到 30 Hz 邏輯位置，所以下一幀就有反應。
- 發布的 artifact 收不到網址參數，壓力測試另外支援 `#stress`。

## 已知問題
- 這個環境沒有 GPU，幀率一律未驗證，只能檢查預算。
