/* Ghana Road: Accra, from Neoplan Station to Pokuase and back down the N6 to Kwame Nkrumah Circle.
   This file holds everything that belongs to the map: places, roads, buildings, signs, traffic and clean-up.
   index.html registers it beside the other maps and passes in its shared tools (E). Nothing here changes another map.

   About the geography: the route was read by eye from street map views of the real one. The N6 keeps its real shape.
   About 40 km there and back becomes 2 km, and the outward road is moved further west of the N6 than it really is,
   because at this scale the two would touch. Heights are exaggerated. Shop and advert names are made up. */
window.GHANA_ROAD = E => {
const {T, C, vr, lerp, ss, clamp, wob, at, near, land, roadD, tmp, calm, merge, box, cyl, ico, mesh, std, flat} = E;
const {sin, cos, PI, abs, min, max, hypot, floor, atan2, sqrt} = Math;
const pick = a => a[vr() * a.length | 0], M = p => [-p[0], p[1], p[2]]; // the engine has north at +z and east at -x

/* ---------- places, as [east, north, height] in game metres from the middle of the map ---------- */
const PLACES = [
  // Out by Otublohum Road, Abeka and Lapaz
  {n: 'NEOPLAN STATION', p: [118, -300, 12], kind: 'market'},
  {n: 'NORTH INDUSTRIAL AREA', p: [92, -245, 13], kind: 'industry'},
  {n: 'ABEKA', p: [-15, -185, 15], kind: 'market'},
  {n: 'LAPAZ', p: [-92, -148, 17], kind: 'market'},
  {n: 'AKWETEYMAN', p: [-82, -48, 19], kind: 'suburb'},
  {n: 'NII OKAIMAN', p: [-150, 48, 22], kind: 'suburb'},
  {n: 'OFANKOR', p: [-212, 145, 26], kind: 'suburb'},
  {n: 'POKUASE Y JUNCTION', p: [-238, 338, 32], kind: 'market'},
  // Back by the N6, the Nsawam Road
  {n: 'POKUASE INTERCHANGE', p: [-162, 298, 31], kind: 'junction'},
  {n: 'OFANKOR BARRIER', p: [-122, 180, 28], kind: 'market'},
  {n: 'TAIFA JUNCTION', p: [-9, 102, 25], kind: 'market'},
  {n: 'DOME', p: [46, 46, 23], kind: 'suburb'},
  {n: 'ACHIMOTA', p: [122, -62, 20], kind: 'campus'},
  {n: 'APENKWA', p: [134, -112, 18], kind: 'market'},
  {n: 'CAPRICE', p: [220, -255, 14], kind: 'market'},
  {n: 'KWAME NKRUMAH CIRCLE', p: [226, -330, 12], kind: 'city'},
];
const ROAD = [[118, -300, 12], [92, -245, 13], [48, -205, 14], [-15, -185, 15], [-92, -148, 17], [-104, -95, 18], [-82, -48, 19], [-98, 2, 21], [-150, 48, 22], [-168, 98, 24], [-212, 145, 26], [-250, 205, 28], [-270, 272, 31], [-238, 338, 32], [-192, 340, 32], [-162, 298, 31], [-138, 262, 30], [-126, 214, 29], [-122, 180, 28], [-96, 155, 27], [-54, 129, 26], [-9, 102, 25], [24, 80, 24], [46, 46, 23], [66, 14, 22], [100, -34, 21], [122, -62, 20], [134, -112, 18], [160, -172, 16], [192, -212, 15], [220, -255, 14], [226, -330, 12], [178, -372, 12], [128, -352, 12]];
const N1 = [[134, -112, 18], [82, -106, 18], [-5, -124, 17], [-92, -148, 17]]; // the N1, George Walker Bush Highway: the short cut from Lapaz to Apenkwa

/* ---------- signs ---------- */
const CELL = {};
let signT, signM, own = []; // made when the map loads, freed when it is left
const sign = (n, w, h) => { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv, a = CELL[n]; for (let i = 0; i < 4; i++) u.setXY(i, lerp(a[0], a[2], u.getX(i)), lerp(a[1], a[3], u.getY(i))); return g; };
const SHOPS = [['GOD IS ABLE VENTURES', '#0d5c3a', '#ffe14a'], ['AUNTIE AKOS CHOP BAR', '#b3261e', '#fff4d6'], ['NO HURRY SPARE PARTS', '#173f7a', '#ffffff'], ['MOBILE MONEY HERE', '#f2b90c', '#17191b'], ['BLESSED HANDS SALON', '#a0246c', '#ffffff'], ['FUFU & LIGHT SOUP', '#e8e2d0', '#a3211b'], ['CITY BOY PHONES', '#101418', '#4ae0c8'], ['HOT KENKEY & FISH', '#0f6f86', '#fff1b8']];
const paint = x => {
  const F = 'Kanit,"Trebuchet MS",sans-serif', H = 2048;
  const put = (n, X, Y, w, h, f) => { CELL[n] = [X / 1024, 1 - (Y + h) / H, (X + w) / 1024, 1 - Y / H]; x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, w, h); x.clip(); f(w, h); x.restore(); };
  const tx = (t, X, Y, s, c, wide = 1e4, st = '800') => { x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; do x.font = `${st} ${s}px ${F}`; while (x.measureText(t).width > wide && s-- > 12); x.fillText(t, X, Y); };
  const fill = c => { x.fillStyle = c; x.fillRect(0, 0, 1024, H); };
  const star = (X, Y, r, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i & 1 ? r * .4 : r; x.lineTo(X + cos(a) * q, Y + sin(a) * q); } x.fill(); };
  fill('#777');
  SHOPS.forEach(([t, b, c], i) => put('s' + i, i % 2 * 512, (i >> 1) * 80, 512, 80, () => { fill(b); tx(t, 256, 43, 50, c, 480); }));
  [['Abeka, Lapaz', 'N1 Bush Highway'], ['Ofankor, Pokuase', 'N6 to Kumasi'], ['Taifa, Achimota', 'N6 Nsawam Road'], ['Caprice, Circle', 'Ring Road Central']].forEach(([a, b], i) => put('g' + i, i % 2 * 512, 320 + (i >> 1) * 128, 512, 128, () => { fill('#0b5a3c'); x.strokeStyle = '#e9efe9'; x.lineWidth = 4; x.strokeRect(6, 6, 500, 116); tx(a, 215, 44, 42, '#fff', 330, '600'); tx(b, 215, 90, 30, '#d9ebe0', 330, '500'); x.fillStyle = '#fff'; x.beginPath(); for (const p of [[440, 24], [480, 68], [454, 68], [454, 104], [426, 104], [426, 68], [400, 68]]) x.lineTo(...p); x.fill(); }));
  PLACES.map(p => p.n).forEach((t, i) => put('p' + i, i % 4 * 256, 576 + (i >> 2) * 64, 256, 64, () => { fill('#f3f1e8'); x.fillStyle = '#0b5a3c'; x.fillRect(5, 5, 246, 54); tx(t, 128, 34, 34, '#fff', 226, '600'); }));
  put('ad0', 0, 832, 512, 256, (w, h) => { ['#c8202f', '#f7c619', '#0c6b3f'].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * h / 3, w, h / 3 + 1); }); star(256, 128, 44, '#111'); tx('AKWAABA', 256, 44, 74, '#fff'); tx('Welcome to Accra', 256, 214, 46, '#fff', 480, '600'); });
  put('ad1', 512, 832, 512, 256, (w, h) => { const c = ['#f0a818', '#0c6b3f', '#b3202a', '#15181a']; for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) { x.fillStyle = c[(i * 3 + j * 5 + (i & j)) % 4]; x.fillRect(i * 32, j * 32, 32, 32); x.fillStyle = c[(i + j) % 4]; (i + j) & 1 ? x.fillRect(i * 32, j * 32 + 12, 32, 8) : x.fillRect(i * 32 + 12, j * 32, 8, 32); } x.fillStyle = '#15181a'; x.fillRect(40, 66, 432, 124); tx('KENTE HOUSE', 256, 112, 62, '#f7c619', 410); tx('Cloth for every occasion', 256, 162, 32, '#fff', 410, '500'); });
  put('ad2', 0, 1088, 512, 256, (w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ff8a1c'); g.addColorStop(1, '#c81e4a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ffe14a'; x.beginPath(); x.arc(420, 80, 54, 0, 7); x.fill(); tx('SOBOLO', 190, 92, 88, '#fff', 340); tx('Cold. Red. Refreshing.', 230, 178, 40, '#ffe9c2', 420, '600'); });
  put('ad3', 512, 1088, 512, 256, () => { fill('#12264a'); x.strokeStyle = '#f7c619'; x.lineWidth = 7; for (let i = 1; i < 5; i++) { x.beginPath(); x.arc(70, 128, i * 24, -.9, .9); x.stroke(); } tx('TROTRO FM', 310, 100, 72, '#fff', 350); tx('99.1 on every journey', 310, 170, 36, '#f7c619', 350, '600'); });
  put('station', 0, 1344, 1024, 128, () => { fill('#0c3f7a'); tx('NEOPLAN STATION', 390, 68, 88, '#fff', 700); tx('ACCRA', 890, 68, 62, '#f7c619', 200); });
  put('limit', 512, 1472, 96, 96, () => { fill('#f3efe2'); x.fillStyle = '#c8102e'; x.beginPath(); x.arc(48, 48, 46, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(48, 48, 34, 0, 7); x.fill(); tx('50', 48, 52, 42, '#111'); });
  put('overhead', 0, 1472, 512, 96, () => { fill('#1a4fa0'); x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(5, 5, 502, 86); tx('OVERHEAD', 220, 52, 62, '#fff', 380); x.fillStyle = '#fff'; x.beginPath(); for (const p of [[455, 16], [488, 50], [466, 50], [466, 80], [444, 80], [444, 50], [422, 50]]) x.lineTo(...p); x.fill(); });
};

/* ---------- small helpers ---------- */
const side = (i, o) => { const p = at(i); return [p.x - p.tz * o, p.z + p.tx * o, p]; };
const faceRoad = (p, sd) => atan2(p.tz * sd, -p.tx * sd); // +z of a building looks at the road
const turn = (p, u, o) => [p.x + cos(p.a) * u + sin(p.a) * o, p.z - sin(p.a) * u + cos(p.a) * o];
const plain = l => l.map(p => ({...p, c: null}));
const facade = (w, h, d, from = 0) => { const g = box(w, h, d); g.translate(0, h / 2, 0); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const t = i >= 8 && i < 16; u.setXY(i, t ? .01 : u.getX(i) * Math.round((i < 8 ? d : w) / 4) / 4, t ? .01 : from + u.getY(i) * Math.round(h / 3.5) / 4); } return g; };
const gable = (w, h, d, over = .5) => { const s = new T.Shape([[-d / 2 - over, 0], [0, h], [d / 2 + over, 0], [0, h - .22]].map(p => new T.Vector2(...p))), g = new T.ExtrudeGeometry(s, {depth: w + over * 2, bevelEnabled: false}); g.translate(0, 0, -w / 2 - over); g.rotateY(PI / 2); return merge([[g, '#ffffff']]); };
const kindAt = i => { let b = 1e9, k = 0; const N = E.TN; PLACES.forEach((p, j) => { const d = abs(((i - p.i + N * 1.5) % N) - N / 2); if (d < b) { b = d; k = j; } }); return PLACES[k]; };

// Ramps need room to speed up and land, so nothing is built in that lane.
const lane = (x, z, m) => E.ramps.some(r => { const dx = x - r.x, dz = z - r.z, u = dx * r.s + dz * r.c; return u > -54 - m && u < 78 + m && abs(dx * r.c - dz * r.s) < m + 4; });

/* ---------- buildings, placed before the coins so that coins keep clear of them ---------- */
const KINDS = { // width, depth and distance from the road centre to the front wall
  shop: [12, 10, 16.5], row: [14, 8, 16], frame: [10, 9, 17], office: [16, 14, 19], glass: [15, 15, 22], house: [11, 9, 20], hall: [24, 10, 24], market: [9, 6, 14.5]};
const MIX = {city: ['office', 'shop', 'shop', 'row', 'office', 'frame'], market: ['row', 'shop', 'market', 'shop', 'row', 'frame', 'market'], suburb: ['house', 'shop', 'house', 'row', 'frame', 'house'], junction: ['row', 'house', 'frame'], hills: ['house', 'house', 'frame', 'house', 'row'], campus: ['hall', 'hall', 'house'], industry: ['office', 'row', 'hall', 'frame', 'row']};
let B, yard, plaza, decks, inYard;
const layout = ({solid, clear, free2, steep}) => {
  PLACES.forEach(p => { const q = M(p.p); p.i = near(E.track, q[0], q[1])[1]; });
  B = Object.fromEntries(Object.keys(KINDS).map(k => [k, []]));
  // The bus station takes the ground beside the start, on the far side from the grandstand.
  const s = at(8); yard = {x: s.x - s.tz * 47, z: s.z + s.tx * 47, a: faceRoad(s, 1), w: 62, d: 52};
  yard.y = max(...[[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].map(([u, o]) => land(...turn(yard, u * yard.w / 2, o * yard.d / 2)))) + .06;
  inYard = (x, z, m) => { const dx = x - yard.x, dz = z - yard.z; return abs(dx * cos(yard.a) - dz * sin(yard.a)) < yard.w / 2 + m && abs(dx * sin(yard.a) + dz * cos(yard.a)) < yard.d / 2 + m; };
  decks = flyovers(); // the pillars must stand before the houses do
  for (const d of decks) d.blocks.forEach(b => E.addSolid({x: b[0], z: b[1], r: b[2] > 1.4 ? b[2] - 1 : b[2], under: true}));
  const nearDeck = (x, z, m) => overDeck(x, z, m);
  // The statue at Circle gets its open plaza before anyone builds there.
  plaza = null; { const c = PLACES.find(p => p.n == 'KWAME NKRUMAH CIRCLE').i; for (let o = 18; o < 40 && !plaza; o++) for (const d of [0, 4, -4, 8, -8, 12, -12, 16, -16, 22, -22, 28]) for (const e of [1, -1]) { const [x, z, p] = side(c + d, e * o); if (!plaza && clear(x, z, 17) && free2(x, z, 8) && !inYard(x, z, 9) && steep(x, z) < 3 && hypot(x - E.track[0].x, z - E.track[0].z) > 44 && !nearDeck(x, z, 8) && !lane(x, z, 7)) plaza = {x, z, a: faceRoad(p, e)}; } if (plaza) solid(plaza.x, plaza.z, 6.8); }
  const put = (k, x, z, a, gap) => {
    const [w, d] = KINDS[k], q = {x, z, a}, cs = [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([u, o]) => turn(q, u * w / 2, o * d / 2)), hs = cs.map(c => land(...c));
    if (hypot(x, z) > 432 || hypot(x + 165, z - 175) < 20 /* the hilltop coins */ || plaza && hypot(x - plaza.x, z - plaza.z) < hypot(w, d) / 2 + 9 || cs.some(([a, b]) => !clear(a, b, gap) || inYard(a, b, 5) || !free2(a, b, .4) || hypot(a - E.track[0].x, b - E.track[0].z) < 42) || max(...hs) - min(...hs) > 3.2 || nearDeck(x, z, hypot(w, d) / 2 + 1) || lane(x, z, hypot(w, d) / 2)) return false;
    B[k].push({...q, y: max(...hs) - .25, n: vr() * 8 | 0, s: 1, c: pick(k == 'glass' ? ['#dfeaee', '#c9dbe2', '#e8eef0'] : k == 'hall' ? ['#f4f1e8', '#efe9da'] : ['#f0dfb8', '#e9c79a', '#cfe0d2', '#f3efe4', '#e8b7a0', '#bcd4e2', '#f0cf6c', '#d8c3dd'])});
    const r = min(w, d) / 2 - .2; for (let u = -w / 2 + r; u <= w / 2 - r + .01; u += max((w - 2 * r) / Math.ceil((w - 2 * r) / (r * 1.3) || 1), .5)) solid(...turn(q, u, 0), r);
    return true;
  };
  // Street fronts: walk along each side of the road and fit one building after another.
  for (const sd of [-1, 1]) for (let i = 6, n = 0; i < E.TN - 6;) { const kd = kindAt(i), mix = MIX[kd.kind], k = mix[(n + (vr() * 2 | 0)) % mix.length], [w, d, o] = KINDS[k], [x, z, p] = side(i, sd * (o + d / 2 + vr() * 2)); n++; i += put(k, x, z, faceRoad(p, sd), o - 3) && vr() < .86 ? Math.ceil((w + 1.2) / 3) + (kd.kind == 'campus' ? 4 : 0) : 2; }
  // The neighbourhoods behind them.
  for (let n = 0, m = 0; n < 9000 && m < 400; n++) { const x = (vr() - .5) * 850, z = (vr() - .5) * 850, [d, i] = near(E.track, x, z), kd = kindAt(i).kind; if (d < 33 || wob(x * 1.4 + 20, z * 1.4) < (kd == 'campus' ? .35 : -.45)) continue; if (put(kd == 'campus' ? 'hall' : kd == 'city' && vr() < .4 ? 'office' : vr() < .72 ? 'house' : vr() < .5 ? 'shop' : 'frame', x, z, at(i).h + (vr() < .5 ? 0 : PI / 2) + (vr() - .5) * .2, 14)) m++; }
  // The station's gate and walls, then the coaches and minibuses waiting inside.
  for (const e of [-9, 9]) solid(...turn(yard, e, yard.d / 2), .7); for (let u = 12; u < yard.w / 2; u += 2) for (const e of [-1, 1]) solid(...turn(yard, e * u, yard.d / 2), .9); for (let u = -yard.w / 2; u <= yard.w / 2; u += 3) solid(...turn(yard, u, -yard.d / 2), 1.4);
  yard.bus = []; yard.tro = [];
  const park = (l, u, o, a, len) => { const [x, z] = turn(yard, u, o); if (!free2(x, z, 1) || !clear(x, z, 12)) return; const b = {x, z, y: yard.y, a: yard.a + a}; l.push(b); for (let e = -len / 2 + 1.2; e <= len / 2 - 1.1; e += 1.9) solid(x + sin(b.a) * e, z + cos(b.a) * e, 1.2); };
  for (let i = 0; i < 9; i++) park(yard.bus, -26 + i * 5.2, -15, 0, 11.6);
  for (let i = 0; i < 11; i++) park(yard.tro, -27 + i * 4.2, 6, i & 1 ? PI : 0, 5);
};

/* ---------- interchanges: raised roads you can drive over, or under ---------- */
// A deck is a smooth line of points {x, z, y, w}. It has side rails, rests on pillars, and is solid from below where it nears the ground.
// Slip roads run from both ends down to the racing road, so a deck can be driven from one side to the other.
const across = (p, w) => max(...[-1, -.5, 0, .5, 1].map(e => land(p.x + cos(p.h) * e * w / 2, p.z - sin(p.h) * e * w / 2)));
const nearLine = (l, x, z, m) => l.some(p => abs(p.x - x) < 20 && hypot(p.x - x, p.z - z) < m + p.w / 2);
const flyovers = () => {
  const out = [], c = n => { const p = PLACES.find(q => q.n == n); return at(p.i); };
  const deck = (pts, w, name) => { const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[2], p[1])), false, 'centripetal'), n = Math.round(cv.getLength() / 4), line = cv.getSpacedPoints(n), blocks = [], pillars = [];
    line.forEach((p, i) => { const q = line[min(i + 1, n)], r = line[max(i - 1, 0)]; p.h = atan2(q.x - r.x, q.z - r.z); p.w = w; });
    line.forEach(p => p.y = max(p.y, across(p, w) + .12));
    line.forEach((p, i) => { const g = land(p.x, p.z), up = p.y - g; if (up < 5.2) { if (up > .9 && roadD(p.x, p.z) > w / 2 + 10.5) for (const e of [-1, 1]) blocks.push([p.x + cos(p.h) * e * w / 4, p.z - sin(p.h) * e * w / 4, w / 4 + .6]); } else if (i % 6 == 3) { // a pillar, moved along a little where a road or another deck is in its way
      const q = [0, 1, -1, 2, -2].map(k => line[i + k]).find(q => q && roadD(q.x, q.z) > 12 && q.y - land(q.x, q.z) >= 5.2 && !out.some(d => [d.line, ...d.slips].some(l => nearLine(l, q.x, q.z, 1.8))));
      if (q) { pillars.push({x: q.x, z: q.z, y: q.y, g: land(q.x, q.z), a: q.h}); blocks.push([q.x, q.z, 1.3]); } } });
    // Never let a deck come down onto the racing road.
    if (line.some(p => roadD(p.x, p.z) < w / 2 + 9.5 && p.y - land(p.x, p.z) < 6.4)) return false;
    if (E.ramps.some(r => line.some(p => p.y - r.y < 13 && hypot(p.x - r.x - r.s * 25, p.z - r.z - r.c * 25) < 24 + w / 2))) return false;
    if (line.some(p => inYard(p.x, p.z, w / 2 + 2))) return false;
    if (blocks.some(b => lane(b[0], b[1], b[2]))) return false;
    // Decks that cross need room for a car between them.
    if (line.some(p => out.some(d => d.line.some(q => abs(p.y - q.y) < 5.6 && hypot(p.x - q.x, p.z - q.z) < w + 1)))) return false;
    // A slip road must not run under a deck too low to pass.
    if (line.some(p => p.y - land(p.x, p.z) < 5.6 && out.some(d => d.slips.some(l => nearLine(l, p.x, p.z, w / 2 + 1))))) return false;
    // Keep the low ends off slip roads that are already there, and inside the map.
    if (blocks.some(b => out.some(d => d.slips.some(l => nearLine(l, b[0], b[1], b[2] + 2)))) || line.some(p => hypot(p.x, p.z) > 440)) return false;
    return {line, w, blocks, pillars, name}; };
  // Straight across the road at point p: up from the ground, over at height h, and down again. turn and shift place it, bend curves it.
  // If something is in the way, or an end has no way back to the road, it tries other places. The values below fit first time.
  const over = (name, place, h, turn, shift, len, bend = 0, flat = .24) => { const p = typeof place == 'string' ? c(place) : {x: -place[0], z: place[1], y: place[2], h: 0}; let best = null;
    for (const s of [0, 12, -12, 24, -24, 36, -36]) for (const t of [0, .15, -.15, .3, -.3, .45, -.45, .6, -.6, .8, -.8, 1, -1]) { const a = p.h + PI / 2 + turn + t, P = [];
      for (let k = -5; k <= 5; k++) { const u = k / 5, l = u * len + shift + s, b = bend * (1 - u * u), x = p.x + sin(a) * l + cos(a) * b, z = p.z + cos(a) * l - sin(a) * b; P.push([x, z, lerp(p.y + h, land(x, z) + .15, ss(flat, 1, abs(u)))]); }
      const d = deck(P, 12, name); if (!d) continue;
      const A = d.line[0], Z = d.line.at(-1); d.ends = [slip(A, A.h + PI, d, [...out, d]), slip(Z, Z.h, d, [...out, d])]; d.slips = d.ends.filter(Boolean); d.at = [name, h, +(turn + t).toFixed(2), shift + s];
      if (!best || d.slips.length > best.slips.length) best = d; if (best.slips.length == 2) return out.push(best); }
    if (best) out.push(best); };
  over('circle', [177, -345, 13], 8, -2.79, 0, 118, 0, .55); // one long overhead across both roads by Circle
  over('apenkwa', 'APENKWA', 8, .5, 0, 82); over('achimota', [88, -14, 21.5], 8, -2.53, 0, 80);
  // Pokuase: four levels, counting the road you drive on.
  over('pokuase', 'POKUASE INTERCHANGE', 8, -.3, 12, 100); over('pokuase', 'POKUASE INTERCHANGE', 14.5, .27, 12, 92, -14); over('pokuase', 'POKUASE INTERCHANGE', 21, .55, 0, 112, 14);
  return out;
};
// The best smooth curve from the foot of a deck to the racing road, joining it like a motorway slip road.
const slip = (foot, h, deck, all) => {
  let best = null, cost = 1e9; const dx = sin(h), dz = cos(h), low = all.flatMap(d => d.blocks);
  const ends = []; for (let i = 0; i < E.TN; i += 4) ends.push(at(i)); // where it may join: the racing road, or another slip road
  for (const d of all) for (const l of d.slips || []) l.forEach((p, k) => { if (k > 4 && k % 3 == 0 && roadD(p.x, p.z) > 16) ends.push({x: p.x, z: p.z, tx: sin(p.h), tz: cos(p.h), slip: true}); });
  for (const p of ends) { const D = hypot(p.x - foot.x, p.z - foot.z); if (D < 24 || D > 230) continue;
    for (const e of [1, -1]) for (const q of [.35, .6, 1]) for (const g of [.35, .6, 1]) { const n = Math.ceil(D * (.8 + (q + g) * .4) / 4), l = [];
      for (let k = 0; k <= n; k++) { const t = k / n, a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), f = t ** 3; l.push({x: a * foot.x + b * (foot.x + dx * D * q) + c * (p.x - p.tx * e * D * g) + f * p.x, z: a * foot.z + b * (foot.z + dz * D * q) + c * (p.z - p.tz * e * D * g) + f * p.z}); }
      let len = 0, bend = 0, bad = false, joined = 0;
      l.forEach((v, k) => { const u = l[max(k - 1, 0)], w = l[min(k + 1, n)]; v.h = atan2(w.x - u.x, w.z - u.z); v.w = lerp(deck.w, 7.6, min(1, k / 3)); if (k) { const s = hypot(v.x - u.x, v.z - u.z); len += s; bend = max(bend, abs(atan2(sin(v.h - u.h), cos(v.h - u.h))) / s); } });
      if (len + bend * 400 > cost || bend > 1 / 13) continue;
      for (let k = 1; k <= n && !bad; k++) { const v = l[k], r = roadD(v.x, v.z); if (r < 12) { joined++; if (r > roadD(l[k - 1].x, l[k - 1].z) + .5) bad = true; } else if (joined) bad = true;
        bad ||= joined > (p.slip ? 0 : 14) || hypot(v.x, v.z) > 446 || inYard(v.x, v.z, 5) || hypot(v.x - E.track[0].x, v.z - E.track[0].z) < 40 || abs(land(v.x, v.z) - land(l[k - 1].x, l[k - 1].z)) > 1.3 || low.some(b => hypot(b[0] - v.x, b[1] - v.z) < b[2] + 4.2 && hypot(b[0] - foot.x, b[1] - foot.z) > 26); }
      if (!bad) { cost = len + bend * 400; best = l; } } }
  best?.forEach((v, k) => { v.y = k ? across(v, v.w) + lerp(.12, .03, ss(13, 9, roadD(v.x, v.z))) : foot.y; });
  return best;
};
// True where a deck or slip road is, so that lamps, rails, trees, stalls and signs keep off it.
const overDeck = (x, z, m = 1.5) => !!decks && decks.some(d => [d.line, ...d.slips].some(l => nearLine(l, x, z, m)));
const buildDecks = inst => {
  const P = [], K = [], grey = C('#a6a49c'), dark = C('#4a4c4e'), side1 = C('#c9c6bb'), kerb = C('#e8e4d8'), quad = (a, b, d, e, c) => { P.push(...a, ...b, ...d, ...d, ...b, ...e); for (let i = 0; i < 6; i++) K.push(c.r, c.g, c.b); };
  for (const d of decks) {
    E.addDeck(d.line); d.slips.forEach(l => E.addDeck(l));
    // Side rails keep cars on the deck. The blocks under its low ends only stop cars that are not on it.
    d.line.forEach((p, i) => { const up = p.y - land(p.x, p.z); if (up < .3) return; const n = d.line[min(i + 1, d.line.length - 1)], l = hypot(n.x - p.x, n.z - p.z) || 4; for (const e of [-1, 1]) E.addSolid({x: p.x + cos(p.h) * e * (d.w / 2 - .3), z: p.z - sin(p.h) * e * (d.w / 2 - .3), y: p.y, low: up < 5.2 && roadD(p.x, p.z) > d.w / 2 + 10.5, r: .35, nx: -cos(p.h) * e, nz: sin(p.h) * e, l: l / 2 + .8}); });
    for (const l of d.slips) for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1], v = (p, o, h = 0) => [p.x + cos(p.h) * o, p.y + h, p.z - sin(p.h) * o], join = roadD(b.x, b.z) < 9.5;
      for (const [o0, o1, h, c] of [[-1, 1, 0, dark], ...(join ? [] : [[-.94, -.9, .02, kerb], [.9, .94, .02, kerb]])]) quad(v(b, o0 * b.w / 2, h), v(b, o1 * b.w / 2, h), v(a, o0 * a.w / 2, h), v(a, o1 * a.w / 2, h), c);
      for (const e of [-1, 1]) { const f = (p, k) => v(p, e * (p.w / 2 + k * .7), k ? -.7 : 0); e < 0 ? quad(f(b, 1), f(b, 0), f(a, 1), f(a, 0), side1) : quad(f(b, 0), f(b, 1), f(a, 0), f(a, 1), side1); } }
  }
  for (const {line, w} of decks) for (let i = 0; i < line.length - 1; i++) {
    const v = (p, o, h) => [p.x + cos(p.h) * o, p.y + h, p.z - sin(p.h) * o], a = line[i], b = line[i + 1], q = w / 2;
    const pr = [[-q, -1.1], [-q, .95], [-q + .35, .95], [-q + .35, 0], [q - .35, 0], [q - .35, .95], [q, .95], [q, -1.1], [q - 1.6, -1.5], [-q + 1.6, -1.5], [-q, -1.1]];
    for (let k = 0; k < pr.length - 1; k++) quad(v(b, ...pr[k]), v(b, ...pr[k + 1]), v(a, ...pr[k]), v(a, ...pr[k + 1]), k == 3 ? dark : k == 1 || k == 5 ? kerb : k > 6 && k < 9 ? grey : side1);
    if (i % 3 == 0) quad(v(b, -.12, .04), v(b, .12, .04), v(a, -.12, .04), v(a, .12, .04), kerb);
  }
  if (P.length) mesh(E.geo(P, null, K, new Array(P.length / 3 * 2).fill(0)), E.blockM, true);
  const all = decks.flatMap(d => d.pillars.map(p => ({...p, w: d.w}))), o = [];
  for (const p of all) { const h = p.y - p.g + 1; o.push([cyl(.85, .95, h, 14), '#b1aea4', p.x, p.g + h / 2 - 1.8, p.z], [box(p.w * .82, 1.1, 1.9), '#b9b6ac', p.x, p.y - 1.9, p.z, 0, p.a]); }
  if (o.length) mesh(merge(o), E.blockM, true);
  const lp = decks.flatMap(d => d.line.filter((p, i) => i % 9 == 4 && p.y - land(p.x, p.z) > 5).map((p, i) => ({x: p.x + cos(p.h) * (d.w / 2 - .2) * (i & 1 ? 1 : -1), z: p.z - sin(p.h) * (d.w / 2 - .2) * (i & 1 ? 1 : -1), y: p.y + .9, a: p.h + (i & 1 ? -PI / 2 : PI / 2)})));
  inst(merge([[cyl(.06, .1, 6, 7), '#8d9496', 0, 3, 0], [box(.08, .08, 1.8), '#8d9496', 0, 6, .8]]), flat, lp, false, 420); inst(merge([[box(.3, .06, .8), '#fff', 0, 5.94, 1.5]]), E.lampM, lp, false, 700);
  // Traffic on the decks.
  const cars = decks.flatMap(d => [0, 1, 2].map(k => ({d, u: (k + vr() * .6) / 3, v: (.5 + vr() * .25) * 13 / (d.line.length * 4), e: k & 1 ? 1 : -1, c: pick(['#e8b020', '#e6e4dc', '#23282d', '#7c2a26', '#c9ced2'])})));
  const m = new T.InstancedMesh(E.AUTO[1], E.carM2, cars.length); cars.forEach((q, i) => m.setColorAt(i, C(q.c))); m.frustumCulled = false; m.castShadow = true; E.world.add(m);
  E.movers.push(...cars); let last = null;
  const go = t => { const dt = clamp(t - (last ?? t), 0, .1); last = t;
    cars.forEach((q, i) => { const n = q.d.line.length - 1;
      // Wait for a car ahead.
      const s = sin(q.a || 0), c = cos(q.a || 0), wait = q.x != null && E.cars.some(o => { const dx = o.x - q.x, dz = o.z - q.z, f = dx * s + dz * c; return f > 0 && f < 13 && abs(dx * c - dz * s) < 2.4 && abs(o.y - q.y) < 2.5; });
      if (!wait) q.u = (q.u + dt * q.v) % 1;
      const u = q.e < 0 ? 1 - q.u : q.u, f = u * n, k = min(floor(f), n - 1), a = q.d.line[k], b = q.d.line[k + 1], r = f - k, x = lerp(a.x, b.x, r) - cos(a.h) * q.e * q.d.w * .22, z = lerp(a.z, b.z, r) + sin(a.h) * q.e * q.d.w * .22, y = lerp(a.y, b.y, r), v = wait ? 0 : q.v * n * 4 * q.e;
      Object.assign(q, {x, z, y, vx: sin(a.h) * v, vz: cos(a.h) * v, a: a.h + (q.e < 0 ? PI : 0)});
      tmp.position.set(x, y + .02, z); tmp.rotation.set(-atan2(b.y - a.y, 4) * q.e, q.a, 0, 'YXZ'); tmp.scale.setScalar(1); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); }); m.instanceMatrix.needsUpdate = true; };
  go(0); E.spins.push({f: go});
};

