import * as THREE from 'three';
import { RIG } from './toon.js';
import { Post } from './post.js';
import { ROOMS } from './rooms.js';
import { CAST, makeCharacter } from './cast.js';
import { PROLOGUE, EPILOGUE, FINALE_OPEN, EVIDENCE, SPOTS, TALK, DEDUCTION, ACCUSE_LINES } from './story.js';
import { audioStart, sfx, ambience } from './audio.js';
import { attachModel } from './tripo.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toonMaterial, outlineMaterial } from './toon.js';

const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 120);
const post = new Post(renderer, scene, cam);
const resize = () => { const pr = Math.min(devicePixelRatio, 1.75); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); post.size(innerWidth, innerHeight, pr); }; addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- state
const S = { room: null, R: null, visited: new Set(), ev: new Set(), heard: new Set(), mode: 'title', hearts: 3, busy: false, t: 0 };
const KEY_EV = ['watch', 'weight', 'wire', 'radio', 'log', 'letter', 'starlog', 'dial'];
const chars = {}; let player;
const ready = () => KEY_EV.every(e => S.ev.has(e));

// ---------------------------------------------------------------- loading
async function load() {
  const ids = Object.keys(CAST); for (let i = 0; i < ids.length; i++) { $('#start').textContent = `LOADING ${CAST[ids[i]].name.toUpperCase()}…`; await wait(16); const c = makeCharacter(ids[i]); chars[ids[i]] = c; c.group.visible = false; scene.add(c.group); }
  player = chars.sora; player.group.visible = true;
  // user-supplied rigged models
  S.followers = [];
  try { const cfg = await (await fetch('models/cast.json', { cache: 'no-store' })).json();
    for (const m of cfg.models || []) { const c = chars[m.id]; if (!c) continue; $('#start').textContent = `LOADING ${m.file}…`;
      try { c.body.H = m.height || c.body.H; await attachModel(c, 'models/' + m.file, { height: m.height, face: m.face });
        if (m.name) CAST[m.id].name = m.name; if (m.id !== 'sora' && !TALK[m.id]) S.followers.push(m.id); } catch (e) { console.warn('model', m.file, e); } } } catch (e) { console.warn('no models/cast.json', e); }
  for (const k of S.followers) chars[k].group.visible = true;
  $('#start').textContent = 'LOADING CLUES…'; await loadProps();
  try { const g = await new GLTFLoader().loadAsync('models/genzo.glb'); const m = g.scene; m.traverse(n => { if (n.isMesh) { const mat = toonMaterial({ map: n.material.map }); mat.uniforms.uTexMix = { value: 0.55 }; mat.defines = { TEXMIX: 1 }; n.material = mat; n.castShadow = true; const ol = n.clone(); ol.material = outlineMaterial(1.3, 0.0); ol.castShadow = false; n.parent.add(ol); } });
    m.rotation.set(Math.PI / 2, 0, 0.12); m.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(m); m.position.set(0.9, -bb.min.y + 0.005, -2.55); S.genzo = m; } catch (e) { console.warn('genzo', e); }
  enterRoom(Q.get('room') || 'foyer', null, true);
  $('#start').disabled = false; $('#start').textContent = 'BEGIN INVESTIGATION';
  if (Q.has('ev')) Q.get('ev').split(',').forEach(e => S.ev.add(e === 'all' ? null : e)), Q.get('ev') === 'all' && KEY_EV.concat('umbrella').forEach(e => S.ev.add(e)), S.ev.delete(null);
  if (Q.has('auto')) begin();
}
$('#start').onclick = begin;
async function begin() {
  if (S.mode !== 'title') return; audioStart(); $('#title').classList.add('hide'); S.mode = 'cine'; ambienceFor(S.room);
  if (!Q.has('skip')) await runScript(PROLOGUE); else await titleCard(300);
  S.mode = 'explore'; hud(true); objective();
}

// ---------------------------------------------------------------- clue props (Tripo, web/models/props)
// [file, x, y, z, rotX, rotY, hides placeholder]
const PROPS = {
  gallery: [['watch', 1.55, 0.004, -1.45, 0, 0.6, 'ph_watch'], ['weight', -0.3, 0.0, -1.7, Math.PI / 2, 0.7, 'ph_weight'], ['wire', 1.3, 0.004, 0.3, 0, 0.3, 'ph_wire']],
  tearoom: [['radio', -2.95, 0.465, 0.42, 0, 0.25]],
  conservatory: [['log', 5.05, 1.0, 2.4, 0, -0.3, 'ph_log']],
  library: [['letter', 2.7, 0.975, -0.85, 0, 0.15, 'ph_papers'], ['dial', 4.15, 0.97, -0.42, 0, -0.6]],
  observatory: [['starlog', 4.65, 0.94, 1.0, 0, -0.4, 'ph_starlog']],
};
const propCache = {};
async function loadProps() { const L = new GLTFLoader(); await Promise.all([...new Set(Object.values(PROPS).flat().map(p => p[0]))].map(async n => { try { const g = await L.loadAsync(`models/props/${n}.glb`); g.scene.traverse(o => { if (o.isMesh) { const mat = toonMaterial({ map: o.material.map }); mat.uniforms.uTexMix = { value: 0.6 }; mat.defines = { TEXMIX: 1 }; o.material = mat; o.castShadow = true; o.receiveShadow = true; const ol = o.clone(); ol.material = outlineMaterial(1.0, 0.0); ol.castShadow = false; o.parent.add(ol); } }); propCache[n] = g.scene; } catch (e) { console.warn('prop', n, e); } })); }
function placeProps(id, R) { for (const [n, x, y, z, rx, ry, ph] of PROPS[id] || []) { const src = propCache[n]; if (!src) continue; const m = src.clone(); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); if (rx) { m.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(m); m.position.y += y - bb.min.y; } R.group.add(m); if (ph) { const o = R.group.getObjectByName(ph); if (o) o.visible = false; } } }

