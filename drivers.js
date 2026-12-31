/* Costa Drive: the people. Loads the drivers in drivers/, seats them in the cars, moves them, and draws the driver selection scene.
   index.html calls CostaDrivers(T, game) once. If a driver file is missing, the game goes on with an empty seat. */
window.CostaDrivers = (T, game) => {
'use strict';
const {PI, sin, cos, min, max, abs, exp, hypot, acos, sqrt} = Math, V3 = T.Vector3, Q4 = T.Quaternion;
const clamp = (v, a, b) => min(b, max(a, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), v3 = (x, y, z) => new V3(x, y, z);

/* To add a driver: put its file in drivers/ and one line here. */
const LIST = [
  {id: 'ato', name: 'Ato', quality: 'Fast Driving', text: 'Flat out from the lights. Slightly higher top speed.', top: 1.015},
  {id: 'enock', name: 'Enock', quality: 'Fast Driving', text: 'Smart suit, heavy right foot. Slightly stronger acceleration.', acc: 1.03},
  {id: 'sam', name: 'Sam', quality: 'Best Controls', text: 'Smooth hands on the wheel. Slightly more grip in corners.', grip: 1.025}];
const info = id => LIST.find(d => d.id == id) || LIST[0];

/* ---------- loading: each driver is fetched once and kept ---------- */
const kept = {};
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); no(new Error('missing ' + src)); }; document.head.append(s); });
const picture = (src, srgb) => new Promise((ok, no) => { if (!src) return ok(null); const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; ok(t); }; i.onerror = () => no(new Error('picture')); i.src = src; });
// Alpha 2 tells the film pass to keep the driver sharp when the road blurs, just like the car.
const sharp = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a=2.;'); }; m.customProgramCacheKey = () => 'driver'; return m; };
const load = id => kept[id] ||= (async () => {
  if (!window.DRIVERS?.[id]) await script(`drivers/${id}.js`);
  const D = window.DRIVERS?.[id]; if (!D) throw new Error('empty ' + id); delete window.DRIVERS[id];
  const z = Uint8Array.from(atob(D.data), c => c.charCodeAt(0)), buf = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  const [skin, cloth, clothN, eye, tie] = await Promise.all([picture(D.tex.skin, 1), picture(D.tex.cloth, 1), picture(D.tex.clothN), picture(D.tex.eye, 1), picture(D.tex.tie, 1)]);
  const std = o => sharp(new T.MeshStandardMaterial({metalness: 0, envMapIntensity: 1.5, ...o})), mats = [
    std({map: skin, roughness: .56, bumpMap: skin, bumpScale: .6}), std({map: skin, roughness: .95, bumpMap: skin, bumpScale: 3, envMapIntensity: .9}), std({map: eye, roughness: .1, envMapIntensity: .8}),
    std({map: cloth, normalMap: clothN, normalScale: new T.Vector2(1.2, 1.2), roughness: .84, side: T.DoubleSide}), std({map: tie, roughness: .5, side: T.DoubleSide}), std({vertexColors: true, roughness: 1, metalness: 1, side: T.DoubleSide})];
  mats[5].onBeforeCompile = s => { s.vertexShader = 'attribute vec2 rm;varying vec2 vRm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm=rm;'); s.fragmentShader = 'varying vec2 vRm;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRm.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRm.y;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a=2.;'); };
  mats[5].customProgramCacheKey = () => 'driver parts';
  const inCar = mats.map(m => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.envMapIntensity = m.envMapIntensity * 1.9; return c; }); // the light that bounces around a cabin
  const lod = D.lod.map(L => L.map(p => {
    const g = new T.BufferGeometry(), at = (n, A, o, s, norm) => g.setAttribute(n, new T.BufferAttribute(new A(buf, o, p.n * s), s, norm)), P = new Int16Array(buf, p.p, p.n * 3), f = new Float32Array(p.n * 3), U = new Int16Array(buf, p.uv, p.n * 2), u = new Float32Array(p.n * 2);
    for (let i = 0; i < f.length; i++) f[i] = P[i] / 32767 * 2; for (let i = 0; i < u.length; i++) u[i] = U[i] / 4096;
    g.setAttribute('position', new T.BufferAttribute(f, 3)); at('normal', Int8Array, p.no, 3, true); g.setAttribute('uv', new T.BufferAttribute(u, 2)); at('skinIndex', Uint8Array, p.j, 4); at('skinWeight', Uint8Array, p.w, 4, true);
    if (p.c != null) { const c = new Uint8Array(buf, p.c, p.n * 5), a = new Float32Array(p.n * 3), b = new Float32Array(p.n * 2); for (let i = 0; i < p.n; i++) { for (let k = 0; k < 3; k++) a[i * 3 + k] = (c[i * 5 + k] / 255) ** 2.2; b[i * 2] = c[i * 5 + 3] / 255; b[i * 2 + 1] = c[i * 5 + 4] / 255; } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.setAttribute('rm', new T.BufferAttribute(b, 2)); }
    if (p.b != null) { const s = new Int16Array(buf, p.b, p.n * 3), d = new Float32Array(p.n * 3); for (let i = 0; i < d.length; i++) d[i] = s[i] / 20000; g.morphAttributes.position = [new T.BufferAttribute(d, 3)]; g.morphTargetsRelative = true; }
    g.setIndex(new T.BufferAttribute(new Uint16Array(buf, p.i, p.t * 3), 1)); g.computeBoundingSphere(); return {k: p.k, g}; }));
  const rest = {}, up = {}; D.bones.forEach(([n, p, x, y, z]) => { rest[n] = v3(x, y, z); up[n] = p < 0 ? null : D.bones[p][0]; });
  return {id, mats: [mats, inCar], lod, rest, up, names: D.bones.map(b => b[0]), face: D.tex.face};
})().catch(e => { delete kept[id]; throw e; });

