# 一種高效率純化十六醇的方法：可專利性深度研究報告

對象：1-hexadecanol（cetyl alcohol, CAS 36653-82-4）中 C17-OH、C18-OH 各降至 ≤100 ppm（≤0.01%）或 ND
立場：前列腺素 API 製造商，準備撰寫並申請發明專利
日期：2026-11-30

---

## 0. 本報告的檢索條件與可信度標記

**可信度標記**（每筆引用均附）：
- 【全文】已讀全文
- 【摘要】僅讀摘要、書目或檢索引擎擷取的段落
- 【標題】僅見標題或書目
- 【二手】由他人文章、評論或引證表轉述
- 【推估】本報告依物化原理自行計算，非文獻實測值，必須以實驗驗證

**本輪實際限制（請務必注意）**：本輪執行環境的網路政策封鎖了 patents.google.com、data.epo.org、image-ppubs.uspto.gov 等全文主機，因此**沒有任何一件專利讀到全文**。所有專利資訊都來自檢索引擎回傳的書目與擷取段落，等級最高只到【摘要】。KIPRIS、TIPO 全球專利檢索系統、J-PlatPat、CNIPA、DEPATISnet 都無法直接查詢。**第 10 節列出必須由人工或付費資料庫補做的項目，請把本報告的專利部分視為「檢索地圖」，不是最終檢索報告。**

**2026-11-30 補讀更新**：第 10.2 節清單中的專利、Ventolà 團隊論文、三部藥典與 EPO 判決已補讀全文，結果與修正見 [`hexadecanol-fulltext-review-10-2.md`](hexadecanol-fulltext-review-10-2.md)。本報告中受影響的條目已同步更新，並標為【全文】。

---

## 1. 結論摘要

### 1.1 一句話結論
「C16 醇中 C17、C18 各 ≤100 ppm」在本輪可及的公開來源中**沒有被量化揭示**，所以**產品與方法都有新穎性空間**；但**進步性風險高**。原因是：只要把真空精餾的理論板數拉到約 30–40 板，用常規手段原則上就能把 C17/C18 降到 100 ppm 以下【推估，見 2.4】。所以「單純提高板數、回流比或重複結晶」幾乎必然被認定為常規最佳化。

### 1.2 前輪結論的修正（有證據者）

| 前輪結論 | 本輪判斷 | 證據 |
|---|---|---|
| 公開來源無「C17、C18 各 ≤100 ppm」的量化揭示 | **維持**，但要加註兩個漏洞：(a) 市售 analytical standard（Supelco 68824，≥99.5% GC）與各批 CoA 可能實際已達標；(b) EPO G 1/92、G 1/23 下，「已上市產品的組成」本身就是先前技術 | Supelco 68824 規格【摘要】 |
| C16/C18 形成固溶體 | **維持**：AlMamun（JAOCS 1974）指出差 ≤2 個碳的醇呈固溶體型凝固行為；Ventolà 團隊另報告 C16–C20 為連續無序取代型混晶 | 見 5.1【摘要】 |
| 「常規結晶很難降到 0.1% 以下」 | **修正並深化**：C17、C18 的熔點都**高於** C16，所以在 C16 主體中的平衡分配係數 k **大於 1**（雜質優先進入晶體）。也就是說，「取晶體」的常規再結晶，對 C17/C18 而言**方向是錯的**；它只能有效去除 C14/C15 | 2.2【推估】 |
| C16/C17 相對揮發度約 1.45 | **大致維持**：以 15 mmHg 沸點差估算，α(C16/C17) ≈ 1.5、α(C16/C18) ≈ 2.3–2.5 | 2.4【推估】 |
| 「精餾需要極多板數」 | **修正**：去除 C18 很容易（α 約 2.4，最少約 7–8 板即可）。真正的瓶頸是 C17（最少約 14 板，實際約 30–40 板）。這在工業真空填料塔中**做得到**，因此不能寫成「技術偏見」 | 2.4【推估】 |
| US3328313A 為「尿素包合純化醇」的先前技術 | **推翻**：依引證表，US3328313A 是 Shell Oil 的 “Liquid urea adduction”（1964 申請，1967 公告），主要用於烴類正構烷烴；未見其與 C16/C18 醇同系物分離有關 | 【二手】引證表 |
| US5672781A 為「上游分餾後加氫取得高純 C16」 | **修正**：Henkel 該案的目標是控制不飽和脂肪醇的碘值與共軛物，不是追求 C16 單一鏈長的高純度 | 【摘要】 |
| EP0154363A1 為同系物溶劑結晶先前技術 | **修正**：該案（Chimica Augusta，同族 US4670606）是分離「直鏈」與「支鏈」oxo 醇（C11–C16），屬**支鏈**異構物去除的先前技術。全文明載兩個餾分的平均分子量與原料相同，也就是**完全沒有分開同系物**，對本案進步性有利 | 【全文】 |
| EP2522650B1 為 FAME 分餾後加氫 | **修正**：題為 “Process for purifying crude fatty alcohols”，處理的是含烷基酯或蠟酯（最高 70 wt%）的粗醇，並回收游離脂肪酸 | 【摘要】 |
| DE102005040742B4 為溶劑結晶 | **修正**：全文確認對象是 >95 wt% 為 C18–C60 的 Ziegler 蠟醇，分的是直鏈與支鏈醇或石蠟，不是同系物，屬 A 級。比較例 1 的 Sulzer 三段熔融結晶只把直鏈醇從 76.7% 提高到 88.6%（收率 49%） | 【全文】 |
| CN108516924A | **已驗證**：號碼正確。江蘇豐益化工（2018），C6–C12 低碳醇的反應精餾酯化、加氫、精餾系統，與 C16 同系物無關，屬 A 級。該申請已於 2022-04-15 公開後被駁回 | 【全文】 |
| JPS61157304A | **已驗證**：神戶製鋼的「壓力晶析」（≥50 MPa 下固液共存，排液降壓）；以 JPS6161842B2 獲准，已屆期。適用例全為芳香族，沒有脂肪醇，也沒有數值實施例。屬 Y 級；只有本案採用高壓晶析時，才是最接近的先前技術 | 【全文】 |
| EPO T 990/96、T 1085/13、T 43/18 | **維持並更新**：T 1085/13 明確偏離 T 990/96，把「能否以通常知識達到該純度」移到進步性審查；T 43/18 跟隨此見解，而且它的請求項就是「oxycodone 含 <25 ppm 14-hydroxycodeinone」，是與本案最接近的 ppm 級雜質類比 | 見第 6 節【全文】 |
| 方向 B 的前提：低溫 γ/β 晶型不相容可排出 C17 | **削弱**：Ventolà 等（PCCP 2002）在 C19/C20 系統測得，293 K 時 γ 相（偶數型）從 90 mol% C20 起即為單相。依此類比，γ 晶格至少能容納約 10 mol% 奇數同系物，0.15% 的 C17 不會因晶型不同被排出。同一系統的固液兩相區寬度 <0.2 K | 【全文】＋【推估，類比】 |

### 1.3 最有希望的 1–3 個發明方向

1. **方向 A（最推薦）：以「用途／問題發明」為核心的組合方法 + 下游 API 用途項**
   - 技術手段：真空精餾（切除 C14/C15 輕組分與 C18 重組分）+ 一道針對 C17 的「非常規」精製步驟。
   - 主張重點：把「十六醇 C17/C18 同系物 → API 同系物類似物雜質，且下游幾乎無法清除」這個**問題本身的發現**，與 ≤100 ppm 的臨界意義綁在一起。
   - 法理基礎：EPO 的 “problem invention”（T 2/83 Simethicone）、美國 In re Sponnoble 系列（發現問題來源可構成非顯而易見）。這是最能把「簡單手段」轉成可專利標的的路徑。
   - 風險：方法本身的進步性中等；用途／API 製法項的進步性中低。
2. **方向 B：利用 k>1 的「反向／犧牲性分段結晶」，並以晶型窗口強化**
   - 依推估，C17/C18 在 C16 熔融體中 k>1，因此先在接近液相線的窄溫度窗析出一小部分「富含 C17/C18 的犧牲晶」並丟棄，再從母液回收產品（「母液即產品」）。
   - 若再配合低溫下 γ 型（偶數碳）與 β 型（奇數碳）晶型不相容，找出 C17 會被排出的溫度、溶劑窗口，可能使有效 k 大幅偏離 1。
   - 這是能以數據證明「質變」的方向，但必須靠實驗證實。風險：中（若 k 只有 1.2–1.5，效果有限）。
   - **補讀後修正**：C19/C20 的全文相圖顯示，偶數醇 γ 晶格能容納約 10 mol% 奇數同系物，因此「晶型窗口」在平衡條件下大概不會排出 0.15% 的 C17。方向 B 只能依賴動力學（非平衡）效應，風險應上調為**中–高**。
3. **方向 C：衍生化（硼酸三酯或芳香酯）—分離—再生**
   - 硼酸酯法分離醇已屬公知（US2746984、US2355335）；以晶型差異更大的芳香酯（如 3,5-二硝基苯甲酸酯）結晶也是有機化學常識。
   - 進步性的關鍵，在於能否證明**衍生物體系由固溶體轉為共晶、k 降到 <0.1**。若能證明，可主張「意外效果」；若不能，風險高。

**不建議作為核心**：單純高板數精餾、zone refining、多次溶劑再結晶、脂肪酶選擇性酯化（每個 CH2 的選擇性太低）、SMB 層析（成本高、且屬常規手段）。

---

## 2. 為什麼 C17／C18 難以降到 0.1% 以下