// ---------------------------------------------------------------- scripted scenes
S.movers = [];
function walkTo(m) { if (!m) return Promise.resolve(); const c = chars[m.who]; c.group.visible = true; if (m.from) c.group.position.set(m.from[0], 0, m.from[1]); if (S.skipScene) { c.group.position.set(m.to[0], 0, m.to[1]); if (m.vanish) c.group.visible = false; return Promise.resolve(); } return new Promise(res => S.movers.push({ c, to: m.to, vanish: m.vanish, res })); }
function moveMovers(dt) { for (const m of S.movers.slice()) { const g = m.c.group, dx = m.to[0] - g.position.x, dz = m.to[1] - g.position.z, d = Math.hypot(dx, dz);
  if (d < 0.06 || S.skipScene) { m.c.walk = 0; S.movers.splice(S.movers.indexOf(m), 1); if (m.vanish) g.visible = false; m.res(); continue; }
  const sp = Math.min(2.0, d * 3); g.position.x += dx / d * sp * dt; g.position.z += dz / d * sp * dt; const a = Math.atan2(dx, dz); g.rotation.y += Math.atan2(Math.sin(a - g.rotation.y), Math.cos(a - g.rotation.y)) * Math.min(1, dt * 9); m.c.walk = lerp(m.c.walk, 1, Math.min(1, dt * 8)); } }
async function stageScene(o) {
  $('#fade').classList.add('on'); await wait(450); S.bodyHere = !!o.body;
  enterRoom(o.room, null, false, o.npcs || {});
  const [x, z, ry] = o.player; player.group.position.set(x, 0, z); player.group.rotation.y = ry;
  (S.followers || []).forEach((k, i) => { const f = chars[k].group; f.position.set(x + (i ? 0.85 : -0.85), 0, z + 0.7); f.rotation.y = ry; chars[k].walk = 0; });
  for (const k of S.npcs) { const c = chars[k]; face(c, [x, z]); c.home = [c.group.position.x, c.group.position.z, c.group.rotation.y]; }
  if (o.dawn) { post.u.tint.value.set('#ffe2c4'); RIG.uLit.value.set('#ffe8d0'); scene.background = new THREE.Color('#5a4a68'); }
  shot = null; camSnap = true; render(0); await wait(120); $('#fade').classList.remove('on'); await wait(300);
}
async function runScript(steps) {
  S.mode = 'cine'; document.body.classList.add('cine'); hud(false);
  for (const st of steps) {
    if (st.stage) await stageScene(st.stage);
    if (S.skipScene && !st.stage && !st.card && !st.end) continue;
    if (st.say) await say(st.say, { keep: true });
    if (st.walk) await Promise.all([walkTo(st.walk), walkTo(st.also)]);
    if (st.shot) { shot = { fixed: st.shot }; await wait(700); }
    if (st.bells) { shot = shot?.fixed ? shot : shot; sfx.bell(st.bells); await wait(st.bells * 900 + 300); }
    if (st.crash) { sfx.crash(); shake = 1.4; fx('flash'); fxLines = 1; await wait(900); }
    if (st.card) { $('#dlg').classList.add('hide'); await titleCard(); }
  }
  S.skipScene = false; $('#dlg').classList.add('hide'); document.body.classList.remove('cine'); shot = null;
}

