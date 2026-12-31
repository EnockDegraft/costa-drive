// The drivers: choosing one, sitting in every car, reacting to the car, and what happens when a file is missing.
// Usage: node drivers.js menu | car [kojo|enock|sam] | faults
const {run, check, shot} = require('./lib'), fs = require('fs'), path = require('path'), os = require('os');
const [part = 'menu', who = 'sam'] = process.argv.slice(2), ALL = ['kojo', 'enock', 'sam'], have = id => fs.existsSync(path.join(__dirname, '..', 'drivers', id + '.js'));
const seated = p => p.waitForFunction(() => costa.s.humans.length && costa.s.humans.every(h => h.m.drv), null, {timeout: 20000});

const menu = async open => {
  const p = await open({viewport: {width: 1280, height: 760}}, {gq: 'Fast', driver: 'sam'}), text = s => p.textContent(s), man = () => p.evaluate(() => costa.DR.stage?.man?.id);
  await p.evaluate(() => costa.goPage('driver')); await p.waitForFunction(() => costa.DR.stage?.man);
  check('the saved driver is on show', await man() == 'sam');
  await p.waitForFunction(n => [...document.querySelectorAll('#dfaces img')].filter(i => i.naturalWidth).length == n, ALL.length, {timeout: 20000}); check('portraits for every driver', true);
  check('name and quality', await text('#dname') + await text('.tagline') == 'SamBest Controls', await text('#dname'));
  const others = ALL.filter(id => id != 'sam' && have(id));
  for (const id of others) { await p.click(`#dfaces button:nth-child(${ALL.indexOf(id) + 1})`); await p.waitForFunction(id => costa.DR.stage.man?.id == id, id); check(`${id} steps forward`, true); }
  check('looking is not choosing', await p.evaluate(() => costa.opt.driver) == 'sam');
  if (others.length == 2) {
    await p.click('#dnext'); await p.waitForFunction(() => costa.DR.stage.man?.id == 'sam'); check('Next goes round to the first', true);
    await p.keyboard.press('ArrowLeft'); await p.waitForFunction(() => costa.DR.stage.man?.id == 'enock'); check('arrow keys work', true);
    // moving: breathing and blinking
    const a = await p.evaluate(async () => { const m = costa.DR.stage.man.B, f = m.meshes.find(x => x.morphTargetInfluences), q = [], b = []; for (let i = 0; i < 240; i++) { costa.DR.stage.draw(1 / 30, 320, 200, false); q.push(m.bones.chest.quaternion.x); b.push(f.morphTargetInfluences[0]); } return [Math.max(...q) - Math.min(...q), Math.max(...b), Math.min(...b)]; });
    check('breathing and blinking', a[0] > .005 && a[1] > .5 && a[2] == 0, a.map(x => x.toFixed(3)).join(' '));
    await p.click('#dok'); await p.waitForFunction(() => document.getElementById('cast').hidden); check('confirm moves on and keeps the choice', await p.evaluate(() => JSON.parse(localStorage['costa.opt']).driver) == 'enock');
    await p.reload(); await p.waitForFunction('window.costa', null, {timeout: 30000}); await p.evaluate(() => costa.goPage('car')); await seated(p); const now = await p.evaluate(() => costa.s.me.m.drv.id + ' ' + costa.opt.driver); check('the choice is there after a reload, in the car', now == 'enock enock', now);
  }
  await p.context().close();
  for (const [w, h, touch] of [[1920, 1080], [1366, 768], [390, 844, true], [844, 390, true], [820, 1180, true]]) {
    const q = await open({viewport: {width: w, height: h}, hasTouch: !!touch, isMobile: !!touch}, {gq: 'Fast', driver: 'sam'}); await q.evaluate(() => costa.goPage('driver')); await q.waitForFunction(() => costa.DR.stage?.man);
    const r = await q.evaluate(() => { const m = document.getElementById('cast'), v = ['dok', 'dprev', 'dnext'].map(i => document.getElementById(i).getBoundingClientRect()), f = [...document.querySelectorAll('#dfaces button')].map(e => e.getBoundingClientRect()); return {wide: m.scrollWidth <= m.clientWidth + 1, seen: v.every(b => b.top >= 0 && b.bottom <= innerHeight + 1 && b.height >= 44), faces: f.every(b => b.width > 50 && b.bottom <= innerHeight)}; });
    check(`${w}x${h}: everything fits`, r.wide && r.seen && r.faces, JSON.stringify(r)); await shot(q, `drivers-${w}x${h}`); await q.context().close();
  }
};