/* ---------- models ---------- */
const poly = (x, y, z) => [[cyl(.95, .95, 1.5, 14), '#1c1e20', x, y + .75, z], [cyl(.35, .9, .35, 14), '#1c1e20', x, y + 1.65, z], ...[.35, .75, 1.15].map(h => [cyl(.98, .98, .07, 14), '#2c2f32', x, y + h, z])]; // black water tank
// Coach and minibus: a side outline pushed out to width, then window pillars, roof load and trim.
const busG = () => E.autoG([[-5.8, .5], [5.75, .5], [5.85, 1.1], [5.6, 3.15], [5.3, 3.3], [-5.6, 3.3], [-5.8, 3.1]], [[5.2, 1.9], [5.05, 2.85], [-5.3, 2.85], [-5.3, 1.9]], 2.5, 11.6, .95, [
  ...[-1, 1].flatMap(e => [[box(.03, .22, 11.2), '#d9382c', e * 1.27, 1.45, 0], [box(.03, .12, 11.2), '#f2b90c', e * 1.27, 1.2, 0], ...[3.7, 2.2, .7, -.8, -2.3, -3.8].map(z => [box(.03, 1, .11), '#ffffff', e * 1.285, 2.37, z]), [box(.03, .03, 10.4), '#4a4f52', e * 1.27, .85, 0], [cyl(.5, .5, .3, 14), '#17191a', e * 1.13, .5, 3.6, 0, 0, PI / 2], [cyl(.5, .5, .3, 14), '#17191a', e * 1.13, .5, -3.6, 0, 0, PI / 2], [cyl(.28, .28, .33, 10), '#8c9194', e * 1.13, .5, 3.6, 0, 0, PI / 2], [cyl(.28, .28, .33, 10), '#8c9194', e * 1.13, .5, -3.6, 0, 0, PI / 2]]), [box(1.9, .24, 3), '#dcdcd6', 0, 3.42, -1], [box(1.7, .3, .04), '#e8b020', 0, 3.1, 5.72]]);
