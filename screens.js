/* Costa Drive: choosing a map (or an Adventure level) and choosing a driver.
   CostaPlaces(g) and CostaCast(g) build one screen each. g is what the game lends them; every choice goes back into the game's own settings. */
'use strict';
const costaEl = (tag, set = {}, ...kids) => { const e = Object.assign(document.createElement(tag), set); e.append(...kids); return e; };
// The bar on top of both screens: Back, where you are in the set-up, and the title for screen readers.
const costaTop = (title, back) => { const trail = costaEl('ol', {className: 'trail'}), h = costaEl('h1', {textContent: title, tabIndex: -1}), top = costaEl('header', {className: 'top'}, costaEl('button', {className: 'back', textContent: 'Back', onclick: back}), h, trail);
  return {top, h, steps(list, now) { trail.replaceChildren(...list.map(n => { const e = costaEl('li', {textContent: n}); if (n == now) e.setAttribute('aria-current', 'step'); return e; })); trail.hidden = list.length < 2; }}; };

/* What the map screen says about each map. A map without an entry here still works: it shows its own short line. */
window.CostaPlaceInfo = {
  'Palm Coast': ['A seaside loop past palm avenues, small hotels and beach clubs.', 'Fast, open bends'],
  'Red Canyon': ['Desert hairpins inside a ring of layered cliffs and rock towers.', 'Tight hairpins'],
  'Frost Ridge': ['A snowy mountain pass through deep forest, under the northern lights at night.', 'Icy edges, less grip'],
  'Harbour City': ['A street circuit under neon signs and an elevated railway. It rains at night.', 'Right-angle corners'],
  'Ghana Road': ['Accra, Ghana: from Neoplan Station and Kwame Nkrumah Circle towards the Pokuase Interchange.', 'Flyovers and junctions']};

