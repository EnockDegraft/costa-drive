// Flyovers on Ghana Road: drive over each one, in both directions, using the real controls. Also drive under them, and lean on the side rails.
const {run, check, shot} = require('./lib');
run(async open => {
  const p = await open({viewport: {width: 640, height: 360}}, {mode: 'Free drive', track: 'Ghana Road', traffic: 'Easy', gq: 'Fast'});
  await p.evaluate(() => {
    costa.begin();
    window.ride = (line, target, stop) => { // steer along a line of points; returns what happened
      const c = costa, m = c.s.me, k = c.keys, W = a => Math.atan2(Math.sin(a), Math.cos(a)), a = line[0], b = line[2];
      Object.assign(m, {x: a.x, z: a.z, y: c.height(a.x, a.z) + .3, h: Math.atan2(b.x - a.x, b.z - a.z), vx: 0, vz: 0, vy: 0, dk: false, ground: true, nitro: 0});
      let i = 0, top = 0, off = 0, hits = 0;
      for (let t = 0; t < 60 * 60; t++) {
        while (i < line.length - 1 && Math.hypot(line[i].x - m.x, line[i].z - m.z) < 7 + m.vf * .22) i++;
        const q = line[i], e = W(Math.atan2(q.x - m.x, q.z - m.z) - m.h), v = Math.min(target, Math.abs(e) > .3 ? 9 : 99);
        k.left = e > .04 ? 1 : 0; k.right = e < -.04 ? 1 : 0; k.up = m.vf < v ? 1 : 0; k.down = m.vf > v + 3 ? 1 : 0; k.hand = k.nitro = 0;
        c.tick(1 / 60); top = Math.max(top, m.y - c.land(m.x, m.z));
        const near = line.reduce((s, q) => Math.min(s, Math.hypot(q.x - m.x, q.z - m.z)), 99); off = Math.max(off, near);
        if (stop?.(m)) break;
        const z = line.at(-1); if (Math.hypot(z.x - m.x, z.z - m.z) < 9) { k.up = k.left = k.right = k.down = 0; return {ok: true, top, off, s: t / 60, road: c.roadD(m.x, m.z)}; }
      }
      k.up = k.left = k.right = k.down = 0; return {ok: false, top, off, i, n: line.length, x: m.x, z: m.z, y: m.y - c.land(m.x, m.z), v: m.vf};
    };
  });
  const n = await p.evaluate(() => costa.L.over.length); check('there are 6 flyovers', n == 6, `${n}`);
  for (let i = 0; i < n; i++) {
    const r = await p.evaluate(i => { const d = costa.L.over[i], full = [...[...(d.ends[0] || [])].reverse(), ...d.line, ...(d.ends[1] || [])], hi = Math.max(...d.line.map(q => q.y - costa.land(q.x, q.z)));
      return {name: d.name, slips: d.slips.filter(Boolean).length, hi, a: ride(full, 20), b: ride([...full].reverse(), 20), fast: ride(full, 34)}; }, i);
    const f = q => `${q.ok ? 'done' : 'STUCK ' + JSON.stringify(q)}, ${q.top.toFixed(1)} m up`, good = q => q.ok && q.top > r.hi - 1 && q.off < 9;
    check(`${r.name} ${i + 1}: has a slip road at both ends`, r.slips == 2, `${r.slips}`);
    check(`${r.name} ${i + 1}: can be driven over both ways`, good(r.a) && good(r.b), `${f(r.a)}; ${f(r.b)}`);
    check(`${r.name} ${i + 1}: can be driven over fast`, r.fast.ok, f(r.fast));
    const u = await p.evaluate(i => { const d = costa.L.over[i], c = costa, mid = d.line[d.line.length >> 1], k = c.near(c.track, mid.x, mid.z)[1], l = []; for (let j = -16; j <= 16; j++) { const q = c.at(k + j); l.push({x: q.x, z: q.z}); } return ride(l, 25); }, i);
    check(`${r.name} ${i + 1}: can be driven under`, u.ok && u.top < 1.5, f(u));
    const rail = await p.evaluate(i => { const d = costa.L.over[i], c = costa, m = c.s.me, q = d.line[d.line.length >> 1]; let low = 99;
      for (const e of [-1, 1]) { Object.assign(m, {x: q.x, z: q.z, y: q.y, h: q.h + e * .7, vx: Math.sin(q.h + e * .7) * 22, vz: Math.cos(q.h + e * .7) * 22, vy: 0, ground: true, dk: true}); c.keys.up = 1; for (let t = 0; t < 45; t++) { c.tick(1 / 60); low = Math.min(low, m.y - c.land(m.x, m.z)); } c.keys.up = 0; }
      return low; }, i);
    check(`${r.name} ${i + 1}: rails keep the car on`, rail > 4, `lowest ${rail.toFixed(1)} m`);
  }
  const q = await open({viewport: {width: 640, height: 360}}, {mode: 'Police chase', track: 'Ghana Road', gq: 'Fast'});
  const chase = await q.evaluate(() => {
    const c = costa, W = a => Math.atan2(Math.sin(a), Math.cos(a)), to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z); c.begin(); for (let t = 0; t < 200; t++) c.tick(1 / 60);
    const m = c.s.me, d = c.L.over[0], l = [...[...d.ends[0]].reverse(), ...d.line], put = (o, a, b) => { Object.assign(o, {x: a.x, z: a.z, h: to(a, b), vx: 0, vz: 0}); o.y = c.height(o.x, o.z); };
    put(m, l[4], l[6]); c.s.cops.forEach(o => put(o, l[0], l[2]));
    for (let t = 0, i = 5; t < 60 * 25; t++) { while (i < l.length - 1 && Math.hypot(l[i].x - m.x, l[i].z - m.z) < 7 + m.vf * .2) i++; const e = W(to(m, l[i]) - m.h); c.keys.left = e > .04; c.keys.right = e < -.04; c.keys.up = m.vf < 17; c.tick(1 / 60); if (c.s.cops.some(o => o.dk && o.y - c.land(o.x, o.z) > 5)) return 1; }
    return 0; });
  check('police follow you onto a flyover', chase == 1);
});