### 2.1 基本物性（需以手冊值複核）

| 化合物 | 熔點 (°C) | 沸點 | 低溫穩定晶型 | 來源 |
|---|---|---|---|---|
| 1-C14-OH | 約 38 | — | γ（偶數） | 一般手冊值，待核 |
| 1-C15-OH | 約 44 | — | β（奇數） | 待核 |
| 1-C16-OH | 49–51（Supelco 68824）；48–50（Sigma W255408） | 190 °C / 15 mmHg（Supelco） | γ（偶數） | 【摘要】[Supelco 68824](https://sigmaaldrich.com/CA/en/product/sial/68824)、[Sigma W255408](https://sigmaaldrich.com/CL/en/product/aldrich/w255408) |
| 1-C17-OH | 約 54 | 約 200 °C / 15 mmHg（內插，待核） | β（奇數） | Ventolà 等【摘要】 |
| 1-C18-OH | 約 58–59 | 約 210 °C / 15 mmHg（手冊值，待核） | γ（偶數） | 待核 |

晶型：Ventolà 等（Chem. Mater., DOI 10.1021/cm011010h）以 XRPD、DSC、Raman、IR 研究 C17–C20 醇，室溫下觀察到兩種單斜晶型 β 與 γ，**偶數碳穩定 γ、奇數碳穩定 β**。分子以 OH···OH 氫鍵沿 (100) 面形成雙層。【摘要】[UU 典藏 PDF](https://dspace.library.uu.nl/bitstream/handle/1874/14259/10.1021-cm011010h.pdf?sequence=1)；[arXiv 0905.1268](https://arxiv.org/pdf/0905.1268) 亦引述偶數醇低溫以 γ 為主、奇數醇以 β 較常見【摘要】。

接近熔點時，正構醇會先形成 rotator（α／R 型）相。C18 醇由液相經 R′IV rotator 相再轉成單斜相，且此中間相不易以 DSC 偵測【二手】（[MDPI Molecules 29/12/2722](https://mdpi.com/1420-3049/29/12/2722)，為 C18-OH/C19 烷混合物的研究）。

### 2.2 固液相行為與分配係數 k

**實測相圖（文獻）**

| 系統 | 相行為 | 來源／可信度 |
|---|---|---|
| C16-OH / C18-OH | 差 ≤2 碳時，凝固曲線呈固溶體型行為，在特定組成出現峰值；以 IR 鑑定相 | AlMamun, JAOCS 1974【摘要】[zendy](https://zendy.io/title/10.1007/bf02632901) |
| C16-OH / C18-OH（0.1–80 MPa） | 高壓顯微鏡＋DSC 實測 SLE | J. Chem. Eng. Data（DOI 10.1021/acs.jced.5b00330）【摘要】[ThermoML](https://trc.nist.gov/ThermoML/10.1021/acs.jced.5b00330.html) |
| 偶數醇二元系（含 C16） | 部分系統出現 peritectic 反應 | van Miltenburg、Ventolà 等【標題】[ResearchGate](https://www.researchgate.net/publication/262641880) |
| C12-OH / C16-OH | 固態部分不互溶 | Thermochim. Acta（DOI 10.1016/j.tca.2014.05.022）【摘要】[ThermoML](https://trc.nist.gov/ThermoML/10.1016/j.tca.2014.05.022.html) |
| C16-OH / C20-OH | 液相線有極大值，判定為連續無序取代型混晶 | Ventolà、Calvet、Cuevas-Diarte 團隊【摘要】[ResearchGate](https://www.researchgate.net/publication/27697292) |
| C19-OH / C20-OH（奇偶相鄰） | 固液：簡單同晶型，[R′IV + L] 兩相區 **<0.2 K**。固-固：交叉同二晶型；293 K 時 β 相從純 C19 延伸到 55 mol% C20，γ 相從 90 mol% C20 起存在 | PCCP 2002【全文】[UU 1874/14417](https://dspace.library.uu.nl/handle/1874/14417) |
| C18-OH / C20-OH（偶偶差兩碳） | 共晶 329.5 K（3–5 mol% C20）、包晶 334.2 K（80–90 mol% C20）；固液兩相區寬度 ≤1 K | PCCP 2004, 6, 3726【全文】[UU 1874/14736](https://dspace.library.uu.nl/handle/1874/14736) |
| n-alkanol 二元混合樣品 | 熔融-急冷樣品的固-固相在 279 K 存放兩年後仍在演變；溶解-蒸發樣品穩定 | PCCP 2003【全文】[UU 1874/14424](https://dspace.library.uu.nl/handle/1874/14424) |
| **C16-OH / C17-OH** | **本輪未找到實測相圖**（知識缺口） | — |

**低濃度端 k 值：文獻中未找到實測值（知識缺口）。以下為理想稀溶液模型推估【推估】**

在稀溶液近似、固液兩相皆理想的條件下，主體（C16）熔點 T_A 附近，雜質 B 的平衡分配係數為：

k_B ≈ exp[ (ΔH_fus,B / R) · (1/T_A − 1/T_B) ]

| 雜質 | T_B (K) | ΔH_fus,B 假設值 | k（C16 主體，T_A ≈ 322.4 K） | 意義 |
|---|---|---|---|---|
| C18-OH | ≈331（Ventolà 實測 330.3） | 約 40 kJ/mol（實測 40.1） | **≈1.5**（以實測值重算為 1.43） | 雜質富集在晶體 |
| C17-OH | ≈327 | 約 37 kJ/mol | **≈1.2** | 雜質略富集在晶體 |
| C15-OH | ≈317 | 約 32 kJ/mol | ≈0.8 | 雜質略富集在母液 |
| C14-OH | ≈311 | 約 30 kJ/mol | ≈0.7 | 雜質富集在母液 |

這是本報告最重要的物化論點：

1. **C17、C18 的 k 大於 1**。在固溶體系中，「取晶體、棄母液」的再結晶會讓 C17/C18 留在晶體裡，甚至富集。這解釋了為何業界單鏈產品長期停在 98–99.5%，而且主要雜質是較長鏈的同系物。
2. 即使改成「棄去先析出的晶體、母液才是產品」，Rayleigh 分餾式 x_L/x_0 = (1−f)^(k−1) 也顯示：k = 1.2 時，C17 要從 0.15% 降到 0.01%，母液收率是 (1/15)^(1/0.2) ≈ 10⁻⁶，**單段操作不可行**。必須多段逆流操作（熔融結晶塔、多級發汗），或另找手段讓 k 偏離 1。
3. 實際系統可能出現液相線極大值（如 C16/C20），也就是 k 在某組成會穿越 1，使分離更困難。

**結論：唯有「讓 k 遠離 1」的質變手段（改變相行為），才可能讓 1–2 段結晶達標，這正是可主張「意外效果」的位置。**

### 2.3 C17 與 C18 進入 C16 晶格的差異（A2）

| 面向 | C18 進入 C16 | C17 進入 C16 |
|---|---|---|
| 鏈長差 | 2 個 CH2（約 2.5 Å） | 1 個 CH2（約 1.27 Å） |
| 奇偶 | 同為偶數，低溫晶型都是 γ（同晶型），可以「isopolymorphism」方式共晶化 | 奇數，本身穩定 β；進入 γ 晶格時，甲基端構型與層間界面不匹配 |
| 預期固溶度 | rotator 相中高；低溫 γ 相中仍可能高（同晶型） | rotator 相中高；**低溫有序相中可能較低**（晶型不匹配）→ 可能出現互溶度缺口 |
| 揮發度差 | α 約 2.4，精餾容易 | α 約 1.5，精餾是瓶頸 |
| **建議策略** | **精餾優先**（重組分切除） | **晶型／衍生化或多段精餾**；可利用低溫 γ/β 不相容 |

所以**兩者需要不同的去除策略**。「蒸餾去 C18 + 晶型選擇性結晶去 C17」在物理原理上有合理分工，有機會論證協同效果。前提是要以實驗證明：單獨使用任一手段都無法同時達標。

### 2.4 揮發度與精餾極限（A4）

文獻：Chickos 等以 correlation-GC 法測得 C17-OH、C18-OH 等的 298 K 蒸氣壓與汽化焓（JCED, DOI 10.1021/je0503857）【摘要】[ThermoML](https://trc.nist.gov/ThermoML/10.1021/je0503857.html)；另有以 transpiration 與快速掃描量熱測 C17/C18 醇蒸氣壓的研究【摘要】[KPFU](https://dspace.kpfu.ru/xmlui/handle/net/160812)。實際數值需調閱原文。

**推估**：15 mmHg 下每增加一個 CH2，沸點約升 10 °C（C16 為 190 °C、C18 約 210 °C）。取 ΔH_vap ≈ 80 kJ/mol、T ≈ 463 K：

- ln α ≈ (ΔH_vap/R)·ΔT/T² ≈ 0.45，所以 α(C16/C17) ≈ 1.5、α(C16/C18) ≈ 2.3–2.5。
- **Fenske 最少板數**（C16 為塔頂產品，C16 回收率 95%，塔頂 C17 ≤100 ppm）：N_min ≈ ln(10⁴ × 0.028)/ln 1.5 ≈ **14 板**。實際回流比取 1.3–1.5 倍 R_min 時，約需 **30–40 理論板**。
- C18 的 N_min ≈ 7–8 板。
- 同時要切除 C14/C15 輕組分，因此需兩塔，或一塔加側線取料，或隔壁塔（DWC）。

**熱穩定性**：長鏈一級醇在 ≤220 °C、無酸及無金屬殘留時相當穩定。若有微量酸、鹼或 Cu/Ni 觸媒殘留，可能脫水生成 hexadecene 與二烷基醚，或脫氫生成 hexadecanal。短程或分子蒸餾的板數接近 1，**無法**分離同系物，只能用於脫色、去重和去觸媒殘留。

**結論：常規真空精餾在原理上可達標，因此「以精餾達成 ≤100 ppm」的進步性很弱（高風險），只能作為組合中的一個步驟。**

### 2.5 衍生物的相行為（A3）

本輪**未找到**任何 C16/C17、C16/C18 醇衍生物二元系的實測相圖。以下為依結構化學的評估【推估】：

| 衍生物 | 預期相行為 | 可分離性評估 | 再生 |
|---|---|---|---|
| 乙酸酯 | 頭基小，仍由鏈堆積主導；熔點低（C16 乙酸酯約 18–24 °C，待核），預期仍為固溶體 | 低 | 易（鹼水解） |
| 苯甲酸酯、3,5-二硝基苯甲酸酯（DNB） | 剛性芳香頭基主導堆積；DNB 酯熔點高、結晶性好，經典用於醇的鑑定。頭基主導的晶格中，鏈長差較可能造成晶格失配或互溶度缺口 | **中–高，值得實驗** | 中（水解後需除去酸） |
| 鄰苯二甲酸單酯 | 可成鹽，可走「鹽結晶」；鹼金屬鹽或胺鹽的堆積受離子頭主導 | 中–高 | 易 |
| 胺基甲酸酯（如 phenyl carbamate） | 頭基間有強 N–H···O 氫鍵網路，可能改變堆積 | 中 | 較難 |
| 硫酸酯鈉鹽（SDS 類） | 層狀、液晶相多，固溶傾向仍高 | 低–中 | 中（酸水解，易產生烯烴） |
| 硼酸三酯 B(OR)₃ | 不揮發，主要用於與非醇類分離（US2746984、US2355335）；三個鏈混合排列，同系物分離能力不明 | 對同系物低 | 易（水解） |
| 鋁醇鹽（Ziegler 氧化前的 Al-alkyl） | Ziegler 鏈增長本身產生 Poisson 分布，前驅物階段無法做鏈長精分 | 低 | — |
| 鈣或其他金屬醇鹽 | 不穩定、不易結晶 | 低 | — |

核心假說：**衍生化後若頭基主導晶格、使 k 從約 1.2–1.5 降到 <0.2，所需結晶段數會從「多段逆流」降到「1–2 段」**。這是方向 C 的可專利性根據，必須以實測 k 證明。

### 2.6 主客體包合（A5）

- **尿素**：形成通道包合物需直鏈；包合物穩定性隨客體鏈長增加（[Springer BF00846973](https://link.springer.com/article/10.1007/BF00846973)【摘要】）。US5380892 教示「降低尿素用量可提高選擇性、但降低收率」，並列出 n-hexadecanol、n-octadecanol【摘要】。**推論**：以化學計量不足的尿素，C17/C18 會略優先被包合，但每個 CH2 的選擇性預期只有約 1.2–1.5 倍，**單段不足以從 0.15% 降到 0.01%**；尿素對「直鏈／支鏈」的選擇性則很高，適合去除支鏈 C17 異構物。
- **硫脲**：通道較寬，適合支鏈或環狀客體，不適合區分直鏈同系物。
- **環糊精**：α-CD 可穿套長鏈形成 pseudo-rotaxane 型包合物，但對 C16/C17 的鏈長選擇性在文獻中未見數據；β、γ-CD 腔體過大。
- **沸石、MOF**：沸石（如 5A、silicalite）對直鏈／支鏈有形狀選擇性；但長鏈醇（約 22 Å）分子遠大於孔徑尺度的「鏈長辨識窗口」。部分 MOF 對短鏈烷烴有 commensurate 吸附效應，但本輪**未找到 C14 以上長鏈醇的同系物選擇性數據**。
- **結論**：包合法適合去除支鏈異構物，不適合作為 C17/C18 直鏈同系物的主手段。

---

## 3. 技術路線總比較表

符號說明：✓ = 文獻有證據；△ = 推估可行；✗ = 不可行或無證據。所有純度若無特別註明，皆無法確認基準。

| 路線 | 原理 | 文獻可達 C17/C18 水準 | 收率 | 放大性 | 代表文獻或專利 | 進步性風險 |
|---|---|---|---|---|---|---|
| B1 高效真空精餾（填料塔、DWC、批次） | 相對揮發度 α 約 1.5（C17）、2.4（C18） | 商品僅揭示 C16 ≥98 wt%（NACOL 16-98）【摘要】；△ 30–40 板可達 ≤100 ppm | 高（85–95%，△） | 極佳 | Sasol、Kao 商品；Henkel US5672781（分餾，但目標為碘值） | **高**（常規最佳化） |
| B1' 短程或分子蒸餾 | 板數約 1 | ✗（無法分離同系物） | — | 佳 | — | 高 |
| B2 熔融結晶（靜態、降膜、懸浮、發汗） | k 約 1.2–1.5（△），固溶體 | 無 C16 醇同系物數據；US5338519 為無溶劑結晶分離「難結晶混合物（含脂肪醇）」【摘要】 | 多段時中 | 佳（Sulzer、GEA 有工業設備） | US5338519；KAKEN 報告指出固溶體發汗溫度應取平衡溫度【摘要】 | 中–高（若僅多段化）；**中**（若主張「反向、犧牲晶」並有 k 數據） |
| B2' Zone refining | 多次通過的固溶體分配 | 實驗室級，可達高純，但 k 接近 1 時需極多次通過 | 低 | 差 | Armarego【二手】 | 高 |
| B3 溶劑結晶 | 溶解度差＋固溶體 | DE102005040742B4（Sasol 漿洗）數據不詳；EP0154363 為直鏈／支鏈分離 | 中 | 佳 | DE102005040742B4、EP0154363B1、US4670606 | 高（常規）；若以特定溶劑造成溶劑合物、相變，則為中 |
| B4 晶型調控或添加物 | 讓 C16 以 γ 型結晶而排斥 β 型偏好的 C17；或 tailor-made additive 抑制共晶化 | ✗ 無文獻數據 | △ 中–高 | 佳 | Ventolà（晶型）【摘要】 | **低–中**（若有數據） |
| B5 衍生化—結晶—再生 | 頭基主導晶格，讓 k 遠離 1 | ✗ 無同系物數據；硼酸酯法僅用於醇／烴分離（C10–C15 93–95%） | 中（多兩步） | 中 | US2746984、US2355335【摘要】 | **中**（需「意外效果」數據） |
| B6 脂肪酶選擇性酯化 | 動力學鏈長選擇性 | R. miehei 對脂肪酸鏈長最大選擇性 3.1（C8 vs 其他），C14/C16 有最適峰【摘要】；醇端選擇性更低；CRL 偏好中鏈醇 | 低 | 中 | Biotechnol. Bioeng. 2000（[PubMed 10861401](https://pubmed.ncbi.nlm.nih.gov/10861401/)）；Lee & Parkin 2001 指出選擇性「無法預測」 | 高（效果不足） |
| B7 吸附或層析（SMB、RP） | 疏水作用 | RP-HPLC 可分離同系物；但工業成本高 | 高 | 中–差 | 一般知識 | 高 |
| B8 超臨界 CO2 分餾、LLE、膜 | 溶解度與鏈長 | scCO2 分餾對同系物 α 約 1.3–1.6（脂肪酸乙酯文獻，△） | 中 | 中 | — | 高 |
| B9 源頭控制（Ziegler 原料、純棕櫚酸甲酯加氫） | Ziegler 只生成偶數碳鏈 | 理論上 C17 ≈ 0（需 CoA 驗證） | — | 依供應商 | Sasol NACOL 16-98（Ziegler 系，待向供應商確認） | 不屬發明（但影響技術問題的存在） |
| 包合（尿素） | 通道包合 | 直鏈／支鏈選擇性高；同系物選擇性低 | 中 | 中 | US5380892、US2594481（二手） | 高（用於支鏈）；中（若反向用於同系物且有數據） |

**B9 源頭控制的特別說明（重要）**：
- Ziegler（ALFOL 製程）以乙烯鏈增長，只產生偶數碳；C17 理論上只會來自雜質。
- Oxo 製程由奇數或偶數烯烴加一個碳，產生奇數碳鏈與 2-甲基支鏈。
- 油脂路線的 C17 來自 C17:0（margaric acid），反芻動物脂肪約 0.6–0.8%（HMDB【摘要】）；棕櫚油中為微量，本輪未取得具體數值。
- **若申請人目前的起始料含 0.15% C17，最可能是油脂來源或 Oxo 來源**。改用 Ziegler 來源的 C16 醇，C17 可能已在源頭大幅降低，只剩 C18 需靠精餾。這是 CMC 上最便宜的解法，但也可能被審查員用作「問題已有替代解法」的論據。**請先向 Sasol 等索取 Ziegler 級 C16 醇的完整鏈長 CoA**。

---

## 4. 先前技術總表（專利）

說明：
- 「閱讀程度」依第 0 節標記。
- 法律狀態一律以來源顯示為準，若無資料則為「未查」。
- X/Y/A 為對「C16 醇中 C17/C18 各 ≤100 ppm 的方法」的關聯度初評。

| 號碼 | 同族（已知） | 申請人 | 優先權／申請日 | 法律狀態 | 揭示要點 | 純度數據 | X/Y/A | 閱讀程度 |
|---|---|---|---|---|---|---|---|---|
| DE102005040742B4 | DE102005040742A1 | Sasol Germany GmbH | 2005-08-26 | 失效（未繳費） | C18–C60 Ziegler 蠟醇（直鏈 50–98%）噴霧造粒後以溶劑漿洗（溶解 <60 wt%），過濾洗滌，提高直鏈醇比例；去除對象為支鏈醇、石蠟 | 直鏈醇 74.8% → 96.2%（收率 54.8%）；比較例 Sulzer 熔融結晶 76.7% → 88.6% | A | 【全文】[GP](https://patents.google.com/patent/DE102005040742B4/de) |
| EP0154363A1/B1 | US4670606（已確認） | Chimica Augusta S.p.A. | 優先權 IT 1984-02-24 | 已屆期 | C11–C16 洗劑用 oxo 醇溶於 C3–C5 烴或 MTBE，冷到 −20 至 −52 °C，固相為直鏈、液相為支鏈；**兩餾分平均分子量與原料相同（不分鏈長）** | 小試直鏈「最高 99%」；放大 71.5–93.4%；收率最高約 97% | Y（支鏈去除）／A（同系物；對本案有利） | 【全文】US4670606 [GP](https://patents.google.com/patent/US4670606A/en) |
| US5672781A | EP0724555A1 | Henkel | 1993 前後（推定） | 失效【摘要】 | 植物油脂肪醇：在加氫前或後切除頭餾分，控制碘值 20–110、共軛物 <4.5%；PKO 甲酯切 C12/14 與 C16/18 | 無 C16 單鏈純度 | A | 【摘要】[USPTO](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/5672781)、[EP0724555](https://data.epo.org/gpi/EP0724555A1) |
| EP2522650B1 | ES2567465T3、PL2522650T3；US9045715（推定） | 未查 | 2011-05-13 申請 | 已授權（2016-03-09）；現況未查 | 處理含 ≤70 wt% 烷基酯或蠟酯的粗脂肪醇，純化醇並回收游離脂肪酸 | 未取得 | A | 【摘要】[EPO](https://data.epo.org/gpi/EP2522650B1) |
| US3328313A | 未查 | Shell Oil | 1964-11-30 | 已屆期 | Liquid urea adduction（烴類正構烷烴） | — | A | 【二手】引證表 |
| US5380892A | DE4123084A1、EP0522476B1 | Hoechst AG | 1991-07-12 | 失效（未繳費，2003-01-10） | 尿素包合分離直鏈末端官能基化合物與 α-支鏈異構物；說明書列出 n-hexadecanol、n-octadecanol。**US 印刷版請求項 1 寫「8–10 碳」，但附屬項 6、7、11 又寫 8–22、10–19 碳與十九醇，彼此矛盾，疑為印刷錯誤；EP0522476B1 請求項 1 為 10–19 碳（涵蓋 C16）**；尿素少則選擇性高、收率低 | C15 酯支鏈 17.71% → 0.07%，但 n-C15 酯一直停在 66–68%（不分鏈長） | Y（支鏈去除）／A（同系物） | 【全文】[GP](https://patents.google.com/patent/US5380892A/en) |
| US5338519A | 未查 | Gebrüder Sulzer AG | 公告 1994-08-16 | 失效（未繳費） | 旋轉三維載體基材（2,000–10,000 m²/m³）熔融結晶器，可用微波加熱，離心排液與發汗；泛稱適用於脂肪醇，實施態樣為油脂分提 | 無醇類數據 | Y（熔融結晶的結合動機） | 【全文】[GP](https://patents.google.com/patent/US5338519A/en) |
| US3950371A | 未查 | Henkel | 公告 1976-04-13 | 已屆期 | 濕潤分離法改良：以電解質水溶液真空蒸發冷卻；實施例 3 為牛脂醇分出油醇與硬脂醇；明載只適用於「熔點相差夠遠」的成分（可作為反教示） | 只有碘值 | A | 【全文】[GP](https://patents.google.com/patent/US3950371A/en) |
| US2746984A | 未查 | 未查 | 1950s | 已屆期 | 以硼酸酯將脂肪醇與烴分離（溶劑萃取硼酸酯後水解）；C10–C15 醇純度 93–95% | 93–95%（基準未明） | A（衍生化路線的公知背景） | 【摘要】[GP](https://patents.google.com/patent/US2746984) |
| US2355335A | 未查 | 未查 | 1940s | 已屆期 | 醇硼酸酯化後蒸除硫醇，再以熱水或蒸汽水解回收醇 | — | A | 【摘要】[GP](https://patents.google.com/patent/US2355335) |
| US2594481 | 未查 | Standard Oil（二手） | 1952 公告 | 已屆期 | 以尿素包合分離直鏈與支鏈醇 | — | A | 【二手】 |
| JPS61157304A | JPS6161842B2 | 神戶製鋼所 | 1984-12-28 申請 | 已獲准，已屆期 | 壓力晶析：高壓（≥50 MPa 為宜）下固溶體固相與少量液相共存，排出液相並降壓，可重複「降壓熔解 → 再加壓」；例示系統全為芳香族（萘／β-甲基萘等），無脂肪醇 | 無數值實施例 | Y（只有本案採用高壓晶析時，才是最接近的先前技術） | 【全文】[GP](https://patents.google.com/patent/JPS61157304A/ja) |
| CN101260024A | 未查 | 未查 | 未查 | 未查 | 從天然脂肪醇前餾分提取脂肪醇（固體酸、酯化、水解、分餾） | 未取得 | A | 【摘要】[GP](https://patents.google.com/patent/CN101260024A) |
| DE941906C | 未查 | Henkel | 1948 | 已屆期 | 以液態烴萃取，從 oxo 產物分離高分子醇 | — | A | 【摘要】[GP](https://patents.google.com/patent/DE941906C/de) |
| US3028435A | — | Norco Products Co. | 申請 1959-05-08 | 已屆期 | 以 C1–C4 硝基烷烴（約 4 倍量）溫熱溶解，冷到約 12 °C，分出鯨蠟醇（飽和）與油醇（不飽和） | 固相碘值 2.8／液相 82 | A | 【全文】[GP](https://patents.google.com/patent/US3028435A/en) |
| DE1202262B | — | Deutsche Erdöl AG | 申請 1962-04-19 | Ceased | Ziegler 法 ≥C8 脂肪醇以「C4–C8 石蠟烴＋芳香烴或醚」混合溶劑再結晶，去除石蠟、含 CO 化合物、烯烴 | **例 2：平均 C16 餾分，雜質 8% → 0.2%（收率約 85%）**；雜質非同系物 | Y（C16 醇再結晶的公知例；雜質種類可區分） | 【全文】[GP](https://patents.google.com/patent/DE1202262B/de) |
| CN108516924A | CN201810292772.5 | 江蘇豐益化工科技 | 公開 2018-09-11 | 駁回（2022-04-15，RJ01） | C6–C12 低碳天然醇：脂肪酸與粗醇反應精餾酯化成蠟酯，去除烴、羰基雜質後加氫、精餾 | 單一成分醇 ≥99.5% | A | 【全文】[GP](https://patents.google.com/patent/CN108516924A/en) |

**C6 主要廠商專利組合**：本輪無法存取 Espacenet 或 Lens 的申請人檢索，**未完成**。建議檢索式見第 10 節。就商品面而言：
- Kao KALCOL 6098：C16 ≥98%（典型 >98%），油脂系【摘要】，見 [Kao](https://chemical.kao.com/en/products/B0002282_en)。
- Sasol NACOL 16-98：sales purity ≥98 wt%，色度 ≤10 Hazen【摘要】，見 [Sasol 型錄](https://edge.sitecorecloud.io/sasolchemic3a30-sasol-prod-a414/media/project/sasol/sasolchemicals/documents/pdfs/application/0280_sas-br-nacol-nafol_web.pdf)。

---

## 5. 非專利文獻與商業高純品總表

### 5.1 期刊與學位論文

| 文獻 | 內容 | 與本案關係 | 閱讀程度 |
|---|---|---|---|
| AlMamun, JAOCS 1974（DOI 10.1007/BF02632901） | C16/C18 醇二元相圖、IR 相鑑定；差 ≤2 碳呈固溶體型凝固 | **技術偏見證據**：C16/C18 會共晶化 | 【摘要】[zendy](https://zendy.io/title/10.1007/bf02632901) |
| Ventolà et al., Chem. Mater. 2002, 14, 508（DOI 10.1021/cm011010h） | C17–C20 醇多晶型；偶數 γ、奇數 β；C17 的 R′IV→L 為 326.6 K、37.0 kJ/mol，C18 為 330.3 K、40.1 kJ/mol | 2.2 節 k 推估所用的參數得到確認 | 【全文】[UU](https://dspace.library.uu.nl/handle/1874/14259) |
| Ventolà 團隊：C16–C20 醇系 | 連續無序取代型混晶、液相線極大 | 固溶體普遍性 | 【摘要】[RG](https://www.researchgate.net/publication/27697292) |
| PCCP 2003, “Solid state equilibrium in the n-alkanols family: the stability of binary mixed samples” | C18/C20、C19/C20 混合樣品：急冷樣品的固-固相兩年後仍在演變 | 「低溫熟化、固態去混合」有實驗依據，但時間尺度是月到年，工業上不可行 | 【全文】[UU](https://dspace.library.uu.nl/handle/1874/14424) |
| PCCP 2002, 4, 1953：C19/C20 醇相圖與熱力學模型 | 奇偶相鄰醇二元系；[R′IV + L] 兩相區 <0.2 K；293 K 時 γ 相從 90 mol% C20 起存在 | **C16/C17 的最佳類比**：k 接近 1，晶型不同也不足以排出低濃度奇數同系物 | 【全文】[UU](https://dspace.library.uu.nl/handle/1874/14417) |
| PCCP 2004, 6, 3726：C18/C20 醇相圖 | 偶偶差兩碳；共晶 329.5 K（3–5 mol% C20）；固液兩相區 ≤1 K | 支持「C18 以精餾去除」的分工 | 【全文】[UU](https://dspace.library.uu.nl/handle/1874/14736) |
| JCED（10.1021/acs.jced.5b00330） | C14/C16、C16/C18 等六組醇高壓 SLE | 實測相圖 | 【摘要】 |
| Thermochim. Acta（10.1016/j.tca.2014.05.022） | 偶數醇二元系，C12/C16 固態部分不互溶 | 相行為隨鏈長差改變 | 【摘要】 |
| Fluid Phase Equilib.（10.1016/j.fluid.2011.01.028） | C12/C18 等醇二元系；相圖左端有固溶區 | 固溶區存在 | 【摘要】 |
| PCCP 2014（C4CP01529K） | 含固溶體的脂肪二元系 SLE 建模（以脂肪醇為例） | 計算 k 的模型工具 | 【摘要】[RSC](https://pubs.rsc.org/en/content/getauthorversionpdf/C4CP01529K) |
| JCED（10.1021/je0503857） | 正構醇蒸氣壓與汽化焓（correlation-GC） | α 的計算基礎 | 【摘要】 |
| Biotechnol. Bioeng. 2000（PubMed 10861401） | R. miehei 脂肪酶鏈長選擇性 | 生物催化路線效果有限 | 【摘要】 |
| KAKEN 報告（62550688） | 固溶體系發汗溫度應取平衡溫度 | 熔融結晶的公知教示 | 【摘要】[KAKEN](https://kaken.nii.ac.jp/ja/report/KAKENHI-PROJECT-62550688/625506881987jisseki) |

### 5.2 專書（本輪未能取得原文，均為【二手】）
- Ullmann's Encyclopedia, “Fatty Alcohols”：Ziegler、Oxo、油脂路線，以及單鏈產品的分餾。
- Kirk-Othmer, “Fatty Alcohols”。
- Armarego & Chai, *Purification of Laboratory Chemicals*：cetyl alcohol 以乙醇或環己烷再結晶、真空蒸餾、zone refining。
- Mullin, *Crystallization*：固溶體分配係數與多段結晶理論。

### 5.3 藥典規格（支持「業界接受水準遠高於 0.01%」）

| 藥典 | 含量規格 | 同系物限度 | 來源／可信度 |
|---|---|---|---|
| USP-NF Cetyl Alcohol（USP35 版） | NLT 90.0% C16H34O，其餘主要為相關醇 | **USP35 無個別同系物限度**（較新版本見下一列）。GC-FID；系統適用性要求 cetyl／stearyl 解析度 R ≥4.0。前輪所稱「NMT 1.5%」經全文核對，是 cetyl/stearyl 面積比重複注射的 **RSD 上限**，不是同系物限度 | 【全文】[USP35](https://www.drugfuture.com/Pharmacopoeia/USP35/data/v35300/usp35nf30s0_m14700.html) |
| USP-NF 修訂提案 SUB-376 | 擴充 related fatty alcohols 限度，納入不飽和醇；擬刪除碘值 | 是否已採納未確認 | 【摘要】 |
| USP-NF Cetyl Alcohol（USP39 以後；2020-11-01 IRA） | 原文未取得（uspnf.com 被封鎖） | 已新增「Limit of Related Fatty Alcohols」試驗。搜尋引擎擷取的片段顯示，具名的直鏈相關醇（lauryl、myristyl、stearyl、oleyl）NMT 1.0%，相關醇加未鑑定雜質合計 NMT 10.0%；**是否為個別限度、是否列出 C17，均未核實** | 【二手，搜尋擷取，未核實】 |
| Ph. Eur. Cetyl alcohol（0540） | C16H34O ≥95.0%（BP 2013 轉載的 Ph. Eur. 文字；現行 Ph. Eur. 11 未核對） | **無個別同系物限度**；GC 歸一化法，cetyl／stearyl 解析度 ≥5.0 | 【全文】[BP2013](https://www.drugfuture.com/Pharmacopoeia/BP2013/data/7983.html) |
| JP 19 セタノール | **無含量規格** | **無 GC 試驗**；只有熔點 47–53 °C、酸價、酯價、水酸基價 210–232、碘價 ≤2.0、強熱殘分 ≤0.05% | 【全文】[厚生勞動省 JP19 各條](https://www.mhlw.go.jp/content/11120000/001689416.pdf) |
| Ph. Eur. Cetostearyl alcohol（0702） | C16 + C18 混合物；GC 面積歸一化；cetyl/stearyl 解析度 ≥5.0 | — | 【摘要】[BP2013](https://www.drugfuture.com/Pharmacopoeia/BP2013/data/7989.html) |
| ChP 2020 十六醇 | ≥95.0%；其他脂肪醇與未知雜質合計 ≤5.0% | — | 【二手】（供應商頁面轉述） |
| JP セタノール | 本輪未取得專論內容 | 待核 | — |

**論證價值**：各藥典允許 5–10% 的同系物，而本發明要求 C17、C18 各 ≤0.01%，比藥典嚴格 2–3 個數量級。這可支持以下兩點：
- 業界的「技術慣例」不認為需要（也無法經濟地）達到此水準。
- 本發明的技術問題源自「C16 鏈接入 API 結構」這個特殊用途，**不是任意設定的純度數字**。

### 5.4 商業高純品（B10）

| 產品 | 規格 | C17/C18 實際含量 | 是否公開純化法 | 先前技術風險 | 來源 |
|---|---|---|---|---|---|
| Supelco 68824 cetyl alcohol analytical standard | ≥99.5%（GC） | 未揭示；**需購買並以本發明 GC 方法實測** | 否 | **中–高**（EPO G 1/92、G 1/23：上市產品的組成即為先前技術；若其實測已達 ≤100 ppm，產品項的新穎性會被破壞） | 【摘要】[Sigma](https://sigmaaldrich.com/CA/en/product/sial/68824) |
| Larodan LA-40-1600-9 | >99%，100 mg | 未揭示 | 否 | 中 | 【摘要】[Labmix24](https://labmix24.com/en/products/LA-40-1600-9) |
| Sigma W255408 | ≥99% | 未揭示 | 否 | 低–中 | 【摘要】 |
| Sigma ReagentPlus 99%、GBW(E)061919 | 前輪引述 | 未核 | — | 待核 | 【二手】 |
| TCI、Nu-Chek、LGC | 本輪未找到 C16 醇的對應產品 | — | — | 待查 | — |

**重點**：analytical standard 以「≥99.5%」標示，**並不等於揭示 C17、C18 各 ≤100 ppm**（≥99.5% 仍容許 5000 ppm 的其他物質）。
- 依 T 1085/13，若文件未直接或隱含揭示該純度，產品項仍具新穎性。
- 但 G 1/92 和 G 1/23 涉及「產品本身」。若審查員或異議人能證明優先權日前上市的某批產品實際組成落入請求項，該產品就是先前技術。**因此務必在申請前購買並實測這些標準品，留存證據**；若它們不達標，這份數據反而可作為「連標準品都達不到」的有利證據。

---

## 6. 新穎性分析（各法域）

### 6.1 方法項
「以步驟 X+Y 純化十六醇，使 C17、C18 各 ≤100 ppm」：在本輪可及範圍內，**未見相同的步驟組合與目標值**。各法域的新穎性風險都低，前提是付費資料庫補查後無相同組合。

### 6.2 產品項（「C17、C18 各 ≤100 ppm 的 1-hexadecanol」）

| 法域 | 規則 | 風險 |
|---|---|---|
| **EPO** | T 990/96：已知低分子化合物原則上被視為「任何純度皆可為公眾所得」，除非習知方法無法達到。T 1085/13（Recordati，2018）明確認為 T 990/96 與 G 2/88、G 2/10 不一致：只有先前技術至少**隱含揭示**該純度時，才喪失新穎性；能否以通常知識達到，移到**進步性**審查。T 43/18 跟隨此見解【全文】；該案請求項為「oxycodone HCl 劑型，含 <25 ppm 14-hydroxycodeinone」，委員會認定其具新穎性（理由之一是異議部承認申請日時市場上沒有符合該純度的製劑），隨後發回審進步性。這是與本案「C17、C18 各 ≤100 ppm」最接近的類比。另依 G 1/92、G 1/23，已上市產品的組成本身就是先前技術 | 新穎性：中（取決於標準品實測）；進步性：高（因精餾可達） |
| **USPTO** | MPEP 2144.04 VII（Purifying an Old Product）：純物質相對於不純物質具新穎性，問題在於是否非顯而易見【二手】。In re Bergstrom, 427 F.2d 1394（CCPA 1970）：純化的 PGE2、PGE3 相對於含其之天然萃取物具新穎性【摘要】。Purdue v. Epic（Fed. Cir. 2016）：純化產品若無結構或功能差異則不具可專利性【二手，待核】 | 新穎性：低–中；非顯而易見性：高 |
| **TIPO** | 專利審查基準第二篇第三章：新穎性以「單一先前技術」比對；純度數值限定，若先前技術無揭示即具新穎性 | 新穎性：低–中 |
| **CNIPA** | 《專利審查指南》第二部分第三章：化學產品的新穎性；數值範圍的揭示判斷 | 新穎性：低–中 |
| **JPO** | 審查基準第 III 部第 2 章：純度限定的物之發明，若先前技術已有入手可能性則喪失新穎性（入手可能性的判斷較嚴） | 新穎性：中 |

### 6.3 用途或製法項（「以 C17、C18 各 ≤100 ppm 的十六醇製備前列腺素 API 或其中間體」）
在本輪檢索中未見任何文獻把十六醇同系物與 API 同系物雜質連結。**新穎性風險低**（須以 API 結構名稱再做結構檢索，見第 10 節）。

---

## 7. 進步性分析

### 7.1 最接近先前技術（G1）

| 請求項類型 | 最接近先前技術（初判） | 區別技術特徵 |
|---|---|---|
| 純化方法 | DE102005040742B4（Sasol 長鏈脂肪醇漿洗純化）或 JPS61157304A（固溶體分離），以及商品 NACOL 16-98 背後的精餾製程 | (1) 目標雜質為 C17、C18 同系物；(2) 終點 ≤100 ppm；(3) 特定的步驟組合，例如反向或犧牲晶、晶型窗口、衍生化 |
| 產品 | Supelco 68824（≥99.5%）或 Kao、Sasol 98% 級 | C17、C18 各 ≤100 ppm |
| API 製法或用途 | 申請人或他人已公開的前列腺素合成路徑（使用一般級十六醇） | 起始物料 C17/C18 ≤100 ppm，以及由此造成的 API 同系物雜質 ≤ 某限度 |

**客觀技術問題**：如何以簡易、可放大的方式，提供 C17 與 C18 同系物各 ≤100 ppm 的十六醇，使下游 API 的同系物類似物雜質降到 ICH Q3A 的鑑定或界定閾值以下。

### 7.2 各方向風險評級（G2）

| 方向 | 性質 | 風險 | 理由 |
|---|---|---|---|
| 提高精餾板數或回流比 | 常規最佳化 | **高** | Fenske 計算顯示 30–40 板即可，是熟練技術人員可預期的手段（could-would：會這麼做，且有合理成功預期） |
| 多次溶劑再結晶 | 常規最佳化 | **高** | 「重複」屬 MPEP 2144.04 的典型顯而易見類型；而且依 2.2 節推估，方向本身可能無效，反而不利於可據以實施 |
| Zone refining | 已知手段 | 高 | Armarego 已教示 |
| 尿素包合 | 已知手段 | 高（支鏈）／中（同系物，若有數據） | US5380892 已教示尿素用量與選擇性的關係 |
| 脂肪酶 | 已知手段、效果弱 | 高 | 文獻指出選擇性「無法預測」，成功預期低，且效果不足 |
| **反向或犧牲晶結晶（利用 k>1）** | 可能為質變 | **中** | 公知教示是「取晶體」。若能證明 k>1 的發現本身未被揭示，且「棄初晶、取母液」違反常規做法（teaching away：藥典與 Armarego 都以再結晶取晶體） |
| **晶型窗口選擇性結晶（γ/β）** | 質變 | **低–中** | Ventolà 只揭示純物質的晶型；未教示利用晶型差異排斥奇數碳雜質。需要 XRPD 證據與 k 的數量級變化 |
| **衍生化 → 共晶系 → 再生** | 質變（若 k <0.1） | **中** | 衍生化純化醇屬公知（DNB 酯、硼酸酯），所以「用衍生物」本身顯而易見；但「同系物固溶體因此轉為共晶」若屬意外，可主張意外效果 |
| **精餾（去 C18、C14/C15）+ 晶型結晶（去 C17）組合** | 組合發明 | **中** | 需證明協同效果：例如先精餾使 C18 <某值後，C17 的結晶 k 才顯著下降（固溶體三元效應），而非兩者效果的簡單相加 |
| **API 用途或製法**（problem invention） | 問題的發現 | **低–中** | 見 7.4 |

### 7.3 輔助判斷因素證據（G3）

| 證據類型 | 可用素材 | 強度 |
|---|---|---|
| 技術偏見 | AlMamun 1974（C16/C18 固溶體）；Ventolà（C16–C20 連續混晶）；藥典長期接受 90–95% 含量；市售最高等級僅 ≥99.5% | 中（注意：精餾可行性削弱了「做不到」的論點，應改說「業界認為**不必要、不經濟**，且以結晶為主流精製手段時**做不到**」） |
| 長期未解需求 | 單鏈產品數十年停在 98–99.5%；藥典 GC 方法只要求 C16/C18 解析度 | 弱–中（需要「有人想要卻做不到」的證據，例如客戶規格、廠商回覆「無法供應」的書面紀錄，請保存） |
| 他人失敗 | 本輪未找到 | 待補（可以自身的比較例代替：常規結晶 3–5 次後仍 >0.05%） |
| 意外效果 | 待實驗：k 由約 1.2–1.5 降到 <0.2；所需段數由 >10 降到 1–2；收率提升 | **核心**，必須有數據 |
| 商業成功 | API 雜質達標、送審成功 | 申請時通常尚無 |

TIPO 審查基準把「無法預期之功效」、「解決長期存在的問題」、「克服技術偏見」、「商業上的成功」列為輔助性判斷因素【摘要】（[TIPO 基準修正對照](https://www.tipo.gov.tw/wSite/public/Attachment/0/f1751963305280.pdf)）。智慧財產法院實務上，若技術比對已明顯不具進步性，就不再審酌輔助因素（部落格轉述判決，【二手】）。**所以輔助因素只能補強，不能取代技術比對中的區別特徵。**

### 7.4 「簡單」方法的進步性論證（G4）

1. **EPO**：Guidelines G-VII, 5.3 的 could-would approach：問題不在於熟練技術人員**能否**做到，而在於先前技術是否給出教示，使其**會**這麼做。另有 problem invention：**T 2/83（Simethicone tablet）**認為，發現一個未被認識的問題，本身可能使解決方案具進步性，即使解決方案在問題被指出後顯而易見（要旨 I：“The discovery of an unrecognised problem may give rise to patentable subject-matter in spite of the fact that the claimed solution is retrospectively trivial and in itself obvious”）【全文，T 2/83，1984-03-15】。這正對應本案「十六醇同系物 → API 類似物雜質」的認識。
2. **USPTO**：
   - KSR v. Teleflex（2007）允許以常識結合，但 obvious-to-try 需要「有限數量、可預測的解決方案」與合理成功預期（In re Kubin, 2009）。若先前技術顯示固溶體使結晶無效，對「反向結晶」或「晶型窗口」的成功預期就低。
   - **In re Sponnoble, 405 F.2d 578（CCPA 1969）**：發現問題的來源可構成發明的一部分（MPEP 2141.02 III 引述）【依記憶引述，請核對】。
   - Bergstrom 支持純化產品的新穎性，但非顯而易見性仍需另外論證。
3. **TIPO**：審查基準強調應避免「後見之明」。發明「簡單」並不排除進步性。
4. **CNIPA**：《審查指南》第二部分第四章 2.2 指出，發明是否經過艱辛創造不影響進步性判斷；4.2 列出「克服技術偏見」【依記憶引述，請核對】。
5. **JPO**：審查基準第 III 部第 2 章第 2 節 3.2.2 列有「阻害要因」，例如先前技術記載與本發明方向相反的教示。2.2 節推估的「取晶體、k>1 → 再結晶無效」可在此框架下論述【依記憶引述，請核對】。

### 7.5 FTO（G7，與可專利性分開）
- 本輪檢索的先前技術多為已屆期或失效（DE102005040742B4、EP0154363B1、US5672781A 等），**未見有效且直接涵蓋 C16 醇同系物純化的專利**。
- 可能的 FTO 風險：(a) 熔融結晶設備商（Sulzer、GEA）的降膜或靜態結晶製程專利；(b) 衍生化試劑或觸媒製程專利；(c) 前列腺素 API 本身的製程專利（與十六醇純化無關，但實施 API 製法項時需檢查）。
- **FTO 需以有效專利、目標國家另行檢索**，本報告不構成 FTO 意見。

---

## 8. 請求項草案建議

以下為架構範例，參數範圍必須以實驗數據支持後再填入。

### 8.1 獨立方法項（方向 A + B 組合，上位化適中）

> **請求項 1**：一種純化 1-十六醇的方法，該 1-十六醇含有 1-十七醇及 1-十八醇作為同系物雜質，該方法包含：
> (a) 使該 1-十六醇進行減壓精餾，得到 1-十八醇含量降低的十六醇餾分；以及
> (b) 使該十六醇餾分進行部分結晶，分離首先析出、且 1-十七醇含量高於該餾分的固相，回收液相（或母液）部分作為產物；
> 其中所得產物中 1-十七醇及 1-十八醇的含量各為 0.01%（GC 面積%）以下。

- 新穎性：低風險。
- 進步性：中風險，關鍵在 (b) 的反向操作與 k 數據。
- 揭露要求：須說明 GC 方法、各步驟條件，以及至少一個實施例與多個比較例。
- 支持要求：「部分結晶」的範圍須有溫度、析出比例等數據支持。

### 8.2 附屬項層次
- 精餾理論板數 ≥20（或 25–60）、回流比、塔頂壓力 1–20 mbar、塔底溫度 ≤220 °C。
- 步驟 (b) 的析出固相比例為進料的 5–30 wt%；結晶溫度為液相線溫度以下 0.5–3 °C。
- 步驟 (b) 在溶劑中進行，溶劑選自 C1–C3 醇、丙酮、乙腈、正己烷，或其與水的混合物；溶劑與醇的比例。
- 加入 γ 型種晶或晶型控制添加物（具體化合物需實驗選定）。
- 進一步包含：以尿素包合除去支鏈異構物的步驟。
- 產物中 C14-OH、C15-OH 各 ≤0.05%，支鏈 C17 ≤0.01%。
- 精餾與結晶的順序對調，或重複 1–2 次。

### 8.3 衍生化路線的獨立項（方向 C，可作為分案）
> 一種製備 1-十六醇的方法，包含：使含 C17/C18 同系物的 1-十六醇與 [芳香族羧酸或其衍生物] 反應形成酯；使該酯結晶；將結晶酯水解或醇解，得到 C17、C18 各 ≤0.01% 的 1-十六醇。

風險：中。須以數據證明酯體系的 k 遠小於醇體系。

### 8.4 產品項
> 一種 1-十六醇，其中 1-十七醇及 1-十八醇的含量依 [特定 GC 方法] 測定各為 0.01% 以下。

- 寫法依據：T 43/18 獲認可具新穎性的請求項是「less than 25 ppm 14-hydroxycodeinone **as determined by the HPLC method of Example 6**」。ppm 上限應綁定說明書實施例中完整記載的分析方法（管柱、條件、LOQ）【全文】。

- 風險：EPO 新穎性取決於市售標準品實測（G 1/23），進步性高風險（精餾可達）。
- USPTO 依 MPEP 2144.04 預期會收到顯而易見性核駁。
- **建議作為附屬或分案的備位，不要作為主力**。
- Product-by-process（以請求項 1 的方法所得之 1-十六醇）：EPO、CNIPA、TIPO 以產品本身判斷新穎性，產品與先前技術相同時無新穎性；USPTO 也以產品本身判斷可專利性。**幾乎沒有額外價值**。

### 8.5 用途或製法項（最重要的護城河）
> 一種製備 [前列腺素 API 或中間體名稱] 的方法，包含使 1-十六醇（或其活化衍生物，如 cetyl halide、cetyl sulfonate、cetyl ester）與 [中間體] 反應的步驟，其特徵在於所使用的 1-十六醇中，1-十七醇及 1-十八醇的含量各為 0.01% 以下，使所得 [API] 中的 C17 及 C18 同系物類似物雜質各為 [0.05%／0.10%] 以下。

- 新穎性：低風險。
- 進步性：低–中，依賴 problem invention 及「下游無法清除」的數據。
- 建議附屬項：結合 API 純化步驟仍無法清除同系物的比較例；ICH Q3A 鑑定閾值的對照。

### 8.6 分案佈局建議
- **母案**：純化方法（8.1）+ API 製法（8.5）。
- **分案 1**：衍生化路線（8.3）。
- **分案 2**：產品項及分析方法（若 GC 方法具新穎性，例如特定衍生化 + 大容量進樣方法；分析方法專利價值有限，可改以營業秘密保護）。
- **營業秘密**：精餾的實際操作參數。專利只寫到足以「可據以實施」的程度即可。

---

## 9. 實驗與數據準備清單

### 9.1 分析方法（先做，E1／E2）
- **GC-FID**，建議兩種方法互相驗證：
  - 方法 1：非極性管柱（DB-1、DB-5 類，30 m × 0.32 mm × 0.25–1.0 μm）；以 BSTFA 或 MSTFA 進行 TMS 化，或以乙酸酐乙醯化，消除 OH 造成的拖尾。
  - 方法 2：極性 wax 管柱，直接進樣。
- **LOQ 目標 ≤0.005%（50 ppm）**：
  - 標準添加法：在高純 C16 中添加 C17、C18 標準品 10–500 ppm。
  - 確認 C16 主峰在超載條件下拖尾不覆蓋 C17。可採大進樣量並以 C17 視窗做 Deans switch 或 heart-cut，必要時用 GC-MS SIM（TMS 醚的 [M−15]⁺）。
  - 系統適用性：C16/C17 解析度 ≥2.0（建議）。
- **支鏈 C17 的區分**：iso 與 anteiso C17 醇的滯留時間位於 n-C16 與 n-C17 之間，需取得標準品或以 GC-MS 碎片確認。
- 本輪未找到任何公開 LOQ ≤0.01% 的 C16 醇同系物方法（PerkinElmer 依 USP 的應用文件僅為一般含量方法【摘要】[PerkinElmer](https://perkinelmer.com/libraries/app-gc-npi-usp-nf-cetyl-alcohol)）。**這可作為知識缺口，也可能具獨立的技術價值。**
- 依 ICH Q2(R2) 驗證：專一性、LOD/LOQ、線性、準確度、精密度、耐變性。

### 9.2 相行為基礎數據
1. C16/C17、C16/C18 在 0–2 mol% 雜質範圍的 DSC 液相線與固相線，**計算實測 k₀**，並與第 2.2 節推估（約 1.2、約 1.5）比較。
2. XRPD：產物、初晶、母液固化物的晶型（γ、β、rotator），以及隨溫度變化的 VT-XRPD。
3. 若做衍生物：C16/C17、C16/C18 的 DNB 酯（或其他候選）二元相圖與 k₀。

### 9.3 比較例矩陣（建議至少 3 批、同一起始料：C17 約 0.15%、C18 約 0.13%）

| 編號 | 方法 | 預期作用 |
|---|---|---|
| CE1 | 乙醇（或丙酮、己烷）再結晶 ×1、×3、×5，取晶體 | 證明常規結晶無效，甚至富集 C17/C18 |
| CE2 | Zone refining ×10 pass | 證明 k 接近 1 |
| CE3 | 常規真空精餾（10 板） | 證明 C18 可降、C17 不足 |
| CE4 | 高板數精餾（30–40 板），單獨 | 定義「常規最佳化」可達的水準與收率代價（**這一組最關鍵：若它本身就能達標且收率可接受，方向 B、C 必須顯示收率、能耗或段數的顯著優勢**） |
| CE5 | 尿素包合（化學計量不足） | 支鏈去除效果；同系物效果 |
| EX1 | 本發明：精餾（中等板數）＋反向或犧牲晶結晶 | 達標與收率 |
| EX2 | 本發明：晶型窗口結晶（附 XRPD） | k 的數量級變化 |
| EX3 | 本發明：衍生化路線 | k <0.2 的證據 |

每組記錄：C14、C15、支鏈 C17、n-C17、n-C18、烯烴、醛、醚、收率、能耗或時間。

### 9.4 放大與下游
- 放大批次至少 1 批 ≥1 kg（實驗室）＋ 1 批 pilot 規模，數據放進說明書。
- **下游 API 試驗（用途項的核心證據）**：
  - 以一般級（C17 0.15%、C18 0.13%）與本發明級分別製備 API。
  - 追蹤 C17、C18 類似物雜質在各中間體與最終 API 中的含量，證明下游結晶或層析清除率很低（purge factor 接近 1）。
  - 這組數據同時支持技術問題、意外效果，以及 ICH Q11 起始物料的控制策略。

### 9.5 先前技術防禦
- 在申請前購入 Supelco 68824、Larodan、Sigma 99%、NACOL 16-98、KALCOL 6098 等，以 9.1 的方法實測 C17、C18 並留存。
- 若均 >100 ppm，可寫入說明書作為「市售最高等級亦未達成」的證據；若有任一達標，必須調整產品項策略。

---

## 10. 知識缺口、待調閱全文清單、付費資料庫補查檢索式

### 10.1 知識缺口
1. C16/C17 二元固液相圖（未找到），以及兩系統低濃度端的實測 k₀。
2. C16 醇衍生物（各類酯、胺基甲酸酯）同系物二元相行為。
3. 市售高純品的實際 C17/C18 含量。
4. Ziegler 級 C16 醇的 C17 含量（向 Sasol、INEOS 等索取 CoA）。
5. 前列腺素 API 下游對同系物類似物的 purge factor（屬申請人自有數據）。
6. 公開文獻中 C16 醇同系物 GC 方法的 LOQ。
7. ICH Q11 文件中，起始物料同系物轉成 API 類似物雜質的具體案例：本輪只找到一般原則（EMA reflection paper：需記錄足夠純化步驟以理解雜質 fate & purge；[EMA](https://ema.europa.eu/en/documents/scientific-guideline/reflection-paper-requirements-selection-and-justification-starting-materials-manufacture-chemical-active-substances_en.pdf)、[FDA Q11 Q&A](https://www.hhs.gov/guidance/sites/default/files/hhs-guidance-documents/FDA/Q11-Development-and-Manufacture-of-Drug-Substances--Questions-and-Answers-%28Chemical-Entities-and-Biotechnological-Biological-Entities%29.pdf)）。脂肪酸或脂肪醇試劑造成 API 同系物雜質的公開案例未找到。

### 10.2 待調閱全文清單（優先順序）

2026-11-30 已補讀，詳見 [`hexadecanol-fulltext-review-10-2.md`](hexadecanol-fulltext-review-10-2.md)。✅ 表示已讀全文，⬜ 表示仍待人工處理。

1. ✅ JPS61157304A：神戶製鋼的壓力晶析，例示全為芳香族，屬 Y 級。圖式未取得（需到 J-PlatPat）。
2. ✅ DE102005040742B4：Sasol，針對 C18–C60 蠟醇的直鏈與支鏈分離，屬 A 級。
3. ✅ US4670606（EP0154363 同族）：Chimica Augusta；兩餾分平均分子量不變（不分鏈長）。⬜ EP 版原文（優先度低）。
4. ✅ US5338519、US5380892、US3950371。
5. ✅ US3028435A、DE1202262B（後者有 C16 雜質 8% → 0.2% 的實施例，但雜質不是同系物）。
6. ✅ CN108516924A：號碼正確，屬 A 級；2022-04-15 已被駁回。
7. ✅ Ventolà Chem. Mater. 2002、PCCP 2002（C19/C20）、PCCP 2003，以及額外取得的 PCCP 2004（C18/C20）。⬜ AlMamun JAOCS 1974、⬜ JCED 10.1021/acs.jced.5b00330（出版商主機被封鎖）。
8. ✅ USP35、Ph. Eur. 0540（BP 2013 轉載版）、JP 19 セタノール：三者都沒有個別同系物限度。⬜ 現行 USP（已新增相關醇限度試驗，原文未取得）、⬜ 現行 Ph. Eur. 11、⬜ ChP 十六醇。
9. ✅ T 990/96、T 1085/13、T 43/18、T 2/83、G 1/92、G 1/23。⬜ MPEP 2144.04 VII、2141.02 III；⬜ In re Bergstrom、In re Cofer、In re Sponnoble（美國法源主機被封鎖）。

### 10.3 付費資料庫補查檢索式

**Derwent Innovation／PatBase（英文）**
```
(TI,AB,CLMS=(hexadecanol OR "cetyl alcohol" OR "palmityl alcohol" OR "hexadecan-1-ol" OR "C16 alcohol" OR "C16 fatty alcohol")
 AND (heptadecanol OR octadecanol OR "stearyl alcohol" OR homolog* OR homologue* OR "chain length" OR "odd carbon" OR "single cut")
 AND (purif* OR crystalli* OR distill* OR fractionat* OR "solid solution" OR "mixed crystal" OR adduct* OR inclusion))
```
```
CPC=(C07C29/74 OR C07C29/76 OR C07C29/78 OR C07C29/80 OR C07C29/82 OR C07C29/84 OR C07C29/86 OR C07C29/88 OR C07C29/90 OR C07C29/92 OR C07C29/94)
 AND C07C31/125 AND (purity OR "99.9" OR ppm)
```
CPC 定義請先在 Espacenet CPC 瀏覽器核實：29/74 為一般醇的分離、純化或安定化；其下各子組分別為結晶、蒸餾、萃取、吸附、化學處理及形成錯合物等。本輪未逐一核實子組定義。
```
CPC=(B01D9/00 OR B01D9/0004 OR B01D9/0013) AND TAC=(fatty alcohol* OR alkanol* OR cetyl OR stearyl)
```

**STN／CAS SciFinder（物質＋概念）**
- 物質：36653-82-4（C16-OH）、1454-85-9（C17-OH）、112-92-5（C18-OH），各以 role = PUR（purification）或 PREP 檢索，再與 “solid solution”、“phase diagram”、“distribution coefficient”、“zone melting”、“melt crystallization” 交集。
- 衍生物：hexadecyl 3,5-dinitrobenzoate、hexadecyl benzoate、hexadecyl hydrogen phthalate 等的相圖。
- API 端：以申請人的前列腺素 API 結構做 substructure 檢索，限 C16 鏈；交集 “impurit*” 與 “homolog*”。

**J-PlatPat（日）**
```
(セチルアルコール+セタノール+ヘキサデカノール+ヘキサデシルアルコール)*(ヘプタデカノール+オクタデカノール+ステアリルアルコール+同族体+炭素数)*(精製+晶析+蒸留+固溶体+混晶+包接)
```
FI：C07C29/74～29/94、C07C31/125。

**CNIPA／SooPAT（中）**
```
(十六醇 OR 鲸蜡醇 OR 十六烷醇 OR 棕榈醇) AND (十七醇 OR 十八醇 OR 硬脂醇 OR 同系物 OR 碳链) AND (提纯 OR 精制 OR 精馏 OR 结晶 OR 熔融结晶 OR 固溶体 OR 包合)
```
```
(高纯 OR 99.9% OR ppm) AND 脂肪醇 AND (单一碳链 OR 单碳醇)
```

**KIPRIS（韓）**
```
(세틸알코올 OR 헥사데칸올 OR 세탄올) AND (스테아릴알코올 OR 옥타데칸올 OR 헵타데칸올 OR 동족체) AND (정제 OR 결정화 OR 증류)
```

**TIPO 全球專利檢索系統（台）**
```
(十六醇 OR 鯨蠟醇 OR 十六烷醇) AND (十七醇 OR 十八醇 OR 硬脂醇 OR 同系物) AND (純化 OR 精製 OR 結晶 OR 蒸餾)
```

**DEPATISnet（德）**
```
(Cetylalkohol OR Hexadecanol OR Palmitylalkohol) AND (Stearylalkohol OR Octadecanol OR Heptadecanol OR Homolog?) AND (Reinigung OR Kristallisation OR Mischkristall OR Destillation OR Schmelzkristallisation)
```

**申請人組合（C6）**
```
PA=(Sasol OR Condea OR "RWE-DEA" OR Kao OR "KLK Oleo" OR Emery OR BASF OR Cognis OR Henkel OR Croda OR "Musim Mas" OR Ecogreen OR Godrej OR VVF OR Wilmar OR Shell OR "Zhejiang Jiahua" OR "Fujian Zhongrun" OR "Sinolight")
 AND CPC=(C07C29/74 OR C07C29/76 OR C07C29/78 OR C07C29/80 OR C07C29/82 OR C07C29/84 OR C07C29/86 OR C07C29/88 OR C07C29/90 OR C07C29/92 OR C07C29/94) AND TAC=(C16 OR hexadecanol OR cetyl)
```

**類比延伸（結合動機來源）**
```
(palmitic AND stearic AND (separation OR fractionation) AND (crystalli* OR "solid solution"))
(n-alkane* AND homolog* AND (melt crystallization OR "zone refining") AND ppm)
("heptadecanoic acid" OR margaric) AND removal AND (palmitic OR hexadecanoic)
```

---

### 本輪實際存取的主要來源
- [EPO Case Law I.C.6.2.4](https://www.epo.org/en/legal/case-law/2022/clr_i_c_6_2_4.html)；[T 1085/13 決定](https://www.epo.org/boards-of-appeal/decisions/pdf/t131085eu1.pdf)；[Legal 500 評論（含 T 43/18）](https://www.legal500.com/intelligence/european-union/intellectual-property/purely-novel)；[Kluwer Patent Blog](https://legalblogs.wolterskluwer.com/patent-blog/t108513-a-crystal-clear-test-for-purity/)；[Reddie](https://reddie.co.uk/?p=3439)；[OJ EPO 2001, 319](https://epo.org/en/legal/official-journal/2001/07/p319.html)
- [In re Bergstrom, 427 F.2d 1394](https://m.openjurist.org/427/f2d/1394)；[MPEP 2144](https://www.uspto.gov/web/offices/pac/mpep/s2144.html)；[BlueIron 對 MPEP 2144.04 的整理](https://blueironip.com/ufaqs/how-does-the-purification-of-an-old-product-impact-its-patentability/)
- [TIPO 審查基準相關檔](https://www.tipo.gov.tw/wSite/public/Attachment/0/f1751963305280.pdf)
- [USP35 Cetyl Alcohol](https://www.drugfuture.com/Pharmacopoeia/USP35/data/v35300/usp35nf30s0_m14700.html)；[BP2013 Cetostearyl alcohol](https://www.drugfuture.com/Pharmacopoeia/BP2013/data/7989.html)
- [Kao KALCOL 6098](https://chemical.kao.com/en/products/B0002282_en)；[Sasol NACOL/NAFOL 型錄](https://edge.sitecorecloud.io/sasolchemic3a30-sasol-prod-a414/media/project/sasol/sasolchemicals/documents/pdfs/application/0280_sas-br-nacol-nafol_web.pdf)；[Supelco 68824](https://sigmaaldrich.com/CA/en/product/sial/68824)；[Larodan via Labmix24](https://labmix24.com/en/products/LA-40-1600-9)
- [JPS61157304A](https://patents.google.com/patent/JPS61157304A/enExample)；[DE102005040742B4](https://patents.google.com/patent/DE102005040742B4/de)；[EP0154363B1](https://patents.google.com/patent/EP0154363B1/cs)；[EP2522650B1](https://data.epo.org/gpi/EP2522650B1)；[US5672781](https://patents.google.com/patent/US5672781)；[US2746984](https://patents.google.com/patent/US2746984)；[US2355335](https://patents.google.com/patent/US2355335)；[CN101260024A](https://patents.google.com/patent/CN101260024A)
- [Ventolà, Chem. Mater.](https://dspace.library.uu.nl/bitstream/handle/1874/14259/10.1021-cm011010h.pdf?sequence=1)；[AlMamun JAOCS 1974](https://zendy.io/title/10.1007/bf02632901)；[JCED SLE](https://trc.nist.gov/ThermoML/10.1021/acs.jced.5b00330.html)；[Thermochim. Acta](https://trc.nist.gov/ThermoML/10.1016/j.tca.2014.05.022.html)；[Fluid Phase Equilib.](https://trc.nist.gov/ThermoML/10.1016/j.fluid.2011.01.028.html)；[JCED 蒸氣壓](https://trc.nist.gov/ThermoML/10.1021/je0503857.html)；[R. miehei 選擇性](https://pubmed.ncbi.nlm.nih.gov/10861401/)；[尿素包合穩定性](https://link.springer.com/article/10.1007/BF00846973)