/* ---------- a body: bones that all rest unturned, so every pose is given as world directions ---------- */
const SIDES = [['L', 1], ['R', -1]], X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1), I = new Q4(), qa = new Q4(), qb = new Q4(), qc = new Q4(), m4 = new T.Matrix4(), va = v3(), vb = v3(), vc = v3(), vd = v3(), ve = v3();
const frame = (d, n, out) => { va.copy(d).normalize(); vb.copy(n).addScaledVector(va, -n.dot(va)).normalize(); vc.crossVectors(va, vb); return out.setFromRotationMatrix(m4.makeBasis(va, vb, vc)); };
const turn = (axis, a) => new Q4().setFromAxisAngle(axis, a);
const body = (A, detail, cabin) => {
  const root = new T.Group(), bones = {}, wq = {}, wp = {}, R0 = A.rest;
  for (const n of A.names) { const b = bones[n] = new T.Bone(), p = A.up[n]; b.position.copy(R0[n]); if (p) { b.position.sub(R0[p]); bones[p].add(b); } else root.add(b); wq[n] = new Q4(); wp[n] = R0[n].clone(); }
  const list = A.names.map(n => bones[n]), skeleton = new T.Skeleton(list, A.names.map(n => new T.Matrix4().makeTranslation(-R0[n].x, -R0[n].y, -R0[n].z)));
  const meshes = A.lod[detail].map(({k, g}) => { const m = new T.SkinnedMesh(g, (cabin ? A.mats[1] : A.mats[0])[k]); m.frustumCulled = false; m.bind(skeleton, new T.Matrix4()); m.receiveShadow = true; m.k = k; root.add(m); return m; });
  const face = meshes.find(m => m.morphTargetInfluences), sub = (a, b) => R0[b].clone().sub(R0[a]), len = {}, f0 = {};
  for (const [s] of SIDES) {
    const u = sub('arm.' + s, 'forearm.' + s), l = sub('forearm.' + s, 'hand.' + s), n = v3().crossVectors(u, l); len['arm' + s] = [u.length(), l.length()]; f0['arm.' + s] = frame(u, n, new Q4()).invert(); f0['forearm.' + s] = frame(l, n, new Q4()).invert();
    const t = sub('thigh.' + s, 'shin.' + s), c = sub('shin.' + s, 'foot.' + s); len['leg' + s] = [t.length(), c.length()]; f0['thigh.' + s] = frame(t, X, new Q4()).invert(); f0['shin.' + s] = frame(c, X, new Q4()).invert();
    f0['hand.' + s] = frame(sub('hand.' + s, 'mid1.' + s), sub('pinky1.' + s, 'index1.' + s), new Q4()).invert();
  }
  // Sets the world turn of a bone and works out where it stands. Parents must be set first.
  const set = (n, q) => { const p = A.up[n]; wq[n].copy(q); if (p) { wp[n].copy(R0[n]).sub(R0[p]).applyQuaternion(wq[p]).add(wp[p]); bones[n].quaternion.copy(qa.copy(wq[p]).invert()).multiply(q); } else bones[n].quaternion.copy(q); };
  const hips = (p, q) => { bones.hips.position.copy(p); wp.hips.copy(p); set('hips', q); };
  const el = v3(), d1 = v3(), d2 = v3(), nn = v3(), tq = new Q4();
  // Two bones reach for a point; the elbow or knee swings towards the pole.
  const reach = (a, b, c, L, target, pole) => { const s = wp[a]; d1.copy(target).sub(s); const D = clamp(d1.length(), abs(L[0] - L[1]) + .01, (L[0] + L[1]) * .998); d1.normalize(); d2.copy(pole).sub(s); d2.addScaledVector(d1, -d2.dot(d1)).normalize();
    const k = (L[0] ** 2 - L[1] ** 2 + D * D) / (2 * D), h = sqrt(max(0, L[0] ** 2 - k * k)); el.copy(s).addScaledVector(d1, k).addScaledVector(d2, h); const end = ve.copy(s).addScaledVector(d1, D), u = el.clone().sub(s), l = end.clone().sub(el); nn.crossVectors(u, l);
    set(a, frame(u, nn, tq).multiply(f0[a])); set(b, frame(l, nn, tq).multiply(f0[b])); return l; };
  const axis = v3(), palm = v3();
  // Points the fingers along f with the index finger towards k, then closes the fist.
  const hand = (s, f, k, curl, thumb) => { const h = 'hand.' + s, e = s == 'L' ? 1 : -1, q = frame(f, k, new Q4()).multiply(f0[h]), fo = 'forearm.' + s;
    // Half of the wrist's twist happens along the forearm, as it does in a real arm.
    qb.copy(wq[fo]).invert().premultiply(q); const ax = vd.copy(wp[h]).sub(wp[fo]).normalize(), tw = 2 * Math.atan2(qb.x * ax.x + qb.y * ax.y + qb.z * ax.z, qb.w), t = Math.atan2(sin(tw), cos(tw)); set(fo, qc.setFromAxisAngle(ax, clamp(t, -1.4, 1.4) * .5).multiply(wq[fo].clone()).clone()); set(h, q);
    palm.crossVectors(f, k).multiplyScalar(e).normalize(); axis.crossVectors(f, palm).normalize();
    ['index', 'mid', 'ring', 'pinky'].forEach((n, i) => { set(`${n}1.${s}`, turn(axis, curl[0] * (1 + i * .05)).multiply(q)); set(`${n}2.${s}`, turn(axis, curl[1] * (1 + i * .05)).multiply(q)); });
    set('thumb1.' + s, turn(axis, thumb).multiply(q)); set('thumb2.' + s, turn(axis, thumb * 2).multiply(q)); };
  let blinkT = 1 + Math.random() * 3; const blink = dt => { blinkT -= dt; if (blinkT < -.16) blinkT = Math.random() < .15 ? .12 : 1.8 + Math.random() * 4; if (face) face.morphTargetInfluences[0] = blinkT < 0 ? sin(clamp(-blinkT / .16, 0, 1) * PI) : 0; };
  return {A, root, bones, wq, wp, set, hips, reach, hand, blink, len, meshes, dispose() { root.removeFromParent(); skeleton.dispose(); }};
};

