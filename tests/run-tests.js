/* Push and Undo tests for PRTG Map Studio, run against mock-prtg.py instead of a real PRTG.
   The app is loaded as a normal web page from the stand-in server (not as an installed extension),
   with test-only login values. Run from this folder: node run-tests.js   (see README.md) */
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const PORT = Number(process.env.PORT || 8765);
const BASE = 'http://127.0.0.1:' + PORT;
const PYTHON = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const EXT = process.env.EXT_DIR ? path.resolve(process.env.EXT_DIR) : path.resolve(__dirname, '..', 'extension');

const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n     ' + JSON.stringify(detail))); }
const mock = (p) => fetch(BASE + p).then((r) => r.text());
const calls = (log) => log.filter((l) => /addobjecttomap|deletesubobject|editmapobject/.test(l.path))
  .map((l) => l.path.replace('/api/', '').replace('.htm', '') + (l.q.subid ? '(' + l.q.subid + ')' : '') + (l.q.mapobject_ ? '[' + l.q.mapobject_ + ']' : ''));

async function waitForServer() {
  for (let i = 0; i < 50; i++) { try { await mock('/__state'); return; } catch (e) { await new Promise((r) => setTimeout(r, 100)); } }
  throw new Error('the stand-in PRTG did not start (is Python installed? set PYTHON=...)');
}

