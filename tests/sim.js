// Headless run of the real game.js with stubbed DOM/WebGL. Usage: node sim.js <game.js> [track.glb]
const fs = require('fs'), path = require('path');
const THREE = require('./node_modules/three/build/three.js');
globalThis.THREE = THREE;
new Function(fs.readFileSync('./node_modules/three/examples/js/loaders/GLTFLoader.js', 'utf8'))();
THREE.WebGLRenderer = class { setPixelRatio() {} setSize() {} render() {} };

const handlers = {}, els = {};
const calls = {};
const ctx = new Proxy({}, { get: (_, k) => (...a) => { calls[k] = (calls[k] || 0) + 1; }, set: () => true });
const mk = () => { const o = { hidden: false, style: {}, className: '', dataset: {}, disabled: false, width: 0, height: 0, children: [], _t: '',
  classList: { toggle() {} }, appendChild(c) { this.children.push(c); }, setAttribute() {}, click() {}, getContext: () => ctx,
  addEventListener(t, f) { (this.h = this.h || {})[t] = f; } };
  Object.defineProperty(o, 'textContent', { get() { return this._t; }, set(v) { this._t = v; if (v === '') this.children = []; } }); return o; };
globalThis.document = { getElementById: (id) => els[id] || (els[id] = mk()), createElement: () => mk(), querySelectorAll: () => [], addEventListener() {}, hidden: false };
// courses/ folder served by a fake fetch: the real manifest plus deliberately broken entries
const cdir = path.join(path.dirname(path.resolve(process.argv[2])), 'courses'), hasCourses = fs.existsSync(path.join(cdir, 'courses.json'));
const fetched = [];
globalThis.fetch = async (url) => {
  fetched.push(url); const name = decodeURIComponent(url.replace(/^courses\//, ''));
  const body = (b) => ({ ok: true, json: async () => JSON.parse(b.toString()), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) });
  if (name === 'courses.json') { const list = JSON.parse(fs.readFileSync(path.join(cdir, 'courses.json'))); list.push({ file: '../game.js' }, { file: 'missing.glb' }, { file: 'nocp.glb', name: 'No CP' }, { file: 'garbage.glb' }, { id: 'kerb', file: 'lakeside-sprint.glb' }, 'nonsense', { file: 'lakeside-sprint.glb', id: 'lakeside' }); return body(Buffer.from(JSON.stringify(list))); }
  if (name === 'nocp.glb' && process.argv[4]) return body(fs.readFileSync(process.argv[4]));
  if (name === 'garbage.glb') return body(Buffer.from([1, 2, 3, 4]));
  const f = path.join(cdir, name); return fs.existsSync(f) ? body(fs.readFileSync(f)) : { ok: false };
};
globalThis.window = { location: { protocol: 'http:' }, get AudioContext() { return globalThis.AudioContext; }, innerWidth: 800, innerHeight: 600, devicePixelRatio: 1, addEventListener(t, f) { (handlers[t] = handlers[t] || []).push(f); } };

const audioLog = { ctx: 0, osc: 0, freqSets: [], gainMax: 0, types: {}, nodes: [] };
const param = (n) => ({ value: 0, setTargetAtTime(v) { if (n === 'f') audioLog.freqSets.push(v); if (n === 'g') audioLog.gainMax = Math.max(audioLog.gainMax, v); }, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
const node = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: param('g'), frequency: param('f'), pan: param('p'), Q: param('q'), threshold: param('x'), knee: param('x'), ratio: param('x'), attack: param('x'), release: param('x'), type: '' });
globalThis.AudioContext = class { constructor() { audioLog.ctx++; this.state = 'running'; this.currentTime = 0; this.destination = node(); }
  createGain() { return node(); } createStereoPanner() { return node(); } createBiquadFilter() { return node(); } createDynamicsCompressor() { return node(); }
  createOscillator() { audioLog.osc++; const n = node(); n.log = []; n.frequency = { value: 0, setTargetAtTime(v) { n.log.push(v); audioLog.freqSets.push(v); }, setValueAtTime() {} }; audioLog.nodes.push(n); let t = ''; Object.defineProperty(n, 'type', { get: () => t, set: (v) => { t = v; audioLog.types[v] = (audioLog.types[v] || 0) + 1; } }); return n; } resume() {} suspend() {} };
let raf = null; globalThis.requestAnimationFrame = (f) => { raf = f; };

let src = fs.readFileSync(process.argv[2], 'utf8');
src = src.replace('requestAnimationFrame(frame);\n})();', 'globalThis.__dbg = { racers, player, get N() { return N; }, get HALF() { return HALF; }, get state() { return state; }, get pts() { return pts; }, get pads() { return pads; }, get raceT() { return raceT; }, selectCourse, COURSES, step, get nrmAt() { return (i) => ({ x: -(pts[(i + 1) % N].z - pts[(i + N - 1) % N].z), z: pts[(i + 1) % N].x - pts[(i + N - 1) % N].x }); }, playChime, get lostWhy() { return lostWhy; }, gateIdx: (k) => gateIdx(k), VERSION, get LAPS() { return LAPS; }, get lostT() { return lostT; }, get trackLen() { return trackLen; } };\nrequestAnimationFrame(frame);\n})();');
src = src.replace('const readInput = () => ({', 'const readInput = () => globalThis.__inp ? globalThis.__inp() : ({');
new Function(src)();
const D = globalThis.__dbg;

let now = 0; const tick = (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; raf(now); } };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// the player follows the centreline with the same pure-pursuit idea the bots use
globalThis.__inp = () => {
  const p = D.player, k = (p.idx + Math.max(5, Math.round(20 / (D.trackLen / D.N)))) % D.N, t = D.pts[k];
  const d = wrap(Math.atan2(t.x - p.x, t.z - p.z) - p.h);
  return { steer: Math.max(-1, Math.min(1, d * 2.2)), gas: Math.abs(d) < 0.5 || p.speed < 18, brake: Math.abs(d) > 0.9 && p.speed > 22, drift: false };
};

