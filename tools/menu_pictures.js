// Takes the pictures for the menu from the game itself: a large and a small one for each map and time of day,
// a portrait of each driver ("faces"), each car in each colour ("cars"), and the two loading pictures ("start").
// Usage: node tools/menu_pictures.js [faces, cars, start, or only names that match this pattern, such as "Ghana|Night"] [folder, default menu/maps]
const fs = require('fs'), path = require('path'), {run} = require('../tests/lib');
const only = new RegExp(process.argv[2] || '.'), out = process.argv[3] || path.join(__dirname, '..', 'menu', 'maps');
// Map: point on the track, how far the camera stands back, to the side and up, how far it looks left of the car, zoom.
const V = {'Palm Coast': [706, 6.6, -3.1, .95, 6.4, 52], 'Red Canyon': [270, 6.6, -3.1, .95, 6.4, 52], 'Frost Ridge': [590, 6.6, -3.1, .95, 6.2, 52], 'Harbour City': [330, 6.6, -3.1, .95, 6.2, 54], 'Ghana Road': [420, 7.4, -3.3, 1, 5.6, 58]};
const save = (dir, name, url) => { const d = path.join(__dirname, '..', 'menu', dir); fs.mkdirSync(d, {recursive: true}); fs.writeFileSync(path.join(d, name), Buffer.from(url.split(',')[1], 'base64')); console.log(name); };
run(async open => {
  if (process.argv[2] == 'faces') { const p = await open({viewport: {width: 1000, height: 1000}}, {gq: 'High', car: 'Comet'});
    for (const id of await p.evaluate(() => { costa.goPage('car'); return costa.DR.LIST.map(d => d.id); })) save('faces', id + '.webp', await p.evaluate(async id => {
      const S = costa.DR.studio(), R = costa.R, N = 2400; costa.setTier(3); await S.swap(id); R.setPixelRatio(1); R.setSize(N, N, false); for (let i = 0; i < 5; i++) S.draw(.6, N, N, true);
      const c = document.createElement('canvas'); c.width = 360; c.height = 400; const x = c.getContext('2d'), h = S.head(N, N), k = N * .215; x.imageSmoothingQuality = 'high'; x.drawImage(R.domElement, h[0] - k * .45, h[1] - k * .4, k * .9, k, 0, 0, 360, 400); return c.toDataURL('image/webp', .85); }, id)); return; }
  if (process.argv[2] == 'cars') { const p = await open({viewport: {width: 960, height: 540}}, {gq: 'High'});
    for (const [n, i, k, url] of await p.evaluate(() => { costa.setTier(3); const out = [], S = costa.DR.studio(), R = costa.R, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 400; c.height = 225; x.imageSmoothingQuality = 'high'; costa.goPage('car'); S.show('car'); R.setPixelRatio(1);
      document.querySelectorAll('#gcars button').forEach((_, i) => { for (let k = 0; k < 6; k++) { document.querySelectorAll('#gcars button')[i].click(); document.querySelectorAll('#gpaint button')[k].click(); R.setSize(1600, 900, false); for (let j = 0; j < 5; j++) S.draw(j ? 1 : 0, 1600, 900, true); x.drawImage(R.domElement, 520, 260, 1066, 600, 0, 0, 400, 225); out.push([document.getElementById('gname').textContent.toLowerCase(), i, k, c.toDataURL('image/webp', .82)]); } }); return out; })) save('cars', `${n}-${k}.webp`, url); return; }
  if (process.argv[2] == 'start') { for (const [w, h, n] of [[1920, 1080, 'start'], [900, 1600, 'start-tall']]) { const p = await open({viewport: {width: w, height: h}}, {gq: 'High'});
      save('.', n + '.jpg', await p.evaluate(([w, h]) => { costa.setTier(3); const S = costa.DR.studio(), R = costa.R; S.clear(); S.show('car'); R.setPixelRatio(1.5); R.setSize(w, h, false); for (let i = 0; i < 4; i++) S.draw(i ? 2 : 0, w, h, true); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(R.domElement, 0, 0, w, h); return c.toDataURL('image/jpeg', .84); }, [w, h])); await p.context().close(); } return; }
  fs.mkdirSync(out, {recursive: true});
  for (const [map, [i, back, side, high, aim, zoom]] of Object.entries(V)) for (const tod of ['Day', 'Sunset', 'Night']) {
    if (!only.test(`${map} ${tod}`)) continue;
    const p = await open({viewport: {width: 1600, height: 900}, deviceScaleFactor: 1.25}, {mode: 'Race', diff: 'None', track: map, tod, gq: 'High', car: 'Comet'});
    await p.evaluate(([i, back, side, high, aim, zoom]) => {
      costa.begin(); costa.setTier(3); for (const e of document.querySelectorAll('#hud,#load')) e.style.display = 'none';
      const m = costa.s.me, a = costa.at(i), h = m.h = Math.atan2(a.tx, a.tz), f = [Math.sin(h), Math.cos(h)], r = [-f[1], f[0]];
      m.x = a.x - a.tz * 2.6; m.z = a.z + a.tx * 2.6; m.y = costa.height(m.x, m.z, 99); m.vx = m.vz = m.vf = 0;
      const x = m.x - f[0] * back - r[0] * side, z = m.z - f[1] * back - r[1] * side; costa.look = [0, 5, 2, zoom];
      costa.eye = [x, costa.height(x, z, 99) + high, z, m.x + f[0] * 6 - r[0] * aim, m.y + 1.9, m.z + f[1] * 6 - r[1] * aim];
    }, [i, back, side, high, aim, zoom]);
    await p.waitForTimeout(6000);
    const png = (await p.screenshot({timeout: 90000})).toString('base64'), name = `${map} ${tod}`.toLowerCase().replace(/ /g, '-');
    for (const [w, q, end] of [[1600, .8, ''], [480, .78, '-s']]) fs.writeFileSync(path.join(out, name + end + '.webp'), Buffer.from(await p.evaluate(async ([b, w, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = w * 9 / 16; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, w, q]), 'base64'));
    console.log(name); await p.context().close();
  }
});