const troG = () => E.autoG([[-2.45, .42], [2.55, .42], [2.6, .95], [2.3, 1.2], [1.62, 2.1], [1.35, 2.2], [-2.3, 2.22], [-2.45, 1.9]], [[1.95, 1.32], [1.45, 2], [-2.15, 2], [-2.15, 1.32]], 1.9, 5, .8, [
  ...[-1, 1].flatMap(e => [[box(.03, .16, 4.7), '#f2b90c', e * .965, 1.12, 0], ...[.95, .05, -1.05].map(z => [box(.03, .72, .09), '#ffffff', e * .985, 1.66, z]), [box(.02, .04, 1.9), '#6d7274', e * .97, 1.24, -1], [box(.03, .05, .16), '#1a1d1f', e * .97, 1, .82], [cyl(.012, .012, 3.1, 5), '#33383b', e * .78, 2.46, -.45, PI / 2]]), ...[-1.9, -.9, .1, 1].map(z => [cyl(.012, .012, 1.56, 5), '#33383b', 0, 2.46, z, 0, 0, PI / 2]), ...[-1.9, 1].flatMap(z => [-.78, .78].map(x => [cyl(.012, .012, .22, 5), '#33383b', x, 2.36, z])),
  [E.lumpy(1.05, .42, 1.2, .16), '#6b5a45', -.15, 2.42, -1.1], [E.lumpy(.8, .4, .8, .14), '#41564a', .3, 2.42, .1], [box(.7, .22, .5), '#8a4a34', -.35, 2.57, .55]]);
