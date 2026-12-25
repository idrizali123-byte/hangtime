/* Spiel: Physik, Tricks, Modi, Oberfläche, Ton */
{
const $ = i => document.getElementById(i), fmt = n => Math.round(n).toLocaleString('de-DE'), dec = n => n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, W = World;

/* ---------- Spielstand ---------- */
let save = { best: {}, book: {}, stars: 0, own: {}, look: { animal: 'fuchs', sweater: 0, ski: 0 }, mode: 'slope', mute: false, runs: 0, day: null };
try { save = Object.assign(save, JSON.parse(localStorage.getItem('hangtime3d') || '{}')) } catch (e) { }
const store = () => { try { localStorage.setItem('hangtime3d', JSON.stringify(save)) } catch (e) { } };

/* ---------- Tricks ---------- */
const GRABS = { KeyQ: ['safety', 'Safety', 'Q'], KeyE: ['mute', 'Mute', 'E'], KeyR: ['japan', 'Japan', 'R'], KeyF: ['tail', 'Tail Grab', 'F'], KeyG: ['nose', 'Nose Grab', 'G'], KeyV: ['truck', 'Truckdriver', 'V'], KeyC: ['eagle', 'Spread Eagle', 'C'], KeyX: ['daffy', 'Daffy', 'X'], KeyZ: ['chair', 'Liegestuhl', 'Y'] };
const GN = {}; for (const k in GRABS) GN[GRABS[k][0]] = GRABS[k][1];
const MULT = ['', '', 'Double ', 'Triple ', 'Quad ', 'Quint '], FAM = { cork: 'Cork', rodeo: 'Rodeo', misty: 'Misty', bio: 'Bio' };
const BOOK = [['Grabs und Posen', Object.values(GRABS).map(v => [v[0], v[1], v[2]])], ['Spins', [180, 360, 540, 720, 900, 1080, 1260, 1440].map(s => ['s' + s, '' + s])],
['Flips', [1, 2, 3].flatMap(n => [['back' + n, MULT[n] + 'Backflip'], ['front' + n, MULT[n] + 'Frontflip']])], ['Off-Axis, Flip und Spin zusammen', Object.keys(FAM).flatMap(f => [1, 2, 3].map(n => [f + n, MULT[n] + FAM[f]]))],
['Rails', [['r5050', '50-50'], ['rslide', 'Rail Slide'], ['rswitch', 'Switch Grind'], ['rnose', 'Nose Press'], ['rtail', 'Tail Press'], ['rout', '270 Out']]], ['Extras', [['switch', 'Switch-Absprung'], ['double', 'Doppel-Grab'], ['pop', 'Perfekter Pop'], ['clean', 'Perfekte Landung']]]];
let fresh = 0; const found = id => { if (!save.book[id]) { save.book[id] = 1; fresh++; stars(5) } };
const stars = n => { save.stars += n; got += n; store() }; let got = 0;

function readAir(a) {
  const f = Math.floor((Math.abs(a.flip) + 70) / 360), back = a.flip > 0, d = a.yaw - a.yaw0, q = Math.round(Math.abs(d) / 90), out = a.rail && q % 2 === 1 && q > 2; let sp = out ? q * 90 : Math.floor((Math.abs(d) + 45) / 180) * 180;
  const ids = [], p = []; let pts = 0;
  if (a.sw && (f || sp)) { p.push('Switch'); ids.push('switch') }
  if (f && sp) { const m = back ? (d > 0 ? 'cork' : 'rodeo') : (d > 0 ? 'misty' : 'bio'); p.push((MULT[f] ?? f + 'x ') + FAM[m] + ' ' + sp); ids.push(m + Math.min(f, 3)) }
  else if (f) { p.push((MULT[f] ?? f + 'x ') + (back ? 'Backflip' : 'Frontflip')); ids.push((back ? 'back' : 'front') + Math.min(f, 3)) } else if (sp) p.push(sp + (out ? ' Out' : ''));
  if (out) ids.push('rout'); else if (sp) ids.push('s' + Math.min(sp, 1440));
  const n = sp / 180; pts += n * 100 * (1 + n * .09) + f * 330 * (1 + f * .12); if (f && sp) pts *= 1.25; if (a.sw) pts *= 1.2;
  const gr = Object.keys(a.grabs).filter(k => a.grabs[k] > .12); for (const k of gr) { pts += 130 + Math.min(a.grabs[k], 2) * 220; ids.push(k) } if (gr.length > 1) ids.push('double');
  if (gr.length) p.push(gr.map(k => GN[k]).join(' + '));
  return { name: p.join(' '), pts, ids, f: back ? f : -f, sp, gr, key: f * (back ? 1 : -1) + '|' + sp + '|' + [...gr].sort().join() };
}

/* ---------- Modi ---------- */
const MODES = {
  slope: ['Slopestyle', 'Rails und Kicker bis ins Ziel. Drei Läufe, der beste zählt vor der Jury.', 'nacht'], air: ['Big Air', 'Eine Riesenschanze, drei Sprünge. Zwei verschiedene Tricks zählen.', 'arena'],
  endless: ['Endlos-Park', 'Der Park hört nie auf. Nach drei Stürzen ist Schluss.', 'abend'], avalanche: ['Lawine', 'Sie holt auf. Nur gelandete Tricks geben dir Schub.', 'sturm'],
  call: ['Trick-Ansage', 'Lande genau den Trick, der oben steht. Es wird immer schwerer.', 'rosa'], train: ['Training', 'Üben ohne Druck. Mit T wird alles zur Zeitlupe.', 'tag'],
  slalom: ['Slalom', 'Fahr durch jedes Tor. Serien bringen mehr, nach drei Fehlern ist Schluss.', 'gold'], hunt: ['Sternenjagd', '45 Sekunden auf der Uhr. Jeder Stern schenkt dir etwas Zeit.', 'rosa'], jam: ['Rail-Jam', '75 Sekunden, nur Rails und Boxen im Neonlicht.', 'neon'] };
const TIMED = { hunt: 45, jam: 75 }; let left = 0, gt = { n: 0, miss: 0, run: 0 };
let mode = save.mode, P, playing = false, paused = false, slow = false, time = 0, score = 0, combo = 0, comboT = 0, seen = {}, lives = 3, runs = [], wait = 0, stats, av, call, keys = {}, charge = 0, rng = Math.random, runT = 0, bot = false;
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rng() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]] } return a };
function course() {
  if (mode === 'slope') { W.railSet([[-8, 0], [0, 1], [8, 2]], 34); W.starRow(0); W.jumps([[-9, 0], [0, 1], [9, 0]]); W.railSet([[-6, 1], [6, 0]], 42); W.jumps([[-9, 1], [0, 2], [9, 1]]); W.starRow(5); W.railSet([[-8, 2], [0, 0], [8, 1]], 38); W.jumps([[-9, 1], [0, 2], [9, 0]]); W.jumps([[-5.5, 2], [5.5, 2]]); W.seg(24, W.BASE); W.setFinish(); W.seg(430, W.BASE) }
  else if (mode === 'air') W.bigAir(); grow();
}
function grow() {
  if (mode === 'slope' || mode === 'air') return;
  while (W.end() < P.s + 480) { const r = rng(), hard = clamp((W.end() - 300) / 2500, 0, 1); // nur von der Strecke abhängig, damit alle dieselbe bekommen
    if (mode === 'slalom') { for (let i = 0; i < 6; i++) { W.seg(30, W.BASE); W.gate((W.gates.length % 2 ? 1 : -1) * (2.5 + hard * 2.5 + rng() * 1.5)) } W.seg(12, W.BASE); if (r < .5) W.jumps([[-9, 0], [0, 1], [9, 0]]); continue }
    if (mode === 'hunt') { W.starRow(rng() * 22 - 11); W.seg(26, W.BASE); if (r < .3) W.jumps(mix([0, 1, 1]).map((z, i) => [(i - 1) * 9, z])); continue }
    if (mode === 'jam') { W.railSet(mix([-8, 0, 8]).map(x => [x, rng() * 3 | 0]), 28 + rng() * 26 | 0); continue }
    if (mode !== 'call' && r < .36) { const xs = mix([-8, 0, 8]).slice(0, 2 + (rng() * 2 | 0)); W.railSet(xs.map(x => [x, rng() * 3 | 0]), 30 + rng() * 22 | 0) }
    else { if (rng() < .5) W.starRow(rng() * 16 - 8); W.jumps(mix([0, 1, rng() < .4 + hard ? 2 : 1]).map((z, i) => [(i - 1) * 9, z])) } }
}
function spawn() { P = { s: 3, x: 0, y: W.h(0, 3), v: 7, vx: 0, vy: 0, vs: 0, st: 'ground', th: 0, yaw: 0, yaw0: 0, flip: 0, wf: 0, ws: 0, grabs: {}, grab: null, sw: false, rail: null, crash: 0, boost: 0, bal: 0, bv: 0, air: 0, fromK: null, pop: false, roll: 0, land: 0 }; charge = 0; camV = null; combo = 0; seen = {}; for (const q of W.stars) { q.got = false; if (q.m) q.m.visible = true } }
const seeded = s => () => { s = s * 48271 % 2147483647; return s / 2147483647 }; let crng = Math.random;
function start(m, g) {
  if (match && !g) leaveGame(); rng = g ? seeded(g.seed) : Math.random; crng = g ? seeded(g.seed + 7) : Math.random;
  mode = save.mode = m; store(); score = 0; runs = []; wait = 0; lives = 3; got = 0; fresh = 0; runT = 0; slow = false; paused = false; keys = {}; stats = { tricks: 0, best: 0, name: '', max: 0 }; call = { lvl: 0, miss: 0 }; av = { s: -50, t: 0 }; left = TIMED[m] || 0; gt = { n: 0, miss: 0, run: 0 };
  P = { s: 0 }; W.reset(MODES[m][2]); course(); spawn(); if (g && room) P.x = place(); W.update(P.s, true); playing = true;
  $('lobby').hidden = true; $('hud').hidden = false; $('dlg').hidden = true; $('goal').hidden = true; $('live').textContent = ''; $('pop').className = ''; $('hint').hidden = save.runs > 5; save.runs++; store();
  document.activeElement?.blur(); snd.init(); hud(); if (m === 'call') { nextCall(); goal() } else flash(MODES[m][0], { slope: 'Lauf 1 von 3', air: 'Sprung 1 von 3', endless: 'Drei Leben', avalanche: 'Fahr!', train: 'Zeitlupe mit T', slalom: 'Triff die Tore', hunt: '45 Sekunden', jam: '75 Sekunden' }[m]);
}
function nextCall() {
  const L = call.lvl, r = crng, pick = a => a[r() * a.length | 0], gs = Object.keys(GN), o = {};
  if (L < 2) r() < .5 ? o.gr = pick(gs) : o.sp = pick([180, 360]); else if (L < 4) r() < .5 ? o.f = pick([1, -1]) : (o.sp = 360, o.gr = pick(gs)); else if (L < 7) r() < .5 ? (o.f = pick([1, -1]), o.gr = pick(gs)) : (o.sp = pick([540, 720]), o.gr = pick(gs)); else if (L < 11) { o.f = pick([1, -1]); o.sp = pick([360, 540]); if (r() < .5) o.gr = pick(gs) } else { o.f = pick([2, -2]); o.sp = pick([360, 540, 720]); o.gr = pick(gs) }
  const a = Math.abs(o.f || 0); o.txt = [a ? MULT[a] + (o.f > 0 ? 'Backflip' : 'Frontflip') : '', o.sp || '', o.gr ? GN[o.gr] : ''].filter(Boolean).join(' + '); call.spec = o;
}
const goal = () => { $('goal').hidden = false; $('goal').textContent = `Level ${call.lvl + 1}: ${call.spec.txt}` };
const mult = () => Math.min(4, 1 + Math.max(0, combo - 1) * .25), jury = (p, k) => 100 * (1 - Math.exp(-p / k));
const airTotal = () => { const b = {}; for (const r of runs) b[r.key] = Math.max(b[r.key] || 0, r.s); return Object.values(b).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0) };
const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function hud() {
  $('score').textContent = fmt(score); $('combo').textContent = combo > 1 ? 'x' + mult().toLocaleString('de-DE') : '';
  $('sub').textContent = TIMED[mode] ? `Noch ${Math.ceil(Math.max(0, left))} s` : mode === 'slalom' ? `${gt.n} Tore, ${3 - gt.miss} Versuche übrig` : mode === 'slope' ? `Lauf ${Math.min(runs.length + 1, 3)} von 3` + (runs.length ? `, bester ${dec(Math.max(...runs))}` : '') : mode === 'air' ? `Sprung ${Math.min(runs.length + 1, 3)} von 3` + (runs.length ? `, bisher ${dec(airTotal())}` : '') : mode === 'endless' ? `${lives} Leben, ${fmt(P.s)} m` : mode === 'avalanche' ? `Vorsprung ${fmt(Math.max(0, P.s - av.s))} m` : mode === 'call' ? `${3 - call.miss} Versuche übrig` : slow ? 'Zeitlupe' : `${fmt(P.s)} m`;
  const v = P.st === 'air' ? Math.hypot(P.vs, P.vy) : P.v; $('spd').firstChild.textContent = Math.round(v * 3.6);
  $('prog').firstChild.style.width = clamp(TIMED[mode] ? left / TIMED[mode] : mode === 'slope' ? P.s / W.finish : mode === 'avalanche' ? (P.s - av.s) / 110 : combo ? comboT / 7 : 0, 0, 1) * 100 + '%';
}
function flash(a, b) { const p = $('pop'); p.children[0].textContent = a; p.children[1].textContent = b || ''; p.className = ''; void p.offsetWidth; p.className = 'on' }