/* ---------- in the car ---------- */
// hip: where the hip joint sits, lean: how far the seat back leans, s: size that fits under the roof, foot: the pedals.
const SEAT = [{hip: [0, .455, .34], lean: .37, s: .84, foot: [.10, .24, 1.05]}, {hip: [0, .385, .41], lean: .64, s: .745, foot: [.10, .22, 1.04]}, {hip: [0, .655, .28], lean: .20, s: .94, foot: [.11, .33, 1.04]}];
const seat = (A, m, type) => {
  const B = body(A, 1, true), P = SEAT[type], S = P.s, g = B.root, ax = m.sax.clone().normalize(); if (ax.z > 0) ax.negate(); // towards the driver
  m.sw.position.set(...m.steerAt).addScaledVector(ax, .09); const wheel = m.sw.position.clone().divideScalar(S); // the wheel is pulled out to meet the hands
  g.scale.setScalar(S); m.body.add(g);
  const side = v3().crossVectors(Y, ax).normalize(), top = v3().crossVectors(ax, side).normalize(); if (side.x < 0) side.negate(); if (top.y < 0) top.negate();
  const hip = v3(...P.hip).divideScalar(S), st = {lean: 0, roll: 0, yaw: 0, nod: 0, hit: 0, vhit: 0, hr: 0, vhr: 0, t: Math.random() * 9, w: 0, skip: 0};
  const grip = v3(), rad = v3(), tan = v3(), f = v3(), pole = v3(), q = new Q4(), fwd = ax.clone().negate(), E = new T.Euler(), rq = (x, y, z) => new Q4().setFromEuler(E.set(x, y, z, 'YXZ'));
  const api = {id: A.id, body: B, dispose: B.dispose,
    show(v) { g.visible = v; }, noHead(v) { const s = v ? .001 : 1; if (B.bones.neck.scale.x != s) B.bones.neck.scale.setScalar(s); },
    hit(v) { const k = min(1, v / 20); st.vhit += k * 5; st.vhr += (Math.random() < .5 ? -1 : 1) * k * 4; },
    drive(c, dt, calm) {
      if (!g.visible) return; if (game.tier() < 1 && dt > 0 && (st.skip ^= 1)) { st.hold = dt; return; } dt += st.hold || 0; st.hold = 0; st.t += dt;
      const b = c.m.b, k = calm ? .35 : 1, w = (c.st || 0) * 1.9;
      // The body lags behind the car: back under power, forward on the brakes, outwards in a corner.
      st.lean = damp(st.lean, clamp(-b.ax * .0062, -.10, .19) * k, 7, dt); st.roll = damp(st.roll, clamp(b.al * .0052, -.13, .13) * k, 6, dt); st.nod = damp(st.nod, clamp(-b.ax * .011, -.13, .26) * k, 9, dt);
      st.yaw = damp(st.yaw, clamp((c.st || 0) * .42, -.42, .42) + sin(st.t * .37) * sin(st.t * .23) * .07, 5, dt); st.w = damp(st.w, w, 18, dt);
      if (dt > 0) for (let n = 0, h = min(dt, .05) / 3; n < 3; n++) { st.vhit += (-st.hit * 120 - st.vhit * 13) * h; st.hit += st.vhit * h; st.vhr += (-st.hr * 120 - st.vhr * 13) * h; st.hr += st.vhr * h; }
      const L = P.lean, hit = clamp(st.hit, -.3, .35), hr = clamp(st.hr, -.25, .25), breath = sin(st.t * 1.7) * .006;
      B.hips(hip, rq(-L * .9, 0, st.roll * .2)); B.set('spine', rq(-L + st.lean * .5 + hit * .4, st.yaw * .05, st.roll * .6 + hr * .4)); B.set('chest', rq(-L * .86 + st.lean + breath + hit * .8, st.yaw * .12, st.roll + hr * .7));
      B.set('neck', rq(-L * .34 + st.nod * .5 + hit, st.yaw * .5, st.roll * .5 + hr)); B.set('head', rq(-.02 + st.nod + hit * 1.3 + sin(st.t * .6) * .01, st.yaw, -st.roll * .35 + hr * 1.2));
      const turnA = 1.25 * Math.tanh(st.w / 1.25);
      for (const [s, e] of SIDES) {
        B.set('shoulder.' + s, rq(-L * .7 + st.lean, e * -.16, st.roll)); q.setFromAxisAngle(m.sax, turnA + e * (m.sax.z > 0 ? 1 : -1) * .18); rad.copy(side).multiplyScalar(e).applyQuaternion(q); tan.copy(top).applyQuaternion(q);
        grip.copy(wheel).addScaledVector(rad, m.steerR / S); f.copy(fwd).addScaledVector(rad, -.10).addScaledVector(tan, .12).normalize();
        pole.copy(B.wp['arm.' + s]).add(vd.set(e * .5, -.8, -.1)); B.reach('arm.' + s, 'forearm.' + s, 'hand.' + s, B.len['arm' + s], vd.copy(grip).addScaledVector(f, -.088).addScaledVector(rad, .024).clone(), pole); B.hand(s, f.clone(), tan.clone(), [1.15, 2.35], .06);
        const press = s == 'R' ? (c.th || 0) * .02 : 0, ft = vd.set(e * P.foot[0], P.foot[1] - press, P.foot[2] + press).divideScalar(S).clone(); pole.copy(B.wp['thigh.' + s]).add(va.set(e * .12, 1, .3));
        B.reach('thigh.' + s, 'shin.' + s, 'foot.' + s, B.len['leg' + s], ft, pole.clone()); B.set('foot.' + s, rq(-.55 + press * 6, e * .12, 0));
      }
      B.blink(dt);
    }};
  return api;
};
/* Puts a driver in a car. The car may be gone by the time the file arrives, so ask first. */
const board = (m, type, id, alive) => load(id).then(A => { if (!alive()) return null; m.drv?.dispose(); return m.drv = seat(A, m, type); }).catch(e => { console.warn('Driver not available:', e.message); return null; });

