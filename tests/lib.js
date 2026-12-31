// Shared helpers: opens the game in headless Chromium, collects checks, and holds the driving bots.
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const GAME = path.join(__dirname, '..', 'index.html'), SHOTS = path.join(__dirname, 'shots');
const THREE = path.join(__dirname, 'node_modules/three/build/three.min.js');
const MAPS = ['Palm Coast', 'Red Canyon', 'Frost Ridge', 'Harbour City', 'Ghana Road'];

let failed = 0;
const check = (name, ok, info = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info === '' ? '' : ': ' + info}`); };

// fn gets open(contextOptions, savedGameOptions, file), which returns a page with the game loaded.
// Any script error on the page counts as a failure. A driver file that is not in this copy does not: the game handles that.
const run = async fn => {
  const browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  const open = async (context = {}, saved = {}, file = GAME, expected = null) => { // expected: a console error this page is allowed to have
    const page = await (await browser.newContext({viewport: {width: 320, height: 200}, ...context})).newPage();
    page.on('pageerror', e => check('no script errors', false, e.stack.slice(0, 300)));
    page.on('console', m => m.type() == 'error' && !expected?.test(m.text()) && !m.text().includes('ERR_FAILED') && !/drivers(\/\w+)?\.js$/.test(m.location().url) && check('no console errors', false, m.text().slice(0, 300)));
    await page.route('**/*', r => {
      const u = r.request().url();
      if (u.startsWith('file:')) return r.continue();
      if (u.includes('three.min.js')) return fs.existsSync(THREE) ? r.fulfill({contentType: 'text/javascript', body: fs.readFileSync(THREE)}) : r.continue();
      return r.abort(); // fonts are not needed here
    });
// Write the starting settings once, on an empty page, so that a reload shows what the game itself saved.
    const blank = 'file://' + path.join(__dirname, 'blank.html');
    await page.route(blank, r => r.fulfill({contentType: 'text/html', body: '<title>blank</title>'}));
    await page.goto(blank);
    await page.evaluate(o => localStorage.setItem('costa.opt', JSON.stringify(o)), saved);
    await page.goto('file://' + file);
    await page.waitForFunction('window.costa', null, {timeout: 30000});
    return page;
  };
  try { await fn(open); } catch (e) { check('test finished', false, e.message.slice(0, 500)); }
  await browser.close();
  process.exitCode = failed ? 1 : 0;
};
const shot = async (page, name) => { fs.mkdirSync(SHOTS, {recursive: true}); await page.waitForTimeout(400); await page.screenshot({path: path.join(SHOTS, name + '.png')}); };

// The functions below run inside the page, so they can only use window.costa.

// Police chase: follow the road to each package, then to the hideout.
const chaseBot = ticks => {
  const c = costa, W = a => Math.atan2(Math.sin(a), Math.cos(a)), log = [];
  let last = 0;
  for (let i = 0; i < ticks && c.s.state == 'chase'; i++) {
    const s = c.s, m = s.me, g = s.goals[s.stage], k = c.keys, N = c.TN;
    if (i % 10 == 0) { m._i = c.near(c.track, m.x, m.z)[1]; m._g = c.near(c.track, g.x, g.z)[1]; }
    const di = ((m._g - m._i + N * 1.5) % N) - N / 2, sg = di < 0 ? -1 : 1, v = Math.max(m.vf, 0);
    let x = g.x, z = g.z, vm = 60;
    if (Math.abs(di) > 8) {
      const p = c.at(m._i + sg * (3 + Math.floor(v * .13))); x = p.x; z = p.z;
      for (let q = 0; q < 24; q += 2) { const kk = Math.abs(c.at(m._i + sg * q).k) + .001; vm = Math.min(vm, Math.sqrt((19 * (-1 + Math.sqrt(1 + 4 * 1.6 / (38 * kk)))) ** 2 + 28 * 3 * q)); }
    }
    const df = W(Math.atan2(x - m.x, z - m.z) - m.h);
    if (Math.abs(df) > 1) vm = 12;
    k.left = +(df > .05); k.right = +(df < -.05); k.up = +(v < vm); k.down = +(v > vm + 2);
    c.tick(1 / 60);
    if (s.stage != last) { last = s.stage; log.push(last + '@' + s.t.toFixed(0)); }
  }
  return {log: log.join(' '), stage: last, state: c.s.state, title: document.getElementById('dh').textContent, text: document.getElementById('dp').textContent};
};

// Coin and stunt levels: go to the nearest coin, and give up on one that takes too long.
const coinBot = () => {
  const c = costa, W = a => Math.atan2(Math.sin(a), Math.cos(a)), N = c.TN;
  let tg = null, ti = 0;
  for (let i = 0; i < 18200 && c.s.state == 'free'; i++) {
    const m = c.s.me, k = c.keys;
    if (!tg || tg.got || i - ti > 1500) {
      if (tg && !tg.got) tg.bad = 1;
      const mi = c.near(c.track, m.x, m.z)[1]; let best = 1e9;
      for (const q of c.coins) if (!q.got && !q.bad) {
        q.i ??= c.near(c.track, q.x, q.z)[1];
        const di = ((q.i - mi + N * 1.5) % N) - N / 2, t = c.at(mi);
        const d = Math.abs(di) * 2.8 + (di * (Math.sin(m.h) * t.tx + Math.cos(m.h) * t.tz) < 0 ? 150 : 0) + c.roadD(q.x, q.z) * 2;
        if (d < best) { best = d; tg = q; }
      }
      ti = i;
    }
    if (i % 10 == 0) m._i = c.near(c.track, m.x, m.z)[1];
    const di = ((tg.i - m._i + N * 1.5) % N) - N / 2, sg = di < 0 ? -1 : 1, v = Math.max(m.vf, 0);
    let x = tg.x, z = tg.z, vm;
    if (Math.abs(di) > 7) { const q = c.at(m._i + sg * (3 + Math.floor(v * .13))); x = q.x; z = q.z; vm = 34; } else vm = Math.max(9, Math.hypot(x - m.x, z - m.z) * .9);
    const df = W(Math.atan2(x - m.x, z - m.z) - m.h);
    if (Math.abs(df) > .7) vm = 10;
    k.left = +(df > .05); k.right = +(df < -.05); k.up = +(v < vm); k.down = +(v > vm + 2);
    c.tick(1 / 60);
  }
};

module.exports = {run, check, shot, chaseBot, coinBot, MAPS, GAME};
