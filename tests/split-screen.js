// Two players on one keyboard, and all five cameras in split screen.
const {run, check, shot} = require('./lib');
run(async open => {
  const p = await open({viewport: {width: 900, height: 640}}, {laps: '1', diff: 'Easy', gq: 'Fast', mode: 'Race'});
  await p.evaluate(() => costa.goPage('level')); await p.click('text=Two players');
  await p.evaluate(() => { costa.goPage('car'); costa.begin(); for (let i = 0; i < 190; i++) costa.tick(1 / 60); });
  const cars = () => p.evaluate(() => costa.s.humans.map(c => ({h: c.h, v: c.vf, n: c.nitro})));
  for (const k of ['KeyW', 'ArrowUp']) await p.keyboard.down(k);
  await p.evaluate(() => { for (let i = 0; i < 120; i++) costa.tick(1 / 60); });
  const a = await cars();
  for (const k of ['KeyD', 'ArrowLeft', 'ShiftRight']) await p.keyboard.down(k);
  await p.evaluate(() => { for (let i = 0; i < 40; i++) costa.tick(1 / 60); });
  const b = await cars();
  for (const k of ['KeyD', 'ArrowLeft', 'ShiftRight', 'KeyW', 'ArrowUp']) await p.keyboard.up(k);
  check('both cars drive', a[0].v > 5 && a[1].v > 5, a.map(c => c.v.toFixed(1)).join(' and ') + ' m/s');
  check('player 1 steers right', b[0].h < a[0].h - .1); check('player 2 steers left', b[1].h > a[1].h + .1);
  check('only player 2 uses nitro', b[0].n == 1 && b[1].n < 1, b.map(c => c.n.toFixed(2)).join(' and '));

  await p.evaluate(() => { costa.begin(); costa.auto(420); });
  const spots = new Set();
  for (let i = 1; i <= 5; i++) {
    await shot(p, `split-camera-${i}`);
    const s = await p.evaluate(() => { const m = costa.s.humans[1], q = costa.cam.position; return [Math.hypot(q.x - m.x, q.z - m.z), q.y - m.y]; });
    check(`camera ${i} follows player 2`, s[0] < 20 && s[1] > 0 && s[1] < 12, s[0].toFixed(1) + ' m away'); spots.add(Math.round(s[0] * 2 + s[1] * 10));
    await p.keyboard.press('KeyC');
  }
  check('the five cameras differ', spots.size >= 4);
  const end = await p.evaluate(() => { for (let i = 0; i < 60 && costa.s.state != 'done'; i++) costa.auto(120); return [costa.s.state, document.getElementById('done').innerText.replace(/\n/g, ' ')]; });
  check('a two-player race names a winner', end[0] == 'done' && /Player \d wins/.test(end[1]), end[1].slice(0, 60));
});
