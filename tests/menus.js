// Clicks through the menu on a desktop and a phone, starts each mode, and checks Adventure unlocking.
const {run, check, shot} = require('./lib');
run(async open => {
  for (const phone of [false, true]) {
    const who = phone ? 'phone' : 'desktop', p = await open(phone ? {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true} : {viewport: {width: 1280, height: 760}}, {gq: 'Fast'});
    const title = () => p.textContent('#mtitle'), game = async n => { await p.locator('#hnav button', {hasText: 'Play'}).click(); await p.locator('#hnav button', {hasText: n}).click(); }, home = async n => check(`${who}: ${n}`, await p.isVisible('#home') && await p.isHidden('#menu') && await p.locator('#hnav button').first().textContent() == 'Play'), card = n => p.locator('.card', {has: p.locator('b', {hasText: n})}).first().click();
    const is = async (n, want) => { const t = await title(); check(`${who}: ${n}`, t == want, t); };
    const ready = () => p.waitForFunction(() => document.getElementById('load').hidden && !document.getElementById('garage').hidden);
    const state = () => p.evaluate(() => [costa.s.state, costa.cf.mode, costa.cf.track, costa.cf.tod, costa.s.humans.length].join('/'));
    const quit = async () => { await p.evaluate(() => document.getElementById('pz').click()); await p.click('#quit'); };
    const starts = async (n, want) => { await ready(); await p.click('#start'); const s = await state(); check(`${who}: ${n} starts`, s == want, s); };

    const past = async () => { await p.waitForFunction(() => !document.getElementById('drv').hidden); await p.click('#dgo'); };
    await home('the main menu comes first'); await shot(p, `menu-${who}`);
    await game('Race'); await is('level page', 'Choose the level');
    check(`${who}: menu fits the width`, await p.evaluate(() => { const m = document.getElementById('menu'); return m.scrollWidth <= m.clientWidth; }));
    if (!phone) await p.click('#players button:nth-child(2)');
    await card('Hard'); await is('city page', 'Choose the city');
    await card('Harbour'); await is('time page', 'Choose the time');
    await card('Night'); await is('driver page', 'Choose your driver'); await past(); await ready(); await is('car page', 'Choose your car');
    await starts('race', `count/Race/Harbour City/Night/${phone ? 1 : 2}`);
    await quit(); await home('quitting returns to the main menu');

    if (!phone) {
      for (const [g, l, want] of [['Free drive', 'Hard', 'free/Free drive/Palm Coast/Sunset/1'], ['Police', 'Easy', 'chase/Police chase/Palm Coast/Sunset/1']]) {
        await game(g); await card(l); await card('Palm'); await card('Sunset'); await past(); await starts(g, want); await quit();
      }
      const locked = () => p.locator('.card:disabled').count();
      await game('Adventure'); check('adventure: 11 levels start locked', await locked() == 11);
      await card('First drive'); await past(); await ready(); await p.keyboard.press('Escape'); await is('Escape goes back to the drivers', 'Choose your driver'); await p.keyboard.press('Escape'); await is('Escape goes back a page', 'Choose a level');
      await card('First drive'); await past(); await starts('first level', 'free/Free drive/Palm Coast/Day/1');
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
});
