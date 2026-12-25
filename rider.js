/* Fahrer: Plüschtier mit Fell-Schalen, Strickpulli und einfacher Gelenk-Kinematik.
   Lokale Punkte sind [vorwärts, hoch, rechts]. */
const ANIMALS = {
  fuchs: { n: 'Fuchs', c: '#ff8330', b: '#fff6ea', e: '#3a2018', cost: 0 }, baer: { n: 'Eisbär', c: '#eef0ea', b: '#ffffff', e: '#d9d5cc', cost: 0 },
  hase: { n: 'Hase', c: '#a98f80', b: '#f7ece2', e: '#e9a9a5', cost: 80 }, wasch: { n: 'Waschbär', c: '#8b909c', b: '#f2f2f2', e: '#33363f', cost: 160 },
  wolf: { n: 'Wolf', k: 'fuchs', c: '#77839a', b: '#f1f4fa', e: '#2b3140', cost: 90 }, polar: { n: 'Polarfuchs', k: 'fuchs', c: '#e9f1fb', b: '#ffffff', e: '#9fb6d6', cost: 120 },
  braun: { n: 'Braunbär', k: 'baer', c: '#8a5635', b: '#e8c9a0', e: '#5b3420', cost: 60 }, schnee: { n: 'Schneehase', k: 'hase', c: '#f3f5fa', b: '#ffffff', e: '#f0a9b8', cost: 110 },
  panda: { n: 'Panda', k: 'wasch', c: '#f4f4f0', b: '#ffffff', e: '#23252d', o: '#23252d', bob: 1, cost: 200 }, rot: { n: 'Roter Panda', k: 'wasch', c: '#c4532a', b: '#fff1e0', e: '#5a2015', o: '#fff1e0', l: '#3a1a16', cost: 240 } };
const SWEATERS = [['Bergsee', '#1f6f9c', '#f2f7ff', 0], ['Himbeere', '#c42c56', '#ffe3ea', 0], ['Tanne', '#1d7a5c', '#fff1c9', 40], ['Mitternacht', '#1b2450', '#ffc533', 70], ['Apricot', '#ee7d3b', '#fff4e6', 70], ['Schneefeld', '#eef3fa', '#e8466a', 120],
  ['Ringel', '#f6f1e4', '#24508f', 30, 'ringel'], ['Karo', '#a3243b', '#2a1a2c', 60, 'karo'], ['Pünktchen', '#7a4bb8', '#ffe27a', 60, 'punkt'], ['Zickzack', '#0f8f8a', '#ffd9b0', 80, 'zack'], ['Herzchen', '#ff9dbb', '#ffffff', 100, 'herz'], ['Neon', '#15182b', '#5dffb0', 150, 'zack']];
const HEART = ['.##.##..', '#######.', '#######.', '.#####..', '..###...', '...#....'];
const PATTERN = { ringel: (x, y) => y % 6 < 3, karo: (x, y) => ((x >> 2) + (y >> 2)) % 2, punkt: (x, y) => (x % 8 < 2 && y % 8 < 2) || ((x + 4) % 8 < 2 && (y + 4) % 8 < 2), zack: (x, y) => (y + Math.abs(x % 8 - 4)) % 8 < 3, herz: (x, y) => HEART[y % 8] && HEART[y % 8][x % 8] === '#' };
const HATS = [['Nur Brille', '#ff5a1f', '#ffffff', 0], ['Nikolausmütze', '#d3263f', '#ffffff', 0], ['Bommelmütze', '#1f6f9c', '#ffc533', 40], ['Helm', '#20283a', '#ffc533', 60], ['Kopfhörer', '#ff4f8b', '#20283a', 90], ['Partyhut', '#7a4bb8', '#ffe27a', 90], ['Krone', '#ffc533', '#e8466a', 250]];
const SCARVES = [['Himbeerrot', '#e8466a', '#ffffff', 0], ['Eisblau', '#4fb3ff', '#ffffff', 0], ['Tannengrün', '#1d8a5c', '#ffe9b0', 25], ['Lila', '#8a55d6', '#ffd6f2', 25], ['Schwarzgelb', '#20283a', '#ffc533', 40]];
const BACKS = [['Nichts', '#24485a', '#24485a', 0], ['Rucksack', '#2f8cff', '#ffc533', 50], ['Umhang', '#c42c56', '#ffc533', 110], ['Flügel', '#ffffff', '#bfe0ff', 180]];
const SKIS = [['Orange', '#ff7a2f', '#ffd23c', 0], ['Türkis', '#18b8a6', '#0b3f52', 0], ['Pink', '#ff4f8b', '#fff', 50], ['Gold', '#ffc533', '#e8466a', 150], ['Eis', '#bfe6ff', '#3d7be0', 40], ['Limette', '#a6e22e', '#20283a', 60], ['Galaxie', '#4b2a9b', '#ff7ad9', 120], ['Zuckerstange', '#ffffff', '#e0283f', 90]];

