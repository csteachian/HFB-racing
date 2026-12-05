// Office chair mode (hidden): speed, erratic motion, swivel, sounds and overtake whoohoos. Usage: node office_sim.js ../game.js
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
  createGain() { return node(); } createStereoPanner() { return node(); } createBuffer() { return { getChannelData: () => new Float32Array(8) }; } createBufferSource() { audioLog.noise = (audioLog.noise || 0) + 1; return Object.assign(node(), { buffer: null, loop: false }); } get sampleRate() { return 8; } createBiquadFilter() { return node(); } createDynamicsCompressor() { return node(); }
  createOscillator() { audioLog.osc++; const n = node(); n.log = []; n.frequency = { value: 0, setTargetAtTime(v) { n.log.push(v); audioLog.freqSets.push(v); }, setValueAtTime() {} }; audioLog.nodes.push(n); let t = ''; Object.defineProperty(n, 'type', { get: () => t, set: (v) => { t = v; audioLog.types[v] = (audioLog.types[v] || 0) + 1; } }); return n; } resume() {} suspend() {} };
let raf = null; globalThis.requestAnimationFrame = (f) => { raf = f; };

let src = fs.readFileSync(process.argv[2], 'utf8');
src = src.replace('requestAnimationFrame(frame);\n})();', 'globalThis.__dbg = { get officeMode() { return officeMode; }, OFFICE_POOL, get online() { return online; }, racers, player, get N() { return N; }, get HALF() { return HALF; }, get state() { return state; }, get pts() { return pts; }, get tan() { return tan; }, get nrm() { return nrm; }, get pads() { return pads; }, get raceT() { return raceT; }, selectCourse, COURSES, step, VERSION, get LAPS() { return LAPS; }, get trackLen() { return trackLen; }, get lostT() { return lostT; }, get lostWhy() { return lostWhy; }, get obstacles() { return obstacles; }, get rockets() { return rockets; }, get parts() { return parts; }, get chaosOn() { return chaosOn; }, set chaosOn(v) { chaosOn = v; }, set chaosSeed(v) { chaosSeed = v; }, get shake() { return shake; }, buildObstacles, clearChaos, fireRocket, spawnRocket, startRace, hitObstacles, respawnAfterBlast, botInput, respawnKey, get camH() { return camH; }, ROCKETS, ROCKET_SPEED, BLAST_SECS, SAFE_SECS, ROCKET_OFF_SECS, headingOf, get chaosGroup() { return chaosGroup; }, get pickups() { return pickups; }, collectPickups, MAX_CARRY, PICKUPS_PER_LAP, destroyWreck, get camera() { return camera; }, get outbox() { return outbox; }, get ammoText() { return els.ammo; }, bump, get gateObjs() { return gateObjs; }, get rec() { return rec; }, tyreCheck, set tyreRand(v) { tyreRand = v; }, blowUp, loadRec, setShape, SKILLS, BOT_POOL, gateIdx, restartRace, crossTime, get gateOf() { return player.gate; }, pickNames, assignBotSkills, baseLane, lateral };\nrequestAnimationFrame(frame);\n})();');
src = src.replace('const readInput = () => ({', 'const readInput = () => globalThis.__inp ? globalThis.__inp() : ({');
src = src.replace('function playWhoohoo(x, z, own) {', 'function playWhoohoo(x, z, own) { globalThis.__whoo = (globalThis.__whoo || 0) + 1; globalThis.__whooOwn = (globalThis.__whooOwn || 0) + (own ? 1 : 0);');
new Function(src)();
globalThis.__store = {}; globalThis.localStorage = { getItem: (k) => (k in __store ? __store[k] : null), setItem: (k, v) => { __store[k] = String(v); }, removeItem: (k) => { delete __store[k]; } };
const D = globalThis.__dbg, P = D.player;
let now = 0; const tick = (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; raf(now); } };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let ok = true; const check = (c, msg) => { console.log((c ? 'PASS  ' : 'FAIL  ') + msg); if (!c) ok = false; };
const still = () => ({ steer: 0, gas: false, brake: false, drift: false });
const ids = D.COURSES.map((c) => c.id), sig = () => D.obstacles.map((o) => [o.x.toFixed(2), o.z.toFixed(2), o.kind].join()).join('|');
const mpi = () => D.trackLen / D.N;