// ---------------------------------------------------------------- rooms
function enterRoom(id, from, first, cast) {
  if (S.R) scene.remove(S.R.group);
  const R = ROOMS[id](); S.R = R; R.group.traverse(o => { if (o.isPointLight) { o.intensity *= .35; o.userData.base = o.intensity; } else if (o.isHemisphereLight) o.intensity *= .55; else if (o.isAmbientLight) o.intensity *= .6; else if (o.isDirectionalLight) o.intensity *= .8; }); S.room = id; scene.add(R.group); S.visited.add(id);
  scene.background = new THREE.Color(R.bg); RIG.uDir.value.set(...R.rig.d).normalize(); RIG.uLit.value.set(R.rig.lit); RIG.uShade.value.set(R.rig.shade); RIG.uRim.value.set(R.rig.rim); RIG.uRimDir.value.set(...R.rig.rd).normalize();
  post.bloom.strength = R.bloom; post.u.tint.value.set(R.tint);
  for (const k in chars) if (k !== 'sora' && !S.followers?.includes(k)) chars[k].group.visible = false;
  const finale = !cast && id === 'observatory' && ready() && !S.solved;
  placeProps(id, R); R.setBody?.(!!S.bodyHere); if (R.bodyGroup && S.genzo) { R.bodyGroup.children.forEach(o => o.visible = false); R.bodyGroup.add(S.genzo); }
  const npcs = cast || (finale ? { hatano: [-2.6, .8, .9], aoi: [-1.4, -.1, .6], shizuka: [-.2, -.7, .2], hana: [1.1, -.6, -.2], ren: [2.4, .2, -.7], amano: [3.4, 1.3, -1.1] } : R.npcs);
  S.npcs = Object.entries(npcs).map(([k, [x, z, ry]]) => { const c = chars[k]; c.group.visible = true; c.group.position.set(x, 0, z); c.group.rotation.y = ry; c.home = [x, z, ry]; c.gesture = 'idle'; c.setMood('neutral'); c.look = null; return k; });
  const d = from && R.doors.find(d => d.to === from); let sp = d ? d.at : R.spawn;
  if (d) { const L = Math.hypot(d.at[0], d.at[1]) || 1; sp = [d.at[0] - d.at[0] / L * 1.1, d.at[1] - d.at[1] / L * 1.1]; } S.doorArmed = false;
  player.group.position.set(sp[0], 0, sp[1]); player.group.rotation.y = d ? Math.atan2(-sp[0], -sp[1] * .2) : Math.PI;
  (S.followers || []).forEach((k, i) => { const f = chars[k].group; f.position.set(sp[0] + (i ? 0.9 : -0.9), 0, sp[1] + 0.9); f.rotation.y = player.group.rotation.y; });
  if (finale) (S.followers || []).forEach((k, i) => { chars[k].group.position.set(i ? 1.7 : -0.5, 0, 3.4); chars[k].group.rotation.y = Math.PI; });
  S.target = null; S.finale = finale; camSnap = true;
  $('#room span').textContent = 'Room ' + (Object.keys(ROOMS).indexOf(id) + 1); $('#room b').textContent = R.name;
  if (!first) ambienceFor(id);
}
function ambienceFor(id) { ambience({ foyer: { rain: .14, hum: 55 }, gallery: { tick: .25, hum: 49 }, conservatory: { rain: .3 }, tearoom: { hum: 65, fire: .05 }, library: { fire: .16, tick: .05 }, observatory: { hum: 73 } }[id] || {}); }
async function goDoor(d) {
  S.busy = true; sfx.door(); $('#fade').classList.add('on'); await wait(480); const from = S.room; enterRoom(d.to, from); render(0); await wait(120); $('#fade').classList.remove('on');
  const first = !S.seen?.[d.to]; (S.seen ||= {})[d.to] = 1; S.busy = false;
  if (S.finale) return finale(); if (first) titleCard(); objective();
}
async function titleCard(ms = 2300) { const R = S.R, c = $('#card'); c.querySelector('.no').textContent = 'ROOM ' + (Object.keys(ROOMS).indexOf(S.room) + 1); c.querySelector('.nm').textContent = R.name; c.querySelector('.sb').textContent = R.sub; c.classList.add('show'); sfx.bell(1); await wait(ms); c.classList.remove('show'); }

// ---------------------------------------------------------------- input
const keys = {}; addEventListener('keydown', e => { keys[e.code] = true; onKey(e); }); addEventListener('keyup', e => keys[e.code] = false);
function onKey(e) {
  if (S.mode === 'talk' || S.mode === 'cine') { if (e.code === 'Escape' && S.mode === 'cine') { S.skipScene = true; if (typing) typing.finish(); advance(); return; } if (['Space', 'Enter', 'KeyE'].includes(e.code)) advance(); const n = +e.key; if (n >= 1 && n <= 9) $('#choices').children[n - 1]?.click(); return; }
  if (S.mode === 'book') { if (['Escape', 'KeyN', 'Tab'].includes(e.code)) closeBook(); return; }
  if (S.mode !== 'explore' || S.busy) return;
  if (e.code === 'KeyE' || e.code === 'Space') interact();
  if (e.code === 'KeyN' || e.code === 'Tab') { e.preventDefault(); openBook(); }
  if (e.code === 'KeyM') openMap();
}
const ray = new THREE.Raycaster(), floor = new THREE.Plane(V(0, 1, 0), 0), mouse = new THREE.Vector2();
renderer.domElement.addEventListener('pointerdown', e => {
  if (S.mode === 'talk' || S.mode === 'cine') return advance();
  if (S.mode !== 'explore' || S.busy) return;
  mouse.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(mouse, cam);
  const hit = targets().map(t => ({ t, d: ray.ray.distanceToPoint(V(t.p[0], t.h ?? .9, t.p[1])) })).filter(x => x.d < (x.t.kind === 'npc' ? .55 : .5)).sort((a, b) => a.d - b.d)[0];
  if (hit) { S.target = { p: hit.t.p, then: hit.t }; return; }
  const p = V(); if (ray.ray.intersectPlane(floor, p)) S.target = { p: [p.x, p.z] };
});

