/* Costa Drive: the loading screen and the main menu.
   CostaLoad fetches the game's files and shows how far it got. CostaMenu(g) draws the main menu; g is what the game lends it.
   The menu holds no game state of its own: it reads and changes the same settings as every other screen. */
'use strict';
window.CostaLoad = (() => {
  const $ = i => document.getElementById(i), box = $('load'), bar = $('lbar').firstElementChild;
  /* The game's files in the order they must run, with their size in KB. Together they fill the first 70% of the bar.
     Only three and cars are needed; the game copes without the others. */
  const FILES = [['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js', 670, '3D engine'], ['cars.js', 2831, 'cars'], ['people.js', 191, 'people'], ['ghana.js', 51, 'Ghana Road'], ['drivers.js', 25, 'drivers'], matchMedia('(pointer: coarse)').matches ? ['surfaces-small.js', 1357, 'road surfaces'] : ['surfaces.js', 4498, 'road surfaces']]; // phones and tablets draw the photos at half size, so they load them at half size
  const total = FILES.reduce((a, f) => a + f[1], 0), got = FILES.map(() => 0); let at = 0, timer = 0;
  const show = (p, text) => { at = Math.max(at, Math.min(1, p)); bar.style.transform = `scaleX(${at})`; $('lpc').textContent = Math.floor(at * 100) + '%'; if (text) $('lmsg').textContent = text; };
  const count = (i, kb) => { got[i] = Math.max(got[i], Math.min(FILES[i][1], kb)); const next = FILES.findIndex((f, k) => got[k] < f[1]); show(got.reduce((a, b) => a + b) / total * .7, next < 0 ? 'Starting the engine' : `Loading ${FILES[next][2]}`); };
  const run = fill => new Promise(ok => { const s = document.createElement('script'); s.async = false; s.onload = s.onerror = () => { s.remove(); ok(); }; fill(s); document.head.append(s); if (!s.src) { s.remove(); ok(); } });
  /* From a web server the bytes are counted as they arrive. A page opened from a folder cannot do that, so there each finished file counts. */
  const bytes = async (i, src) => {
    const r = await fetch(src); if (!r.ok || !r.body) throw new Error(r.status); const rd = r.body.getReader(), parts = []; let n = 0;
    for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); n += value.length; count(i, n / 1000); }
    return new Blob(parts).text(); };
  const web = /^https?:$/.test(location.protocol);
  const files = async () => {
    count(0, 0); const text = FILES.map(([src], i) => web && !/^http/.test(src) ? bytes(i, src).catch(() => null) : null);
    if (!web) return void await Promise.all(FILES.map(([src], i) => run(s => { s.src = src; }).then(() => count(i, 1e9))));
    for (const [i, [src]] of FILES.entries()) { const t = await text[i]; await run(s => { if (t) s.textContent = t + '\n//# sourceURL=' + src; else s.src = src; }); count(i, 1e9); }
  };
  $('lagain').onclick = () => location.reload();
  return {ready: files(),
    // A real stage of the start-up. Waits a moment so the bar is drawn before the next piece of work holds up the page.
    stage(p, text) { show(p, text); return new Promise(r => setTimeout(r, 25)); },
    busy(text) { clearTimeout(timer); box.hidden = false; box.className = 'busy'; $('lmsg').textContent = text; },
    done() { if (box.classList.contains('err')) return; show(1); box.classList.add('out'); clearTimeout(timer); timer = setTimeout(() => { box.hidden = true; }, 460); },
    fail(text) { clearTimeout(timer); box.hidden = false; box.className = 'err'; $('lmsg').textContent = text; $('lagain').focus(); }};
})();

