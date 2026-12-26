// 打包成單一 HTML：JS 壓縮、資產 base64 內嵌，不連任何外部資源
import * as esbuild from 'esbuild'; import fs from 'node:fs'; import path from 'node:path';
export async function build({ out = 'dist/index.html', minify = true } = {}) {
  const r = await esbuild.build({ entryPoints: ['src/core/main.js'], bundle: true, minify, format: 'iife', target: ['safari16', 'chrome110'], write: false, legalComments: 'none', loader: { '.css': 'text' }, define: { __BUILD__: JSON.stringify(process.env.BUILD_ID || 'dev') }, plugins: [{ name: 'glsl-min', setup(b) { if (!minify) return; b.onLoad({ filter: /src\/render\/.*\.js$/ }, a => { let s = fs.readFileSync(a.path, 'utf8'); return { contents: s, loader: 'js' }; }); } }], logLevel: 'error' });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), css = fs.readFileSync('src/ui/style.css', 'utf8'); const A = f => fs.readFileSync(path.join('assets', f)).toString('base64');
  const assets = { atlas: 'atlas.webp', sprites: 'sprites.webp', decals: 'decals.webp', noise: 'noise.webp', models: 'models.bin' }; for (const f of fs.readdirSync('assets')) if (/^(g(\d.*|detail)|p\d\d|t_\w+)\.webp$/.test(f)) assets[f.replace('.webp', '')] = f;
  const font = [['HY', 'font-title.woff2'], ['HYB', 'font-body.woff2']].map(([n, f]) => `@font-face{font-family:${n};src:url(data:font/woff2;base64,${A(f)}) format("woff2");font-display:block}`).join('') + `:root{${fs.readdirSync('assets').filter(f => /^u_\w+\.webp$/.test(f)).map(f => `--u-${f.slice(2, -5)}:url(data:image/webp;base64,${A(f)})`).join(';')}}`;
  const html = `<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><title>百鬼夜行</title>
<meta name="claude:search" content="百鬼夜行：東方夜色的召喚師軍團動作遊戲。提著燈走進黑夜，把倒下的敵人變成發光的夥伴，從十隻滾到一百隻，打過三個場景與三個大魔王。A dark, glowing summoner horde-survivor game playable on phones and tablets.">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="theme-color" content="#070B14">
<style>${font}${css}</style></head><body><canvas id="c"></canvas><div id="ui"></div>
${Object.entries(assets).map(([k, f]) => `<script type="text/plain" id="a-${k}">${A(f)}</script>`).join('\n')}
<script>${js}</script></body></html>`;
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html); return { bytes: Buffer.byteLength(html), js: js.length };
}
if (process.argv[1]?.endsWith('build.mjs')) { const t = Date.now(), out = process.argv[2] || 'dist/index.html', r = await build({ out }); console.log(`${out} ${(r.bytes / 1048576).toFixed(2)} MB（JS ${(r.js / 1024).toFixed(0)} KB） ${Date.now() - t} ms`); }
