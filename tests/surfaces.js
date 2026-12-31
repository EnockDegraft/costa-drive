// The photo-scanned surfaces: every map draws with them, and the game still works without surfaces.js or with a damaged one.
const {run, check} = require('./lib'), {MAPS} = require('./lib');
run(async open => {
  const p = await open({}, {gq: 'High', mode: 'Free drive'});
  check('photo surfaces are on', await p.evaluate(() => costa.photo));
  for (const map of MAPS) {
    await p.evaluate(m => { costa.opt.track = m; costa.goPage('car'); }, map); await p.waitForFunction(() => document.getElementById('load').hidden); await p.evaluate(() => costa.begin());
    for (const tier of [3, 0]) { await p.evaluate(t => costa.setTier(t), tier); await p.waitForTimeout(700); }
    check(`${map}: all surfaces compile`, await p.evaluate(() => costa.R.info.programs.every(q => !q.diagnostics || q.diagnostics.runnable)));
  }
  await p.context().close();
  for (const [name, reply] of [['missing', r => r.abort()], ['damaged', r => r.fulfill({contentType: 'text/javascript', body: 'window.CostaSurfaces={size:512,layers:[{n:"asphalt",m:2,c:"data:image/webp;base64,AAAA",d:"data:image/webp;base64,AAAA"}]};'})]]) {
    const q = await open({}, {gq: 'High', mode: 'Free drive'}); await q.route('**/surfaces.js', reply); await q.reload(); await q.waitForFunction('window.costa', null, {timeout: 30000});
    await q.evaluate(() => costa.begin()); await q.waitForTimeout(700);
    check(`${name} surfaces.js: the game runs on its drawn surfaces`, await q.evaluate(() => !costa.photo && costa.s.state == 'free')); await q.context().close();
  }
});