// Simple block figures, used only when people.js is missing.
const personG = (load, skirt) => merge([[box(.34, .52, .22), '#ffffff', 0, 1.18, 0], skirt ? [cyl(.17, .3, .82, 9), '#e8d0a0', 0, .52, 0] : [box(.3, .84, .2), '#4a4f5a', 0, .46, 0], [ico(.13, 1), '#5a3a28', 0, 1.6, 0], ...[-1, 1].map(e => [box(.09, .52, .1), '#6a4630', e * .23, load && e > 0 ? 1.62 : 1.14, 0, 0, 0, load && e > 0 ? -.2 : e * .1]), ...(load ? [[cyl(.36, .24, .2, 12), '#c9ccc8', 0, 1.86, 0], [ico(.13, 0), '#d8553c', -.1, 2, .05], [ico(.13, 0), '#e8b020', .12, 2, -.05], [ico(.12, 0), '#4c8a3a', .02, 2.04, .13]] : [])]);

/* ---------- everything else, placed after the coins ---------- */
const build = k => {
  const {solid, inst, ok, soft, lie, roadway, steep} = k, L = E.L, view = L.view, faces = [], backs = []; // sign faces are joined into one mesh
  L.signs ??= [];
  buildDecks(inst);
  const by = n => PLACES.find(p => p.n == n), mid = n => { const p = at(by(n).i); return {x: p.x, z: p.z, y: p.y, a: p.h}; };
  L.decks = decks.map(d => d.name); view.station = {...yard}; view.circle = mid('KWAME NKRUMAH CIRCLE'); view.pokuase = mid('POKUASE INTERCHANGE'); view.apenkwa = mid('APENKWA'); view.campus = B.hall[0]; view.achimota = mid('ACHIMOTA'); view.lapaz = mid('LAPAZ'); view.shops = B.shop[2]; view.market = mid('ABEKA');
  const glow = (p, o, c, w = .2) => { const [x, z] = turn(p, 0, o - 8); L.signs.push({x, z, a: p.a, c, w}); };
  const board = (l, k, u, o, y) => l.forEach(p => { const [x, z] = turn(p, u, o + .1), [q, r] = turn(p, u, o); faces.push([sign('s' + p.n, 6.4 * k, k), '#fff', x, p.y + y, z, 0, p.a]); backs.push({x: q, z: r, y: p.y + y, a: p.a, s: k}); });

  // Shops with flats above.
  inst(facade(12, 10.5, 10), E.towerMs[1], B.shop);
  inst(merge([[box(12.7, .3, 13), '#a99f8e', 0, .12, 1.4], [box(12.5, .5, 10.5), '#e9e2d2', 0, 10.7, 0], ...[4, 7.4].flatMap(y => [[box(12, .16, 1.5), '#d9d2c2', 0, y, 5.7], [box(12, .07, .07), '#e9e2d2', 0, y + 1, 6.4], ...[...Array(13)].map((_, i) => [box(.06, .95, .06), '#e9e2d2', -5.9 + i * .98, y + .5, 6.4])]), ...[-4, 0, 4].flatMap((x, i) => [[box(3.4, 2.7, .12), ['#2f6f8f', '#8a8f92', '#a3522f'][i], x, 1.55, 5.03], ...[.7, 1.3, 1.9, 2.5].map(y => [box(3.4, .04, .16), '#2b2f31', x, y, 5.05])]), [box(12.2, .1, 2.6), '#b9bdbd', 0, 3.25, 6.2, .1], ...poly(-3.5, 10.9, -2), ...poly(-1.2, 10.9, -2.4), [cyl(.7, .1, .25, 12), '#d8dadb', 4, 11.6, 1, .9], [cyl(.04, .04, 1, 5), '#777', 4, 11.2, .8]]), flat, plain(B.shop));
  board(B.shop, 1.25, 0, 5.2, 3.75); B.shop.forEach((p, i) => i % 2 || glow(p, 5, pick(['#ffd9a0', '#7affc8', '#ffb070'])));
  // Rows of single-storey stores under one metal roof.
  inst(merge([[box(14, 3.8, 8), '#ffffff', 0, 1.8, 0], [box(14.4, .3, 10.5), '#a99f8e', 0, .1, 1]]), E.wallM, B.row);
  inst(gable(14, 1.7, 8, .7).translate(0, 3.7, 0), flat, B.row.map((p, i) => ({...p, c: ['#8a4a30', '#5d7f9a', '#a3683c', '#9aa0a2', '#7c3a2c'][i % 5]})));
  inst(merge([...[-4.6, 0, 4.6].flatMap((x, i) => [[box(3.2, 2.5, .1), ['#1f6b4a', '#c98a1c', '#274f8a'][i], x, 1.45, 4.03], [box(1.5, 2.4, .14), '#14181a', x + .7, 1.4, 4.04]]), [box(14.2, .08, 2.2), '#8f9698', 0, 3, 5, .16], ...[-6.8, -2.3, 2.3, 6.8].map(x => [cyl(.05, .05, 2.8, 6), '#6b4a34', x, 1.5, 6])]), flat, plain(B.row));
  board(B.row, 1, -3.4, 4.12, 3.4); B.row.forEach((p, i) => i % 3 || glow(p, 4, '#ffcf90'));
  // Unfinished frames: columns, slabs and bare rods waiting for the next floor.
  inst(merge([...[0, 3.3, 6.6].map(y => [box(10, .28, 9), '#b3a68e', 0, y + .1, 0]), ...[-4.6, 0, 4.6].flatMap(x => [-4.1, 4.1].flatMap(z => [[box(.36, 7.9, .36), '#a9a499', x, 3.9, z], ...[-.1, .1].map(e => [cyl(.02, .02, 1.3, 4), '#8a4a30', x + e, 8.4, z])])), [box(4.2, 3.1, .2), '#a58d78', -2.4, 1.75, 4.1], [box(.2, 3.1, 8), '#a58d78', -4.6, 1.75, 0], [box(3.9, 1.6, .2), '#a58d78', 2.4, 4.3, -4.1], ...[...Array(4)].map((_, i) => [box(1.1, .22, .5), '#8f8a80', 3.2 + (i & 1) * .2, .4 + i * .22, 2.6])]), E.blockM, plain(B.frame));
  // Offices and glass towers.
  inst(facade(16, 24.5, 14), E.towerMs[2], B.office); inst(merge([[box(16.6, .6, 14.6), '#d8d4c8', 0, 24.8, 0], [box(17, .4, 17), '#b5b0a4', 0, .12, 1], [box(7, .3, 3.4), '#d8d4c8', 0, 3.7, 8.2], [cyl(.16, .16, 3.6, 8), '#d8d4c8', -3, 1.9, 9.5], [cyl(.16, .16, 3.6, 8), '#d8d4c8', 3, 1.9, 9.5], [box(5, 2.4, 4), '#9da09c', -3, 26.2, -2], ...poly(4, 25.1, -3)]), flat, plain(B.office));
  inst(facade(15, 35, 15), E.towerMs[3], B.glass); inst(merge([[box(15.6, .7, 15.6), '#e4e8e8', 0, 35.2, 0], [box(19, .4, 19), '#bdb9ae', 0, .12, 1], [box(9, .3, 4), '#e4e8e8', 0, 4, 9], ...[-1, 1].map(e => [box(.7, 35, .7), '#e4e8e8', e * 7.6, 17.5, 7.6]), [box(6, 3, 6), '#8e9290', 0, 37, 0]]), flat, plain(B.glass));
  // Family houses behind block walls.
  inst(merge([[box(11, 3.7, 9), '#ffffff', 0, 1.8, 0], [box(3.4, .2, 2.2), '#ffffff', 0, 3, 5.4], ...[-1.5, 1.5].map(x => [cyl(.13, .13, 3, 8), '#ffffff', x, 1.5, 6.3])]), E.wallM, B.house);
  inst(merge([[new T.ConeGeometry(8.6, 2.5, 4, 1).rotateY(PI / 4).scale(1.03, 1, .87), '#ffffff', 0, 4.85, 0]]), flat, B.house.map((p, i) => ({...p, c: ['#8a3f2c', '#9aa0a2', '#9c5f38', '#4f7490', '#6f7a58', '#a8492f'][i % 6]})), true, 1e9);
  inst(merge([...[-1, 1].flatMap(e => [[box(1.5, 1.4, .1), '#1a2226', e * 3.4, 2, 4.52], [box(1.7, .1, .16), '#efe9da', e * 3.4, 1.24, 4.55], ...[-.45, 0, .45].map(x => [box(.05, 1.4, .08), '#d8d2c4', e * 3.4 + x, 2, 4.58])]), [box(1.1, 2.3, .1), '#5d3a26', 0, 1.25, 4.52], ...poly(6.4, .1, -2), [box(4.6, 1.9, .2), '#cdb894', -3.4, .8, 7.6], [box(3, 1.9, .2), '#cdb894', 4.2, .8, 7.6], [box(1.9, 2, .1), '#2f5d4a', 1.2, .9, 7.6], [box(.2, 1.9, 6), '#cdb894', -5.7, .8, 4.6]]), flat, plain(B.house), true, 420);
  // White halls with red tile roofs, as at Achimota.
  inst(facade(24, 7, 10, .5), E.towerMs[0], B.hall.map(p => ({...p, c: '#fbf8ef'}))); inst(gable(24, 3.6, 10, .9).translate(0, 7, 0), E.tileM, B.hall.map(p => ({...p, c: '#b0533a'}))); inst(merge([[box(26, .4, 13), '#c9c2b2', 0, .1, 1], ...[...Array(9)].map((_, i) => [box(.5, 6.9, .5), '#f4f0e4', -11.5 + i * 2.87, 3.5, 6.8]), [box(24, .35, 2.4), '#f4f0e4', 0, 7, 5.9]]), flat, plain(B.hall));
  // Open market sheds.
  inst(merge([...[-1, 1].flatMap(x => [-1, 1].map(z => [cyl(.08, .08, 2.9, 6), '#6b4a34', x * 4.2, 1.4, z * 2.7])), [box(9.4, .08, 3.6), '#8f9698', 0, 3.1, -1.6, -.18], [box(9.4, .08, 3.6), '#a3683c', 0, 3.1, 1.6, .18], ...[-3, 0, 3].flatMap((x, i) => [[box(2.5, .85, 1.2), '#8a6a44', x, .5, 1.4], ...[-.8, -.27, .27, .8].map((q, j) => [ico(.24, 1), ['#d8402c', '#e8a020', '#4c8a3a', '#e6d04a', '#8a3a6a'][(i * 2 + j) % 5], x + q, 1.05, 1.4]), [box(2.3, .8, 1), '#7a5a3a', x, .5, -1.3]])]), flat, plain(B.market), true, 420);

  // Neoplan Station: tarmac, coaches, minibuses, shelters and the sign over the gate.
  { const y = yard, add = (g, m, c = true) => { const o = mesh(g, m, c, y.x, y.y, y.z); o.rotation.y = y.a; return o; };
    add(merge([[box(y.w, .5, y.d), '#5f5c57', 0, -.22, 0], ...[...Array(10)].map((_, i) => [box(.14, .02, 12), '#d8d2c0', -28.6 + i * 5.2, .05, -15])]), E.blockM, false);
    inst(busG(), E.carM2, y.bus.map((p, i) => ({...p, c: ['#f4f2ea', '#3f86b8', '#f0c93c', '#d8e4e8', '#4c9a6a'][i % 5]}))); inst(troG(), E.carM2, y.tro.map((p, i) => ({...p, c: ['#e6e4dc', '#c9d4d8', '#e8c25a', '#8fb0c0', '#d8b0a0'][i % 5]}))); E.parkShade(inst, y.tro, 2.7, 5.8); E.parkShade(inst, y.bus, 3.4, 12.6);
    const s = y.w / 2, sh = []; for (const [u, o] of [[-14, -4.5], [12, -4.5]]) { sh.push([box(20, .16, 4.2), '#b0533a', u, 3.6, o, .07]); for (const e of [-9, -3, 3, 9]) { sh.push([cyl(.09, .09, 3.6, 8), '#d8d2c0', u + e, 1.8, o]); sh.push([box(2.6, .12, .6), '#8a6a44', u + e * .8, .5, o + .9]); } }
    sh.push([box(.7, 7, .7), '#e9e2d2', -9, 3.4, y.d / 2], [box(.7, 7, .7), '#e9e2d2', 9, 3.4, y.d / 2], [box(18.8, 2.7, .5), '#0c3f7a', 0, 7.2, y.d / 2]);
    for (const e of [-1, 1]) sh.push([box(s - 10, 1.1, .3), '#cdb894', e * (s / 2 + 5), .5, y.d / 2]); sh.push([box(y.w, 2, .3), '#cdb894', 0, .9, -y.d / 2]);
    add(merge(sh), flat); add(merge([[sign('station', 17.6, 2.2), '#fff', 0, 7.2, y.d / 2 + .28]]), signM);
    for (let u = -2; u <= 2; u++) for (const o of [-16, 0, 16]) { const [x, z] = turn(y, u * 12, o); L.signs.push({x, z, a: y.a, c: '#ffd9a0', w: .3}); } }

  // The statue at Circle: a plinth, a ring of fountains and a robed figure with one arm raised.
  { if (plaza) { const {x, z} = plaza, y = land(x, z), m = mesh(merge([[cyl(7, 7.3, .7, 30), '#d8d0be', 0, .2, 0], [cyl(6.3, 6.3, .1, 30), '#3f8f9a', 0, .56, 0], [cyl(2.6, 3, 1.6, 20), '#cfc6b2', 0, 1.1, 0], [box(2.2, 3, 2.2), '#8d8478', 0, 3.2, 0], [cyl(.42, .72, 2.4, 12), '#8a6a34', 0, 5.8, 0], [box(1, .9, .55), '#8a6a34', 0, 7.1, 0], [ico(.3, 2), '#7a5a2c', 0, 7.95, 0], [cyl(.12, .13, 1.3, 8), '#7a5a2c', .62, 7.9, .3, .5, 0, -.35], [cyl(.12, .13, 1.1, 8), '#7a5a2c', -.6, 6.8, .1, 0, 0, -.2], ...[...Array(8)].map((_, i) => [cyl(.03, .16, 1.7, 6), '#cfe6ea', cos(i * PI / 4) * 4.6, 1.3, sin(i * PI / 4) * 4.6])]), flat, true, x, y, z); m.rotation.y = plaza.a; view.statue = {x, z, y: y + 2, a: m.rotation.y}; L.signs.push({x, z: z - 11, a: 0, c: '#ffe9c4', w: .5}); } }
  // Achimota: a clock tower among the school's white halls.
  const tower = (name, r, parts, lit, key) => { const i = by(name).i; for (let o = 26; o < 90; o += 3) for (const e of [1, -1]) for (let d = -30; d <= 30; d += 6) { const [x, z, p] = side(i + d, e * o); if (!ok(x, z, r, 14) || steep(x, z) > 4) continue; const y = land(x, z) - .2, a = faceRoad(p, e), m = mesh(merge(parts), flat, true, x, y, z), l = mesh(merge(lit), E.winM, false, x, y, z); m.rotation.y = l.rotation.y = a; solid(x, z, r - .6); view[key] = {x, z, y: y + 6, a}; return; } };
  tower('ACHIMOTA', 4.4, [[box(7, 17, 7), '#fbf8ef', 0, 8.4, 0], [box(7.6, .5, 7.6), '#e4ddca', 0, 17, 0], [box(5, 4.4, 5), '#fbf8ef', 0, 19.4, 0], [new T.ConeGeometry(4.4, 3.4, 4).rotateY(PI / 4), '#b0533a', 0, 23.3, 0], ...[0, 1, 2, 3].map(i => [cyl(1.3, 1.3, .1, 20), '#efe9da', sin(i * PI / 2) * 2.55, 19.6, cos(i * PI / 2) * 2.55, i & 1 ? 0 : PI / 2, 0, i & 1 ? PI / 2 : 0])], [[box(1.4, 3, .1), '#fff', 0, 10, 3.5], [box(1.4, 3, .1), '#fff', 0, 5, 3.5]], 'clock');

  // Footbridges with stairs: people cross the N6 on these.
  { const want = ['CAPRICE', 'TAIFA JUNCTION', 'OFANKOR BARRIER', 'LAPAZ', 'DOME'], fb = []; for (const n of want) for (let d = 4; d < 60; d++) { const i = by(n).i + d, p = at(i), A = side(i, 13), Z = side(i, -13), feet = [-13, 13].flatMap(u => [4, 7.2].map(o => turn({x: p.x, z: p.z, a: p.h}, u, o))); if (abs(p.k) > .006 || !feet.every(q => ok(q[0], q[1], 1.1, 10.6)) || ![A, Z].every(q => ok(q[0], q[1], 1.4, 11.4) && abs(land(q[0], q[1]) - p.y) < 1.6) || decks.some(q => q.line.some(r => hypot(r.x - p.x, r.z - p.z) < 26))) continue; fb.push({x: p.x, z: p.z, y: p.y, a: p.h}); for (const q of [A, Z, ...feet]) solid(q[0], q[1], 1.1); view.footbridge ??= fb[0]; break; }
    inst(merge([[box(28, .35, 2.2), '#c9c4b6', 0, 6.5, 0], ...[-1, 1].flatMap(e => [[box(28, .08, .08), '#2f7f5a', 0, 7.75, e * 1.05], [box(28, .08, .08), '#2f7f5a', 0, 7.2, e * 1.05], [box(28, .1, .14), '#f2b90c', 0, 6.72, e * 1.1]]), ...[...Array(15)].flatMap((_, i) => [-1, 1].map(e => [box(.07, 1.2, .07), '#2f7f5a', -14 + i * 2, 7.2, e * 1.05])), ...[-13, 13].flatMap(x => [[box(1, 6.6, 1.4), '#b3aea2', x, 3.1, 0], [box(1.8, .28, 9.4), '#c9c4b6', x, 3.3, 4.6, .76], ...[-.87, .87].flatMap(e => [[box(.07, .08, 9.4), '#2f7f5a', x + e, 4.55, 4.7, .76], ...[0, 1, 2, 3, 4].map(i => [box(.06, 1.1, .06), '#2f7f5a', x + e, 6.5 - i * 1.42, 1.9 + i * 1.5])]), ...[...Array(14)].map((_, i) => [box(1.7, .1, .34), '#a9a498', x, 6.35 - i * .46, 1.4 + i * .485])])]), flat, fb); }
  // Place name boards, each at its own place on the road.
  const boards = []; PLACES.forEach((q, n) => { for (let d = 0; d < 26; d++) { const [x, z, p] = side(q.i - 10 + d, -11.8); if (!ok(x, z, .4, 9.6)) continue; const b = {x, z, y: land(x, z), a: p.h + PI}, [u, v] = turn(b, 0, .07); faces.push([sign('p' + n, 4.4, 1.1), '#fff', u, b.y + 2.9, v, 0, b.a]); boards.push(b); solid(x, z, .4); q.board = 1; break; } });
  // A blue sign where each slip road leaves the racing road.
  const ups = []; for (const d of decks) for (const l of d.slips) { const j = l.findLastIndex(p => roadD(p.x, p.z) > 15); if (j < 1) continue; const p = l[j]; for (const e of [1, -1]) { const x = p.x + cos(p.h) * e * 6, z = p.z - sin(p.h) * e * 6; if (roadD(x, z) < 10 || !k.free2(x, z, .6)) continue; const b = {x, z, y: land(x, z), a: p.h}, [u, v] = turn(b, 0, .07); faces.push([sign('overhead', 4.4, .83), '#fff', u, b.y + 2.9, v, 0, b.a]); boards.push(b); solid(x, z, .3); ups.push(b); break; } }
  view.overhead = ups[0]; L.over = decks; L.flyovers = decks.flatMap(d => [d.line, ...d.slips]);
  inst(merge([[box(4.6, 1.3, .1), '#8d9294', 0, 2.9, 0], [cyl(.06, .06, 3, 6), '#8d9294', -1.7, 1.4, -.03], [cyl(.06, .06, 3, 6), '#8d9294', 1.7, 1.4, -.03]]), flat, boards, false, 420);
  inst(merge([[box(6.5, 1.1, .12), '#2b2f31', 0, 0, 0]]), flat, backs, false, 300);

  // Street trade: painted kiosks, food stalls under umbrellas, and people.
  const kio = [], umb = [[], [], []], men = [], women = [], load = [], goat = [], busy = i => ({market: 1, city: .85, junction: .5, suburb: .45, hills: .25, campus: .2, industry: .4})[kindAt(i).kind];
  roadway(5, 12.4, 16, ({x, z, a, j}) => { if (vr() > busy(j) || kio.length > 46 || !ok(x, z, 1.8, 10.4) || steep(x, z) > 1.8) return false; const p = {x, z, y: land(x, z), a, n: vr() * 8 | 0, c: pick(['#f2b90c', '#d8382c', '#2f7fa8', '#2f8a5a', '#e07a2c'])}; kio.push(p); solid(x, z, 1.7); if (kio.length % 2) glow(p, 3, '#ffd9a0', .22); }, 2);
  inst(merge([[box(3.6, 2.5, 2.3), '#ffffff', 0, 1.35, 0], [box(3.8, .14, 2.5), '#c9ccc8', 0, 2.65, 0]]), flat, kio, true, 380); inst(merge([[box(2.7, 1.1, .1), '#14181a', 0, 1.65, 1.16], [box(2.8, .08, 1), '#e6e4dc', 0, 2.4, 1.6, .5], [box(2.8, .1, .5), '#8a6a44', 0, 1.06, 1.35], ...[-.9, -.3, .3, .9].map((x, i) => [box(.3, .3, .2), ['#e8b020', '#d8402c', '#3f86b8', '#4c8a3a'][i], x, 1.28, 1.3])]), flat, plain(kio), true, 220);
  kio.forEach(p => { const [x, z] = turn(p, 0, 1.21); faces.push([sign('s' + p.n, 3.3, .5), '#fff', x, p.y + 2.42, z, 0, p.a]); });
  mesh(merge(faces), signM);
  roadway(3, 11.8, 16.5, ({x, z, a, j}) => { if (vr() > busy(j) || umb.flat().length > 90 || !ok(x, z, 1.5, 10.2) || steep(x, z) > 1.8) return false; umb[vr() * 3 | 0].push({x, z, y: land(x, z), a, s: .9 + vr() * .2}); solid(x, z, .9); const q = turn({x, z, a}, .5, -1.1); women.push(lie(...q, {a, s: .94 + vr() * .1, c: pick(['#d8553c', '#e8b020', '#3f86b8', '#7a3a8a', '#4c9a6a'])})); }, 2);
  umb.forEach((l, n) => inst(merge([[cyl(.035, .035, 2.4, 6), '#d8d2c0', 0, 1.2, 0], ...[...Array(8)].map((_, i) => [new T.ConeGeometry(1.5, .5, 1, 1, true, i * PI / 4, PI / 4), i & 1 ? '#f4efe0' : ['#f2b90c', '#d8382c', '#2f7fa8'][n], 0, 2.4, 0]), [box(1.7, .08, .9), '#a47c52', 0, .8, .2], ...[-.75, .75].map(x => [box(.08, .8, .8), '#8a6a44', x, .4, .2]), ...[...Array(6)].map((_, i) => [ico(.16, 1), [['#e8a020', '#d8402c'], ['#7fb04a', '#e6d04a'], ['#d8402c', '#7fb04a']][n][i & 1], -.6 + (i % 3) * .55, .98, .05 + (i > 2) * .32])]), E.sailM, l, true, 260));
  const stalls = umb.flat(); inst(ico(.09, 1), E.bulbM, stalls.map(p => ({...p, y: p.y + 2.05})), false, 300); stalls.forEach((p, i) => i % 2 || L.signs.push({x: p.x + sin(p.a) * -9, z: p.z + cos(p.a) * -9, a: p.a, c: '#ffc27a', w: .34})); // market bulbs at night
  roadway(1.5, 10.9, 15.8, ({x, z, a, j}) => { if (vr() > busy(j) || men.length + load.length > 300 || !soft(x, z, .4, 10.4)) return false; (vr() < .55 ? men : vr() < .55 ? load : women).push(lie(x, z, {a: a + (vr() - .5) * 3, s: .92 + vr() * .16, c: pick(['#e6e4dc', '#d8553c', '#2f5f86', '#e8b020', '#23282d', '#4c9a6a', '#c86a9a'])})); }, 2);
  for (let i = 0; i < 46; i++) { const [x, z] = turn(yard, (vr() - .5) * 56, vr() * 44 - 21); if (soft(x, z, .5, 11)) (i % 3 ? men : load).push({x, z, y: yard.y, a: vr() * 6.28, s: .94 + vr() * .12, c: pick(['#e6e4dc', '#d8553c', '#2f5f86', '#e8b020', '#4c9a6a'])}); }
  if (E.folk) E.folk(inst, {man: men.filter((_, i) => i % 2), walk: men.filter((_, i) => !(i % 2)), woman: women.filter((_, i) => i % 3), lady: women.filter((_, i) => !(i % 3)), load}, 0);
  else { inst(personG(0, 0), flat, men, true, 190); inst(personG(0, 1), flat, women, true, 190); inst(personG(1, 1), flat, load, true, 190); }
  roadway(40, 14, 24, ({x, z, j}) => { if (busy(j) > .6 || !soft(x, z, .6, 11)) return false; for (let i = 0; i < 3; i++) goat.push(lie(x + vr() * 4 - 2, z + vr() * 4 - 2, {s: .8 + vr() * .3, c: pick(['#f0e8d8', '#8a5a3a', '#3a332c'])})); });
  inst(merge([[box(.3, .34, .78), '#ffffff', 0, .56, 0], [box(.18, .2, .3), '#ffffff', 0, .8, .5], ...[-1, 1].flatMap(x => [-1, 1].map(z => [box(.07, .42, .07), '#d8d0c0', x * .1, .2, z * .28])), ...[-1, 1].map(x => [cyl(.01, .03, .18, 5), '#4a4038', x * .05, .96, .44, -.5])]), flat, goat, true, 150);

  // Taxis with yellow wings, minibuses at stops, and handcarts.
  const body = [[-2.2, .35], [2.2, .35], [2.2, .72], [1.25, .86], [.6, 1.38], [-1, 1.42], [-1.65, .95], [-2.2, .9]], glass = [[1.08, .92], [.52, 1.32], [-.95, 1.35], [-1.45, .95]], wing = '#f0a010';
  const taxiG = E.autoG(body, glass, 1.78, 4.4, .62, [...[-1, 1].flatMap(e => [[box(.08, .5, 1.05), wing, e * .9, .62, 1.62], [box(.08, .5, .95), wing, e * .9, .66, -1.68]]), [box(.6, .18, .26), '#fff6d0', 0, 1.56, -.2]]), taxi = [], tro = [];
  roadway(6, 11, 13.4, ({x, z, p, sd, j}) => { if (vr() > busy(j) + .25 || taxi.length + tro.length > 44 || !ok(x, z, 1.3, 10.2)) return false; const a = p.h + (sd > 0 ? PI : 0) + (vr() - .5) * .08; (vr() < .5 ? taxi : tro).push({x, z, y: land(x, z) + .02, a, c: null}); for (const e of [-1.2, 1.2]) solid(x + sin(a) * e, z + cos(a) * e, 1.05); }, 2);
  inst(taxiG, E.carM2, taxi.map((p, i) => ({...p, c: ['#ffffff', '#c8d4da', '#d8b0a0', '#b8c8b0'][i % 4]})), true, 320); inst(troG(), E.carM2, tro.map((p, i) => ({...p, c: ['#e6e4dc', '#e8c25a', '#a8c0cc', '#d8a090'][i % 4]})), true, 320); E.parkShade(inst, [...taxi, ...tro], 2.6, 5.6);

  // Open concrete drains beside the built-up road, bridged at corners and ramps.
  { const runs = [], good = (i, sd) => { const [x, z] = side(i, sd * 9.05), [u, v] = side(i, sd * 15); return roadD(x, z) > 8.9 && !overDeck(x, z) && k.clear(u, v, 11) && !['campus', 'hills'].includes(kindAt(i).kind) && abs(at(i).k) < .012 && floor(i / 9) % 7; }; for (const sd of [-1, 1]) { let a = -1; for (let i = 0; i <= E.TN; i++) { const g = i < E.TN && good(i, sd); if (g && a < 0) a = i; if (!g && a >= 0) { if (i - a > 4) runs.push({a, b: i - 1, sd}); a = -1; } } }
    const lip = C('#b9b4a8'), wall = C('#7d786c'), mud = C('#2f2c26'); E.strips(runs, [[-.12, .04], [-.12, .2], [.1, .2], [.1, .07], [.62, .07], [.62, .2], [.84, .2], [.84, .04]], (i, n) => n == 3 ? mud : n == 2 || n == 4 ? wall : lip, E.blockM, 9.15); }
  // Power poles with transformers and tangled wires.
  { const ps = []; for (let i = 4; i < E.TN; i += 13) { const [x, z, p] = side(i, 11.9); ps.push(k.clear(x, z, 10.6) && ok(x, z, .4, 10) ? {x, z, y: land(x, z) - .2, a: p.h + PI / 2, r: (vr() - .5) * .06, i} : null); } const l = ps.filter(Boolean); l.forEach(p => solid(p.x, p.z, .3));
    inst(merge([[cyl(.12, .19, 9, 8), '#5d4a38', 0, 4.4, 0], [box(.13, .14, 2.3), '#6b5a48', 0, 8.3, 0], [box(.1, .1, 1.5), '#6b5a48', 0, 7.5, 0], ...[-1, -.35, .35, 1].map(z => [cyl(.05, .06, .2, 6), '#c9d4d0', 0, 8.48, z])]), flat, l, true, 420); inst(merge([[cyl(.42, .42, 1.1, 14), '#7f8688', .55, 6.4, 0], [box(.9, .1, .1), '#3b4245', .3, 6.9, 0]]), flat, l.filter((_, i) => i % 4 == 1), false, 260);
    const run = []; ps.forEach((p, i) => { const q = ps[(i + 1) % ps.length]; if (!p || !q) return; for (const [e, h, s] of [[-1, 8.4, .9], [-.35, 8.4, 1.05], [1, 8.4, 1], [.5, 7.5, 1.5]]) { const f = u => [u.x + sin(u.a) * e, u.y + h, u.z + cos(u.a) * e]; run.push([f(p), f(q), s]); } }); E.wires(run); }
  E.plumes(kio.filter((_, i) => i % 6 == 0).map(p => { const [x, z] = turn(p, 2.8, 0); return {x, z, y: p.y + .8, s: .35}; }));
  E.birds(inst, 16, 26, '#2a2622', i => [cos(i * 2.4) * 180, sin(i * 2.4) * 200]);
};