/* ---------- the studio: a night garage for the drivers ('people'), a dark showroom for the car alone ('car') ---------- */
let stage = null;
const makeStage = () => {
  const s = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 60), R = game.R; s.background = new T.Color('#05070d'); s.fog = new T.Fog('#05070d', 7, 19);
  const glow = (c, k) => new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(k)}), box = (w, h, d, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
  const e = new T.Scene(); e.add(box(20, 12, 20, new T.MeshBasicMaterial({color: '#0a0f1c', side: T.BackSide}), 0, 4, 0), box(5, 2.2, .1, glow('#fff1de', 7), 4, 5, 6), box(.1, 3, 6, glow('#3f7dff', 4), -8, 3, 0), box(.1, 2, 5, glow('#ff5a2a', 4), 8, 2, -3), box(8, .1, 3, glow('#dfe8ff', 2.4), 0, 9, 0));
  const pm = new T.PMREMGenerator(R); s.environment = pm.fromScene(e, .03).texture; pm.dispose();
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(-PI / 2), new T.MeshStandardMaterial({color: '#0b0e14', roughness: .34, metalness: .35, transparent: true, opacity: .84})); floor.receiveShadow = true; s.add(floor);
  const wall = new T.MeshStandardMaterial({color: '#171c27', roughness: .8}), rib = new T.InstancedMesh(new T.BoxGeometry(14, .16, .12), wall, 34), M = new T.Matrix4(); for (let i = 0; i < 34; i++) rib.setMatrixAt(i, M.makeTranslation(0, .1 + i * .19, -5.2 + (i % 2) * .05)); s.add(rib);
  // Neon tubes, each with its reflection under the glossy floor.
  for (const [w, h, x, y, z, c] of [[.05, 3.4, -3.1, 2.1, -4.9, '#2f7bff'], [.05, 3.4, 3.4, 2.1, -4.9, '#ff4a24'], [6.5, .05, .15, 3.85, -4.9, '#2f7bff'], [.05, 2.6, -4.6, 1.6, -3.6, '#ff4a24'], [.05, 2.6, 4.9, 1.6, -3.2, '#2f7bff']]) for (const u of [1, -1]) s.add(box(w, h, .05, glow(c, u > 0 ? 3.4 : 1.6), x, y * u, z));
  const lamp = (c, i, a, p, t) => { const l = new T.SpotLight(c, i, 0, a, .7, 1.6); l.position.set(...p); l.target.position.set(...t); s.add(l, l.target); return l; };
  const key = lamp('#ffe9d2', 46, .42, [2.1, 3.3, 3.6], [0, 1.2, 0]); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.camera.near = 1; key.shadow.camera.far = 9;
  lamp('#5f86d8', 90, .9, [1.5, 4.6, -1.6], [1.2, 1.4, -5.2]); lamp('#9dbbff', 24, .5, [-3, 2.2, 3.2], [0, 1.1, 0]); lamp('#3f86ff', 70, .5, [-2.4, 2.8, -2.6], [0, 1.35, 0]); lamp('#ff5a2a', 60, .5, [2.6, 2.5, -2.6], [0, 1.2, 0]);
  const garage = s.children.slice(), garageLight = s.environment;
  /* The showroom is made the first time it is needed. A copy of the car hangs upside down below the glossy floor: that is the reflection. */
  let hall = null, view = 'people', twin = null;
  const makeHall = () => {
    const g = new T.Group(), e = new T.Scene(), strip = (w, d, x, y, z, c, k, tilt = 0) => { const b = box(w, .06, d, glow(c, k), x, y, z); b.rotation.z = tilt; return b; };
    // What the paint mirrors: long lamps overhead, a warm wall on one side and a cool one on the other.
    e.add(box(24, 10, 24, new T.MeshBasicMaterial({color: '#07080b', side: T.BackSide}), 0, 4, 0), strip(.7, 13, -1.5, 5, 0, '#fff6ea', 13), strip(.35, 13, 1.7, 5, 0, '#fff6ea', 9), strip(.5, 11, -5.6, 3.4, 0, '#ff6a45', 9, 1.1), strip(.5, 11, 5.6, 3.2, 0, '#9fb6d8', 7, -1.1), strip(9, .5, 0, 2.4, 9, '#ffffff', 5), strip(14, .3, 0, .9, -9, '#ff5a3c', 7));
    const pm = new T.PMREMGenerator(R), light = pm.fromScene(e, .012).texture; pm.dispose();
    const haze = (c, w, h, x, y, z, o) => { const k = document.createElement('canvas'); k.width = k.height = 128; const q = k.getContext('2d'), f = q.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, `rgba(255,255,255,${(1 - i / 8) ** 2.2})`); q.fillStyle = f; q.fillRect(0, 0, 128, 128); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: new T.CanvasTexture(k), color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false})); m.position.set(x, y, z); return m; };
    g.add(haze('#d8432c', 26, 7.5, 1, .7, -9, .55), haze('#5d7698', 20, 9, -7, 3.4, -9.4, .3));
    for (const u of [1, -1]) { // lamps, and their mirror image
      g.add(box(16, .035, .035, glow('#ff5236', u > 0 ? 5 : 2), 1.2, .42 * u, -7.6));
      for (const [x, z, l] of [[-2.1, -2.2, 6], [.2, -2.2, 6], [2.5, -2.2, 6]]) g.add(box(.09, .03, l, glow('#fff1e0', u > 0 ? 4.5 : 1.7), x, 3.5 * u, z));
      for (let i = 0; i < 9; i++) g.add(box(.22, 3.3, .3, new T.MeshStandardMaterial({color: '#0d0f13', roughness: .7}), -7.2 + i * 2.1, 1.65 * u, -7.9)); }
    // This floor only darkens under the car. It has no shine of its own, so the lamps behind the car leave no glare on it.
    const ground = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(-PI / 2), new T.MeshStandardMaterial({color: '#17181d', roughness: 1, envMapIntensity: 0, transparent: true, opacity: .8})); ground.material.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=totalDiffuse;\n#include <opaque_fragment>'); }; ground.receiveShadow = true; g.add(ground);
    const spot = (c, i, a, p, t, o = .8) => { const l = new T.SpotLight(c, i, 0, a, o, 1.6); l.position.set(...p); l.target.position.set(...t); g.add(l, l.target); return l; };
    const top = spot('#fff0dd', 62, .62, [-.6, 5.4, 1.6], [0, .4, 0]); top.castShadow = true; top.shadow.mapSize.set(1024, 1024); top.shadow.bias = -.0006; top.shadow.normalBias = .03; top.shadow.camera.near = 2; top.shadow.camera.far = 9;
    spot('#ff6a48', 90, .5, [4.6, 1.9, -4.2], [0, .6, 0]); spot('#8fb0dc', 70, .5, [-5, 2.4, -3.4], [0, .6, 0]); s.add(g); return {g, light, top}; };
  const show = v => { if (v == view) return; if (v == 'car') hall ||= makeHall(); view = v; for (const o of garage) o.visible = v != 'car'; if (hall) hall.g.visible = v == 'car'; s.environment = v == 'car' ? hall.light : garageLight; carKey = ''; };
  const spin = new T.Group(); s.add(spin); let man = null, want = null, t = 0, dim = 0, yaw = 0, drag = null, vis = null, nodT = 9, side = 1, car = null, carKey = '', slow = 0;
  const E = new T.Euler(), rq = (x, y, z) => new Q4().setFromEuler(E.set(x, y, z, 'YXZ')), hipAt = v3();
  const idle = dt => { // breathing, shifting weight, looking around, blinking
    const B = man.B, R0 = B.A.rest, sway = sin(t * .55), br = sin(t * 1.65), look = clamp(sin(t * .31) * 1.6, -1, 1) * .2 + sin(t * .83) * .03, ent = exp(-man.age * 3.2), nd = nodT < .9 ? sin(nodT / .9 * PI) * .17 : 0;
    hipAt.copy(R0.hips); hipAt.x += sway * .018; hipAt.y -= .012 + abs(sway) * .004; B.hips(hipAt, rq(0, .05 + ent * .5, sway * .018)); B.set('spine', rq(-.02 + br * .006, .03, -sway * .012)); B.set('chest', rq(-.045 - br * .014, -.02, -sway * .02)); B.set('neck', rq(.02 + br * .006 + nd * .4, look * .4, sway * .01)); B.set('head', rq(.015 + sin(t * .47) * .02 + nd, look + ent * .4, sin(t * .39) * .025));
    for (const [n, e] of SIDES) { B.set('shoulder.' + n, rq(0, 0, e * (br * .010 - .10))); const c = B.wp['chest'], tg = v3(e * .275 + sway * .012, .872 + br * .003, .045 + sin(t * .55 + e) * .008); B.reach('arm.' + n, 'forearm.' + n, 'hand.' + n, B.len['arm' + n], tg, v3(e * .55, 1.1, -.9)); B.hand(n, v3(e * -.05, -1, .12).normalize(), v3(e * -.25, .1, 1).normalize(), [.32 + br * .02, .75], .12);
      const ft = v3(e * (abs(R0['foot.' + n].x) * .72), R0['foot.' + n].y, R0['foot.' + n].z + (e > 0 ? .03 : -.02)); B.reach('thigh.' + n, 'shin.' + n, 'foot.' + n, B.len['leg' + n], ft, v3(e * .13, .5, 2.5)); B.set('foot.' + n, rq(0, e * .16, 0)); }
    B.blink(dt); };
  const swap = async id => { want = id; if (man?.id == id) { dim = max(dim, 0); return 'here'; } const A = await load(id); if (want != id) return 'stale'; man && (man.leave = 1); await new Promise(r => setTimeout(r, man ? 170 : 0)); if (want != id) return 'stale'; man?.B.dispose(); const B = body(A, game.tier() ? 0 : 1); B.root.traverse(o => { o.castShadow = !!o.isMesh; }); spin.add(B.root); man = {id, B, age: 0}; yaw = 0; return 'new'; };
  const unpark = () => { twin?.removeFromParent(); twin = null; car?.dispose(); car = null; carKey = ''; };
  const park = () => { const k = game.carKey(); if (k == carKey) return; unpark(); car = game.showCar(); carKey = k; if (!car) return;
    if (view != 'car') { car.o.position.set(-.35, 0, -2.75); car.o.rotation.set(0, 1.05, 0); }
    s.add(car.o); if (view == 'car') { twin = car.o.clone(); twin.scale.y = -1; twin.traverse(o => { o.castShadow = o.receiveShadow = false; }); s.add(twin); } };
  /* The car alone, seen low from the front corner. The camera drifts slowly; it stands still for people who ask for less motion. */
  const showroom = (dt, W, H, calm) => { t += calm ? 0 : dt; dim = damp(dim, 1, 2.2, dt); park();
    const tall = H > W * 1.05, ph = -.62 + sin(t * .13) * .13, d = tall ? 17 : clamp(9.6 - (W / H - 1.3) * 1.2, 7.9, 9.6), y = .92 + sin(t * .09) * .12;
    cam.aspect = W / H; cam.fov = tall ? 30 : 27; if (tall) cam.setViewOffset(W, H, 0, H * .16, W, H); else cam.setViewOffset(W, H, -W * .16, 0, W, H);
    cam.position.set(sin(ph) * d, y, cos(ph) * d); cam.lookAt(0, .66, 0); cam.updateProjectionMatrix(); const L = game.lamps, a = L.head.value, b = L.tail.value; L.head.value = .55; L.tail.value = .8; render(hall.top, W, H); L.head.value = a; L.tail.value = b; };
  const render = (lamp, W, H) => { const ex = R.toneMappingExposure, sh = R.shadowMap.autoUpdate; R.toneMappingExposure = .95 * (.12 + .88 * dim); R.shadowMap.autoUpdate = true; lamp.castShadow = game.tier() > 0; R.setRenderTarget(null); R.setScissorTest(false); R.setViewport(0, 0, W, H); R.render(s, cam); R.toneMappingExposure = ex; R.shadowMap.autoUpdate = sh; };
  return {swap, show, get view() { return view; }, get man() { return man; }, nod() { nodT = 0; }, turnBy(d) { yaw = clamp(yaw + d, -PI, PI); drag = 1; }, letGo() { drag = null; }, clear() { unpark(); man?.B.dispose(); man = null; want = null; },
    draw(dt, W, H, calm) { if (view == 'car') { showroom(dt, W, H, calm); return; } t += calm ? dt * .5 : dt; nodT += dt; park(); if (man) { man.age += dt; if (!drag) yaw = damp(yaw, 0, 1.2, dt); if (game.tier() > 0 || !(slow ^= 1)) idle(game.tier() > 0 ? dt : dt * 2); spin.rotation.y = yaw + .16; }
      dim = damp(dim, man && !man.leave ? 1 : 0, man?.leave ? 16 : 5, dt); const phone = W <= 640, vh = phone ? H * .5 : H, a = W / H, ly = phone ? 1.42 : .97, d = phone ? 3.5 : 4.6, ph = calm ? 0 : sin(t * .18) * .16;
      cam.aspect = a; cam.fov = phone ? 32 : 27; if (phone) cam.setViewOffset(W, H, 0, H * .25, W, H); else cam.setViewOffset(W, H, W > 900 ? -190 : -170, 0, W, H); cam.position.set(sin(ph) * d, 1.42, cos(ph) * d); cam.lookAt(0, ly, 0); cam.updateProjectionMatrix();
      render(key, W, H); }};
};
const studio = () => stage ||= makeStage();
return {LIST, info, load, board, studio, get stage() { return stage; }};
};
