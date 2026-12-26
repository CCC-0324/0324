// 把模擬層打包成 Node 可載入的模組（JSON 由 esbuild 內嵌）
import * as esbuild from 'esbuild';
export async function loadSim(out = '.tmp/sim.mjs') {
  await esbuild.build({ stdin: { contents: `export * from './src/sim/world.js'; export * from './src/sim/const.js'; export { Bot } from './src/sim/bot.js'; export * as souls from './src/sim/souls.js'; export * as waves from './src/sim/waves.js';`, resolveDir: process.cwd() }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
  return out;
}