/* ---------- Tagesaufgaben ---------- */
const now = new Date(), dayKey = now.getFullYear() * 1e4 + (now.getMonth() + 1) * 100 + now.getDate();
const POOL = [['tricks', 'Lande 20 Tricks', 20, 30], ['flip', 'Lande 6 Flips', 6, 30], ['rail', 'Grinde 25 Sekunden', 25, 35], ['clean', 'Lande 8-mal perfekt', 8, 35], ['star', 'Sammle 25 Sterne', 25, 25], ['deg', 'Dreh dich um 5.000 Grad', 5000, 40], ['off', 'Lande 4 Off-Axis-Tricks', 4, 40], ['eagle', 'Lande 3 Spread Eagles', 3, 25], ['chair', 'Mach 3-mal den Liegestuhl', 3, 30], ['switch', 'Spring 3-mal switch ab', 3, 35], ['double', 'Lande 3 Doppel-Grabs', 3, 40]];
const tasks = [...POOL].sort((a, b) => hash(dayKey + POOL.indexOf(a) * 7) - hash(dayKey + POOL.indexOf(b) * 7)).slice(0, 3); if (!save.day || save.day.k !== dayKey) save.day = { k: dayKey };
function bump(id, n) { const t = tasks.find(t => t[0] === id); if (!t) return; const o = save.day[id] || 0; save.day[id] = o + n; if (o < t[2] && o + n >= t[2]) { stars(t[3]); setTimeout(() => playing && flash('Aufgabe geschafft', `+${t[3]} Sterne`), 1500) } }