// ---------------------------------------------------------------- explore
function targets() {
  const R = S.R, list = [];
  for (const k of S.npcs) { const g = chars[k].group.position; list.push({ kind: 'npc', id: k, p: [g.x, g.z], h: 1.2, label: 'Talk to ' + CAST[k].name.split(' ').slice(-1)[0].replace('Kanzaki', 'Officer Kanzaki') }); }
  if (!S.finale) { for (const s of R.spots) list.push({ kind: 'spot', id: s.id, p: s.at, h: .6, label: (S.ev.has(SPOTS[s.id].ev) ? '✓ ' : 'Inspect: ') + s.label }); for (const d of R.doors) list.push({ kind: 'door', d, p: d.at, h: 1.2, label: '→ ' + d.label }); }
  return list;
}
let near = null;
function explore(dt) {
  const R = S.R, g = player.group, p = g.position; let mx = 0, mz = 0;
  if (keys.KeyW || keys.ArrowUp) mz -= 1; if (keys.KeyS || keys.ArrowDown) mz += 1; if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
  if (mx || mz) S.target = null;
  if (S.target) { const dx = S.target.p[0] - p.x, dz = S.target.p[1] - p.z, d = Math.hypot(dx, dz), stop = S.target.then ? (S.target.then.kind === 'door' ? .2 : 1.05) : .08; if (d < stop) { const t = S.target.then; S.target = null; if (t) return use(t); } else { mx = dx / d; mz = dz / d; } }
  const len = Math.hypot(mx, mz); let speed = 0;
  if (len > 0) { mx /= len; mz /= len; speed = 2.6; const nx = p.x + mx * speed * dt, nz = p.z + mz * speed * dt; const [W, D] = R.size; const ok = (x, z) => Math.abs(x) < W / 2 - .45 && Math.abs(z) < D / 2 - .45 && !R.obstacles.some(([ox, oz, hw, hd]) => Math.abs(x - ox) < hw + .25 && Math.abs(z - oz) < hd + .25) && !S.npcs.some(k => chars[k].group.position.distanceTo(V(x, 0, z)) < .55);
    if (ok(nx, nz)) p.set(nx, 0, nz); else if (ok(nx, p.z)) p.x = nx; else if (ok(p.x, nz)) p.z = nz; else S.target = null;
    const a = Math.atan2(mx, mz), da = Math.atan2(Math.sin(a - g.rotation.y), Math.cos(a - g.rotation.y)); g.rotation.y += da * Math.min(1, dt * 12);
    if (((S.t * 2.2) % 1) < (((S.t - dt) * 2.2) % 1)) sfx.step(); }
  player.walk = lerp(player.walk, speed ? 1 : 0, Math.min(1, dt * 10));
  // companions trail behind the player
  (S.followers || []).forEach((k, i) => { const f = chars[k], fp = f.group.position, back = player.group.rotation.y + Math.PI + (i ? 0.55 : -0.55);
    const tx = p.x + Math.sin(back) * 1.1, tz = p.z + Math.cos(back) * 1.1, dx = tx - fp.x, dz = tz - fp.z, d = Math.hypot(dx, dz);
    if (d > 0.35) { const sp2 = Math.min(3.0, d * 2.2); fp.x += dx / d * sp2 * dt; fp.z += dz / d * sp2 * dt; const a = Math.atan2(dx, dz); f.group.rotation.y += Math.atan2(Math.sin(a - f.group.rotation.y), Math.cos(a - f.group.rotation.y)) * Math.min(1, dt * 8); f.walk = lerp(f.walk, Math.min(1, sp2 / 2.4), Math.min(1, dt * 8)); }
    else { f.walk = lerp(f.walk, 0, Math.min(1, dt * 8)); f.look = near && near.kind === 'npc' ? chars[near.id].headWorld(V()) : player.headWorld(V()); } });
  // doors: walking onto them
  // doors trigger only after the player has stepped clear of every door, and only when walking toward it
  const nearest = Math.min(...R.doors.map(d => Math.hypot(p.x - d.at[0], p.z - d.at[1])));
  if (nearest > 0.9) S.doorArmed = true;
  if (S.doorArmed && speed) for (const d of R.doors) { const dx = d.at[0] - p.x, dz = d.at[1] - p.z, dist = Math.hypot(dx, dz); if (dist < .5 && (dist < 0.05 || (dx * mx + dz * mz) / dist > 0.2)) return goDoor(d); }
  // nearest interactable
  const list = targets().filter(t => t.kind !== 'door'); near = null; let best = 1.6; for (const t of list) { const d = Math.hypot(t.p[0] - p.x, t.p[1] - p.z); if (d < best) { best = d; near = t; } }
  const pr = $('#prompt'); if (near) { pr.innerHTML = `<kbd>E</kbd>${near.label}`; pr.classList.remove('hide'); } else pr.classList.add('hide');
  // NPCs glance at the player when close
  for (const k of S.npcs) { const c = chars[k]; c.look = c.group.position.distanceTo(p) < 3.2 ? player.headWorld(V()) : null; }
  player.look = near && near.kind === 'npc' ? chars[near.id].headWorld(V()) : null;
}
function interact() { if (near) use(near); }
async function use(t) {
  if (t.kind === 'door') return goDoor(t.d);
  $('#prompt').classList.add('hide');
  if (t.kind === 'spot') { const s = SPOTS[t.id]; face(player, t.p); const had = S.ev.has(s.ev); await say(had ? [['sora', 'I\'ve already noted this.', 'neutral', 'note']] : s.lines, { spot: t.p }); if (!had) give(s.ev); return objective(); }
  if (t.kind === 'npc') return conversation(t.id);
}
function face(c, p) { const g = c.group.position; c.group.rotation.y = Math.atan2(p[0] - g.x, p[1] - g.z); }

