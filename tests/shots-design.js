/* Screenshots of the Design step against the stand-in PRTG, for looking at the layout (not a test).
   node shots-design.js <folder>    writes design-1-tiles.png ... design-7-native-size.png */
const { spawn } = require('child_process');
const path = require('path');
const { chromium } = require('playwright');
const PORT = 8766, BASE = 'http://127.0.0.1:' + PORT, OUT = process.argv[2] || '.';
const PYTHON = process.platform === 'win32' ? 'python' : 'python3';
const EXT = path.resolve(__dirname, '..', 'extension');
const mock = (p) => fetch(BASE + p).then((r) => r.text());
(async () => {
  const server = spawn(PYTHON, [path.join(__dirname, 'mock-prtg.py'), EXT, String(PORT)], { stdio: 'ignore' });
  let browser;
  try {
    for (let i = 0; i < 50; i++) { try { await mock('/__state'); break; } catch (e) { await new Promise((r) => setTimeout(r, 100)); } }
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1600, height: 950 } });
    const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(BASE + '/ext/app.html');
    await page.evaluate(() => localStorage.clear()); await page.reload();
    await mock('/__reset?next=10&items={}'); await mock('/__mode?m={}');
    await page.fill('#pushserver', BASE); await page.fill('#pushuser', 'testuser'); await page.fill('#pushsecret', 'test-passhash');
    await page.evaluate(() => PUSHAPI.connect());
    await page.waitForFunction(() => PUSHAPI.state.maps && PUSHAPI.state.objFile && !document.getElementById('pushconnect').disabled, null, { timeout: 20000 });
    await page.evaluate(() => document.getElementById('mDash').click());
    await page.evaluate(() => { const b = [].find.call(document.querySelectorAll('#dtabs button'), (x) => /Design/.test(x.textContent)); if (b) b.click(); });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(OUT, 'design-1-tiles.png') });
    await page.evaluate(() => DASHAPI.add('tpl:table'));
    await page.waitForFunction(() => { const h = document.querySelector('#dfbar .tplhost > div'); return !!(h && h.shadowRoot && h.shadowRoot.querySelector('.bar .t')); }, null, { timeout: 10000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, 'design-2-bar.png') });
    await page.evaluate(() => { const sr = document.querySelector('#dfbar .tplhost > div').shadowRoot; [].find.call(sr.querySelectorAll('button.t'), (x) => /^Looks/.test(x.textContent)).click(); });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, 'design-3-menu.png') });
    await page.evaluate(() => DASHAPI.add('fence'));
    await page.waitForFunction(() => { const h = document.querySelector('#dfbar .tplhost > div'); return !!(h && h.shadowRoot && /Line/.test(h.shadowRoot.textContent)); }, null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, 'design-4-fence.png') });
    await page.evaluate(() => { document.getElementById('showexisting').click(); });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, 'design-5-native-list.png') });
    await page.evaluate(() => DASHAPI.addObject({ cat: 'Gauges', name: 'Gauge A', value: 'a.htm', target: { id: 1, name: 'Local Probe' } }));
    await page.waitForTimeout(600);
    await page.evaluate(() => { [].find.call(document.querySelectorAll('#dfbar button.fb-w'), (b) => b.textContent === 'Device').click(); });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, 'design-6-native-device.png') });
    await page.evaluate(() => { [].find.call(document.querySelectorAll('#dfbar button.fb-w'), (b) => b.textContent === 'Size').click(); });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, 'design-7-native-size.png') });
    console.log(errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  } finally { if (browser) await browser.close(); server.kill(); }
})();