(async () => {
  const server = spawn(PYTHON, [path.join(__dirname, 'mock-prtg.py'), EXT, String(PORT)], { stdio: 'inherit' });
  let browser;
  try {
    await waitForServer();
    browser = await chromium.launch();
    const page = await browser.newPage({ acceptDownloads: true });
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e)));
    page.on('dialog', (d) => { if (d.type() === 'beforeunload') return d.accept(); pageErrors.push('dialog: ' + d.message()); d.dismiss(); });   /* leaving a canvas with unpushed items asks first */

    async function start(mapItems) {
      await page.goto(BASE + '/ext/app.html');
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await mock('/__reset?next=10&items=' + encodeURIComponent(JSON.stringify(mapItems || {})));
      await mock('/__mode?m={}');
      await page.fill('#pushserver', BASE);
      await page.fill('#pushuser', 'testuser');
      await page.fill('#pushsecret', 'test-passhash');
      await page.evaluate(() => PUSHAPI.connect());
      await page.waitForFunction(() => PUSHAPI.state.maps && PUSHAPI.state.objFile && !document.getElementById('pushconnect').disabled, null, { timeout: 20000 });
      await page.evaluate(() => document.getElementById('mDash').click());
    }
    async function addGauge(file) {
      await page.evaluate((f) => DASHAPI.addObject({ cat: 'Gauges', name: 'Gauge', value: f, target: { id: 3001, name: 'Sensor' } }), file);
      return page.evaluate(() => { const it = DASHAPI.pushItems()[0]; return { id: it.id, uid: DASHAPI.uid(), it }; });
    }
    /* make the canvas item look as if it had been pushed before with another object file, so the next push replaces it */
    async function pretendPushedAs(info, oldFile, oldSub) {
      const it = info.it, items = {};
      items[info.id] = { subid: oldSub, name: 'Gauge', type: it.type, sent: { left: it.left, top: it.top, width: it.width, height: it.height, z: 0, html: it.html || '' }, obj: { value: oldFile, target: 3001 } };
      await page.evaluate(([k, items]) => { const o = {}; o[k] = { at: Date.now(), items }; localStorage.setItem('prtgMapTool.sync', JSON.stringify(o)); }, [BASE + '|2001|' + info.uid, items]);
      const onMap = {}; onMap[oldSub] = { file: oldFile, target: '3001', left: String(it.left), top: String(it.top), width: String(it.width), height: String(it.height) };
      await mock('/__reset?next=10&items=' + encodeURIComponent(JSON.stringify(onMap)));
    }
    async function push() {
      await page.evaluate(() => { PUSHAPI.review(); PUSHAPI.push(); });
      await page.waitForFunction(() => !PUSHAPI.state.busy, null, { timeout: 20000 });
      return page.evaluate(() => ({ msg: document.getElementById('pushstatus').textContent, cls: document.getElementById('pushstatus').className }));
    }
    async function undo() {
      await page.evaluate(() => PUSHAPI.undo());
      await page.waitForFunction(() => !PUSHAPI.state.busy, null, { timeout: 20000 });
      return page.evaluate(() => document.getElementById('pushstatus').textContent);
    }
    const state = async () => JSON.parse(await mock('/__state'));

    /* 1. a plain push adds the item once; pushing again does not add it a second time */
    await start(); await addGauge('a.htm');
    let r = await push();
    let s = await state();
    check('plain push adds one item', /Added 1 item/.test(r.msg) && Object.keys(s.items).length === 1, { r, items: s.items });
    /* PRTG 26.4 has the security token only on /welcome.htm (1.15.9); the push must still send it */
    const adds = s.log.filter((l) => l.path === '/api/addobjecttomap.htm');
    check('push sends PRTG’s security token found on /welcome.htm', adds.length > 0 && adds.every((l) => l.token === 'test-token'), adds);
    await push();
    s = await state();
    check('pushing again does not duplicate', Object.keys(s.items).length === 1, s.items);

    /* 2. replace: the new item is added first, the old one deleted after (1.5.42) */
    await start(); let info = await addGauge('b.htm'); await pretendPushedAs(info, 'a.htm', '5');
    r = await push(); s = await state();
    check('replace adds before it deletes', JSON.stringify(calls(s.log)) === JSON.stringify(['addobjecttomap[b.htm]', 'editmapobject(10)', 'deletesubobject(5)']), calls(s.log));
    check('replace leaves only the new item', JSON.stringify(Object.keys(s.items)) === '["10"]', s.items);
    const undoMsg = await undo(); const s2 = await state();
    /* 2.23.3: and puts the old one back, with its own file, target, place and code (before, the map was left without it) */
    const rback = Object.values(s2.items)[0] || {}, it0 = info.it;
    check('Undo after replace removes the new item and puts the old one back (2.23.3)', Object.keys(s2.items).length === 1 && !s2.items['10'] &&
      rback.file === 'a.htm' && rback.target === '3001' && rback.left === String(it0.left) && rback.top === String(it0.top) && rback.width === String(it0.width) &&
      /removed 1 added item/.test(undoMsg) && /put back 1 replaced or deleted item/.test(undoMsg), { undoMsg, items: s2.items });
    const u2 = await page.evaluate(() => ({ undo: !document.getElementById('pushundo').disabled, rec: Object.values(JSON.parse(localStorage.getItem('prtgMapTool.sync') || '{}'))[0] }));
    check('after that Undo, the old item is remembered again and nothing is left to undo', !u2.undo && u2.rec && Object.values(u2.rec.items).some((r) => r.subid === Object.keys(s2.items)[0] && r.sent && r.obj.value === 'a.htm'), u2);

    /* 2.23.5: Undo after replace when PRTG refuses to add the old item back: the new item stays (the map never has neither), and a
       second Undo, once PRTG accepts it, puts the old one back and only then removes the new one */
    await start(); info = await addGauge('b.htm'); await pretendPushedAs(info, 'a.htm', '5');
    await push();
    await mock('/__mode?m=' + encodeURIComponent('{"addfail":1}'));
    const ufail = await undo(); const s5 = await state();
    await mock('/__mode?m=' + encodeURIComponent('{}'));
    const uok = await undo(); const s6 = await state();
    const u5b = Object.values(s6.items)[0] || {};
    check('Undo that cannot put the old item back leaves the new one; the next Undo swaps them, old first (2.23.5)',
      JSON.stringify(Object.keys(s5.items)) === '["10"]' && /could not be undone/.test(ufail) &&
      Object.keys(s6.items).length === 1 && !s6.items['10'] && u5b.file === 'a.htm' && /put back 1 replaced/.test(uok) &&
      calls(s6.log).filter((c) => /addobjecttomap|deletesubobject\(10\)/.test(c)).slice(-2).join() === 'addobjecttomap[a.htm],deletesubobject(10)',
      { ufail, uok, s5: s5.items, s6: s6.items, calls: calls(s6.log) });

    /* 2.23.3: a replaced item with a line to another item: Undo draws the line again from the item put back */
    await start(); info = await addGauge('b.htm');
    {
      const it = info.it, items = {}, sent = { left: it.left, top: it.top, width: it.width, height: it.height, z: 0, html: it.html || '' };
      items[info.id] = { subid: '5', name: 'Gauge', type: it.type, sent, obj: { value: 'a.htm', target: 3001 } };
      items.other = { subid: '6', name: 'Other', type: it.type, sent: Object.assign({}, sent, { left: it.left + 300 }), obj: { value: 'a.htm', target: 3002 } };
      await page.evaluate(([k, items]) => { const o = {}; o[k] = { at: Date.now(), items, links: [{ a: Object.keys(items)[0], b: 'other', sa: '5', sb: '6' }] }; localStorage.setItem('prtgMapTool.sync', JSON.stringify(o)); }, [BASE + '|2001|' + info.uid, items]);
      const onMap = { 5: { file: 'a.htm', target: '3001', left: String(it.left), top: String(it.top), width: String(it.width), height: String(it.height), conns: ['6'] },
        6: { file: 'a.htm', target: '3002', left: String(it.left + 300), top: String(it.top), width: String(it.width), height: String(it.height) } };
      await mock('/__reset?next=10&items=' + encodeURIComponent(JSON.stringify(onMap)));
    }
    r = await push(); s = await state();
    const lmsg = await undo(); const s3 = await state();
    const backSub = Object.keys(s3.items).find((k) => k !== '6'), backIt = s3.items[backSub] || {};
    check('Undo after replace draws the old item’s line again (2.23.3)', Object.keys(s3.items).length === 2 && backIt.file === 'a.htm' && JSON.stringify(backIt.conns || []) === '["6"]' && /put back 1 replaced/.test(lmsg), { lmsg, items: s3.items, push: r.msg });

    /* 2.23.3: an item the push deleted (Remove ticked) comes back with Undo */
    await start(); info = await addGauge('b.htm');
    {
      const it = info.it, items = {};
      items.gone = { subid: '5', name: 'Old gauge', type: it.type, sent: { left: 40, top: 50, width: 200, height: 150, z: 0, html: '<b>x</b>' }, obj: { value: 'a.htm', target: 3005 } };
      await page.evaluate(([k, items]) => { const o = {}; o[k] = { at: Date.now(), items }; localStorage.setItem('prtgMapTool.sync', JSON.stringify(o)); }, [BASE + '|2001|' + info.uid, items]);
      await mock('/__reset?next=10&items=' + encodeURIComponent(JSON.stringify({ 5: { file: 'a.htm', target: '3005', left: '40', top: '50', width: '200', height: '150' } })));
    }
    await page.evaluate(() => { PUSHAPI.review(); const e = document.getElementById('pushremove'); e.checked = true; e.dispatchEvent(new Event('change')); PUSHAPI.push(); });
    await page.waitForFunction(() => !PUSHAPI.state.busy, null, { timeout: 20000 });
    r = await page.evaluate(() => ({ msg: document.getElementById('pushstatus').textContent })); s = await state();
    const dmsg = await undo(); const s4 = await state();
    const gone = Object.values(s4.items).find((x) => x.target === '3005') || {};
    check('Undo puts back an item the push deleted (2.23.3)', !s.items['5'] && Object.keys(s4.items).length === 1 && gone.file === 'a.htm' && gone.left === '40' && gone.top === '50' && /<b>x<\/b>/.test(gone.html || '') && /put back 1 replaced or deleted item/.test(dmsg), { push: r.msg, dmsg, after: s.items, items: s4.items });

    await start(); info = await addGauge('b.htm'); await pretendPushedAs(info, 'a.htm', '5');
    await mock('/__mode?m=' + encodeURIComponent('{"addfail":1}'));
    r = await push(); s = await state();
    check('failed add during replace keeps the old item', JSON.stringify(Object.keys(s.items)) === '["5"]' && !calls(s.log).some((c) => /deletesubobject/.test(c)), { r, calls: calls(s.log) });

    await start(); info = await addGauge('b.htm'); await pretendPushedAs(info, 'a.htm', '5');
    await mock('/__mode?m=' + encodeURIComponent('{"delfail":1}'));
    r = await push(); s = await state();
    check('failed delete during replace says which item to delete', /did not delete the old one \(item 5\)/.test(r.msg) && r.cls.includes('err'), r);

    /* 3. Undo is only offered for pushes made to the server you are connected to (1.5.41) */
    async function undoButtons(entries) {
      await page.goto(BASE + '/ext/app.html'); await page.evaluate(() => localStorage.clear());
      await page.evaluate((e) => {
        localStorage.setItem('prtgMapTool.pushes', JSON.stringify(e));
        localStorage.setItem('prtgMapTool.mapEdits', JSON.stringify(e.map((x) => ({ map: x.map, srv: x.srv, name: 'm', at: x.at, updated: [{ subid: '7', before: {}, after: {} }], removed: [] }))));
      }, entries);
      await page.reload();
      await page.fill('#pushserver', BASE); await page.fill('#pushuser', 'testuser'); await page.fill('#pushsecret', 'test-passhash');
      await page.evaluate(() => PUSHAPI.connect());
      await page.waitForFunction(() => PUSHAPI.state.maps && !document.getElementById('pushconnect').disabled, null, { timeout: 20000 });
      return page.evaluate(() => ({ push: !document.getElementById('pushundo').disabled, mapEdit: !document.getElementById('xeundo').disabled }));
    }
    const at = new Date().toISOString();
    let u = await undoButtons([{ map: '2001', srv: 'https://other-prtg.test', name: 'm', at, added: ['7'], updated: [], removed: [] }]);
    check('no Undo for a push to another server with the same map id', !u.push && !u.mapEdit, u);
    u = await undoButtons([{ map: '2001', name: 'm', at, added: ['7'], updated: [], removed: [] }]);
    check('no Undo for history saved before 1.5.41 (no server recorded)', !u.push && !u.mapEdit, u);
    u = await undoButtons([{ map: '2001', srv: BASE, name: 'm', at, added: ['7'], updated: [], removed: [] }]);
    check('Undo offered for a push to this server', u.push && u.mapEdit, u);

    /* 4. a record that cannot be saved is reported (1.5.43) */
    await start(); await addGauge('a.htm');
    await page.evaluate(() => {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { if (/prtgMapTool\.(sync|pushes)/.test(k)) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; } return orig.call(this, k, v); };
    });
    r = await push();
    check('full storage gives a red warning', /could not save its record/.test(r.msg) && r.cls.includes('err'), r);

    /* 16. 1.5.95: Feedback opens GitHub's new-issue form filled in, with the text written in Map Studio, and never the server's address */
    await start();
    await page.evaluate(() => { window.__opened = []; window.open = function (u) { window.__opened.push(u); return null; }; });
    await page.click('#fbopen');
    await page.fill('#fbtext', 'Test problem text');
    await page.click('.fbbox .btn.primary');
    const fbUrl = (await page.evaluate(() => window.__opened[0])) || '';
    const fbQ = fbUrl ? Object.fromEntries(new URL(fbUrl).searchParams) : {};
    check('feedback opens a filled-in GitHub issue form', /^https:\/\/github\.com\/keeper1306\/prtg-map-studio\/issues\/new\?/.test(fbUrl) && fbQ.template === 'problem.yml' &&
      fbQ.what === 'Test problem text' && fbQ['prtg-version'] === '26.3.124.1728' && !!fbQ['ms-version'] && !fbUrl.includes('127.0.0.1'), { fbUrl });

    /* 15. 1.5.94: an item already on the map, marked for deletion, shows the delete box in the strip over the canvas at once;
       ticking it there ticks the review's box, and Review + Apply from the strip delete the item */
    await start({ '5': { target: 0, left: 0, top: 0, width: 1920, height: 1080 }, '6': { target: 3001, left: 100, top: 100, width: 300, height: 200 } });
    await page.evaluate(() => document.getElementById('exload').click());
    await page.waitForFunction(() => document.querySelectorAll('#exlist .exrow').length >= 2, null, { timeout: 10000 });
    await page.evaluate(() => document.querySelector('#exlist .exrow[data-sub="5"]').click());
    await page.waitForFunction(() => document.getElementById('xewidth').value === '1920', null, { timeout: 10000 });
    await page.evaluate(() => document.getElementById('xedel').click());
    const shown = await page.evaluate(() => !document.getElementById('exbarrmrow').hidden && !document.getElementById('xermrow').hidden);
    await page.check('#exbarrm');
    const synced = await page.evaluate(() => document.getElementById('xerm').checked);
    await page.click('#exbarrev');
    await page.waitForFunction(() => !document.getElementById('exbarapply').hidden, null, { timeout: 5000 }).catch(() => {});
    await page.click('#exbarapply');
    await page.waitForFunction(() => document.getElementById('exbar').hidden, null, { timeout: 10000 }).catch(() => {});
    s = await state();
    check('delete box in the strip over the canvas; the item is deleted', shown && synced && Object.keys(s.items).join() === '6', { shown, synced, items: Object.keys(s.items) });

    /* 3.7.1: a loaded map shows Map Studio's objects with their own settings, title and data, also those whose code sits behind their box in
       the file, and a Table with its own rows; the scripts of other items still wait for the play button */
    await start();
    await mock('/__mode?m=' + encodeURIComponent('{"realmap":1}'));
    const lmap = async () => {
      const o = {};
      for (const f of page.frames()) { const t = await f.evaluate(() => { const m = document.querySelector('.map_object[subid]'); return m && document.querySelector('#mapview') ? [m.getAttribute('subid'), ([].map.call(m.querySelectorAll('.tabletitle'), (x) => getComputedStyle(x, '::before').content + getComputedStyle(x, '::after').content).join('') + ' ' + m.innerText).replace(/none|normal|\s+/g, ' ').trim()] : null; }).catch(() => null); if (t) o[t[0]] = t[1]; }
      return o;
    };
    await page.evaluate(() => document.getElementById('exload').click());
    let lm = {};
    for (let i = 0; i < 40 && !(/Whole network/i.test(lm[1]) && /My counts/.test(lm[2]) && /row for/.test(lm[3])); i++) { await page.waitForTimeout(250); lm = await lmap(); }
    const lm0 = lm;
    await page.evaluate(() => document.getElementById('exscr').click());
    for (let i = 0; i < 40 && !(lm[4] === 'ran' && /My counts/.test(lm[2]) && /row for/.test(lm[3])); i++) { await page.waitForTimeout(250); lm = await lmap(); }
    await page.evaluate(() => document.getElementById('exscr').click());
    check('3.7.1: a loaded map shows Map Studio’s objects as they are in PRTG (title, counts, a Table’s own rows); other scripts wait for the play button',
      /Whole network/i.test(lm0[1]) && /My counts/.test(lm0[2]) && /4/.test(lm0[2]) && !/Root/.test(lm0[2]) && /Alarms/.test(lm0[3]) && /row for state (5|13|14) of 0/.test(lm0[3]) && !/first rows/.test(lm0[3]) && lm0[4] === 'before' &&
      lm[4] === 'ran' && /My counts/.test(lm[2]), { lm0, lm });

    /* 13-14. 1.5.93: a background picture is cut and placed in the editor, sent at exactly the map's size, then removed */
    await start();
    await mock('/__mode?m=' + encodeURIComponent('{"svg":1}'));
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })));
    await page.click('#mapbgbtn');
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 1200; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#0F67FF'; x.fillRect(0, 0, 1200, 600); x.fillStyle = '#E3063D'; x.fillRect(600, 0, 600, 600); return c.toDataURL('image/png').split(',')[1]; });
    await page.setInputFiles('#mapbgifile', { name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await page.waitForSelector('.bgebox', { timeout: 10000 });
    await page.locator('.bgebox button', { hasText: 'Cut a part' }).click();
    await page.click('.bgecutbox button[data-v="1"]');
    await page.locator('.bgecutbox button', { hasText: 'Use this part' }).click();
    await page.click('.bgemodes button[data-v="fit"]');
    await page.locator('.bgebox button', { hasText: 'Put it on the map' }).click();
    await page.waitForFunction(() => !document.querySelector('.bgebox'), null, { timeout: 10000 }).catch(() => {});
    s = await state();
    const px = await page.evaluate(async (b) => { const r = await fetch(b + '/__pic?id=2001'); if (!r.ok) return null; const bm = await createImageBitmap(await r.blob()); const c = new OffscreenCanvas(bm.width, bm.height), x = c.getContext('2d'); x.drawImage(bm, 0, 0);
      const at = (u, v) => Array.from(x.getImageData(u, v, 1, 1).data.slice(0, 3)); return { w: bm.width, h: bm.height, blue: at(700, 540), red: at(1300, 540), side: at(40, 540) }; }, BASE);
    const near = (a, b) => a && a.every((v, i) => Math.abs(v - b[i]) < 24);
    check('background picture sent at the map’s size, cut and fitted', px && px.w === 1920 && px.h === 1080 && near(px.blue, [15, 103, 255]) && near(px.red, [227, 6, 61]) && near(px.side, [18, 52, 86]) && /now has the picture/.test(await page.textContent('#mapbgimsg')), { px, pic: s.pic, msg: await page.textContent('#mapbgimsg') });
    await page.click('#mapbgidel');
    await page.waitForFunction(() => /taken off|Could not|still shows/.test(document.getElementById('mapbgimsg').textContent), null, { timeout: 10000 }).catch(() => {});
    s = await state();
    check('background picture removed', Object.keys(s.pic).length === 0 && /taken off/.test(await page.textContent('#mapbgimsg')), { pic: s.pic, msg: await page.textContent('#mapbgimsg') });

    /* 17. 1.15.0: the new version notice. GitHub's two files are answered by the test itself, so nothing is asked for real. */
    await start();
    const curVer = await page.evaluate(() => CFG.version);
    const ghAsked = [];
    await page.route('https://raw.githubusercontent.com/**', (route) => {
      const u = route.request().url(); ghAsked.push(u);
      const headers = { 'access-control-allow-origin': '*' };
      if (/manifest\.json$/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', headers, body: JSON.stringify({ version: '99.1.0' }) });
      return route.fulfill({ status: 200, contentType: 'text/plain', headers, body: "var CFG={\n  version:'1.4.2',\n  changelog:'99.1.0: Newest thing\\u2019s here. 99.0.0: An older thing. " + curVer + ": This copy.',\n  canvas:{}};" });
    });
    const updBefore = await page.evaluate(() => ({ pill: !document.getElementById('updbtn').classList.contains('has'), stored: !!localStorage.getItem('prtgMapTool.update') }));
    await page.evaluate(() => MSUPD.check(true));
    const updPill = await page.evaluate(() => { const b = document.getElementById('updbtn'); return { hidden: !b.classList.contains('has'), text: b.getAttribute('aria-label'), tip: b.getAttribute('data-tip') }; });
    await page.click('#updbtn');
    const updWin = await page.evaluate(() => ({ title: document.getElementById('updttl').textContent, notes: [].map.call(document.querySelectorAll('.updnotes li'), (li) => li.textContent),
      href: document.getElementById('upddl').getAttribute('href'), target: document.getElementById('upddl').target, auto: document.getElementById('updauto').checked, zip: CFG.update.zip }));
    await page.click('#updskip');
    const updSkipped = await page.evaluate(() => ({ pill: !document.getElementById('updbtn').classList.contains('has'), win: !!document.querySelector('.updbox') }));
    await page.click('#ver');                 /* the version number opens the same window */
    const updAgain = await page.evaluate(() => ({ win: !!document.querySelector('.updbox'), skip: document.getElementById('updskip').disabled }));
    await page.uncheck('#updauto');           /* switched off: Map Studio no longer asks by itself */
    await page.keyboard.press('Escape');
    const askedSoFar = ghAsked.length;
    const updOff = await page.evaluate(() => MSUPD.check(false).then((r) => ({ r, off: JSON.parse(localStorage.getItem('prtgMapTool.update')).off, win: !!document.querySelector('.updbox') })));
    /* 1.15.1: a fix (only the last number higher) does not light the button, but the window from the version number still offers it */
    const updSmall = await page.evaluate((cv) => { const p = cv.split('.'); const v = p[0] + '.' + p[1] + '.' + (Number(p[2]) + 1);
      localStorage.setItem('prtgMapTool.update', JSON.stringify({ at: Date.now(), v, notes: [{ v, t: 'A fix.' }], more: 0 })); MSUPD.paint();
      const hid = !document.getElementById('updbtn').classList.contains('has'); MSUPD.open(); const t = document.getElementById('updttl').textContent;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return { hid, t, v, big: MSUPD.big(p[0] + '.' + (Number(p[1]) + 1) + '.0', cv) && MSUPD.big((Number(p[0]) + 1) + '.0.0', cv) && !MSUPD.big(v, cv) }; }, curVer);   /* the next middle and first numbers, whatever this version is */
    check('new version notice: a fix is not announced, a new middle number is',
      updSmall.hid && updSmall.t.indexOf(updSmall.v + ' is available') > -1 && updSmall.big, updSmall);
    check('new version notice: button, what changed, direct download, skip, switch off',
      updBefore.pill && !updBefore.stored && !updPill.hidden && /Update available/.test(updPill.text) && /99\.1\.0/.test(updPill.tip) &&
      /99\.1\.0 is available/.test(updWin.title) && updWin.notes.length === 2 && updWin.notes[0] === '99.1.0Newest thing’s here.' && updWin.notes[1] === '99.0.0An older thing.' &&
      updWin.href === 'https://github.com/keeper1306/prtg-map-studio/archive/refs/heads/main.zip' && updWin.href === updWin.zip && updWin.target === '_blank' && updWin.auto &&
      updSkipped.pill && !updSkipped.win && updAgain.win && updAgain.skip && updOff.r === null && updOff.off === true && !updOff.win && ghAsked.length === askedSoFar && askedSoFar === 2,
      { updBefore, updPill, updWin, updSkipped, updAgain, updOff, ghAsked });
    await page.unroute('https://raw.githubusercontent.com/**');

    /* 1.16.0: an object with its own bar. Its tile adds it; its bar (1.22.0: floating over the canvas, as on the map) changes its look;
       Push sends the look in HTML Before; Review warns when the look was changed on the map since, and can take it over; a copied map
       brings its look back */
    await start();
    const tplTiles = await page.evaluate(() => [].map.call(document.querySelectorAll('#dashpanel .addgrid [data-add^="tpl:"]'), (b) => b.getAttribute('data-add')));
    await page.evaluate(() => DASHAPI.add('tpl:graph'));
    await page.waitForFunction(() => { const h = document.querySelector('#dfbar .tplhost > div'); return !!(h && h.shadowRoot && h.shadowRoot.querySelector('.bar .t')); }, null, { timeout: 10000 });
    const tplPick = await page.evaluate(() => {
      const sr = document.querySelector('#dfbar .tplhost > div').shadowRoot;
      [].find.call(sr.querySelectorAll('button.t'), (x) => /^Looks/.test(x.textContent)).click();
      const lk = sr.querySelectorAll('.looks .lk')[2]; lk.click();
      const ck = sr.querySelector('.r label.t.ck');
      return { look: lk.getAttribute('data-v'), menus: [].map.call(sr.querySelectorAll('.r button.t'), (x) => x.textContent.replace(/\s*▾$/, '')), ck: ck && [ck.textContent, ck.title, !!ck.querySelector('input[type=checkbox]')] };
    });
    await page.waitForTimeout(400);
    const tplItem = await page.evaluate(() => DASHAPI.pushItems()[0]);
    const tplCfg = await page.evaluate((h) => DASHAPI.tplCfgOf(h), tplItem.html);
    const tplUi = await page.evaluate(() => {
      const sr = document.querySelector('#dfbar .tplhost > div').shadowRoot;
      [].find.call(sr.querySelectorAll('button.t'), (x) => /^Data/.test(x.textContent)).click();
      const pop = [].find.call(sr.querySelectorAll('.pop'), (x) => !x.hidden);
      const sel = document.getElementById('dform').closest('.secfs');
      return { dash: document.getElementById('mDash').classList.contains('on'), first: document.querySelector('#modebar .tabs button').id,
        data: pop ? pop.textContent : '', step: (document.getElementById('dtabs') || {}).textContent || '', panelHidden: !!(sel && sel.hidden),
        tiles: [].map.call(document.querySelectorAll('#dashpanel .addgrid .btn'), (b) => b.textContent.trim()) };
    });
    check('1.16.0: opens on the Map designer; a PRTG object shows what data it reads; Publish', tplUi.first === 'mDash' && /^Shows: .+Works on a sensor, a device, a group or a probe/.test(tplUi.data) && /Publish/.test(tplUi.step), tplUi);
    check('1.22.0: the tiles: 13 objects, Fence, Line, Map directory, Background, Native PRTG Objects; no Frame or Connector (1.30.0: in the order of their three groups)',
      tplUi.tiles.join('|') === 'Table|Graph|Gauge|Donut|Sunburst|Status counts|Tile|Sensor panel|Icon|Device icons|Industrial|Geo map|Fence|Line|Text|Shape|Image/GIF|Link style|Site picker|Map directory|Background|Native PRTG Objects', tplUi.tiles);   /* 2.20.0: Site picker; 2.23.0: Device icons */
    /* 2.2.0: the Colours menu: quick sets first (See-through dark saves a see-through background), parts named by what they colour */
    const u22 = await page.evaluate(async () => {
      const sr = document.querySelector('#dfbar .tplhost > div').shadowRoot;
      [].find.call(sr.querySelectorAll('button.t'), (x) => /^Colors/.test(x.textContent)).click();
      const pop = [].find.call(sr.querySelectorAll('.pop'), (x) => !x.hidden);
      const sets = [].map.call(pop.querySelectorAll('.qs button'), (b) => b.textContent);
      [].find.call(pop.querySelectorAll('.qs button'), (b) => /See-through dark/.test(b.textContent)).click();
      await new Promise((ok) => setTimeout(ok, 400));
      const cfg = DASHAPI.tplCfgOf(DASHAPI.pushItems()[0].html) || {};
      const rows = [].filter.call(pop.querySelectorAll('.co'), (r) => r.style.display !== 'none').map((r) => r.querySelector('.coh span').textContent);
      const on = (pop.querySelector('.qs button.on') || {}).textContent, see = pop.querySelector('.see input').checked;
      [].find.call(pop.querySelectorAll('.qs button'), (b) => /Look/.test(b.textContent)).click();
      await new Promise((ok) => setTimeout(ok, 400));
      const back = DASHAPI.tplCfgOf(DASHAPI.pushItems()[0].html) || {};
      return { sets, ov: cfg.ov, rows, on, see, backOv: back.ov || null };
    });
    check('2.2.0: the Colours menu starts with quick colour sets; See-through dark saves a see-through background; Look’s own clears it; the parts are named by what they colour',
      u22.sets.length === 3 && u22.ov && u22.ov.cardBg === 'none' && /See-through dark$/.test(u22.on) && u22.see && !u22.backOv && u22.rows.indexOf('Background') === 0 && u22.rows.indexOf('Numbers and words') > 0, u22);
    /* 2.9.0: the clearer Colours menu: colour sets drawn as small cards, a part opens 8 colour dots and More colours, the status
       colours as rows of six dots in the owner's order, Back to the look's colours at the bottom */
    const u29 = await page.evaluate(async () => {
      const sr = document.querySelector('#dfbar .tplhost > div').shadowRoot;
      const pop = [].find.call(sr.querySelectorAll('.pop'), (x) => !x.hidden);
      const cfg = () => DASHAPI.tplCfgOf(DASHAPI.pushItems()[0].html) || {};
      const pics = pop.querySelectorAll('.qs button i.qp').length;
      const row = [].find.call(pop.querySelectorAll('.co'), (r) => r.querySelector('.coh span').textContent === 'Numbers and words');
      row.querySelector('.coh').click();
      const open = row.classList.contains('open'), dots = row.querySelectorAll('.dt').length, more = !!row.querySelector('.more input[type=color]');
      const v = row.querySelectorAll('.dt')[7].getAttribute('data-v');
      row.querySelectorAll('.dt')[7].click();
      await new Promise((ok) => setTimeout(ok, 400));
      const ov = (cfg().ov || {}).text;
      const sets = [].map.call(pop.querySelectorAll('.set'), (b) => b.querySelector('span').textContent + ':' + b.querySelectorAll('em i').length);
      [].find.call(pop.querySelectorAll('.set'), (b) => /Soft/.test(b.textContent)).click();
      await new Promise((ok) => setTimeout(ok, 400));
      const set = cfg().set;
      pop.querySelector('.b.back').click();
      await new Promise((ok) => setTimeout(ok, 400));
      const after = cfg();
      [].find.call(pop.querySelectorAll('.set'), (b) => /PRTG standard/.test(b.textContent)).click();
      await new Promise((ok) => setTimeout(ok, 400));
      return { pics, open, dots, more, v, ov, sets, set, backOv: after.ov || null, last: pop.lastChild.className };
    });
    check('2.9.0: Colours menu: sets drawn as cards, a part opens 8 dots and More colours, a dot sets the colour, status sets as rows of six dots, Back to the look’s colours clears the parts',
      u29.pics === 3 && u29.open && u29.dots === 8 && u29.more && u29.ov === u29.v && u29.set === 'fresh' && !u29.backOv && /back/.test(u29.last) &&
      u29.sets.join('|') === 'PRTG standard:6|Colour-blind safe:6|Soft:6|Vivid:6|Bright, for dark cards:6', u29);
    check('object with its own bar: tile, its bar over the canvas (nothing in the side panel), look kept in HTML Before', tplTiles.length === 16 &&   /* 2.20.0: Site picker; 2.23.0: Device icons */   /* 1.36.2: no Camera tile (it is a kind of the Tile) */ tplCfg && tplCfg.look === tplPick.look &&
      tplPick.menus.indexOf('Graph') >= 0 && tplPick.menus.indexOf('Save') < 0 && ['Data', 'Layer', 'Duplicate', 'Delete', '×'].every((m) => tplPick.menus.indexOf(m) >= 0) &&
      /* 1.33.1: a checkbox with its words, no longer a button named Public links */
      tplPick.menus.indexOf('Public links') < 0 && !!tplPick.ck && tplPick.ck[0] === 'Show the gear on public links' && tplPick.ck[1] === 'Allow styling on public links (changes stay on their screen)' && tplPick.ck[2] &&
      tplUi.panelHidden && tplItem.object.value === 'map-studio-object-graph.htm', { tplTiles, tplPick, tplCfg, tplItem, panelHidden: tplUi.panelHidden });
    /* 1.22.0: typing in the bar is not a shortcut (Backspace in a text box did delete the item); a click in the device tree sets what it shows */
    const tplKeys = await page.evaluate(async () => {
      const sr = document.querySelector('#dfbar .tplhost > div').shadowRoot;
      const t = [].find.call(sr.querySelectorAll('button.t'), (x) => /^Title/.test(x.textContent)); if (t) t.click();
      const inp = sr.querySelector('.pop:not([hidden]) input[type=text]') || sr.querySelector('input');
      if (inp) { inp.focus(); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, composed: true })); }
      return { input: !!inp, items: DASHAPI.pushItems().length };
    });
    check('1.22.0: Backspace typed in the bar does not delete the object', tplKeys.input && tplKeys.items === 1, tplKeys);
    await page.waitForFunction(() => document.querySelector('#tgttree .trn'), null, { timeout: 10000 }).catch(() => {});
    const tplTree = await page.evaluate(async () => {
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' }));   /* the Design step, where the column shows */
      await new Promise((ok) => setTimeout(ok, 200));
      const box = document.getElementById('tgtbox'), rows = [].slice.call(document.querySelectorAll('#tgttree .trn'));
      const r = rows.find((x) => x.getAttribute('data-type') !== 'group') || rows[rows.length - 1];
      if (r) r.click();
      await new Promise((ok) => setTimeout(ok, 300));
      const it = { target: (DASHAPI.selected() || { p: {} }).p.target };
      const col = document.getElementById('dtree');
      return { underTiles: !!(box && box.closest('#dtree') && !box.hidden && col && getComputedStyle(col).display !== 'none' && col.getBoundingClientRect().left > document.getElementById('dwrap').getBoundingClientRect().left), clicked: r ? r.getAttribute('data-id') : null, target: it && it.target };
    });
    check('1.22.1: the device tree in its own column right of the canvas; one click sets what the selected object shows', tplTree.underTiles && tplTree.clicked && tplTree.target && String(tplTree.target.id) === tplTree.clicked, tplTree);
    /* 1.23.0: Native PRTG Objects lists PRTG's own files only (not Map Studio's); such an object's bar on the canvas has Device and Size,
       Layer, Duplicate and Delete, and nothing shows in the side panel. The test object is deleted again with its bar's Delete. */
    const nat = await page.evaluate(async () => {
      const ob = document.getElementById('showexisting'); if (ob) ob.click();
      await new Promise((ok) => setTimeout(ok, 300));
      PUSHAPI.renderObjList();
      const chips = [].map.call(document.querySelectorAll('#chiprow .ochip'), (b) => b.querySelector('.cn').textContent + ':' + b.querySelector('b').textContent);
      const rows = [].filter.call(document.querySelectorAll('#objlist .objrow'), (x) => !x.hidden).map((x) => x.getAttribute('data-value'));
      const n0 = DASHAPI.pushItems().length;
      DASHAPI.addObject({ cat: 'Gauges', name: 'Gauge A', value: 'a.htm', target: { id: 1, name: 'Local Probe' } });
      await new Promise((ok) => setTimeout(ok, 400));
      const sel = DASHAPI.selected(), bar = document.getElementById('dfbar');
      const btns = [].map.call(bar.querySelectorAll(':scope > button'), (b) => b.getAttribute('aria-label'));
      const panel = document.getElementById('dform').closest('.secfs');
      const size = [].find.call(bar.querySelectorAll('button.fb-w'), (b) => b.textContent === 'Size'); size.click();
      const pop = bar.querySelector('.fb-size'), sm = pop.querySelector('select'); sm.value = 'box'; sm.dispatchEvent(new Event('change'));
      const w = pop.querySelector('input[type=number]'); w.value = '410'; w.dispatchEvent(new Event('input')); w.dispatchEvent(new Event('change'));
      const it = DASHAPI.objectLayout().filter((o) => o.id === sel.id)[0];
      const rows2 = [].slice.call(document.querySelectorAll('#tgttree .trn')), r = rows2.find((x) => x.getAttribute('data-type') === 'device') || rows2[0];
      if (r) r.click();
      await new Promise((ok) => setTimeout(ok, 300));
      const dev = [].find.call(bar.querySelectorAll('button.fb-w'), (b) => b.textContent === 'Device'); dev.click();
      const shows = bar.querySelector('.fb-dev .fb-lyt').textContent, tgt = (DASHAPI.selected() || { p: {} }).p.target;
      const del = [].find.call(bar.querySelectorAll(':scope > button'), (b) => b.getAttribute('aria-label') === 'Delete'); del.click();
      await new Promise((ok) => setTimeout(ok, 200));
      return { chips, rows, type: sel && sel.type, btns, panelHidden: !!(panel && panel.hidden), w: it && it.w, clicked: r && r.getAttribute('data-id'), tgt, shows, left: DASHAPI.pushItems().length, n0 };
    });
    check('1.23.0: Native PRTG Objects lists only PRTG\u2019s own files, in PRTG\u2019s categories', nat.chips.join('|') === 'Gauges:2' && nat.rows.join('|') === 'a.htm|b.htm', nat);
    check('1.23.0: a PRTG object\u2019s bar: Device, Size, Layer, Duplicate, Delete; nothing in the side panel; Size and a click in the tree work',
      nat.type === 'prtgobj' && nat.btns.join('|') === 'What it shows|Size|Layer: forward or backward|Duplicate|Delete' && nat.panelHidden && nat.w === 410 &&
      nat.tgt && String(nat.tgt.id) === nat.clicked && /^Shows: /.test(nat.shows) && nat.shows.indexOf(nat.tgt.name) > 0 && nat.left === nat.n0, nat);
    await page.evaluate(() => { const ob = document.getElementById('showexisting'); const fs = document.getElementById('objfs'); if (ob && fs && !fs.classList.contains('folded')) ob.click(); });
    /* 1.25.0: the Background object is added from the Background panel (not a tile of its own), once per map; its bar in Map Studio
       says to change the background with the gear in PRTG and opens Map Studio's own Background panel */
    const bgo = await page.evaluate(async () => {
      document.getElementById('mapbgbtn').click();
      await new Promise((ok) => setTimeout(ok, 200));
      const add = document.getElementById('bgobjadd'), t0 = add.textContent, n0 = DASHAPI.pushItems().length;
      add.click();
      await new Promise((ok) => setTimeout(ok, 800));
      const sel = DASHAPI.selected(), h = document.querySelector('#dfbar .tplhost > div'), sr = h && h.shadowRoot;
      const btns = sr ? [].map.call(sr.querySelectorAll('button.t'), (b) => b.textContent.replace(' \u25BE', '')).join('|') : '';
      const say = sr ? ((sr.querySelector('.msb-st') || {}).textContent || '') : '';
      const t1 = add.textContent;
      add.click();
      await new Promise((ok) => setTimeout(ok, 300));
      const n1 = DASHAPI.pushItems().length, tiles = [].map.call(document.querySelectorAll('#dashpanel .addgrid [data-add^="tpl:"]'), (b) => b.getAttribute('data-add'));
      if (sr) { const d = [].find.call(sr.querySelectorAll('button.t'), (b) => b.textContent === 'Delete'); if (d) d.click(); }
      await new Promise((ok) => setTimeout(ok, 300));
      document.getElementById('mapbgbtn').click();
      return { t0, t1, tpl: sel && sel.p && sel.p.tpl, btns, say, added: n1 - n0, tiles: tiles.length, left: DASHAPI.pushItems().length - n0 };
    });
    check('1.25.0: the Background object: added from the Background panel once, its bar says to use the gear in PRTG',
      bgo.t0 === 'Add the Background object' && bgo.t1 === 'Select the Background object' && bgo.tpl === 'bg' && bgo.added === 1 && bgo.tiles === 16 &&
      /Open Background/.test(bgo.btns) && !/Duplicate/.test(bgo.btns) && /gear on the map in PRTG/.test(bgo.say) && bgo.left === 0, bgo);
    /* 1.27.1: a Graph set to Bars of the sensors below draws on the canvas too: its preview asks Map Studio for the sensors list, which
       Map Studio used to drop (only history was answered) */
    const gid = await page.evaluate(async () => {
      DASHAPI.add('tpl:graph');
      await new Promise((ok) => setTimeout(ok, 800));
      const id = DASHAPI.selected().id, sr = document.querySelector('#dfbar .tplhost > div').shadowRoot;
      [].find.call(sr.querySelectorAll('button.t'), (b) => /^Graph/.test(b.textContent)).click();
      await new Promise((ok) => setTimeout(ok, 300));
      [].find.call(sr.querySelectorAll('.shot'), (b) => b.getAttribute('data-v') === 'snow').click();
      await new Promise((ok) => setTimeout(ok, 300));
      const pf = [].find.call(sr.querySelectorAll('.pf'), (x) => { const l = x.querySelector('.pl'); return l && l.textContent.indexOf('Name each bar by') === 0; });
      [].find.call(pf.querySelectorAll('button'), (b) => b.getAttribute('data-v') === 'device').click();
      DASHAPI.setTarget(id, { id: 1028, name: 'PRTG Core Server' });
      return id;
    });
    let gbars = null;   /* the preview is drawn in a sandboxed frame the page cannot look into: read every frame from here */
    for (let i = 0; i < 40 && !gbars; i++) {
      await page.waitForTimeout(250);
      for (const f of page.frames()) {
        try { const x = await f.evaluate(() => [].map.call(document.querySelectorAll('.brow1'), (r) => r.querySelector('.blab').textContent + '|' + r.querySelector('.bval').textContent).join(' ; ')); if (x) { gbars = x; break; } } catch (e) {}
      }
    }
    const gleft = await page.evaluate(async () => { const del = [].find.call(document.querySelector('#dfbar .tplhost > div').shadowRoot.querySelectorAll('button.t'), (b) => b.textContent === 'Delete'); if (del) del.click(); await new Promise((ok) => setTimeout(ok, 200)); return DASHAPI.pushItems().length; });
    const gdbg = [];
    for (const f of page.frames()) { try { gdbg.push(await f.evaluate(() => location.href.slice(0, 50) + ' gown=' + ((document.querySelector('.gown') || {}).textContent || '-') + ' g=' + ((document.querySelector('.gown') || { getAttribute: () => '' }).getAttribute('data-g')))); } catch (e) { gdbg.push('err ' + e.message.slice(0, 60)); } }
    const gb = { bars: gbars, left: gleft - 1, dbg: gdbg, pv: await page.evaluate((id) => JSON.stringify((DASHAPI.pv || {})[id] || null), gid) };
    check('1.27.1: a Graph’s bars draw on Map Studio’s canvas (named by device, highest first)', gb.bars === 'PRTG Core Server|100 % ; App host|83 %' && gb.left === 0, gb);
    r = await push();
    s = await state();
    const tplSub = Object.keys(s.items)[0], tplSent = tplSub && s.items[tplSub].html;
    check('object with its own bar: Push sends its look', /Added 1 item/.test(r.msg) && JSON.stringify(await page.evaluate((h) => DASHAPI.tplCfgOf(h), tplSent || '')) === JSON.stringify(tplCfg), { r, items: s.items });
    /* the gear on the map saved another look (PRTG keeps HTML Before with single quotes) */
    const mapCfg = { look: tplPick.look, showTitle: false };
    s.items[tplSub].html = "<i class='mst-cfg' data-c='" + encodeURIComponent(JSON.stringify(mapCfg)) + "'></i>";
    await mock('/__reset?next=20&items=' + encodeURIComponent(JSON.stringify(s.items)));
    await page.evaluate(() => PUSHAPI.review());
    await page.waitForFunction(() => { const n = document.getElementById('pushtplwarn'); return n && !n.hidden; }, null, { timeout: 10000 }).catch(() => {});
    const tplWarn = await page.evaluate(() => { const n = document.getElementById('pushtplwarn'); return n ? { hidden: n.hidden, text: n.textContent } : null; });
    await page.evaluate(() => { const b = document.querySelector('#pushtplwarn button'); if (b) b.click(); });
    await page.waitForTimeout(300);
    const tplAfter = await page.evaluate(() => ({ cfg: DASHAPI.tplCfgOf(DASHAPI.pushItems()[0].html), go: document.getElementById('pushgo').disabled, msg: document.getElementById('pushstatus').textContent }));
    check('object with its own bar: Review warns about a look saved on the map and takes it over', tplWarn && !tplWarn.hidden && /restyled on the map/.test(tplWarn.text) &&
      JSON.stringify(tplAfter.cfg) === JSON.stringify(mapCfg) && tplAfter.go, { tplWarn, tplAfter });
    const tplCopy = await page.evaluate(() => {
      const ids = DASHAPI.addCopies([{ x: 10, y: 10, w: 300, h: 200, z: 5, cat: 'Map Studio', name: 'Map Studio Graph', value: 'map-studio-object-graph.htm', target: { id: 3001, name: 'Sensor' },
        before: "<i class='mst-cfg' data-c='" + encodeURIComponent(JSON.stringify({ look: 'Dark', kind: 'bars' })) + "'></i>" }]);
      const m = JSON.parse(DASHAPI.layoutText()), it = m.items.filter((x) => x.id === ids[0])[0];
      return it && it.p;
    });
    /* 3.6.0: a Table goes out with the query for its rows on a public link (PRTG 26.4: values as URL text, no variable but the first in
       repeated filters, empty when signed in), and one read back from PRTG (already filled in: empty) gets it again before it is written */
    const feed = await page.evaluate(() => {
      const cfg = { statuses: ['down', 'warning'], cols: ['status', 'sensor'], reqTag: 'core edge', nameHas: "O'Neil M\u00e1laga", sortBy: 'downtimesince', sortDir: 'desc', count: 12 };
      const tag = "<i class='mst-cfg' data-c='" + encodeURIComponent(JSON.stringify(cfg)).replace(/'/g, '%27') + "'></i>";
      const ids = DASHAPI.addCopies([{ x: 10, y: 10, w: 300, h: 200, z: 5, cat: 'Map Studio', name: 'Map Studio Table', value: 'map-studio-object-table.htm', target: { id: 3001, name: 'Group' }, before: tag + "\n<template class='mst-feed' data-k='x' data-id='7' data-mt='*'>\n\n</template>\n<b>rest</b>" },
        { x: 10, y: 300, w: 300, h: 200, z: 6, cat: 'Map Studio', name: 'Map Studio Table', value: 'map-studio-object-table.htm', target: { id: 3001, name: 'Group' }, before: '' }]);
      const all = DASHAPI.pushItems(), h = all.find((x) => x.id === ids[0]).html, plain = all.find((x) => x.id === ids[1]).html;
      const read = h.replace(/(<template[^>]*>)[\s\S]*?<\/template>/, '$1\n\n</template>');
      DASHAPI.tplSet(ids[1], { title: "Today's list" });
      const apos = DASHAPI.tplCfgOf(DASHAPI.pushItems().find((x) => x.id === ids[1]).html.replace(/"/g, "'"));   /* as PRTG keeps it */
      return { apos, h, plain, again: DASHAPI.feedFill(read) === h, other: DASHAPI.feedFill('<b>x</b>') };
    });
    check('3.6.0: a Table is published with the query for its rows on a public link, once, for its own object; a default one without',
      (feed.h.match(/mst-feed/g) || []).length === 1 && /data-id='3001'/.test(feed.h) && /then='0' else='3001'/.test(feed.h) && /filter_status='5' filter_status='4'/.test(feed.h) &&
      feed.h.includes("filter_tags='%40tag(*%20%2Bcore)' filter_tags='%40tag(*%20%2Bedge)'") && feed.h.includes("filter_name='%40sub(O%27Neil%20M%C3%A1laga)'") && /sortby='-downtimesince'/.test(feed.h) && /<b>rest<\/b>/.test(feed.h) && !/mst-feed/.test(feed.plain), feed);
    const gfeed = await page.evaluate(() => {
      const mk = (cfg) => ({ x: 10, y: 10, w: 300, h: 200, z: 5, cat: 'Map Studio', name: 'Map Studio Graph', value: 'map-studio-object-graph.htm', target: { id: 3001, name: 'Group' }, before: "<i class='mst-cfg' data-c='" + encodeURIComponent(JSON.stringify(cfg)).replace(/'/g, '%27') + "'></i>" });
      const ids = DASHAPI.addCopies([mk({ kind: 'bars', bsrc: 'sensors', sname: 'Port (443), CPU', stag: 'core edge', bord: 'low' }), mk({ kind: 'bars', bsrc: 'channels' }), mk({ kind: 'sensor', period: 0 })]);
      const all = DASHAPI.pushItems(), h = ids.map((id) => all.find((x) => x.id === id).html);
      return { h, again: h.slice(0, 2).every((x) => DASHAPI.feedFill(x.replace(/<!--[\s\S]*?-->/, '<!--{}-->')) === x) };
    });
    check('3.7.0: a Graph with bars is published with the query for its values on a public link; a sensor’s history without',
      /data-id='3001'/.test(gfeed.h[0]) && gfeed.h[0].includes("filter_name='%40sub(port)' filter_name='%40sub(cpu)' filter_tags='%40tag(core)' filter_tags='%40tag(edge)'") && /sortby='lastvalue'/.test(gfeed.h[0]) &&
      /else='channels'/.test(gfeed.h[1]) && !/filter_/.test(gfeed.h[1]) && !/mst-feed/.test(gfeed.h[2]) && gfeed.again, gfeed);
    check('3.6.0: an item read back from PRTG gets the query again before it is written', feed.again && feed.other === '<b>x</b>', feed);
    check('3.6.0: an apostrophe in a title does not cut an object’s settings off (PRTG turns the quotes around them into apostrophes)', feed.apos && feed.apos.title === "Today's list", feed.apos);
    check('object with its own bar: a copied map brings its look back', tplCopy && tplCopy.tpl === 'graph' && tplCopy.cfg && tplCopy.cfg.kind === 'bars', tplCopy);

    /* 1.18.0: a fence restyled with its gear on the map (its own msf-cfg tag, keys in another order) is noticed by Review and taken over */
    await start();
    await page.evaluate(() => DASHAPI.add('fence'));
    r = await push();
    s = await state();
    const fzSub = Object.keys(s.items)[0], fzSent = await page.evaluate(() => DASHAPI.tplCfgOf(DASHAPI.pushItems()[0].html));
    const fzMap = { lw: 11 }; Object.keys(fzSent || {}).reverse().forEach((k) => { if (k !== 'lw') fzMap[k] = fzSent[k]; });
    s.items[fzSub].html = "<i class='msf-cfg' style='display:none' data-c='" + encodeURIComponent(JSON.stringify(fzMap)) + "'></i>";
    await mock('/__reset?next=30&items=' + encodeURIComponent(JSON.stringify(s.items)));
    await page.evaluate(() => PUSHAPI.review());
    await page.waitForFunction(() => { const n = document.getElementById('pushtplwarn'); return n && !n.hidden; }, null, { timeout: 10000 }).catch(() => {});
    const fzWarn = await page.evaluate(() => { const n = document.getElementById('pushtplwarn'); return n ? { hidden: n.hidden, text: n.textContent } : null; });
    await page.evaluate(() => { const b = document.querySelector('#pushtplwarn button'); if (b) b.click(); });
    await page.waitForTimeout(300);
    const fzAfter = await page.evaluate(() => DASHAPI.tplCfgOf(DASHAPI.pushItems()[0].html));
    check('fence: Review notices a look saved with the gear and takes it over', /Added 1 item/.test(r.msg) && fzSent && Array.isArray(fzSent.pts) && fzWarn && !fzWarn.hidden &&
      fzAfter && fzAfter.lw === 11 && JSON.stringify(fzAfter.pts) === JSON.stringify(fzSent.pts), { r, fzSent, fzWarn, fzAfter });

    /* 1.16.0: Setup. The stand-in lists only the Graph template: 1 up to date, 10 not installed; an older Graph is noticed; the
       install script carries every object file and code file, code files first, into the right folders */
    await start();
    const tsRead = () => page.evaluate(() => ({ sum: document.getElementById('tssum').textContent, rows: [].map.call(document.querySelectorAll('#tslist li'), (li) => li.textContent) }));
    await page.waitForFunction(() => /up to date|not installed/.test(document.getElementById('tssum').textContent), null, { timeout: 10000 }).catch(() => {});
    const ts1 = await tsRead();
    await mock('/__mode?m=' + encodeURIComponent(JSON.stringify({ oldtpl: 1 })));
    await page.evaluate(() => document.getElementById('tscheck').click());
    await page.waitForFunction(() => /older version/.test(document.getElementById('tssum').textContent), null, { timeout: 10000 }).catch(() => {});
    const ts2 = await tsRead();
    await mock('/__mode?m={}');
    check('Setup: says what is installed and up to date', /^2 up to date, 17 not installed/.test(ts1.sum) && ts1.rows.length === 19 &&   /* 2.20.0: Site picker; 2.23.0: Device icons */ ts1.rows.some((r) => /^GraphUp to date$/.test(r)) &&
      /older version/.test(ts2.sum) && ts2.rows.some((r) => /^GraphOlder version/.test(r)), { ts1, ts2 });
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.evaluate(() => document.getElementById('tsscript').click())]);
    const ps = fs.readFileSync(await dl.path(), 'utf8');
    const keys = [...ps.matchAll(/^ {2}\$data\['([^']+)'\] = /gm)].map((m) => m[1]);
    check('Setup: one install script for every object and its code, code first', dl.suggestedFilename() === 'Install-map-studio-objects.ps1' && keys.length === 38 &&
      keys.slice(0, 19).every((k) => /^@js\/ms-[a-z]+-[0-9a-f]{10}\.js$/.test(k)) && keys.slice(19).every((k) => /\.htm$/.test(k)) &&
      /\[ordered\]@\{\}/.test(ps) && /javascript\\\\mapstudio\\\\obj|javascript\\mapstudio\\obj/.test(ps), { name: dl.suggestedFilename(), keys });

    /* 1.29.0: templates for scenarios in the Layouts panel; one look for every object; a template follows the canvas size */
    const tp = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' }));
      window.confirm = () => true;   /* the template takes the place of what is on the canvas */
      DASHAPI.select(null);
      document.getElementById('dtmplbtn').click(); await wait(400);   /* 2.25.0: templates have their own button */
      const grp = () => [].find.call(document.querySelectorAll('#dlaypop .ly-g'), (g) => /Templates for scenarios/.test(g.textContent));
      const names = [].map.call(grp().querySelectorAll('.ly-n'), (x) => x.textContent);
      [].find.call(grp().querySelectorAll('.ly-c'), (c) => c.querySelector('.ly-n').textContent === 'NOC wallboard').querySelector('.ly-t').click();
      await wait(1200);
      const read = () => DASHAPI.pushItems().filter((x) => DASHAPI.tplCfgOf(x.html)).map((x) => { const c = DASHAPI.tplCfgOf(x.html); return { look: c.look || '', x: x.left, y: x.top, w: x.width, h: x.height }; });   /* the objects (the page background has no settings of its own) */
      const a = read();
      const rows = DASHAPI.objectLayout().filter((o) => o.rows === 500).length;   /* the alarms table asks PRTG for more rows on the canvas */
      const list = [].map.call(document.querySelectorAll('#dlaypop .tmpl-i'), (b) => b.querySelector('b').textContent);
      /* 1.29.1: templates before the looks; Root is not a to-do; the internal test maps hidden unless searched for */
      const first = !!grp() && !document.querySelector('#dlaypop .ly-looks') && !document.querySelector('#dlaypop .ly-lists');   /* 2.25.0: the Templates panel has only templates */
      const todo = [].map.call(document.querySelectorAll('#dlaypop .tmpl-i.todo span'), (x) => x.textContent);
      const head = document.querySelector('#dlaypop .tmpl-list .gp-l').textContent;
      const pp = document.getElementById('dlaypop').parentNode, noSide = pp.scrollWidth <= pp.clientWidth + 1;
      const testMaps = [].some.call(document.querySelectorAll('#dlaypop .ly-g .gp-l'), (x) => /PRTG update test maps/.test(x.textContent));
      document.getElementById('dlookbtn').click(); await wait(300);
      const lk = [].find.call(document.querySelectorAll('#dlaypop .ly-looks .ly-t'), (b) => b.getAttribute('data-look') === 'Dashboard light'); if (lk) lk.click();
      document.getElementById('dlookbtn').click(); await wait(200);
      await wait(600);
      const b = read();
      DASHAPI.setCanvasSize(1280, 1024); await wait(400);
      const c = read();
      return { noSide, first, todo, head, testMaps, names, n: a.length, rows, looksA: [...new Set(a.map((x) => x.look))], list, looksB: [...new Set(b.map((x) => x.look))], fit: c.every((x) => x.x >= 0 && x.y >= 0 && x.x + x.w <= 1280 && x.y + x.h <= 1024), wider: Math.max(...a.map((x) => x.x + x.w)), narrower: Math.max(...c.map((x) => x.x + x.w)) };
    });
    check('1.29.0: templates for scenarios: NOC wallboard puts its 7 objects in Dashboard dark, lists what each shows; one look for every object; it follows the canvas size',
      tp.names.join('|') === 'NOC wallboard|Network sunburst|Server and virtualization|Data center environment|Process overview (OT)|Andon board|Traffic analysis|MSP customer overview|WAN site map|Executive SLA scorecard|Energy and building|Condition monitoring (OT)|Purdue levels (OT)|Network topology|Multi-site overview|All maps' && tp.n === 7 && tp.rows === 1 &&
      tp.looksA.join('|') === 'Dashboard dark' && tp.list.length === 6 && /^Sensor states/.test(tp.list[0]) && tp.looksB.join('|') === 'Dashboard light' && tp.fit && tp.wider > 1280 && tp.narrower <= 1280, tp);
    check('1.29.1/2.25.0: Templates panel: only templates, no sideways scroll, the test maps are hidden, and the checklist counts only real stand-ins (not Root)',
      tp.first && tp.noSide && !tp.testMaps && !tp.todo.some((x) => /Root/.test(x)) && (tp.todo.length ? tp.head === 'Choose a sensor for ' + tp.todo.length + ' of 6 objects' : tp.head === 'Every object shows real data'), tp);

    /* 1.30.0: the page fits the window; tiles under three headings; a Look button; the Draft line; the bar under an item at the top
       of the canvas (not over the toolbar); a gauge given a device opens the device's sensors instead of taking it */
    const u30 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); await wait(300);
      const pn = document.getElementById('panel'), fits = document.documentElement.scrollWidth <= document.documentElement.clientWidth && (!pn || pn.scrollWidth <= pn.clientWidth + 1);
      const heads = [].map.call(document.querySelectorAll('#dashpanel .addgrid .addgh'), (x) => x.textContent);
      const dr = document.getElementById('ddraft'), draft = !dr.hidden && dr.textContent;
      const lb = document.getElementById('dlookbtn'); lb.click(); await wait(300);
      const look = { title: document.getElementById('drtitle').textContent, looks: document.querySelectorAll('#dlaypop .ly-looks .ly-t').length, tmpl: document.querySelectorAll('#dlaypop .ly-tmpl').length };
      lb.click(); await wait(200);
      const top = [].slice.call(document.querySelectorAll('#dcanvas .ditem')).filter((n) => n.getClientRects().length).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
      DASHAPI.select(parseInt(top.getAttribute('data-id'), 10)); await wait(1200);
      const fb = document.getElementById('dfbar'), bar = { hidden: fb.hidden, top: fb.getBoundingClientRect().top, scroll: document.getElementById('dscroll').getBoundingClientRect().top };
      DASHAPI.add('tpl:gauge'); await wait(600);
      const g = DASHAPI.selected(), dev = document.querySelector('#tgttree .trn[data-type="device"]');
      if (dev) dev.click(); await wait(1000);
      const g2 = DASHAPI.selected();
      return { fits, heads, draft, look, bar, gauge: { dev: !!dev, before: g.p.target.id, after: g2.p.target.id, msg: document.getElementById('tgtmsg').textContent, sensors: document.querySelectorAll('#tgttree .trn[data-type="sensor"]').length } };
    });
    check('1.30.0: page and side panel fit (no sideways scroll), tiles in three groups, Look button, Draft line, bar not over the toolbar, a gauge asks for a sensor',
      u30.fits && u30.heads.join('|') === 'Live data|Text and shapes|Map tools' && u30.draft === 'Draft: publish to update PRTG' &&
      u30.look.title === 'Look' && u30.look.looks > 0 && u30.look.tmpl === 0 && !u30.bar.hidden && u30.bar.top >= u30.bar.scroll &&
      u30.gauge.dev && u30.gauge.after === u30.gauge.before && /^A gauge needs a sensor, not a device/.test(u30.gauge.msg) && u30.gauge.sensors > 0, u30);

    /* 1.31.0: after a template, Publish offers a new map (picked) or the open map; Review makes the new map first. Loading a map
       says the canvas objects stay. (1.34.0: the Object builder tab is gone.) */
    const u31 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), $ = (id) => document.getElementById(id);
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'pub' })); await wait(300);
      const pt = $('pushto'), inMore = !!pt.closest('#pushmore'), shown = !!pt.getClientRects().length;
      const radios = () => [].map.call(pt.querySelectorAll('input[name=ptwhere]'), (r) => r.value + (r.checked ? '*' : '')).join(',');
      const r0 = radios(), name0 = $('ptname').value, open = pt.querySelector('#ptopen span').textContent;
      pt.querySelector('input[value=open]').click(); await wait(100);
      const asOpen = { r: radios(), to: pt.querySelector('strong').textContent };
      pt.querySelector('input[value=new]').click(); await wait(100);
      $('ptname').value = 'Template test map'; $('ptname').dispatchEvent(new Event('input', { bubbles: true }));
      const before = $('pushmap').options.length;
      $('pushreview').click();
      for (let i = 0; i < 60 && $('pushlist').hidden; i++) await wait(100);
      const rev = { hint: (pt.querySelector('.pt-n') || {}).textContent, maps: $('pushmap').options.length - before, note: /Nothing is made in PRTG yet/.test($('pushlist').textContent), go: $('pushgo').textContent, newOn: !!(pt.querySelector('input[value=new]') || {}).checked };   /* 2.25.0: Review makes nothing */
      $('pushgo').click();
      for (let i = 0; i < 100 && ($('pushmap').options.length === before || PUSHAPI.state.busy); i++) await wait(100);
      await wait(300);
      const made = { rev, maps: $('pushmap').options.length - before, sel: $('pushmap').selectedOptions[0].text, list: /Template test map/.test($('pushlist').textContent), choice: pt.querySelectorAll('input[name=ptwhere]').length, newOn: !!(pt.querySelector('input[value=new]') || {}).checked };   /* 2.23.1: the choice stays, set to the map just made */
      $('pushmap').value = '2001'; $('pushmap').dispatchEvent(new Event('change'));
      $('exload').click();
      for (let i = 0; i < 60 && !/Your \d+ objects? on the canvas/.test($('exmsg').textContent); i++) await wait(100);
      return { inMore, shown, r0, name0, open, asOpen, made, load: $('exmsg').textContent, obj: !!$('mObj'), tabs: [].map.call(document.querySelectorAll('#modebar .tabs button'), (b) => b.textContent).join('|') };
    });
    check('1.31.0: after a template Publish offers a new map (picked) or the open map; Review only lists, Publish makes the new map (2.25.0); Load says the canvas stays; no Object builder tab (1.34.0)',
      !u31.inMore && u31.shown && u31.r0 === 'new*,open' && /^NOC wallboard/.test(u31.name0) && /^The open map/.test(u31.open) &&
      u31.asOpen.r === 'new,open*' && u31.asOpen.to !== 'a new map' && u31.made.rev.maps === 0 && /^Review lists what goes on this map\. Nothing is made in PRTG until you press Publish/.test(u31.made.rev.hint) && u31.made.rev.note && /^Make the map and publish/.test(u31.made.rev.go) && u31.made.rev.newOn && u31.made.maps === 1 && u31.made.sel === 'Template test map' && u31.made.choice === 2 && !u31.made.newOn &&
      /on the canvas stay: Publish puts them on this map\.$/.test(u31.load) && !u31.obj && u31.tabs === 'Map designer', u31);

    /* 1.31.1: a Text object's words are typed right on the canvas (double-click; Enter keeps them, Esc does not; one Undo step) */
    const u311 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); await wait(300);
      DASHAPI.add('tpl:text'); await wait(800);
      const id = DASHAPI.selected().id, txt = () => JSON.parse(DASHAPI.layoutText()).items.find((x) => x.id === id).p.cfg.txt;
      const key = (t, k, sh) => t.dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey: !!sh, bubbles: true, cancelable: true }));
      const dbl = () => document.querySelector('#dcanvas .ditem[data-id="' + id + '"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
      dbl(); await wait(200);
      let ta = document.querySelector('textarea.txedit');
      const opened = !!ta && document.activeElement === ta, barHidden = document.getElementById('dfbar').style.opacity === '0';
      ta.value = 'Core network\nBuilding A'; key(ta, 'Enter'); await wait(300);
      const a = txt(), gone = !document.querySelector('textarea.txedit'), barBack = document.getElementById('dfbar').style.opacity === '';
      dbl(); await wait(200); ta = document.querySelector('textarea.txedit'); ta.value = 'not kept'; key(ta, 'Escape'); await wait(300);
      const b = txt();
      document.getElementById('dundo').click(); await wait(300);
      return { opened, barHidden, a, gone, barBack, b, undone: txt() };
    });
    check('1.31.1: double-click a Text object to type its words on the canvas; Enter keeps them, Esc does not, Undo takes them back',
      u311.opened && u311.barHidden && u311.a === 'Core network\nBuilding A' && u311.gone && u311.barBack && u311.b === u311.a && u311.undone !== u311.a, u311);

    /* 1.32.0: step 1 starts with the objects' install state (the stand-in has most of them missing), a chip over the canvas and a
       line in Publish say so; an empty canvas offers a template, an object or an existing map */
    const u32 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), $ = (id) => document.getElementById(id);
      const ts = $('tsbox'), prev = ts.previousElementSibling, chip = $('tschip'), pw = $('tswarn-pub');
      const st = { top: !prev && ts.parentNode.parentNode.id === 'mapfs', warn: ts.classList.contains('warn'), why: /must be installed/.test(ts.textContent),
        chip: !!chip && !chip.hidden && chip.textContent, pub: !!pw && !pw.hidden && /not installed/.test(pw.textContent) && pw.querySelectorAll('button').length === 3 && /“/.test(pw.textContent) };
      const full = !$('dempty').hidden;
      $('dlayout').value = JSON.stringify({ w: 1920, h: 1080, items: [], nextId: 1 }); $('dload').click(); await wait(300);
      const empty = !$('dempty').hidden, btns = [].map.call(document.querySelectorAll('#dempty button[data-go]'), (b) => b.getAttribute('data-go')).join(',');
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'pub' })); await wait(200);
      document.querySelector('#dempty button[data-go=obj]').click(); await wait(200);
      const step = document.body.getAttribute('data-dstep');
      return { st, full, empty, btns, step };
    });
    check('1.32.0: step 1 starts with the objects’ install state, a chip over the canvas and a line in Publish when some are missing; an empty canvas offers four ways to start',
      u32.st.top && u32.st.warn && u32.st.why && /not installed/.test(u32.st.chip) && u32.st.pub && !u32.full && u32.empty && u32.btns === 'close,tmpl,want,obj,map' && u32.step === 'add', u32);

    /* 1.32.1: the canvas asks PRTG for every channel of a gauge (PRTG's 5 rows can leave out the sensor's main channel) */
    await page.evaluate(async () => { document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); DASHAPI.add('tpl:gauge'); await new Promise((ok) => setTimeout(ok, 2500)); });
    const u321 = (await state()).log.filter((l) => l.path === '/controls/mapobjectpreview.htm' && /gauge/.test(l.q.mapelements || '')).map((l) => l.q.count);
    check('1.32.1: the canvas preview of a gauge asks PRTG for every channel, not 5', u321.length > 0 && u321.every((c) => +c > 5), u321);

    /* 1.32.2: the Icon menu's style pictures show PRTG's up, warning and down colours (they were black), Status bar and pill too */
    await page.evaluate(() => DASHAPI.add('tpl:icon'));
    await page.waitForFunction(() => { const h = document.querySelector('#dfbar .tplhost > div'); return !!(h && h.shadowRoot && [].some.call(h.shadowRoot.querySelectorAll('button.t'), (x) => /^Icon/.test(x.textContent))); }, null, { timeout: 10000 });
    const u322 = await page.evaluate(async () => {
      const sr = document.querySelector('#dfbar .tplhost > div').shadowRoot;
      [].find.call(sr.querySelectorAll('button.t'), (x) => /^Icon/.test(x.textContent)).click();
      await new Promise((ok) => setTimeout(ok, 400));
      const shot = (v) => sr.querySelector('.shot[data-v="' + v + '"]');
      const dot = [].map.call(shot('dot').querySelectorAll('.map_object svg circle, .map_object svg path, .map_object svg rect'), (e) => getComputedStyle(e).fill).slice(0, 3);
      const pill = [].map.call(shot('pill').querySelectorAll('.pst-pill'), (e) => getComputedStyle(e).backgroundColor + '|' + e.offsetWidth);
      return { dot, pill };
    });
    check('1.32.2: the Icon menu’s style pictures are drawn in PRTG’s up, warning and down colours, Status pill included',
      u322.dot.join() === 'rgb(184, 196, 25),rgb(245, 197, 0),rgb(227, 6, 19)' && u322.pill.length === 3 && /rgb\(184, 196, 25\)\|[1-9]/.test(u322.pill[0]) && /rgb\(227, 6, 19\)/.test(u322.pill[2]), u322);

    /* 1.33.0: "Publishing to" keeps the map's name while a push runs (the map list is greyed out then); a new Shape is a left arrow */
    const u33 = await page.evaluate(async () => {
      const m = document.getElementById('pushmap'), pt = () => document.getElementById('pushto').textContent;
      m.value = m.options[0].value; m.dispatchEvent(new Event('change'));
      PUSHAPI.state.busy = true; m.dispatchEvent(new Event('change'));
      const busy = pt(), grey = m.disabled;
      PUSHAPI.state.busy = false; m.dispatchEvent(new Event('change'));
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); DASHAPI.add('tpl:shape');
      await new Promise((ok) => setTimeout(ok, 300));
      return { busy, grey, name: m.options[0].text, shape: JSON.stringify(DASHAPI.selected().p.cfg) };
    });
    check('1.33.0: Publishing to keeps the map’s name while a push runs; a new Shape starts as the left arrow',
      u33.grey && u33.busy.indexOf(u33.name) >= 0 && !/no map chosen/.test(u33.busy) && u33.shape === '{"kind":"b_arrow","dir":"left"}', u33);

    /* 1.34.0: the Tile's Kind offers Camera, with the address and its warning (1.36.2: only there; no Camera tile in the Design step) */
    const u34 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); await wait(300);
      const tileBtn = !!document.querySelector('#dashpanel .addgrid [data-add="tpl:tile:camera"]');
      DASHAPI.add('tpl:tile'); await wait(1500);
      const id = DASHAPI.selected().id, sr = document.querySelector('#dfbar .tplhost > div').shadowRoot;
      [].find.call(sr.querySelectorAll('button.t'), (x) => /^Tile/.test(x.textContent)).click(); await wait(200);
      let pop = [].find.call(sr.querySelectorAll('.pop'), (x) => !x.hidden);
      pop.querySelector('.shot[data-v="camera"]').click(); await wait(1200);
      pop = [].find.call(sr.querySelectorAll('.pop'), (x) => !x.hidden);
      const it = JSON.parse(DASHAPI.layoutText()).items.find((x) => x.id === id), on = pop && pop.querySelector('.shot.on');
      return { tileBtn, tpl: it.p.tpl, kindSaved: it.p.cfg && it.p.cfg.kind, kind: on ? on.textContent : '', text: pop ? pop.innerText : '', wide: pop ? Math.round(pop.getBoundingClientRect().width) : 0 };
    });
    check('1.34.0: Camera is a kind in the Tile menu, with the camera address and its warning, and the menu stays narrow; no Camera tile of its own (1.36.2)',
      !u34.tileBtn && u34.tpl === 'tile' && u34.kindSaved === 'camera' && u34.kind === 'Camera' && /Camera picture address/.test(u34.text) &&
      /every PRTG user who can see the map can read it/.test(u34.text) && /Refresh every/.test(u34.text) && u34.wide > 0 && u34.wide < 560, u34);

    /* 1.35.0: dark unless light is chosen; the switch in the header flips it and is remembered; the canvas (the PRTG map) stays light */
    const u35 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), H = document.documentElement, b = document.getElementById('themebtn');
      const bg = (id) => getComputedStyle(document.getElementById(id)).backgroundColor;
      const d0 = H.getAttribute('data-theme'), panel0 = bg('dwrap'), canvas0 = bg('dcanvas'), tip0 = b.getAttribute('data-tip');
      b.click(); await wait(100);
      const d1 = H.getAttribute('data-theme'), panel1 = bg('dwrap'), canvas1 = bg('dcanvas'), kept = localStorage.getItem('ms_theme'), tip1 = b.getAttribute('data-tip');
      b.click(); await wait(100);
      return { d0, d1, back: H.getAttribute('data-theme'), panel0, panel1, canvas0, canvas1, kept, tip0, tip1, again: localStorage.getItem('ms_theme') };
    });
    check('1.35.0: Map Studio starts dark; the header switch turns it light and back, and is remembered; the canvas stays white in both',
      u35.d0 === 'dark' && u35.d1 === 'light' && u35.back === 'dark' && u35.panel0 !== u35.panel1 && u35.panel1 === 'rgb(255, 255, 255)' &&
      u35.canvas0 === 'rgb(255, 255, 255)' && u35.canvas1 === 'rgb(255, 255, 255)' && u35.kept === 'light' && u35.again === 'dark' &&
      u35.tip0 === 'Switch to the light look' && u35.tip1 === 'Switch to the dark look', u35);

    /* 1.36.0: every Design tile has its coloured picture; the page's font is Roboto Condensed */
    const u36 = await page.evaluate(() => {
      const tiles = [].slice.call(document.querySelectorAll('#dashpanel .addgrid .btn'));
      return { n: tiles.length, pics: tiles.filter((b) => b.querySelector('svg.ci')).length, none: tiles.filter((b) => !b.querySelector('svg.ci')).map((b) => b.textContent.trim()),
        font: getComputedStyle(document.body).fontFamily, canvas: getComputedStyle(document.getElementById('dcanvas')).fontFamily };
    });
    check('1.36.0: all 22 Design tiles have their coloured picture; the page uses Roboto Condensed, the canvas keeps Roboto',
      u36.n === 22 && u36.pics === 22 && /^"?Roboto Condensed"?,/.test(u36.font) && /^"?Roboto"?,/.test(u36.canvas), u36);

    /* 1.37.0: the dark look's palette; the header's name in two lines; nothing faded with transparency in the dark look */
    const u37 = await page.evaluate(async () => {
      const H = document.documentElement, cs = (el) => getComputedStyle(el), q = (s) => document.querySelector(s);
      const was = H.getAttribute('data-theme'); MSTHEME.set('dark'); await new Promise((ok) => setTimeout(ok, 300));   /* 1.38.0: buttons fade their colours in 0.12 s */
      const ico = [].slice.call(document.querySelectorAll('.ico')).filter((b) => b.offsetParent), on = ico.filter((b) => !b.disabled)[0], off = ico.filter((b) => b.disabled)[0];
      const fake = document.createElement('button'); fake.className = 'btn'; fake.disabled = true; fake.textContent = 'x'; document.getElementById('dashpanel').appendChild(fake);
      const r = { wm1: q('header h1 .wm1').textContent, wm2: cs(q('header h1 .wm2')).color, ver: !!q('header h1 .wm2 #ver'), text: cs(H).getPropertyValue('--ms-text').trim(),
        icon: on && cs(on).color, offColor: off && cs(off).color, offOpacity: off && cs(off).opacity, btnOff: cs(fake).opacity + ' ' + cs(fake).color,
        canvasText: cs(document.getElementById('dcanvas')).getPropertyValue('--fg-ink').trim() };
      fake.remove(); MSTHEME.set('light'); r.lightWm2 = cs(q('header h1 .wm2')).color; MSTHEME.set(was || 'dark');
      return r;
    });
    check('1.37.0: dark look from one palette (icons #cbd5e1, disabled #536174 without fading); header "Map Studio" over a cyan "for PRTG"; the canvas keeps the light colours',
      u37.wm1 === 'Map Studio' && u37.wm2 === 'rgb(34, 197, 234)' && u37.ver && u37.text === '#f1f5f9' && u37.icon === 'rgb(203, 213, 225)' &&
      (!u37.offColor || (u37.offColor === 'rgb(83, 97, 116)' && u37.offOpacity === '1')) && u37.btnOff === '1 rgb(83, 97, 116)' &&
      u37.canvasText !== '' && !/ms-/.test(u37.canvasText) && u37.lightWm2 === 'rgb(0, 174, 239)', u37);

    /* 1.38.0: the steps as plain numbered tabs; buttons in one look; the zoom bar's - and + and the double-click for 100 % */
    const u38 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), cs = (el) => getComputedStyle(el), q = (s) => document.querySelector(s);
      MSTHEME.set('dark'); await wait(300);
      const tabs = [].slice.call(document.querySelectorAll('#dtabs button')), on = tabs.filter((b) => b.classList.contains('on'))[0];
      const dti = tabs.map((b) => cs(b.querySelector('.dti')).backgroundColor);
      const ico = [].slice.call(document.querySelectorAll('#dashstage .ico')).filter((b) => b.offsetParent && !b.classList.contains('txt'))[0];
      const zi = q('#dzin'), mi = q('#dzminus'), pl = q('#dzplus'), zv = q('#dzval');
      zi.value = '68'; zi.dispatchEvent(new Event('change')); await wait(50); const z0 = zi.value;
      pl.click(); await wait(50); const z1 = zi.value; mi.click(); mi.click(); await wait(50); const z2 = zi.value;
      zv.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); await wait(50); const z3 = zi.value;
      const msg = q('#prtgmsg'), was = msg.className; msg.className = 'ok'; const okBg = cs(msg).backgroundColor, okFg = cs(msg).color; msg.className = was;
      return { n: tabs.length, text: tabs.map((b) => b.textContent.replace(/\s+/g, ' ').trim()).join('|'), dti: dti.join(','), onColor: on && cs(on).color, onLine: on && cs(on).borderBottomColor,
        ico: ico && (cs(ico).width + ' ' + cs(ico).borderRadius + ' ' + cs(ico.querySelector('svg')).width), z0, z1, z2, z3, okBg, okFg,
        connect: cs(q('.lgbtn')).backgroundColor, bar: cs(q('#dzoombar')).height };
    });
    check('1.38.0: "1 Map 2 Design 3 Publish" as plain tabs (no circles, the open one cyan underlined); 32 px buttons, 18 px icons; zoom - and + by tens, double-click 100 %; calm success band; Connect on #007db8',
      u38.n === 3 && /^1 ?Map\|2 ?Design/.test(u38.text) && /^(rgba\(0, 0, 0, 0\),?){3}$/.test(u38.dti) && u38.onColor === 'rgb(34, 197, 234)' && u38.onLine === 'rgb(34, 197, 234)' &&
      u38.ico === '32px 6px 18px' && u38.z0 === '68' && u38.z1 === '70' && u38.z2 === '50' && u38.z3 === '100' &&
      u38.okBg === 'rgb(23, 42, 44)' && u38.okFg === 'rgb(134, 207, 160)' && u38.connect === 'rgb(0, 125, 184)' && u38.bar === '44px', u38);

    /* 1.38.1: the start card is dark in the dark look and light in the light look, with the new pictures */
    const u381 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), e = document.getElementById('dempty'), cs = (x) => getComputedStyle(x);
      MSTHEME.set('dark'); await wait(200); const dark = cs(e).backgroundColor, darkH = cs(e.querySelector('.de-h')).color;
      MSTHEME.set('light'); await wait(200); const light = cs(e).backgroundColor; MSTHEME.set('dark');
      return { dark, darkH, light, cube: !!e.querySelector('svg.de-cube path[fill^="url"]'), squares: e.querySelectorAll('button[data-go=tmpl] svg rect').length };
    });
    check('1.38.1: the start card is dark in the dark look (light text), light in the light look; four squares, a coloured cube, a map',
      u381.dark === 'rgb(23, 36, 54)' && u381.darkH === 'rgb(241, 245, 249)' && u381.light === 'rgb(255, 255, 255)' && u381.cube && u381.squares === 4, u381);

    /* 1.39.0: the Map step like the owner's mockup */
    const u39 = await page.evaluate(() => {
      const q = (x) => document.querySelector(x), cs = (e, p) => getComputedStyle(e, p);
      return { title: cs(q('#modebar>.tabs')).display, zip: q('#tszip').textContent, zipIcon: cs(q('#tszip'), '::before').content,
        load: q('#exload').className, card: cs(q('#prtgbar')).borderRadius, del: cs(q('#deleteMapBtn'), '::before').content };
    });
    check('1.39.0: no Map designer title; connection row a card; Download ZIP with its picture; Load is a main button; Delete this map has a picture',
      u39.title === 'none' && u39.zip === 'Download ZIP' && u39.zipIcon === '""' && u39.load === 'btn' && u39.card === '8px' && u39.del === '""', u39);

    /* 1.39.2: the card says Publish to, then Published to; the result sits by the button, in view, and goes with the next change */
    const seen = () => page.evaluate(() => {
      const $ = (id) => document.getElementById(id), box = $('pushresult'), pt = $('pushto'), r = box.getBoundingClientRect(), p = $('panel').getBoundingClientRect();
      return { card: pt.querySelector('.pt-l').textContent, cardCls: pt.className, shown: !box.hidden && r.height > 0, inView: r.top >= p.top && r.bottom <= p.bottom + 1,
        cls: box.className, title: box.querySelector('b').textContent, text: box.querySelector('span').textContent,
        band: $('prtgmsg').hidden, under: $('pushmsg').textContent, list: $('pushlist').hidden, go: $('pushgo').disabled, draft: $('ddraft').textContent,
        vm: !$('pushview').hidden && box.contains($('pushview')) ? $('pushview').getAttribute('href') + '|' + $('pushview').textContent : '', map: $('pushmap').value };
    });
    const toStep = (k) => page.evaluate(async (k) => { document.dispatchEvent(new CustomEvent('gotodashtab', { detail: k })); await new Promise((ok) => setTimeout(ok, 200)); }, k);
    await start(); await addGauge('a.htm'); await toStep('pub');
    await page.evaluate(() => { for (let i = 0; i < 10; i++) DASHAPI.addObject({ cat: 'Gauges', name: 'Gauge ' + i, value: 'a.htm', target: { id: 3001, name: 'Sensor' } }); });
    await page.click('#pushreview');
    const a = await seen();
    await page.click('#pushgo');
    await page.waitForFunction(() => !PUSHAPI.state.busy, null, { timeout: 30000 });
    await page.waitForTimeout(300);
    const b = await seen();
    check('1.39.2: before publishing the card says "Publish to"; after it "Published to", with the result in view by the button and nowhere else; the list goes',
      a.card === 'Publish to' && !a.shown && !a.go && b.card === '✓ Published to' && /done/.test(b.cardCls) && b.shown && b.inView && b.cls === 'ok' &&
      b.title === '✓ Published' && /^Added 11 items/.test(b.text) && b.band && b.under === '' && b.list && b.go, { a, b });
    check('3.1.0: after publishing, an Open in View Map button opens the map in PRTG',
      !a.vm && b.vm === location0(b.map), b.vm);
    function location0(m) { return BASE + '/map.htm?id=' + m + '|Open in View Map'; }
    await page.click('#pushreview');
    const same = await seen();
    await toStep('add'); await toStep('pub');
    const back = await seen();
    check('1.39.2: Review with nothing changed says "Nothing to publish" by the button; leaving the step clears the result',
      same.shown && same.title === '✓ Nothing to publish' && same.card === '✓ Up to date:' && !back.shown && back.card === 'Publish to', { same, back });
    await page.evaluate(() => PUSHAPI.undo());
    await page.waitForFunction(() => !PUSHAPI.state.busy, null, { timeout: 30000 });
    const un = await seen();
    check('3.1.0: after Undo there is no Open in View Map button', !un.vm, un.vm);
    check('1.39.2: after Undo the card and the result say undone, and the canvas is a draft again',
      un.card === '✓ Undone on' && un.title === '✓ Undone' && /Removed 11 items/.test(un.text) && /^Draft/.test(un.draft), un);
    await start(); await addGauge('a.htm'); await toStep('pub');
    await mock('/__mode?m=' + encodeURIComponent('{"addfail":1}'));
    await push();
    const bad = await seen();
    check('1.39.2: a publish that fails says so, in red, and the canvas stays a draft',
      bad.card === 'Not finished on' && /failed/.test(bad.cardCls) && bad.cls === 'err' && bad.title === 'Publishing did not finish' && /^Stopped after 0 of 1/.test(bad.text) && /^Draft/.test(bad.draft), bad);

    /* 1.40.0: the bell is always there and gets a dot for a new version; the user button shows who is signed in and the connection's controls */
    await start();
    const u40 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), $ = (id) => document.getElementById(id);
      const bell = $('updbtn'), plain = { shown: !bell.hidden && bell.getBoundingClientRect().width > 0, has: bell.classList.contains('has'), svg: !!bell.querySelector('svg') };
      localStorage.setItem('prtgMapTool.update', JSON.stringify({ at: Date.now(), v: '99.0.0', notes: [], more: 0 })); MSUPD.paint();
      const lit = bell.classList.contains('has'); localStorage.removeItem('prtgMapTool.update'); MSUPD.paint();
      const ub = $('userbtn'); ub.click(); await wait(50);
      const m = $('usermenu'), open = { shown: !m.hidden, name: ub.querySelector('.ub-nm').textContent, ini: ub.querySelector('.ub-in').textContent, dot: ub.querySelector('.ub-dot').className,
        items: [].map.call(m.querySelectorAll('.um-b button'), (b) => b.textContent).join('|'), rows: [].map.call(m.querySelectorAll('dt'), (d) => d.textContent).join('|') };
      document.body.click(); await wait(50); const closed = m.hidden;
      ub.click(); await wait(50); [].find.call(m.querySelectorAll('.um-b button'), (b) => /Disconnect/.test(b.textContent)).click(); await wait(100);
      const off = { name: ub.querySelector('.ub-nm').textContent, dot: ub.querySelector('.ub-dot').className, menu: m.hidden };
      ub.click(); await wait(50); const offItems = [].map.call(m.querySelectorAll('.um-b button'), (b) => b.textContent).join('|');
      [].find.call(m.querySelectorAll('.um-b button'), (b) => /Connect/.test(b.textContent)).click(); await wait(50);
      return { plain, lit, open, closed, off, offItems, pop: !$('prtgpop').hidden };
    });
    check('1.40.0: the bell is always in the header and gets a dot for a new version; the user button names who is signed in, the server and its controls, and Disconnect and Connect work from it',
      u40.plain.shown && !u40.plain.has && u40.plain.svg && u40.lit && u40.open.shown && u40.open.name === 'testuser' && u40.open.ini === 'TE' && u40.open.dot === 'ub-dot ok' &&
      u40.open.items === 'Refresh maps and objects|Switch server|Disconnect' && /^Server\|Maps/.test(u40.open.rows) && u40.closed &&
      u40.off.name === 'Not connected' && u40.off.dot === 'ub-dot off' && u40.off.menu && u40.offItems === 'Connect' && u40.pop, u40);

    /* 1.40.0: the GIF object: a tile, a web address or a file kept in the map, drawn on the canvas */
    await start(); await toStep('add');
    const u40g = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const tile = document.querySelector('#dashpanel .addgrid [data-add="tpl:gif"]');
      DASHAPI.add('tpl:gif'); await wait(800);
      const id = DASHAPI.selected().id, px = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';
      DASHAPI.tplSet(id, { src: 'file', data: px, fname: 'dot.gif', fit: 'cover' }); await wait(300);
      const html = DASHAPI.pushItems().find((x) => x.id === id).html, cfg = DASHAPI.tplCfgOf(html);
      /* the object's own code, as PRTG's map runs it, on a stand-in item with those settings, and on one with something else in them */
      const T = MSTPL.find((x) => x.t === 'gif');
      await new Promise((ok) => { const s = document.createElement('script'); s.src = 'templates/' + T.code; s.onload = ok; document.head.appendChild(s); });
      const mk = (id2, before) => { const d = document.createElement('div'); d.id = id2; d.className = 'map_object mssk msg'; d.style.cssText = 'position:absolute;left:-2000px;width:200px;height:100px';
        d.innerHTML = before + '<span class="msg-b"><span class="msg-def"><b>GIF</b><span class="msg-m"></span></span></span>'; document.body.appendChild(d); window.__MSK.gif(id2); return d; };
      const good = mk('gtest1', html), bad = mk('gtest2', html.replace(encodeURIComponent('image/gif'), encodeURIComponent('text/html')));
      await wait(300);
      const img = good.querySelector('img.msg-i');
      return { tile: !!tile && !!tile.querySelector('svg.ci') && tile.textContent.trim() === 'Image/GIF', kinds: T.kinds.length, src: !!img && img.getAttribute('src') === px, fit: img && img.style.objectFit,
        shown: !!img && img.style.display !== 'none', kept: !!cfg && cfg.data === px, lines: html.split('\n').every((l) => l.length < 900), bad: !!bad.querySelector('img.msg-i'),
        badSay: bad.querySelector('.msg-m').textContent, file: DASHAPI.pushItems().find((x) => x.id === id).object.value };
    });
    check('1.40.0: the GIF tile adds a GIF object; a file kept in the map goes to PRTG in short lines and the object draws it; anything but a picture is refused',
      u40g.tile && u40g.kinds === 0 && u40g.src && u40g.fit === 'cover' && u40g.shown && u40g.kept && u40g.lines && !u40g.bad && /gear/.test(u40g.badSay) && /map-studio-object-gif\.htm$/.test(u40g.file), u40g);

    /* 2.4.0: the Sensor panel: its tile, and its own code on a stand-in item with PRTG's JSON (a top list and channels) */
    await start(); await toStep('add');
    const u24p = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const tile = document.querySelector('#dashpanel .addgrid [data-add="tpl:panel"]');
      const T = MSTPL.find((x) => x.t === 'panel');
      await new Promise((ok) => { const s = document.createElement('script'); s.src = 'templates/' + T.code; s.onload = ok; document.head.appendChild(s); });
      const file = await (await fetch('templates/' + T.file)).text();
      const body = file.slice(file.indexOf('<div class="msp-b">'), file.indexOf('<#mapobject type="htmlafter"'));
      const TD = { t1: { topdata: [{ position: 1, SourceIP: 'pc1 (10.0.0.5)', SourcePort: '443', DestinationIP: '[10.0.0.9]', DestinationPort: '51000', Protocol: '6', Size: 3 * 1048576 },
        { position: 2, SourceIP: '[10.0.0.7]', DestinationIP: '[10.0.0.9]', Size: 2048 }, { position: 'Other', SourceIP: '', Size: 99 }] }, t2: {}, t3: {},
        ch: { channels: [{ name: 'Downtime', info: { data: [{ id: -4, status: 3, lastvalue: '' }] } }, { name: 'Total', info: { data: [{ id: -1, status: 3, lastvalue: '12 Mbit/s' }] } },
          { name: 'Errors', info: { data: [{ id: 2, status: 5, lastvalue: '4 #' }] } }] } };
      const fill = (html) => html.replace(/<div class="msp-d" data-k="(\w+)" hidden><!--[\s\S]*?-->/g, (m, k) => '<div class="msp-d" data-k="' + k + '" hidden><!--' + JSON.stringify(TD[k]) + '-->').replace(/<#[^>]*>/g, '');
      const mk = (id2, before) => { const d = document.createElement('div'); d.id = id2; d.className = 'map_object mssk msp msp-st msp-st-sensg'; d.setAttribute('objectid', '7');
        d.style.cssText = 'position:absolute;left:-3000px;width:440px;height:760px'; d.innerHTML = before + fill(body); document.body.appendChild(d); window.__MSK.panel(id2); return d; };
      const cfg = (c) => '<i class="mst-cfg" data-c="' + encodeURIComponent(JSON.stringify(c)) + '"></i>';
      const a = mk('ptest1', ''), b = mk('ptest2', cfg({ bot: 'ch', look: 'Dark card', g1: false, ov: { bg: 'none' }, title: 'Edge flows' }));
      await wait(400);
      return { tile: !!tile && !!tile.querySelector('svg.ci') && tile.textContent.trim() === 'Sensor panel', kinds: T.kinds.join(), w: T.w, h: T.h,
        lab: a.querySelector('.msp-bl').textContent, rows: a.querySelectorAll('.msp-r').length, first: a.querySelector('.msp-r .msp-wa').textContent, size: a.querySelector('.msp-r .msp-sz').textContent,
        tag: (a.querySelector('.msp-tag') || {}).textContent, lab2: b.querySelector('.msp-bl').textContent, chips: [].map.call(b.querySelectorAll('.msp-chip'), (c) => c.textContent).join('|'),
        downCol: b.querySelectorAll('.msp-chip')[1] && b.querySelectorAll('.msp-chip')[1].style.getPropertyValue('--cc'), card: b.style.getPropertyValue('--c-card'),
        g1: b.querySelector('.msp-g[data-g="1"]').style.display, name: b.querySelector('.msp-nm').textContent, lines: file.split('\n').every((l) => l.length < 900) };
    });
    check('2.4.0: the Sensor panel tile; its code builds the top talkers (no "Other" row) and the channels (no Downtime, PRTG’s status colours) from PRTG’s JSON, and keeps its settings',
      u24p.tile && u24p.kinds === 's' && u24p.lab === 'Top talkers' && u24p.rows === 2 && /^pc1 10\.0\.0\.5:443/.test(u24p.first) && u24p.tag === 'TCP' && u24p.size === '3.00MB' &&
      u24p.lab2 === 'Channels' && u24p.chips === 'Total12Mbit/s|Errors4#' && u24p.downCol === '#E30613' && u24p.card === 'transparent' && u24p.g1 === 'none' && u24p.name === 'Edge flows' && u24p.lines, u24p);

    /* 1.41.0: the search over the Design tiles */
    await start(); await toStep('add');
    const u41s = await page.evaluate(async () => {
      const q = document.getElementById('addq'), vis = () => [].filter.call(document.querySelectorAll('#dashpanel .addgrid > .btn'), (b) => !b.hidden && b.offsetParent).map((b) => b.textContent.trim());
      const type = (v) => { q.value = v; q.dispatchEvent(new Event('input')); return vis(); };
      const all = vis().length, pump = type('pump'), pic = type('picture'), none = type('zzzz'), noneSay = !document.querySelector('.addnone').hidden;
      q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); const back = vis().length;
      return { all, pump, pic, none, noneSay, back };
    });
    check('1.41.0: the search keeps the matching Design tiles (by name or usual words), says when none match, and Esc shows them all again',
      u41s.all === 22 && u41s.pump.join() === 'Industrial' && u41s.pic.indexOf('Image/GIF') >= 0 && u41s.pic.indexOf('Background') >= 0 && u41s.none.length === 0 && u41s.noneSay && u41s.back === 22, u41s);

    /* 1.41.0: the Updated badge on a Tile, drawn by the tile's own code from PRTG's lastcheck */
    const u41b = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), T = MSTPL.find((x) => x.t === 'tile');
      let f = await (await fetch('templates/' + T.file)).text();
      const cfg = (c) => '<i class="mst-cfg" data-c="' + encodeURIComponent(JSON.stringify(c)) + '"></i>';
      f = f.replace(/<#objectstatus name="lastcheck" id="<@objectid>">/, '12/3/2026 5:00:00 PM <span class="percent">[17 s ago]</span>').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[#@][^>]*>/g, '');
      await new Promise((ok) => { const s = document.createElement('script'); s.src = 'templates/' + T.code; s.onload = ok; document.head.appendChild(s); });
      const mk = (id, c) => { const d = document.createElement('div'); d.innerHTML = f.replace(/id="[^"]*" objectid/, 'id="' + id + '" objectid'); const r = d.querySelector('.map_object'); r.id = id; r.style.cssText += ';position:absolute;left:-2000px;width:300px;height:160px'; r.insertAdjacentHTML('afterbegin', cfg(c)); document.body.appendChild(r); window.__MSK.tile(id); return r; };
      const on = mk('tlu1', { lu: true }), off = mk('tlu2', {});
      await wait(400);
      const b = on.querySelector('.tlu');
      return { text: b && b.textContent, title: b && b.title, off: !!off.querySelector('.tlu'), lc: !!on.querySelector('.tlu-lc') };
    });
    check('1.41.0: a Tile with "Show when PRTG last checked it" says "Updated 17 s ago" (the date under the mouse); without it, nothing',
      u41b.text === 'Updated 17 s ago' && u41b.title === '12/3/2026 5:00:00 PM' && !u41b.off && u41b.lc, u41b);

    /* 2.7.0: "What do you want to show?": a choice suggests objects already set up; Add all puts them on free spots on the canvas, on a
       sensor found under the device picked in the tree (stand-in when none matches), then the panel folds; the start card opens it */
    await start();
    const u27 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' }));
      DASHAPI.clear && DASHAPI.clear();
      const box = document.getElementById('wantbox'), open0 = !box.classList.contains('folded'), n0 = DASHAPI.objectLayout().length;
      const choices = [].map.call(box.querySelectorAll('.wb-c'), (b) => b.textContent).join('|'), groups = box.querySelectorAll('.wb-g').length;
      const q = box.querySelector('.wb-q'), vis = () => [].filter.call(box.querySelectorAll('.wb-c'), (b) => !b.hidden);
      q.value = 'certificate ssl'; q.dispatchEvent(new Event('input'));
      const q1 = vis().length === 2 ? 'two' : (vis()[0] && vis()[0].getAttribute('data-want'));
      q.value = 'sql'; q.dispatchEvent(new Event('input')); const q1b = vis().map((b) => b.getAttribute('data-want')).join();
      q.value = ''; q.dispatchEvent(new Event('input')); const q0 = vis().length;
      box.querySelector('.wb-c[data-want="web"]').click(); if (box.querySelector('.wb-c.on')) box.querySelector('.wb-c.on').click();
      const card = /Choose what to monitor/.test(document.querySelector('#dempty [data-go="want"]').textContent);
      PUSHAPI.treePicked = () => ({ id: 2100, name: 'web01', type: 'device', up: [{ id: 50, name: 'Servers', type: 'group' }, { id: 0, name: 'Root', type: 'group' }] });
      PUSHAPI.sensorsUnder = (id) => Promise.resolve(id === 2100 ? [{ id: 9001, name: 'CPU Load on web01', sname: 'CPU Load', type: 'WMI CPU Load' }, { id: 9002, name: 'Memory on web01', sname: 'Memory', type: 'WMI Memory' }] : []);
      box.querySelector('.wb-c[data-want="server"]').click();
      const where = box.querySelector('.wb-where').textContent, rows = box.querySelectorAll('.wb-s').length;
      box.querySelector('.wb-foot .btn').click();
      await wait(300);
      const L = DASHAPI.objectLayout().slice(n0), sel = DASHAPI.selected();
      const its = L.map((o) => { DASHAPI.select(o.id); const s = DASHAPI.selected(); return { t: s.p.tpl, tg: o.target, dflt: o.dflt, title: (s.p.cfg || {}).title, slot: s.p.slot }; });
      DASHAPI.deselect();
      const r = L.map((o) => document.querySelector('#dcanvas [data-id="' + o.id + '"]')).filter(Boolean).map((n) => n.getBoundingClientRect());
      const overlap = r.some((a, i) => r.some((b, j) => i < j && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom));
      const folded = box.classList.contains('folded');
      document.getElementById('dempty').hidden = false;
      document.querySelector('#dempty [data-go="want"]').click();
      return { open0, choices, groups, q1: q1b, q0, q1x: q1, card, where, rows, its, sel: !!sel, overlap, nodes: r.length, folded, reopened: !box.classList.contains('folded') };
    });
    check('2.7.0: What do you want to show? sets up the suggested objects on the picked device’s sensors (stand-in when none matches), on free spots, folds after Add, and the start card opens it again',
      u27.open0 && u27.choices.split('|').length === 11 && u27.q1 === 'web' && u27.q0 === 11 && u27.groups === 2 && u27.card && /web01/.test(u27.where) && u27.rows === 3 && u27.its.length === 3 &&
      u27.its[0].t === 'gauge' && String(u27.its[0].tg) === '9001' && u27.its[1].t === 'gauge' && String(u27.its[1].tg) === '9002' && u27.its[2].t === 'tile' && (u27.its[2].dflt || String(u27.its[2].tg) === '0') && u27.its[0].slot === 'CPU load (a sensor)' &&
      u27.its[0].title === 'CPU load' && /a sensor/.test(u27.its[2].slot) && !u27.sel && u27.nodes === 3 && !u27.overlap && u27.folded && u27.reopened, u27);

    /* 3.2.0 (owner): map titles in capital letters; a title stays readable when the background turns dark (or light again); the
       dividing lines can be Boxes: all the lines and an edge all round, joined at the corners */
    const v320 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), qa = (s) => [...document.querySelectorAll(s)];
      window.confirm = () => true;
      const title = () => { for (const o of DASHAPI.objectLayout()) { DASHAPI.select(o.id); const s = DASHAPI.selected(); if (s.p.tpl === 'text') { DASHAPI.deselect(); return s.p.cfg; } } DASHAPI.deselect(); return {}; };
      DASHAPI.applyTemplate('Network sunburst'); await wait(300);
      const t0 = title();
      document.querySelector('.drb[data-rail="bg"]').click(); await wait(200);
      qa('#dbgpop .gp-seg button').find((x) => x.textContent === 'Colour').click(); await wait(100);
      qa('#dbgpop .bg-t').find((x) => x.getAttribute('data-tip') === 'Navy').click(); await wait(200);
      const t1 = title();
      qa('#dbgpop .bg-t').find((x) => x.getAttribute('data-tip') === 'White').click(); await wait(200);
      const t2 = title();
      document.querySelector('.drb[data-rail="bg"]').click(); await wait(100);
      DASHAPI.applyTemplate('NOC wallboard'); await wait(300);
      const t3 = title();
      document.querySelector('.drb[data-rail="looks"]').click(); await wait(200);
      const c = document.getElementById('dlooklines'); if (c && !c.checked) { c.click(); await wait(200); }
      const modes = qa('.ly-lmodes [data-mode]').map((x) => x.getAttribute('data-mode')).join();
      document.querySelector('.ly-lmodes [data-mode="all"]').click(); await wait(200);
      const nAll = document.querySelectorAll('#dcanvas [data-id]').length;
      document.querySelector('.ly-lmodes [data-mode="box"]').click(); await wait(200);
      const nBox = document.querySelectorAll('#dcanvas [data-id]').length;
      document.querySelector('.ly-lmodes [data-mode="all"]').click(); await wait(100);
      const c2 = document.getElementById('dlooklines'); if (c2 && c2.checked) { c2.click(); await wait(200); }   /* the next checks start without lines */
      document.querySelector('.drb[data-rail="looks"]').click(); await wait(100);
      return { t0: { u: t0.upper, c: t0.color || '' }, t1: t1.color, t2: t2.color, t3: { u: t3.upper, c: t3.color || '' }, modes, nAll, nBox };
    });
    check('3.2.0: template titles are in capital letters; a light title turns light on a navy background and dark again on white; Boxes adds the outside edge to the dividing lines',
      v320.t0.u === true && !v320.t0.c && v320.t1 === '#F8FAFC' && v320.t2 === '#1D2433' && v320.t3.u === true && !v320.t3.c &&
      v320.modes === 'all,box,vt,v' && v320.nBox === v320.nAll + 4, v320);

    /* 3.2.2 (owner): a layout cell that holds an object shows no outline until the mouse is over it; empty cells keep theirs */
    const v322 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); window.confirm = () => true;
      DASHAPI.applyTemplate('NOC wallboard'); await wait(1500);
      const pop = document.getElementById('dlaypop'); if (pop) pop.hidden = true;
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: 1, clientY: 1, bubbles: true }));
      const ov = document.getElementById('dlayov'), I = [...ov.querySelectorAll('i[data-k]')], bc = (n) => getComputedStyle(n).borderTopColor;
      const full = I.filter((n) => n.classList.contains('full')), empty = I.filter((n) => n.classList.contains('empty'));
      const out = { cells: I.length, full: full.length, all: ov.classList.contains('all'), fullCol: full[0] && bc(full[0]) };
      const r = full[0].getBoundingClientRect();
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true })); await wait(200);
      out.hov = full[0].classList.contains('hov'); out.hovCol = bc(full[0]); out.other = full[1] ? full[1].classList.contains('hov') : false;
      document.getElementById('dwrap').dispatchEvent(new MouseEvent('mouseleave')); await wait(200);
      out.left = full[0].classList.contains('hov');
      return out;
    });
    check('3.2.2: layout cells that hold an object show their outline only under the mouse',
      v322.cells > 0 && v322.full > 0 && !v322.all && /rgba\(0, 0, 0, 0\)|transparent/.test(v322.fullCol) && v322.hov && !/rgba\(0, 0, 0, 0\)/.test(v322.hovCol) && !v322.other && !v322.left, v322);

    /* 3.2.3 (owner): a template that needs PRTG tags says so on its card and in the Templates panel, with how many devices have each */
    const v323 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); window.confirm = () => true;
      document.getElementById('dtmplbtn').click(); await wait(300);
      const cards = [...document.querySelectorAll('#dlaypop .ly-tmpl .ly-c')], tagOf = (n) => { const c = cards.find((x) => (x.querySelector('.ly-n') || {}).textContent === n); return c && (c.querySelector('.ly-tagneed') || {}).textContent; };
      const out = { connected: !!(window.PRTGSTATE && PRTGSTATE.connected), multi: tagOf('Multi-site overview'), noc: tagOf('NOC wallboard'), withTag: cards.filter((c) => c.querySelector('.ly-tagneed')).length };
      DASHAPI.applyTemplate('Multi-site overview'); await wait(1500);
      document.getElementById('dtmplbtn').click(); await wait(200); if (document.getElementById('dlaypop').hidden) { document.getElementById('dtmplbtn').click(); await wait(200); }
      await wait(800);
      const box = document.querySelector('#dlaypop .tmpl-tags');
      out.box = box && box.textContent;
      out.rows = box ? [...box.querySelectorAll('li')].map((l) => l.textContent.trim()) : [];
      return out;
    });
    check('3.2.3: templates that need PRTG tags say so, with how many devices have each tag',
      /Needs PRTG tags: switch, firewall, server, accesspoint/.test(v323.multi || '') && !v323.noc && v323.withTag === 1 && /PRTG tags this map needs/.test(v323.box || '') &&
      v323.rows.length === 4 && /switch for Core switch on 1 device/.test(v323.rows[0]) && /firewall for Firewall No device with tag firewall/.test(v323.rows[1]) /* 3.3.1 wording */ && /server .*on 2 devices/.test(v323.rows[2]), v323);

    /* 2.8.0: the second round of templates: each puts all its objects on the canvas (none missing), in its look; sensor objects on the
       stand-in, counts and lists on Root; the Purdue shapes keep their own colour */
    const u28 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), out = {};
      window.confirm = () => true;
      for (const [n, k] of [['Traffic analysis', 6], ['MSP customer overview', 5], ['WAN site map', 4], ['Executive SLA scorecard', 8], ['Energy and building', 10], ['Condition monitoring (OT)', 10], ['Purdue levels (OT)', 13]]) {
        const ok = DASHAPI.applyTemplate(n); await wait(150);
        const L = DASHAPI.objectLayout(), its = L.map((o) => { DASHAPI.select(o.id); return DASHAPI.selected(); });
        const sens = its.filter((s) => s.p.slot && /\(a sensor\)/.test(s.p.slot)), rest = its.filter((s) => s.p.slot && !/\(a sensor\)/.test(s.p.slot));
        out[n] = { ok, n: L.length, want: k, looks: [...new Set(its.map((s) => (s.p.cfg || {}).look).filter(Boolean))].join(),
          root: rest.every((s) => String((s.p.target || {}).id) === '0'), sensOff: sens.every((s) => String((s.p.target || {}).id) !== '0' || !!s.p.targetDefault),
          keep: its.filter((s) => s.p.tpl === 'shape').map((s) => s.p.cfg.fill).join() };
      }
      DASHAPI.deselect();
      return out;
    });
    check('2.8.0: the seven new templates put all their objects on the canvas in their look, counts and lists on Root, the Purdue level boxes in their own colour',
      Object.values(u28).every((x) => x.ok && x.n === x.want && x.looks && x.looks.indexOf(',') < 0 && x.root) && u28['Executive SLA scorecard'].looks === 'Executive dark' &&
      u28['Purdue levels (OT)'].keep === Array(6).fill('#24324A').join(), u28);

    /* 2.15.0: the Network topology template: 13 device pictures in four tiers (on Root until a device is chosen), the tier boxes, the
       title and a Link style */
    const u215 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      window.confirm = () => true;
      const ok = DASHAPI.applyTemplate('Network topology'); await wait(150);
      const L = DASHAPI.objectLayout(), its = L.map((o) => { DASHAPI.select(o.id); return DASHAPI.selected(); }), ic = its.filter((s) => s.p.tpl === 'icon');
      DASHAPI.deselect();
      return { ok, n: L.length, icons: ic.length, dev: ic.every((s) => s.p.cfg.style === 'device' && s.p.cfg.dp && s.p.cfg.text === 'name' && /(a device)/.test(s.p.slot) && String((s.p.target || {}).id) === '0'),
        dps: ic.map((s) => s.p.cfg.dp).join(), links: its.filter((s) => s.p.tpl === 'links').length, shapes: its.filter((s) => s.p.tpl === 'shape').length };
    });
    check('2.15.0: the Network topology template puts 13 device pictures (on Root), 4 tier boxes, its title and a Link style on the canvas',
      u215.ok && u215.n === 19 && u215.icons === 13 && u215.dev && u215.links === 1 && u215.shapes === 4 && /^cloud-internet,router,firewall,switch-fabric/.test(u215.dps), u215);

    /* 2.23.4: the map background published goes under PRTG's lines (PRTG stacks every item above #mapsvg): a page built as PRTG 26.4
       builds View Map (#mapview, white, with #mapsvg, then the items, absolute, z-index 1) with the published background and one green
       item, drawn on top of Map Studio's page; the colours are read from a screenshot (the test browser's hit order is not reliable here) */
    const u234 = await page.evaluate(async () => {
      const bg = DASHAPI.pushItems().find((r) => r.name === 'Background');
      if (!bg) return { bg: false };
      const f = document.createElement('iframe'); f.id = 'bgtest'; f.style.cssText = 'position:fixed;left:0;top:0;width:600px;height:400px;border:0;z-index:2147483647';
      f.srcdoc = '<!doctype html><body style="margin:0"><div id="mapview" style="position:relative;width:600px;height:400px;background:#fff">' +
        '<svg id="mapsvg" width="600" height="400"><line x1="0" y1="200" x2="600" y2="200" stroke="#f00" stroke-width="20"/></svg>' +
        '<div class="map_object" style="position:absolute;left:0;top:0;width:600px;height:400px;z-index:1">' + bg.html + '</div>' +
        '<div class="map_object" style="position:absolute;left:250px;top:150px;width:100px;height:100px;z-index:1;background:#0f0"></div></div></body>';
      document.body.appendChild(f); await new Promise((ok) => setTimeout(ok, 400));
      return { bg: true, styled: /^<style>#mapview,#map_objectbox\{isolation:isolate\}/.test(bg.html), canvas: !!document.querySelector('#dcanvas .msmapbg') };
    });
    if (u234.bg) {
      const shot = (await page.screenshot({ clip: { x: 0, y: 0, width: 600, height: 400 } })).toString('base64');
      u234.px = await page.evaluate(async (b64) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const k = img.width / 600, at = (x, y) => Array.from(g.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data.slice(0, 3)).join(',');
        document.getElementById('bgtest').remove();
        return { line: at(100, 200), item: at(300, 200), back: at(100, 50) };
      }, shot);
    }
    /* 2.23.5: colours within a few steps (another computer read 254 for 255) */
    const nearRGB = (got, want) => String(got || '').split(',').map(Number).every((v, i) => Math.abs(v - want[i]) <= 6);
    check('2.23.4: the published map background lies under PRTG’s lines and under every other item (not on Map Studio’s canvas)',
      u234.bg && u234.styled && !u234.canvas && u234.px && nearRGB(u234.px.line, [255, 0, 0]) && nearRGB(u234.px.item, [0, 255, 0]) && nearRGB(u234.px.back, [14, 17, 34]), u234);
    /* 3.5.4: on a public link PRTG builds the map without #mapview (public/mapshow_simple.htm: a white .map_background holding
       #map_objectbox with the items and #mapsvg); the background must still show there, under the lines, and a white title over it */
    const u354 = await page.evaluate(async () => {
      const bg = DASHAPI.pushItems().find((r) => r.name === 'Background');
      if (!bg) return { bg: false };
      const f = document.createElement('iframe'); f.id = 'bgpub'; f.style.cssText = 'position:fixed;left:0;top:0;width:600px;height:400px;border:0;z-index:2147483647';
      f.srcdoc = '<!doctype html><body style="margin:0;background:#fff"><div id="container" class="mapcontainer"><div class="map_background" style="overflow:hidden;width:600px;height:400px;background:#fff">' +
        '<div id="map_objectbox" class="map_objectbox" style="position:relative;width:600px;height:400px">' +
        '<div class="map_object" style="position:absolute;left:0;top:0;width:600px;height:400px;z-index:1">' + bg.html + '</div>' +
        '<div class="map_object" style="position:absolute;left:250px;top:150px;width:100px;height:100px;z-index:1;background:#0f0"></div>' +
        '<svg id="mapsvg" width="600" height="400" style="position:absolute;left:0;top:0"><line x1="0" y1="200" x2="600" y2="200" stroke="#f00" stroke-width="20"/></svg></div></div></div></body>';
      document.body.appendChild(f); await new Promise((ok) => setTimeout(ok, 400));
      return { bg: true };
    });
    if (u354.bg) {
      const shot = (await page.screenshot({ clip: { x: 0, y: 0, width: 600, height: 400 } })).toString('base64');
      u354.px = await page.evaluate(async (b64) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const k = img.width / 600, at = (x, y) => Array.from(g.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data.slice(0, 3)).join(',');
        document.getElementById('bgpub').remove();
        return { line: at(100, 200), item: at(300, 200), back: at(100, 50) };
      }, shot);
    }
    check('3.5.4: on a public link (no #mapview) the published map background still shows, under PRTG’s lines and the other items',
      u354.bg && u354.px && nearRGB(u354.px.line, [255, 0, 0]) && nearRGB(u354.px.item, [0, 255, 0]) && nearRGB(u354.px.back, [14, 17, 34]), u354);

    /* 2.23.5: the canvas asks PRTG for a Site picker's probes with filter_parentid=0; the check on those requests refused every number */
    {
      const src = fs.readFileSync(path.join(EXT, 'js', '07-push.js'), 'utf8'), m = /filter_parentid:\/(.+?)\/,/.exec(src), re = m && new RegExp(m[1]);
      check('2.23.5: canvas requests accept a numeric filter_parentid (the Site picker’s Probes list)', re && re.test('0') && re.test('2041') && !re.test('0 or 1'), m && m[1]);
    }

    /* 2.23.5: on the canvas too the template's background lies under the lines (before, it hid all of them); the eraser removes every
       item and the layout in one step, and one Undo brings both back */
    const u235 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const bgN = [].find.call(document.querySelectorAll('#dcanvas .ditem'), (n) => n.offsetWidth >= 1900), svg = document.querySelector('#dcanvas svg.dlk');
      const lay = () => (JSON.parse(DASHAPI.layoutText()).lay || {}).layout;
      const out = { bgZ: bgN && getComputedStyle(bgN).zIndex, svgZ: svg && getComputedStyle(svg).zIndex, iso: getComputedStyle(document.getElementById('dcanvas')).isolation,
        n0: DASHAPI.count(), lay0: !!lay(), links0: DASHAPI.links().length };
      const b = document.getElementById('dclean');
      out.eraser = !!b.querySelector('path[d^="m7 21-4.3-4.3"]');
      b.click(); await wait(100); out.armed = b.classList.contains('armed'); b.click(); await wait(300);
      out.n1 = DASHAPI.count(); out.lay1 = !!lay();
      document.getElementById('dundo').click(); await wait(400);
      out.n2 = DASHAPI.count(); out.lay2 = !!lay(); out.links2 = DASHAPI.links().length;
      return out;
    });
    check('2.23.5: canvas background under the lines; eraser clears items and layout, one Undo brings both back',
      u235.bgZ === '-1' && u235.svgZ === '0' && u235.iso === 'isolate' && u235.eraser && u235.armed && u235.n0 > 10 && u235.lay0 && u235.n1 === 0 && !u235.lay1 &&
      u235.n2 === u235.n0 && u235.lay2 && u235.links2 === u235.links0 && u235.links0 > 0, u235);

    /* 2.25.0: the GUI review. A template's own title takes a layout's title row (no generic banner); pointing at a layout previews
       its cells; one Undo; objects without a sensor are veiled and counted with Assign; Templates, Layouts and Look are separate panels */
    const u250 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); window.confirm = () => true;
      const J = () => JSON.parse(DASHAPI.layoutText()), lay = () => { const l = (J().lay || {}).layout; return l ? (l.custom ? l.custom[0] : '#' + l.id) : null; };
      DASHAPI.applyTemplate('Process overview (OT)'); await wait(1500);
      const out = { lay0: lay(), n0: J().items.length };
      const chip = document.getElementById('dsenschip');
      out.chip = chip && !chip.hidden && chip.textContent;
      out.veil = document.querySelectorAll('#dcanvas .ditem.dnosens .dstand b').length;
      chip.click(); await wait(300); out.assignSel = !!DASHAPI.selected();
      DASHAPI.select(null);
      document.getElementById('dtmplbtn').click(); await wait(300);
      out.tmplPanel = { tmpl: document.querySelectorAll('#dlaypop .ly-tmpl').length, lists: document.querySelectorAll('#dlaypop .ly-lists').length, looks: document.querySelectorAll('#dlaypop .ly-looks').length };
      document.getElementById('dlaybtn').click(); await wait(300);
      out.layPanel = { tmpl: document.querySelectorAll('#dlaypop .ly-tmpl').length, lists: document.querySelectorAll('#dlaypop .ly-lists').length, looks: document.querySelectorAll('#dlaypop .ly-looks').length };
      const c = [].find.call(document.querySelectorAll('#dlaypop .ly-c'), (x) => (x.querySelector('.ly-n') || {}).textContent === 'Title and two columns'), t = c.querySelector('.ly-t');
      t.dispatchEvent(new MouseEvent('mouseenter')); await wait(150);
      out.pv = { cells: document.querySelectorAll('#dlayov.pv i').length, lay: lay(), note: (document.querySelector('#dlayov .lypvn') || {}).textContent, marked: document.querySelectorAll('#dcanvas .ditem.dlyout').length };
      t.dispatchEvent(new MouseEvent('mouseleave')); await wait(100); out.pvOff = { pv: document.getElementById('dlayov').classList.contains('pv'), lay: lay() };
      t.click(); await wait(300);   /* 2.25.1: items would be left out, so it asks first (Cancel changes nothing) */
      const ask = () => document.querySelector('#dlaypop .ly-ask');
      out.ask = ask() && ask().textContent; out.layAsk = lay();
      [].find.call(ask().querySelectorAll('button'), (x) => x.textContent === 'Cancel').click(); await wait(200);
      out.cancel = { ask: !!ask(), lay: lay(), marked: document.querySelectorAll('#dcanvas .ditem.dlyout').length };
      t.click(); await wait(300); [].find.call(ask().querySelectorAll('button'), (x) => x.textContent === 'Apply').click(); await wait(1200);
      out.toast = document.getElementById('toast').textContent;   /* 2.25.3: counted as the preview counts */
      const ti = J().items.find((i) => i.p && i.p.cfg && i.p.cfg.txt === 'Process overview');
      out.lay1 = lay(); out.n1 = J().items.length; out.banners = J().items.filter((i) => i.type === 'banner').length; out.titleW = ti && ti.w;
      document.getElementById('dundo').click(); await wait(600);
      out.lay2 = lay(); out.n2 = J().items.length;
      out.onAfterUndo = [].filter.call(document.querySelectorAll('#dlaypop .ly-c'), (x) => (x.querySelector('.ly-n') || {}).textContent === 'Title and two columns' && x.querySelector('.ly-t.on')).length;   /* 2.25.1: the panel follows Undo */
      out.badge = DASHAPI.pushItems().filter((r) => /class='msstandin'/.test(r.html)).length;   /* 2.25.1: stand-ins say so on the published map */
      document.getElementById('dlaybtn').click(); await wait(200);
      return out;
    });
    check('2.25.0: template title kept by a layout, layout preview, one Undo; sensors veiled and counted with Assign; Templates/Layouts/Look apart',
      u250.lay0 === 'Process overview (OT)' && /^\d+ of \d+ objects · Assign$/.test(u250.chip) && u250.veil > 0 && u250.assignSel &&
      u250.tmplPanel.tmpl === 1 && !u250.tmplPanel.lists && !u250.tmplPanel.looks && !u250.layPanel.tmpl && u250.layPanel.lists === 1 && !u250.layPanel.looks &&
      u250.pv.cells > 0 && u250.pv.lay === 'Process overview (OT)' && !u250.pvOff.pv && u250.pvOff.lay === 'Process overview (OT)' &&
      /^(\d+ items?( and the title)?|the title) fits? · \d+ stay where they are/.test(u250.pv.note) && u250.pv.marked > 0 && /Use it anyway\?ApplyCancel$/.test(u250.ask) && u250.layAsk === 'Process overview (OT)' && !u250.cancel.ask && u250.cancel.lay === 'Process overview (OT)' && u250.cancel.marked === 0 && u250.onAfterUndo === 0 && u250.badge > 0 &&
      u250.lay1 === '#26' && u250.n1 === u250.n0 && u250.banners === 0 && u250.titleW > 1000 && u250.lay2 === 'Process overview (OT)' && u250.n2 === u250.n0, u250);

    /* 2.25.3 (ChatGPT's check of 2.25.2): the layout preview and the result after Apply count alike; the canvas chip and Review count
       stand-ins by one rule (Root is real data), with the canvas names, each one opening its object; a review the canvas no longer
       matches is marked at once and Publish waits for Review again */
    const pvN = /^(\d+) items? and the title fits? · (\d+) stay/.exec(u250.pv.note || ''), toN = /^Put (\d+) items? and the title in the cells, (\d+) did not fit$/.exec(u250.toast || '');
    const u253 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), $ = (id) => document.getElementById(id);
      const m = /^(\d+) of (\d+) (?:sensors|objects|groups|devices)/.exec($('dsenschip').textContent || ''), open = m ? (+m[2] - +m[1]) : -1;
      const its = DASHAPI.pushItems().filter((r) => r.object), sb = its.filter((r) => r.object.standin);
      const out = { open, standin: sb.length, root: its.filter((r) => r.object.rootDefault).length, fileNames: sb.filter((r) => /^Map Studio /.test(r.object.label)).length };
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'pub' })); await wait(300);
      const pt = $('pushto'), nw = pt.querySelector('input[value=new]'); if (nw) nw.click(); await wait(100);
      $('ptname').value = 'Stand-in test'; $('ptname').dispatchEvent(new Event('input', { bubbles: true }));
      $('pushreview').click();
      for (let i = 0; i < 60 && $('pushlist').hidden; i++) await wait(100);
      await wait(200);
      const names = [].map.call(document.querySelectorAll('#pushnotes .pstand button'), (b) => b.textContent);
      out.names = names.length; out.rootNames = document.querySelectorAll('#pushnotes .proot button').length; out.namesFile = names.filter((x) => /^Map Studio /.test(x)).length;
      out.rowsSample = (($('pushlist').textContent.match(/\(sample: no sensor chosen\)/g)) || []).length;
      out.go0 = $('pushgo').disabled;
      $('dundo').click(); await wait(800);   /* the canvas changes under the review */
      out.go1 = $('pushgo').disabled; out.why = $('pushgo').title; out.stale = !!document.querySelector('#pushlist .pstale');
      $('dredo').click(); await wait(800);
      const b = document.querySelector('#pushnotes .pstand button'); if (b) b.click(); await wait(400);
      const sel = DASHAPI.selected(); out.assigned = !!sel && sb.some((r) => r.id === sel.id); out.tree = !($('dtree') || { classList: { contains: () => true } }).classList.contains('folded');
      return out;
    });
    check('2.25.3: layout preview and result count alike; chip and Review count stand-ins alike, by canvas name, each opening its object; a changed canvas marks the review out of date',
      !!pvN && !!toN && pvN[1] === toN[1] && pvN[2] === toN[2] &&
      u253.open > 0 && u253.open === u253.standin + u253.root && u253.names === u253.standin && u253.rootNames === u253.root && u253.rowsSample === u253.standin && !u253.namesFile && !u253.fileNames &&
      u253.go0 === false && u253.go1 === true && u253.why === 'Press Review first' && u253.stale && u253.assigned, Object.assign({ note: u250.pv.note, toast: u250.toast }, u253));

    /* 2.18.0: the All maps template: a title and a Map directory as cards, each card with a sketch, in the template's look */
    const u218 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      window.confirm = () => true;
      const ok = DASHAPI.applyTemplate('All maps'); await wait(200);
      const fr = [].find.call(document.querySelectorAll('#dcanvas iframe'), (x) => x.title === 'Map directory'), sd = fr ? fr.getAttribute('srcdoc') || '' : '';
      const its = DASHAPI.pushItems(), md = its.filter((x) => /map-studio-map-directory/.test(JSON.stringify(x)));
      return { ok, frame: !!fr, cards: /md-cards/.test(sd), sketches: (sd.match(/class="sk"/g) || []).length, dots: (sd.match(/class="dot"/g) || []).length, n: its.length, md: md.length, cfg: md.length ? /%22style%22%3A%22cards%22/.test(JSON.stringify(md[0])) : false };
    });
    check('2.18.0: the All maps template puts a title and a Map directory as cards with a sketch and a status dot on each card',
      u218.ok && u218.frame && u218.cards && u218.sketches >= 2 && u218.dots === u218.sketches && u218.md === 1 && u218.cfg, u218);

    /* 2.19.0: lines between objects: the Network topology template brings its lines, drawn in the Link style's look; a line made by
       dragging the link handle from one object onto another is published as PRTG's own line (addconnection on the item it starts
       from), removed again with delconnectionto, and Undo puts it back */
    /* 2.23.0: the Device icons tile: its panel lists the device pictures; a click on one puts a Status icon in the Device picture
       style on the canvas at once and the panel stays open, so a second click adds the next one beside it */
    const u223 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); await wait(300);
      const n0 = DASHAPI.count(), bt = document.getElementById('devpicbtn'); bt.click(); await wait(200);
      const pan = document.getElementById('devpicpanel'), pics = pan.querySelectorAll('#devpicgrid button').length;
      const q = document.getElementById('devpicq'); q.value = 'plc'; q.dispatchEvent(new Event('input')); await wait(50);
      const plc = [...pan.querySelectorAll('#devpicgrid button')].filter((b) => !b.hidden).length;
      q.value = ''; q.dispatchEvent(new Event('input'));
      pan.querySelector('#devpicgrid button[data-dp="router"]').click(); await wait(200); const s1 = DASHAPI.selected(), r1 = document.querySelector('#dcanvas .ditem[data-id="' + s1.id + '"]').getBoundingClientRect();
      pan.querySelector('#devpicgrid button[data-dp="firewall"]').click(); await wait(200); const s2 = DASHAPI.selected(), r2 = document.querySelector('#dcanvas .ditem[data-id="' + s2.id + '"]').getBoundingClientRect();
      const its = [s1, s2], c = its.map((i) => (i.p && i.p.cfg) || {});
      return { pics, plc, open: !pan.hidden, n: DASHAPI.count() - n0, tpl: its.map((i) => i.p && i.p.tpl).join(), dp: c.map((x) => x.style + ':' + x.dp).join(),
        apart: s1.id !== s2.id && !(r2.left < r1.right && r1.left < r2.right && r2.top < r1.bottom && r1.top < r2.bottom) };
    });
    check('2.23.0: Device icons: a click on a picture adds it at once, the panel stays open, the next one goes beside it',
      u223.pics > 150 && u223.plc >= 1 && u223.open && u223.n === 2 && u223.tpl === 'icon,icon' && u223.dp === 'device:router,device:firewall' && u223.apart, u223);
    await start();
    /* 2.23.1: Publish always offers a new map (not only after a template); with a map chosen, the open map stays picked */
    const u231 = await page.evaluate(async () => {
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'pub' })); await new Promise((ok) => setTimeout(ok, 300));
      const pt = document.getElementById('pushto');
      return { n: pt ? pt.querySelectorAll('input[name=ptwhere]').length : 0, newOn: !!(pt && (pt.querySelector('input[value=new]') || {}).checked),
        name: (document.getElementById('ptname') || {}).value || '', say: ((pt && pt.querySelector('.pt-n')) || {}).textContent || '' };
    });
    check('2.23.1: Publish offers "A new map" without a template; the open map stays picked', u231.n === 2 && !u231.newOn && /^New map/.test(u231.name) && /Everything on the canvas goes on the open map/.test(u231.say), u231);
    const u219t = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      window.confirm = () => true;
      DASHAPI.applyTemplate('Network topology'); await wait(1200);
      const svg = document.querySelector('#dcanvas svg#mapsvg'), o = { pairs: DASHAPI.links().length, lines: svg ? svg.querySelectorAll('line.connectionline').length : 0,
        styled: !!(svg && svg.classList.contains('styled')), drawn: svg ? svg.querySelectorAll('g.mls-g path').length : 0 };
      /* 2.21.2: each end in its object's status colour (the template's objects are on Root: Up on the stand-in), and the tip says where the Link style is */
      o.stops = [...new Set([...svg.querySelectorAll('linearGradient.dlkg stop')].map((x) => x.getAttribute('stop-color')))].join();
      o.tip = ((document.querySelector('#dcanvas svg.dlkhit .dlk-hit title') || {}).textContent || '');
      /* a change in the Link style's own bar (Shape, Arc) redraws the canvas lines */
      const all = (r) => [...r.querySelectorAll('*')].reduce((a, e) => a.concat([e], e.shadowRoot ? all(e.shadowRoot) : []), []);
      DASHAPI.select(DASHAPI.findTpl('links')); await wait(1500);
      const H = document.querySelector('#dfbar .tplhost'), sb = H && all(H).filter((e) => e.tagName === 'BUTTON' && /^Shape/.test(e.textContent.trim()))[0];
      if (sb) sb.click(); await wait(400);
      const arc = H && all(H).filter((e) => e.getAttribute && e.getAttribute('data-v') === 'arc')[0];
      if (arc) arc.click(); await wait(1200);
      o.arc = [...svg.querySelectorAll('g.mls-g path')].some((p) => /A/.test(p.getAttribute('d') || ''));
      o.hitArc = [...document.querySelectorAll('#dcanvas svg.dlkhit .dlk-hit')].filter((p) => /A/.test(p.getAttribute('d') || '')).length;   /* 2.23.1: the hover follows the arc */
      DASHAPI.deselect();
      return o;
    });
    check('2.19.0: the Network topology template brings 14 lines, drawn on the canvas in the Link style’s look; 2.21.2: in the status colours, with a tip, and the Link style’s bar redraws them',
      u219t.pairs === 14 && u219t.lines === 14 && u219t.styled && u219t.drawn >= 14 && u219t.stops === '#B8C419' && /Link style in the top right corner/.test(u219t.tip) && u219t.arc && u219t.hitArc === 14, u219t);
    /* 2.26.0: a text box on a line: double-click a line, type, Enter; it sits on the line, follows when an end moves, keeps where it
       was dragged, is published as an ordinary Text, goes with its line, and one Undo brings both back */
    /* 2.26.1: with the real mouse (two presses, then the double-click), which the first build missed: its first press redrew the line */
    const u260s = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), J = () => JSON.parse(DASHAPI.layoutText()).items;
      window.confirm = () => true;
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); await wait(200);
      DASHAPI.applyTemplate('Network topology'); await wait(1500);
      const src = J().find((i) => i.lk && i.lk.length), a = src.id, b = src.lk[0], n0 = J().length;
      const h = document.querySelector('#dcanvas svg.dlkhit .dlk-hit[data-k="' + a + '_' + b + '"]');
      h.scrollIntoView({ block: 'center', inline: 'center' }); await wait(200);
      const p = h.getPointAtLength(h.getTotalLength() / 2), sv = h.ownerSVGElement.getBoundingClientRect(), vb = h.ownerSVGElement.viewBox.baseVal;
      return { a, b, n0, hit: !!h, tip: h && h.textContent, x: sv.left + p.x * sv.width / vb.width, y: sv.top + p.y * sv.height / vb.height };
    });
    await page.mouse.dblclick(u260s.x, u260s.y); await page.waitForTimeout(300);
    const u260 = await page.evaluate(async (S) => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), J = () => JSON.parse(DASHAPI.layoutText()).items, key = (k, o) => document.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key: k, bubbles: true }, o || {})));
      const a = S.a, b = S.b, n0 = S.n0, out = { hit: S.hit, tip: S.tip };
      const ta = document.querySelector('textarea.txedit'); out.typing = !!ta;
      ta.value = 'Uplink 10G'; ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await wait(400);
      const T = () => J().find((i) => i.p && i.p.onLine), A = () => J().find((i) => i.id === a), B = () => J().find((i) => i.id === b);
      const ctr = (i) => [i.x + i.w / 2, i.y + i.h / 2];
      let t = T(); out.text = t && t.p.cfg.txt; out.n1 = J().length - n0; out.w = t && t.w;
      const onDrawn = (c) => { const hp = [...document.querySelectorAll('#dcanvas svg.dlkhit .dlk-hit')].find((x) => x.getAttribute('data-k') === a + '_' + b || x.getAttribute('data-k') === b + '_' + a), Lh = hp.getTotalLength(); let best = 1e9;
        for (let i = 0; i <= 200; i++) { const p = hp.getPointAtLength(Lh * i / 200); best = Math.min(best, Math.hypot(p.x - c[0], p.y - c[1])); }
        out.curved = /[QC]/.test(hp.getAttribute('d')); return Math.round(best); };
      out.dist = onDrawn(ctr(t)); out.onLine1 = out.dist <= 3;   /* 2.26.2: on the line as drawn (the template's arcs) */
      out.pub = DASHAPI.pushItems().filter((r) => /Uplink(%20| )10G/.test(r.html || '')).length;
      /* move one end: the text follows */
      const t0 = ctr(t); DASHAPI.select(a); await wait(100); for (let i = 0; i < 6; i++) key('ArrowRight', { shiftKey: true }); await wait(300);
      document.dispatchEvent(new CustomEvent('dashrender')); await wait(300);
      t = T(); out.dist2 = onDrawn(ctr(t)); out.followed = Math.abs(ctr(t)[0] - t0[0]) > 10 && out.dist2 <= 3;
      /* drag the text itself: it stays where it was put, relative to the line */
      DASHAPI.select(t.id); await wait(100); for (let i = 0; i < 3; i++) key('ArrowDown', { shiftKey: true }); await wait(300);
      t = T(); out.off = t.p.onLineOff && t.p.onLineOff.dy;
      /* a layout leaves it alone */
      /* remove the line: its text goes too; one Undo brings both back */
      const nA = J().length; DASHAPI.select(null);
      document.querySelector('#dcanvas svg.dlkhit .dlk-hit[data-k="' + a + '_' + b + '"]').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 })); await wait(150);
      out.tBtn = !!document.querySelector('#dcanvas .dlk-t');
      key('Delete'); await wait(400);
      out.gone = !T() && J().length === nA - 1;
      document.getElementById('dundo').click(); await wait(600);
      out.back = !!T() && T().p.cfg.txt === 'Uplink 10G';
      return out;
    }, u260s);
    check('2.26.0: a text box on a line: double-click a line, type; it sits on the line, follows an end, keeps where it was dragged, is published as a Text, goes with the line, Undo brings it back',
      u260.hit && /Double-click this line to give it a text/.test(u260.tip) && u260.typing && u260.text === 'Uplink 10G' && u260.n1 === 1 && u260.w > 40 &&
      u260.onLine1 && u260.curved && u260.dist <= 3 && u260.pub === 1 && u260.followed && Math.abs(u260.off - 30) <= 1 && u260.tBtn && u260.gone && u260.back, u260);
    /* 2.26.3: replacing one template with another is one Undo step, as the question says (ChatGPT's check of 2.26.2) */
    const u263 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), sig = () => JSON.stringify(JSON.parse(DASHAPI.layoutText()).items.map((i) => [i.id, i.x, i.y, i.w, i.h]));
      window.confirm = () => true;
      DASHAPI.applyTemplate('NOC wallboard'); await wait(1200);
      const a = sig(), na = JSON.parse(DASHAPI.layoutText()).items.length;
      DASHAPI.applyTemplate('Process overview (OT)'); await wait(1200);
      const b = sig(), nb = JSON.parse(DASHAPI.layoutText()).items.length;
      document.getElementById('dundo').click(); await wait(600);
      const back = sig() === a;
      document.getElementById('dredo').click(); await wait(600);
      return { na, nb, back, again: sig() === b };
    });
    check('2.26.3: replacing a template with another: one Undo brings the first back whole, one Redo the second', u263.na > 3 && u263.nb > u263.na && u263.back && u263.again, u263);
    /* 2.27.0: the Network topology template's devices have their name under the picture, the object as wide as its picture */
    const u270 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      window.confirm = () => true;
      DASHAPI.applyTemplate('Network topology'); await wait(1500);
      const ic = JSON.parse(DASHAPI.layoutText()).items.filter((i) => i.p && i.p.tpl === 'icon');
      return { n: ic.length, below: ic.filter((i) => i.p.cfg && i.p.cfg.npos === 'below').length, maxW: Math.max.apply(null, ic.map((i) => i.w)), drawn: document.querySelectorAll('#dcanvas .pst-below').length };
    });
    check('2.27.0: Network topology devices: name under the picture, objects about as wide as their picture', u270.n === 13 && u270.below === 13 && u270.maxW < 200, u270);
    /* 2.30.0: the Sensor overview template, and the templates' own pictures */
    const u300 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      window.confirm = () => true;
      const ok = DASHAPI.applyTemplate('Multi-site overview'); await wait(2500);
      const it = JSON.parse(DASHAPI.layoutText()).items;
      const cfgs = it.filter((i) => i.p && i.p.tpl).map((i) => i.p.tpl + ':' + ((i.p.cfg && (i.p.cfg.style || i.p.cfg.bstyle)) || ''));
      return { ok, n: it.length, cfgs, pics: typeof MSTMPLPICS === 'object' ? Object.keys(MSTMPLPICS).length : 0 };
    });
    check('2.30.0: Multi-site overview (was Sensor overview): sidebar index, banner, line cards, donut, sunburst, 4 devices, table; 16 template pictures', u300.ok && u300.n === 12 && u300.cfgs.indexOf('site:index') > -1 && u300.cfgs.indexOf('site:banner') > -1 && u300.cfgs.indexOf('status:line') > -1 && u300.pics === 16, u300);
    /* 3.7.2: the NOC wallboard: its alarms table fits its box, Down first, and goes out with its look and the query for a public link */
    const u372 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      window.confirm = () => true;
      const ok = DASHAPI.applyTemplate('NOC wallboard'); await wait(2500);
      const items = DASHAPI.pushItems(), t = items.find((i) => /Table/.test(i.name)), sc = items.filter((i) => /Status counts/.test(i.name));
      const long = items.some((i) => String(i.html || '').split('\n').some((l) => l.length >= 900));
      return { ok, n: items.length, fit: !!(t && /mst-x-tfit/.test(t.html) && /<style>/.test(t.html)), feed: !!(t && /mst-feed/.test(t.html) && /sortby='-status'/.test(t.html)),
        cfgFirst: !!(t && /^<i class=.mst-cfg/.test(t.html)), pill: !!(t && /%22status%22%3A%22pill%22/.test(t.html.replace(/\s+/g,''))), calm: sc.length === 2 && /mst-x-scalm/.test(sc[0].html) && !/mst-x-scalm/.test(sc[1].html), long };
    });
    check('3.7.2: NOC wallboard: the alarms table fits its box, Down first, state as a label, with its query for a public link; the counts put Down and Warning first; no line of 900 characters', u372.ok && u372.fit && u372.pill && u372.feed && u372.cfgFirst && u372.calm && !u372.long, u372);
    /* 3.7.3: the Network sunburst: Sensors by status stacked, a narrow alarms table that fits, cards for the two numbers */
    const u373 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      window.confirm = () => true;
      const ok = DASHAPI.applyTemplate('Network sunburst'); await wait(2500);
      const items = DASHAPI.pushItems(), t = items.find((i) => /Table/.test(i.name)), sc = items.filter((i) => /Status counts/.test(i.name));
      const long = items.some((i) => String(i.html || '').split('\n').some((l) => l.length >= 900));
      const lines = sc.filter((i) => /%22bstyle%22%3A%22line%22/.test(String(i.html).replace(/\s+/g, ''))).length;
      return { ok, n: items.length, stack: sc.length === 3 && /mst-x-stack/.test(sc[0].html) && /mst-x-scalm/.test(sc[0].html), lines,
        fit: !!(t && /mst-x-tfit/.test(t.html) && /mst-x-tnarrow/.test(t.html) && /mst-feed/.test(t.html) && /columns='status,sensor,device,downtimesince' sortby='-status'/.test(t.html)), long };
    });
    check('3.7.3: Network sunburst: Sensors by status stacked, Down and Warning first; the alarms table fits, Down first, with its query for a public link; Sensors and Availability as cards; no line of 900 characters', u373.ok && u373.stack && u373.lines === 3 && u373.fit && !u373.long, u373);
    /* 3.4.0: Status counts by PRTG tag on the canvas (through the preview frames): the stand-in has the tag server on devices 40 and 2050 */
    const nItems0 = await page.evaluate(() => JSON.parse(DASHAPI.layoutText()).items.length);
    const stId = await page.evaluate(async () => {
      const w = (ms) => new Promise((ok) => setTimeout(ok, ms));
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); DASHAPI.add('tpl:status'); await w(600);
      const it = JSON.parse(DASHAPI.layoutText()).items.filter((i) => i.p && i.p.tpl === 'status').sort((a, b) => b.id - a.id)[0];
      const c = it.p.cfg || {}; c.dtag = 'server'; c.tiles = ['up', 'warning', 'down']; DASHAPI.tplSet(it.id, c);
      DASHAPI.setTarget(it.id, { id: 0, name: 'Root' }, 'group'); return it.id;
    });
    const pvText = async (want) => { for (let i = 0; i < 40; i++) { await page.waitForTimeout(250); for (const f of page.frames()) { try { const x = await f.evaluate(() => { const b = document.querySelector('.sbody'); if (!b) return ''; const n = b.querySelector('.snone'); return n ? n.textContent : [].map.call(b.querySelectorAll('.stile'), (t) => t.querySelector('.sl').textContent + ' ' + t.querySelector('.sn').textContent).join(','); }); if (x === want) return x; } catch (e) {} } } return ''; };
    const byTag = await pvText('Up 8,Warning 1,Down 2');
    await page.evaluate((id) => { const c = JSON.parse(DASHAPI.layoutText()).items.find((i) => i.id === id).p.cfg; c.dtag = 'nothing'; DASHAPI.tplSet(id, c); }, stId);
    const noTag = await pvText('No device with tag nothing');
    const nItems1 = await page.evaluate(async (n0) => { for (let i = 0; i < 10 && JSON.parse(DASHAPI.layoutText()).items.length > n0; i++) { document.getElementById('dundo').click(); await new Promise((ok) => setTimeout(ok, 150)); } return JSON.parse(DASHAPI.layoutText()).items.length; }, nItems0);
    check('3.4.0: Status counts counts only the devices with its PRTG tags on the canvas (' + byTag + '), and says when no device has the tag (' + noTag + ')',
      byTag === 'Up 8,Warning 1,Down 2' && noTag === 'No device with tag nothing' && nItems1 === nItems0, { byTag, noTag, nItems0, nItems1 });
    /* 3.4.2 (owner): a template's tags are only the default. A device with no tags dropped on the Multi-site overview's Core switch
       picture (site tag switch) shows that device: its tag is set aside (not published), the tag list and the Assign counter leave it
       out, Review lists it with its device; the Data menu says so and brings the template's tag back */
    await page.evaluate(async () => { window.confirm = () => true; document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); DASHAPI.applyTemplate('Multi-site overview'); await new Promise((ok) => setTimeout(ok, 1500)); });
    const msIds = await page.evaluate(() => { const it = JSON.parse(DASHAPI.layoutText()).items, f = (re) => (it.find((i) => i.p && i.p.tpl === 'icon' && re.test(i.p.slot || '')) || {}).id;
      const pic = it.find((i) => i.id === f(/^Core switch/));
      return { pic: f(/^Core switch/), fw: f(/^Firewall/), t0: pic && pic.p.target.id, d0: pic && pic.p.targetDefault, chip: (document.getElementById('dsenschip') || {}).textContent || '' }; });
    await page.evaluate(([id, ent]) => {
      const n = document.querySelector('#dcanvas .ditem[data-id="' + id + '"]'); n.scrollIntoView({ block: 'center', inline: 'center' });
      const r = n.getBoundingClientRect(), dt = new DataTransfer(), fr = [0.5, 0.3, 0.7, 0.15, 0.85];
      let x = 0, y = 0;   /* a point of this object not covered by another one */
      for (const fy of fr) { for (const fx of fr) { const e = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy); if (e && e.closest && e.closest('#dcanvas .ditem') === n) { x = r.left + r.width * fx; y = r.top + r.height * fy; break; } } if (x) break; }
      if (!x) return;
      dt.setData('application/x-prtg-target', JSON.stringify(ent));
      for (const t of ['dragenter', 'dragover', 'drop']) document.elementFromPoint(x, y).dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: dt }));
    }, [msIds.pic, { id: 1028, name: 'PRTG Core Server', type: 'device' }]);
    await page.waitForTimeout(800);
    const picked = await page.evaluate(async (ids) => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), $ = (id) => document.getElementById(id), by = (id) => JSON.parse(DASHAPI.layoutText()).items.find((i) => i.id === id);
      const o = {}, p = by(ids.pic);
      o.pic = [p.p.target.id, p.p.targetDefault, (p.p.cfg || {}).stag || '', ((p.p.tagsAside || {}).cfg || {}).stag].join('|');
      o.pub = JSON.stringify(DASHAPI.pushItems().find((r) => r.id === ids.pic)).indexOf('stag') > -1;
      o.chip = ($('dsenschip') || {}).textContent || '';
      $('dtmplbtn').click(); await wait(300); if ($('dlaypop').hidden) { $('dtmplbtn').click(); await wait(300); }
      for (let i = 0; i < 30 && ![].some.call(document.querySelectorAll('#dlaypop .tmpl-tags .tg-n'), (e) => e.textContent); i++) await wait(100);
      o.tags = [].map.call(document.querySelectorAll('#dlaypop .tmpl-tags li[data-tag]'), (li) => li.getAttribute('data-tag')).join(',');
      o.row = [].map.call(document.querySelectorAll('#dlaypop .tmpl-i'), (b) => b.querySelector('b').textContent + '=' + b.querySelector('span').textContent).filter((x) => /^Core switch/.test(x)).join(';');
      $('dtmplbtn').click(); await wait(200);
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'pub' })); await wait(300);
      const nw = $('pushto').querySelector('input[value=new]'); if (nw) nw.click(); await wait(100);
      $('ptname').value = 'Tags optional test'; $('ptname').dispatchEvent(new Event('input', { bubbles: true }));
      $('pushreview').click();
      for (let i = 0; i < 60 && $('pushlist').hidden; i++) await wait(100);
      await wait(200);
      o.review = [].map.call($('pushlist').querySelectorAll('tr'), (r) => { const pn = r.querySelector('.pn'), pt = r.querySelector('.pt'); return pn && pt ? pn.textContent + '=' + pt.textContent + (pt.classList.contains('warn') ? '!' : '') : ''; }).filter((x) => /^Core switch/.test(x)).join(';');
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); await wait(200);
      /* the Data menu of the picked picture and of one that still has its tag; then the way back */
      const sr = () => document.querySelector('#dfbar .tplhost > div').shadowRoot;
      const menu = async (id) => { DASHAPI.select(id); await wait(500); const s = sr().querySelector('.tagsay'); if (!(s && s.offsetParent)) { [].find.call(sr().querySelectorAll('button.t'), (x) => /^Data/.test(x.textContent)).click(); await wait(250); }
        const t = sr().querySelector('.tagsay'), b = sr().querySelector('.tagback'); return (t.hidden ? '(hidden)' : t.textContent) + '|' + (b.hidden ? 'no button' : 'button'); };
      o.menuFw = await menu(ids.fw); o.menuPic = await menu(ids.pic);
      sr().querySelector('.tagback').click(); await wait(400);
      const p2 = by(ids.pic); o.back = [p2.p.target.id, p2.p.targetDefault, (p2.p.cfg || {}).stag, !!p2.p.tagsAside].join('|');
      return o;
    }, msIds);
    await page.evaluate(async () => { for (let i = 0; i < 12; i++) { const u = document.getElementById('dundo'); if (u.disabled) break; u.click(); await new Promise((ok) => setTimeout(ok, 150)); } });
    const cnt = (t) => parseInt(String(t).split(' of ')[0], 10);
    check('3.4.2: tags are optional: a device with no tags dropped on a tagged device picture shows exactly that device; its tag is set aside (not published), left out of the tag list, counted as assigned, listed by Review; the Data menu says so and brings the tag back',
      picked.pic === '1028|false||switch' && picked.pub === false && picked.tags === 'firewall,server,accesspoint' && picked.row === 'Core switch=shows PRTG Core Server' &&
      /PRTG Core Server$/.test(picked.review) && !/!$/.test(picked.review) && cnt(picked.chip) === cnt(msIds.chip) + 1 &&
      picked.menuFw === 'Finds its devices by PRTG tags: firewall. Pick an entry in the device tree to show exactly that instead.|no button' &&
      picked.menuPic === 'Shows what you picked, so the template’s PRTG tags (switch) are not used.|button' &&
      picked.back === [msIds.t0, msIds.d0, 'switch', false].join('|'), { msIds, picked });
    /* 3.5.1 (ChatGPT's check of 3.5.0): on the Multi-site overview, two of PRTG's lines from the Server picture to the Firewall and the
       Access point were hidden on View Map by the Device status card under the pictures. The card now goes under the lines (above the map
       background, whatever their order); Review names a picture's own tag after the gear changed it; the start card takes two columns
       when narrow */
    await page.evaluate(async () => { window.confirm = () => true; document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); DASHAPI.applyTemplate('Multi-site overview'); await new Promise((ok) => setTimeout(ok, 1500)); });
    const v351ids = await page.evaluate(() => { const it = JSON.parse(DASHAPI.layoutText()).items, f = (re) => (it.find((i) => i.p && i.p.tpl === 'icon' && re.test(i.p.slot || '')) || {}).id;
      const card = it.find((i) => i.p && i.p.tpl === 'text' && i.p.cfg && i.p.cfg.txt === 'Device status');
      return { srv: f(/^Server/), fw: f(/^Firewall/), ap: f(/^Access point/), card: card && card.id, n0: DASHAPI.links().length }; });
    const freePt = (id) => page.evaluate((id) => {
      const n = document.querySelector('#dcanvas .ditem[data-id="' + id + '"]'); n.scrollIntoView({ block: 'center', inline: 'center' });
      const r = n.getBoundingClientRect(), fr = [0.5, 0.3, 0.7, 0.15, 0.85];
      for (const fy of fr) for (const fx of fr) { const e = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy); if (e && e.closest && e.closest('#dcanvas .ditem') === n) return [r.left + r.width * fx, r.top + r.height * fy]; }
      return null; }, id);
    for (const to of [v351ids.fw, v351ids.ap]) {
      await page.evaluate((id) => DASHAPI.select(id), v351ids.srv); await page.waitForTimeout(200);
      const h = await page.evaluate(() => { const e = document.querySelector('#dcanvas .dlkh'); if (!e) return null; e.scrollIntoView({ block: 'center', inline: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      const p = await freePt(to);
      if (!h || !p) continue;
      const h2 = await page.evaluate(() => { const r = document.querySelector('#dcanvas .dlkh').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await page.mouse.move(h2[0], h2[1]); await page.mouse.down(); await page.mouse.move(p[0], p[1], { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(300);
    }
    const v351 = await page.evaluate(async (ids) => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), o = {};
      const P = DASHAPI.pushItems(), rec = (id) => P.find((r) => r.id === id) || {}, bg = P.find((r) => r.name === 'Background');
      o.links = DASHAPI.links().length - ids.n0;
      o.cardUnder = /msunder/.test(rec(ids.card).html || '');
      o.others = P.filter((r) => r.id !== ids.card && /msunder/.test(r.html || '')).length;
      o.bgSame = !!bg && /^<style>#mapview,#map_objectbox\{isolation:isolate\}\.map_object:has\(\.msmapbg\)\{z-index:-1 !important\}<\/style>/.test(bg.html) && !/msunder/.test(bg.html);
      /* a page built as PRTG 26.4 builds View Map: a red line in #mapsvg, the card (blue) first, then the background (dark) after it, and a
         green picture; colours are read from a screenshot */
      const f = document.createElement('iframe'); f.id = 'v351'; f.style.cssText = 'position:fixed;left:0;top:0;width:600px;height:400px;border:0;z-index:2147483647';
      f.srcdoc = '<!doctype html><body style="margin:0"><div id="mapview" style="position:relative;width:600px;height:400px;background:#fff">' +
        '<svg id="mapsvg" width="600" height="400"><line x1="0" y1="200" x2="600" y2="200" stroke="#f00" stroke-width="20"/></svg>' +
        '<div class="map_object" style="position:absolute;left:100px;top:100px;width:400px;height:200px;z-index:1">' + rec(ids.card).html + '<div style="width:400px;height:200px;background:#00f"></div></div>' +
        '<div class="map_object" style="position:absolute;left:0;top:0;width:600px;height:400px;z-index:1">' + (bg ? bg.html : '') + '</div>' +
        '<div class="map_object" style="position:absolute;left:250px;top:150px;width:100px;height:100px;z-index:1;background:#0f0"></div></div></body>';
      document.body.appendChild(f); await wait(400);
      /* Review's name for the Server picture follows its tag */
      const c = (JSON.parse(DASHAPI.layoutText()).items.find((i) => i.id === ids.srv).p || {}).cfg, lab = () => (DASHAPI.pushItems().find((r) => r.id === ids.srv).object || {}).label;
      o.lab0 = lab();
      if (c) { DASHAPI.tplSet(ids.srv, Object.assign({}, c, { stag: 'B_Server_Mail' })); await wait(200); o.lab1 = lab();
        DASHAPI.tplSet(ids.srv, Object.assign({}, c, { stag: '' })); await wait(200); o.lab2 = lab(); }
      /* the start card at two widths */
      const d = document.getElementById('dempty'), hid = d.hidden, w = d.style.width, cols = () => getComputedStyle(d.querySelector('.de-row')).gridTemplateColumns.split(' ').length;
      d.hidden = false; d.style.width = '680px'; await wait(50); o.wide = cols(); d.style.width = '400px'; await wait(50); o.narrow = cols(); d.style.width = '220px'; await wait(50); o.tiny = cols();
      d.style.width = w; d.hidden = hid;
      return o;
    }, v351ids);
    {
      const shot = (await page.screenshot({ clip: { x: 0, y: 0, width: 600, height: 400 } })).toString('base64');
      v351.px = await page.evaluate(async (b64) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const k = img.width / 600, at = (x, y) => Array.from(g.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data.slice(0, 3)).join(',');
        document.getElementById('v351').remove();
        return { lineOnCard: at(150, 200), card: at(150, 130), pic: at(300, 200), back: at(50, 50) };
      }, shot);
    }
    await page.evaluate(async () => { for (let i = 0; i < 12; i++) { const u = document.getElementById('dundo'); if (u.disabled) break; u.click(); await new Promise((ok) => setTimeout(ok, 150)); } });
    const near351 = (got, want) => String(got || '').split(',').map(Number).every((v, i) => Math.abs(v - want[i]) <= 6);
    check('3.5.1: a card under pictures joined by PRTG’s lines is published under the lines and above the map background (here the background comes after it); nothing else changes layer',
      v351.links === 2 && v351.cardUnder && v351.others === 0 && v351.bgSame && v351.px && near351(v351.px.lineOnCard, [255, 0, 0]) && near351(v351.px.card, [0, 0, 255]) &&
      near351(v351.px.pic, [0, 255, 0]) && !near351(v351.px.back, [255, 255, 255]) && !near351(v351.px.back, [0, 0, 255]), v351);
    check('3.5.1: Review names a device picture by its own PRTG tag after the gear changed it, and without a tag by what it is',
      v351.lab0 === 'Server (a device; in a site: tagged server)' && v351.lab1 === 'Server (a device; in a site: tagged B_Server_Mail)' && v351.lab2 === 'Server (a device)', v351);
    check('3.5.1: the start card shows its four choices in four columns, two when narrow, one when very narrow', v351.wide === 4 && v351.narrow === 2 && v351.tiny === 1, v351);
    /* 3.5.2 (owner): an object being moved, or a line being drawn from the link handle, stayed stuck to the pointer when the mouseup never
       arrived (a remote desktop or VM console can lose it). The mouse moving with no button held now ends the drag */
    await page.evaluate(async () => { window.confirm = () => true; document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); DASHAPI.applyTemplate('Multi-site overview'); await new Promise((ok) => setTimeout(ok, 1500)); });
    const v352 = {};
    {
      const ids = await page.evaluate(() => { const it = JSON.parse(DASHAPI.layoutText()).items, f = (re) => (it.find((i) => i.p && i.p.tpl === 'icon' && re.test(i.p.slot || '')) || {}).id; return { srv: f(/^Server/), fw: f(/^Firewall/), ap: f(/^Access point/) }; });
      const pos = (id) => page.evaluate((id) => { const i = JSON.parse(DASHAPI.layoutText()).items.find((x) => x.id === id); return i.x + ',' + i.y; }, id);
      const lostUp = (x, y, n) => page.evaluate(([x, y, n]) => { for (let i = 1; i <= n; i++) document.dispatchEvent(new MouseEvent('mousemove', { clientX: x + i * 40, clientY: y + i * 25, buttons: 0, bubbles: true })); }, [x, y, n]);
      let p = await freePt(ids.srv);
      await page.mouse.click(p[0], p[1]); await page.waitForTimeout(200); p = await freePt(ids.srv);
      v352.p0 = await pos(ids.srv);
      await page.mouse.move(p[0], p[1]); await page.mouse.down(); await page.mouse.move(p[0] + 40, p[1] + 30, { steps: 8 });
      v352.p1 = await pos(ids.srv);
      await lostUp(p[0] + 40, p[1] + 30, 1); await page.waitForTimeout(100); v352.p2 = await pos(ids.srv);
      await lostUp(p[0] + 80, p[1] + 60, 3); await page.waitForTimeout(100); v352.p3 = await pos(ids.srv);
      await page.mouse.up(); await page.waitForTimeout(100); v352.p4 = await pos(ids.srv);
      /* the link handle: the rubber line goes and no line is added, also when the late mouseup lands on another picture */
      await page.evaluate(async () => { document.getElementById('dundo').click(); await new Promise((ok) => setTimeout(ok, 300)); });   /* the moved picture back in its place */
      v352.back = await pos(ids.srv);
      v352.n0 = await page.evaluate(() => DASHAPI.links().length);
      const q = await freePt(ids.fw); await page.mouse.click(q[0], q[1]); await page.waitForTimeout(200);
      const hb = await page.locator('#dcanvas .dlkh').boundingBox(), ap = await freePt(ids.ap);
      await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down(); await page.mouse.move(hb.x + 60, hb.y + 40, { steps: 6 });
      v352.rub0 = await page.evaluate(() => document.querySelectorAll('.dlk-rub').length);
      await lostUp(hb.x + 60, hb.y + 40, 2); await page.waitForTimeout(100);
      v352.rub1 = await page.evaluate(() => document.querySelectorAll('.dlk-rub').length + (document.body.classList.contains('dlk-dragging') ? 10 : 0));
      await page.mouse.move(ap[0], ap[1], { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(200);
      v352.n1 = await page.evaluate(() => DASHAPI.links().length);
    }
    check('3.5.2: moving an object or drawing a line ends when the mouse button is no longer held, even if the mouseup was lost',
      v352.p1 !== v352.p0 && v352.p3 === v352.p2 && v352.p4 === v352.p2 && v352.rub0 === 1 && v352.rub1 === 0 && v352.n1 === v352.n0, v352);
    /* 3.5.3 (owner: "Only hide the warning"): with a Site picker on the canvas, an object that follows it is not marked as showing sample
       data (canvas veil, published badge, Assign count); without one, or when it does not follow, it still is */
    const v353 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), items = () => JSON.parse(DASHAPI.layoutText()).items;
      window.confirm = () => true; document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' }));
      DASHAPI.applyTemplate('NOC wallboard'); await wait(1500);
      const newest = (t) => items().filter((i) => i.p && i.p.tpl === t).sort((a, b) => b.id - a.id)[0];
      DASHAPI.add('tpl:status'); await wait(600); const st = newest('status');
      DASHAPI.add('tpl:gauge'); await wait(600); const ga = newest('gauge');
      const look = () => { const n = (id) => document.querySelector('#dcanvas .ditem[data-id="' + id + '"]'), pub = (id) => /msstandin/.test((DASHAPI.pushItems().find((r) => r.id === id) || {}).html || '');
        return [!!n(st.id).querySelector('.dstand'), pub(st.id), !!n(ga.id).querySelector('.dstand'), pub(ga.id), (document.getElementById('dsenschip') || {}).textContent || ''].join('|'); };
      const o = { standIn: [st.p.targetDefault, String(st.p.target.id) !== '0', ga.p.targetDefault].join('|'), sites0: items().filter((i) => i.p && i.p.tpl === 'site').length, before: look() };
      DASHAPI.add('tpl:site'); await wait(600); o.withSite = look();
      const c = JSON.parse(JSON.stringify(newest('gauge').p.cfg || {})); c.site = false; DASHAPI.tplSet(ga.id, c); await wait(300); o.gaugeOff = look();
      document.getElementById('dundo').click(); await wait(300); document.getElementById('dundo').click(); await wait(400); o.afterUndo = look();
      return o;
    });
    const n353 = (x) => parseInt(String(x).split('|')[4], 10) || 0;   /* the Assign count: objects that have their data */
    check('3.5.3: with a Site picker, an object that follows it is not marked as sample data (canvas, published badge, Assign count); without one, or with following turned off, it is',
      v353.standIn === 'true|true|true' && v353.sites0 === 0 && /^true\|true\|true\|true\|/.test(v353.before) && /^false\|false\|false\|false\|/.test(v353.withSite) &&
      /^false\|false\|true\|true\|/.test(v353.gaugeOff) && v353.afterUndo === v353.before &&
      n353(v353.withSite) >= n353(v353.before) + 2 && n353(v353.gaugeOff) === n353(v353.withSite) - 1, v353);
    {
      const dir = path.join(EXT, 'js'), bad = [];
      for (const n of fs.readdirSync(dir).filter((x) => /\.js$/.test(x))) { const s = fs.readFileSync(path.join(dir, n), 'utf8'); if (/\broadmap\b|plan for \d|\(plan\s|\btask 0\d\d\b/i.test(s)) bad.push(n); }
      check('3.3.1: no roadmap, plan or task references in the extension\u2019s code', !bad.length, bad);
    }
    /* 2.31.2 (ChatGPT's check of a published Sensor overview): a device picture still on Root says "Choose a device", not Root's
       state; the objects that follow the Site picker say "Loading <site>..." until the new site's data is there */
    const u312 = (() => {
      const d = path.join(EXT, 'templates', 'obj'), files = fs.readdirSync(d);
      const rd = (t) => { const f = files.find((x) => x.indexOf('ms-' + t + '-') === 0); return f ? fs.readFileSync(path.join(d, f), 'utf8') : ''; };
      const ic = rd('icon');
      return { choose: ic.indexOf('[objectid="0"]') > -1 && ic.indexOf('Choose a device') > -1,
        follow: ['status', 'donut', 'sunburst', 'tile', 'gauge', 'graph', 'ind'].filter((t) => rd(t).indexOf('siteLoad(') > -1).length,
        table: rd('table').indexOf('tLoad(') > -1 };
    })();
    check('2.31.2: device picture on Root says Choose a device; 8 site followers show Loading', u312.choose && u312.follow === 7 && u312.table, u312);
    /* 2.33.0 (owner): the Multi-site overview's device pictures follow the site by a tag, and the Device status section is a card */
    const u330 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      window.confirm = () => true;
      DASHAPI.applyTemplate('Multi-site overview'); await wait(2000);
      const it = JSON.parse(DASHAPI.layoutText()).items.filter((i) => i.p && i.p.tpl);
      return { tags: it.filter((i) => i.p.tpl === 'icon').map((i) => (i.p.cfg || {}).stag).join(','),
        card: it.filter((i) => i.p.tpl === 'text').map((i) => (i.p.cfg || {}).kind + ':' + i.w + 'x' + i.h).join(','),
        chip: (document.getElementById('dsenschip') || {}).textContent || '', chipTip: (document.getElementById('dsenschip') || {}).title || '' };
    });
    check('2.33.0: Multi-site overview: device pictures tagged switch, firewall, server, accesspoint; Device status is a card', u330.tags === 'switch,firewall,server,accesspoint' && /^banner:/.test(u330.card), u330);
    check('2.33.4: Multi-site overview: the Assign counter counts objects, not sensors (' + u330.chip + ')', /^\d+ of \d+ objects · Assign$/.test(u330.chip) && /group, device or sensor/.test(u330.chipTip), u330);
    /* 3.0.0 (ChatGPT's review of 2.33.4): Review tells the Multi-site overview's data objects on Root apart from its device
       pictures, which show "Choose a device" rather than data from all of PRTG */
    const u300r = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), $ = (id) => document.getElementById(id);
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'pub' })); await wait(300);
      const nw = $('pushto').querySelector('input[value=new]'); if (nw) nw.click(); await wait(100);
      $('ptname').value = 'Review wording test'; $('ptname').dispatchEvent(new Event('input', { bubbles: true }));
      $('pushreview').click();
      for (let i = 0; i < 60 && $('pushlist').hidden; i++) await wait(100);
      await wait(200);
      const ps = [].map.call(document.querySelectorAll('#pushnotes .proot'), (q) => ({ t: q.textContent, n: q.querySelectorAll('button').length }));
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' })); await wait(200);
      return { ps };
    });
    const rData = u300r.ps.find((q) => /show all of PRTG/.test(q.t)), rPics = u300r.ps.find((q) => /device pictures show \u201CChoose a device\u201D/.test(q.t));
    check('3.0.0: Review: Multi-site overview says 4 objects show all of PRTG and 4 device pictures show Choose a device',
      u300r.ps.length === 2 && !!rData && rData.n === 4 && /^4 objects show all of PRTG/.test(rData.t) && !!rPics && rPics.n === 4 && /^4 device pictures/.test(rPics.t) && /tag/.test(rPics.t), u300r);
    /* 2.32.0 (owner): Look has its own button in the right bar, and its panel starts with the dividing lines (greyed until a layout
       has cells); with a template's layout, ticking it adds the lines */
    const u320 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const btn = document.querySelector('#drail .drb[data-rail="looks"]');
      const o = { btn: !!btn };
      if (btn) { btn.click(); await wait(300); }
      const box = () => document.querySelector('#dlaypop .ly-lklines #dlooklines');
      const first = document.querySelector('#dlaypop .ly-cur');
      o.title = (document.getElementById('drtitle') || {}).textContent;
      o.top = !!(first && first.classList.contains('ly-lklines'));
      window.confirm = () => true;
      DASHAPI.applyTemplate('NOC wallboard'); await wait(1500);
      if (btn) { if (!document.querySelector('#drpanel.open')) btn.click(); else { btn.click(); await wait(100); btn.click(); } await wait(300); }
      const b = box(); o.enabled = !!b && !b.disabled;
      if (b && !b.checked) { b.click(); await wait(500); }
      o.lines = JSON.parse(DASHAPI.layoutText()).items.filter((i) => i.type === 'line' || (i.p && i.p.layLine)).length;
      /* 2.32.1: Look opened after a scrolled Templates panel starts at its top */
      const tb = document.querySelector('#drail .drb[data-rail="tmpl"]'), body = document.getElementById('drbody');
      tb.click(); await wait(300); body.scrollTop = 600; await wait(100); btn.click(); await wait(300); o.scrollTop = body.scrollTop;
      return o;
    });
    check('2.32.0: Look in the right bar, dividing lines at the top of its panel; they add lines on a template', u320.btn && u320.title === 'Look' && u320.top && u320.enabled && u320.lines > 0 && u320.scrollTop === 0, u320);
    await start();
    const lkIds = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      DASHAPI.add('tpl:graph'); await wait(300); const a = DASHAPI.selected().id;
      DASHAPI.add('tpl:graph'); await wait(300); const b = DASHAPI.selected().id;
      return { a, b };
    });
    const nodeBox = (id) => page.evaluate((id) => { const r = document.querySelector('#dcanvas .ditem[data-id="' + id + '"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }, id);
    let nb = await nodeBox(lkIds.b);
    await page.mouse.move(nb.x, nb.y); await page.mouse.down(); await page.mouse.move(nb.x + 260, nb.y + 220, { steps: 6 }); await page.mouse.up();
    await page.evaluate((id) => DASHAPI.select(id), lkIds.a);
    const hb = await page.evaluate(() => { const r = document.querySelector('#dselbox .dlkh').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, shown: r.width > 0 }; });
    nb = await nodeBox(lkIds.b);
    await page.mouse.move(hb.x, hb.y); await page.mouse.down(); await page.mouse.move(nb.x, nb.y, { steps: 8 }); await page.mouse.up();
    const lkLs = () => page.evaluate(() => { const id = DASHAPI.findTpl('links'), m = JSON.parse(DASHAPI.layoutText()), it = m.items.filter((x) => x.id === id)[0]; return it ? { x: it.x + it.w, y: it.y, w: m.w } : null; });
    const lkCanvas = await page.evaluate(() => ({ pairs: DASHAPI.links(), lines: document.querySelectorAll('#dcanvas svg#mapsvg line.connectionline').length }));
    lkCanvas.ls = await lkLs();
    /* 2.21.0: the first line brings a Link style to the top right corner; one Ctrl+Z takes both away, Ctrl+Y brings both back */
    await page.evaluate(() => DASHAPI.deselect()); await page.keyboard.press('Control+z'); await page.waitForTimeout(200);
    lkCanvas.undoZ = { pairs: await page.evaluate(() => DASHAPI.links().length), ls: await lkLs() };
    await page.keyboard.press('Control+y'); await page.waitForTimeout(200);
    lkCanvas.redoY = { pairs: await page.evaluate(() => DASHAPI.links().length), ls: !!(await lkLs()) };
    await page.evaluate(() => PUSHAPI.review());
    const lkReview = await page.evaluate(() => (document.querySelector('#pushlist .plines') || {}).textContent || '');
    r = await push(); s = await state();
    const lkConns = () => Object.keys(s.items).reduce((a, k) => a.concat((s.items[k].conns || []).map((t) => k + '>' + t)), []);
    const subs = Object.keys(s.items).sort(), pushed1 = { msg: r.msg, conns: lkConns() };
    /* remove the line on the canvas (click it, then the x) and publish again: only that line goes */
    await page.evaluate(() => DASHAPI.deselect());
    const lkHit = await page.evaluate(() => { const l = document.querySelector('#dcanvas svg.dlkhit .dlk-hit'), m = l.getPointAtLength(l.getTotalLength() / 2).matrixTransform(l.getScreenCTM()); return { x: m.x, y: m.y }; });   /* 2.23.1: the middle of the line as drawn */
    await page.mouse.click(lkHit.x, lkHit.y);
    const xShown = await page.evaluate(() => !!document.querySelector('#dcanvas .dlk-x'));
    await page.click('#dcanvas .dlk-x');
    r = await push(); s = await state();
    const pushed2 = { msg: r.msg, conns: lkConns(), pairs: await page.evaluate(() => DASHAPI.links().length), ls: await lkLs() };
    const lkUn = await undo(); s = await state();
    const undone = { msg: lkUn, conns: lkConns() };
    const lkUn2 = await undo(); s = await state();   /* 2.20.1: undoing the first publish removes its line and its two items, and says so */
    const undone2 = { msg: lkUn2, items: Object.keys(s.items).length };
    check('2.19.0: a line dragged from the link handle onto another object is published as PRTG’s own line, removed again on its own, and Undo puts it back',
      hb.shown && lkCanvas.pairs.length === 1 && lkCanvas.lines === 1 && lkCanvas.ls && lkCanvas.ls.y <= 20 && lkCanvas.ls.w - lkCanvas.ls.x <= 20 &&
      lkCanvas.undoZ.pairs === 0 && !lkCanvas.undoZ.ls && lkCanvas.redoY.pairs === 1 && lkCanvas.redoY.ls && /1 line to draw/.test(lkReview) && /drew 1 line/.test(pushed1.msg) && pushed1.conns.length === 1 && subs.length === 2 &&
      xShown && /removed 1 line/.test(pushed2.msg) && pushed2.conns.length === 0 && pushed2.pairs === 0 && pushed2.ls === null && /put back 1 line/.test(undone.msg) && undone.conns.length === 1 && undone.conns[0] === pushed1.conns[0] &&
      /removed 2 added items/.test(undone2.msg) && /removed 1 line/.test(undone2.msg) && !/put back/.test(undone2.msg) && undone2.items === 0,
      { hb, lkCanvas, lkReview, pushed1, pushed2, undone, undone2 });

    /* 2.9.1: a new Graph and a new Gauge start on a remote probe's System Health; a Tile keeps the first sensor found */
    const u291 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), out = {};
      for (const k of ['graph', 'gauge', 'tile']) { DASHAPI.add('tpl:' + k); await wait(150); const s = DASHAPI.selected(); out[k] = String((s.p.target || {}).id) + (s.p.targetDefault ? ' default' : ''); }
      return out;
    });
    check('2.9.1: a new Graph and Gauge start on the remote probe’s System Health, a Tile on the first sensor found',
      u291.graph === '2309 default' && u291.gauge === '2309 default' && u291.tile === '1001 default', u291);
    /* 2.10.0: the hint above the device tree (its x hides it for good), the stand-in label on an object, and the canvas preview
       answering which colour part is where (for picking a part on Map Studio's canvas) */
    const u210 = await page.evaluate(async () => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      document.dispatchEvent(new CustomEvent('gotodashtab', { detail: 'add' }));
      const hint = document.getElementById('dthint'), shown = !!hint && !hint.hidden && /Drag a device or sensor onto an object/.test(hint.textContent);
      DASHAPI.add('tpl:gauge'); await wait(300);
      const s = DASHAPI.selected(), n = document.querySelector('#dcanvas .ditem[data-id="' + s.id + '"]'), chip = n && n.querySelector('.dstand');
      let hit = null;
      for (let i = 0; i < 80 && !hit; i++) {
        if (PUSHAPI.pvFrame(s.id)) for (const [x, y] of [[60, 50], [100, 60], [150, 100], [200, 150]]) {
          const a = await PUSHAPI.pvPick(s.id, x, y, [{ sel: '.gtitle', col: '#1F3864', on: true }, { sel: '.gbox', col: '#FFFFFF', on: true }, { sel: '', col: '#000000', on: true }]);
          if (a && a.i >= 0) { hit = a; break; }
        }
        if (!hit) await wait(100);
      }
      document.getElementById('dthintx').click();
      const off = hint.hidden && localStorage.getItem('prtgMapTool.treeHintOff') === '1';
      localStorage.removeItem('prtgMapTool.treeHintOff');
      return { shown, chip: chip && chip.textContent, hit, off };
    });
    check('2.10.0: hint above the device tree (x hides it), stand-in label on a new gauge, the canvas preview says which colour part is where',
      u210.shown && /^No sensor connectedDrag a sensor here. Until then it shows .+ as a sample.$/.test(u210.chip) && !!u210.hit && Array.isArray(u210.hit.rect) && u210.off, u210);
    check('no errors in the page', pageErrors.length === 0, pageErrors);
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
  const failed = results.filter((x) => !x.ok).length;
  console.log('\n' + (results.length - failed) + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('The tests could not run:', e); process.exit(2); });
