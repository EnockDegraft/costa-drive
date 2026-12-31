// Measures how each car drives: launch, corners, drifts, nitro, and getting free from a wall.
const {run, check} = require('./lib');
run(async open => {
  const p = await open({}, {mode: 'Free drive', track: 'Palm Coast', traffic: 'Easy', gq: 'Fast'}), all = {};
  for (const car of ['Comet', 'Mako', 'Badger']) {
    const r = all[car] = await p.evaluate(car => {
      const c = costa; c.opt.car = car; c.begin(); c.cells.clear(); // no scenery to hit: this measures the car
     
      const m = c.s.me, k = c.keys, go = n => { for (let i = 0; i < n; i++) c.tick(1 / 60); }, clear = () => { for (const q in k) k[q] = 0; };
      const angle = () => Math.abs(Math.asin(m.vr / Math.max(Math.hypot(m.vx, m.vz), 1)) * 57.3);
      const put = (x, z, h, v) => { clear(); Object.assign(m, {x, z, h, vx: Math.sin(h) * v, vz: Math.cos(h) * v, y: c.height(x, z), vy: 0, st: 0, w: 0, dr: 0, ds: 0, ws: 0, nitro: 1, nb: 0, gear: 1, ground: true}); for (const e of c.s.cars) if (e != m) e.x = e.z = 9e3; };
      let best = 0, len = 0; for (let i = 0; i < c.TN; i++) { let n = 0; while (n < 200 && Math.abs(c.at(i + n).k) < .004) n++; if (n > len) { len = n; best = i; } }
      const straight = v => { const q = c.at(best); put(q.x, q.z, q.h, v); }, o = {};
      straight(0); k.up = 1; let n = 0; while (m.vf < 27.8 && n++ < 900) go(1); o.launch = n / 60;
      straight(20); k.up = 1; go(50); o.plain = m.vf; straight(20); k.up = k.nitro = 1; go(50); o.boost = m.vf; o.left = m.nitro;
      straight(30); k.up = k.right = 1; o.corner = 0; for (let i = 0; i < 75; i++) { go(1); o.corner = Math.max(o.corner, angle()); }
      straight(32); k.up = k.right = k.hand = 1; o.step = 0; let last = 0; const drift = n => { for (let i = 0; i < n; i++) { go(1); o.step = Math.max(o.step, Math.abs(angle() - last)); last = angle(); } }; drift(22); k.hand = 0; drift(20); o.slide = angle(); o.drifting = m.dr > .5; k.right = 0; k.left = 1; drift(25); o.caught = angle();
      const loads = []; for (const r of c.ramps) { put(r.x - r.s * 18, r.z - r.c * 18, r.a, 26); m.load = 1; k.up = 1; for (let i = 0; i < 130; i++) { go(1); loads.push(m.load); } } o.light = Math.min(...loads); o.heavy = Math.max(...loads);
      const w = c.ramps[0]; put(w.x + w.s * 16, w.z + w.c * 16, w.a + Math.PI, 12); k.up = 1; go(120); const x = m.x, z = m.z; go(300); o.freed = Math.hypot(m.x - x, m.z - z);
      m.s = c.CARS[m.type]; const top = nitro => { let v = 40; for (let j = 0; j < 60; j++) { straight(v); k.up = 1; k.nitro = nitro; go(4); const a = m.vf; go(20); if (Math.abs(m.vf - a) < .01) break; v = m.vf; } return v * 3.6; }; o.top = top(0); o.fast = top(1);
      straight(0); m.vf = 0; k.up = 1; n = 0; while (m.vf < 27.78 && n++ < 900) go(1); o.t100 = n / 60; straight(27.78); k.down = 1; const x1 = m.x, z1 = m.z; n = 0; while (m.vf > .3 && n++ < 600) go(1); o.stop = Math.hypot(m.x - x1, m.z - z1);
      straight(22.2); k.up = k.right = 1; go(30); o.turn = 0; for (let i = 0; i < 30; i++) { const h = m.h; go(1); o.turn = Math.max(o.turn, Math.abs(m.h - h) * 60 * m.vf / 9.81); } o.said = {...m.s, top: m.s.top * 3.6};
      return o;
    }, car);
    const f = v => v.toFixed(1), off = ['top', 'fast', 't100', 'stop', 'turn'].filter(q => !(Math.abs(r[q] / r.said[q] - 1) < .04));
    check(`${car}: the garage figures are true`, !off.length, ['top', 'fast', 't100', 'stop', 'turn'].map(q => `${q} ${r[q]?.toFixed(2)} (${r.said[q]})`).join(', '));
    check(`${car}: nitro is faster and gets used up`, r.boost > r.plain + 3 && r.left < .8, `${f(r.plain)} against ${f(r.boost)} m/s`);
    check(`${car}: a normal corner does not slide`, r.corner < 14, f(r.corner) + '°');
    check(`${car}: the hand brake starts a drift`, r.drifting && r.slide > 18, f(r.slide) + '°');
    check(`${car}: steering against it closes the drift`, r.caught < r.slide - 8, `${f(r.slide)}° to ${f(r.caught)}°`);
    check(`${car}: the slide builds and ends smoothly`, r.step < 3, `at most ${f(r.step)}° a tick`);
    check(`${car}: ramps load and unload the tyres`, r.light < .9 && r.heavy > 1.02, `${r.light.toFixed(2)} to ${r.heavy.toFixed(2)} of normal weight`);
    check(`${car}: pulls away from the back of a ramp`, r.freed > 10, f(r.freed) + ' m in 5 s');
  }
  check('0 to 100 km/h: Mako, then Comet, then Badger', all.Mako.launch < all.Comet.launch && all.Comet.launch < all.Badger.launch, Object.entries(all).map(([n, r]) => `${n} ${r.launch.toFixed(2)} s`).join(', '));
});