/* ---------- Physik ---------- */
const G = 9.8, wrap = (a, m) => { a = ((a % m) + m) % m; return a > m / 2 ? a - m : a }, sl = (x, s) => (W.h(x, s) - W.h(x, s - .5)) / .5;
function award(name, pts, key, note) {
  const n = seen[key] = (seen[key] || 0) + 1; pts *= [1, 1, .65, .45, .3][Math.min(n, 4)]; combo++; comboT = 7; const g = Math.round(pts * mult() / 10) * 10; score += g; stats.tricks++; stats.max = Math.max(stats.max, combo); if (g > stats.best) { stats.best = g; stats.name = name } bump('tricks', 1);
  P.boost = Math.max(P.boost, Math.min(4, .8 + pts / 600)); flash(name, `+${fmt(g)}${note ? '  ' + note : ''}${n > 1 ? '  schon gezeigt' : ''}`); snd.win(combo); if (g > 1200) snd.cheer(); return g;
}
function crash(why) { if (P.st === 'crash') return; P.st = 'crash'; P.crash = 1.6; P.v = Math.max(6, P.v * .5); combo = 0; P.grab = P.rail = null; puff(24, 5); snd.thud(1); flash('Sturz', why); $('live').textContent = ''; if (mode === 'endless' && --lives <= 0) wait = 1.7 }
function takeoff(vs, vy, pop, k) { P.fromRail = !!P.rail; Object.assign(P, { st: 'air', vs, vy: vy + pop, flip: 0, wf: 0, ws: 0, yaw0: P.yaw, sw: Math.abs(wrap(P.yaw, 360)) > 135, grabs: {}, air: 0, fromK: k, rail: null, live: '' }); charge = 0 }
function jump() {
  if (P.st !== 'ground' && P.st !== 'rail') return; const s = P.st === 'rail' ? W.BASE : sl(P.x, P.s), th = Math.atan(s); let k = P.st === 'ground' && W.wedgeAt(P.x, P.s); if (k && k.flat) k = null;
  P.pop = !!k && k.s1 - P.s < P.v * .24; const p = (3 + 2.4 * Math.min(1, charge / .45)) * (P.pop ? 1.14 : 1); snd.pop(); puff(5, 2); takeoff(Math.cos(th) * P.v, Math.sin(th) * P.v, p, k || null);
}
function rot(a, w, inp, max, acc, mod, dt) { if (inp) w = clamp(w + inp * acc * dt, -max, max); else { const e = wrap(a, mod); w = Math.abs(e) < (mod > 200 ? 80 : 55) ? lerp(w, clamp(-e * 5, -max, max), 1 - Math.exp(-9 * dt)) : w * Math.exp(-.8 * dt) } return [a + w * dt, w] }
const now3 = () => ({ flip: P.flip, yaw: P.yaw, yaw0: P.yaw0, sw: P.sw, rail: P.fromRail, grabs: P.grabs });
function land() {
  const ef = Math.abs(wrap(P.flip, 360)), ey = Math.abs(wrap(P.yaw, 180)), th = Math.atan(sl(P.x, P.s)), t = readAir(now3()), held = P.grab, k = P.fromK, air = P.air, bad = ef > 55 || ey > 50; P.y = W.h(P.x, P.s); P.v = clamp(P.vs * Math.cos(th) + P.vy * Math.sin(th), 10, 32); P.grab = null; $('live').textContent = '';
  if (bad) crash(ef > 55 ? (wrap(P.flip, 360) * Math.sign(P.flip || 1) > 0 ? 'Überdreht' : 'Zu wenig Flip') : 'Quer gelandet');
  else {
    P.st = 'ground'; P.flip = 0; P.yaw = (Math.round(P.yaw / 180) * 180) % 360; P.land = Math.min(1, air * .5); snd.thud(.3); puff(air > .8 ? 18 : 5, 3);
    if (t.name) {
      const clean = ef < 14 && ey < 14 && !held, rough = held || ef > 38 || ey > 34; if (clean) t.ids.push('clean'); if (P.pop) t.ids.push('pop'); t.ids.forEach(found);
      bump('flip', Math.abs(t.f)); bump('deg', t.sp); if (t.f && t.sp) bump('off', 1); for (const i of ['clean', 'eagle', 'chair', 'switch', 'double']) if (t.ids.includes(i)) bump(i, 1);
      const g = award(t.name, t.pts * (clean ? 1.3 : rough ? .6 : 1) * (P.pop ? 1.1 : 1), t.key, held ? 'Grab zu spät gelöst' : clean ? 'Perfekt gelandet' : rough ? 'Wacklig' : 'Sauber');
      if (mode === 'air' && k) { const s = jury(g, 2600); runs.push({ key: t.key, name: t.name, s }); wait = 2.6; flash(t.name, 'Jury: ' + dec(s)); return }
    }
  }
  if (mode === 'air' && k) { runs.push({ key: '-' + runs.length, name: bad ? 'Sturz' : 'Kein Trick', s: 0 }); wait = 2.3 }
  if (mode === 'call' && k) { const o = call.spec, ok = !bad && (!o.f || t.f === o.f) && (!o.sp || t.sp === o.sp) && (!o.gr || t.gr.includes(o.gr)); if (ok) { call.lvl++; score += 250 * call.lvl; flash('Geschafft', o.txt) } else { call.miss++; if (!bad) flash('Verfehlt', t.name ? 'Das war: ' + t.name : 'Kein Trick erkannt') } if (call.miss >= 3) wait = 1.7; else { nextCall(); goal() } }
}
function onRail(r) { P.v = clamp(P.st === 'air' ? P.vs : P.v, 13, 24); P.st = 'rail'; P.flip = 0; P.grab = null; P.rail = { o: r, t: 0, n: {}, yt: Math.round(P.yaw / 90) * 90 }; P.bal = (Math.random() - .5) * .2; P.bv = 0; snd.clink(); $('live').textContent = '' }
function offRail() { const r = P.rail, n = Object.keys(r.n).filter(k => r.n[k] > .22); bump('rail', r.t); if (!n.length) return; const m = { '50-50': 'r5050', 'Rail Slide': 'rslide', 'Switch Grind': 'rswitch', 'Nose Press': 'rnose', 'Tail Press': 'rtail' }; n.forEach(x => found(m[x])); award(n.join(' zu '), r.t * 170 + n.length * 140, 'rail' + n.join(), dec(r.t) + ' s Grind') }
function step(dt) {
  time += dt; runT += dt; if (bot) auto(); const K = (a, b) => keys[a] || keys[b] ? 1 : 0, L = K('KeyA', 'ArrowLeft') - K('KeyD', 'ArrowRight'), U = K('KeyS', 'ArrowDown') - K('KeyW', 'ArrowUp');
  P.boost = Math.max(0, P.boost - dt); P.land = Math.max(0, P.land - dt * 2.5); if (combo && P.st === 'ground' && (comboT -= dt) <= 0) combo = 0; if ((P.st === 'ground' || P.st === 'rail') && keys.Space) charge += dt;
  if (P.st === 'ground') {
    const th = Math.atan(sl(P.x, P.s)); let a = -G * Math.sin(th) - (mode === 'air' ? .0055 : .0078) * P.v * P.v * (U < 0 ? .72 : 1); if (P.v < 13) a += 5; if (P.boost > 0) a += 4; if (U > 0 && P.v > 9) a -= 8; if (P.done) a = -9;
    P.v = Math.max(0, P.v + a * dt); P.vx = lerp(P.vx, -L * Math.min(10, P.v * .55), 1 - Math.exp(-6 * dt)); P.roll = lerp(P.roll, L * .3, 1 - Math.exp(-8 * dt));
    const h0 = W.h(P.x, P.s); let nx = clamp(P.x + P.vx * dt, -W.HALF + .8, W.HALF - .8); if (W.h(nx, P.s) - h0 > .4) { nx = P.x; P.vx = 0 }
    const vs = Math.cos(th) * P.v, vy = Math.sin(th) * P.v, ns = P.s + vs * dt, r = W.rails.find(r => P.s < r.s0 && ns >= r.s0 && Math.abs(nx - r.x) < 1.35 && P.y > W.base(P.s) + .6), w0 = W.wedgeAt(P.x, P.s), by = P.y + vy * dt - .5 * G * dt * dt, ny = W.h(nx, ns); P.x = nx; P.s = ns;
    if (r) onRail(r); else if (by - ny > .05) { P.y = by; P.pop = false; takeoff(vs, vy, charge > 0 ? 2.2 : 0, w0 && !w0.flat ? w0 : null) } else { P.y = ny; P.th = lerp(P.th, th, 1 - Math.exp(-16 * dt)) }
    if (Math.random() < P.v * dt * (Math.abs(L) + U > 0 ? 3 : .8)) puff(1, 1.4);
  } else if (P.st === 'air') {
    const py = P.y; P.air += dt; P.vy -= G * dt; P.s += P.vs * dt; P.y += P.vy * dt; P.vx *= Math.exp(-.7 * dt); P.x = clamp(P.x + P.vx * dt, -W.HALF + .8, W.HALF - .8); P.roll *= Math.exp(-5 * dt);
    P.grab = null; for (const c in GRABS) if (keys[c]) { P.grab = GRABS[c][0]; P.grabs[P.grab] = (P.grabs[P.grab] || 0) + dt } const q = P.grab ? 1.1 : 1;[P.flip, P.wf] = rot(P.flip, P.wf, U, 430 * q, 1700, 360, dt);[P.yaw, P.ws] = rot(P.yaw, P.ws, L, 560 * q, 2300, 180, dt);
    P.th = lerp(P.th, Math.atan(sl(P.x, P.s + 2)), 1 - Math.exp(-2 * dt)); const n = readAir(now3()).name; if (n !== P.live) { P.live = n; $('live').textContent = n }
    const r = W.rails.find(r => P.s > r.s0 && P.s < r.s1 - 3 && Math.abs(P.x - r.x) < 1.2), ry = W.base(P.s) + W.RAILH;
    if (r && P.vy < 0 && py >= ry - .1 && P.y <= ry && Math.abs(wrap(P.flip, 360)) < 55) { const t = readAir(now3()); if (t.name) { t.ids.forEach(found); award(t.name + ' aufs Rail', t.pts * 1.15, 'on' + t.key) } onRail(r) } else if (P.y <= W.h(P.x, P.s)) land();
  } else if (P.st === 'rail') {
    const r = P.rail; P.s += P.v * Math.cos(Math.atan(W.BASE)) * dt; P.x = lerp(P.x, r.o.x, 1 - Math.exp(-12 * dt)); P.y = W.base(P.s) + W.RAILH; P.th = lerp(P.th, Math.atan(W.BASE), .2); r.t += dt; P.vx = 0; P.roll = 0; P.yaw = lerp(P.yaw, r.yt, 1 - Math.exp(-14 * dt));
    P.grab = keys.KeyE ? 'pnose' : keys.KeyQ ? 'ptail' : null; const y = Math.abs(wrap(P.yaw, 360)), nm = P.grab === 'pnose' ? 'Nose Press' : P.grab ? 'Tail Press' : y > 50 && y < 130 ? 'Rail Slide' : y >= 130 ? 'Switch Grind' : '50-50'; r.n[nm] = (r.n[nm] || 0) + dt;
    P.bv += (P.bal * (2 + r.t * .6) + (hash(time * 9 | 0) - .5) * 3 - L * 6.5) * dt; P.bv *= Math.exp(-1.6 * dt); P.bal += P.bv * dt; if (bot) P.bal *= .95; if (Math.random() < dt * 45) puff(1, 2, true);
    if (Math.abs(P.bal) > 1) { offRail(); crash('Balance verloren') } else if (P.s >= r.o.s1) { offRail(); const th = P.th; P.pop = false; takeoff(Math.cos(th) * P.v, Math.sin(th) * P.v, 3.4, null) }
  } else { P.crash -= dt; P.v = Math.max(3, P.v - 9 * dt); P.s += P.v * dt; const g = W.h(P.x, P.s); P.y = Math.max(g, P.y - 10 * dt); P.flip -= P.v * 34 * dt; P.th = Math.atan(sl(P.x, P.s)); if (Math.random() < dt * 40) puff(1, 3); if (P.crash <= 0) { P.st = 'ground'; P.flip = 0; P.yaw = 0; P.vx = 0; P.v = 8; charge = 0; P.y = g } }
  for (const q of W.stars) if (!q.got && Math.abs(q.s - P.s) < 1.5 && Math.abs(q.x - P.x) < 1.7 && Math.abs((q.y ?? 1e9) - P.y - 1) < 2) { q.got = true; if (q.m) q.m.visible = false; stars(1); bump('star', 1); snd.star(); if (mode === 'hunt' && !P.done) { score += 100; left = Math.min(60, left + .7) } }
  if (TIMED[mode] && !P.done && (left -= dt) <= 0) { left = 0; wait = 2; P.done = 1; flash('Zeit um', fmt(score) + ' Punkte') }
  if (mode === 'slalom' && !P.done) for (const q of W.gates) if (!q.done && P.s > q.s) {
    q.done = true; if (Math.abs(P.x - q.x) < W.GATE) { gt.n++; gt.run++; score += 100 + Math.min(gt.run, 20) * 10; snd.gate(gt.run); if (gt.run % 10 === 0) flash(gt.run + ' Tore in Serie', 'Weiter so') }
    else { gt.miss++; gt.run = 0; snd.miss(); if (gt.miss >= 3) { P.done = 1; wait = 1.8; flash('Aus', 'Drei Tore verpasst'); break } flash('Tor verpasst', `Noch ${3 - gt.miss} Versuche`) }
  }
  if (mode === 'avalanche') { av.t += dt; av.s = Math.max(av.s + Math.min(21, 13 + av.t * .07) * dt, P.s - 110); if (av.s > P.s - 2 && !wait) { wait = 1.3; P.done = 1; flash('Verschüttet', 'Die Lawine war schneller') } }
  if (mode === 'slope' && P.s > W.finish && !P.done && P.st !== 'air') { P.done = 1; const s = jury(score, 7500); runs.push(s); wait = 2.8; flash('Ziel', 'Jury: ' + dec(s)) }
  if (wait > 0 && (wait -= dt) <= 0) { wait = 0; if ((mode === 'slope' || mode === 'air') && runs.length < 3) { score = 0; spawn(); W.update(P.s, true); flash(MODES[mode][0], `${mode === 'slope' ? 'Lauf' : 'Sprung'} ${runs.length + 1} von 3`) } else return over() }
  grow();
}
/* Testfahrer */
let plan = null;
function auto() { keys = {}; if (P.st === 'ground') { plan = null; const k = W.wedges.find(k => k.s1 > P.s && Math.abs(k.x - P.x) < 6) || W.wedges.find(k => k.s1 > P.s); if (k) { const d = k.x - P.x; if (Math.abs(d) > .4) keys[d > 0 ? 'KeyD' : 'KeyA'] = 1; const g = k.s1 - P.s; if (!k.flat && g < 9 && g > 2.5) keys.Space = 1; else if (!k.flat && g <= 2.5 && charge) jump() } } else if (P.st === 'air' && P.fromK) { plan = plan || { f: (Math.random() < .5 ? 1 : -1) * (Math.random() * 2.2 | 0), s: (Math.random() * 5 | 0) * 180 * (Math.random() < .5 ? 1 : -1), g: Object.keys(GRABS)[Math.random() * 9 | 0] }; if (Math.abs(P.flip) < Math.abs(plan.f) * 360 - 55) keys[plan.f > 0 ? 'KeyS' : 'KeyW'] = 1; if (Math.abs(P.yaw - P.yaw0) < Math.abs(plan.s) - 50) keys[plan.s > 0 ? 'KeyA' : 'KeyD'] = 1; if (P.air > .3 && P.y - W.h(P.x, P.s) > 4) keys[plan.g] = 1 } }

