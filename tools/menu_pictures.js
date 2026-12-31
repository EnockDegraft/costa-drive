// Takes the menu pictures again from the game itself and writes them into index.html.
// Usage: node tools/menu_pictures.js [folder to also save them in] [only names that match this pattern]
const fs = require('fs'), path = require('path'), {run, GAME} = require('../tests/lib');
const out = process.argv[2], only = new RegExp(process.argv[3] || '.');
// name: [map, time, point on the track, camera: back, side, height, zoom, mode]
const V = {'Palm Coast': [24, 9, -3.4, 1.9, 52], 'Red Canyon': [40, 9, -3.6, 1.8, 52], 'Frost Ridge': [42, 9, 3.6, 1.8, 52], 'Harbour City': [88, 9, -3.6, 1.8, 54], 'Ghana Road': [60, 9, -3.6, 1.9, 54]}, L = {};
for (const m in V) for (const t of ['Day', 'Sunset', 'Night']) L[`${m} ${t}`] = [m, t, ...V[m]];
Object.assign(L, {'Free drive': ['Palm Coast', 'Day', 110, 8, 4, 2, 52], Race: ['Red Canyon', 'Sunset', 20, -8, -3.5, 1.5, 50], 'Police chase': ['Harbour City', 'Night', 60, -9, 3.6, 1.7, 52, 'Police chase']});
run(async open => {
  const got = {};
  for (const [name, [map, tod, i, back, side, high, fov, mode = 'Free drive']] of Object.entries(L)) {
    if (!only.test(name)) continue;
    const p = await open({viewport: {width: 864, height: 486}}, {mode, track: map, tod, gq: 'High', traffic: 'Easy'});
    await p.evaluate(([i, back, side, high, fov]) => {
      costa.begin(); costa.setTier(3); document.getElementById('hud').style.display = 'none';
      const put = (c, i, o) => { const a = costa.at(i); c.x = a.x - a.tz * o; c.z = a.z + a.tx * o; c.y = costa.height(c.x, c.z, 99); c.vx = c.vz = c.vf = 0; c.h = Math.atan2(a.tx, a.tz); };
      const m = costa.s.me; put(m, i, 2.6); (costa.s.cops || []).slice(0, 2).forEach((c, k) => put(c, i - 5 - k * 4, k ? 4 : -.6));
      const f = [Math.sin(m.h), Math.cos(m.h)], e = [m.x - f[0] * back + f[1] * side, m.z - f[1] * back - f[0] * side];
      costa.look = [0, 5, 2, fov]; costa.eye = [e[0], costa.height(e[0], e[1], 99) + high, e[1], m.x + f[0] * (back > 0 ? 3 : 0), m.y + 1.2, m.z + f[1] * (back > 0 ? 3 : 0)];
    }, [i, back, side, high, fov]);
    await p.waitForTimeout(1600);
    const png = (await p.screenshot()).toString('base64');
    got[name] = await p.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = 432; c.height = 243; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 432, 243); return c.toDataURL('image/jpeg', .8); }, png);
    if (out) fs.writeFileSync(path.join(out, name.replace(/ /g, '_') + '.jpg'), Buffer.from(got[name].split(',')[1], 'base64'));
    await p.context().close();
  }
  if (process.env.DRY) return;
  let s = fs.readFileSync(GAME, 'utf8'); const a = s.indexOf('const SHOTS=') + 12, b = s.indexOf('};', a) + 1;
  s = s.slice(0, a) + JSON.stringify({...JSON.parse(s.slice(a, b)), ...got}) + s.slice(b); fs.writeFileSync(GAME, s);
});
