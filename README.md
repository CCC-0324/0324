# 百鬼夜行

召喚師軍團刷怪遊戲。提一盞燈走進黑夜，倒下的敵人會站起來跟你走，從 10 隻滾到 100 隻。
Three.js＋WebGL2，單一 HTML 檔，離線能開，給 iPhone 和 iPad 的瀏覽器玩，直式橫式都可以。

- 直接玩：用瀏覽器打開 `dist/index.html`
- 線上版：<https://claude.ai/artifact/TosbGbvrpL2jX55k9zDxds>

> repo 根目錄其他的 HTML 和圖檔是原有內容，和這個遊戲無關。

## 操作

| 操作 | 觸控 | 鍵盤 |
| --- | --- | --- |
| 移動 | 左半邊任意處按住拖曳，放開就停 | W A S D |
| 衝鋒：全軍猛衝 3 秒 | 「衝」 | J |
| 獻祭：引爆最低階 20 隻 | 「祭」（至少 30 隻才能用） | K |
| 百鬼夜行：全軍化為光河橫掃 | 計量滿才出現 | L |
| 視野遠近 | 兩指開合，或右上角的框（三段） | - 和 =，或 V；滑鼠滾輪 |

軍團自動跟隨、自動攻擊。停下來時軍團會收攏護住召喚師。
每打倒一隻敵人得一魂，燈越亮魂越多；魂滿就讓一具屍體站起來加入。滿 100 隻後，魂改用來升階。

### 升階規則

| 階 | 顏色 | 怎麼來 | 名額 | 一隻的戰力 |
| --- | --- | --- | --- | --- |
| 一 | 青 | 燈的光射中屍體 | 不限 | 1 |
| 二 | 藍 | 三隻同族的青 | 30 | 3.6 |
| 三 | 白 | 三隻同族的藍 | 12 | 13 |
| 四 | 金 | 三隻同族的白 | 4，每放一次百鬼夜行多一席，最多 8 | 47 |

- 合成會空出兩個位置，之後的魂再補兩隻青。全軍永遠最多 100 隻，靠換質變強。
- 名額全滿以後，每打倒一隻敵人，「百鬼夜行」就多一格，集滿 300 可以放；放完金階多一席，又能繼續合成。
- 獻祭會還你一部分魂、回一點血；炸完，留下來的靈體立刻合成一組。獻祭過就不必補滿 100 隻，也會繼續合成。白階、金階不會被拿去獻祭。
- 左上角顯示各階的隻數和名額；暫停時有升階圖。

## 網址參數

| 參數 | 用途 |
| --- | --- |
| `?stress=1` 或 `#stress` | 壓力測試：100 對 200、滿特效，跑 5 分鐘，結束可複製報告 |
| `?q=0` 到 `?q=5` | 鎖定畫質 |
| `?seed=數字` | 固定亂數種子 |
| `?auto=1`、`?fast=4` | 自動玩、快轉 |
| `?shot=S03` | 重現標準鏡頭 |
| `?view=1.75` | 視野倍率，0.75 到 1.8 |
| `?debug=1` | 開發用資訊 |

## 重建

需要 Node 22 和 Python 3.13。

```sh
npm ci
npm run build          # 打包成 dist/index.html
npm run verify         # 完整驗證，最後印出 ALL PASS（約 7 分鐘）
npm run shots -- S03   # 標準鏡頭截圖
npm run sim -- 20      # 20 局平衡模擬
```

重建模型、貼圖、字型（只有改了 `art/` 才需要）：

```sh
python3 -m venv .venv
.venv/bin/pip install -r art/requirements.txt
.venv/bin/python art/build.py            # 模型與動作；可加名稱只重建幾個，例如 summoner,colossus
.venv/bin/python art/ground.py           # 地面
.venv/bin/python art/fxtex.py            # 特效
.venv/bin/python art/atlas.py            # 共用圖集
.venv/bin/python art/ui.py               # 介面筆刷與紙紋
.venv/bin/python art/font.py             # 字型；介面出現新字時要重跑
```

## 文件

`ARCHITECTURE.md` 架構與工具、`ART_LOG.md` 每輪美術紀錄與對照圖、`PROGRESS.md` 進度與決策。

## 授權

標題字 Yuji Boku、數字思源宋體、內文霞鶩文楷，都是 SIL Open Font License，從 npm 的 `@fontsource` 取得，只保留用到的字。模型、貼圖、聲音全部由本 repo 的程式產生。