/* ---------- Partikel ---------- */
const NP = 170, pm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), W.std(0xffffff, { emissive: 0x8fa8cc, emissiveIntensity: .35 }), NP), parts = [...Array(NP)].map(() => ({ l: 0 })), O = new THREE.Object3D(); let pi = 0; pm.frustumCulled = false; W.scene.add(pm);
const cW = new THREE.Color(1, 1, 1), cS = new THREE.Color(1, .55, .05); for (let i = 0; i < NP; i++)pm.setColorAt(i, cW);
function puff(n, s, spark) { for (let i = 0; i < n; i++) { const q = parts[pi = (pi + 1) % NP]; Object.assign(q, { x: P.x + (Math.random() - .5) * .9, y: P.y + .1, s: P.s - .4, vx: (Math.random() - .5) * s * 1.6, vy: Math.random() * s + .5, vs: P.v * .35 * Math.random(), l: spark ? .35 : .5 + Math.random() * .5, r: spark ? .05 : .07 + Math.random() * .16 }); q.m = q.l; pm.setColorAt(pi, spark ? cS : cW); pm.instanceColor.needsUpdate = true } }
const fl = new Float32Array(500 * 3); for (let i = 0; i < fl.length; i++)fl[i] = Math.random() * 40; const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fl, 3)); const fp = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xffffff, size: .11, transparent: true, opacity: .85, map: W.tex(32, 32, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 13, 0, 7); g.fill() }), depthWrite: false })); fp.frustumCulled = false; W.scene.add(fp);
const am = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), W.std(0xffffff, { emissive: 0x9fb4cc, emissiveIntensity: .3 }), 130); am.frustumCulled = false; am.visible = false; W.scene.add(am);
function effects(dt) {
  parts.forEach((q, i) => { if (q.l > 0) { q.l -= dt; q.vy -= 7 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.s += q.vs * dt } O.position.set(q.x || 0, q.y || 0, -(q.s || 0)); O.scale.setScalar(q.l > 0 ? q.r * (1.6 - q.l / q.m * .6) * Math.min(1, q.l * 4) : 0); O.updateMatrix(); pm.setMatrixAt(i, O.matrix) }); pm.instanceMatrix.needsUpdate = true;
  const c = cam.position, st = mode === 'avalanche' ? 9 : 2; for (let i = 0; i < fl.length; i += 3) { fl[i] += Math.sin(time + i) * dt * .4 - (st > 5 ? 6 * dt : 0); fl[i + 1] -= dt * st; for (let k = 0; k < 3; k++) { const b = [c.x, c.y, c.z][k] - 20; fl[i + k] = b + (((fl[i + k] - b) % 40) + 40) % 40 } } fg.attributes.position.needsUpdate = true;
  am.visible = playing && mode === 'avalanche'; if (am.visible) { for (let i = 0; i < 130; i++) { const x = (hash(i) - .5) * 44, s = av.s - hash(i + 200) * 16 + Math.sin(time * 4 + i) * .8, r = 2 + hash(i + 400) * 3.4; O.position.set(x, W.h(0, s) + r * .5 + hash(i + 600) * 5 + Math.abs(Math.sin(time * 5 + i * 2)) * 1.5, -s); O.scale.setScalar(r); O.rotation.set(time + i, i, 0); O.updateMatrix(); am.setMatrixAt(i, O.matrix) } O.rotation.set(0, 0, 0); am.instanceMatrix.needsUpdate = true }
}

/* ---------- Kamera und Bild ---------- */
const ren = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); ren.outputEncoding = THREE.sRGBEncoding; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; let pr = Math.min(1.75, devicePixelRatio || 1);
const cam = new THREE.PerspectiveCamera(60, 1, .1, 1500), look = new V3(); let camV = null;
function size() { ren.setPixelRatio(pr); ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() } addEventListener('resize', size); size();
let view = 'play', rear = false;
function camera(dt) {
  if (!playing) { // Hütte
    const w = innerWidth, nar = w <= 600, sx = nar ? 0 : view !== 'play' ? .85 : w < 980 ? .75 : 0, a = calm ? 0 : Math.sin(time * .3) * .12, d = (nar ? 7.4 : 4.7) + (view === 'play' && crew.size ? 1.7 : 0); cam.fov = 44;
    cam.position.set(Math.sin(a) * d, P.y + 1.55, -P.s - Math.cos(a) * d); cam.lookAt(-sx, P.y + (nar ? .55 : 1.2), -P.s); cam.updateProjectionMatrix(); return }
  const air = P.st === 'air' ? clamp((P.y - W.base(P.s)) / 9, 0, 1) : 0, v = P.st === 'air' ? P.vs : P.v, big = mode === 'air' ? 1.12 : 1; if (!camV) camV = { x: P.x, y: P.y + 3, d: 7, f: 62, ly: P.y };
  const e = k => 1 - Math.exp(-k * dt); camV.x = lerp(camV.x, P.x * .9, e(6)); camV.d = lerp(camV.d, (5.9 + air * 3) * big + (P.done ? -1 : 0), e(3)); camV.y = lerp(camV.y, P.y + 2.9 + air * 1.8, e(9)); camV.ly = lerp(camV.ly, P.y + 1.15 - air * 1.6, e(14)); camV.f = lerp(camV.f, 60 + clamp((v - 14) * .9, 0, 14), e(3));
  const cs = P.s - camV.d; cam.position.set(camV.x, Math.max(camV.y, W.h(camV.x, cs) + 1.3), -cs); if (P.land > .2 && !calm) cam.position.y -= P.land * .25; cam.fov = camV.f; look.set(P.x * .97 + camV.x * .03, camV.ly, -P.s - 2.5); cam.lookAt(look); cam.updateProjectionMatrix();
}
function draw(dt) {
  camera(dt); const S = Rider.root; S.position.set(P.x, P.y + (P.st === 'crash' ? .15 : 0), -P.s); const sp = P.st === 'air' ? P.vs : P.v;
  Rider.pose(playing ? { pose: P.st === 'crash' ? 'fall' : P.done && P.st === 'ground' ? 'win' : P.grab || (P.st === 'rail' ? 'rail' : P.st === 'air' ? 'air' : 'ride'), crouch: clamp((P.st === 'air' ? (Math.abs(P.wf) > 120 ? .95 : .35) : keys.Space ? .95 : keys.KeyW || keys.ArrowUp ? .75 : .32) + P.land * .6, 0, 1), air: P.st === 'air' || P.st === 'crash', yaw: P.yaw * RAD + (P.st === 'ground' ? -P.vx * .045 : 0), flip: P.flip * RAD, th: P.th, roll: P.st === 'rail' ? -P.bal * .5 : P.roll, t: time, wild: clamp(sp / 20, 0, 1) }
    : { pose: 'idle', crouch: .15, air: false, yaw: view === 'dress' ? (rear ? Math.PI : 0) + Math.sin(time * .7) * .7 : 0, flip: 0, th: 0, roll: 0, t: time, wild: .05, look: Math.sin(time * .5) * .16, blink: time % 4.2 < .13 }, dt);
  W.follow(cam, S.position, time, playing); effects(dt); drawCrew(dt); ren.render(W.scene, cam);
}

