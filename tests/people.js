// People: every map has them, none stands on a road, and the game still works without people.js or with a damaged one.
const {run, check, MAPS} = require('./lib');
const count = p => p.evaluate(() => {
  let w = costa.s.me.m.o; while (w.parent) w = w.parent; let all = 0, road = 0, air = 0;
  w.traverse(o => { if (!o.isInstancedMesh || !/^mv-person/.test(o.material.customProgramCacheKey?.()) || o.visible === false && o.geometry.index.count < 1500) return; const a = o.instanceMatrix.array;
    for (let i = 0; i < o.count; i++) { const x = a[i * 16 + 12], y = a[i * 16 + 13], z = a[i * 16 + 14]; all++; if (costa.near(costa.track, x, z)[0] < 9) road++; if (y < costa.height(x, z, y + .5) - .6) air++; } });
  return {all, road, air};
});
run(async open => {
  const p = await open({}, {gq: 'High', mode: 'Free drive'});
  for (const map of MAPS) {
    await p.evaluate(m => { costa.opt.track = m; costa.goPage('car'); }, map); await p.waitForFunction(() => document.getElementById('load').hidden); await p.evaluate(() => costa.begin());
    const n = await count(p); check(`${map}: people are there, off the road and not in the ground`, n.all > 120 && !n.road && !n.air, JSON.stringify(n));
  }
  await p.context().close();
  for (const [name, reply] of [['missing', r => r.abort()], ['damaged', r => r.fulfill({contentType: 'text/javascript', body: 'window.CostaPeople={man:[["@","@","@"]]};'})]]) for (const track of ['Palm Coast', 'Ghana Road']) {
    const q = await open({}, {gq: 'High', mode: 'Free drive', track}); await q.route('**/people.js', reply); await q.reload(); await q.waitForFunction('window.costa', null, {timeout: 30000});
    await q.evaluate(() => costa.begin()); await q.waitForTimeout(500);
    check(`${name} people.js: ${track} still runs`, await q.evaluate(() => costa.s.state == 'free') && (await count(q)).all == 0); await q.context().close();
  }
});