window.CostaPlaces = g => {
  const box = document.getElementById('place'), bar = costaTop('Choose a map', () => g.back()), pics = [0, 1].map(() => costaEl('img', {alt: ''})), scene = costaEl('div', {className: 'scene'}, ...pics);
  const name = costaEl('h2'), text = costaEl('p', {className: 'about'}), facts = costaEl('dl', {className: 'facts'}), times = costaEl('div', {className: 'pick', role: 'group', ariaLabel: 'Time of day'}), go = costaEl('button', {className: 'main', id: 'pgo'});
  const route = costaEl('div', {id: 'proute'}), strip = costaEl('div', {id: 'pstrip', role: 'group'}), info = costaEl('div', {id: 'pinfo', ariaLive: 'polite'}, name, text, facts);
  box.append(scene, bar.top, route, costaEl('div', {id: 'pside'}, info, times, go), strip);
  const slug = (map, tod, small) => `menu/maps/${`${map} ${tod}`.toLowerCase().replace(/ /g, '-')}${small ? '-s' : ''}.webp`; let list = [], at = 0, tod = 'Day', front = 0, want = '';
  // Only the picture on show is loaded in full size. It fades in over the last one once it is ready.
  const picture = src => { if (want == src) return; want = src; const next = pics[front ^ 1]; next.src = src; next.decode().then(() => { if (want != src) return; front ^= 1; pics.forEach((p, i) => p.classList.toggle('on', i == front)); }).catch(() => {}); };
  const line = map => { const p = g.route(map), x = p.map(q => -q.x), y = p.map(q => -q.z), a = Math.min(...x), b = Math.min(...y), w = Math.max(...x) - a, h = Math.max(...y) - b, P = i => `${(x[i] - a).toFixed(0)} ${(y[i] - b).toFixed(0)}`;
    let d = `M${P(0)}`; for (let i = 3; i < p.length; i += 3) d += `L${P(i)}`; return `<svg viewBox="-20 -20 ${w + 40} ${h + 40}" role="img" aria-label="Shape of the ${map} road"><path pathLength="1" d="${d}Z"/><circle cx="${x[0] - a}" cy="${y[0] - b}" r="15"/></svg>`; };
  let drawn = '';
  const draw = first => { const o = list[at], time = o.tod || tod; name.textContent = o.name; text.textContent = o.text; facts.replaceChildren(...o.facts.map(([k, v]) => costaEl('div', {}, costaEl('dt', {textContent: k}), costaEl('dd', {textContent: v})))); picture(slug(o.map, time));
    if (drawn != o.map) { drawn = o.map; route.innerHTML = line(o.map); } box.classList.toggle('shut', !!o.lock); go.disabled = !!o.lock; go.textContent = o.lock || g.go(o);
    [...strip.children].forEach((b, i) => { b.setAttribute('aria-pressed', i == at); if (i == at) b.scrollIntoView({block: 'nearest', inline: 'center', behavior: first || g.calm ? 'auto' : 'smooth'}); }); [...times.children].forEach(b => b.setAttribute('aria-pressed', b.textContent == tod));
    if (!first) { info.classList.remove('in'); void info.offsetWidth; info.classList.add('in'); } };
  const see = i => { i = (i + list.length) % list.length; if (i == at) return; at = i; g.tick(); draw(); };
  const thumbs = () => strip.replaceChildren(...list.map((o, i) => { const b = costaEl('button', {onclick: () => { see(i); b.focus({preventScroll: true}); }}, costaEl('img', {alt: '', loading: 'lazy', src: slug(o.map, o.tod || tod, true)}), costaEl('b', {textContent: o.short || o.name})); b.className = o.lock ? 'shut' : ''; if (o.mark) b.append(costaEl('em', {textContent: o.lock ? 'Locked' : o.mark, ariaLabel: o.lock ? 'Locked' : o.say})); return b; }));
  go.onclick = () => { g.press(); g.pick(list[at], tod); };
  let x0 = null; box.addEventListener('pointerdown', e => { x0 = e.pointerType == 'touch' && !e.target.closest('#pstrip,button') ? e.clientX : null; }); box.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 50) see(at + (e.clientX < x0 ? 1 : -1)); x0 = null; }); box.addEventListener('pointercancel', () => { x0 = null; });
  addEventListener('keydown', e => { if (box.hidden || e.ctrlKey || e.metaKey || e.altKey) return; const on = document.activeElement, d = {ArrowLeft: -1, ArrowRight: 1}[e.code];
    if (d && on?.parentElement == times) { const k = on[d < 0 ? 'previousElementSibling' : 'nextElementSibling']; k?.focus(); e.preventDefault(); } else if (d) { see(at + d); if (on?.parentElement == strip) strip.children[at].focus({preventScroll: true}); e.preventDefault(); } });
  return {
    // o: title, steps, now, items, index, tod, tods (none for Adventure, where the level decides)
    show(o) { if (!o) { if (!box.hidden) { box.hidden = true; want = ''; for (const p of pics) { p.removeAttribute('src'); p.className = ''; } strip.replaceChildren(); } return; }
      list = o.items; at = Math.max(0, o.index); tod = o.tod; drawn = ''; bar.h.textContent = o.title; bar.steps(o.steps, o.now); strip.setAttribute('aria-label', o.title); box.classList.toggle('many', list.length > 6); times.hidden = !o.tods;
      times.replaceChildren(...(o.tods || []).map(t => costaEl('button', {textContent: t, onclick: () => { tod = t; g.tick(); [...strip.querySelectorAll('img')].forEach((e, i) => { e.src = slug(list[i].map, tod, true); }); draw(true); }})));
      box.hidden = false; thumbs(); draw(true); go.disabled ? strip.children[at].focus({preventScroll: true}) : go.focus({preventScroll: true}); }};
};