/* ---------- Oberfläche ---------- */
const PIC = { nacht: ['#12307f', '#6fa6ea', '#2a55b0'], arena: ['#081245', '#3a6bd0', '#152f7a'], abend: ['#3a55b0', '#ffb98a', '#b0607f'], sturm: ['#5d7f9f', '#cfdeea', '#8ba6be'], tag: ['#1f7de0', '#c5eaff', '#6fb4ea'], neon: ['#1d0a4a', '#ff6fc0', '#6a2ab0'], rosa: ['#6a7be0', '#ffd9cf', '#d58abf'], gold: ['#2f7fc4', '#fff0b8', '#7fb6c4'] };
const MOT = { slalom: '<path d="M30 116q60-10 40-26t60-20" fill="none" stroke="#a9cdf5" stroke-width="7" stroke-linecap="round"/><path d="M44 64v44M104 52v40" stroke="#fff" stroke-width="4"/><path d="M46 64h24v18H46z" fill="#e8466a"/><path d="M106 52h24v18h-24z" fill="#2f8cff"/>', hunt: '<g fill="#ffc533"><path id="st" d="M60 34l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z"/><path d="M112 58l5 11 12 1-9 8 2 12-10-6-10 6 2-12-9-8 12-1z"/></g>'.replace(' id="st"', ''), jam: '<path d="M24 88h120" stroke="#ffc533" stroke-width="8" stroke-linecap="round"/><path d="M40 90v20M84 90v20M128 90v20" stroke="#17303c" stroke-width="5"/><path d="M70 82l-12-14M74 82l4-18M80 82l14-10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>', slope: '<path d="M60 92h56l26-26v34H60z" fill="#a9cdf5"/><path d="M20 78h64" stroke="#e8466a" stroke-width="6" stroke-linecap="round"/>', air: '<path d="M30 112q70-4 96-70v78H30z" fill="#a9cdf5"/><path d="M126 42q-26 66-96 70" fill="none" stroke="#e8466a" stroke-width="5"/>', endless: '<path d="M0 98h40l16-16v18h50l20-22v24h50l24-28v34H0z" fill="#a9cdf5"/>', avalanche: '<g fill="#fff"><circle cx="20" cy="60" r="30"/><circle cx="52" cy="84" r="26"/><circle cx="14" cy="100" r="34"/><circle cx="82" cy="100" r="17"/></g>', call: '<path d="M70 26h84a9 9 0 0 1 9 9v30a9 9 0 0 1-9 9h-50l-16 15V74H70a9 9 0 0 1-9-9V35a9 9 0 0 1 9-9z" fill="#ffc533"/><path d="M80 44h64M80 57h40" stroke="#17303c" stroke-width="6" stroke-linecap="round"/>', train: '<path d="M110 100l28-20v24h-28z" fill="#a9cdf5"/><circle cx="66" cy="54" r="22" fill="#fff"/><path d="M66 40v14l10 7" fill="none" stroke="#17303c" stroke-width="5" stroke-linecap="round"/>' };
const pic = m => { const c = PIC[MODES[m][2]]; return `<svg viewBox="0 0 220 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="g${m}" x2="0" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><path fill="url(#g${m})" d="M0 0h220v120H0z"/><path fill="${c[2]}" d="M0 92l38-46 24 22 40-50 34 44 22-18 62 60v20H0z"/><path fill="#fff" d="M102 18l14 18-8 6-7-7-11 9-6-5zM158 44l12 11-9 5-12-9z"/><path fill="#f4f8ff" d="M0 92q110-20 220 14v14H0z"/>${MOT[m]}</svg>` };
function dialog(html) { $('box').innerHTML = html; $('dlg').hidden = false; $('box').scrollTop = 0; $('box').focus() }
function lobby() { playing = false; if (match) leaveGame(); mode = save.mode; W.reset('nacht'); P = { s: 0 }; W.railSet([[-8, 0], [0, 1], [8, 2]], 34); W.jumps([[-9, 0], [0, 1], [9, 0]]); W.seg(400, W.BASE); spawn(); P.v = 0; W.update(0, true); $('lobby').hidden = false; $('hud').hidden = true; $('dlg').hidden = true; show(view) }
function show(v) {
  view = v; for (const b of document.querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', b.dataset.v === v); $('purse').textContent = fmt(save.stars); $('right').hidden = v !== 'play'; $('left').hidden = v !== 'play'; $('side').hidden = v === 'play';
  if (v === 'play') {
    const m = save.mode; $('pic').innerHTML = pic(m); $('mName').textContent = MODES[m][0]; $('mTxt').textContent = MODES[m][1];
    $('left').innerHTML = '<h3>Deine Rekorde</h3>' + Object.keys(MODES).map(k => `<div><span>${MODES[k][0]}</span><b>${save.best[k] ? (k === 'slope' || k === 'air' ? dec(save.best[k]) : fmt(save.best[k])) : 'offen'}</b></div>`).join('');
    $('day').innerHTML = `<div><small>${now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</small><h2>Heute im Park</h2></div>` + tasks.map(t => { const d = Math.min(t[2], save.day[t[0]] || 0); return `<div class="q"><span>${t[1]}</span><span class="star">${t[3]}</span><div class="bar"><i style="width:${d / t[2] * 100}%"></i></div><span>${d >= t[2] ? 'Geschafft' : fmt(Math.floor(d)) + ' von ' + fmt(t[2])}</span></div>` }).join('');
  } else if (v === 'dress') {
    const L = save.look, it = (k, id, n, col, cost, on) => `<button id="d-${k}-${id}" data-k="${k}" data-i="${id}" aria-pressed="${on}"><i style="background:${col}"></i><span>${n}</span>${cost && !save.own[k + id] ? `<span class="star">${cost}</span>` : ''}</button>`;
    $('side').innerHTML = `<h2>Umkleide</h2><p>Sterne sammelst du auf der Piste, mit neuen Tricks und mit den Tagesaufgaben.</p><h3>Tier</h3><div class="opt">${Object.keys(ANIMALS).map(a => it('animal', a, ANIMALS[a].n, ANIMALS[a].c, ANIMALS[a].cost, L.animal === a)).join('')}</div><h3>Pulli</h3><div class="opt">${SWEATERS.map((s, i) => it('sweater', i, s[0], `repeating-linear-gradient(0deg,${s[1]} 0 6px,${s[2]} 6px 9px)`, s[3], L.sweater === i)).join('')}</div>${[['hat', 'Kopf', HATS], ['scarf', 'Schal', SCARVES], ['back', 'Rücken', BACKS]].map(([k, t, l]) => `<h3>${t}</h3><div class="opt">${l.map((s, i) => it(k, i, s[0], `linear-gradient(135deg,${s[1]} 60%,${s[2]} 60%)`, s[3], (L[k] || 0) === i)).join('')}</div>`).join('')}<h3>Ski</h3><div class="opt">${SKIS.map((s, i) => it('ski', i, s[0], `linear-gradient(90deg,${s[1]} 60%,${s[2]} 60%)`, s[3], L.ski === i)).join('')}</div><p id="dm" role="status"></p>`;
  } else { let n = 0, all = 0; const b = BOOK.map(([t, l]) => `<div><h3 style="margin-bottom:8px">${t}</h3><div class="chips">${l.map(([id, nm, k]) => { all++; if (save.book[id]) n++; return `<span class="${save.book[id] ? 'got' : ''}">${k ? `<kbd>${k}</kbd>` : ''}${nm}</span>` }).join('')}</div></div>`).join(''); $('side').innerHTML = `<h2>Trickbuch</h2><p>${n} von ${all} gelandet, jeder neue bringt 5 Sterne. Alles lässt sich kombinieren, zum Beispiel zum Double Cork 1080 Mute.</p>${b}<button class="alt" id="help">Steuerung ansehen</button>` }
}
$('top').onclick = e => { const b = e.target.closest('[data-v]'); if (b) show(b.dataset.v) };
$('side').onclick = e => { if (e.target.id === 'help') return dialog(HELP + '<div class="row"><button class="go" data-a="close">Alles klar</button></div>'); const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k, i = k === 'animal' ? b.dataset.i : +b.dataset.i, c = k === 'animal' ? ANIMALS[i].cost : { sweater: SWEATERS, hat: HATS, scarf: SCARVES, back: BACKS, ski: SKIS }[k][i][3]; rear = k === 'back' && i > 0;
  if (c && !save.own[k + i]) { if (save.stars < c) { $('dm').textContent = `Dafür fehlen dir noch ${c - save.stars} Sterne.`; $('dm').scrollIntoView(); return } save.stars -= c; save.own[k + i] = 1 } save.look[k] = i; store(); tell({ l: save.look }); Rider.build(save.look); const y = $('side').scrollTop; show('dress'); $('side').scrollTop = y };
$('swap').onclick = () => dialog(`<h2>Was fahren wir?</h2><div class="mos">${Object.keys(MODES).map(m => `<button class="mo" id="m-${m}" data-m="${m}" aria-pressed="${m === save.mode}"><span class="pic">${pic(m).replaceAll('g' + m, 'd' + m)}</span><h3>${MODES[m][0]}</h3><p>${MODES[m][1]}</p></button>`).join('')}</div>`);
$('go').onclick = () => start(save.mode); $('gcount').onclick = () => group();
document.addEventListener('click', async e => { const b = e.target.closest('[data-copy]'); if (!b) return; try { await navigator.clipboard.writeText(location.href); b.textContent = 'Link kopiert' } catch (x) { if (!$('lk')) group(); $('lk').focus(); $('lk').select(); b.textContent = 'Markiert, jetzt kopieren' } setTimeout(() => b.textContent = 'Link für Freunde kopieren', 2200) }); $('pause').onclick = () => pause(); $('dlg').onclick = e => { if (e.target === $('dlg') && !playing && !$('lobby').hidden && !waitHost) $('dlg').hidden = true };
const HELP = `<h2>Steuerung</h2><h3>Auf der Piste</h3><div class="keys"><p><kbd>A</kbd><kbd>D</kbd>Lenken</p><p><kbd>W</kbd><kbd>S</kbd>Schneller, bremsen</p><p><kbd>Leertaste</kbd>Halten, an der Kante loslassen</p><p><kbd>Shift</kbd>Umdrehen, switch fahren</p></div><h3>In der Luft</h3><div class="keys"><p><kbd>W</kbd>Frontflip</p><p><kbd>S</kbd>Backflip</p><p><kbd>A</kbd>Spin links</p><p><kbd>D</kbd>Spin rechts</p></div><p>Beides zusammen ergibt Cork, Rodeo, Misty oder Bio. Lass kurz vor der Landung alles los, dann richtet sich dein Tier aus. Die Pfeiltasten gehen auch.</p><h3>Grabs und Posen</h3><div class="keys">${Object.values(GRABS).map(v => `<p><kbd>${v[2]}</kbd>${v[1]}</p>`).join('')}</div><h3>Auf dem Rail</h3><div class="keys"><p><kbd>A</kbd><kbd>D</kbd>Balance halten</p><p><kbd>Shift</kbd>Quer stellen</p><p><kbd>Q</kbd>Tail Press</p><p><kbd>E</kbd>Nose Press</p></div>`;
const BTN = '<button class="go" data-a="again">Nochmal</button><button class="alt" data-a="lobby">Zur Hütte</button>';
function pause() { if (!playing || paused) return; paused = true; keys = {}; dialog(HELP.replace('Steuerung', 'Pause') + `<div class="row"><button class="go" data-a="resume">Weiter</button><button class="alt" data-a="again">Neu starten</button><button class="alt" data-a="lobby">Zur Hütte</button></div>`) }
$('box').onclick = e => { const m = e.target.closest('[data-m]'), a = e.target.closest('[data-a]')?.dataset.a; if (m) { save.mode = m.dataset.m; store(); $('dlg').hidden = true; show('play') } if (!a) return; $('dlg').hidden = true; netAct(a); if (a === 'again') start(mode); if (a === 'lobby') lobby(); if (a === 'resume') { paused = false; document.activeElement?.blur() } };
const RIV = [['Yeti Bruno', .93], ['Gämse Lotta', .87], ['Murmel Max', .78], ['Dachs Edi', .64], ['Uhu Ella', .48]];
function over() {
  playing = false; paused = false; let val = score, txt = fmt(score), body = ''; stars(Math.floor(score / 1500));
  if (match) { tell({ fin: true, sc: val = myVal() }); txt = showVal(val); body = '<h3 id="mwin">Zwischenstand</h3><div class="rank" id="mrank"></div>' }
  else if (mode === 'slope' || mode === 'air') { const mx = mode === 'slope' ? 100 : 190; val = mode === 'slope' ? Math.max(...runs) : airTotal(); txt = dec(val); body = `<div class="rank">${[...RIV.map(r => [r[0], r[1] * mx]), ['Du', val, 1]].sort((a, b) => b[1] - a[1]).map((r, i) => `<div class="${r[2] ? 'me' : ''}"><span>${i + 1}</span><span>${r[0]}</span><span>${dec(r[1])}</span></div>`).join('')}</div>` + (mode === 'air' ? `<p>${runs.map((r, i) => `Sprung ${i + 1}: ${r.name}, ${dec(r.s)}`).join('<br>')}</p>` : '') }
  else body = `<p>${mode === 'call' ? `Level ${call.lvl + 1} erreicht` : fmt(P.s) + ' Meter gefahren'} in ${clock(runT)} Minuten. ${stats.tricks} Tricks gelandet, längste Combo ${stats.max}.</p>`;
  if (stats.name) body += `<p>Bester Trick: ${stats.name} mit ${fmt(stats.best)} Punkten</p>`; body += `<p><span class="star">${got}</span> Sterne verdient${fresh ? `, ${fresh} neue Einträge im Trickbuch` : ''}</p>`;
  const rec = val > (save.best[mode] || 0); if (rec) { save.best[mode] = val; store() } dialog(`<h2>${rec ? 'Neuer Rekord' : MODES[mode][0]}</h2><div class="big n">${txt}</div>${body}<div class="row">${match ? '<button class="go" data-a="group">Neue Runde</button><button class="alt" data-a="lobby">Zur Hütte</button>' : BTN}</div>`); $('lobby').hidden = true; if (match) netUI();
}
$('hint').innerHTML = [['A D', 'lenken, in der Luft drehen'], ['W S', 'Tempo, in der Luft Flips'], ['Leertaste', 'halten, loslassen, springen'], ['Shift', 'umdrehen, am Rail quer'], ['Q E R F G V C X Y', 'Grabs, auch zwei zusammen'], ['P', 'Pause und alle Tasten']].map(k => `<div><kbd>${k[0]}</kbd><span>${k[1]}</span></div>`).join('');

/* ---------- Eingabe ---------- */
const down = c => { if (!playing || paused) return; if (/^Shift/.test(c)) { if (P.st === 'ground') P.yaw = (P.yaw + 180) % 360; if (P.st === 'rail') P.rail.yt += 90; return } if (c === 'Space') charge = 0; keys[c] = 1 }, up = c => { if (!playing || paused) return; if (c === 'Space' && keys.Space) { keys.Space = 0; jump() } keys[c] = 0 };
addEventListener('keydown', e => { if (!playing) { if (e.code === 'Escape' && !$('lobby').hidden && !waitHost) $('dlg').hidden = true; return } if (e.code === 'KeyP' || e.code === 'Escape') { if (paused) { paused = false; $('dlg').hidden = true } else pause(); return } if (paused || e.ctrlKey || e.metaKey || e.altKey) return; if (/^(Arrow|Space)/.test(e.code) || GRABS[e.code]) e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyT' && mode === 'train') { slow = !slow; hud() } if (e.code === 'KeyM') $('mute').click(); down(e.code) });
addEventListener('keyup', e => up(e.code)); addEventListener('blur', () => { if (playing) { if (match) keys = {}; else pause() } });
$('mute').onclick = () => { save.mute = !save.mute; store(); snd.vol(); $('mute').blur() };
$('touch').innerHTML = `<div>${[['KeyW', 'Front'], ['ShiftLeft', 'Drehen'], ['KeyA', 'Links'], ['KeyD', 'Rechts'], ['KeyS', 'Back']].map(k => `<button data-c="${k[0]}">${k[1]}</button>`).join('')}</div><div>${Object.keys(GRABS).map(k => `<button data-c="${k}">${GRABS[k][1].split(' ').pop().replace('driver', '').replace('stuhl', '')}</button>`).join('')}<button class="j" data-c="Space">Springen</button></div>`;
for (const b of $('touch').querySelectorAll('button')) { b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); down(b.dataset.c) }; b.onpointerup = b.onpointercancel = () => { b.classList.remove('on'); up(b.dataset.c) }; b.oncontextmenu = e => e.preventDefault() }

/* ---------- Ton ---------- */
const snd = { a: null,
  init() { if (this.a) { this.a.resume(); return } try { const a = this.a = new AudioContext(), n = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = Math.random() * 2 - 1; this.n = n; this.out = a.createGain(); this.out.connect(a.destination); const s = a.createBufferSource(); s.buffer = n; s.loop = true; this.f = a.createBiquadFilter(); this.f.type = 'bandpass'; this.w = a.createGain(); this.w.gain.value = 0; s.connect(this.f); this.f.connect(this.w); this.w.connect(this.out); s.start(); this.vol() } catch (e) { this.a = null } },
  vol() { $('mute').textContent = save.mute ? 'Ton an' : 'Ton aus'; if (this.a) this.out.gain.value = save.mute ? 0 : .6 }, wind(on) { if (!this.a) return; const t = this.a.currentTime; this.f.frequency.setTargetAtTime(P.st === 'air' ? 420 : P.st === 'rail' ? 2600 : 900 + P.v * 20, t, .08); this.f.Q.setTargetAtTime(P.st === 'rail' ? 7 : .8, t, .05); this.w.gain.setTargetAtTime(on ? (P.st === 'air' ? .06 : P.st === 'rail' ? .3 : .02 + P.v * .0025 + Math.abs(P.vx) * .009) : 0, t, .08) },
  tone(f, t, d, ty = 'triangle', v = .16) { if (!this.a) return; const a = this.a, o = a.createOscillator(), q = a.createGain(), s = a.currentTime + t; o.type = ty; o.frequency.value = f; q.gain.setValueAtTime(.001, s); q.gain.linearRampToValueAtTime(v, s + .008); q.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(q); q.connect(this.out); o.start(s); o.stop(s + d) },
  win(c) { const b = 392 * Math.pow(1.0595, Math.min(c, 12));[1, 1.25, 1.5].forEach((m, i) => this.tone(b * m, i * .07, .25)) }, star() { this.tone(1319, 0, .3, 'sine', .11); this.tone(1976, .07, .5, 'sine', .1); this.tone(3951, .07, .25, 'sine', .025) }, thud(v) { this.tone(70, 0, .25, 'sine', .4 * v + .1); this.noise(0, .22 + v * .5, 700, .3 * v + .08, 'lowpass') }, pop() { this.noise(0, .4, 1300, .16, 'bandpass', .09); this.tone(150, 0, .13, 'sine', .22) }, clink() { [[1240, .09], [2010, .06], [3170, .04]].forEach(([f, v]) => this.tone(f, 0, .4, 'sine', v)); this.noise(0, .07, 3500, .15) },
  noise(t, d, f, v, ty = 'bandpass', at = .005) { if (!this.a) return; const a = this.a, o = a.createBufferSource(), q = a.createGain(), b = a.createBiquadFilter(), s = a.currentTime + t; o.buffer = this.n; b.type = ty; b.frequency.value = f; q.gain.setValueAtTime(.001, s); q.gain.linearRampToValueAtTime(v, s + at); q.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(b); b.connect(q); q.connect(this.out); o.start(s, Math.random()); o.stop(s + d) },
  cheer() { this.noise(0, 1.0, 1100, .2, 'bandpass', .3); this.noise(.12, .85, 1900, .1, 'bandpass', .25) }, gate(n) { this.tone(587 * Math.pow(1.0595, Math.min(n, 12)), 0, .22, 'sine', .15) }, miss() { this.tone(196, 0, .2, 'triangle', .2); this.tone(147, .13, .3, 'triangle', .2) }, tick() { this.tone(660, 0, .08, 'sine', .1) },
  /* Musik: ruhig in der Hütte, mit Beat auf der Piste, Moll in Lawine und Rail-Jam */
  nt: 0, i: 0,
  beat(on) {
    if (!this.a || !on || save.mute) { this.nt = 0; return } const now = this.a.currentTime, d = 15 / (playing ? { avalanche: 132, jam: 118, slalom: 116, hunt: 112, train: 88 }[mode] || 102 : 80), hz = k => 130.8 * Math.pow(2, k / 12);
    const ch = playing && (mode === 'avalanche' || mode === 'jam') ? [[9, 12, 16, 19], [5, 9, 12, 16], [2, 5, 9, 12], [4, 8, 11, 14]] : [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]]; if (this.nt < now) this.nt = now + .04;
    while (this.nt < now + .2) {
      const n = this.i++, i = n % 16, c = ch[(n >> 4) % 4], t = this.nt - now; this.nt += d;
      if (!i) c.forEach(k => this.tone(hz(k), t, d * 16, 'sine', .028)); if ([0, 3, 6, 8, 11, 14].includes(i)) this.tone(hz(c[(n * 5 + (n >> 4)) % 4] + 12), t, .45, 'sine', .035);
      if (playing) { if (i === 0 || i === 6 || i === 10) this.tone(hz(c[0] - 12), t, d * 3, 'triangle', .1); if (i % 8 === 0) this.tone(58, t, .16, 'sine', .2); if (i % 8 === 4) this.noise(t, .13, 1800, .07); if (i % 2 === 0) this.noise(t, .04, 7500, .03, 'highpass') }
    }
  } };