// ---------------------------------------------------------------- dialogue
let lineDone = null, typing = null;
function advance() { if (typing) { typing.finish(); return; } if (lineDone) { const f = lineDone; lineDone = null; f(); } }
function typeText(el, text, who) { return new Promise(res => { let i = 0; el.textContent = ''; const sp = chars[who]; const fin = () => { clearInterval(iv); el.textContent = text; typing = null; if (sp) sp.mouthT = 0; res(); }; const iv = setInterval(() => { i += 1; const ch = text[i - 1]; el.textContent = text.slice(0, i); if (sp) sp.typeTick(ch); if (i % 2 === 0 && who !== '*' && /\S/.test(ch)) sfx.blip(who === 'sora' ? 1.25 : CAST[who]?.body?.male ? 0.8 : 1.05); if (i >= text.length) fin(); }, 26); typing = { finish: fin }; }); }
let shot = null;
async function say(lines, ctx = {}) {
  const prevMode = S.mode; S.mode = S.mode === 'explore' ? 'talk' : S.mode; document.body.classList.add('cine'); $('#dlg').classList.remove('hide'); $('#choices').innerHTML = '';
  for (const [who, raw, mood, gest] of lines) {
    const text = raw.replace(/\{(\w+)\}/g, (x, k) => CAST[k]?.name ?? x); // {sora}/{partner}/{friend} -> names from models/cast.json
    if (S.skipScene) continue;
    if (CAST[who]?.role === 'Companion' && !S.followers?.includes(who)) continue; // companion model not installed
    const c = chars[who], other = ctx.with ? chars[ctx.with] : null;
    if (c) { c.setMood(mood || 'neutral'); c.gesture = gest || (Math.random() < .5 ? 'talk' : 'idle'); c.talk = Math.min(4, text.length * .045); }
    // listeners look at the speaker
    for (const k of [...S.npcs, 'sora', ...(S.followers || [])]) { const o = chars[k]; if (o !== c && c) { o.look = c.headWorld(V()); if (o !== player && o !== other && !S.finale) o.gesture = o.gesture === 'idle' ? 'idle' : o.gesture; } }
    if (c) c.look = (who === 'sora' ? (other || chars[S.npcs[0]]) : player)?.headWorld(V());
    if (!(shot?.fixed && who === '*')) shot = { who, other: who === 'sora' ? (other || (S.npcs[0] && chars[S.npcs[0]])) : player, spot: ctx.spot, wide: who === '*' || ctx.wide, k: Math.random() };
    if (gest === 'point' || mood === 'shock') fx(gest === 'point' ? 'point' : 'shock');
    const wEl = $('#who'); if (who === '*') wEl.style.display = 'none'; else { wEl.style.display = ''; wEl.firstChild.textContent = CAST[who].name; wEl.style.background = CAST[who].color; }
    const tx = $('#txt'); tx.classList.toggle('nar', who === '*'); $('#next').style.display = 'none';
    await typeText(tx, text, who); $('#next').style.display = '';
    await new Promise(r => lineDone = r); sfx.select();
    if (c) { c.gesture = 'idle'; c.talk = 0; }
  }
  if (!ctx.keep) { $('#dlg').classList.add('hide'); document.body.classList.remove('cine'); shot = null; S.mode = prevMode === 'talk' ? 'explore' : prevMode; for (const k of S.npcs) chars[k].setMood('neutral'); player.setMood('neutral'); }
}
function choose(opts, prompt = '') { return new Promise(res => { $('#txt').textContent = prompt; $('#next').style.display = 'none'; const box = $('#choices'); box.innerHTML = ''; opts.forEach((o, i) => { const b = document.createElement('button'); b.innerHTML = `<span style="color:var(--gold);margin-right:8px">${i + 1}</span>${o.label}${o.isNew ? '<span class="new">NEW</span>' : ''}`; if (o.done) b.classList.add('done'); b.onclick = e => { e.stopPropagation(); sfx.select(); box.innerHTML = ''; res(o.v); }; box.append(b); }); }); }
async function conversation(id) {
  const c = chars[id], T = TALK[id]; face(player, [c.group.position.x, c.group.position.z]); face(c, [player.group.position.x, player.group.position.z]); player.walk = 0;
  S.mode = 'talk'; await say(T.hello, { with: id, keep: true });
  for (;;) {
    const topics = T.topics.filter(t => !t.need || t.need.every(n => S.ev.has(n)));
    const opts = topics.map(t => ({ label: t.q, v: t, isNew: !S.heard.has(id + t.id), done: S.heard.has(id + t.id) }));
    opts.push({ label: '🔍 Present evidence', v: 'present' }, { label: 'Leave', v: 'leave' });
    shot = { who: id, other: player, k: .3 }; $('#who').firstChild.textContent = CAST[id].name; $('#who').style.background = CAST[id].color; $('#who').style.display = '';
    const v = await choose(opts);
    if (v === 'leave') break;
    if (v === 'present') { const e = await pickEvidence(`Show ${CAST[id].name.split(' ').pop()} which evidence?`); if (!e) continue; const r = T.present?.[e] || [[id, ['I don\'t know anything about that.', 'Hm. I\'m not sure what you want me to say.', 'That doesn\'t mean much to me.'][Math.random() * 3 | 0], 'think', 'think']]; await say(r, { with: id, keep: true }); continue; }
    S.heard.add(id + v.id); await say(v.lines, { with: id, keep: true }); for (const g of v.gives || []) give(g);
  }
  $('#dlg').classList.add('hide'); document.body.classList.remove('cine'); shot = null; S.mode = 'explore'; c.setMood('neutral'); c.gesture = 'idle'; c.group.rotation.y = c.home[2] + (Math.atan2(player.group.position.x - c.group.position.x, player.group.position.z - c.group.position.z) - c.home[2]) * .5; objective();
}
function give(id) { if (S.ev.has(id)) return; S.ev.add(id); const E = EVIDENCE[id], t = $('#toast'); t.querySelector('.ic').textContent = E.icon; t.querySelector('.t').textContent = E.name; t.classList.remove('hide'); sfx.chime(); fx('flash'); clearTimeout(give.tm); give.tm = setTimeout(() => t.classList.add('hide'), 2600); hud(true); if (ready() && !S.toldReady) { S.toldReady = true; setTimeout(() => S.mode === 'explore' && say([['sora', 'That\'s everything. The clocks, the wire, the log, the letter... I know who did it.', 'resolve', 'think'], ['sora', 'Time to gather everyone in the Observatory.', 'smirk', 'hips']]).then(objective), 1200); } }
function fx(kind) { const f = $('#flash'); if (kind === 'flash') { f.style.transition = 'none'; f.style.opacity = .35; requestAnimationFrame(() => { f.style.transition = 'opacity .5s'; f.style.opacity = 0; }); } if (kind === 'point' || kind === 'shock') { fxLines = 1; if (kind === 'point') { sfx.sting(); f.style.transition = 'none'; f.style.opacity = .55; requestAnimationFrame(() => { f.style.transition = 'opacity .35s'; f.style.opacity = 0; }); shake = .5; } } }
let fxLines = 0, shake = 0;

