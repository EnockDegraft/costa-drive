// Checks that tracks, ramps, coins and houses are where they were in an earlier commit, so saved best times stay fair.
// The old copy is made without its pictures, so missing files are allowed there.
// Usage: node compare-layout.js [git ref, default HEAD]
const {run, check, MAPS, GAME} = require('./lib');
const {execFileSync} = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const ref = process.argv[2] || 'HEAD', dir = fs.mkdtempSync(path.join(os.tmpdir(), 'costa-')), show = f => execFileSync('git', ['show', `${ref}:${f}`], {cwd: path.join(__dirname, '..'), maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore']});
const files = execFileSync('git', ['ls-tree', '--name-only', ref, './'], {cwd: path.join(__dirname, '..'), encoding: 'utf8'}).split('\n').filter(f => /\.(html|js|css)$/.test(f));
for (const f of files) fs.writeFileSync(path.join(dir, f), show(f));
run(async open => {
  const read = async (map, file) => {
    const p = await open({}, {track: map, gq: 'Fast'}, file, file == GAME ? null : /ERR_FILE_NOT_FOUND/), r = await p.evaluate(() => {
      const c = costa, q = a => JSON.stringify(a, (k, v) => typeof v == 'number' ? +v.toFixed(3) : v);
      return {track: q(c.track.map(t => [t.x, t.y, t.z])), ramps: q(c.ramps.map(r => [r.x, r.y, r.z, r.a])), coins: q(c.coins.map(k => [k.x, k.z])), houses: q(c.houses.map(h => [h.x, h.z])), ground: q([...Array(700)].map((_, i) => { const a = i * 2.4, r = 14.3 * Math.sqrt(i); return c.height(Math.cos(a) * r, Math.sin(a) * r); }))};
    });
    await p.context().close(); return r;
  };
  const old = await open({}, {gq: 'Fast'}, path.join(dir, 'index.html'), /ERR_FILE_NOT_FOUND/), had = await old.evaluate(() => { costa.goPage('track'); return [...document.querySelectorAll('.card b, #pstrip b')].map(b => b.textContent); }); await old.context().close();
  for (const map of MAPS) { if (!had.includes(map)) { console.log(`skip ${map}: not in ${ref}`); continue; } const [a, b] = await Promise.all([read(map, path.join(dir, 'index.html')), read(map, GAME)]); for (const k in a) check(`${map}: ${k} unchanged since ${ref}`, a[k] == b[k]); }
}).finally(() => fs.rmSync(dir, {recursive: true, force: true}));
