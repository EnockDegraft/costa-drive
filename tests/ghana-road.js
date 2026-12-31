// Ghana Road: it is an extra choice in the menu, every mode works there, records are its own, and the game still runs without its file.
const {run, check, MAPS, GAME} = require('./lib');
const fs = require('fs'), os = require('os'), path = require('path');
run(async open => {
  const p = await open({}, {mode: 'Race', track: 'Palm Coast', gq: 'Fast'});
  await p.evaluate(() => localStorage.setItem('costa.best', '55.5')); // stands for a saved record from before this map
  const cards = await p.evaluate(() => { costa.goPage('track'); return [...document.querySelectorAll('#pstrip button')].map(b => [b.querySelector('b').textContent, !!b.querySelector('img')?.src]); });
  check('the menu lists all five maps, each with a picture', JSON.stringify(cards) == JSON.stringify(MAPS.map(m => [m, true])), JSON.stringify(cards));
  const go = async o => { await p.evaluate(o => { Object.assign(costa.opt, o); costa.begin(); }, o); await p.waitForFunction(m => document.getElementById('load').hidden && costa.cf.track == m, o.track); };
  const G = {track: 'Ghana Road'};
  await go({...G, mode: 'Race', players: 'Two players', laps: '1'});
  check('two players: both cars race', await p.evaluate(() => { costa.auto(900); const h = costa.s.humans; return h.length == 2 && h[0].prog > 100; }));
  await go({...G, mode: 'Race', players: 'One player', laps: '1'});
  check('race: a lap is finished', await p.evaluate(() => { let n = 0; while (costa.s.state != 'end' && n++ < 90) costa.auto(120); return costa.s.me.prog >= costa.TN; }));
  const keys = await p.evaluate(() => Object.keys(localStorage));
  check('records are kept under their own name', keys.some(k => k.includes('ghana.')), keys.join(' '));
  check('older records are untouched', await p.evaluate(() => localStorage.getItem('costa.best')) == '55.5');
  await go({...G, mode: 'Free drive', traffic: 'Hard'});
  const drive = await p.evaluate(() => { const c = costa, me = c.s.me; c.auto(500); const others = c.s.cars.length - 1, n0 = me.nitro; let vmax = 0;
    for (let i = 0; i < 240; i++) { c.auto(1); vmax = Math.max(vmax, Math.hypot(me.vx, me.vz)); }
    return {others, vmax, n0}; });
  check('free drive: there is traffic, and the car gets up to speed', drive.others > 3 && drive.vmax > 20, JSON.stringify(drive));
  const press = async (keys, ms) => { for (const k of keys) await p.keyboard.down(k); await p.waitForTimeout(ms); const r = await p.evaluate(() => ({v: Math.hypot(costa.s.me.vx, costa.s.me.vz), n: costa.s.me.nitro, slip: Math.abs(costa.s.me.dr || costa.s.me.slip || 0)})); for (const k of keys) await p.keyboard.up(k); return r; };
  await go({...G, mode: 'Free drive', traffic: 'Easy'}); await press(['ArrowUp'], 2500);
  const n = await press(['ArrowUp', 'Shift'], 1500); check('nitro is used up when pressed', n.n < .98, JSON.stringify(n));
  const d = await press(['ArrowUp', 'ArrowLeft', 'Space'], 900); check('the handbrake starts a drift', d.slip > .02, JSON.stringify(d));
  await go({...G, mode: 'Police chase', heat: 'Medium'});
  check('police chase: police are on the road', await p.evaluate(() => { for (let i = 0; i < 300; i++) costa.tick(1 / 60); return costa.s.cops.length; }) > 0);
  // Out past the edge of the map the car is put back on the road, since there is no sea here.
  await go({...G, mode: 'Free drive'});
  check('leaving the map puts you back on the road', await p.evaluate(() => { const c = costa, m = c.s.me; m.x = 640; m.z = 0; m.y = 10; for (let i = 0; i < 300; i++) c.tick(1 / 60); return c.roadD(m.x, m.z) < 9; }));

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'costa-')); for (const f of ['index.html', 'menu.js', 'menu.css', 'screens.js', 'cars.js']) fs.copyFileSync(path.join(path.dirname(GAME), f), path.join(dir, f));
  const q = await (await p.context().browser().newContext()).newPage(); await q.addInitScript(() => localStorage.setItem('costa.opt', '{"track":"Ghana Road","gq":"Fast"}'));
  await q.route('**/*', r => { const u = r.request().url(); return u.startsWith('file:') ? r.continue() : u.includes('three.min.js') ? r.fulfill({contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'node_modules/three/build/three.min.js'))}) : r.abort(); });
  await q.goto('file://' + path.join(dir, 'index.html')); await q.waitForFunction('window.costa', null, {timeout: 30000});
  check('without ghana.js the game still opens, on Palm Coast', await q.evaluate(() => costa.opt.track) == 'Palm Coast'); fs.rmSync(dir, {recursive: true, force: true});
});