// ---------------------------------------------------------------- notebook / evidence picker / map
function cardsHTML(pick) { return Object.entries(EVIDENCE).map(([k, e]) => { const has = S.ev.has(k); if (!has && pick) return ''; return `<div class="card ${has ? '' : 'missing'} ${pick ? 'pick' : ''}" data-k="${k}"><div class="ic">${has ? e.icon : '?'}</div><b>${has ? e.name : 'Not yet found'}</b><p>${has ? e.desc : ''}</p></div>`; }).join(''); }
function openBook() { S.mode = 'book'; $('#bookK').textContent = "Detective's notebook"; $('#bookH').textContent = `Evidence ${[...S.ev].filter(e => KEY_EV.includes(e)).length} / ${KEY_EV.length}`; $('#bookQ').classList.add('hide'); $('#cards').innerHTML = cardsHTML(false); $('#people').innerHTML = Object.keys(TALK).map(k => `<span class="chip">${CAST[k].name} · <span style="color:var(--muted)">${CAST[k].role}</span></span>`).join(''); $('#close').style.display = ''; $('#book').classList.remove('hide'); sfx.select(); }
function closeBook() { $('#book').classList.add('hide'); S.mode = 'explore'; }
$('#close').onclick = () => { if (S.pickRes) { const r = S.pickRes; S.pickRes = null; $('#book').classList.add('hide'); r(null); } else closeBook(); };
function pickEvidence(q, closeable = true) { return new Promise(res => { S.pickRes = res; $('#bookK').textContent = 'Present evidence'; $('#bookH').textContent = 'Choose a piece of evidence'; const bq = $('#bookQ'); bq.textContent = q; bq.classList.remove('hide'); $('#cards').innerHTML = cardsHTML(true); $('#people').innerHTML = ''; $('#close').style.display = closeable ? '' : 'none'; $('#book').classList.remove('hide'); $('#cards').querySelectorAll('.card').forEach(el => el.onclick = () => { S.pickRes = null; $('#book').classList.add('hide'); sfx.select(); res(el.dataset.k); }); }); }
function openMap() { const vis = [...S.visited].filter(r => r !== S.room); if (!vis.length) return; S.mode = 'book'; $('#bookK').textContent = 'Fast travel'; $('#bookH').textContent = 'Tokikage House'; $('#bookQ').classList.add('hide'); $('#cards').innerHTML = Object.keys(ROOMS).map((r, i) => { const R = ROOMS[r].name || r; const ok = S.visited.has(r) && r !== S.room; return `<div class="card ${ok ? 'pick' : 'missing'}" data-r="${r}"><div class="ic">${['🏛', '🕰', '🌿', '🍵', '📚', '🔭'][i]}</div><b>${['Grand Foyer', 'Clock Gallery', 'Conservatory', 'Tea Room', 'Library', 'Observatory'][i]}</b><p>${r === S.room ? 'You are here' : S.visited.has(r) ? 'Visited' : 'Not yet visited'}</p></div>`; }).join(''); $('#people').innerHTML = ''; $('#close').style.display = ''; $('#book').classList.remove('hide'); $('#cards').querySelectorAll('.card.pick').forEach(el => el.onclick = () => { $('#book').classList.add('hide'); S.mode = 'explore'; goDoor({ to: el.dataset.r }); }); }

