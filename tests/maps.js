// Every map: a full race, all ramps, police chases, and getting busted when parked.
// Usage: node maps.js [map name] [Day|Sunset|Night]
const {run, check, shot, chaseBot, MAPS} = require('./lib');
const LANDMARKS = {'Palm Coast': ['pier', 'beach', 'hotel0', 'hotel1', 'hotel2', 'hotel3'], 'Red Canyon': ['gas', 'tank', 'pump', 'rock'], 'Frost Ridge': ['lift', 'home'], 'Harbour City': ['port', 'rail', 'street'], 'Ghana Road': ['station', 'circle', 'statue', 'apenkwa', 'pokuase', 'lapaz', 'achimota', 'campus', 'clock', 'footbridge']};
const [, , only, tod = 'Day'] = process.argv;
run(async open => {
  for (const map of only ? [only] : MAPS) {
    const id = map.replace(' ', '-').toLowerCase(), ok = (n, ...a) => check(`${map}: ${n}`, ...a);
    const p = await open({viewport: {width: 900, height: 560}}, {track: map, laps: '1', tod, mode: 'Race'});
    const size = await p.evaluate(() => ({ramps: costa.ramps.length, coins: costa.coins.length, km: costa.TN * .003}));
    ok('has 8 ramps and 40 coins', size.ramps == 8 && size.coins == 40, `${size.ramps} ramps, ${size.coins} coins, ${size.km.toFixed(1)} km`);

    const place = await p.evaluate(() => {
      const c = costa, solid = [...c.cells.values()].flat().filter(o => !o.l); // rails follow the road edge and are left out
      return {marks: Object.keys(c.L.view).filter(k => c.L.view[k]), solid: solid.length, road: solid.filter(o => c.roadD(o.x, o.z) - o.r < 8).length, coin: c.coins.filter(q => solid.some(o => Math.hypot(o.x - q.x, o.z - q.z) < o.r + 1.5)).length};
    });
    ok('landmarks are there', LANDMARKS[map].every(k => place.marks.includes(k)), place.marks.join(', '));
    ok('scenery keeps off the road and the coins', !place.road && !place.coin, `${place.solid} solid things, ${place.road} on the road, ${place.coin} on a coin`);

    await p.evaluate(() => { costa.begin(); let i = 0; while (costa.s.me.prog < costa.TN * .2 && i++ < 6000) costa.auto(1); });
    await shot(p, `${id}-race`);
    const race = await p.evaluate(() => { for (let i = 0; i < 60 && costa.s.state != 'done'; i++) costa.auto(120); costa.auto(300); return [costa.s.state, document.getElementById('done').innerText.replace(/\n/g, ' ')]; });
    ok('race finishes', race[0] == 'done', race[1].slice(0, 90));

    const air = await p.evaluate(() => {
      costa.opt.mode = 'Free drive'; costa.begin();
      return costa.ramps.map(r => {
        const m = costa.s.me, k = costa.keys;
        Object.assign(m, {x: r.x - r.s * 18, z: r.z - r.c * 18, h: r.a, vx: r.s * 30, vz: r.c * 30, vy: 0, ground: true});
        m.y = costa.height(m.x, m.z); k.left = k.right = k.down = 0; k.up = 1;
        let a = 0; for (let i = 0; i < 130; i++) { costa.tick(1 / 60); a = Math.max(a, m.air); }
        return a;
      });
    });
    ok('every ramp gives a real jump', air.every(a => a > .8), air.map(a => a.toFixed(1)).join(' ') + ' seconds');
    ok('every ramp coin is collected', await p.evaluate(() => costa.s.got) == 8);

    let wins = 0;
    for (const heat of ['Easy', 'Medium', 'Hard']) {
      await p.evaluate(h => { costa.opt.mode = 'Police chase'; costa.opt.heat = h; costa.begin(); }, heat);
      const r = await p.evaluate(chaseBot, 18000);
      if (r.title.includes('got away')) wins++;
      ok(`${heat} chase plays to an end`, r.state == 'done' && r.stage >= 1, `${r.title} packages ${r.log}`);
    }
    ok('the bot escapes at least once', wins > 0, `${wins} of 3`); // it is a simple driver and can be boxed in

    const idle = await p.evaluate(() => { costa.begin(); for (const k in costa.keys) costa.keys[k] = 0; let i = 0; while (costa.s.state == 'chase' && i++ < 3000) costa.tick(1 / 60); return [i / 60, document.getElementById('dh').textContent]; });
    ok('a parked car is busted', idle[1] == 'Busted!', idle[0].toFixed(1) + ' s');
    await p.context().close();
  }
});