window.CostaMenu = g => {
  const home = document.getElementById('home'), el = (tag, set = {}, ...kids) => { const e = Object.assign(document.createElement(tag), set); e.append(...kids); return e; };
  const scene = document.querySelector('#load .scene').cloneNode(true), nav = el('nav', {id: 'hnav', ariaLabel: 'Main menu'}), say = el('p', {id: 'hsay'}), note = el('p', {id: 'hnote', hidden: true}), facts = el('dl');
  const keys = el('div', {id: 'hkeys'}, el('span', {}, el('kbd', {textContent: '\u2191 \u2193'}), 'Move'), el('span', {}, el('kbd', {textContent: 'Enter'}), 'Select'), el('span', {}, el('kbd', {textContent: 'Esc'}), 'Back'));
  home.append(scene, document.querySelector('#load .logo').cloneNode(true), document.querySelector('#load .by').cloneNode(true), nav, say, el('div', {id: 'hfoot'}, keys, facts), note);
  let list = 'main', pane = null, live = false, slow = 0, n = 0; const at = {main: 0, play: 0};
  // [name, what it is, what it does]
  const LISTS = {
    main: () => [['Play', 'Choose a game: Adventure, Race, Free Drive or Police Chase.', () => { at.play = Math.max(0, g.modes.indexOf(g.opt.mode)); open('play'); }], ['Garage', 'Choose your car and its paint.', () => g.go('car')], ...(g.drivers ? [['Drivers', 'Choose who sits behind the wheel.', () => g.go('driver')]] : []), ['Settings', 'Graphics, sound and camera.', () => show('Settings', settings)], ['About', 'Controls and credits.', () => show('About', about)]],
    play: () => [...g.modes.map(m => [m, g.about[m] + '.', () => g.play(m)]), ['Back', 'Return to the main menu.', () => open('main'), 'sm']]};
  const mark = i => { const b = nav.children, was = at[list]; at[list] = i; [...b].forEach((e, k) => e.classList.toggle('on', k == i)); say.textContent = LISTS[list]()[i][1]; return was != i; };
  const open = (name, focus = true) => { list = name; nav.replaceChildren(...LISTS[name]().map(([t, , act, cls = ''], i) => { const b = el('button', {textContent: t, className: cls}); b.style.setProperty('--i', i);
      b.onpointermove = e => { if (e.pointerType != 'touch' && at[list] != i) { mark(i); b.focus({preventScroll: true}); g.tick(); } }; b.onfocus = () => { if (mark(i)) g.tick(); }; b.onclick = () => { mark(i); g.press(); act(); }; return b; }));
    mark(at[name]); if (focus) nav.children[at[name]].focus({preventScroll: true}); };

  /* ---------- settings and about ---------- */
  const show = (title, fill) => { close(false); const h = el('h2', {textContent: title, tabIndex: -1}), body = el('div', {id: 'hbody'}), back = el('button', {id: 'hback', textContent: 'Back', onclick: () => { g.press(); close(); }});
    pane = el('div', {id: 'hpane'}, h, body, back); pane.setAttribute('role', 'dialog'); pane.setAttribute('aria-label', title); fill(body); nav.inert = true; home.classList.add('pane'); home.append(pane); h.focus(); };
  const close = (focus = true) => { if (!pane) return; pane.remove(); pane = null; nav.inert = false; home.classList.remove('pane'); if (focus) nav.children[at[list]].focus({preventScroll: true}); };
  const settings = body => { const draw = () => body.replaceChildren(...g.settings().map(s => { const pick = el('div', {className: 'pick', role: 'group', ariaLabel: s.name});
      pick.append(...s.items.map((t, i) => { const b = el('button', {textContent: t, onclick: () => { s.set(i); g.press(); const row = [...body.children].indexOf(pick.parentElement); draw(); body.children[row].querySelectorAll('button')[i].focus(); }}); b.setAttribute('aria-pressed', i == s.now); return b; }));
      return el('div', {className: 'set'}, el('div', {}, el('b', {textContent: s.name}), el('p', {textContent: s.text})), pick); })); draw(); };
  const about = body => { const link = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`, row = r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`;
    body.innerHTML = `<div class="abt"><p>Costa Drive is a 3D racing game for the browser, with five places to drive: Palm Coast, Red Canyon, Frost Ridge, Harbour City and Ghana Road.</p>
      <div><h3>Controls</h3>${g.touch ? '<p>Use the buttons on the screen: steer with your left thumb, and use Gas, Brake, Nitro and Drift with your right.</p>' : `<table class="keys"><tr><td></td><th scope="col">One player</th><th scope="col">Player 1 of two</th><th scope="col">Player 2</th></tr>${[['Drive', 'Arrows or WASD', 'WASD', 'Arrows'], ['Drift', 'Space', 'Space', 'Enter'], ['Nitro', 'Shift', 'Left Shift', 'Right Shift'], ['Back on the road', 'R', 'R', 'Backspace'], ['Camera', 'C', 'C', 'C'], ['Pause', 'P or Esc', 'P or Esc', 'P or Esc']].map(row).join('')}</table>`}</div>
      <div><h3>Credits</h3><p><b>Costa Drive was created by De-Graft.</b></p><p>The cars are based on ${link('Car Concept', 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept')} by Eric Chadwick, \u00a9 2024 Darmstadt Graphics Group, used under ${link('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/legalcode')} and reshaped for this game. The people are built on ${link('MakeHuman', 'http://www.makehumancommunity.org/')}. Road surfaces and plants are photo scans from ${link('Poly Haven', 'https://polyhaven.com')}. The 3D scene is drawn by ${link('three.js', 'https://threejs.org')}. The lettering is Barlow Condensed, under the SIL Open Font License.</p></div></div>`; };

  addEventListener('keydown', e => { if (home.hidden || e.ctrlKey || e.metaKey || e.altKey) return; const d = {ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1}[e.code];
    if (pane) { const all = [...pane.querySelectorAll('button,a')], i = all.indexOf(document.activeElement); if (e.code == 'Tab' && (e.shiftKey ? i <= 0 : i == all.length - 1)) { all.at(e.shiftKey ? -1 : 0).focus(); e.preventDefault(); } if (/^Arrow(Left|Right)$/.test(e.code) && document.activeElement?.parentElement?.className == 'pick') { document.activeElement[e.code == 'ArrowLeft' ? 'previousElementSibling' : 'nextElementSibling']?.focus(); e.preventDefault(); } return; }
    const b = nav.children, i = at[list]; if (d) { b[(i + d + b.length) % b.length].focus(); e.preventDefault(); } else if (e.code == 'Enter' && document.activeElement?.parentElement != nav) { b[i].click(); e.preventDefault(); } });

  /* Shows the car itself where the device can draw it at a good pace, and a picture of it everywhere else. */
  const still = () => { live = false; home.classList.remove('live'); };
  return {live: () => live,
    show(on) { if (on == !home.hidden) return; home.hidden = !on; if (!on) { close(false); still(); g.studio()?.clear(); return; } note.hidden = !(note.textContent = g.warning); n = 0; if (slow <= 1) slow = 0;
      facts.replaceChildren(...g.facts().map(([k, v]) => el('div', {}, el('dt', {textContent: k}), el('dd', {textContent: v})))); list = 'main'; open('main'); },
    back() { if (pane) close(); else if (list == 'play') open('main'); },
    // Called once a frame while the main menu is up. Returns false when there is nothing to draw.
    draw(dt, W, H, calm) { if (slow > 1 || !g.canDraw()) { if (live) { still(); g.studio()?.clear(); } return false; } const S = g.studio(); S.show('car'); S.draw(dt, W, H, calm); if (!live) { live = true; home.classList.add('live'); }
      if (++n > 40 && !document.hidden) slow = dt > .055 ? slow + .04 : Math.max(0, slow - .02); return true; }};
};
