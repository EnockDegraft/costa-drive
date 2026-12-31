// The loading screen and the main menu. Usage: node start.js load | home
const fs = require('fs'), http = require('http'), path = require('path'), {run, check, shot} = require('./lib'), ROOT = path.join(__dirname, '..');
const has = n => p => p.locator('#hnav button', {hasText: n});
const parts = {
  /* The game behind a small web server that sends every file in pieces, so the bar can be watched. */
  async load(open) {
    const lines = fs.readFileSync(path.join(ROOT, 'menu.js'), 'utf8').match(/const FILES = (\[\[.*?\]\]);/)[1], sizes = [...lines.matchAll(/\['([\w.]+)', (\d+)/g)];
    check('the sizes behind the bar match the files', sizes.length == 5 && sizes.every(([, f, kb]) => Math.abs(fs.statSync(path.join(ROOT, f)).size / 1000 / kb - 1) < .1), sizes.map(s => s[1]).join());
    const server = http.createServer(async (q, a) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { a.writeHead(404).end(); return; }
      const b = fs.readFileSync(f); a.writeHead(200, {'Content-Type': {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg'}[path.extname(f)] || 'application/octet-stream'});
      for (let i = 0; i < b.length; i += 4e5) { a.write(b.subarray(i, i + 4e5)); if (b.length > 1e6) await new Promise(r => setTimeout(r, 60)); } a.end(); }).listen(0);
    const at = `http://127.0.0.1:${server.address().port}/index.html`, p = await open({viewport: {width: 1000, height: 640}}, {gq: 'Fast'});
    await p.unroute('**/*'); await p.route('**/three.min.js', r => r.fulfill({contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'node_modules/three/build/three.min.js'))})); await p.route('**/fonts.googleapis.com/**', r => r.abort());
    await p.addInitScript(() => { window.seen = []; document.addEventListener('DOMContentLoaded', () => { const note = () => seen.push([parseInt(document.getElementById('lpc').textContent), document.getElementById('lmsg').textContent]); note(); new MutationObserver(note).observe(document.getElementById('lbox'), {childList: true, subtree: true, characterData: true}); }); });
    let asked = 0; p.on('request', q => { if (q.url().endsWith('surfaces.js')) asked++; });
    await p.goto(at); await p.waitForFunction('window.costa', null, {timeout: 45000}); const seen = await p.evaluate('seen'), pc = seen.map(s => s[0]);
    check('the bar follows the bytes as they arrive', new Set(pc.filter(v => v < 70)).size > 8, [...new Set(pc)].join(' ')); check('the bar never goes back', pc.every((v, i) => !i || v >= pc[i - 1])); check('it ends at 100%', pc.at(-1) == 100);
    check('it names what it is doing', ['Loading cars', 'Loading road surfaces', 'Preparing the road surfaces', 'Building Palm Coast'].every(t => seen.some(s => s[1].startsWith(t)))); check('each file is fetched once', asked == 1, asked);
    await p.waitForFunction(() => document.getElementById('load').hidden); check('then the main menu is open', await p.isVisible('#hnav')); check('nothing is left behind in the page', await p.evaluate(() => document.head.querySelectorAll('script').length) == 0);
    await p.route('**/cars.js', r => r.abort()); await p.goto(at); await p.waitForSelector('#load.err'); check('a missing file that the game needs is explained', /car models could not load/.test(await p.textContent('#lmsg')));
    await p.unroute('**/cars.js'); await p.click('#lagain'); await p.waitForFunction('window.costa', null, {timeout: 45000}); check('Reload starts the game', true); server.close();
  },
  async home(open) {
    const p = await open({viewport: {width: 1280, height: 720}}, {mode: 'Race', gq: 'Fast', car: 'Mako'}), on = () => p.textContent('#hnav button.on'), key = k => p.keyboard.press(k), opt = () => p.evaluate(() => JSON.parse(localStorage['costa.opt'])), front = () => p.evaluate(() => !document.getElementById('home').hidden && document.getElementById('menu').hidden);
    check('Play is selected', await on() == 'Play'); await key('ArrowDown'); check('arrow keys move', await on() == 'Garage'); await key('KeyW'); await key('ArrowUp'); check('and go round', await on() == 'About');
    await key('Enter'); check('About opens', /MakeHuman/.test(await p.textContent('#hpane'))); await key('Escape'); check('Esc closes it and keeps the place', await p.locator('#hpane').count() == 0 && await on() == 'About');
    await has('Settings')(p).click(); const set = t => p.locator('.pick button', {hasText: new RegExp(`^${t}$`)}).click(), pressed = () => p.locator('.pick button[aria-pressed=true]').allTextContents();
    await set('High'); await set('Off'); await set('Cockpit'); check('settings show the choice', (await pressed()).join() == 'High,Off,Cockpit', (await pressed()).join()); check('settings are kept', (await opt()).gq == 'High' && await p.evaluate(() => localStorage['costa.sound'] + localStorage['costa.cam']) == 'false4');
    await set('Fast'); await set('On'); await set('Chase'); await p.click('#hback');
    await has('Garage')(p).click(); await p.waitForFunction(() => !document.getElementById('garage').hidden && document.getElementById('load').hidden); await p.click('#car button:nth-child(3)'); check('Garage changes the car', (await opt()).car == 'Badger'); await p.click('#start'); check('Done returns to the main menu', await front() && await p.evaluate(() => costa.s.state) == 'menu'); check('the menu shows the new car', /Badger/.test(await p.textContent('#hfoot')));
    await has('Drivers')(p).click(); await p.waitForFunction(() => costa.DR.stage?.man); await key('Escape'); check('Drivers opens, Esc returns', await front());
    await p.evaluate(() => { costa.live = true; }); await p.waitForFunction(() => document.getElementById('home').classList.contains('live')); check('the 3D car replaces the picture', true); await shot(p, 'main-menu');
    await has('Drivers')(p).click(); await p.waitForFunction(() => costa.DR.stage?.man); check('the garage scene comes back for the drivers', await p.evaluate(() => costa.DR.stage.view) == 'people'); await p.click('#dgo'); check('and the showroom for the menu', await p.waitForFunction(() => costa.DR.stage.view == 'car').then(() => true));
    await p.waitForFunction(() => !document.getElementById('home').classList.contains('live'), null, {timeout: 40000}); check('a device that draws too slowly gets the picture back', true); await p.evaluate(() => { costa.live = false; });
    await has('Play')(p).click(); await p.waitForTimeout(100); check('Play opens on the last game', await on() == 'Race'); await key('Escape'); check('Esc closes the list', await on() == 'Play'); await p.context().close();
    for (const [w, h, touch] of [[1920, 1080], [1366, 768], [820, 1180, 1], [390, 844, 1], [360, 640, 1], [844, 390, 1], [667, 375, 1]]) {
      const q = await open({viewport: {width: w, height: h}, hasTouch: !!touch, isMobile: !!touch}, {gq: 'Fast'}); let bad = [];
      const out = where => q.evaluate(w => [...document.querySelectorAll('#hnav button,#hsay,#hfoot dl,#home>.logo')].map(e => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || e.tagName == 'BUTTON' && r.height < 43)).map(([e, r]) => `${w} ${e.textContent.slice(0, 12)} ${r.top | 0}-${r.bottom | 0}`), where);
      await q.waitForTimeout(700); bad.push(...await out('menu')); await has('Play')(q).click(); await q.waitForTimeout(700); bad.push(...await out('play')); await has('Back')(q).click(); await has('Settings')(q).click(); if (!await q.evaluate(() => { const b = document.getElementById('hback').getBoundingClientRect(), P = document.getElementById('hpane'); return b.bottom <= innerHeight + 1 && P.scrollWidth <= P.clientWidth; })) bad.push('settings');
      check(`${w}x${h}: everything fits and is big enough to touch`, !bad.length, bad.join('; ')); await q.context().close(); }
  }};
run(parts[process.argv[2] || 'home']);