const els2 = els;
const typeKeys = (str) => { for (const ch of str) { const e = { code: 'Key' + ch.toUpperCase(), key: ch, target: {}, repeat: false, preventDefault() {} }; (handlers.keydown || []).forEach((f) => f(e)); } };
const topSpeed = (secs) => { let m = 0; for (let i = 0; i < 60 * secs; i++) { tick(1); m = Math.max(m, Math.abs(P.speed)); } return m; };
const toMenu = () => { els.tomenu.h.click({}); tick(2); };
const setOffice = (on) => { toMenu(); if (D.officeMode !== on) typeKeys('chair'); if (D.officeMode !== on) throw new Error('could not set office mode'); };
const drive = () => { globalThis.__inp = () => ({ steer: 0, gas: true, brake: false, drift: false }); };

console.log('--- the secret');
const plainNames = D.racers.slice(1).map((r) => r.name);
check(D.officeMode === false, 'off by default');
typeKeys('chai'); check(D.officeMode === false, 'a partial word does nothing');
typeKeys('r'); check(D.officeMode === true, 'typing "chair" on the menu switches it on');
check(P.body && P.body.children.length > 20, 'the player body is now the chair (many parts)');
typeKeys('chair'); check(D.officeMode === false, 'typing it again switches it off'); typeKeys('chair'); check(D.officeMode === true, 'and on again');

console.log('--- names');
{ setOffice(true); toMenu();
  check(D.racers.slice(1).every((r) => D.OFFICE_POOL.includes(r.name)), 'chair mode: opponents are office humans (' + D.racers.slice(1).map((r) => r.name).join(', ') + ')');
  D.selectCourse('kerb'); tick(2); D.startRace(); tick(5);
  check(D.racers.slice(1).every((r) => D.OFFICE_POOL.includes(r.name)) && new Set(D.racers.map((r) => r.name)).size === 6, 'a new race deals six different names, all office humans');
  setOffice(false); toMenu(); D.startRace(); tick(5);
  check(D.racers.slice(1).every((r) => !D.OFFICE_POOL.includes(r.name)), 'karts get the usual names back');
  setOffice(true); }
console.log('--- speed: 120 km/h for karts, 150 km/h for chairs');
const run = (office) => {
  setOffice(office);
  D.chaosOn = false; D.selectCourse('kerb'); tick(2); D.racers.forEach((r, k) => { r.kind = k ? 'bot' : 'local'; r.gone = k !== 0; }); D.startRace(); tick(60 * 3 + 40);
  P.boost = 0; drive();
  const m = topSpeed(14); return m;
};
const kart = run(false), chair = run(true);
console.log(`  kart top ${(kart * 3).toFixed(0)} km/h, chair top ${(chair * 3).toFixed(0)} km/h (boost pads included)`);
check(kart * 3 > 110 && kart * 3 < 180, 'a kart still tops out around 120 km/h (up to ~175 on a boost pad)');
check(chair * 3 > 140 && chair * 3 < 225, 'a chair reaches 150 km/h (up to ~217 on a boost pad)');

console.log('--- erratic: a chair held straight on a straight wanders more than a kart');
const wander = (office) => {
  setOffice(office);
  D.selectCourse('kerb'); tick(2); D.racers.forEach((r, k) => { r.kind = k ? 'bot' : 'local'; r.gone = k !== 0; });
  D.startRace(); tick(60 * 3 + 40); let hs = [], last = P.h, tot = 0;
  globalThis.__inp = () => ({ steer: 0, gas: true, brake: false, drift: false });
  for (let i = 0; i < 60 * 3; i++) { tick(1); tot += Math.abs(wrap(P.h - last)); last = P.h; }
  return tot;
};
const wk = wander(false), wc = wander(true);
console.log(`  total heading change in 3 s with no steering: kart ${wk.toFixed(2)} rad, chair ${wc.toFixed(2)} rad`);
check(wc > 0.5 && wc > 3 * wk, 'the chair swerves on its own, the kart does not');

