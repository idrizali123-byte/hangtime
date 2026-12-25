/* Welt: Gelände, Kicker, Rails, Himmel, Dekoration.
   Koordinaten: s = Strecke talwärts (three: z = -s), x = seitlich, y = Höhe. */
const RAD = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) };
const V3 = THREE.Vector3;

const World = (() => {
  const OFF = 120, BASE = -.24, HALF = 17, RAILH = .95, CH = 40;
  const scene = new THREE.Scene();
  let H, slope, wedges, rails, stars, gates, finish, theme, chunks = new Map();

  /* ---- Höhenprofil ---- */
  const end = () => H.length - 1 - OFF;
  function seg(len, to) { const n = Math.max(1, Math.round(len)), s0 = slope; for (let i = 1; i <= n; i++) { const t = i / n; slope = lerp(s0, to, t * t * (3 - 2 * t)); H.push(H[H.length - 1] + slope) } }
  const base = s => { const f = clamp(s + OFF, 0, H.length - 1.001), i = f | 0; return H[i] + (H[i + 1] - H[i]) * (f - i) };
  const wedgeAt = (x, s) => { for (let i = wedges.length - 1; i >= 0; i--) { const w = wedges[i]; if (s > w.s1 - w.L && s <= w.s1 && Math.abs(x - w.x) <= w.w / 2) return w } return null };
  const wh = (w, s) => { const t = clamp((s - w.s1 + w.L) / w.L, 0, 1); return w.R * (w.flat ? t * t * (3 - 2 * t) : t * t) };
  const h = (x, s) => { const w = wedgeAt(x, s); return base(s) + (w ? wh(w, s) : 0) };
  const hill = (x, s) => { const a = Math.abs(x) - HALF - 1; return a <= 0 ? 0 : (a * .2 + a * a * .006) * (.75 + .35 * Math.sin(s * .045 + (x > 0 ? 2 : 0))) + Math.sin(s * .21 + x * .3) * Math.min(1, a / 8) * .8 };

  const SIZE = [{ L: 10, lip: .2, w: 6, c: 0x2f8cff }, { L: 13, lip: .33, w: 6.5, c: 0xe8466a }, { L: 16, lip: .45, w: 7, c: 0x16222b }];
  function jumps(list) {
    seg(24, BASE); const s1 = end();
    list.forEach(([x, z]) => { const q = SIZE[z]; wedges.push({ x, s1, L: q.L, w: q.w, R: (q.lip - BASE) * q.L / 2, c: q.c, z }); starArc(x, s1, z) });
    slope = -.1; seg(13, -.12); seg(8, -.43); seg(42, -.43); seg(18, BASE);
  }
  function starArc(x, s1, z) { if (hash(s1 + x) < .45) for (let i = 1; i <= 4; i++)stars.push({ x, s: s1 + 5 + i * 5, up: SIZE[z].R + 1.8 + z * .7 - i * i * .12 + i * .6 }) }
  function railSet(list, len) {
    seg(22, BASE); const s0 = end(); seg(len + 4, BASE);
    list.forEach(([x, type, d = 0]) => { rails.push({ x, s0: s0 + d, s1: s0 + len, type }); wedges.push({ x, s1: s0 + d, L: 6, w: type ? 2.4 : 2, R: RAILH, flat: true, c: 0xffc533 }) });
    seg(14, BASE);
  }
  function starRow(x) { const s = end(); for (let i = 0; i < 5; i++)stars.push({ x: x + Math.sin(i * .7) * 2, s: s + i * 4, up: 1 }) }

  function reset(th) {
    theme = th; for (const c of chunks.values()) drop(c); chunks.clear();
    H = [0]; for (let i = 0; i < OFF; i++)H.push(0); slope = 0; wedges = []; rails = []; stars = []; gates = []; finish = 1e9;
    seg(10, 0); seg(18, BASE); setTheme(th);
  }
  const GATE = 2.8;
  function gate(x) { gates.push({ x, s: end(), c: gates.length % 2 ? '#2f8cff' : '#e8466a' }) }
  function setFinish() { finish = end() }

  /* ---- Texturen ---- */
  const tex = (w, h, f, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t };
  const snowTex = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#f6f9ff'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) { g.fillStyle = '#dfe9f8'; g.fillRect(x, 0, 3, h); g.fillStyle = '#fff'; g.fillRect(x + 4, 0, 2, h) }
    for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < .5 ? '#ffffff' : '#e6eefa'; g.globalAlpha = .5; g.fillRect(Math.random() * w, Math.random() * h, 3, 1 + Math.random() * 9) }
  });
  const netTex = tex(64, 64, g => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#ff6a3d'; g.lineWidth = 7; for (const d of [-64, 0, 64]) { g.beginPath(); g.moveTo(d, 0); g.lineTo(d + 64, 64); g.moveTo(d + 64, 0); g.lineTo(d, 64); g.stroke() } });
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
  const vc = std(0xffffff, { vertexColors: true }), vcf = std(0xffffff, { vertexColors: true, flatShading: true });
  const glow = new THREE.MeshBasicMaterial({ color: 0xffd98a });
  const snowMat = std(0xffffff, { map: snowTex, vertexColors: true, roughness: .8 });
  const netMat = new THREE.MeshBasicMaterial({ map: netTex, alphaTest: .4, side: THREE.DoubleSide });

  /* ---- Geometrien zusammenfassen: [Geometrie, Farbe, Position, Rotation, Skalierung] ---- */
  function merge(list) {
    const P = [], N = [], C = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (const [geo, col, p = [0, 0, 0], r = [0, 0, 0], k = [1, 1, 1]] of list) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(); m.compose(new V3(...p), q.setFromEuler(new THREE.Euler(...r)), new V3(...k)); g.applyMatrix4(m); c.set(col).convertSRGBToLinear();
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++)C.push(c.r, c.g, c.b);
    }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return o;
  }
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cone = (r, h, n = 9) => new THREE.ConeGeometry(r, h, n), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
  const pineG = merge([[cyl(.16, .24, 1.4), '#5b3a28', [0, .6, 0]], ...[0, 1, 2, 3].flatMap(i => [[cone(1.75 - i * .37, 2, 9), '#1b6b67', [0, 1.9 + i * 1.15, 0], [0, i, 0]], [cone(1.3 - i * .28, 1.3, 9), '#f4f9ff', [0, 2.32 + i * 1.15, 0], [0, i + .3, 0]]])]);
  const manG = merge([[ball(.62), '#f7fbff', [0, .5, 0]], [ball(.45), '#f7fbff', [0, 1.3, 0]], [ball(.34), '#f7fbff', [0, 1.93, 0]], [cone(.07, .4, 7), '#ff8a2b', [0, 1.93, .45], [Math.PI / 2, 0, 0]], [new THREE.TorusGeometry(.32, .1, 8, 16), '#e8466a', [0, 1.63, 0], [Math.PI / 2, 0, 0]], [ball(.05, 6, 5), '#17303c', [.12, 2.03, .3]], [ball(.05, 6, 5), '#17303c', [-.12, 2.03, .3]], [cyl(.24, .26, .3), '#2f8cff', [0, 2.32, 0]], [ball(.12, 8, 6), '#ffc533', [0, 2.52, 0]], [cyl(.03, .03, 1, 5), '#5b3a28', [.72, 1.65, 0], [0, 0, -.9]], [cyl(.03, .03, 1, 5), '#5b3a28', [-.72, 1.65, 0], [0, 0, .9]]]);
  const hutG = merge([[box(9, 4.4, 7), '#b9793f', [0, 2.2, 0]], ...[0, 1, 2, 3, 4, 5].map(i => [box(9.12, .07, 7.12), '#8f5a2c', [0, .5 + i * .7, 0]]), [box(9.6, .9, 7.6), '#5d5f7d', [0, .2, 0]],
  [cyl(.01, 5.3, 3, 4), '#a96a35', [0, 5.9, 0], [0, Math.PI / 4, 0], [1.2, 1, .93]],
  ...[1, -1].flatMap(k => [[box(6.4, .3, 9), '#7a3d1c', [k * 2.55, 5.95, 0], [0, 0, -k * .6]], [box(6.5, .55, 9.2), '#f7fbff', [k * 2.6, 6.3, 0], [0, 0, -k * .6]]]),
  [box(1, 2.4, 1), '#8d8fa6', [2.4, 7.6, -1.5]], [box(1.3, .4, 1.3), '#f7fbff', [2.4, 8.9, -1.5]], [box(1.5, 2.7, .2), '#3f6bd6', [0, 1.8, 3.55]],
  ...[-3, 3].flatMap(x => [[box(.42, 1.8, .16), '#e8562e', [x - 1.05, 2.5, 3.58]], [box(.42, 1.8, .16), '#e8562e', [x + 1.05, 2.5, 3.58]], [box(2, .26, .5), '#f7fbff', [x, 1.5, 3.7]]])]);
  const hutW = merge([[box(1.5, 1.6, .12), '#fff', [-3, 2.5, 3.55]], [box(1.5, 1.6, .12), '#fff', [3, 2.5, 3.55]], [box(.12, 1.5, 1.5), '#fff', [4.55, 2.5, 0]], [box(.12, 1.5, 1.5), '#fff', [-4.55, 2.5, 0]]]);
  const lampG = merge([[cyl(.07, .09, 3, 6), '#6b3b22', [0, 1.5, 0]], [cone(.42, .3, 8), '#f7fbff', [0, 3.5, 0]]]), bulbG = ball(.24, 10, 8);
  /* Lichterketten und Heissluftballone */
  const fairyG = ball(.13, 8, 6), fairyM = new THREE.MeshBasicMaterial({ color: 0xffffff }), FAIRY = ['#ffc533', '#ff6f8f', '#6fd0ff', '#8dffb0'].map(c => new THREE.Color(c).convertSRGBToLinear());
  const balloonG = ['#e8466a', '#2f8cff', '#8a55d6'].map(col => merge([...[...Array(10)].map((_, i) => [new THREE.SphereGeometry(5, 3, 14, i * Math.PI / 5, Math.PI / 5), i % 2 ? '#fff4dc' : col, [0, 0, 0], [0, 0, 0], [1, 1.15, 1]]), [cyl(2.6, .8, 2.6, 14), col, [0, -5.9, 0]], [box(1.5, 1.1, 1.5), '#9a6034', [0, -9.2, 0]], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [cyl(.04, .04, 2, 4), '#5b3a28', [x * .65, -7.8, z * .65]])]));
  const starG = (() => { const p = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .24 : .52; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } return new THREE.ExtrudeGeometry(p, { depth: .12, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }).translate(0, 0, -.06) })();
  const starM = std(0xffc020, { emissive: 0xb86a00, roughness: .35, metalness: .3 });

  /* ---- Geländestücke ---- */
  const XS = [-95, -75, -58, -44, -34, -27, -22, -19.5, -18, -14, -9, -4.5, 0, 4.5, 9, 14, 18, 19.5, 22, 27, 34, 44, 58, 75, 95];
  const gy = (x, s) => base(s) + hill(x, s);
  function build(ci) {
    const g = new THREE.Group(), s0 = ci * CH, P = [], N = [], C = [], U = [], I = [], w = XS.length, n = new V3();
    for (let j = 0; j <= CH; j++) { const s = s0 + j; for (const x of XS) { const y = gy(x, s); P.push(x, y, -s); n.set(gy(x - .8, s) - gy(x + .8, s), 1.6, gy(x, s + .8) - gy(x, s - .8)).normalize(); N.push(n.x, n.y, n.z); U.push(x / 6, s / 12); const a = Math.abs(x) > HALF + .5 ? .9 : 1; C.push(a * .97, a * .99, 1) } }
    for (let j = 0; j < CH; j++)for (let i = 0; i < w - 1; i++) { const a = j * w + i; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w) }
    const t = new THREE.BufferGeometry(); for (const [k, v, z] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) t.setAttribute(k, new THREE.Float32BufferAttribute(v, z)); t.setIndex(I);
    const m = new THREE.Mesh(t, snowMat); m.receiveShadow = true; g.add(m);
    const inst = (geo, mat, arr, sh = true) => { if (!arr.length) return; const im = new THREE.InstancedMesh(geo, mat, arr.length), o = new THREE.Object3D(); arr.forEach((a, i) => { o.position.set(a[0], a[1], -a[2]); o.rotation.set(0, a[3] || 0, 0); o.scale.setScalar(a[4] || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix) }); im.castShadow = sh; im.frustumCulled = false; g.add(im); return im };
    const r = k => hash(ci * 57.3 + k), trees = [], men = [], lamps = [];
    for (let i = 0; i < 34; i++) { const sd = i % 2 ? 1 : -1, x = sd * (22 + r(i) * r(i + 50) * 62), s = s0 + r(i + 100) * CH; if (ci > -3 && ci < 1 && Math.abs(x) < 34 && s < 12) continue; trees.push([x, gy(x, s) - .3, s, r(i + 9) * 6, .8 + r(i + 200) * 1.1]) }
    for (const sd of [-1, 1]) {
      if (ci >= 0) { const Q = [], T = [], J = []; for (let j = 0; j <= CH; j += 2) { const y = base(s0 + j); Q.push(sd * HALF, y - .1, -s0 - j, sd * HALF, y + 1.5, -s0 - j); T.push(j / 1.2, 0, j / 1.2, 1.3); if (j < CH) J.push(j, j + 1, j + 2, j + 1, j + 3, j + 2) } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); e.setIndex(J); e.computeVertexNormals(); g.add(new THREE.Mesh(e, netMat)) }
      for (let j = 0; j < CH; j += 20)if (s0 + j > 0) lamps.push([sd * (HALF + .9), base(s0 + j), s0 + j]);
    }
    for (const q of wedges) if (!q.flat && q.s1 >= s0 && q.s1 < s0 + CH && q === wedges.find(k => k.s1 === q.s1)) for (let i = 0; i < 9; i++) { const sd = i % 2 ? 1 : -1, x = sd * (HALF + 1.6 + hash(i + ci) * 2.5), s = q.s1 + i * 3 - 6; men.push([x, gy(x, s), s, -sd * Math.PI / 2, .9 + hash(i * 3 + ci) * .4]) }
    inst(pineG, vcf, trees); inst(manG, vc, men); inst(lampG, vc, lamps, false); inst(bulbG, glow, lamps.map(l => [l[0], l[1] + 3.15, l[2]]), false);
    if (ci >= 0) {
      const F = []; for (const sd of [-1, 1]) for (let j = 0; j < CH; j += 2) { const s = s0 + j; F.push([sd * (HALF + .9), base(s) + 3.15 - Math.sin((j % 20) / 20 * Math.PI) * .8, s]) }
      const im = inst(fairyG, fairyM, F, false); F.forEach((_, i) => im.setColorAt(i, FAIRY[i % 4])); im.instanceColor.needsUpdate = true;
      if (r(31) < .4) { const s = s0 + 20, b = new THREE.Mesh(balloonG[r(32) * 3 | 0], vc); b.position.set((r(33) < .5 ? 1 : -1) * (32 + r(34) * 30), base(s) + 24 + r(35) * 16, -s); g.add(b) }
    }
    for (const q of gates) if (q.s >= s0 && q.s < s0 + CH) { const k = new THREE.Mesh(merge([-1, 1].flatMap(sd => [[cyl(.07, .07, 3, 8), '#f7fbff', [sd * GATE, 1.4, 0]], [box(1.1, 1, .06), q.c, [sd * (GATE + .6), 2.1, 0]], [box(1.1, .16, .08), '#f7fbff', [sd * (GATE + .6), 2.1, 0]], [ball(.14, 8, 6), '#ffc533', [sd * GATE, 2.95, 0]]])), vc); k.position.set(q.x, base(q.s), -q.s); k.castShadow = true; g.add(k) }
    const hut = (x, s, ry) => { for (const [a, b] of [[hutG, vcf], [hutW, glow]]) { const k = new THREE.Mesh(a, b); k.position.set(x, gy(x, s) - .3, -s); k.rotation.y = ry; k.castShadow = b === vcf; g.add(k) } };
    if (ci === -1) { hut(-8.5, -11, Math.PI * .86); }
    else if (ci > 0 && r(7) < .4) { const sd = r(8) < .5 ? 1 : -1; hut(sd * 27, s0 + 20, -sd * 1.3) }
    for (const q of wedges) if (q.s1 >= s0 && q.s1 < s0 + CH) g.add(wedgeMesh(q));
    for (const q of rails) if (q.s0 >= s0 && q.s0 < s0 + CH) g.add(railMesh(q));
    for (const q of stars) if (q.s >= s0 && q.s < s0 + CH) { const k = new THREE.Mesh(starG, starM); k.position.set(q.x, base(q.s) + q.up, -q.s); q.y = k.position.y; q.m = k; k.visible = !q.got; g.add(k) }
    if (finish >= s0 && finish < s0 + CH) {
      const y = base(finish), a = new THREE.Mesh(merge([[cyl(.7, .8, 9), '#e8466a', [-13, 4, 0]], [cyl(.7, .8, 9), '#e8466a', [13, 4, 0]], [box(28, 2.6, 1), '#e8466a', [0, 8.6, 0]], [box(28.4, .5, 1.3), '#f7fbff', [0, 10.1, 0]]]), vc); a.position.set(0, y, -finish); a.castShadow = true;
      const l = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.4), new THREE.MeshBasicMaterial({ transparent: true, map: tex(512, 128, c => { c.fillStyle = '#fff'; c.font = '110px "Lilita One",sans-serif'; c.textAlign = 'center'; c.fillText('Ziel', 256, 102) }) })); l.position.set(0, 8.6, .55); a.add(l); g.add(a);
    }
    scene.add(g); chunks.set(ci, g);
  }
  const shared = new Set([pineG, manG, hutG, hutW, lampG, bulbG, starG, fairyG, ...balloonG]);
  function drop(g) { scene.remove(g); g.traverse(o => { if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose() }) }
  function wedgeMesh(q) {
    const n = 14, P = [], C = [], a = q.x - q.w / 2, b = q.x + q.w / 2, c = new THREE.Color(), ys = i => { const s = q.s1 - q.L + q.L * i / n; return [base(s) + wh(q, s) + .02, -s, base(s) - .6] };
    const quad = (A, B, D, E, col) => { P.push(...A, ...B, ...D, ...B, ...E, ...D); c.set(col).convertSRGBToLinear(); for (let i = 0; i < 6; i++)C.push(c.r, c.g, c.b) };
    for (let i = 0; i < n; i++) { const [y0, z0, l0] = ys(i), [y1, z1, l1] = ys(i + 1), e = .32, col = i === n - 1 || i === n - 4 ? q.c : '#f4f8ff';
      quad([a, y0, z0], [a + e, y0, z0], [a, y1, z1], [a + e, y1, z1], q.c); quad([b - e, y0, z0], [b, y0, z0], [b - e, y1, z1], [b, y1, z1], q.c); quad([a + e, y0, z0], [b - e, y0, z0], [a + e, y1, z1], [b - e, y1, z1], col);
      quad([a, l0, z0], [a, y0, z0], [a, l1, z1], [a, y1, z1], '#a9cdf5'); quad([b, y0, z0], [b, l0, z0], [b, y1, z1], [b, l1, z1], '#a9cdf5') }
    const [y, z, l] = ys(n); quad([a, y, z], [b, y, z], [a, l, z], [b, l, z], '#8fb9ea');
    const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); t.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); t.computeVertexNormals();
    const g = new THREE.Group(), m = new THREE.Mesh(t, vcs); m.castShadow = m.receiveShadow = true; g.add(m);
    if (!q.flat) for (const x of [a - .3, b + .3]) { const f = new THREE.Mesh(merge([[cyl(.06, .06, 3.4, 6), '#f7fbff', [0, 1.7, 0]], [box(1.1, .7, .06), q.c, [.55, 3, 0]]]), vc); f.position.set(x, y - .6, z); g.add(f) }
    return g;
  }
  const vcs = std(0xffffff, { vertexColors: true, side: THREE.DoubleSide });
  function railMesh(r) {
    const a = base(r.s0) + RAILH, b = base(r.s1) + RAILH, ln = Math.hypot(r.s1 - r.s0, b - a), col = ['#e8466a', '#ffc533', '#a9683a'][r.type], L = [];
    if (r.type === 2) L.push([cyl(.32, .32, ln, 12), col, [0, -.3, 0], [Math.PI / 2, 0, 0]], [box(.3, .05, ln), '#f7fbff', [0, .0, 0]]);
    else if (r.type) L.push([box(1.2, .4, ln), '#2f8cff', [0, -.24, 0]], [box(1.3, .08, ln), '#eaf2ff', [0, -.045, 0]], [box(.14, .1, ln), col, [.6, -.04, 0]], [box(.14, .1, ln), col, [-.6, -.04, 0]]); else L.push([cyl(.13, .13, ln, 10), col, [0, -.13, 0], [Math.PI / 2, 0, 0]]);
    const n = Math.ceil(ln / 6); for (let i = 0; i <= n; i++)L.push([box(.14, 1.2, .14), '#33506e', [0, -.8, (i / n - .5) * (ln - 1)]]);
    const m = new THREE.Mesh(merge(L), vc); m.position.set(r.x, (a + b) / 2, -(r.s0 + r.s1) / 2); m.rotation.x = Math.atan2(b - a, r.s1 - r.s0); m.castShadow = true; return m;
  }
  function update(s, all) {
    const a = Math.floor((s - 60) / CH), b = Math.floor((s + 330) / CH);
    for (const [k, c] of chunks) if (k < a || k > b + 1) { drop(c); chunks.delete(k) }
    for (let k = a; k <= b; k++)if (!chunks.has(k) && (k + 1) * CH < end() - 2) { build(k); if (!all) break }
  }

  /* ---- Himmel und Licht ---- */
  const TH = {
    nacht: { top: '#0a1f6e', mid: '#2559c4', low: '#8fc0f2', sun: '#dfeaff', si: .8, hs: '#7fb0ff', hg: '#8a9fd8', hi: .7, st: 1, au: 1, fog: [90, 420], dir: [-28, 42, 26] },
    abend: { top: '#1b3f9e', mid: '#d8708e', low: '#ffc98f', sun: '#ffd0a0', si: 1.15, hs: '#a9b8ff', hg: '#d99ab0', hi: .68, st: .25, au: 0, fog: [90, 400], dir: [34, 22, -40] },
    tag: { top: '#1670d8', mid: '#5fb4f2', low: '#d5f0ff', sun: '#fff2d8', si: 1.2, hs: '#bfe0ff', hg: '#b9cdf0', hi: .66, st: 0, au: 0, fog: [120, 460], dir: [-30, 45, -18] },
    arena: { top: '#050d33', mid: '#12348a', low: '#4d86d6', sun: '#fff3d0', si: 1.25, hs: '#5f8ff0', hg: '#5468b0', hi: .6, st: 1, au: .75, fog: [110, 430], dir: [30, 48, 22] },
    neon: { top: '#160838', mid: '#5b1f9e', low: '#ff6fc0', sun: '#ffd6f5', si: .95, hs: '#b48cff', hg: '#a070d0', hi: .72, st: 1, au: .9, fog: [90, 410], dir: [-26, 40, 24] },
    rosa: { top: '#5a6fd8', mid: '#f3a6cf', low: '#ffe6cf', sun: '#ffe0c8', si: 1.1, hs: '#d9d0ff', hg: '#e6b8cc', hi: .66, st: .1, au: 0, fog: [110, 440], dir: [30, 30, -30] },
    gold: { top: '#2f7fc4', mid: '#8fd0e0', low: '#fff0b8', sun: '#ffe2a0', si: 1.25, hs: '#cfeaff', hg: '#d8c8a8', hi: .62, st: 0, au: 0, fog: [110, 450], dir: [-34, 28, -26] },
    sturm: { top: '#33577f', mid: '#7f9fbd', low: '#cfdeea', sun: '#eef4ff', si: .62, hs: '#c5d8ea', hg: '#93a7c2', hi: .62, st: 0, au: 0, fog: [40, 240], dir: [-20, 45, 10] }
  };
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 42, bottom: -32, near: 1, far: 150 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  const fill = new THREE.DirectionalLight(0xffe2c0, .55); scene.add(hemi, sun, sun.target, fill, fill.target); scene.fog = new THREE.Fog(0xffffff, 80, 400);
  const skyM = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, st: { value: 1 }, au: { value: 1 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform float t,st,au;uniform vec3 top,mid,low;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(low,mid,smoothstep(-.05,.22,y));c=mix(c,top,smoothstep(.15,.65,y));
    vec2 q=v.xz/(max(y,.02)+.35);vec2 g=q*46.;float s=h(floor(g));float r=length(fract(g)-.5-.3*(vec2(h(floor(g)+3.),h(floor(g)+7.))-.5));c+=st*step(.965,s)*smoothstep(.13,.02,r)*smoothstep(.08,.3,y)*vec3(1.);
    float w=n(q*1.6+vec2(t*.03,0))*2.2;float b=smoothstep(.12,0.,abs(sin(q.x*1.7+w+t*.02)*.6+q.y*.25+.1)-.08);float ray=.55+.45*n(vec2(q.x*26.+w*4.,t*.25));
    c+=au*b*ray*smoothstep(.1,.35,y)*smoothstep(1.,.5,y)*mix(vec3(.05,.75,.55),vec3(.25,.35,.9),n(q*2.+3.))*.85;
    float cl=smoothstep(.55,.85,n(q*vec2(2.,5.)+vec2(t*.01,0)));c=mix(c,low,cl*.3*smoothstep(.03,.25,y));gl_FragColor=vec4(c,1.);}`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), skyM); sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);
  /* Bergkette: Ring mit Graten */
  const mtM = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), mt = new THREE.Mesh(new THREE.BufferGeometry(), mtM); mt.frustumCulled = false; scene.add(mt);
  function mountains(T) {
    const P = [], C = [], L = new V3(...T.dir).normalize(), low = new THREE.Color(T.low), mid = new THREE.Color(T.mid), snow = new THREE.Color(T.sun), top = new THREE.Color(T.top), n = 96, rows = 6, pt = (i, j, k) => {
      const ii = i % n, a = ii / n * Math.PI * 2, pk = Math.abs(Math.sin(a * 6 + k * 2 + Math.sin(a * 3) * 1.5)) * .55 + Math.abs(Math.sin(a * 17 + k)) * .3 + hash(ii + k * 40) * .22, f = j / rows, r = (k ? 640 : 520) + f * 130 + (hash(ii * 3 + j * 17 + k) - .5) * 34;
      return new V3(Math.cos(a) * r, -210 + ((k ? 215 : 165) + pk * (k ? 150 : 85)) * Math.pow(f, 1.1) * (1 - (hash(ii * 7 + j) - .5) * .2 * (1 - f)), Math.sin(a) * r)
    };
    for (const k of [1, 0]) for (let i = 0; i < n; i++)for (let j = 0; j < rows; j++) { const a = pt(i, j, k), b = pt(i + 1, j, k), c = pt(i, j + 1, k), d = pt(i + 1, j + 1, k); for (const tr of [[a, c, b], [b, c, d]]) { const nn = tr[1].clone().sub(tr[0]).cross(tr[2].clone().sub(tr[0])).normalize(); if (nn.y < 0) nn.negate(); const l = clamp(nn.dot(L) * 1.1 + .1, 0, 1), sn = j > 2 || hash(i + j * 9) > .7 ? .95 : .4, col = top.clone().lerp(mid, .38).lerp(snow, l * sn * .8).lerp(low, k ? .34 : .08).lerp(low, clamp(.75 - j / 4, 0, .75)); for (const v of tr) { P.push(v.x, v.y, v.z); C.push(col.r, col.g, col.b) } } }
    mt.geometry.dispose(); mt.geometry = new THREE.BufferGeometry(); mt.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); mt.geometry.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); mtM.side = THREE.DoubleSide;
  }
  function setTheme(k) {
    const T = TH[k], U = skyM.uniforms, li = c => new THREE.Color(c).convertSRGBToLinear(); U.top.value = new THREE.Color(T.top); U.mid.value = new THREE.Color(T.mid); U.low.value = new THREE.Color(T.low); U.st.value = T.st; U.au.value = T.au;
    sun.color = li(T.sun); sun.intensity = T.si; hemi.color = li(T.hs); hemi.groundColor = li(T.hg); hemi.intensity = T.hi; scene.fog.color = li(T.low).lerp(li(T.mid), .35); scene.fog.near = T.fog[0]; scene.fog.far = T.fog[1]; mountains(T); sun.userData.d = T.dir;
  }
  function follow(cam, p, t, ride) {
    skyM.uniforms.t.value = t; sky.position.copy(cam.position); mt.position.set(cam.position.x, cam.position.y - (ride ? 92 : 45), cam.position.z); fill.intensity = ride ? .16 : .5;
    fill.position.set(cam.position.x - 3, cam.position.y + 3, cam.position.z); fill.target.position.copy(p); const d = sun.userData.d; sun.target.position.copy(p); sun.position.set(p.x + d[0], p.y + d[1], p.z + d[2]);
    for (const q of stars) if (q.m && !q.got) q.m.rotation.y = t * 2.5 + q.s;
  }
  return { scene, BASE, HALF, RAILH, GATE, gate, reset, setFinish, seg, jumps, railSet, starRow, end, base, h, wedgeAt, update, follow, std, tex, merge, box, cone, cyl, ball,
    bigAir() { seg(14, -.5); seg(66, -.5); seg(10, BASE); seg(16, BASE); const s1 = end(); wedges.push({ x: 0, s1, L: 24, w: 11, R: 9.2, c: 0xe8466a, z: 3 }); slope = -.1; seg(24, -.12); seg(8, -.55); seg(130, -.55); seg(30, BASE); seg(420, BASE) },
    get wedges() { return wedges }, get rails() { return rails }, get stars() { return stars }, get gates() { return gates }, get finish() { return finish } };
})();
