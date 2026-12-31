// Clicks through every screen on a desktop and a phone, starts each mode, and checks Adventure unlocking.
const {run, check, shot} = require('./lib');
const part = process.argv[2]; // desktop, phone or fit; all three without it
run(async open => {
  for (const phone of [false, true]) { if (part && part != (phone ? 'phone' : 'desktop')) continue;
    const who = phone ? 'phone' : 'desktop', p = await open(phone ? {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true} : {viewport: {width: 1280, height: 760}}, {gq: 'Fast'});
    const title = () => p.evaluate(() => document.querySelector('.scr:not([hidden]) h1')?.textContent), place = async (n, time) => { await p.locator('#pstrip button', {hasText: n}).click(); if (time) await p.locator('#place .pick button', {hasText: time}).click(); await p.click('#pgo'); }, game = async n => { await p.locator('#hnav button', {hasText: 'Play'}).click(); await p.locator('#hnav button', {hasText: n}).click(); }, home = async n => check(`${who}: ${n}`, await p.isVisible('#home') && await p.locator('#hnav button').first().textContent() == 'Play'), row = (id, n) => p.locator(`#${id} button`, {hasText: n}).click();
    const is = async (n, want) => { const t = await title(); check(`${who}: ${n}`, t == want, t); };
    const state = () => p.evaluate(() => [costa.s.state, costa.cf.mode, costa.cf.track, costa.cf.tod, costa.s.humans.length].join('/'));
    const quit = async () => { await p.evaluate(() => document.getElementById('pz').click()); await p.click('#quit'); };
    const starts = async (n, want) => { await p.click('#start'); await p.waitForFunction(() => costa.s.state != 'menu'); const s = await state(); check(`${who}: ${n} starts`, s == want, s); };

    const cars = async () => { for (let i = 0; i < 2 && await p.isVisible('#garage'); i++) await p.click('#gok'); };
    const past = async () => { for (let i = 0; i < 2 && await p.isVisible('#cast'); i++) { await p.click('#dok'); await p.waitForTimeout(700); } };
    await home('the main menu comes first'); await shot(p, `menu-${who}`);
    await game('Race'); await is('map page', 'Choose a map'); check(`${who}: all five maps, Ghana Road last`, (await p.locator('#pstrip b').allTextContents()).join() == 'Palm Coast,Red Canyon,Frost Ridge,Harbour City,Ghana Road');
    await place('Harbour', 'Night'); await is('driver page', 'Choose a driver'); if (!phone) await p.click('#dcount button:nth-child(2)'); else check('phone: no two-player choice', await p.isHidden('#dcount')); await past();
    await is('car page', 'Choose a car');
    await p.click('#gcars button:nth-child(3)'); await p.click('#gpaint button:nth-child(3)'); check(`${who}: looking at a car is not choosing it`, await p.evaluate(() => costa.opt.car) == 'Comet'); await cars(); check(`${who}: the main button chooses car and colour`, await p.evaluate(() => costa.opt.car + costa.opt.paint) == 'Badger' + await p.locator('#gpaint button').nth(2).evaluate(b => b.style.getPropertyValue('--c')));
    await is('setup page', 'Race setup'); await row('slevel', 'Hard'); await row('slaps', '5'); check(`${who}: rules are saved`, await p.evaluate(() => { const o = JSON.parse(localStorage['costa.opt']); return o.diff + o.laps; }) == 'Hard5');
    await p.click('#stiles button:nth-child(1)'); await is('a tile opens its page', 'Choose a map'); await place('Ghana', 'Day'); await is('and returns to the setup', 'Race setup'); check(`${who}: the setup shows the new map`, /Ghana Road, Day/.test(await p.textContent('#stiles')));
    await p.click('#stiles button:nth-child(1)'); await place('Harbour', 'Night'); await p.click('#stiles button:last-child'); await p.keyboard.press('Escape'); await is('Escape leaves the choice alone', 'Race setup');
    await shot(p, `setup-${who}`);
    await starts('race', `count/Race/Harbour City/Night/${phone ? 1 : 2}`);
    await quit(); await home('quitting returns to the main menu');

    if (!phone) {
      for (const [g, l, want] of [['Free drive', 'Hard', 'free/Free drive/Palm Coast/Sunset/1'], ['Police', 'Easy', 'chase/Police chase/Palm Coast/Sunset/1']]) {
        await game(g); await place('Palm', 'Sunset'); await past(); await cars(); await row('slevel', l); await starts(g, want); await quit();
      }
      const locked = () => p.locator('#pstrip button.shut').count();
      await game('Adventure'); check('adventure: 11 levels start locked', await locked() == 11); await p.locator('#pstrip button').nth(4).click(); check('adventure: a locked level cannot start', await p.isDisabled('#pgo') && /Finish level 4 first/.test(await p.textContent('#pgo')));
      await place('First drive'); await past(); await is('level: car page', 'Choose a car'); await p.keyboard.press('Escape'); await is('Escape goes back to the drivers', 'Choose a driver'); await p.keyboard.press('Escape'); await is('Escape goes back a page', 'Choose a level');
      await place('First drive'); await past(); await cars(); await is('level setup', 'Level setup'); check('a level has fixed rules', await p.isHidden('#srows')); await starts('first level', 'free/Free drive/Palm Coast/Day/1');
      await p.evaluate(() => { for (let i = 0; i < 9000 && costa.s.state == 'free'; i++) costa.auto(1); });
      check('adventure: finishing shows the result', (await p.textContent('#dh')) == 'Level complete!');
      await p.click('#next'); await p.waitForTimeout(300);
      check('adventure: Next opens level 2', await p.evaluate(() => costa.cf.n) == 'Coin run');
      await p.evaluate(() => { costa.cf.s = [6, 5, 4]; for (let i = 0; i < 600 && costa.s.state == 'free'; i++) costa.tick(1 / 60); });
      check('adventure: running out of time fails the level', (await p.textContent('#dh')) == 'Level failed' && await p.locator('#next').isHidden());
      await p.click('#quit2'); check('adventure: level 2 is unlocked and saved', await locked() == 10 && (await p.evaluate(() => JSON.parse(localStorage['costa.adv'])[0])) > 0);
    }
    await p.context().close();
  }
  // Every screen after the main menu fits, and no button is cut off or too small to tap.
  if (!part || part == 'fit') for (const [w, h, touch] of [[1920, 1080], [1366, 768], [820, 1180, 1], [390, 844, 1], [360, 640, 1], [844, 390, 1], [667, 375, 1]]) {
    const p = await open({viewport: {width: w, height: h}, hasTouch: !!touch, isMobile: !!touch}, {gq: 'Fast', track: 'Ghana Road', players: 'Two players'}), bad = [];
    for (const [mode, page] of [['Race', 'track'], ['Adventure', 'level'], ['Race', 'driver'], ['Race', 'car'], ['Race', 'setup'], ['Adventure', 'setup']]) bad.push(...await p.evaluate(async ([mode, page]) => { costa.opt.mode = mode; costa.goPage(page); await new Promise(r => setTimeout(r, 450)); for (const a of document.getAnimations()) try { a.finish(); } catch {} // not the endless ones
      const s = document.querySelector('.scr:not([hidden])'), low = s.querySelector('.top').getBoundingClientRect().bottom, out = []; if (document.documentElement.scrollWidth > innerWidth) out.push(page + ' scrolls sideways');
      for (const e of s.querySelectorAll('button,h2,p,dl')) { if (e.closest('#pstrip')) continue; const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1 || e.tagName == 'BUTTON' && r.height < 43 || e.tagName == 'H2' && r.top < low - 1)) out.push(`${page} ${e.id || e.textContent.slice(0, 20)}`); } return out; }, [mode, page]));
    check(`${w}x${h}: all screens fit`, !bad.length, bad.join(', ')); await p.context().close();
  }
});