window.CostaCast = g => {
  const box = document.getElementById('cast'), {DR, opt} = g, bar = costaTop('Choose a driver', () => g.back()), key = () => who ? 'driver2' : 'driver'; let who = 0, see = null, open = false, faceOf = {};
  const name = costaEl('h2', {id: 'dname'}), quality = costaEl('p', {className: 'tagline'}), text = costaEl('p', {className: 'about', id: 'dtext'}), gain = costaEl('p', {className: 'gain'}), info = costaEl('div', {id: 'dinfo'}, name, quality, text, gain);
  const count = costaEl('div', {className: 'pick', id: 'dcount', role: 'group', ariaLabel: 'Players'}), seats = costaEl('div', {id: 'dwho', role: 'group', ariaLabel: 'Choosing for'}), faces = costaEl('div', {id: 'dfaces', role: 'group', ariaLabel: 'Drivers'});
  const step = d => { const L = DR.LIST, i = L.findIndex(x => x.id == see); show(L[(i + d + L.length) % L.length].id); }, arrow = (id, label, d, p) => { const b = costaEl('button', {id, className: 'arrow', ariaLabel: label, onclick: () => step(d)}); b.innerHTML = `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="${p}" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>`; return b; };
  const ok = costaEl('button', {className: 'main', id: 'dok'}), status = costaEl('p', {id: 'dstat', role: 'status'});
  box.append(bar.top, costaEl('div', {id: 'dside'}, count, seats, info, costaEl('div', {id: 'drow'}, arrow('dprev', 'Previous driver', -1, 'M15 4 7 12l8 8'), faces, arrow('dnext', 'Next driver', 1, 'm9 4 8 8-8 8')), status, ok));
  const percent = d => [['top', 'top speed'], ['acc', 'acceleration'], ['grip', 'grip']].filter(([k]) => d[k]).map(([k, n]) => `+${+((d[k] - 1) * 100).toFixed(1)}% ${n}`).join(', ');
  // The small portraits are pictures. If one is missing, the driver's own file has one too.
  const face = id => { const i = costaEl('img', {alt: '', src: faceOf[id] || `menu/faces/${id}.webp`}); i.onerror = () => { i.onerror = null; DR.load(id).then(a => { faceOf[id] = i.src = a.face; }).catch(() => {}); }; return i; };
  const draw = () => { const d = DR.info(see), duo = g.two();
    count.hidden = !g.canTwo(); count.replaceChildren(...['One player', 'Two players'].map(n => { const b = costaEl('button', {textContent: n, onclick: () => { g.set('players', n); who = 0; g.tick(); show(opt.driver); count.children[n == 'One player' ? 0 : 1].focus(); }}); b.setAttribute('aria-pressed', opt.players == n); return b; }));
    seats.hidden = !duo; seats.replaceChildren(...['Player 1', 'Player 2'].map((n, i) => { const b = costaEl('button', {onclick: () => { who = i; g.tick(); show(opt[key()]); seats.children[i].focus(); }}, costaEl('span', {textContent: n}), costaEl('b', {textContent: DR.info(i ? opt.driver2 : opt.driver).name})); b.setAttribute('aria-pressed', who == i); return b; }));
    box.classList.toggle('p2', duo && who == 1); name.textContent = d.name; quality.textContent = d.quality; text.textContent = d.text; gain.textContent = percent(d);
    if (faces.children.length != DR.LIST.length) faces.replaceChildren(...DR.LIST.map(x => costaEl('button', {onclick: () => show(x.id)}, face(x.id), costaEl('b', {textContent: x.name}), costaEl('em'))));
    [...faces.children].forEach((b, i) => { const x = DR.LIST[i], mine = !duo ? x.id == opt.driver ? 'Your driver' : '' : [x.id == opt.driver && 'P1', x.id == opt.driver2 && 'P2'].filter(Boolean).join(' + '); b.setAttribute('aria-pressed', x.id == see); b.setAttribute('aria-label', [x.name, x.quality, mine].filter(Boolean).join(', ')); b.lastChild.textContent = mine; b.lastChild.hidden = !mine; });
    ok.textContent = `${opt[key()] == see ? 'Continue with' : 'Choose'} ${d.name}${duo ? ` for Player ${who + 1}` : ''}`; };
  const show = async id => { const first = see == null, d = DR.info(id), same = see == d.id; see = d.id; status.textContent = ''; draw(); if (!same) { info.classList.remove('in'); void info.offsetWidth; info.classList.add('in'); if (!first) g.tick(); }
    const wait = setTimeout(() => { if (see == d.id && open) { status.textContent = `Loading ${d.name}\u2026`; box.classList.add('wait'); } }, 160);
    try { await DR.studio().swap(d.id); if (see == d.id && open) status.textContent = ''; } catch { if (see == d.id && open) status.textContent = `${d.name} could not load. You can choose another driver, or go on with an empty seat.`; }
    clearTimeout(wait); if (see == d.id) box.classList.remove('wait'); };
  ok.onclick = () => { if (busy) return; g.set(key(), see); g.press(); DR.studio().nod(); draw(); const more = g.two() && !who; status.textContent = `${DR.info(see).name} drives${g.two() ? ` for Player ${who + 1}` : ''}.`; busy = setTimeout(() => { busy = 0; if (!open) return; if (more) { who = 1; show(opt.driver2); } else g.next(); }, 420); };
  let busy = 0, px = null; const canvas = g.canvas;
  canvas.addEventListener('pointerdown', e => { if (open) px = e.clientX; }); addEventListener('pointermove', e => { if (px != null) { DR.studio().turnBy((e.clientX - px) * .009); px = e.clientX; } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (px != null) { px = null; DR.studio().letGo(); } });
  addEventListener('keydown', e => { if (!open || e.ctrlKey || e.metaKey || e.altKey || !/^Arrow(Left|Right)$/.test(e.code)) return; step(e.code == 'ArrowLeft' ? -1 : 1); if (document.activeElement?.parentElement == faces) faces.children[DR.LIST.findIndex(x => x.id == see)].focus(); e.preventDefault(); });
  return {show(on, steps, now) { if (on == open) return; open = on; box.hidden = !on; clearTimeout(busy); busy = 0; if (!on) { see = null; px = null; return; } who = 0; bar.steps(steps, now); show(opt.driver); ok.focus({preventScroll: true}); }};
};
