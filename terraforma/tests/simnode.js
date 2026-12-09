// Loads the worker simulation source from index.html into a Node VM so the
// simulation can be unit-tested without a browser.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
function loadSim() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const m = html.match(/<script id="sim-src" type="text\/plain">([\s\S]*?)<\/script>/);
  const out = [];
  const self = { postMessage: (msg) => out.push(msg), onmessage: null };
  const ctx = { self, performance, console, setInterval: () => 0, clearInterval: () => {}, setTimeout, Math, Float32Array, Float64Array, Int32Array, Uint8Array, Uint16Array, Map, Set, Array, Object, JSON };
  vm.createContext(ctx);
  vm.runInContext(m[1] + '\n;globalThis.__get = (name) => eval(name);', ctx, { filename: 'sim.js' });
  const api = new Proxy({}, { get: (_, k) => ctx.__get(k) });
  return { ctx, self, out, api };
}
module.exports = { loadSim };