snd.vol();

addEventListener('click', e => { snd.init(); if (!playing && e.target.closest('button')) snd.tick() });

/* ---------- Zusammen fahren ----------
   Jede Seite teilt nur ihren eigenen Zustand (presence): Name, Aussehen, Einladung, Position, Punkte.
   Alles, was von anderen kommt, wird geprüft, bevor es benutzt wird. */
const POSE = ['ride', 'air', 'rail', 'fall', 'win', 'pnose', 'ptail', ...Object.keys(GN)], COL = ['#ffc533', '#6fd0ff', '#ff6f8f', '#8dffb0', '#d9a6ff', '#ffa05c', '#ffffff', '#b8e04a'];
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), num = (v, a, b) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : 0;
const cleanName = t => (typeof t === 'string' ? t : '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 16);
if (!cleanName(save.nick)) { save.nick = ANIMALS[save.look.animal].n + ' ' + (10 + Math.random() * 90 | 0); store() }
let room = null, roomState = 'wait', mine = {}, match = null, invited = null, refused = new Set(), sentAt = 0, others = [], waitHost = null; const crew = new Map();
const idx = (v, l) => Number.isInteger(v) && v >= 0 && v < l.length ? v : 0;
const cleanLook = l => { l = l && typeof l === 'object' ? l : {}; return { animal: typeof l.animal === 'string' && Object.hasOwn(ANIMALS, l.animal) ? l.animal : 'fuchs', sweater: idx(l.sweater, SWEATERS), ski: idx(l.ski, SKIS), hat: idx(l.hat, HATS), scarf: idx(l.scarf, SCARVES), back: idx(l.back, BACKS) } };
const cleanGame = g => g && typeof g === 'object' && typeof g.id === 'string' && g.id.length < 24 && typeof g.mode === 'string' && Object.hasOwn(MODES, g.mode) && Number.isInteger(g.seed) && g.seed > 0 ? { id: g.id, mode: g.mode, seed: g.seed, go: g.go === true } : null;
function tell(o) { Object.assign(mine, o); if (room) room.presence(o).catch(() => { }) }
function readPeers() {
  if (!room) { others = []; return }
  others = room.peers().filter(p => p.kind === 'viewer' && !p.sameTab && p.presence && p.presence.n).slice(0, 7).map(p => { const q = p.presence; return { id: p.peer, n: cleanName(q.n) || 'Gast', l: cleanLook(q.l), g: cleanGame(q.g), j: typeof q.j === 'string' ? q.j : null, a: q.a === 'ride' ? 'ride' : 'lobby', p: Array.isArray(q.p) ? q.p : null, sc: num(q.sc, 0, 1e8), fin: q.fin === true, at: p.updatedAt } });
}
const mates = () => match ? others.filter(o => o.j === match.id) : [];
const myVal = () => mode === 'slope' ? Math.max(0, ...runs, runs.length < 3 ? jury(score, 7500) : 0) : mode === 'air' ? airTotal() : score;
const showVal = v => mode === 'slope' || mode === 'air' ? dec(v) : fmt(v);
/* Fahrer der anderen */
function label(n, col) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.tex(512, 112, g => { g.font = '64px "Lilita One",Nunito,sans-serif'; g.textAlign = 'center'; const w = Math.min(500, g.measureText(n).width + 50); g.fillStyle = '#12303dd9'; g.beginPath(); g.moveTo(256 - w / 2 + 24, 6); g.arcTo(256 + w / 2, 6, 256 + w / 2, 106, 24); g.arcTo(256 + w / 2, 106, 256 - w / 2, 106, 24); g.arcTo(256 - w / 2, 106, 256 - w / 2, 6, 24); g.arcTo(256 - w / 2, 6, 256 + w / 2, 6, 24); g.fill(); g.fillStyle = col; g.fillText(n, 256, 80, 460) }), fog: false, depthWrite: false })); s.scale.set(1.7, .37, 1); s.position.y = 2.6; return s }
function free(c) { W.scene.remove(c.r.root); c.r.root.traverse(o => { if (o.isMesh) o.geometry.dispose() }); if (c.tag) { c.tag.material.map.dispose(); c.tag.material.dispose() } }
const near = (a, b, m) => a + Math.round((b - a) / m) * m;
function drawCrew(dt) {
  const list = playing || match ? mates() : others.filter(o => o.a === 'lobby').slice(0, 4), keep = new Set(list.map(o => o.id));
  for (const [id, c] of crew) if (!keep.has(id)) { free(c); crew.delete(id) }
  list.forEach((o, i) => {
    let c = crew.get(o.id); const k = JSON.stringify([o.l, o.n]); if (!c) { c = { r: makeRider(true), col: COL[1 + [...o.id].reduce((a, x) => a + x.charCodeAt(0), 0) % 7] }; crew.set(o.id, c) }
    if (c.k !== k) { c.k = k; c.r.build(o.l); if (c.tag) { c.r.root.remove(c.tag); c.tag.material.map.dispose(); c.tag.material.dispose() } c.tag = label(o.n, c.col); c.r.root.add(c.tag) }
    const R = c.r.root; if (!playing && !match) { R.visible = view === 'play'; const sd = i % 2 ? -1 : 1; R.position.set(sd * (1.35 + (i >> 1) * 1.3), P.y, -P.s + .9 + (i >> 1) * 1.1); c.r.pose({ pose: o.j ? 'win' : 'idle', crouch: .15, air: false, yaw: 0, flip: 0, th: 0, roll: 0, t: time + i * 1.7, wild: .05, look: Math.sin(time * .6 + i) * .2, blink: (time + i) % 3.7 < .13 }, dt); c.s = undefined; return }
    const p = o.p; R.visible = !!p; if (!p) return; const age = Math.min(.35, (Date.now() - o.at) / 1000), v = num(p[3], 0, 60), T = [num(p[0], -50, 1e6) + v * age, num(p[1], -20, 20), num(p[2], -1e6, 1e4) + num(p[4], -60, 60) * age, num(p[5], -1e5, 1e5), num(p[6], -1e5, 1e5), num(p[7], -2, 2), num(p[8], -2, 2)];
    const air = p[11] === 1, e = 1 - Math.exp(-14 * dt); if (!c.s || Math.abs(c.s[0] - T[0]) > 25) c.s = [...T]; c.s[3] = near(c.s[3], T[3], 360); c.s[4] = near(c.s[4], T[4], 360); for (let j = 0; j < 7; j++) c.s[j] = lerp(c.s[j], T[j], e);
    const s = c.s, pose = POSE[p[10]] || 'ride', y = air || pose === 'rail' || pose === 'pnose' || pose === 'ptail' ? s[2] : W.h(s[1], s[0]); R.position.set(s[1], y, -s[0]); if (Math.abs(s[0] - P.s) > 300 || R.position.distanceTo(cam.position) < 4.2) R.visible = false;
    c.r.pose({ pose, crouch: num(p[9], 0, 1), air, yaw: s[3] * RAD, flip: s[4] * RAD, th: s[5], roll: s[6], t: time + i, wild: clamp(v / 20, 0, 1) }, dt);
  });
}
/* Eigenen Zustand senden, etwa 15-mal pro Sekunde */
const r2 = v => Math.round(v * 100) / 100;
function sendMe(t) {
  if (!room || t - sentAt < 66) return; sentAt = t; if (!match || !playing) return; const pose = P.st === 'crash' ? 'fall' : P.done && P.st === 'ground' ? 'win' : P.grab || (P.st === 'rail' ? 'rail' : P.st === 'air' ? 'air' : 'ride'), moving = !paused;
  tell({ p: [r2(P.s), r2(P.x), r2(P.y), moving ? r2(P.st === 'air' ? P.vs : P.v) : 0, moving && P.st === 'air' ? r2(P.vy) : 0, r2(P.yaw + (P.st === 'ground' ? -P.vx * 2.6 : 0)), r2(P.flip), r2(P.th), r2(P.st === 'rail' ? -P.bal * .5 : P.roll), P.st === 'air' ? .5 : keys.Space ? .95 : .32, POSE.indexOf(pose), P.st === 'air' || P.st === 'crash' ? 1 : 0], sc: r2(myVal()) });
}
/* Oberfläche */
const put = (id, html) => { const e = $(id); if (e && e._h !== html) { e._h = html; e.innerHTML = html } };
const person = (n, l, note, me) => `<div class="${me ? 'me' : ''}"><i style="background:${ANIMALS[l.animal].c}"></i><span>${esc(n)}${me ? ' (du)' : ''}</span><span>${note}</span></div>`;
function table() { return [{ n: save.nick, v: myVal(), me: 1, f: !playing }, ...mates().map(o => ({ n: o.n, v: o.sc, f: o.fin }))].sort((a, b) => b.v - a.v) }
function group() {
  invited = null; dialog(`<h2>Zusammen fahren</h2><label for="nick">Dein Name auf der Piste</label><input id="nick" maxlength="16" autocomplete="off" spellcheck="false"><h3>Freunde einladen</h3><input id="lk" readonly aria-label="Link zu deiner Gruppe"><button class="alt" data-copy>Link für Freunde kopieren</button><h3>Wer ist gerade da?</h3><div id="gl" class="crew"></div><p id="gs"></p><div class="row"><button class="go" id="ginv" data-a="invite">Einladen</button><button class="alt" data-a="modes">Modus wechseln</button><button class="alt" data-a="close">Zurück</button></div>`);
  $('lk').value = location.href; $('lk').onfocus = e => e.target.select(); const i = $('nick'); i.value = save.nick; i.oninput = () => { const v = cleanName(i.value); if (v) { save.nick = v; store(); tell({ n: v }) } }; netUI();
}
function invite() { if (!others.length) return; const g = { id: Math.random().toString(36).slice(2, 12), mode: save.mode, seed: 1 + (Math.random() * 2e9 | 0), go: false }; waitHost = 'me'; tell({ g, j: g.id }); waiting(g) }
function waiting(g) { invited = g; dialog(`<h2>${esc(MODES[g.mode][0])}</h2><p>${waitHost === 'me' ? 'Deine Einladung ist raus. Starte, sobald alle dabei sind.' : 'Du bist dabei. Gleich geht es los.'}</p><div id="gl" class="crew"></div><div class="row">${waitHost === 'me' ? '<button class="go" id="gstart" data-a="gostart">Los gehts</button>' : ''}<button class="alt" data-a="gcancel">Abbrechen</button></div>`); netUI() }
function leaveGame() { match = null; invited = null; waitHost = null; tell({ g: null, j: null, p: null, sc: 0, fin: false, a: 'lobby' }) }
function begin(g) { match = g; invited = null; waitHost = null; tell({ a: 'ride', fin: false, sc: 0, p: null }); start(g.mode, g) }
const place = () => { const ids = [...mates().map(o => o.id), room.peers().find(p => p.sameTab)?.peer || ''].sort(), i = ids.findIndex(x => !mates().some(o => o.id === x)); return clamp((i - (ids.length - 1) / 2) * 2.2, -8, 8) };
function netAct(a) {
  if (a === 'group') { if (match) lobby(); group() } if (a === 'invite') invite(); if (a === 'modes') $('swap').click(); if (a === 'gcancel') leaveGame();
  if (a === 'gostart' && mine.g) { const g = { ...mine.g, go: true }; tell({ g }); begin(g) }
  if (a === 'join' && invited) { const g = invited; tell({ j: g.id }); waiting(g) } if (a === 'refuse' && invited) { refused.add(invited.id); invited = null; waitHost = null }
}
function netUI() {
  const inLobby = !playing && !$('lobby').hidden, open = !$('dlg').hidden;
  $('gcount').textContent = others.length ? `Zusammen fahren (${others.length + 1} da)` : 'Zusammen fahren';
  if (inLobby && !match) {
    if (invited || waitHost) { // Einladung offen oder Warten auf den Start
      if (waitHost !== 'me') { const h = others.find(o => o.g && o.g.id === invited.id); if (!h) { invited = null; waitHost = null; tell({ j: null }); dialog('<h2>Runde abgesagt</h2><p>Die Einladung gilt nicht mehr.</p><div class="row"><button class="go" data-a="group">Zur Gruppe</button><button class="alt" data-a="close">Zur Hütte</button></div>'); return } if (h.g.go) { if (mine.j === h.g.id) { begin(h.g); return } invited = null; waitHost = null; $('dlg').hidden = true; return } }
    } else if (!open || $('ginv')) { const h = others.find(o => o.g && !o.g.go && !refused.has(o.g.id)); if (h) { invited = h.g; waitHost = h.id; dialog(`<h2>${esc(h.n)} lädt dich ein</h2><div class="mos"><div class="mo"><span class="pic">${pic(h.g.mode).replaceAll('g' + h.g.mode, 'i' + h.g.mode)}</span><h3>${MODES[h.g.mode][0]}</h3></div></div><p>${MODES[h.g.mode][1]}</p><div class="row"><button class="go" data-a="join">Mitfahren</button><button class="alt" data-a="refuse">Nein danke</button></div>`) } }
  }
  if ($('gl')) { const w = waitHost && invited; put('gl', person(save.nick, save.look, w ? 'dabei' : 'bereit', 1) + others.map(o => person(o.n, o.l, w ? (o.j === invited.id ? 'dabei' : 'noch nicht') : o.a === 'ride' ? 'fährt gerade' : 'bereit')).join('')) }
  if ($('gs')) $('gs').textContent = roomState === 'off' ? 'Hier geht zusammen fahren leider nicht.' : room && room.full() ? 'Diese Gruppe ist mit 8 Leuten voll. Öffne die Seite ohne Code für eine neue Gruppe.' : roomState === 'wait' ? 'Verbindung wird aufgebaut.' : others.length ? `Gefahren wird: ${MODES[save.mode][0]}. Alle bekommen dieselbe Strecke.` : 'Noch niemand da. Wer deinen Link öffnet, steht gleich neben dir. Eure Browser verbinden sich dabei direkt miteinander.';
  if (inLobby) { $('gn').textContent = roomState === 'on' ? `${others.length + 1} von 8` : 'verbindet'; put('gp', person(save.nick, save.look, '', 1) + others.map(o => person(o.n, o.l, o.a === 'ride' ? 'fährt' : '')).join('')) }
  if ($('ginv')) $('ginv').disabled = !others.length; if ($('gstart')) $('gstart').disabled = !others.some(o => o.j === mine.j);
  $('crew').hidden = !match || !playing; if (match) { const t = table(); put('crew', t.map((r, i) => `<div class="${r.me ? 'me' : ''}"><span>${i + 1}</span><span>${esc(r.n)}</span><span>${showVal(r.v)}</span></div>`).join('')); if ($('mrank')) { put('mrank', t.map((r, i) => `<div class="${r.me ? 'me' : ''}"><span>${i + 1}</span><span>${esc(r.n)}${r.f ? '' : ', fährt noch'}</span><span>${showVal(r.v)}</span></div>`).join('')); $('mwin').textContent = t.every(r => r.f) ? (t.length < 2 ? 'Die anderen sind schon weg' : t[0].me ? 'Du hast gewonnen!' : `${t[0].n} hat gewonnen`) : 'Zwischenstand' } }
}
(async () => {
  try { const r = window.HangNet(); if (!r) { roomState = 'off'; return } room = r; r.onConnection(c => { roomState = c ? 'on' : 'wait' }, () => { room = null; roomState = 'off'; others = []; if (!playing) leaveGame() }); tell({ n: save.nick, l: save.look, a: 'lobby', ...mine }) } catch (e) { roomState = 'off' }
})();

