// Shared Playwright harness: opens index.html via file:// and serves the
// jsdelivr three.js URLs from node_modules when the CDN is unreachable.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const THREE_DIR = path.join(ROOT, 'node_modules', 'three');

async function launch(opts = {}) {
  const args = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'];
  const browser = await chromium.launch({ args: args.concat(opts.args || []) });
  const context = await browser.newContext({
    viewport: opts.viewport || { width: 1280, height: 720 },
    deviceScaleFactor: opts.dpr || 1,
  });
  await context.route(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/(.*)$/, async (route) => {
    const m = route.request().url().match(/three@[^/]+\/(.*)$/);
    const file = path.join(THREE_DIR, m[1]);
    if (fs.existsSync(file)) {
      await route.fulfill({ status: 200, body: fs.readFileSync(file),
        headers: { 'content-type': 'application/javascript', 'access-control-allow-origin': '*' } });
    } else {
      await route.fulfill({ status: 404, body: 'not found' });
    }
  });
  const page = await context.newPage();
  const logs = [];
  page.on('console', (m) => logs.push({ type: m.type(), text: m.text() }));
  page.on('pageerror', (e) => logs.push({ type: 'pageerror', text: String(e && e.stack || e) }));
  return { browser, context, page, logs };
}

// Without parameters the game opens on its start menu; tests skip it with play=1
// unless they ask for the menu explicitly.
function fileUrl(q = '', { menu = false } = {}) {
  if (!menu && !/[?&](play|seed|difficulty|autoplay)=/.test(q)) q = (q ? q + '&' : '?') + 'play=1';
  return 'file://' + path.join(ROOT, 'index.html') + q;
}

module.exports = { launch, fileUrl, ROOT };