const car = async open => {
  if (!have(who)) return check(`${who} is not in this copy of the game`, true);
  for (const type of ['Comet', 'Mako', 'Badger']) {
    const p = await open({}, {mode: 'Free drive', gq: 'Fast', car: type, driver: who}); await p.evaluate(() => costa.begin()); await seated(p);
    const r = await p.evaluate(() => {
      const c = costa.s.me, m = c.m, d = m.drv, V = m.o.position.constructor, b = m.b, car = m.body.children.filter(e => e.isMesh && e.geometry.attributes.aK), low = [1.17, 1, 1.45][c.type];
      const top = () => { let y = -9, at; m.o.updateMatrixWorld(true); for (const e of d.body.meshes) if (e.k < 2) { e.skeleton.update(); const P = e.geometry.attributes.position, v = new V(); for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i); e.applyBoneTransform(i, v); m.body.worldToLocal(e.localToWorld(v)); if (v.y > y) { y = v.y; at = [v.x, v.z]; } } } return [y, at]; };
      const roof = (x, z) => { let y = 9; for (const e of car) { const P = e.geometry.attributes.position; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i) - x) < .16 && Math.abs(P.getZ(i) - z) < .12 && P.getY(i) > low && P.getY(i) < y) y = P.getY(i); } return y; };
      const go = (st, ax, al) => { for (let i = 0; i < 60; i++) { c.st = st; b.ax = ax; b.al = al; d.drive(c, 1 / 60, false); } const [y, at] = top(); let off = 0; for (const s of ['L', 'R']) { const v = m.body.worldToLocal(new V().setFromMatrixPosition(d.body.bones['mid1.' + s].matrixWorld)).sub(m.sw.position), a = m.sax.clone().normalize(), h = v.dot(a); v.addScaledVector(a, -h); off = Math.max(off, Math.hypot(v.length() - m.steerR, h)); }
        const at2 = n => m.body.worldToLocal(new V().setFromMatrixPosition(d.body.bones[n].matrixWorld)); return {gap: roof(...at) - y, off, head: at2('head'), hand: at2('hand.L')}; };
      const o = {still: go(0, 0, 0), left: go(.8, 0, 25), right: go(-.8, 0, -25), brake: go(0, -34, 0), power: go(0, 24, 0)}; go(0, 0, 0); d.hit(18); let far = 0; const h0 = d.body.wp.head.clone(); for (let i = 0; i < 30; i++) { d.drive(c, 1 / 60, false); far = Math.max(far, d.body.wp.head.distanceTo(h0)); } o.hit = far; return o;
    });
    const poses = ['still', 'left', 'right', 'brake', 'power'], gap = Math.min(...poses.map(k => r[k].gap)), off = Math.max(...poses.map(k => r[k].off));
    check(`${who} in ${type}: head clear of the roof`, gap > -.02, (gap * 100).toFixed(1) + ' cm'); check(`${who} in ${type}: hands stay on the wheel`, off < .07, (off * 100).toFixed(1) + ' cm');
    check(`${who} in ${type}: arms steer`, r.left.hand.y - r.right.hand.y < -.05 || r.left.hand.y - r.right.hand.y > .05); check(`${who} in ${type}: forward on the brakes, back under power`, r.brake.head.z > r.still.head.z + .01 && r.power.head.z < r.still.head.z - .005, [r.power, r.still, r.brake].map(x => x.head.z.toFixed(3)).join(' '));
    check(`${who} in ${type}: leans in corners, jolts in a crash`, Math.abs(r.left.head.x - r.right.head.x) > .03 && r.hit > .02, `${r.left.head.x.toFixed(3)} ${r.right.head.x.toFixed(3)} ${r.hit.toFixed(3)}`); await p.context().close();
  }
};

