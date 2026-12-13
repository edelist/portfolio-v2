// Render the card logos from their SVG sources into the PNGs the page loads.
//
//   node tools/logos.mjs                 every assets/logos/src/*.svg
//   node tools/logos.mjs red-hat kyrall  just these
//
// Each logo shows in a 15x15 box (fit=contain). This writes it at 1x, 2x, 3x
// and 4x — name.png, name@2x.png, name@3x.png, name@4x.png — which
// <photo-slot hidpi="4"> picks between by screen density.
//
// The PNGs are screenshots of the SVG drawn by an <img> in exactly that box, on
// a transparent page, at each density: the browser's own rendering, so where a
// logo sits on whole pixels the page shows what it showed from the SVG, at
// about 1 KB a file instead of up to 700 KB of auto-traced paths. (Where a card
// lands on a fractional pixel — phones, the 1100–1260px scaled timeline — the
// PNG is resampled and a fine mark reads a touch softer than the SVG did.)
// The 2px corner radius is left to the page, which clips the PNG as it clipped
// the SVG; clipping here too would round the corners twice.
//
// Uses the installed Google Chrome, headless (set CHROME to another binary if
// needed). No npm packages.
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BOX = 15, SCALES = [1, 2, 3, 4];
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'logos');
const names = process.argv.slice(2).length ? process.argv.slice(2)
  : readdirSync(join(dir, 'src')).filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4));
for (const n of names) if (!/^[a-z0-9-]+$/.test(n)) throw new Error('logo names are lowercase letters, digits and dashes: ' + n);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const profile = mkdtempSync(join(tmpdir(), 'logos-'));
const port = 9222 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0;
const pending = new Map();
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const m = { id: ++id, method, params }; if (sessionId) m.sessionId = sessionId;
  pending.set(m.id, { res, rej }); ws.send(JSON.stringify(m));
});
try {
  let ver;
  for (let i = 0; i < 50 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); } }
  if (!ver) throw new Error('Chrome did not start: ' + CHROME);
  ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable');
  await s('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  for (const name of names) {
    const svg = 'data:image/svg+xml;base64,' + readFileSync(join(dir, 'src', name + '.svg')).toString('base64');
    for (const k of SCALES) {
      await s('Emulation.setDeviceMetricsOverride', { width: 64, height: 64, deviceScaleFactor: k, mobile: false });
      // the same box <photo-slot> draws: a 15px square, img 100% x 100% object-fit:contain
      const { exceptionDetails } = await s('Runtime.evaluate', { awaitPromise: true, expression: `(async () => {
        document.documentElement.style.background = 'transparent';
        document.body.style.cssText = 'margin:0;background:transparent';
        document.body.innerHTML = '<div style="position:absolute;left:8px;top:8px;width:${BOX}px;height:${BOX}px;overflow:hidden;display:flex;align-items:center;justify-content:center">'
          + '<img style="width:100%;height:100%;display:block;object-fit:contain" src="${svg}"></div>';
        const img = document.querySelector('img'); await img.decode();
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); })()` });
      if (exceptionDetails) throw new Error(name + ': ' + exceptionDetails.text);
      const { data } = await s('Page.captureScreenshot', { format: 'png', clip: { x: 8, y: 8, width: BOX, height: BOX, scale: 1 } });
      writeFileSync(join(dir, k === 1 ? `${name}.png` : `${name}@${k}x.png`), Buffer.from(data, 'base64'));
    }
    console.log(name);
  }
} finally {
  try { ws && ws.close(); } catch {}
  chrome.kill('SIGTERM');
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
