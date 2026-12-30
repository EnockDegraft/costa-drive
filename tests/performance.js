// Prints the drawing load of each quality tier, then what Auto does over 10 seconds. A report, not a pass/fail test.
// Headless Chromium has no graphics card, so compare these times with each other, not with real play.
// Usage: node performance.js [map name]
const {run} = require('./lib'), map = process.argv[2] || 'Harbour City';
run(async open => {
  const p = await open({viewport: {width: 1280, height: 720}}, {mode: 'Race', track: map, gq: 'High', tod: 'Day'});
  await p.evaluate(() => { costa.begin(); costa.auto(400); });
  for (const tier of [3, 2, 1, 0]) {
    await p.evaluate(t => costa.setTier(t), tier); await p.waitForTimeout(1500);
    console.log(map, 'tier', tier, await p.evaluate(async () => {
      const i = costa.R.info; i.autoReset = false; let best = 1e9;
      for (let n = 0; n < 4; n++) { i.reset(); const t = performance.now(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); best = Math.min(best, (performance.now() - t) / 2); }
      const s = `${best.toFixed(0)} ms, ${i.render.calls >> 1} draw calls, ${(i.render.triangles / 2000).toFixed(0)}k triangles`; i.autoReset = true; return s;
    }));
  }
  await p.context().close();
  const q = await open({viewport: {width: 1280, height: 720}}, {mode: 'Free drive', gq: 'Auto'});
  await q.evaluate(() => { costa.setTier(2); costa.begin(); });
  for (let s = 2.5; s <= 10; s += 2.5) { await q.waitForTimeout(2500); const r = await q.evaluate(() => costa.q); console.log(`Auto after ${s} s: tier ${r.tier}, resolution ${r.pr.toFixed(2)}`); }
});