/* ---------- Schleife ---------- */
let last = 0, acc = 0, hz = 0, slowF = 0, held = false, nz = 0;
function frame(t) {
  if (held) return; const raw = (t - last) / 1000 || 0, dt = Math.min(.05, raw); last = t;
  if (raw > .03 && raw < .3) { if (++slowF > 50 && pr > .8) { pr = Math.max(.75, pr * .75); slowF = 0; size() } } else if (slowF > 0) slowF -= .5;
  if (playing && !paused) { acc += dt * (slow ? .4 : 1); while (acc >= 1 / 120 && playing) { acc -= 1 / 120; step(1 / 120) } if (++hz % 5 === 0) hud(); W.update(P.s); meters() } else if (!playing) time += dt;
  snd.wind(playing && !paused); snd.beat(!paused); readPeers(); sendMe(t); if (++nz % 6 === 0) netUI(); if (!paused || match) draw(dt); requestAnimationFrame(frame);
}
function meters() { $('hint').style.opacity = P.st === 'ground' ? 1 : 0; $('bal').hidden = P.st !== 'rail'; $('bal').firstChild.style.left = 50 + P.bal * 50 + '%'; const c = keys.Space && charge > 0 && P.st !== 'air'; $('chg').hidden = !c || P.st === 'rail'; $('chg').firstChild.style.width = Math.min(1, charge / .45) * 100 + '%' }
window.hangtime = { start, step, draw, lobby, show, hud, meters, hold: v => held = v, bot: v => bot = v, upd: () => W.update(P.s, true), state: () => ({ P, score, runs, lives, call, combo, playing, info: ren.info.render }) };
Rider.build(save.look); lobby(); draw(.016); $('load').remove(); requestAnimationFrame(frame);
}
