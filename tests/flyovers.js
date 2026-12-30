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
  // No bouncing. Other obstacles are cleared away first, so that only the flyover can touch the car.
  const b = await p.evaluate(() => {
    const c = costa, m = c.s.me, K = c.keys, all = c.movers.splice(0), r = {air: 0, back: 0, hops: 0, up: 0, hits: 0, n: 0, worst: ''};
    for (const [k, l] of c.cells) c.cells.set(k, l.filter(s => s.under || s.y != null));
    const go = (name, x, z, y, h, v, T, dk) => { Object.assign(m, {x, z, y, h, vx: Math.sin(h) * v, vz: Math.cos(h) * v, vy: 0, dk, ground: true, nitro: 0, w: 0, dr: 0, ds: 0}); K.up = 1; K.down = K.left = K.right = 0; let hit = false;
      for (let t = 0; t < T; t++) { const vx = m.vx, vz = m.vz, y0 = m.y; c.tick(1 / 60); const sp = Math.hypot(m.vx, m.vz), back = m.vx * vx + m.vz * vz < 0 ? sp : 0;
        if (Math.hypot(m.vx - vx, m.vz - vz) > 2.5) hit = true; if (back > r.back) { r.back = back; r.worst = name; } r.up = Math.max(r.up, m.y - y0); if (!m.ground && m.y - c.height(m.x, m.z, m.y) < 3 && m.y - c.land(m.x, m.z) > .2) r.air++; r.n++; }
      K.up = 0; if (hit) r.hits++; };
    c.L.over.forEach((d, i) => { const n = d.line.length; for (const k of [1, 2, 3, 5, 7, n - 2, n - 4, n - 6]) { const q = d.line[k];
      for (const a of [Math.PI / 2, -Math.PI / 2, .5, -.5]) { const h = q.h + a, D = Math.abs(a) > 1 ? 20 : 26, x = q.x - Math.sin(h) * D, z = q.z - Math.cos(h) * D; go(`${d.name} ${i + 1} side ${k} at ${a.toFixed(1)}`, x, z, c.land(x, z), h, 20, 110, false); }
      for (const a of [.2, -.2, .9, -.9, 1.5]) go(`${d.name} ${i + 1} rail ${k} at ${a}`, q.x, q.z, q.y, q.h + a, 20, 90, true); } });
    c.movers.push(...all); return r; });
  check('nothing on a flyover throws the car back', b.back < 1.5, `${b.hits} hits, fastest rebound ${b.back.toFixed(1)} m/s ${b.worst}`);
  check('nothing on a flyover throws the car up', b.up < .5 && b.air < b.n * .02, `largest step ${b.up.toFixed(2)} m, ${(b.air / b.n * 100).toFixed(1)}% of the time in the air`);
  // Real time, with the traffic moving: follow it and run into it.
  const live = await p.evaluate(async () => { const c = costa, m = c.s.me, out = []; for (const e of [0, 3, 6]) { const o = c.movers[e], s = Math.sin(o.a), z = Math.cos(o.a); Object.assign(m, {x: o.x - s * 5, z: o.z - z * 5, y: o.y + .3, h: o.a, vx: s * 22, vz: z * 22, vy: 0, dk: true, ground: true}); c.keys.up = 1; let back = 0, flips = 0, was = 1, near = 99; const T = performance.now(); for (let after = 0; after < 40 && performance.now() - T < 9000;) { if (near < 3.9) after++; await new Promise(requestAnimationFrame); near = Math.min(near, Math.hypot(o.x - m.x, o.z - m.z)); back = Math.min(back, m.vf); const n = m.vf > .5 ? 1 : m.vf < -.5 ? -1 : was; if (n != was) flips++; was = n; } c.keys.up = 0; out.push([+back.toFixed(1), flips, +near.toFixed(1)]); } return out; });
  check('running into traffic up there does not bounce the car', live.every(([b, f, d]) => b > -2 && f < 3 && d < 3.9), live.map(l => `${l[2]} m apart, ${l[0]} m/s back`).join('; '));
  const q = await open({viewport: {width: 640, height: 360}}, {mode: 'Police chase', track: 'Ghana Road', gq: 'Fast'});
  const chase = await q.evaluate(() => {
    const c = costa, W = a => Math.atan2(Math.sin(a), Math.cos(a)), to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z); c.begin(); for (let t = 0; t < 200; t++) c.tick(1 / 60);
    const m = c.s.me, d = c.L.over[0], l = [...[...d.ends[0]].reverse(), ...d.line], put = (o, a, b) => { Object.assign(o, {x: a.x, z: a.z, h: to(a, b), vx: 0, vz: 0}); o.y = c.height(o.x, o.z); };
    put(m, l[4], l[6]); c.s.cops.forEach(o => put(o, l[0], l[2]));
    for (let t = 0, i = 5; t < 60 * 25; t++) { while (i < l.length - 1 && Math.hypot(l[i].x - m.x, l[i].z - m.z) < 7 + m.vf * .2) i++; const e = W(to(m, l[i]) - m.h); c.keys.left = e > .04; c.keys.right = e < -.04; c.keys.up = m.vf < 17; c.tick(1 / 60); if (c.s.cops.some(o => o.dk && o.y - c.land(o.x, o.z) > 5)) return 1; }
    return 0; });
  check('police follow you onto a flyover', chase == 1);
});
