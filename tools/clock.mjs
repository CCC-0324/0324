// 工作時鐘：只累計實際工作的時間；相鄰兩次紀錄相隔超過 45 分鐘，視為中斷，不計入
import fs from 'node:fs';
const FILE = 'worklog.tsv', TOTAL = 24, GAP = 45 * 60e3;
const PHASES = [[1.5, 'A 骨架與壓力測試'], [5, 'B 核心玩法'], [8, 'C 美術樣板'], [13, 'D 全內容'], [22.5, 'E 美術優化循環'], [24, 'F 凍結與交付']];
const [cmd = 'status', ...note] = process.argv.slice(2);
if (cmd === 'tick') fs.appendFileSync(FILE, `${Date.now()}\t${note.join(' ')}\n`);
const t = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').trim().split('\n').map(l => +l.split('\t')[0]) : [];
if (cmd === 'status' && t.length) t.push(Date.now());
let ms = 0;
for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] <= GAP) ms += t[i] - t[i - 1];
const h = ms / 36e5, p = PHASES.find(([end]) => h < end);
console.log(`已工作 ${h.toFixed(2)} / ${TOTAL} 小時｜${p ? `階段 ${p[1]}，此階段到 ${p[0]} 小時為止` : 'TIME_UP'}`);