// ---------------------------------------------------------------- HUD
function hud(on) { for (const s of ['#obj', '#room', '#ev', '#help']) $(s).classList.toggle('hide', !on); $('#ev').innerHTML = KEY_EV.map(k => `<i title="${EVIDENCE[k].name}" style="${S.ev.has(k) ? '' : 'opacity:.25'}">${S.ev.has(k) ? EVIDENCE[k].icon : '·'}</i>`).join(''); }
function objective() {
  const n = KEY_EV.filter(e => S.ev.has(e)).length; let t;
  if (S.solved) t = 'Case closed.'; else if (ready()) t = 'Gather everyone in the Observatory (Foyer → Library → Observatory).';
  else if (!S.ev.has('watch')) t = 'Examine the crime scene in the Clock Gallery (door under the stairs).';
  else if (!S.ev.has('radio')) t = 'Ask the widow, Shizuka, about Genzo\'s wristwatch (Tea Room, west door).';
  else if (!S.ev.has('log')) t = 'Find out what Hana saw from the Conservatory (through the Gallery).';
  else if (!S.ev.has('starlog') || !S.ev.has('letter')) t = 'Check Ren\'s alibi in the Library and the Observatory (east door).';
  else if (!S.ev.has('dial')) t = 'Something is still missing. Search Genzo\'s workbench in the Library.';
  else t = `Keep investigating: ${n} / ${KEY_EV.length} key clues.`;
  $('#obj span').textContent = t;
}

// ---------------------------------------------------------------- the finale
async function finale() {
  S.mode = 'cine'; hud(false); player.group.position.set(.6, 0, 2.8); player.group.rotation.y = Math.PI; await titleCard(1800);
  const hp = player.group.position; for (const k of S.npcs) face(chars[k], [hp.x, hp.z]);
  await say(FINALE_OPEN, { keep: true, wide: true });
  $('#hearts').classList.remove('hide'); drawHearts();
  for (let i = 0; i < DEDUCTION.length; i++) {
    const D = DEDUCTION[i];
    for (;;) { const e = await pickEvidence(`${i + 1} / ${DEDUCTION.length} · ${D.q}`, false); if (e === D.a) { await say(D.ok, { keep: true }); break; } S.hearts--; drawHearts(); sfx.wrong(); shake = .6; await say([['ren', ['Is that really the best you have?', 'That proves nothing, detective.', 'Are you guessing now?'][S.hearts % 3], 'smirk', 'cross']], { keep: true }); if (S.hearts <= 0) { S.hearts = 3; drawHearts(); await say([['hatano', 'Easy, Conan. Take a breath and go over it again.', 'worried', 'talk']], { keep: true }); } }
  }
  // accusation
  for (;;) {
    $('#who').style.display = 'none'; shot = { wide: true };
    const who = await choose(['shizuka', 'hana', 'ren', 'amano'].map(k => ({ label: `Accuse <b>${CAST[k].name}</b> <span style="color:var(--muted)">— ${CAST[k].role}</span>`, v: k })), 'Then the one who did this is...');
    if (who === 'ren') break; S.hearts = Math.max(1, S.hearts - 1); drawHearts(); sfx.wrong(); await say(ACCUSE_LINES.wrong, { keep: true });
  }
  await say(ACCUSE_LINES.right, { keep: true }); await say(ACCUSE_LINES.reveal, { keep: true }); S.solved = true; $('#hearts').classList.add('hide');
  await runScript(EPILOGUE); sfx.win();
  $('#dlg').classList.add('hide'); $('#hearts').classList.add('hide'); await wait(600);
  const rank = S.hearts >= 3 ? 'S' : S.hearts === 2 ? 'A' : 'B'; const end = $('#end'); end.innerHTML = `<div><p style="letter-spacing:.5em;font-size:12px;color:var(--gold)">CASE 01 · THE NINE O'CLOCK LIE</p><h1>CASE CLOSED</h1><p>Culprit: Ren Kuze · Time of death 8:38 p.m.</p><p style="font-size:40px;margin:.4em 0;color:#fff">Rank ${rank}</p><button class="btn" onclick="location.reload()">Play again</button></div>`; end.classList.remove('hide');
}
function drawHearts() { $('#hearts').innerHTML = [0, 1, 2].map(i => `<span class="${i < S.hearts ? 'on' : ''}">♥</span>`).join(''); }

