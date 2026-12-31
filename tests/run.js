// Runs the whole suite, a few browsers at a time. Set JOBS to change how many (default 3).
const {spawn} = require('child_process'), path = require('path');
const jobs = [['maps.js', 'Harbour City'], ['maps.js', 'Red Canyon'], ['maps.js', 'Frost Ridge'], ['maps.js', 'Palm Coast'], ['adventure.js', 2, 1, 6], ['adventure.js', 8, 5, 3], ['adventure.js', 12, 4, 7], ['adventure.js', 11, 9, 10], ['start.js', 'load'], ['start.js', 'home'], ...['Palm Coast', 'Red Canyon', 'Frost Ridge', 'Harbour City', 'Ghana Road'].map(m => ['journey.js', 'maps', m]), ...['saved', 'keys', 'hurry', 'pictures', 'smooth', 'memory'].map(p => ['journey.js', p]), ['menus.js', 'desktop'], ['menus.js', 'phone'], ['menus.js', 'fit'], ['surfaces.js'], ['people.js'], ['drivers.js', 'menu'], ['drivers.js', 'car', 'kojo'], ['drivers.js', 'car', 'enock'], ['drivers.js', 'car', 'sam'], ['drivers.js', 'faults'], ['maps.js', 'Ghana Road'], ['map-switch.js'], ['ghana-road.js'], ['flyovers.js'], ['frame-rate.js'], ['split-screen.js'], ['handling.js']];
const start = Date.now(); let next = 0, bad = 0;
const work = async () => {
  while (next < jobs.length) {
    const [file, ...args] = jobs[next++], t = Date.now(); let out = '';
    const code = await new Promise(done => { const c = spawn(process.execPath, [path.join(__dirname, file), ...args.map(String)]); c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d); c.on('close', done); });
    if (code) bad++;
    console.log(`\n${code ? 'FAILED' : 'passed'} ${[file, ...args].join(' ')} (${Math.round((Date.now() - t) / 1000)} s)\n${out.trimEnd()}`);
  }
};
Promise.all(Array.from({length: +process.env.JOBS || 3}, work)).then(() => { console.log(`\n${bad ? bad + ' of ' + jobs.length + ' groups failed' : 'All ' + jobs.length + ' groups passed'} in ${Math.round((Date.now() - start) / 1000)} s`); process.exitCode = bad ? 1 : 0; });
