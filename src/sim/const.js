// 模擬層共用常數。不得 import three。
export const DT = 1 / 30;
export const MA = 100, ME = 200, NU = 301; // 0..99 召喚物, 100..299 敵人, 300 Boss
export const BOSS = 300;
export const MP = 256, MC = 64, MZ = 64, MM = 12, EV = 2048;
// 單位狀態
export const S = { FREE: 0, ATK: 1, RISE: 2, MERGE: 3, ROOT: 4, GONE: 5, SAC: 6, DIVE: 7, STUN: 8, CAST: 9, FUSE: 10, HY: 11, SPECIAL: 12, DIE: 13 };
// 動作編號（與 art/ 輸出的 clip 順序一致）
export const C = { IDLE: 0, WALK: 1, ATK: 2, HIT: 3, DIE: 4, RISE: 5 };
export const F = { LANTERN: 0, FOX: 1, LION: 2, CROW: 3, BELL: 4 };
export const E = { GRUNT: 0, SHIELD: 1, CASTER: 2, ASSASSIN: 3, BOMBER: 4, EXORCIST: 5 };
export const PH = { PLAY: 0, BOSS: 1, CLEAR: 2, DEAD: 3, WIN: 4 };
// 事件：模擬 → 畫面與聲音
export const T = {
  HIT: 1, KILL: 2, SOUL: 3, BEAM: 4, CONV: 5, RISE: 6, MERGE: 7, MERGED: 8, ALLYDIE: 9, SHOT: 10, BOOM: 11,
  CHARGE: 12, SAC: 13, SACBOOM: 14, SACEND: 15, HY: 16, HYSWEEP: 17, HYEND: 18, SIG: 19, WARN: 20, ZONE: 21,
  PHURT: 22, BOSSIN: 23, BOSSHIT: 24, BOSSDIE: 25, UPG: 26, STAGE: 27, CLEAR: 28, DEAD: 29, WIN: 30, CHARM: 31, UNCHARM: 32,
  GULP: 33, SPIT: 34, SPLIT: 35, FULL: 36, SWING: 37, SPAWN: 38, BLOCK: 39, ROOT: 40, SLAM: 41, RUSH: 42, SHIELDBREAK: 43, DIVE: 44, CHOSEN: 45,
};
export const CONV_T = 0.88;  // 屍體被光射中到變成我方
export const RISE_T = 0.55;
export const SUP_T = 2.0; // 四階合成時，陣內敵人沉進墨裡的秒數
export const MERGE_T = 0.55;
export const HY_T = 8, HY_IN = 1.1, HY_OUT = 6.4, HY_SW = [[1.1, 1.55], [2.65, 1.55], [4.5, 1.9]]; // 每一掃的開始與長度；第二、三掃之間停一拍
export const CHARGE_T = 3, CHARGE_CD = 8, SAC_CD = 12, SAC_N = 20, SAC_MIN = 30, SAC_STEP = 0.045;
export const skin = s => s < 0.42 ? 0 : s < 0.73 ? 1 : 2; // 小鬼的樣子：鬼面、破傘、牛頭（數值相同，只有外表不同）