const window_ev = (t) => (handlers[t] || []).forEach((f) => f({ code: 'x', target: {} }));
const leaves = (e) => (e.children.length ? e.children.flatMap(leaves) : [e]);
function race(label) {
  window_ev('pointerdown'); els.go.h.click({}); tick(60 * 3 + 30); const t0 = { ...audioLog.types }; // engine voices exist by now                       // countdown
  let guard = 0, minSp = 0, warnSeen = 0; while (D.state !== 'done' && guard++ < 60 * 400) { tick(1); if (els.warn.hidden === false) warnSeen++; for (const r of D.racers) if (r.finished) minSp = Math.min(minSp, r.speed); }
  tick(60 * 6); for (const r of D.racers) minSp = Math.min(minSp, r.speed);
  const stopped = D.racers.every((r) => !r.finished || D.raceT - r.finishT < 3 || r.speed === 0); // (a bot that finished moments ago is still braking) console.log(`  finished karts: min speed ${minSp.toFixed(2)}, all stopped=${stopped}; false 'missed checkpoint' warnings during a clean lap: ${warnSeen}`);
  const lines = D.racers.map((r) => `${r.name.padEnd(7)} laps=${r.laps} finished=${r.finished} t=${r.finishT.toFixed(1)}s`);
  console.log(`[${label}] N=${D.N} half=${D.HALF.toFixed(1)} pads=${D.pads.length} state=${D.state} t=${D.raceT.toFixed(1)}s\n  ` + lines.join('\n  '));
  const dt = (k) => (audioLog.types[k] || 0) - (t0[k] || 0), P = D.player;
  const first = D.racers.every((r) => r === P || !(r.finished && r.finishT < P.finishT)), laps = D.LAPS;
  const sfxOk = dt('sine') === 2 * laps && dt('triangle') === (first ? 6 : 0);
  console.log(`  sounds: ${laps} laps, player first=${first}: bell notes ${dt('sine')} (expect ${2 * laps}), fanfare notes ${dt('triangle')} (expect ${first ? 6 : 0}) ${sfxOk ? 'OK' : 'WRONG'}`);
  if (!sfxOk) process.exitCode = 1;
  console.log('  best lap HUD:', els.best.textContent);
  // pass = player finished 3 laps and every bot is on lap 3 (bots run a little slower than a perfect player by design)
  return D.player.finished && D.racers.every((r) => r.laps >= D.LAPS - 1) && minSp >= 0 && stopped && warnSeen === 0;
}


