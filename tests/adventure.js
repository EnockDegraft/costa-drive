// Plays the Adventure levels from start to finish and checks each can be completed.
// Usage: node adventure.js [level numbers, 1 to 12]
const {run, check, chaseBot, coinBot} = require('./lib');
const levels = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
run(async open => {
  const p = await open({}, {mode: 'Adventure', gq: 'Fast'});
  for (const n of levels) for (let tries = 1; ; tries++) {
    // Level 11 is a hard race: it needs the fastest car and nitro on the straights.
    await p.evaluate(n => { for (let i = 0; i < 12; i++) costa.stars[i] ||= 1; costa.opt.car = n == 11 ? 'Mako' : 'Comet'; costa.opt.lvl = n - 1; costa.begin(); }, n);
    await p.waitForFunction(n => document.getElementById('load').hidden && costa.cf.n == costa.LEVELS[n - 1].n && ['free', 'race', 'chase', 'count'].includes(costa.s.state), n);
    const goal = await p.evaluate(() => costa.cf.goal);
    if (goal == 'chase') await p.evaluate(chaseBot, 30000);
    else if (goal == 'coins' || goal == 'score') await p.evaluate(coinBot);
    else await p.evaluate(nitro => {
      const c = costa, k = c.pads[0];
      for (let i = 0; i < 15000 && ['free', 'race', 'count'].includes(c.s.state); i++) {
        if (nitro) { const j = c.near(c.track, c.s.me.x, c.s.me.z)[1]; let bend = 0; for (let q = 0; q < 26; q++) bend = Math.max(bend, Math.abs(c.at(j + q).k)); k.nitro = +(bend < .012); }
        c.auto(1);
      }
      k.nitro = 0;
    }, n == 11);
    const r = await p.evaluate(() => { const t = i => document.getElementById(i).textContent; return [costa.cf.n, t('dh'), t('stars'), t('dp')]; });
    const won = /complete/i.test(r[1]);
    if (!won && ['chase', 'coins'].includes(goal) && tries < 3) continue; // the bot can be boxed in or get stuck by bad luck, so these get three tries
    check(`level ${n}, ${r[0]}`, won, `${r[1]} ${r[2]} ${r[3]}${tries > 1 ? ` (try ${tries})` : ''}`);
    break;
  }
});