const furMats = {};
/* lite: weniger Fell-Schalen, für die Mitfahrer */
function makeRider(lite) {
  const { std, tex, merge, box, cone, cyl, ball } = World;
  const root = new THREE.Group(), tilt = new THREE.Group(), flip = new THREE.Group(), yaw = new THREE.Group(), body = new THREE.Group();
  const PV = .95; flip.position.y = PV; body.position.y = -PV; root.add(tilt); tilt.add(flip); flip.add(yaw); yaw.add(body); World.scene.add(root); root.scale.setScalar(1.12);
  const noise = tex(128, 128, (g, w) => { const d = g.createImageData(w, w); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.pow(Math.random(), .8) * 255; d.data[i + 3] = 255 } g.putImageData(d, 0, 0) }); noise.encoding = THREE.LinearEncoding; noise.magFilter = THREE.LinearFilter;
  const NS = 11, mats = furMats, FS = lite ? [0, 3, 6, 9] : [...Array(NS + 1).keys()];
  function fur(col, rep) {
    const k = col + rep; if (mats[k]) return mats[k]; const c = new THREE.Color(col).convertSRGBToLinear(), t = noise.clone(); t.needsUpdate = true; t.repeat.set(rep, rep * .6);
    return mats[k] = [...Array(NS + 1)].map((_, i) => { const m = std(0xffffff, { roughness: 1 }); m.color.copy(c).multiplyScalar(lerp(.68, 1.3, i / NS)); if (i) { m.alphaMap = t; m.alphaTest = .28 + .62 * i / NS } return m });
  }
  /* Fellkugel: mehrere Schalen übereinander */
  function furBall(r, col, len = .06, k = [1, 1, 1], rep = 2.4) { const g = new THREE.Group(), geo = ball(1, 28, 20), M = fur(col, rep); for (const i of FS) { const m = new THREE.Mesh(geo, M[i]), q = r + len * i / NS; m.scale.set(q * k[0], q * k[1], q * k[2]); m.castShadow = !i; g.add(m) } return g }
  const mesh = (geo, mat, p = [0, 0, 0], par) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.castShadow = true; par && par.add(m); return m };
  const lin = c => new THREE.Color(c).convertSRGBToLinear();
  function knit(a, b, kind) {
    return tex(256, 256, (g) => {
      g.fillStyle = a; g.fillRect(0, 0, 256, 256); const u = 8, px = (x, y, c = b) => { g.fillStyle = c; g.beginPath(); g.moveTo(x * u, y * u); g.lineTo(x * u + 4, y * u + 3); g.lineTo(x * u + 8, y * u); g.lineTo(x * u + 8, y * u + 5); g.lineTo(x * u + 4, y * u + 8); g.lineTo(x * u, y * u + 5); g.fill() };
      if (kind) { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (PATTERN[kind](x, y)) px(x, y) } else for (let x = 0; x < 32; x++) { px(x, 1); if (x % 2) px(x, 3); const z = Math.abs(x % 8 - 4); px(x, 5 + z); px(x, 6 + z); if (x % 4 === 0) px(x, 11); px(x, 24); if (x % 2) px(x, 26); const q = Math.abs(x % 4 - 2); px(x, 28 + q) }
      if (!kind) for (const cx of [4, 12, 20, 28]) for (let d = -3; d <= 3; d++) { px(cx + d, 17); px(cx, 17 + d); if (Math.abs(d) < 3) { px(cx + d, 17 + d); px(cx + d, 17 - d) } }
      g.fillStyle = '#0002'; for (let y = 0; y < 256; y += 8)g.fillRect(0, y + 6, 256, 2);
    }, 2, 1);
  }
  let P = {}, look = {};
  function build(l) {
    look = l; while (body.children.length) body.remove(body.children[0]); const A = ANIMALS[l.animal], kind = A.k || l.animal, SC = SCARVES[l.scarf || 0], hat = l.hat || 0, back = l.back || 0, [, sa, sb] = SWEATERS[l.sweater], [, k1, k2] = SKIS[l.ski];
    const wool = std(0xffffff, { map: knit(sa, sb, SWEATERS[l.sweater][4]), roughness: 1 }), sleeve = wool, dark = std(lin('#1c2230')), boot = std(lin('#ffc533'), { roughness: .5 }), white = std(0xffffff, { roughness: .25 }), scarf = std(lin(SC[1]), { roughness: 1 });
    P = { arms: [], legs: [], feet: [], poles: [] };
    // Rumpf
    P.torso = new THREE.Group(); body.add(P.torso);
    const pr = [[.02, -.36], [.3, -.36], [.4, -.31], [.41, -.2], [.39, 0], [.33, .2], [.24, .33], [.12, .4], [.02, .41]].map(p => new THREE.Vector2(...p)), tg = new THREE.LatheGeometry(pr, 30); mesh(tg, wool, [0, 0, 0], P.torso).scale.z = .88;
    mesh(new THREE.TorusGeometry(.375, .06, 10, 28), std(lin(sb), { roughness: 1 }), [0, -.33, 0], P.torso).rotation.x = Math.PI / 2; P.torso.children[1].scale.y = .9;
    const sc = mesh(new THREE.TorusGeometry(.23, .115, 12, 26), scarf, [0, .36, 0], P.torso); sc.rotation.x = Math.PI / 2 - .1;
    P.tails = [0, 1].map(i => { const g = new THREE.Group(); g.position.set(.1 + i * .09, .34, .26); P.torso.add(g); for (let j = 0; j < 5; j++)mesh(box(.15, .13, .05), j % 2 ? std(lin(SC[2])) : scarf, [0, -.06 - j * .125, .02], g); g.visible = !back; return g });
    // Rücken
    if (back) {
      const m1 = std(lin(BACKS[back][1]), { roughness: .8 }), m2 = std(lin(BACKS[back][2]), { roughness: .6 });
      if (back === 1) { mesh(ball(.27, 20, 14), m1, [0, .04, .42], P.torso).scale.set(1, 1.15, .72); mesh(ball(.17, 16, 12), m2, [0, -.06, .57], P.torso).scale.set(1, .8, .6); mesh(cyl(.09, .09, .52, 14), m2, [0, .37, .42], P.torso).rotation.z = Math.PI / 2 }
      else if (back === 2) { P.cape = new THREE.Group(); P.cape.position.set(0, .3, .3); P.torso.add(P.cape); mesh(cyl(.24, .5, .9, 20), m1, [0, -.45, .02], P.cape).scale.z = .1; mesh(cyl(.5, .515, .08, 20), m2, [0, -.88, .02], P.cape).scale.z = .12 }
      else P.wings = [1, -1].map(s => { const g = new THREE.Group(); g.position.set(s * .1, .12, .36); P.torso.add(g); for (let i = 0; i < 4; i++) { const f = mesh(ball(.3 - i * .035, 14, 10), i % 2 ? m2 : m1, [s * (.3 - i * .035), .2 - i * .13, .03 + i * .025], g); f.scale.set(1.15, .34, .16); f.rotation.z = s * (.65 - i * .3) } return g });
    }
    // Schwanz
    P.tail = new THREE.Group(); P.tail.position.set(0, -.25, .33); P.torso.add(P.tail);
    if (!A.bob && (kind === 'fuchs' || kind === 'wasch')) { const ring = kind === 'wasch'; for (let i = 0; i < 6; i++) { const b = furBall([.1, .15, .18, .18, .15, .09][i], ring ? (i % 2 ? A.e : A.c) : i > 3 ? A.b : A.c, .05); b.position.set(0, i * .06 + i * i * .012, .08 + i * .13); P.tail.add(b) } } else P.tail.add(furBall(kind === 'hase' ? .13 : .1, A.b, .06));
    // Kopf
    const hd = P.head = new THREE.Group(); body.add(hd); const add = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); hd.add(o); return o };
    add(furBall(.4, A.c, .06, [1.03, .97, .95], 3), 0, 0, 0);
    const fox = kind === 'fuchs', w = kind === 'wasch', ha = kind === 'hase';
    // Kopfbedeckung
    if (hat) {
      const m1 = std(lin(HATS[hat][1]), { roughness: hat === 3 || hat === 6 ? .25 : 1, metalness: hat === 6 ? .4 : 0 }), m2 = std(lin(HATS[hat][2]), { roughness: .8 }), dome = r => new THREE.SphereGeometry(r, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), ringAt = (r, t, m, y) => { mesh(new THREE.TorusGeometry(r, t, 10, 28), m, [0, y, .03], hd).rotation.x = Math.PI / 2 };
      if (hat === 1) { ringAt(.33, .075, m2, .34); mesh(cone(.34, .62, 22), m1, [0, .64, .06], hd).rotation.x = .18; add(furBall(.09, '#ffffff', .04), 0, .96, .13) }
      else if (hat === 2) { mesh(dome(.37), m1, [0, .3, .03], hd); ringAt(.35, .065, m2, .33); add(furBall(.1, HATS[2][2], .06), 0, .72, .03) }
      else if (hat === 3) { mesh(dome(.45), m1, [0, .17, .04], hd); mesh(box(.09, .03, .6), m2, [0, .6, .05], hd) }
      else if (hat === 4) { mesh(new THREE.TorusGeometry(.5, .045, 10, 30, Math.PI), m2, [0, .04, .05], hd); for (const s of [1, -1]) mesh(cyl(.15, .15, .12, 20), m1, [s * .49, .02, .05], hd).rotation.z = Math.PI / 2 }
      else if (hat === 5) { mesh(cone(.22, .52, 20), m1, [0, .66, .03], hd); ringAt(.2, .03, m2, .44); ringAt(.12, .025, m2, .65); add(furBall(.06, HATS[5][2], .05), 0, .94, .03) }
      else { mesh(cyl(.27, .24, .17, 22), m1, [0, .48, .03], hd); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, x = Math.sin(a) * .23, z = -Math.cos(a) * .23 + .03; mesh(cone(.075, .2, 8), m1, [x, .64, z], hd); mesh(ball(.035, 8, 6), m2, [x, .75, z], hd) } }
    }
    for (const s of [1, -1]) {
      if (fox || w) add(furBall(.17, A.b, .06, [1, .85, 1]), s * .25, -.17, -.2);
      if (w) add(furBall(.13, A.e, .03, [1.25, .85, .7]), s * .18, .03, -.32, 0, 0, s * .4);
      // Ohren
      if (fox) { add(furBall(.17, A.c, .04, [.8, 1.5, .45]), s * .27, .42, .02, 0, 0, -s * .3); add(furBall(.1, A.e, .03, [.8, 1.3, .5]), s * .33, .6, .02, 0, 0, -s * .3); add(furBall(.09, A.b, .02, [.8, 1.5, .4]), s * .26, .4, -.08, 0, 0, -s * .3) }
      else if (ha) { P['ear' + s] = new THREE.Group(); add(P['ear' + s], s * .15, .32, .04, .15, 0, -s * .22); const e = furBall(.13, A.c, .04, [.85, 2.7, .5]); e.position.y = .34; const i = furBall(.075, A.e, .01, [.9, 3.2, .4]); i.position.set(0, .34, -.05); P['ear' + s].add(e, i) }
      else { add(furBall(.13, A.o || A.c, .05, [1, 1, .6]), s * .31, .31, .03); add(furBall(.07, w ? A.e : A.e, .02, [1, 1, .5]), s * .31, .31, -.06) }
      // Augen
      const e = new THREE.Group(); add(e, s * .165, .065, -.36, -.05, -s * .3, 0); mesh(ball(.108, 20, 16), white, [0, 0, 0], e); mesh(ball(.058, 16, 12), std(lin(fox ? '#5aa02c' : w ? '#d9922b' : ha ? '#6b3fa0' : '#2a86d1'), { roughness: .2 }), [0, -.01, -.065], e); mesh(ball(.034, 12, 10), dark, [0, -.01, -.098], e); mesh(ball(.013, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), [.018, .015, -.13], e);
      const lid = mesh(new THREE.SphereGeometry(.119, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(lin(w ? A.e : A.c).multiplyScalar(.8), { roughness: 1 }), [0, 0, 0], e); (P.lids = P.lids || []).push(lid);
    }
    const mz = fox ? [.85, .7, 1.5] : [1.1, .8, .95]; add(furBall(.175, A.b, .045, mz), 0, -.16, fox ? -.46 : -.38); if (ha) for (const s of [1, -1]) mesh(box(.055, .1, .03), white, [s * .032, -.29, -.5], hd);
    const nz = fox ? -.74 : -.575; mesh(ball(.062, 14, 10), std(lin(ha ? '#e88a92' : '#1c1a22'), { roughness: .25 }), [0, -.1, nz], hd).scale.set(1.25, .85, .8);
    // Skibrille auf der Stirn
    const gg = new THREE.Group(); add(gg, 0, .275, -.32, .5); const plate = (w, h, d) => { const q = new THREE.Shape(), r = h * .42; w /= 2; h /= 2; q.moveTo(-w + r, -h); q.lineTo(-.05, -h); q.lineTo(0, -h + .035); q.lineTo(.05, -h); q.lineTo(w - r, -h); q.quadraticCurveTo(w, -h, w, -h + r); q.lineTo(w, h - r); q.quadraticCurveTo(w, h, w - r, h); q.lineTo(-w + r, h); q.quadraticCurveTo(-w, h, -w, h - r); q.lineTo(-w, -h + r); q.quadraticCurveTo(-w, -h, -w + r, -h); const g = new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 3, curveSegments: 8 }), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) - d + a.getX(i) ** 2 * 1.1); g.computeVertexNormals(); return g }; mesh(plate(.6, .23, .13), std(0xffffff, { roughness: .5 }), [0, 0, 0], gg); mesh(plate(.5, .15, .03), std(lin('#ff5a1f'), { roughness: .12, metalness: .35, emissive: 0x6a1800 }), [0, 0, -.125], gg);
    const st = mesh(new THREE.TorusGeometry(.4, .038, 8, 36), scarf, [0, .22, .02], hd); st.rotation.x = Math.PI / 2 - .3; st.scale.set(1.03, .97, 1.5);
    // Gliedmassen
    for (const s of [1, -1]) {
      const a = { u: mesh(cyl(.118, .125, 1, 14), sleeve, undefined, body), l: mesh(cyl(.115, .118, 1, 14), sleeve, undefined, body), j: mesh(ball(.12), sleeve, undefined, body), k: mesh(ball(.13), sleeve, undefined, body), h: mesh(ball(.125), dark, undefined, body) }; P.arms.push(a);
      const L = { t: furBall(.5, A.l || (A.bob ? A.e : A.c), .16, [.36, 1, .36], 2), b: furBall(.5, A.l || (A.bob ? A.e : A.c), .13, [.3, 1, .3], 2) }; body.add(L.t, L.b); P.legs.push(L);
      const f = new THREE.Group(); f.rotation.order = 'YXZ'; body.add(f); mesh(cyl(.125, .14, .26, 16), boot, [0, .19, .02], f); mesh(ball(.14), boot, [0, .1, -.08], f).scale.set(1, .75, 1.45); mesh(box(.2, .05, .34), dark, [0, .025, -.02], f);
      const M = c => std(lin(c), { roughness: .35 }); mesh(box(.17, .035, 1.7), M(k1), [0, -.01, 0], f); mesh(box(.172, .036, .5), M(k2), [0, -.009, .05], f);
      for (const e of [1, -1]) { const t1 = mesh(box(.17, .035, .2), M(k1), [0, .03, -e * .925], f); t1.rotation.x = e * .42; const t2 = mesh(box(.15, .033, .15), M(k2), [0, .11, -e * 1.07], f); t2.rotation.x = e * .75 } P.feet.push(f);
      const p = new THREE.Group(); body.add(p); mesh(cyl(.016, .012, 1, 6), white, [0, -.42, 0], p); mesh(cyl(.05, .05, .02, 10), scarf, [0, -.84, 0], p); mesh(cyl(.03, .03, .16, 8), scarf, [0, .05, 0], p); P.poles.push(p);
    }
    P.o = {};
  }
  const v = p => new V3(p[2], p[1], -p[0]), UP = new V3(0, 1, 0), tmp = new V3();
  function span(m, a, b, k = 1) { m.position.copy(a).add(b).multiplyScalar(.5); tmp.copy(b).sub(a); const l = tmp.length() || .01; m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(l)); m.scale.set(1, l * k, 1) }
  const POSES = {
    ride: { hr: [.3, -.32, .55], hl: [.3, -.32, -.55] }, idle: { c: .15, hr: [.18, -.36, .66], hl: [.18, -.36, -.66], sp: .07 }, air: { hr: [.15, .05, .75], hl: [.15, .05, -.75] },
    safety: { c: 1, hr: 'f0', hl: [.1, .35, -.75] }, mute: { c: 1, hr: 'g.35', hl: [-.2, .4, -.7], cr: .35 }, japan: { c: 1, hr: 'f-.25', hl: [.3, .5, -.6], back: .4, pt: -.35 }, tail: { c: .9, hr: 'f-.8', hl: [.35, .4, -.6], pt: .4 }, nose: { c: .95, hr: 'f.8', hl: [-.35, .4, -.6], pt: -.15 }, truck: { c: .9, hr: 'f.8', hl: 'g.8', pt: .55 },
    eagle: { c: 0, hr: [0, .4, .85], hl: [0, .4, -.85], sp: .55 }, daffy: { c: 0, hr: [-.1, .2, .8], hl: [.2, .2, -.8], da: .7 }, chair: { c: .55, hr: [-.22, .55, .3], hl: [-.22, .55, -.3], back: -.45, pt: .35, lean: -.55 },
    pnose: { c: .55, hr: [0, .2, .8], hl: [0, .2, -.8], pt: -.22 }, ptail: { c: .55, hr: [0, .2, .8], hl: [0, .2, -.8], pt: .22 }, rail: { c: .55, hr: [0, .15, .82], hl: [0, .15, -.82] },
    fall: { c: .3, hr: [.4, .5, .7], hl: [-.4, .6, -.7], sp: .3, da: .5, cr: -.4 }, win: { c: .1, hr: [.1, .85, .45], hl: [.1, .85, -.45], sp: .06 } };
  /* st: {pose, crouch, air, yaw, flip, th, roll, t, wild} */
  function pose(st, dt) {
    const p = POSES[st.pose] || POSES.ride, o = P.o, q = 1 - Math.exp(-13 * dt), to = (k, x) => o[k] = o[k] === undefined ? x : o[k] + (x - o[k]) * q;
    const c = to('c', p.c ?? st.crouch), sp = to('sp', p.sp || 0), da = to('da', p.da || 0), cx = to('cx', p.cr || 0), bk = to('bk', p.back || 0), pt = to('pt', p.pt || 0), le = to('le', p.lean ?? .12 + .42 * c), lf = to('lf', st.air ? .1 + .38 * c : 0);
    const br = Math.sin(st.t * 2.2) * .008, hip = [-.14 * c, .68 - .2 * c + (st.air ? .06 : 0), 0], ch = [hip[0] + Math.sin(le) * .36, hip[1] + Math.cos(le) * .36 + br, 0];
    P.torso.position.set(0, (hip[1] + ch[1]) / 2 + .03, -(hip[0] + ch[0]) / 2); P.torso.rotation.x = -le;
    const nk = [ch[0] + Math.sin(le) * .2 + .05, ch[1] + Math.cos(le * .6) * .56, 0]; P.head.position.set(0, nk[1], -nk[0]);
    P.head.rotation.set(to('hx', st.air ? -.25 : .02 + br * 2), to('hy', st.look || 0), to('hz', (st.roll || 0) * .4));
    P.lids.forEach(l => l.rotation.x = to('lid', st.pose === 'fall' ? -1.5 : st.blink ? -1.4 : st.air ? .75 : .3));
    P.tail.rotation.set(.25 + (st.air ? .5 : 0), Math.sin(st.t * 3) * .22, 0); P.tails.forEach((g, i) => g.rotation.set(-(st.wild * .9 + .1) - Math.sin(st.t * 13 + i) * .12 * st.wild, 0, Math.sin(st.t * 9 + i * 2) * .1 * st.wild));
    if (P.cape) P.cape.rotation.x = -.3 - st.wild * .75 - Math.sin(st.t * 9) * .1 * st.wild;
    if (P.wings) P.wings.forEach((g, i) => g.rotation.y = (i ? 1 : -1) * (.3 + Math.sin(st.t * (st.air ? 16 : 2.5)) * (st.air ? .45 : .1)));
    if (P.ear1) for (const s of [1, -1]) P['ear' + s].rotation.x = .1 + st.wild * .8 + Math.sin(st.t * 10 + s) * .1 * st.wild;
    const F = [1, -1].map(s => [s * da * .7 - bk, .05 + lf + Math.abs(da) * .1, s * (.16 + sp)]);
    const ang = i => { const s = i ? -1 : 1; return [pt + s * da * .8, -s * cx * .55] }, ski = (i, d) => { const [a, w] = ang(i), f = F[i]; return [f[0] + Math.cos(a) * Math.cos(w) * d, f[1] + Math.sin(a) * d, f[2] + Math.sin(w) * d] };
    const hand = t => typeof t === 'string' ? ski(t[0] === 'g' ? 1 : 0, parseFloat(t.slice(1))) : [ch[0] + t[0], ch[1] + t[1], t[2]];
    [0, 1].forEach(i => {
      const s = i ? -1 : 1, f = F[i], [a, w] = ang(i), foot = P.feet[i]; foot.position.copy(v(f)); foot.rotation.set(a, -w, 0);
      const H = hand(i ? p.hl : p.hr), k = 'h' + i; o[k] = o[k] ? o[k].map((x, j) => x + (H[j] - x) * q) : H; const hv = v(o[k]), sh = v([ch[0], ch[1] + .1, s * .27]), el = sh.clone().add(hv).multiplyScalar(.5).add(new V3(s * .13, -.06, .05)), A = P.arms[i];
      span(A.u, sh, el); span(A.l, el, hv); A.j.position.copy(sh); A.k.position.copy(el); A.h.position.copy(hv);
      const pl = P.poles[i], grab = typeof (i ? p.hl : p.hr) === 'string'; pl.visible = !grab; pl.position.copy(hv); pl.rotation.set(st.air || st.pose === 'ride' ? .75 + c * .4 : .12, 0, s * .16);
      const hp = v([hip[0], hip[1], s * .15]), an = v([f[0], f[1] + .24, f[2]]), kn = hp.clone().add(an).multiplyScalar(.5).add(new V3(s * .04, .02, -.1 - .16 * c)), L = P.legs[i]; span(L.t, hp, kn, 1.25); span(L.b, kn, an, 1.25);
    });
    tilt.rotation.x = st.th; tilt.rotation.z = st.roll || 0; flip.rotation.x = st.flip; yaw.rotation.y = st.yaw;
  }
  return { root, build, pose };
}
const Rider = makeRider();