const faults = async open => {
  // Every driver in the list has a model and a picture under the same id, and a player who had chosen Ato keeps that driver as Kojo.
  { const p = await open({viewport: {width: 1000, height: 640}}, {gq: 'Fast', driver: 'ato'}); check('Ato is now Kojo', await p.evaluate(() => costa.opt.driver) == 'kojo'); await p.evaluate(() => costa.goPage('driver')); await p.waitForFunction(() => costa.DR.stage?.man, null, {timeout: 20000}); await p.waitForTimeout(800);
    check('every driver has a picture', await p.evaluate(() => { const l = [...document.querySelectorAll('#dfaces img')]; return l.length == 3 && l.every(i => i.complete && i.naturalWidth > 0); })); check('and a model', ALL.every(have), ALL.filter(x => !have(x)).join()); await shot(p, 'driver-kojo'); await p.context().close(); }
  // Without a driver's file the page says so, and the race still starts with an empty seat.
  const p = await open({viewport: {width: 1000, height: 640}}, {gq: 'Fast', driver: 'sam'}); await p.waitForFunction(() => costa.s.me.m.drv); await p.route('**/drivers/*.js', r => r.abort()); await p.evaluate(() => costa.goPage('driver')); await p.waitForFunction(() => costa.DR.stage?.man); await p.click('#dfaces button:nth-child(1)');
  await p.waitForFunction(() => /Kojo could not load/.test(document.getElementById('dstat').textContent)); check('a missing file is explained', true); await p.click('#dok'); await p.waitForFunction(() => document.getElementById('cast').hidden); await p.click('#gok'); await p.click('#start'); check('the race starts with an empty seat', await p.evaluate(() => costa.s.state == 'count' && !costa.s.me.m.drv)); await p.context().close();
  // Without drivers.js there is no showroom: the driver page is skipped and the garage shows the car on the map.
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'costa-')), home = path.join(__dirname, '..'); for (const f of fs.readdirSync(home)) if (/\.(html|js|css)$/.test(f) && f != 'drivers.js') fs.copyFileSync(path.join(home, f), path.join(d, f)); fs.cpSync(path.join(home, 'menu'), path.join(d, 'menu'), {recursive: true});
  const n = await open({viewport: {width: 1000, height: 640}}, {gq: 'Fast'}, path.join(d, 'index.html')); await n.evaluate(() => costa.goPage('track')); await n.click('#pgo'); check('no drivers file: the car comes after the map', await n.isVisible('#garage')); await n.click('#gcars button:nth-child(2)'); check('no drivers file: the car on the map changes', await n.evaluate(() => costa.s.me.type) == 1); await n.click('#gok'); await n.click('#start'); check('no drivers file: the race starts', await n.evaluate(() => costa.s.state) == 'count'); await n.context().close(); fs.rmSync(d, {recursive: true, force: true});
  const two = ALL.filter(have).slice(0, 2), q = await open({viewport: {width: 1000, height: 640}}, {gq: 'Fast', players: 'Two players', driver: two[0], driver2: two.at(-1)});
  await q.evaluate(() => costa.begin()); await seated(q); check('two players, each with their own driver', await q.evaluate(() => costa.s.humans.map(h => h.m.drv.id).join()) == [two[0], two.at(-1)].join(), await q.evaluate(() => costa.s.humans.map(h => h.m.drv.id).join()));
  check('rivals drive empty cars', await q.evaluate(() => costa.s.cars.filter(c => c.hu == null).every(c => !c.m.drv)));
  const mem = () => q.evaluate(() => { const m = costa.R.info.memory; return [m.geometries, m.textures]; }), round = async n => { for (let i = 0; i < n; i++) { await q.evaluate(() => costa.begin()); await seated(q); await q.waitForTimeout(150); } };
  await round(2); const a = await mem(); await round(6); const b = await mem(); check('restarting leaves nothing behind', b[0] <= a[0] + 2 && b[1] <= a[1] + 2, `${a} then ${b}`); await q.context().close();
};
run({menu, car, faults}[part]);