// ---------------------------------------------------------------- camera
let camSnap = true; const camPos = V(), camLook = V(), tmp = V();
function camera(dt) {
  const R = S.R, p = player.group.position; let pos, look, fov = 36;
  if (shot && shot.fixed) { pos = V(...shot.fixed.from); look = V(...shot.fixed.look); fov = shot.fixed.fov || 36; }
  else if (shot && (shot.who || shot.spot || shot.wide)) {
    if (shot.wide || shot.who === '*') { const c = S.finale ? V(.6, 0, .6) : p; pos = V(c.x * .6 + Math.sin(S.t * .1) * .4, 2.2, c.z + 5.2); look = V(c.x * .7, 1.2, c.z - 1); fov = 40; }
    else if (shot.spot) { const pr = (PROPS[S.room] || []).map(q => [Math.hypot(q[1] - shot.spot[0], q[3] - shot.spot[1]), q]).filter(q => q[0] < 1.0).sort((a, b) => a[0] - b[0])[0]?.[1]; const ly = pr ? pr[2] + 0.08 : 0.4;
      if (pr) { pos = V(pr[1] + 0.55, ly + 0.75, pr[3] + 0.95); look = V(pr[1], ly, pr[3]); fov = 32; } else { pos = V(shot.spot[0] + 1.0, 1.7, shot.spot[1] + 1.8); look = V(shot.spot[0], .4, shot.spot[1]); fov = 34; } }
    else { const s = chars[shot.who], o = shot.other || player, hs = s.headWorld(V()), ho = o.headWorld(V()); const dir = tmp.subVectors(ho, hs).setY(0).normalize(); const side = V(-dir.z, 0, dir.x).multiplyScalar(shot.k > .5 ? 1 : -1);
      const close = shot.who !== 'sora' ? 1.05 : 1.25; pos = hs.clone().addScaledVector(dir, close).addScaledVector(side, .36).add(V(0, .02, 0)); look = hs.clone().addScaledVector(dir, .1).addScaledVector(side, -.08).add(V(0, -.07, 0)); fov = 30 + (shot.k * 4); pos.x = clamp(pos.x, -R.size[0] / 2 + .3, R.size[0] / 2 - .3); pos.z = clamp(pos.z, -R.size[1] / 2 + .3, R.size[1] / 2 + 6); }
  } else {
    const W = R.size[0], cx = clamp(p.x * .72, -W / 2 + 3.4, W / 2 - 3.4), cz = p.z; pos = V(cx, 4.6, Math.min(cz + 8.4, R.size[1] / 2 + 6.5)); look = V(lerp(cx, p.x, .5), 1.0, cz - 1.0); fov = 40;
    if (S.mode === 'title') { pos = V(Math.sin(S.t * .08) * 2.5, 2.6, 7.5); look = V(0, 1.6, -1); }
  }
  const k = camSnap ? 1 : 1 - Math.exp(-dt * (shot ? 5 : 3.2)); camSnap = false;
  camPos.lerp(pos, k); camLook.lerp(look, k); cam.fov = lerp(cam.fov, fov, k); cam.updateProjectionMatrix();
  cam.position.copy(camPos); if (shake > 0) { cam.position.x += (Math.random() - .5) * shake * .08; cam.position.y += (Math.random() - .5) * shake * .08; shake = Math.max(0, shake - dt * 2); }
  cam.lookAt(camLook);
}

// ---------------------------------------------------------------- loop
const clock = new THREE.Clock(); let fpsT = 0, frames = 0;
function render(dt) { S.t += dt; RIG.uTime.value = S.t; S.R?.update(S.t); for (const k in chars) { const c = chars[k]; if (c.model) c.model.holder.visible = c.group.visible; if (c.group.visible) c.update(dt); } camera(dt); fxLines = Math.max(0, fxLines - dt * 1.6); post.u.lines.value = fxLines * .8; post.render(S.t, Object.values(chars), S.R?.hide || []); }
function loop() { const dt = Math.min(.05, clock.getDelta()); moveMovers(dt); const moving = c => S.movers.some(m => m.c === c); if (S.mode === 'explore' && !S.busy) explore(dt); else { if (!moving(player)) player.walk = lerp(player.walk, 0, .2); for (const k of S.followers || []) if (!moving(chars[k])) chars[k].walk = lerp(chars[k].walk, 0, .2); } render(dt); frames++; fpsT += dt; if (fpsT > 1) { window.__fps = frames / fpsT; frames = 0; fpsT = 0; } requestAnimationFrame(loop); }
window.__game = { S, chars, give, goDoor: to => goDoor({ to }), say, runScript, PROLOGUE, EPILOGUE };
load().then(() => requestAnimationFrame(loop)).catch(e => { console.error(e); $('#start').textContent = 'ERROR: ' + e.message; });
