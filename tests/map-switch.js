// Switches through every map twice. Each must load its own world, rebuild exactly the same, and leave nothing behind.
const {run, check, MAPS} = require('./lib');
run(async open => {
  const p = await open({}, {mode: 'Free drive', track: 'Palm Coast', gq: 'Fast'}), seen = {}, load = {}, solids = {};
  check('a new player starts on Palm Coast', await (async () => { const q = await open(); const r = await q.evaluate(() => costa.opt.track); await q.context().close(); return r; })() == 'Palm Coast');
  for (const round of [1, 2, 3]) for (const map of MAPS) {
    await p.evaluate(m => { costa.opt.track = m; costa.begin(); }, map);
    await p.waitForFunction(m => document.getElementById('load').hidden && costa.cf.track == m && costa.s.state == 'free', map);
    await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const r = await p.evaluate(() => { const c = costa, q = v => JSON.stringify(v); return {world: q([c.track.map(t => [t.x, t.z]), c.ramps.map(t => [t.x, t.z]), c.coins.map(t => [t.x, t.z])]), solid: [...c.cells.values()].flat().length, geo: c.R.info.memory.geometries, tex: c.R.info.memory.textures}; });
    if (round == 1) { check(`${map}: has its own world`, !Object.values(seen).includes(r.world)); seen[map] = r.world; solids[map] = r.solid; }
    else check(`${map}: visit ${round} rebuilds the same world`, seen[map] == r.world && solids[map] == r.solid, `${r.solid} solid things`);
    if (round == 2) load[map] = r; // the first visit also fills shared textures
    if (round == 3) check(`${map}: nothing piles up`, r.geo <= load[map].geo + 12 && r.tex <= load[map].tex + 2, `${load[map].geo} then ${r.geo} shapes, ${load[map].tex} then ${r.tex} textures`);
  }
});
