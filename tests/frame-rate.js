// Runs the same drive at 30, 60 and 144 frames a second. Cameras and suspension must look the same.
const {run, check} = require('./lib');
const NAMES = ['camera distance', 'camera height', 'field of view', 'camera angle', 'speed', 'body pitch', 'body roll'], LIMIT = [.5, .2, 2, 4, 1.5, 1, 1];
run(async open => {
  for (const [mode, name] of [[0, 'chase'], [2, 'close'], [4, 'cockpit']]) {
    const res = {};
    for (const fps of [30, 60, 144]) {
      const p = await open({}, {mode: 'Free drive', track: 'Palm Coast', traffic: 'Easy', gq: 'Fast'});
      res[fps] = await p.evaluate(async ([fps, mode]) => {
        const c = costa; let next = null; window.requestAnimationFrame = f => (next = f, 1); // take over the clock first, so that every run starts from the same moment
        for (let i = 0; i < 100 && !next; i++) await new Promise(r => setTimeout(r, 50));
        c.begin(); c.auto(200); c.cells.clear(); // no scenery to hit: this compares frame rates
        for (let i = 0; i < mode; i++) window.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyC'}));
        c.R.render = () => {};
        let now = performance.now(); const frame = () => { const g = next; next = null; g(now); }; frame();
        const m = c.s.me, k = c.keys, out = [], t0 = now; for (const q in k) k[q] = 0; m.nitro = 1;
        for (let i = 1; i <= fps * 2.5; i++) {
          const t = i / fps;
          now = t0 + t * 1000;
          k.up = +(t < 1.4 || t > 2); k.down = +(t >= 1.4 && t <= 2); k.nitro = +(t > .3 && t < 1); k.right = +(t > 2 && t < 2.4);
          frame();
          if (i % (fps / 2) == 0) { const q = c.cam.position, o = m.m.o.position, b = m.m.b; out.push([Math.hypot(q.x - o.x, q.z - o.z), q.y - o.y, c.cam.fov, mode < 3 ? (m.ca - m.h) * 57.3 : 0, m.vf, b.p * 57.3, b.r * 57.3]); }
        }
        return out;
      }, [fps, mode]);
      await p.context().close();
    }
    NAMES.forEach((n, j) => { let gap = 0; for (const f of [30, 144]) res[60].forEach((r, i) => { gap = Math.max(gap, Math.abs(r[j] - res[f][i][j])); }); check(`${name} camera: ${n}`, gap < LIMIT[j], `largest gap ${gap.toFixed(2)}`); });
  }
});