function geometry(label) {
  const P = D.pts, n = P.length, sp = D.trackLen / n; let rmin = 1e9, sep = 1e9, slope = 0;
  for (let i = 0; i < n; i++) {
    const a = P[(i - 3 + n) % n], b = P[i], c = P[(i + 3) % n];
    const ab = Math.hypot(a.x - b.x, a.z - b.z), bc = Math.hypot(b.x - c.x, b.z - c.z), ca = Math.hypot(c.x - a.x, c.z - a.z);
    const area = Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)) / 2;
    if (area > 1e-6) rmin = Math.min(rmin, ab * bc * ca / (4 * area));
    slope = Math.max(slope, Math.abs(P[(i + 1) % n].y - b.y) / sp);
  }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (Math.min(j - i, n - (j - i)) * sp < 50) continue;
    sep = Math.min(sep, Math.hypot(P[i].x - P[j].x, P[i].z - P[j].z));
  }
  const radiusAt = (i) => { const a = P[(i - 6 + n) % n], b = P[i], c = P[(i + 6) % n];
    const ab = Math.hypot(a.x - b.x, a.z - b.z), bc = Math.hypot(b.x - c.x, b.z - c.z), ca = Math.hypot(c.x - a.x, c.z - a.z);
    const area = Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)) / 2; return area < 1e-6 ? 9999 : ab * bc * ca / (4 * area); };
  const padR = D.pads.map((p) => { let bi = 0, bd = 1e12; P.forEach((q, i) => { const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < bd) { bd = d; bi = i; } }); return Math.min(radiusAt(bi), 999).toFixed(0); });
  console.log('  local corner radius at each boost pad (m):', padR.join(', '));
  const need = 2 * D.HALF + 6, yMin = Math.min(...P.map((p) => p.y)), yMax = Math.max(...P.map((p) => p.y));
  const good = rmin >= 14 && sep >= need && yMin >= 0;
  console.log(`[geometry ${label}] length=${D.trackLen.toFixed(0)}m half=${D.HALF} tightest radius=${rmin.toFixed(1)}m  closest approach=${sep.toFixed(1)}m (need >= ${need})  height ${yMin.toFixed(1)}..${yMax.toFixed(1)}m  max slope=${(slope * 100).toFixed(0)}%  ${good ? 'OK' : 'PROBLEM'}`);
  return good;
}
(async () => {
  tick(5);
  if (hasCourses) {
    await new Promise((r) => setTimeout(r, 600)); tick(2);
    const ids = D.COURSES.map((c) => c.id).join(',');
    console.log('courses after loading courses/ :', ids, '| picker buttons:', leaves(els.picker).length);
    const okLoad = /^kerb,harbour,ridge,summit,canyon,harvest,coast,moon,lakeside(,[a-z0-9-]+)*$/.test(ids) && leaves(els.picker).length === D.COURSES.length && D.COURSES.length >= 9 && !fetched.some((u) => u.includes('..'));
    console.log(okLoad ? 'PASS  courses/ folder: good course added, broken/duplicate/escaping entries ignored' : 'FAIL  courses/ folder loading');
    if (!okLoad) process.exitCode = 1;
  }
  let ok = true;
  for (const c of D.COURSES) {
    D.selectCourse(c.id);
    ok = geometry(c.name) && ok;
    console.log('  blurb:', els.coursemsg.textContent);
    ok = race(c.name) && ok;
    els.tomenu.h.click(); tick(5);
  }
  const tagDraws = 6; // the six name tags also clear their own small canvas once at startup
  console.log(`minimap: ${calls.clearRect - tagDraws} frames drawn, ${calls.arc} bot dots (expect 5 per frame = ${(calls.clearRect - tagDraws) * 5})`);
  { const want = (calls.clearRect - tagDraws) * 5; ok = ok && calls.arc <= want && calls.arc >= want * 0.97 - 300; } // a few name-tag redraws when a race starts; a bot that is out (burst tyre) is not drawn, so allow a small shortfall
  // ---- boost fade-out, grass, and the off-course ("missed checkpoint") rule
  {
    D.selectCourse('harbour'); tick(5);
    const fake = () => ({ speed: 58, boost: 0, dist: 0, kind: 'local', cc: 1, steer: 0, drift: 0, finished: false, x: 0, z: 0, h: 0 });
    const gas = { steer: 0, gas: true, brake: false, drift: false };
    let r = fake(), n = 0, prev = 58, maxStep = 0; while (r.speed > 40.05 && n < 900) { D.step(r, gas, 1 / 60); maxStep = Math.max(maxStep, prev - r.speed); prev = r.speed; n++; }
    console.log(`boost fade (gas held): 58 -> 40 m/s in ${(n / 60).toFixed(2)} s, steepest ${(maxStep * 60).toFixed(0)} m/s^2 (was 0.4-1 s, 45 m/s^2)`);
    const fadeOk = n / 60 > 1.1 && n / 60 < 2.2 && maxStep * 60 < 30;
    r = fake(); r.speed = 40; r.dist = D.HALF + 5; n = 0; while (r.speed > 20.5 && n < 900) { D.step(r, gas, 1 / 60); n++; }
    console.log(`grass: 40 m/s -> ${r.speed.toFixed(1)} m/s (${(r.speed * 3).toFixed(0)} km/h) in ${(n / 60).toFixed(2)} s`);
    const grassOk = n / 60 < 0.8 && r.speed > 19.9;
    r = fake(); r.speed = 5; n = 0; while (r.speed < 39.9 && n < 900) { D.step(r, gas, 1 / 60); n++; }
    console.log(`acceleration 5 -> 40 m/s: ${(n / 60).toFixed(2)} s, top speed ${r.speed.toFixed(1)}`);
    const accOk = Math.abs(r.speed - 40) < 0.2 && n / 60 > 1.2 && n / 60 < 1.6;
    // cutting across the infield, or skipping ahead on the road: not rewarded, warned, then put back at the last checkpoint passed
    els.go.h.click({}); tick(60 * 3 + 30); tick(60 * 3);
    const cases = [['across to the far side of the course', 0.5], ['skipping a quarter lap ahead on the road', 0.25]]; let casesOk = true;
    for (const [what, frac] of cases) {
      const idx0 = D.player.idx, laps0 = D.player.laps, far = D.pts[(idx0 + Math.floor(D.N * frac)) % D.N];
      Object.assign(D.player, { x: far.x, z: far.z, speed: 30 }); tick(30);
      const warned = els.warn.hidden === false; tick(60 * 2 + 30);
      const back = D.player.idx - idx0 >= -3 && D.player.idx - idx0 < 40 && D.player.dist < 12 && els.warn.hidden === true && D.lostT === 0 && D.player.laps === laps0;
      console.log(`${what}: warning shown=${warned}, put back near the start of the cut (idx ${idx0} -> ${D.player.idx}, laps ${laps0} -> ${D.player.laps}) = ${back}`);
      casesOk = casesOk && warned && back; tick(60);
    }
    // grass for too long, close to the road: counts as off course after a few seconds
    { const I = D.player; const side = D.pts[I.idx], gx = side.x, gz = side.z; let seen = '', t = 0;
      for (let f = 0; f < 60 * 12; f++) { const q = D.pts[I.idx]; const nx = -(D.pts[(I.idx + 1) % D.N].z - D.pts[(I.idx + D.N - 1) % D.N].z), nz = D.pts[(I.idx + 1) % D.N].x - D.pts[(I.idx + D.N - 1) % D.N].x, l = Math.hypot(nx, nz);
        Object.assign(I, { x: q.x + (nx / l) * (D.HALF + 6), z: q.z + (nz / l) * (D.HALF + 6), speed: 0 }); tick(1); if (els.warn.hidden === false && !seen) { seen = D.lostWhy; t = f / 60; } if (seen && els.warn.hidden === true) break; }
      const ok = seen === 'OFF COURSE' && t > 5.5 && t < 8.5;
      console.log(`staying on the grass 6 m off the road: warning "${seen}" after ${t.toFixed(1)} s = ${ok}`); casesOk = casesOk && ok; tick(120); }
    // the player's own Respawn key (R): back to the last checkpoint, gentle speed; ignored when not racing or too soon after the last press
    { const I = D.player; I.speed = 35; tick(60); const gate = I.gate, gi = D.gateIdx(gate), x0 = I.x;
      handlers.keydown.forEach((f) => f({ code: 'KeyR', target: {}, preventDefault() {} })); const jumped = Math.hypot(I.x - D.pts[gi].x, I.z - D.pts[gi].z) < 2 && I.speed === 10 && I.dist < 1;
      I.speed = 35; handlers.keydown.forEach((f) => f({ code: 'KeyR', target: {}, preventDefault() {} })); const cooled = I.speed === 35; // second press within the cooldown does nothing
      tick(60); const again = (() => { handlers.keydown.forEach((f) => f({ code: 'KeyR', target: {}, preventDefault() {} })); return I.speed === 10; })();
      console.log(`Respawn key: back at last checkpoint (gate ${gate}) = ${jumped}, quick second press ignored = ${cooled}, works again after the cooldown = ${again}`);
      casesOk = casesOk && jumped && cooled && again; tick(60); }
    let guard = 0; while (D.state !== 'done' && guard++ < 60 * 400) tick(1);
    const finished = D.player.finished && D.player.laps >= 3;
    console.log('  the race can still be finished afterwards:', finished);
    els.tomenu.h.click(); tick(5);
    const mechOk = fadeOk && grassOk && accOk && casesOk && finished && els.warn.hidden === true;
    console.log(mechOk ? 'PASS  boost fade, grass, acceleration and off-course rule' : 'FAIL  boost fade / grass / off-course rule');
    if (!mechOk) process.exitCode = 1;
  }
  // ---- karts follow the ground: road, embankment slope, then flat ground (they used to hover at road height)
  {
    D.selectCourse('ridge'); tick(5); els.go.h.click({}); tick(60 * 3 + 30);
    let hi = 0; D.pts.forEach((q, i) => { if (q.y > D.pts[hi].y) hi = i; });
    const q = D.pts[hi], nv = D.nrmAt(hi), nl = Math.hypot(nv.x, nv.z), P = D.player, results = [];
    for (const off of [0, 5, 9, 30]) {
      const lat = off === 0 ? 0 : D.HALF + off; // metres from the centre line
      Object.assign(P, { x: q.x + (nv.x / nl) * lat, z: q.z + (nv.z / nl) * lat, y: q.y, vy: 0, speed: 0, idx: hi, h: 0 });
      const track = []; for (let f = 0; f < 75; f++) { tick(1); if (P.dist > D.HALF + 40) break; Object.assign(P, { x: q.x + (nv.x / nl) * lat, z: q.z + (nv.z / nl) * lat }); track.push(P.y); }
      const out = lat - (D.HALF + 1.4), expect = out <= 0 ? q.y : Math.max(0, q.y - out / 1.2);
      results.push([off, P.y, expect]);
    }
    const okT = results.every(([off, y, e]) => Math.abs(y - e) < 0.8);
    console.log('ground height at the top of Ridgeback (road ' + q.y.toFixed(1) + ' m): ' + results.map(([o, y, e]) => `${o === 0 ? 'on road' : o + ' m past edge'} -> ${y.toFixed(1)} (expect ${e.toFixed(1)})`).join('; '));
    console.log(okT ? 'PASS  karts follow the road, slide down the embankment and fall to the ground' : 'FAIL  kart height'); if (!okT) process.exitCode = 1;
    els.tomenu.h.click(); tick(5);
  }
  if (process.argv[3]) {
    const load = (p) => { const b = fs.readFileSync(p); return { name: path.basename(p), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
    handlers.drop[0]({ preventDefault() {}, dataTransfer: { files: [load(process.argv[3])] } });
    await new Promise((r) => setTimeout(r, 300));
    console.log('after import:', els.coursemsg.textContent);
    ok = race('imported') && ok; els.tomenu.h.click(); tick(5);
    D.selectCourse('harbour'); D.selectCourse('imported'); await new Promise((r) => setTimeout(r, 300));
    console.log('re-select imported after a built-in:', els.coursemsg.textContent);
    const bad = { name: 'bad.glb', arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer };
    handlers.drop[0]({ preventDefault() {}, dataTransfer: { files: [bad] } }); await new Promise((r) => setTimeout(r, 200));
    console.log('after bad file:', els.coursemsg.textContent);
    handlers.drop[0]({ preventDefault() {}, dataTransfer: { files: [load(process.argv[4])] } }); await new Promise((r) => setTimeout(r, 300));
    console.log('after no-CP file:', els.coursemsg.textContent, '| half still', D.HALF.toFixed(1));
  }
  const eng = audioLog.nodes.find((n) => n.type === 'sawtooth'); let maxStep = 0; for (let i = 1; i < eng.log.length; i++) maxStep = Math.max(maxStep, Math.abs(eng.log[i] - eng.log[i - 1]));
  console.log(`engine pitch of the player's kart: ${eng.log.length} updates, pitch range ${Math.min(...eng.log).toFixed(0)}-${Math.max(...eng.log).toFixed(0)} Hz, largest change between frames ${maxStep.toFixed(2)} Hz`);
  const steps = []; for (let i = 1; i < eng.log.length; i++) steps.push(Math.abs(eng.log[i] - eng.log[i - 1])); steps.sort((x, y) => x - y); const p99 = steps[Math.floor(steps.length * 0.99)];
  console.log(`  pitch change per frame: 99th percentile ${p99.toFixed(2)} Hz, largest ${maxStep.toFixed(2)} Hz (limits 2 and 10: easing allows at most ~8 Hz on an abrupt stop)`);
  if (maxStep >= 10 || p99 >= 2) { ok = false; console.log('FAIL  engine pitch is not smooth'); }
  console.log(`audio: contexts=${audioLog.ctx} oscillators=${audioLog.osc} (expect 12 = 6 karts x 2) freq updates=${audioLog.freqSets.length} max gain=${audioLog.gainMax.toFixed(3)}`);
  ok = ok && audioLog.ctx === 1 && audioLog.osc >= 12 && audioLog.freqSets.length > 1000 && audioLog.gainMax > 0.01;
  console.log(ok && !process.exitCode ? 'RESULT: PASS' : 'RESULT: FAIL');
})();