/* ---------- the entry, in the same form as the other maps ---------- */
return {
  d: 'Accra: Neoplan to Pokuase, back down the N6', key: 'ghana.n6.', peak: M([165, 175, 0]), top: 62, dust: '#b0693f', arch: [],
  seed: 27, soil: 1, inland: 10, hills: 150, grass: .3, bush: 330, apron: 40, flame: 9, wind: .7, wet: {Day: 0, Sunset: .08, Night: .4}, kerb: ['#e4e0d4', '#1d1f20'], road: {rs: [0, .55], dirt: '#a0603a'},
  mood: {
    Day: {top: ['#2f74ba', .9], hor: ['#dccfb6', 1.03], sun: '#fff0d2', si: 4.7, gc: ['#9c6a44', .6], air: [.0013, .017, .4], drift: .1, shade: .45},
    Sunset: {top: ['#4a4f8c', .8], hor: ['#ee9a5c', 1], gc: ['#8a4c34', .55], air: [.0016, .018, .65], drift: .12},
    Night: {hor: ['#2c3048', .38], air: [.0019, .03, .12], glow: 3.6}},
  col: {sand: '#b98a5c', wet: '#7a5a3c', g1: '#a39258', g2: '#84804a', rock: '#8a7460', dirt: '#ab6a42', edge: '#9c5f3c', tuft: '#a8a04e'},
  pts: ROAD.map(M), spur: N1.map(M),
  land(x, z) { const e = -x, n = z, g = (a, b, h, w) => h * Math.exp(-(((e - a) ** 2 + (n - b) ** 2) / w ** 2)); return 13 + wob(x, z) * 2.6 + 17 * ss(-120, 260, n) + g(165, 175, 30, 60) + g(150, 330, 26, 60); }, // flat by the sea, hilly to the north
  blend: () => [13, 58],
  plant: (x, z, y, q) => { const forest = hypot(-x - 225, z + 50) < 66; return inYard(x, z, 4) ? 0 : q < (forest ? .8 : wob(x * 1.6 + 40, z * 1.6) > .1 ? .3 : .1) ? 'tree' : q > .955 ? 'palm' : q > .94 ? 'rock' : 0; }, // Achimota Forest, east of the N6
  layout, build, over: overDeck,
  signs({ads, gan, limit, inst}) {
    signT = new T.CanvasTexture(E.paint2d(1024, 2048, paint)); signT.colorSpace = T.SRGBColorSpace; signT.anisotropy = 8;
    signM = new T.MeshStandardMaterial({map: signT, vertexColors: true, emissiveMap: signT, emissive: '#ffffff', emissiveIntensity: 0, roughness: .55}); own = [signT, signM];
    ads.forEach((l, i) => { inst(merge([[sign('ad' + i, 9, 4.5), '#fff', 0, 6.6, .22], [sign('ad' + (i + 1) % 4, 9, 4.5), '#fff', 0, 6.6, -.22, 0, PI]]), signM, l, false); inst(merge([[box(9.4, 4.9, .36), '#2b3033', 0, 6.6, 0], [box(.4, 4.6, .4), '#5b6266', -2.6, 2.1, 0], [box(.4, 4.6, .4), '#5b6266', 2.6, 2.1, 0]]), flat, l); });
    inst(merge([[sign('limit', 1.15, 1.15), '#fff', 0, 2.45, .05], [box(1.2, 1.2, .05), '#6f7679', 0, 2.45, 0], [cyl(.045, .045, 2.9, 8), '#7d8487', 0, 1.3, -.06]]), signM, limit, true, 300);
    gan.forEach(p => { const i = near(E.track, p.x, p.z)[1], b = n => PLACES[n].i, g = i < b(3) ? 0 : i < b(8) ? 1 : i < b(12) ? 2 : 3; inst(merge([[sign('g' + g, 8.4, 2.1), '#fff', 3.4, 7.1, .36], [sign('p' + max(PLACES.findIndex(q => q.i > i), 0), 6, 1.5), '#fff', -5, 7.1, .36]]), signM, [p], false); });
  },
  light(d) { if (signM) signM.emissiveIntensity = d.st > .5 ? 1.1 : d.win ? .5 : 0; },
  dispose() { own.forEach(o => o.dispose()); own = []; signM = signT = null; B = yard = plaza = decks = null; },
};
};