console.log('--- swivel: the chair body turns when steering, spins in a drift, and settles back');
{ setOffice(true);
  D.selectCourse('kerb'); tick(2); D.racers.forEach((r, k) => { r.kind = k ? 'bot' : 'local'; r.gone = k !== 0; }); D.startRace(); tick(60 * 3 + 40);
  globalThis.__inp = () => ({ steer: 1, gas: true, brake: false, drift: false }); tick(40);
  const left = P.body.rotation.y;
  globalThis.__inp = () => ({ steer: -1, gas: true, brake: false, drift: false }); tick(60);
  const right = P.body.rotation.y;
  check(left > 0.2 && right < -0.2, `body swings into the turn (left ${left.toFixed(2)} rad, right ${right.toFixed(2)} rad)`);
  globalThis.__inp = () => ({ steer: 1, gas: true, brake: false, drift: true }); let tot = 0, la = P.body.rotation.y; for (let i = 0; i < 90; i++) { tick(1); tot += Math.abs(wrap(P.body.rotation.y - la)); la = P.body.rotation.y; }
  check(tot > 2 * Math.PI, `drifting spins the chair right round (${(tot / (2 * Math.PI)).toFixed(1)} turns in 1.5 s)`);
  globalThis.__inp = () => ({ steer: 0, gas: false, brake: true, drift: false }); tick(180);
  check(Math.abs(P.body.rotation.y) < 0.35, `and it settles back facing forward (${P.body.rotation.y.toFixed(2)} rad)`);
}

console.log('--- sound');
{ const before = audioLog.types.triangle || 0;
  tick(5);
  check(audioLog.types.square > 0 && audioLog.noise > 0, 'chair voices use the rumble and the floor-noise layer');
  setOffice(false); tick(5); setOffice(true); tick(5);
  check(D.officeMode === true, 'toggling back and forth is fine');
}

console.log('--- whoohoo when a chair overtakes another');
{ setOffice(true); globalThis.__whoo = 0; globalThis.__whooOwn = 0;
  D.selectCourse('kerb'); tick(2); D.racers.forEach((r, k) => { r.kind = k ? 'bot' : 'local'; r.gone = false; });
  D.startRace(); tick(60 * 3 + 40 + 60 * 4); // past the 3 s start grace
  // put the player 6 m behind bot 1 on the same lane, both at speed, then let the player pass
  const B = D.racers[1], i0 = 40, p = D.pts[i0], n = D.nrm[i0], t = D.tan[i0], hd = D.headingOf(t);
  D.racers.forEach((r, k) => { if (k > 1) r.gone = true; });
  globalThis.__inp = () => ({ steer: 0, gas: true, brake: false, drift: false });
  Object.assign(B, { x: p.x + t.x * 6, z: p.z + t.z * 6, h: hd, speed: 20, idx: i0 + 2 }); Object.assign(P, { x: p.x, z: p.z, h: hd, speed: 40, idx: i0 });
  P.laps = B.laps = 0; for (let i = 0; i < 200; i++) tick(1);
  console.log(`  whoohoos: ${globalThis.__whoo} (player's own: ${globalThis.__whooOwn})`);
  check(globalThis.__whoo >= 1, 'an overtake makes a whoohoo');
  setOffice(false); const w0 = globalThis.__whoo; // switch off, then overtake again: silence
  D.selectCourse('kerb'); tick(2); D.startRace(); tick(60 * 3 + 40); Object.assign(B, { x: p.x + t.x * 6, z: p.z + t.z * 6, h: hd, speed: 20, idx: i0 + 2 }); Object.assign(P, { x: p.x, z: p.z, h: hd, speed: 40, idx: i0 }); for (let i = 0; i < 200; i++) tick(1);
  check(globalThis.__whoo === w0, 'no whoohoos in normal karts');
}

console.log('--- full races in chair mode on every course: bots finish, nothing goes bad');
setOffice(true);
for (const id of ids) {
  D.racers.forEach((r, k) => Object.assign(r, { kind: k ? 'bot' : 'local', gone: false, dead: 0, safe: 0, finished: false }));
  toMenu(); D.chaosOn = false; D.selectCourse(id); tick(2); D.startRace();
  globalThis.__inp = () => D.botInput(P, 1 / 60);
  let guard = 0, bad = false; tick(60 * 4); const t0 = D.raceT;
  while (D.state !== 'done' && guard++ < 60 * 900) { tick(1); D.racers.forEach((r) => { if (!isFinite(r.x + r.z + r.y + r.h + r.speed)) bad = true; }); }
  for (let g2 = 0; g2 < 60 * 200 && D.racers.some((r) => !r.finished); g2++) tick(1);
  const fin = D.racers.filter((r) => r.finished).length, topv = Math.max(...D.racers.map((r) => 0));
  console.log(`  ${id.padEnd(8)} finished ${fin}/6 in ${D.raceT.toFixed(0)} s, whoohoos so far ${globalThis.__whoo}`);
  check(D.state === 'done' && fin >= 5 && !bad, `${id}: the race ends in chair mode with no bad numbers`);
}
console.log(ok ? '\nRESULT: PASS' : '\nRESULT: FAIL');
