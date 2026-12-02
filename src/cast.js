// The original cast of "The Nine O'Clock Lie". Every design here is new.
import * as THREE from 'three';
import { Character, V, lerp, clamp, sst, KIND, catmullV } from './character.js';
const PI = Math.PI, F = PI / 2; // F = front angle on the torso
const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(...rep); t.anisotropy = 8; return t; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
// root-to-tip hair colouring
const grad = (a, b, p = 1.2) => v => mix(a, b, Math.pow(v, p));

function fringe(c, list) { for (const f of list) { // [az0, elTop, az1, elEnd, width, thick, flare]
  const [a0, e0, a1, e1, w = 0.02, th = 0.011, fl = 0.014] = f;
  c.L([[a0 * 0.55, Math.min(1.25, e0 + 0.35), 0.010], [lerp(a0, a1, 0.25), e0, 0.024], [lerp(a0, a1, 0.62), lerp(e0, e1, 0.55), 0.024 + fl * 0.5], [a1, e1, 0.010 + fl]], w, th, { color: grad(c.def.hair, c.def.hairTip || c.def.hair), pow: 2.6, rows: 16 }); } }
function shell(c, n, a0, a1, fn) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5; fn(lerp(a0, a1, t), t, i); } }
const hairline = (front, side, back) => az => az < 0.75 ? front : az < 1.35 ? lerp(front, side, sst(0.75, 1.3, az)) : az < 1.75 ? lerp(side, side - 0.1, sst(1.35, 1.75, az)) : lerp(side - 0.1, back, sst(1.75, 2.2, az));

// shirt collar helper: standing fold collar around the neck
function collar(c, color, o = {}) {
  const y = o.y ?? 1.335, h = o.h ?? 0.036, op = o.open ?? 0.30, r = o.r ?? 0.053;
  c.m.grid(9, 40, (rr, k) => { const u = k / 39, a = F + op * 0.5 + u * (2 * PI - op), v = rr / 8; const back = Math.max(0, -Math.sin(a)); const pt = Math.pow(Math.max(0, Math.sin(a)), 3);
    const fold = v < 0.4 ? v / 0.4 : 1 - (v - 0.4) / 0.6; const yy = y + h * (0.35 + 0.65 * back) * (v < 0.4 ? v / 0.4 : 1) - (v > 0.4 ? (v - 0.4) / 0.6 * (h * 1.05 + pt * (o.point ?? 0.034)) : 0);
    const rad = r + (v > 0.4 ? 0.006 + (v - 0.4) / 0.6 * (0.016 + pt * 0.004) : 0.0);
    return V(Math.cos(a) * rad * 1.02, yy - 0.022 * Math.max(0, Math.sin(a)), -0.010 + Math.sin(a) * rad * (1.0)); }, { color, center: () => V(0, y, -0.01), w: { chest: 0.6, neck: 0.4 } });
}
function lapel(c, s, color, o = {}) { // folded lapel from collar to button point
  const yT = o.top ?? 1.318, yB = o.bot ?? 1.06, wid = o.w ?? 0.46, inner = o.inner ?? 0.06, off = o.off ?? 0.026, no = o.notch ?? 0.62;
  c.panel((u, v) => { const y = lerp(yB, yT, v); const inn = F - s * lerp(inner, o.innerTop ?? 0.42, Math.pow(v, 1.15)); const shape = v < no ? Math.pow(v / no, 0.8) : (v < no + 0.07 ? 1 - 0.5 * (v - no) / 0.07 : 0.62 + 0.26 * (v - no - 0.07)); const a = inn - s * u * wid * shape; return [y - u * 0.012, a, off + 0.006 * (1 - u)]; }, { color, rows: 26, cols: 10, th: 0.006, flip: s > 0 });
}
function tie(c, color, o = {}) {
  const off = o.off ?? 0.016, yk = 1.300;
  c.strip([[yk + 0.012, F, off - 0.002], [yk - 0.028, F, off + 0.006]], t => lerp(0.030, 0.021, t), { color, th: 0.012, n: 8 });
  c.strip([[yk - 0.02, F, off], [1.2, F + (o.sk || 0), off + 0.004], [1.1, F + (o.sk || 0) * 1.5, off + 0.002], [o.end ?? 1.02, F + (o.sk || 0), off]], t => t > 0.93 ? lerp(0.05, 0.004, (t - 0.93) / 0.07) : lerp(0.022, 0.05, t), { color: o.stripe ? (v) => (Math.floor(v * 16) % 2 ? color : o.stripe) : color, th: 0.005, n: 60 });
}
function pocket(c, y, a, w, h, color, off, o = {}) { c.panel((u, v) => [y - h * (1 - v), a - (u - 0.5) * w, off], { color, rows: 6, cols: 8, th: 0.005, ...o }); }
function belt(c, y, h, color, off, buckle) { c.shell(y - h / 2, y + h / 2, (yy, a, v) => off + 0.004 * Math.sin(v * PI), { color, kind: KIND.leather, rows: 7 }); if (buckle) { c.panel((u, v) => [y - h * 0.62 + h * 1.24 * v, F - (u - 0.5) * 0.36, off + 0.009], { color: buckle, kind: KIND.metal, rows: 6, cols: 6 }); c.panel((u, v) => [y - h * 0.34 + h * 0.68 * v, F - (u - 0.5) * 0.2, off + 0.011], { color, kind: KIND.leather, rows: 4, cols: 4 }); } }
function cuff(c, s, t, r, h, color, off = 0.006, kind = 0) { const S = s > 0 ? 'L' : 'R', P = x => c.armPt(s, x).toArray(); const w = { ['fore' + S]: 1 }; c.m.tube([{ p: P(t - h), r: r + off, w }, { p: P(t - h * 0.5), r: r + off + 0.002, w }, { p: P(t), r: r + off + 0.001, w }], { ref: [0, 0, 1], color, kind, seg: 22, sub: 3, capStart: true, capLen: 0.12 }); }

// ---------------------------------------------------------------- SORA
const sora = { id: 'sora', name: 'Conan Edogawa', role: 'Detective', color: '#37c2b4',
  body: { H: 1.60, skin: '#ffe3d4', bust: 0.55, limb: 0.97, headK: 1.14 }, hair: '#4aa7ad', hairTip: '#a9e8dc',
  face: { iris: ['#7a2f0c', '#e08a1c', '#ffd773'], lash: '#1d2430', brow: '#2c6f78', skinShade: '#eba894', blush: 0.26, eh: 0.0455, ew: 0.051 },
  build(c) {
    const cream = '#f1e6cf', navy = '#26365c', yel = '#f2b632', dark = '#1c2440', br = '#7a4a2c';
    // navy dress-shirt and high-waist shorts
    c.shell(0.93, 1.335, (y, a) => 0.006 + 0.003 * Math.sin(a * 14) * sst(1.05, 0.95, y), { color: '#fbf7f0' });
    c.shell(0.74, 0.985, (y, a) => 0.010 + 0.014 * sst(0.86, 0.74, y), { color: navy });
    c.shell(0.955, 1.005, (y, a, v) => 0.013 + 0.004 * Math.sin(v * PI), { color: dark });
    for (const s of [-1, 1]) { c.legTube(s, { y0: 0.82, y1: 0.63, off: 0.017, n: 6, flare: y => 0.012 * sst(0.75, 0.63, y), color: navy }); c.legTube(s, { y0: 0.655, y1: 0.63, off: 0.030, n: 2, color: '#31456f' });
      c.legTube(s, { y0: 0.70, y1: 0.09, off: 0.0, color: (v, u, q) => q.y > 0.575 ? c.body.skin : '#2a2c44', kind: KIND.skin });
      c.legTube(s, { y0: 0.588, y1: 0.35, off: 0.003, color: (v, u, q) => q.y > 0.572 ? yel : '#2a2c44', kind: 0 });
      c.shoe(s, { color: '#8a5330', boot: 0.34, trim: '#5b3520', laces: '#f3dfb8', sole: '#3a2418' });
      for (let i = 0; i < 3; i++) { const y = 0.16 + i * 0.065; c.m.tube([{ p: [s * 0.084, y, -0.012], r: 0.056 + i * 0.003, w: { ['shin' + (s > 0 ? 'L' : 'R')]: 1 } }, { p: [s * 0.084, y + 0.014, -0.012], r: 0.057 + i * 0.003, w: { ['shin' + (s > 0 ? 'L' : 'R')]: 1 } }], { flat: true, color: '#5b3520', kind: KIND.leather, sub: 2, capEnd: false, seg: 22 }); c.m.ball([s * 0.084 + s * 0.058, y + 0.007, 0.004], 0.006, 0.010, 0.010, { color: yel, kind: KIND.metal, w: { ['shin' + (s > 0 ? 'L' : 'R')]: 1 }, rows: 8, cols: 10 }); } }
    for (const s of [-1, 1]) { c.armTube(s, { off: 0.008, color: cream, end: 0.43 }); cuff(c, s, 0.437, 0.034, 0.055, '#e0cfa9', 0.005); cuff(c, s, 0.446, 0.027, 0.02, '#ffffff', 0.004); c.hand(s); const p = c.armPt(s, 0.405, 0, 0.041); c.m.ball(p.toArray(), 0.007, 0.007, 0.007, { color: yel, kind: KIND.metal, w: { ['fore' + (s > 0 ? 'L' : 'R')]: 1 }, rows: 8, cols: 10 }); }
    // coat body: open front, flared tails
    const op = y => lerp(0.10, 0.30, sst(1.1, 1.32, y));
    c.shell(0.97, 1.315, (y, a) => 0.014 + 0.004 * sst(1.0, 0.97, y), { color: cream, arc: [y => F + op(y), y => F - op(y) + 2 * PI], seg: 60 });
    c.skirt(0.985, 0.60, { color: (v) => v > 0.93 ? yel : cream, arc: [v => F + 0.12 + v * 0.42, v => F - 0.12 - v * 0.42 + 2 * PI], off: 0.018, flare: 0.085, pleat: (a, v) => 0.016 * v * Math.sin(a * 9 + 0.6), seg: 90, follow: 0.35, tail: true, rows: 30 });
    belt(c, 0.985, 0.038, br, 0.024, yel);
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) c.button(1.06 + i * 0.065, F - s * (0.28 + i * 0.03), 0.017, 0.0085, yel); c.m.grid(6, 10, (r, k) => { const v = r / 5, u = k / 9; return c.tp(0.90 - v * 0.02, F - s * (0.62 + u * 0.55), 0.040 + 0.004 * Math.sin(u * PI)).add(V(0, -0.02 * v, 0.004)); }, { color: '#dccaa2', center: () => V(0, 0.9, 0), w: { hips: 1 } }); }
    // capelet: two scalloped tiers with yellow piping
    const cape = (y0, len, r0, flare, off, col, edge) => c.m.grid(20, 72, (r, k) => { const v = r / 19, u = k / 71, a = F + 0.22 + u * (2 * PI - 0.44), vv = Math.pow(v, 0.8); const sh = Math.abs(Math.cos(a)); const rx = lerp(r0, c.body.sw + flare, Math.pow(v, 0.62)) + off, rz = lerp(r0, 0.098 + flare * 0.5, Math.pow(v, 0.75)) + off; const wav = 0.006 * v * Math.sin(a * 12); return V(Math.cos(a) * (rx + wav), y0 - len * vv * (1 - 0.10 * sh) - 0.03 * v * v * (1 - sh), -0.010 + Math.sin(a) * (rz + wav)); }, { color: (v) => v > 0.94 ? edge : col, center: r => V(0, y0 - len * r / 19, -0.01), w: (v, u, q) => { const L = sst(0.06, 0.17, q.x), R = sst(0.06, 0.17, -q.x), k = 0.42 * v; return { chest: 1 - k * (L + R), armL: k * L, armR: k * R }; } });
    cape(1.338, 0.205, 0.056, 0.074, 0.010, cream, yel); cape(1.342, 0.105, 0.054, 0.034, 0.026, '#f8efdd', yel);
    // scarf
    for (let q = 0; q < 2; q++) c.m.grid(15, 52, (r, k) => { const a = k / 52 * 2 * PI, b = r / 15 * 2 * PI, R = 0.066 + 0.008 * q, t = 0.020 + 0.004 * Math.sin(a * 5 + q * 2); return V(Math.cos(a) * (R + Math.cos(b) * t), 1.336 + q * 0.026 + Math.sin(b) * t * 0.9 - 0.016 * Math.sin(a) + 0.006 * Math.sin(a * 3 + q), -0.008 + Math.sin(a) * (R + Math.cos(b) * t)); }, { closed: true, color: (v, u) => Math.floor(u * 52) % 13 < 2 ? '#fff1c4' : yel, center: () => V(0, 1.34, 0), keep: () => true, w: { chest: 0.5, neck: 0.5 }, flip: true });
    const tail = (x, len, sk) => c.ribbon(...(() => { const P = [], N = []; for (let i = 0; i < 18; i++) { const t = i / 17; P.push(V(x + sk * t, 1.315 - len * t, 0.112 + 0.028 * Math.sin(t * 2.0) - 0.012 * t)); N.push(V(0.1, 0.1, 1).normalize()); } return [P, N]; })(), t => 0.044 + 0.016 * t, { color: v => (v > 0.94 ? '#fff1c4' : Math.floor(v * 18) % 6 === 5 ? '#fff1c4' : yel), th: 0.009, w: { chest: 1 } });
    tail(-0.030, 0.23, -0.02); tail(0.004, 0.17, 0.018);
    // magnifier brooch on the cape
    c.m.grid(10, 30, (r, k) => { const a = k / 30 * 2 * PI, b = r / 10 * 2 * PI; return V(0.062 + Math.cos(a) * (0.015 + Math.cos(b) * 0.0034), 1.268 + Math.sin(a) * (0.015 + Math.cos(b) * 0.0034), 0.137 + Math.sin(b) * 0.0034); }, { closed: true, color: yel, kind: KIND.metal, w: { chest: 1 }, center: () => V(0.062, 1.268, 0.137) });
    c.m.ball([0.062, 1.268, 0.135], 0.014, 0.014, 0.004, { color: '#bff4ff', kind: KIND.metal, w: { chest: 1 } });
    c.m.tube([{ p: [0.073, 1.256, 0.137], r: 0.003, w: { chest: 1 } }, { p: [0.088, 1.238, 0.135], r: 0.0038, w: { chest: 1 } }], { color: yel, kind: KIND.metal, seg: 8, sub: 2, ref: [0, 0, 1] });
    // satchel and strap
    { const P = [], N = []; for (let i = 0; i < 40; i++) { const t = i / 39, a = lerp(0.6, 0.6 + PI * 0.98, t), y = lerp(1.30, 0.93, sst(0, 1, t)); } }
    const bx = -0.215, by = 0.80; c.m.tube([{ p: [bx, by, -0.085], rx: 0.026, rz: 0.066, w: { hips: 1 } }, { p: [bx - 0.004, by, 0.0], rx: 0.031, rz: 0.072, w: { hips: 1 } }, { p: [bx, by, 0.085], rx: 0.026, rz: 0.066, w: { hips: 1 } }], { ref: [1, 0, 0], sq: 0.45, color: br, kind: KIND.leather, seg: 24, capStart: true, capLen: 0.1, zdir: [0, 1, 0] });
    c.m.tube([{ p: [bx - 0.010, by + 0.022, -0.088], rx: 0.028, rz: 0.054, w: { hips: 1 } }, { p: [bx - 0.014, by + 0.022, 0], rx: 0.031, rz: 0.057, w: { hips: 1 } }, { p: [bx - 0.010, by + 0.022, 0.088], rx: 0.028, rz: 0.054, w: { hips: 1 } }], { ref: [1, 0, 0], sq: 0.45, color: '#95603a', kind: KIND.leather, seg: 24, capStart: true, capLen: 0.1, zdir: [0, 1, 0] });
    for (const z of [-0.045, 0.045]) c.m.ball([bx - 0.047, by - 0.018, z], 0.005, 0.015, 0.009, { color: yel, kind: KIND.metal, w: { hips: 1 }, rows: 8, cols: 10 });
    // ---- hair: swept asymmetric bob with one long left sidelock
    c.cap(grad('#3d939c', '#4aa7ad'), hairline(0.72, 0.15, -0.95), 0.013);
    fringe(c, [[-0.05, 0.95, -0.50, 0.0, 0.024], [0.10, 0.95, -0.20, -0.05, 0.026, 0.012], [0.2, 0.95, 0.08, 0.0, 0.023], [0.3, 0.95, 0.36, -0.07, 0.025], [0.42, 0.9, 0.64, 0.0, 0.024], [-0.2, 0.95, -0.78, -0.10, 0.024], [0.12, 1.0, -0.36, 0.2, 0.017, 0.012, 0.024], [0.3, 1.0, 0.2, 0.2, 0.015, 0.012, 0.024], [0.55, 0.9, 0.86, -0.02, 0.022]]);
    for (const s of [-1, 1]) { c.L([[s * 0.95, 0.75, 0.016], [s * 1.10, 0.25, 0.026], [s * 1.08, -0.35, 0.024], V(s * 0.084, -0.115, 0.050), V(s * 0.060, -0.150, 0.066)], 0.026, 0.014, { color: grad(c.def.hair, c.def.hairTip) }); c.L([[s * 1.2, 0.7, 0.018], [s * 1.32, 0.15, 0.034], [s * 1.30, -0.4, 0.032], V(s * 0.102, -0.125, 0.020), V(s * 0.076, -0.168, 0.040)], 0.030, 0.015, { color: grad(c.def.hair, c.def.hairTip) }); }
    c.L([[0.80, 0.7, 0.018], [0.95, 0.15, 0.032], V(0.098, -0.06, 0.060), V(0.094, -0.15, 0.066), V(0.082, -0.235, 0.076), V(0.088, -0.285, 0.082)], 0.018, 0.012, { color: grad(c.def.hair, c.def.hairTip, 1.6), pow: 3.5 });
    shell(c, 15, 1.45, 2 * PI - 1.45, (a, t, i) => { const e = 0.5 - Math.abs(t - 0.5), r = 0.103 + 0.014 * e * 2, L = -0.150 - 0.012 * (i % 2) - 0.018 * e; c.L([[a, 0.95, 0.014], [a, 0.35, 0.030], [a, -0.25, 0.036], V(Math.sin(a) * (r + 0.012), -0.095, Math.cos(a) * (r + 0.012) - 0.006), V(Math.sin(a) * (r - 0.022), L, Math.cos(a) * (r - 0.022))], 0.034, 0.016, { color: grad(c.def.hair, c.def.hairTip, 1.5), pow: 3 }); });
    shell(c, 12, -2.8, 2.8, (a) => c.L([[a, 1.45, 0.012], [a, 1.05, 0.020], [a, 0.5, 0.030], [a, 0.0, 0.026]], 0.034, 0.010, { color: c.def.hair, pow: 2 }));
    c.L([[0.5, 1.35, 0.01], V(0.02, 0.165, -0.01), V(0.05, 0.185, 0.02), V(0.075, 0.165, 0.045)], 0.007, 0.005); c.L([[0.2, 1.4, 0.01], V(-0.005, 0.165, -0.015), V(-0.03, 0.182, 0.008), V(-0.052, 0.168, 0.03)], 0.006, 0.005);
    // gear-shaped hair clip
    { const p = c.hp(c.sk(0.78, 0.46, 0.040)), n = p.clone().sub(c.hp(V(0, 0, 0))).normalize(), x = V(0, 1, 0).cross(n).normalize(), y = n.clone().cross(x); c.m.grid(5, 48, (r, k) => { const a = k / 48 * 2 * PI, q = r / 4, rr = (0.004 + 0.0105 * q) + (q > 0.7 && (k % 6) < 3 ? 0.003 : 0); return p.clone().addScaledVector(x, Math.cos(a) * rr).addScaledVector(y, Math.sin(a) * rr).addScaledVector(n, q < 0.95 ? 0.003 : -0.001); }, { closed: true, color: yel, kind: KIND.metal, w: { head: 1 }, center: () => p.clone().addScaledVector(n, -0.05) }); }
  } };

// ---------------------------------------------------------------- INSPECTOR HATANO
const hatano = { id: 'hatano', name: 'Insp. Gou Hatano', role: 'Police', color: '#c2554b', body: { H: 1.84, male: true, sw: 0.166, chest: 1.04, waist: 1.06, skin: '#f3cdb2', faceW: 1.05, jaw: 1.32, chin: 0.006, headK: 1.04, nose: 0.003 }, hair: '#39404f', hairTip: '#6c7486', armRest: 0.2,
  face: { iris: ['#25303d', '#55708a', '#a6bfd0'], lash: '#191920', brow: '#23262f', skinShade: '#d89a80', eh: 0.030, ew: 0.046, irisW: 0.27, irisH: 0.60, tilt: 0.10, browT: 2.1, browTilt: 0.14, browH: 0.010, lashes: 0, lashW: 0.85, blush: 0.06, stubble: 1, age: 1, mouthW: 0.020, bangShadow: false, mouthY: -0.086 },
  build(c) {
    const coat = '#46526b', dk = '#313a4e', shirt = '#eef0f2', tr = '#2f3340';
    c.shell(0.90, 1.335, 0.006, { color: shirt });
    c.shell(0.76, 0.975, 0.010, { color: tr });
    for (const s of [-1, 1]) { c.legTube(s, { y0: 0.86, y1: 0.065, off: 0.016, color: tr, flare: y => 0.012 * sst(0.35, 0.08, y) }); c.m.tube([{ p: [s * 0.083, 0.80, 0.096], r: 0.0025, w: { ['thigh' + (s > 0 ? 'L' : 'R')]: 1 } }, { p: [s * 0.083, 0.5, 0.078], r: 0.0025, w: { ['thigh' + (s > 0 ? 'L' : 'R')]: 1 } }], { color: '#22252f', sub: 2, seg: 6 }); c.shoe(s, { color: '#2a1c18', laces: '#120c0a' }); }
    belt(c, 0.965, 0.032, '#1d1512', 0.014, '#c9a24c');
    collar(c, shirt, { r: 0.060, open: 0.34, point: 0.045 }); tie(c, '#8d2f36', { stripe: '#a84a44', sk: 0.03, off: 0.014 });
    for (let i = 0; i < 3; i++) c.button(1.0 + i * 0.05, F + 0.07, 0.008, 0.005, '#cfd3da', 0);
    // long coat
    const op = y => lerp(0.42, 0.50, sst(1.0, 1.3, y));
    c.shell(0.94, 1.318, (y, a) => 0.024 + 0.006 * Math.sin(a * 3 + y * 9) * sst(1.2, 1.0, y), { color: coat, arc: [y => F + op(y), y => F - op(y) + 2 * PI], seg: 60 });
    c.skirt(0.955, 0.36, { color: (v) => v > 0.965 ? dk : coat, arc: [v => F + 0.42 + v * 0.16, v => F - 0.42 - v * 0.16 + 2 * PI], off: 0.028, flare: 0.085, pleat: (a, v) => 0.018 * v * Math.sin(a * 5 + 1), seg: 80, follow: 0.5, rows: 34, tail: true });
    for (const s of [-1, 1]) {
      c.armTube(s, { off: 0.017, color: coat, end: 0.463, flare: t => 0.004 * Math.sin(t * 40) }); cuff(c, s, 0.445, 0.044, 0.02, dk, 0.004); c.hand(s, { cuff: shirt });
      for (let i = 0; i < 3; i++) { const p = c.armPt(s, 0.385 + i * 0.022, -0.036, 0.034); c.m.ball(p.toArray(), 0.006, 0.006, 0.006, { color: '#2a201c', w: { ['fore' + (s > 0 ? 'L' : 'R')]: 1 }, rows: 8, cols: 8 }); }
      lapel(c, s, dk, { bot: 1.02, w: 0.46, inner: 0.40, innerTop: 0.50, off: 0.034, notch: 0.60 });
      for (let i = 0; i < 3; i++) c.button(0.99 + i * 0.09, F - s * 0.62, 0.030, 0.011, '#2a201c', KIND.leather);
      pocket(c, 0.905, F - s * 0.98, 0.5, 0.030, dk, 0.056);
      // epaulette
      c.m.tube([{ p: [s * 0.075, 1.318, -0.008], rx: 0.004, rz: 0.020, w: { chest: 1 } }, { p: [s * 0.110, 1.320, -0.008], rx: 0.005, rz: 0.023, w: { chest: 1 } }, { p: [s * 0.152, 1.306, -0.008], rx: 0.005, rz: 0.020, w: { chest: 0.6, ['arm' + (s > 0 ? 'L' : 'R')]: 0.4 } }], { ref: [0, 1, 0], color: dk, sq: 0.6, seg: 14, capStart: true });
    }
    // coat collar standing round the back
    c.m.grid(9, 34, (r, k) => { const u = k / 33, a = F + 0.62 + u * (2 * PI - 1.24), v = r / 8, b = Math.max(0, -Math.sin(a)); const up = v < 0.45 ? v / 0.45 : 1 - (v - 0.45) / 0.55; return V(Math.cos(a) * (0.072 + v * 0.034), 1.312 + up * (0.030 + 0.030 * b) - Math.max(0, Math.sin(a)) * 0.02, -0.012 + Math.sin(a) * (0.068 + v * 0.028)); }, { color: dk, center: () => V(0, 1.31, 0), w: { chest: 1 } });
    c.strip([[1.18, F - 0.80, 0.030], [1.18, F - 0.98, 0.030]], 0.045, { color: '#caa64e', kind: KIND.metal, th: 0.004, n: 6 });
    // hair: swept back, grey streak at the temple
    c.cap(grad('#2f3543', '#39404f'), hairline(0.80, 0.22, -0.62), 0.010);
    shell(c, 13, -0.95, 0.95, (a, t, i) => c.L([[a * 0.9, 0.80, -0.002], [a * 0.85, 0.96, 0.020 + 0.006 * (i % 3)], [a * 0.75, 1.40, 0.022], [a > 0 ? 2.3 : -2.3, 1.1, 0.022], [a > 0 ? 2.7 : -2.7, 0.6, 0.010]], 0.021, 0.012, { color: (i === 3 || i === 9) ? grad('#b9c0cc', '#8d95a3') : grad('#39404f', '#545c6d'), pow: 3, rows: 18 }));
    c.L([[0.12, 0.85, 0.006], [0.2, 0.92, 0.034], [0.30, 0.62, 0.042], [0.36, 0.40, 0.024]], 0.008, 0.006); c.L([[0.0, 0.85, 0.006], [-0.06, 0.95, 0.034], [-0.16, 0.66, 0.044], [-0.22, 0.48, 0.026]], 0.007, 0.006);
    for (const s of [-1, 1]) { shell(c, 5, 1.05, 1.5, (a, t, i) => c.L([[s * a, 0.75, 0.008], [s * (a + 0.15), 0.4, 0.016], [s * (a + 0.35), 0.1, 0.014], [s * (a + 0.6), -0.1, 0.006]], 0.018, 0.009, { color: i < 2 ? grad('#9aa2b0', '#c3cad4') : c.def.hair })); c.L([[s * 1.30, 0.3, 0.006], [s * 1.34, 0.0, 0.006], [s * 1.36, -0.28, 0.002]], 0.012, 0.005, { color: '#7d8593' }); }
    shell(c, 11, 1.7, 2 * PI - 1.7, a => c.L([[a, 1.1, 0.012], [a, 0.4, 0.020], [a, -0.1, 0.014], [a, -0.6, 0.004]], 0.026, 0.010));
  } };

// ---------------------------------------------------------------- OFFICER AOI
const aoi = { id: 'aoi', name: 'Officer Aoi Kanzaki', role: 'Forensics', color: '#4a86d8', body: { H: 1.66, skin: '#ffdfcb', bust: 0.7, sw: 0.147 }, hair: '#6b3f2c', hairTip: '#a86a42',
  face: { iris: ['#123a5c', '#2f86c4', '#9fe0ff'], lash: '#2a1a18', brow: '#553224', skinShade: '#e8a58f', eh: 0.044, blush: 0.24 },
  build(c) {
    const nv = '#253a66', dn = '#182746', sh = '#dbe8f7', gold = '#e3bb4f', wh = '#f7f9fc';
    c.shell(0.92, 1.335, 0.006, { color: sh });
    collar(c, sh, { r: 0.053, open: 0.26, point: 0.036 }); tie(c, '#16203a', { off: 0.013, end: 1.08 });
    c.shell(0.94, 1.315, (y, a) => 0.016 + 0.003 * sst(1.0, 0.94, y), { color: nv, arc: [y => F + lerp(0.02, 0.44, sst(1.10, 1.31, y)), y => F - lerp(0.02, 0.44, sst(1.10, 1.31, y)) + 2 * PI], seg: 60 });
    c.skirt(0.955, 0.815, { color: nv, off: 0.018, flare: 0.020, arc: [v => F + 0.03 + v * 0.14, v => F - 0.03 - v * 0.14 + 2 * PI], follow: 0.3 });
    c.shell(0.76, 0.96, 0.009, { color: dn });
    for (const s of [-1, 1]) {
      lapel(c, s, '#2d457a', { bot: 1.105, w: 0.42, inner: 0.03, innerTop: 0.44, off: 0.024 });
      c.armTube(s, { off: 0.011, color: nv, end: 0.455 }); cuff(c, s, 0.43, 0.033, 0.014, gold, 0.005); cuff(c, s, 0.41, 0.034, 0.008, gold, 0.005); c.hand(s, { color: wh, kind: 0, off: 0.0015, cuff: sh });
      c.legTube(s, { y0: 0.86, y1: 0.07, off: 0.010, color: (v, u) => Math.abs(u - (s > 0 ? 0 : 0.5)) < 0.03 || u > 0.97 && s > 0 ? '#3f5f9e' : dn, flare: y => 0.006 * sst(0.4, 0.08, y) }); c.shoe(s, { color: '#16161c', laces: '#000' });
      pocket(c, 1.185, F - s * 0.62, 0.36, 0.045, '#2b4272', 0.020); c.panel((u, v) => [1.192 - 0.018 * (1 - v) * (1 - Math.abs(u - 0.5) * 0.9), F - s * 0.62 - (u - 0.5) * 0.4, 0.027], { color: '#34508a', rows: 6, cols: 8 }); c.button(1.180, F - s * 0.62, 0.029, 0.006, gold);
      c.m.tube([{ p: [s * 0.072, 1.322, -0.008], rx: 0.003, rz: 0.016, w: { chest: 1 } }, { p: [s * 0.10, 1.322, -0.008], rx: 0.004, rz: 0.018, w: { chest: 1 } }, { p: [s * 0.130, 1.303, -0.006], rx: 0.004, rz: 0.016, w: { chest: 0.6, ['arm' + (s > 0 ? 'L' : 'R')]: 0.4 } }], { ref: [0, 1, 0], color: dn, seg: 12 }); for (let i = 0; i < 2; i++) c.m.ball([s * (0.090 + i * 0.020), 1.3265 - i * 0.004, -0.008], 0.006, 0.003, 0.006, { color: gold, kind: KIND.metal, w: { chest: 1 }, rows: 6, cols: 10 });
      c.L([[s * 0.9, 0.6, 0.016], [s * 1.05, 0.15, 0.024], [s * 1.04, -0.35, 0.018], V(s * 0.076, -0.115, 0.048)], 0.019, 0.011, { color: grad(c.def.hair, c.def.hairTip) });
      c.L([[s * 1.05, 0.5, 0.016], [s * 1.18, 0.05, 0.022], V(s * 0.095, -0.07, 0.030), V(s * 0.082, -0.160, 0.040)], 0.015, 0.010, { color: grad(c.def.hair, c.def.hairTip) });
    }
    for (let i = 0; i < 4; i++) c.button(0.985 + i * 0.042, F - 0.05, 0.019, 0.0085, gold);
    belt(c, 0.955, 0.040, '#131722', 0.026, '#c9ced8');
    // pouches, radio, evidence badge, lanyard card
    for (const [a, w, h, col] of [[F - 0.95, 0.4, 0.062, '#1b2230'], [F + 0.85, 0.34, 0.070, '#1b2230'], [F + 1.35, 0.3, 0.06, '#1b2230']]) { c.panel((u, v) => [0.965 - h * (1 - v), a - (u - 0.5) * w, 0.052 - 0.010 * Math.abs(u - 0.5)], { color: col, kind: KIND.leather, th: 0.03 }); c.panel((u, v) => [0.967 - h * 0.4 * (1 - v), a - (u - 0.5) * w * 1.05, 0.057], { color: '#2a3446', kind: KIND.leather, th: 0.01 }); c.button(0.948, a, 0.06, 0.005, '#c9ced8'); }
    c.panel((u, v) => { const s = 0.5 + 0.5 * Math.sin(v * PI); return [1.212 + 0.036 * v, F + 0.62 - (u - 0.5) * 0.24 * s, 0.032]; }, { color: gold, kind: KIND.metal, rows: 10, cols: 8 });
    c.strip([[1.30, F + 0.9, 0.022], [1.2, F + 0.45, 0.03], [1.12, F + 0.30, 0.03]], 0.006, { color: '#f0f4fa', th: 0.002 });
    // braided aiguillette on right shoulder
    { const P = [], N = []; for (let i = 0; i < 30; i++) { const t = i / 29, p = c.tp(lerp(1.296, 1.205, Math.sin(t * PI * 0.5)), lerp(F + 1.15, F + 0.66, t), 0.026 + 0.012 * Math.sin(t * PI)); P.push(p); } c.m.tube(P.filter((_, i) => i % 3 === 0).map((p, i) => ({ p: p.toArray(), r: 0.0042 + 0.0012 * (i % 2), w: { chest: 1 } })), { color: gold, seg: 8, ref: [0, 0, 1] }); }
    c.cap(grad('#5c3525', '#6b3f2c'), hairline(0.70, 0.18, -0.80), 0.010);
    fringe(c, [[-0.1, 0.8, -0.56, 0.04, 0.024], [-0.05, 0.8, -0.30, 0.0, 0.020], [0.0, 0.8, -0.06, 0.05, 0.021], [0.1, 0.8, 0.22, 0.0, 0.020], [0.2, 0.8, 0.50, 0.04, 0.024], [0.3, 0.8, 0.76, -0.06, 0.018], [-0.25, 0.8, -0.80, 0.06, 0.018]]);
    shell(c, 12, 1.5, 2 * PI - 1.5, a => c.L([[a, 0.8, 0.010], [a, 0.35, 0.018], [lerp(a, PI, 0.4), -0.1, 0.016], [PI, -0.28, 0.012]], 0.026, 0.009, { pow: 5 }));
    // low ponytail
    c.L([V(0, -0.03, -0.118), V(0, -0.045, -0.150), V(0.015, -0.13, -0.172), V(0.03, -0.22, -0.160), V(0.045, -0.285, -0.145)], 0.040, 0.030, { color: grad(c.def.hair, c.def.hairTip), w: v => ({ head: 1 - sst(0.1, 0.6, v), hair1: sst(0.1, 0.6, v) }), rows: 20, pow: 3 });
    for (const s of [-1, 1]) c.L([V(0, -0.03, -0.118), V(s * 0.02, -0.05, -0.150), V(0.010 + s * 0.03, -0.12, -0.165), V(0.02 + s * 0.026, -0.20, -0.150), V(0.03 + s * 0.02, -0.25, -0.135)], 0.022, 0.016, { color: grad(c.def.hair, c.def.hairTip), w: v => ({ head: 1 - sst(0.1, 0.6, v), hair1: sst(0.1, 0.6, v) }) });
    c.hairM.tube([{ p: c.hp(V(0, -0.028, -0.126)).toArray(), r: 0.021, w: { head: 1 } }, { p: c.hp(V(0, -0.050, -0.146)).toArray(), r: 0.022, w: { head: 1 } }], { color: nv, seg: 16, sub: 2, capStart: true });
    // cap
    const cc = (x, y, z) => c.hp(V(x, y, z));
    c.m.grid(14, 64, (r, k) => { const a = k / 64 * 2 * PI, v = r / 13, pr = [[.112, .070], [.116, .082], [.120, .100], [.132, .124], [.139, .138], [.137, .147], [.126, .153], [.10, .155], [.05, .156], [.0005, .156]]; const f = v * (pr.length - 1), i = Math.min(pr.length - 2, Math.floor(f)), t = f - i, R = lerp(pr[i][0], pr[i + 1][0], t), y = lerp(pr[i][1], pr[i + 1][1], t); const fr = Math.max(0, Math.sin(a)); return cc(Math.cos(a) * R * 0.97, y + 0.014 * fr * (v > 0.3 ? 1 : 0.1) - 0.010 * Math.max(0, -Math.sin(a)), Math.sin(a) * R * 1.06 - 0.006); }, { closed: true, center: () => cc(0, 0.08, 0), color: v => v < 0.22 ? dn : nv, w: { head: 1 } });
    c.m.grid(4, 64, (r, k) => { const a = k / 64 * 2 * PI, v = r / 3; return cc(Math.cos(a) * 0.1175 * 0.97, 0.074 + v * 0.020 - 0.010 * Math.max(0, -Math.sin(a)), Math.sin(a) * 0.1175 * 1.06 - 0.006); }, { closed: true, center: () => cc(0, 0.08, 0), color: v => (v < 0.2 || v > 0.8) ? gold : dn, w: { head: 1 } });
    c.m.grid(8, 30, (r, k) => { const u = k / 29, v = r / 7, a = F + 0.95 - u * 1.9; const R = 0.114 + v * (0.052 * Math.pow(Math.sin(u * PI), 0.6)); return cc(Math.cos(a) * R, 0.076 - v * 0.026 * (0.4 + 0.6 * Math.sin(u * PI)), Math.sin(a) * R * 1.04 - 0.004); }, { center: () => cc(0, 0.0, 0), color: '#11141d', kind: KIND.leather, w: { head: 1 } });
    c.m.ball(cc(0, 0.122, 0.142).toArray(), 0.015, 0.018, 0.006, { color: gold, kind: KIND.metal, w: { head: 1 } }); for (let i = 0; i < 5; i++) { const a = F + i * PI * 0.4; c.m.ball(cc(Math.cos(a) * 0.016, 0.122 + Math.sin(a) * 0.016, 0.143).toArray(), 0.006, 0.006, 0.004, { color: gold, kind: KIND.metal, w: { head: 1 }, rows: 6, cols: 8 }); }
  } };

// ---------------------------------------------------------------- MADAM SHIZUKA
const kimonoTex = () => canvasTex(1024, 1024, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4b2350'); gr.addColorStop(0.55, '#6a2d63'); gr.addColorStop(1, '#a8476f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,214,160,.28)'; g.lineWidth = 3; for (let y = 860; y < h + 120; y += 34) for (let x = -60; x < w + 60; x += 68) for (let r = 34; r > 4; r -= 10) { g.beginPath(); g.arc(x + ((y / 34) % 2) * 34, y, r, PI, 2 * PI); g.stroke(); }
  const R = rng(99); for (let i = 0; i < 46; i++) { const x = R() * w, y = 240 + R() * 640, s = 14 + R() * 24, col = ['#f7c8d4', '#ffd98c', '#fff4ea', '#f08aa4'][i % 4]; g.save(); g.translate(x, y); g.rotate(R() * 6); for (let p = 0; p < 5; p++) { g.rotate(2 * PI / 5); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-s * .7, -s * .5, -s * .5, -s * 1.2, 0, -s * 1.02); g.bezierCurveTo(s * .5, -s * 1.2, s * .7, -s * .5, 0, 0); g.fill(); } g.fillStyle = '#c2762a'; g.beginPath(); g.arc(0, 0, s * .2, 0, 7); g.fill(); g.restore(); }
  g.strokeStyle = 'rgba(255,220,150,.6)'; g.lineWidth = 2.5; for (let i = 0; i < 16; i++) { g.beginPath(); let x = R() * w, y = 300 + R() * 520; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += 30; y += (R() - .5) * 60; g.quadraticCurveTo(x - 15, y - 25, x, y); } g.stroke(); }
});
const obiTex = () => canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#d9ad4f'; g.fillRect(0, 0, w, h); g.fillStyle = '#8c2f3c'; for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) { g.save(); g.translate(x + 32, y + 32); g.rotate(PI / 4); g.strokeStyle = '#8c2f3c'; g.lineWidth = 5; g.strokeRect(-17, -17, 34, 34); g.fillRect(-6, -6, 12, 12); g.restore(); } g.fillStyle = '#f4dd95'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12); });
const shizuka = { id: 'shizuka', name: 'Shizuka Tokikage', role: 'The widow', color: '#a8476f', body: { H: 1.64, skin: '#ffe9df', bust: 0.35, waist: 1.04, hip: 0.97 }, hair: '#2a2033', hairTip: '#4a3560', armRest: 0.16,
  face: { iris: ['#2c1238', '#70377f', '#d598d2'], lash: '#160f1c', brow: '#2a2033', skinShade: '#e3a3a3', eh: 0.038, ew: 0.052, tilt: 0.11, droop: 0.94, lashes: 1, lashW: 1.15, browL: 0.042, browT: 0.9, mole: [0.030, -0.074], lip: '#c2344a', blush: 0.14, irisH: 0.54, bangShadow: false },
  build(c) {
    const km = c.texMesh(kimonoTex()), ob = c.texMesh(obiTex()), uv = (v, u) => [u * 1.0, 1 - v];
    c.shell(0.90, 1.325, 0.008, { color: '#f6eee6' });
    c.shell(0.94, 1.31, (y, a) => 0.018, { mesh: km, color: '#fff', arc: [y => F + lerp(0.0, 0.40, sst(1.12, 1.31, y)), y => F - lerp(0.0, 0.40, sst(1.12, 1.31, y)) + 2 * PI], uv: (v, u) => [u, 0.45 + v * 0.5], rows: 34 });
    c.skirt(0.99, 0.045, { mesh: km, color: '#fff', off: 0.018, flare: -0.012, pow: 1, rows: 50, pleat: (a, v) => 0.006 * Math.sin(a * 4) * v + 0.016 * sst(0.8, 1, v), uv: (v, u) => [u * 1, 1 - v], follow: 0.8, knee: 0.5 });
    // overlap edge running down the front and hem lining
    { const P = [], N = []; for (let i = 0; i < 40; i++) { const t = i / 39, y = lerp(0.95, 0.055, t), a = F - 0.16 - 0.22 * t, tt = c.torso(Math.max(y, 0.82)), fl = 0.022 + (-0.012) * t + 0.018 * sst(0.8, 1, t); P.push(V(Math.cos(a) * (tt.rx + fl), y, tt.z + Math.sin(a) * (tt.zf + fl))); N.push(V(Math.cos(a), 0, Math.sin(a))); } c.ribbon(P, N, 0.016, { color: '#f3c7d3', th: 0.004, w: (v, u, q) => { const k = sst(0.95, 0.5, q.y) * 0.8, kn = sst(0.5, 0.2, q.y) * 0.5; return { hips: 1 - k, thighL: k * .5 * (1 - kn), thighR: k * .5 * (1 - kn), shinL: k * .5 * kn, shinR: k * .5 * kn }; } }); }
    // layered neck bands
    for (const [off, w, col, sh] of [[0.012, 0.030, '#ffffff', 0.10], [0.019, 0.030, '#f0b64f', 0.03], [0.026, 0.040, '#4b2350', -0.05]]) for (const s of (off < 0.02 ? [1, -1] : [1, -1])) { const lay = s > 0 ? 0.003 : 0; c.strip([[1.322, F + s * (1.42 - sh), off], [1.296, F + s * (0.74 - sh), off + 0.004], [1.21, F + s * (0.26 - sh * 1.4), off + lay], [1.09, F - s * 0.30, off + lay], [1.06, F - s * 0.44, off]], w, { color: col, th: 0.005, n: 40 }); }
    c.m.grid(6, 30, (r, k) => { const v = r / 5, a = -F - 1.25 + k / 29 * 2.5; return V(Math.cos(a) * (0.066 + 0.02 * v), 1.318 + 0.026 * Math.sin(v * PI * 0.9), -0.014 + Math.sin(a) * (0.068 + 0.022 * v)); }, { color: '#4b2350', center: () => V(0, 1.3, 0), w: { chest: 1 } });
    // obi, cord, brooch, bow drum at back
    c.shell(0.945, 1.085, (y, a, v) => 0.030 + 0.004 * Math.sin(v * PI), { mesh: ob, color: '#fff', rows: 16, uv: (v, u) => [u * 5, v] });
    c.shell(1.008, 1.026, (y, a, v) => 0.036 + 0.005 * Math.sin(v * PI), { color: '#c3373f', rows: 6 }); c.shell(1.078, 1.102, (y, a, v) => 0.026 + 0.008 * Math.sin(v * PI), { color: '#f1a9b8', rows: 6 });
    c.m.ball(c.tp(1.017, F, 0.045).toArray(), 0.017, 0.012, 0.008, { color: '#7fd8c4', kind: KIND.metal, w: { spine: 1 } });
    ob.tube([{ p: [-0.085, 1.02, -0.135], rx: 0.07, rz: 0.044, w: { spine: 1 } }, { p: [0, 1.02, -0.142], rx: 0.074, rz: 0.05, w: { spine: 1 } }, { p: [0.085, 1.02, -0.135], rx: 0.07, rz: 0.044, w: { spine: 1 } }], { ref: [0, 1, 0], sq: 0.6, color: '#fff', seg: 24, capStart: true, capLen: 0.15, uv: (v, u) => [v * 2, u * 2] });
    // sleeves: arm tube plus long hanging panel
    for (const s of [-1, 1]) { const S = s > 0 ? 'L' : 'R';
      c.armTube(s, { mesh: km, color: '#fff', off: 0.016, end: 0.31, uv: (v, u) => [u, 0.9 - v * 0.2], flare: t => 0.025 * sst(0.0, 0.3, t), capEnd: false });
      km.grid(16, 30, (r, k) => { const v = r / 15, a = k / 30 * 2 * PI, t = lerp(0.20, 0.425, v); const z = Math.sin(a), o = Math.cos(a); const hang = Math.max(0, -z); const p = c.armPt(s, t, z > 0 ? z * 0.058 : z * (0.058 + 0.20 * sst(0.0, 0.5, v)), o * lerp(0.050, 0.036, v) * (1 - 0.35 * hang)); p.y -= hang * 0.05 * v; return p; }, { closed: true, color: '#fff', center: r => c.armPt(s, lerp(0.20, 0.425, r / 15)), w: v => ({ ['arm' + S]: 1 - sst(0.0, 0.45, v), ['fore' + S]: sst(0.0, 0.45, v) }), uv: (v, u) => [u, 0.15 + v * 0.45] });
      c.armTube(s, { off: 0.003, color: '#f6eee6', end: 0.44 }); c.hand(s);
      // tabi + zori
      const x = s * 0.07; c.shoe(s, { color: '#fbfaf8', kind: 0, sole: '#8c2f3c' });
    }
    // ---- updo
    c.cap(grad('#241b2d', '#2a2033'), hairline(0.74, 0.26, -0.50), 0.014, { vol: (a, e) => 0.010 * Math.max(0, Math.cos(a * 2)) });
    for (const s of [-1, 1]) { shell(c, 7, 0.05, 1.35, (a, t, i) => c.L([[s * a * 0.95, lerp(0.86, 0.40, t), 0.004], [s * (a + 0.16), lerp(0.92, 0.40, t), 0.022], [s * (a + 0.55), lerp(1.12, 0.42, t), 0.028], [s * lerp(2.3, 2.2, t), lerp(1.0, 0.52, t), 0.026], [PI * s, 0.55, 0.020]], 0.027, 0.011, { pow: 5, rows: 20, color: c.def.hair }));
      c.L([[s * 0.62, 0.72, 0.004], [s * 0.86, 0.36, 0.022], [s * 0.98, -0.1, 0.018], V(s * 0.084, -0.09, 0.056), V(s * 0.080, -0.150, 0.064)], 0.010, 0.007, { color: grad(c.def.hair, c.def.hairTip) }); c.L([[s * 1.1, 0.2, 0.008], [s * 1.2, -0.15, 0.016], V(s * 0.093, -0.10, 0.022), V(s * 0.088, -0.16, 0.034)], 0.008, 0.006, { color: grad(c.def.hair, c.def.hairTip) }); }
    c.L([[-0.02, 0.85, 0.002], [-0.14, 0.72, 0.030], [-0.50, 0.42, 0.034], [-0.86, 0.10, 0.022], V(-0.088, -0.05, 0.062)], 0.020, 0.010, { pow: 3 }); c.L([[0.02, 0.85, 0.002], [0.2, 0.72, 0.030], [0.56, 0.48, 0.032], [0.92, 0.18, 0.018]], 0.017, 0.010, { pow: 3 });
    shell(c, 11, 1.8, 2 * PI - 1.8, a => c.L([[a, -0.55, -0.002], [a, -0.2, 0.014], [lerp(a, PI, 0.4), 0.2, 0.020], [PI, 0.5, 0.022]], 0.024, 0.010, { pow: 5 }));
    // bun: wound torus + core
    const bc = V(0, 0.092, -0.118); for (let q = 0; q < 3; q++) c.L(Array.from({ length: 9 }, (_, i) => { const a = q * 2.1 + i / 8 * 5.4; return V(Math.cos(a) * (0.046 - 0.006 * q), bc.y + Math.sin(a) * (0.042 - 0.005 * q) + 0.006 * q, bc.z - 0.012 * q - 0.004 * Math.sin(a)); }), 0.026, 0.022, { pow: 7, rows: 30, out: p => p.clone().sub(c.hp(bc)).add(V(0, 0, -0.04)).normalize() });
    c.hairM.ball(c.hp(bc).toArray(), 0.046, 0.044, 0.036, { kind: KIND.hair, color: c.def.hair, w: { head: 1 } });
    // kanzashi: gold pins, blossoms, dangling beads
    for (const [x, y, r] of [[0.07, 0.115, 0.4], [0.06, 0.135, 0.25]]) c.m.tube([{ p: c.hp(V(-x, y - 0.03, -0.13)).toArray(), r: 0.0026, w: { head: 1 } }, { p: c.hp(V(x + 0.045, y + 0.015, -0.10)).toArray(), r: 0.0026, w: { head: 1 } }], { color: '#e8c25c', kind: KIND.metal, sub: 2, seg: 8, ref: [0, 1, 0] });
    for (const [x, y, z, s, col] of [[0.098, 0.086, -0.025, 1, '#ff9db4'], [0.094, 0.108, -0.052, 0.8, '#fff1e6'], [0.103, 0.062, -0.050, 0.7, '#ffcf6b']]) { const p = c.hp(V(x, y, z)); for (let k = 0; k < 5; k++) { const a = k * PI * 0.4; c.m.ball([p.x + 0.004, p.y + Math.sin(a) * 0.014 * s, p.z + Math.cos(a) * 0.014 * s], 0.005, 0.0115 * s, 0.0115 * s, { color: col, w: { head: 1 }, rows: 8, cols: 12 }); } c.m.ball([p.x + 0.008, p.y, p.z], 0.005, 0.006 * s, 0.006 * s, { color: '#e8a33c', kind: KIND.metal, w: { head: 1 }, rows: 8, cols: 10 }); }
    for (let q = 0; q < 3; q++) for (let k = 0; k < 4; k++) { const p = c.hp(V(0.108, 0.050 - k * 0.019, -0.036 - q * 0.013)); c.m.ball(p.toArray(), 0.0046, 0.0062, 0.0046, { color: k === 3 ? '#e8c25c' : '#ffb8c8', kind: k === 3 ? KIND.metal : 0, w: { head: 1 }, rows: 6, cols: 8 }); }
    for (const s of [-1, 1]) c.m.ball(c.hp(V(s * 0.103, -0.052, 0.0)).toArray(), 0.005, 0.007, 0.005, { color: '#7fd8c4', kind: KIND.metal, w: { head: 1 }, rows: 8, cols: 8 });
  } };

// ---------------------------------------------------------------- HANA
const hana = { id: 'hana', name: 'Hana Tokikage', role: 'The daughter', color: '#e0684a', body: { H: 1.61, skin: '#ffdcc8', bust: 0.65, headK: 1.13 }, hair: '#c9482f', hairTip: '#f59a5e',
  face: { iris: ['#12431f', '#3f9c4a', '#c8f08e'], lash: '#4a1a18', brow: '#a53a26', skinShade: '#eaa28a', freckles: 1, eh: 0.046, ew: 0.050, blush: 0.34, droop: 1.02, outY: 0.04, lashDown: 1 },
  build(c) {
    const green = '#4d7a52', dg = '#365a40', wh = '#fff8ec', apron = '#efe0bd', br = '#8a5a36';
    c.shell(0.93, 1.33, (y, a) => 0.008 + 0.004 * Math.sin(a * 16) * sst(1.2, 1.3, y), { color: wh });
    // ruffled collar
    c.m.grid(8, 120, (r, k) => { const v = r / 7, a = k / 120 * 2 * PI, w = 0.008 * v * Math.sin(a * 18); return V(Math.cos(a) * (0.052 + v * 0.048), 1.338 - v * 0.022 + w - 0.018 * Math.max(0, Math.sin(a)), -0.010 + Math.sin(a) * (0.050 + v * 0.044)); }, { closed: true, color: v => v > 0.85 ? '#f3c9a0' : wh, center: () => V(0, 1.25, 0), w: { chest: 0.8, neck: 0.2 } });
    c.shell(0.95, 1.20, (y, a) => 0.015, { color: green, rows: 24 });
    for (const s of [-1, 1]) { c.strip([[1.19, F - s * 0.52, 0.020], [1.28, F - s * 0.66, 0.016], [1.312, F - s * 1.3, 0.014], [1.25, -F + s * 0.7, 0.016], [1.15, -F + s * 0.4, 0.018]], 0.034, { color: green, th: 0.005, n: 40 }); c.button(1.195, F - s * 0.52, 0.026, 0.009, '#e9b949'); }
    c.skirt(0.97, 0.40, { color: v => v > 0.95 ? '#e9c98a' : v > 0.90 && v < 0.925 ? '#e9c98a' : green, off: 0.016, flare: 0.135, pow: 0.9, pleat: (a, v) => 0.016 * v * Math.sin(a * 15), seg: 140, rows: 34, follow: 0.45 });
    c.skirt(0.95, 0.375, { color: wh, off: 0.006, flare: 0.115, pow: 0.9, pleat: (a, v) => 0.010 * v * Math.sin(a * 24), seg: 140, rows: 20, follow: 0.45 });
    // apron with bib, pockets, tools
    c.panel((u, v) => [lerp(0.96, 1.165, v), F + (u - 0.5) * lerp(1.7, 1.15, v), 0.023], { color: apron, rows: 20, cols: 18 });
    c.skirt(0.965, 0.50, { color: v => v > 0.95 ? '#c99f62' : apron, arc: [F - 1.0, F + 1.0], off: 0.026, flare: 0.128, pow: 0.9, pleat: (a, v) => 0.010 * v * Math.sin(a * 11), rows: 26, seg: 60, follow: 0.45 });
    belt(c, 0.965, 0.040, br, 0.026, '#e9b949');
    for (const s of [-1, 1]) { c.m.grid(10, 12, (r, k) => { const v = r / 9, u = k / 11, y = 0.83 - v * 0.11, a = F - s * (0.28 + u * 0.50), t = c.torso(0.82), fl = 0.026 + 0.128 * Math.pow((0.965 - y) / 0.465, 0.9) + 0.012 + 0.010 * Math.sin(u * PI); return V(Math.cos(a) * (t.rx + fl), y, t.z + Math.sin(a) * (t.zf + fl)); }, { color: v => v < 0.14 ? '#c99f62' : '#e2cf9f', center: () => V(0, 0.8, 0), w: (v, u, q) => ({ hips: 0.7, ['thigh' + (s > 0 ? 'L' : 'R')]: 0.3 }) }); }
    // trowel handle + sprig in pocket
    c.m.tube([{ p: [-0.095, 0.82, 0.172], r: 0.008, w: { hips: 0.7, thighR: 0.3 } }, { p: [-0.098, 0.885, 0.160], r: 0.010, w: { hips: 1 } }, { p: [-0.10, 0.92, 0.156], r: 0.008, w: { hips: 1 } }], { color: '#b5522e', seg: 12 });
    for (let i = 0; i < 5; i++) c.m.ball([0.095 + 0.02 * Math.sin(i * 2), 0.835 + i * 0.012, 0.172 + 0.008 * Math.cos(i * 3)], 0.013, 0.016, 0.006, { color: i % 2 ? '#8fd06a' : '#f7b7d0', w: { hips: 0.7, thighL: 0.3 }, rows: 8, cols: 10 });
    for (const s of [-1, 1]) { const S = s > 0 ? 'L' : 'R';
      c.armTube(s, { off: 0.016, color: wh, end: 0.262, flare: t => 0.022 * Math.sin(clamp(t / 0.27) * PI) + 0.003 * Math.sin(t * 90), capEnd: false }); cuff(c, s, 0.285, 0.040, 0.035, '#f3c9a0', 0.006); c.armTube(s, { off: 0, color: c.body.skin, kind: KIND.skin });
      c.hand(s, { color: '#9a6a43', kind: KIND.leather, off: 0.003, cuff: '#7d5231' }); cuff(c, s, 0.44, 0.030, 0.06, '#9a6a43', 0.007, KIND.leather);
      c.legTube(s, { y0: 0.80, y1: 0.09, color: '#efe6dc' }); c.shoe(s, { color: '#6b4a2f', boot: 0.27, trim: '#4d3320', laces: '#e8d3a5' });
    }
    // neck ribbon
    for (const s of [-1, 1]) { c.ribbon(...(() => { const P = [], N = []; for (let i = 0; i < 14; i++) { const t = i / 13, a = t * 2 * PI; P.push(V(s * (0.004 + 0.034 * Math.sin(t * PI)), 1.300 + 0.016 * Math.sin(a), 0.082 + 0.008 * Math.sin(t * PI))); N.push(V(0, 0.2, 1).normalize()); } return [P, N]; })(), 0.014, { color: '#e0684a', th: 0.004, w: { chest: 1 } }); c.ribbon(...(() => { const P = [], N = []; for (let i = 0; i < 12; i++) { const t = i / 11; P.push(V(s * (0.004 + 0.028 * t), 1.298 - 0.095 * t, 0.084 + 0.026 * t)); N.push(V(0, 0.2, 1).normalize()); } return [P, N]; })(), t => 0.013 + 0.012 * t, { color: '#e0684a', th: 0.003, w: { chest: 1 } }); } c.m.ball([0, 1.299, 0.089], 0.010, 0.010, 0.008, { color: '#c2502f', w: { chest: 1 } });
    // ---- hair: wavy, with thick side braid over left shoulder
    c.cap(grad('#b23d27', '#c9482f'), hairline(0.72, 0.16, -0.90), 0.013);
    fringe(c, [[0.05, 0.95, -0.42, 0.0, 0.025], [0.05, 0.95, -0.14, 0.04, 0.020], [0.1, 0.95, 0.14, 0.0, 0.023], [0.15, 0.95, 0.42, -0.03, 0.023], [0.3, 0.9, 0.70, 0.02, 0.022], [-0.2, 0.9, -0.70, 0.02, 0.022], [0.0, 1.0, 0.0, 0.30, 0.014, 0.010, 0.03], [0.1, 1.0, 0.30, 0.25, 0.014, 0.010, 0.028]]);
    for (const s of [-1, 1]) { c.L([[s * 0.8, 0.75, 0.018], [s * 0.98, 0.2, 0.034], V(s * 0.100, -0.06, 0.052), V(s * 0.086, -0.12, 0.070), V(s * 0.100, -0.18, 0.066), V(s * 0.088, -0.225, 0.076)], 0.019, 0.013, { color: grad(c.def.hair, c.def.hairTip), pow: 3 }); c.L([[s * 1.0, 0.7, 0.018], [s * 1.2, 0.15, 0.036], V(s * 0.110, -0.06, 0.022), V(s * 0.098, -0.13, 0.030), V(s * 0.108, -0.19, 0.020)], 0.024, 0.014, { color: grad(c.def.hair, c.def.hairTip), pow: 3 }); }
    shell(c, 13, 1.4, 2 * PI - 1.4, (a, t, i) => c.L([[a, 1.0, 0.014], [a, 0.4, 0.034], [a, -0.15, 0.036], V(Math.sin(a) * 0.112 + 0.015, -0.10, Math.cos(a) * 0.112), V(Math.sin(a) * 0.09 + 0.05, -0.15 - 0.01 * (i % 2), Math.cos(a) * 0.085 + 0.01)], 0.034, 0.018, { color: grad(c.def.hair, '#d8603c'), pow: 3.2 }));
    shell(c, 11, -2.6, 2.6, (a) => c.L([[a, 1.45, 0.012], [a, 1.05, 0.022], [a, 0.5, 0.034], [a, 0.0, 0.026]], 0.034, 0.010, { pow: 2 }));
    // braid: three strands woven along a curve
    const path = [V(0.072, -0.100, -0.050), V(0.112, -0.160, 0.005), V(0.118, -0.235, 0.062), V(0.112, -0.320, 0.088), V(0.104, -0.410, 0.092), V(0.098, -0.480, 0.088)];
    for (let q = 0; q < 3; q++) c.L(Array.from({ length: 28 }, (_, i) => { const t = i / 27, p = catmullV(path, t), ph = t * 5 * 2 * PI * 0.5 + q * 2 * PI / 3, r = 0.020 * (1 - 0.35 * t); return p.add(V(Math.sin(ph) * r, 0, Math.sin(ph * 2) * r * 0.6)); }), 0.021, 0.019, { rows: 96, cols: 10, prof: t => (0.95 - 0.30 * t) * Math.min(1, (1 - t) * 14), out: (p) => V(0.4, 0, 1).normalize(), color: grad(c.def.hair, '#e27a48'), w: (v) => ({ head: 1 - sst(0.0, 0.35, v), chest: sst(0.0, 0.35, v) }) });
    c.L([V(0.098, -0.476, 0.088), V(0.092, -0.505, 0.092), V(0.100, -0.550, 0.092), V(0.094, -0.585, 0.098)], 0.022, 0.018, { color: () => c.def.hairTip, w: { chest: 1 }, prof: t => 0.55 + 0.7 * Math.sin(t * PI * 0.8) - t * 0.55 }); c.m.ball(c.hp(V(0.098, -0.480, 0.088)).toArray(), 0.019, 0.011, 0.018, { color: '#4d7a52', w: { chest: 1 } });
    // flowers in hair
    for (const [a, e, s, col] of [[-0.98, 0.45, 1, '#fff3f6'], [-1.2, 0.30, 0.8, '#ffc1d6'], [-0.86, 0.22, 0.7, '#ffe08a']]) { const p = c.hp(c.sk(a, e, 0.046)), n = p.clone().sub(c.hp(V(0, 0, 0))).normalize(), x = V(0, 1, 0).cross(n).normalize(), y = n.clone().cross(x); for (let k = 0; k < 6; k++) { const t = k / 6 * 2 * PI, q = p.clone().addScaledVector(x, Math.cos(t) * 0.014 * s).addScaledVector(y, Math.sin(t) * 0.014 * s); c.m.ball(q.toArray(), 0.0105 * s, 0.0105 * s, 0.0085 * s, { color: col, w: { head: 1 }, rows: 8, cols: 10 }); } c.m.ball(p.clone().addScaledVector(n, 0.006).toArray(), 0.0075 * s, 0.0075 * s, 0.0075 * s, { color: '#f2a83a', w: { head: 1 }, rows: 8, cols: 10 }); }
    for (const [a, e] of [[-1.1, 0.12], [-1.3, 0.48]]) c.L([[a, e, 0.036], [a - 0.1, e - 0.10, 0.052], [a - 0.18, e - 0.22, 0.046]], 0.011, 0.004, { color: '#63a558', kind: 0 });
  } };

// ---------------------------------------------------------------- REN
const ren = { id: 'ren', name: 'Ren Kuze', role: 'The apprentice', color: '#d9a441', body: { H: 1.76, male: true, sw: 0.150, chest: 0.94, waist: 0.92, hip: 0.95, skin: '#ffe0cc', jaw: 0.98, headK: 1.07, limb: 0.94 }, hair: '#d8b36c', hairTip: '#fff0bd',
  face: { iris: ['#14305e', '#3a78c9', '#a8dcff'], lash: '#4a331e', brow: '#a9803f', skinShade: '#e6a68c', eh: 0.0375, ew: 0.049, tilt: 0.05, lashes: 0, lashW: 0.9, browT: 1.2, blush: 0.12, irisH: 0.54, irisW: 0.30 },
  build(c) {
    const wh = '#f3ede2', vest = '#6b4a3a', vd = '#4c3327', brass = '#d2a24a', tr = '#3b3f4d', ap = '#8c5b36';
    c.shell(0.92, 1.335, 0.007, { color: wh }); collar(c, wh, { r: 0.055, open: 0.42, point: 0.038 });
    c.strip([[1.315, F, 0.010], [1.28, F, 0.016]], 0.02, { color: '#2e6a74', th: 0.012 }); for (const s of [-1, 1]) c.panel((u, v) => [1.296 - 0.11 * u - 0.01 * (v - 0.5), F - s * (0.03 + 0.10 * u + (v - 0.5) * (0.10 + 0.34 * u)), 0.018 + 0.008 * Math.sin(u * PI)], { color: (v, u) => Math.floor((u + v) * 9) % 3 === 0 ? '#efe2b8' : '#2e6a74', rows: 14, cols: 14 });
    c.shell(0.925, 1.285, (y, a) => 0.015, { color: (v, u) => Math.floor(u * 64) % 8 === 0 ? '#7d5946' : vest, arc: [y => F + lerp(0.015, 0.62, sst(1.14, 1.285, y)), y => F - lerp(0.015, 0.62, sst(1.14, 1.285, y)) + 2 * PI], seg: 64 });
    for (const s of [-1, 1]) { lapel(c, s, vd, { top: 1.28, bot: 1.13, w: 0.30, inner: 0.02, innerTop: 0.62, off: 0.021, notch: 0.8 }); pocket(c, 1.025, F - s * 0.62, 0.34, 0.016, vd, 0.021); }
    for (let i = 0; i < 4; i++) c.button(0.97 + i * 0.048, F - 0.04, 0.018, 0.0078, brass);
    // watch chain
    { const P = []; for (let i = 0; i < 26; i++) { const t = i / 25; const p = c.tp(1.02 - 0.035 * Math.sin(t * PI), lerp(F - 0.05, F - 0.60, t), 0.024); c.m.ball(p.toArray(), 0.0042, 0.0042, 0.0042, { color: brass, kind: KIND.metal, rows: 6, cols: 6, w: { spine: 1 } }); } }
    c.shell(0.76, 0.95, 0.010, { color: tr });
    // leather tool apron, tied at the waist
    c.skirt(0.945, 0.52, { color: v => v > 0.95 ? '#65401f' : ap, kind: KIND.leather, arc: [F - 1.15, F + 1.15], off: 0.026, flare: 0.030, pow: 1, rows: 26, seg: 50, follow: 0.6 }); belt(c, 0.945, 0.044, '#5a3820', 0.030, brass);
    for (let k = 0; k < 4; k++) { const a = F - 0.75 + k * 0.5; c.m.grid(8, 10, (r, q) => { const v = r / 7, u = q / 9, y = 0.855 - v * 0.10, aa = a - 0.2 + u * 0.4, t = c.torso(0.82), fl = 0.040 + 0.008 * Math.sin(u * PI); return V(Math.cos(aa) * (t.rx + fl), y, t.z + Math.sin(aa) * (t.zf + fl)); }, { color: v => v < 0.15 ? '#5a3820' : '#a06c43', kind: KIND.leather, center: () => V(0, 0.8, 0), w: (v, u, q) => ({ hips: 0.65, thighL: 0.35 * sst(-.05, .05, q.x), thighR: 0.35 * sst(.05, -.05, q.x) }) }); const t = c.torso(0.82); for (let q = 0; q < 2; q++) { const aa = a - 0.08 + q * 0.15, R = t.rx + 0.042, Z = t.zf + 0.042, x = Math.cos(aa) * R, z = t.z + Math.sin(aa) * Z; c.m.tube([{ p: [x, 0.82, z], r: 0.0045, w: { hips: 0.8, thighL: 0.1, thighR: 0.1 } }, { p: [x, 0.865, z + 0.003], r: 0.005, w: { hips: 1 } }, { p: [x, 0.895 + 0.01 * q, z + 0.004], r: 0.0065, w: { hips: 1 } }], { color: q ? '#b0452f' : brass, kind: q ? 0 : KIND.metal, seg: 10 }); } }
    for (const s of [-1, 1]) { const S = s > 0 ? 'L' : 'R'; c.armTube(s, { off: 0.013, color: wh, end: 0.262, flare: t => 0.008 * Math.sin(clamp(t / 0.27) * PI), capEnd: false }); cuff(c, s, 0.285, 0.041, 0.042, '#e4dac6', 0.006); cuff(c, s, 0.13, 0.044, 0.018, vd, 0.012); c.armTube(s, { off: 0, color: c.body.skin, kind: KIND.skin }); c.hand(s); c.legTube(s, { y0: 0.86, y1: 0.07, off: 0.010, color: tr, flare: y => 0.004 * sst(0.4, 0.08, y) }); c.shoe(s, { color: '#5a3a26', laces: '#d9c39a' }); }
    cuff(c, 1, 0.44, 0.028, 0.018, '#3a2416', 0.003, KIND.leather); { const p = c.armPt(1, 0.431, 0, 0.033); c.m.ball(p.toArray(), 0.006, 0.014, 0.014, { color: brass, kind: KIND.metal, w: { foreL: 1 } }); }
    // ---- hair: tousled, swept to one side
    c.cap(grad('#c19b55', '#d8b36c'), hairline(0.74, 0.20, -0.75), 0.013);
    fringe(c, [[-0.5, 0.95, -0.80, 0.06, 0.020, 0.011, 0.008], [-0.4, 0.95, -0.44, 0.02, 0.023, 0.012, 0.008], [-0.35, 0.95, -0.14, -0.06, 0.022, 0.013, 0.008], [-0.3, 1.0, 0.16, -0.01, 0.023, 0.013, 0.008], [-0.2, 1.0, 0.46, -0.08, 0.023, 0.013, 0.008], [0.0, 1.0, 0.80, -0.02, 0.022, 0.012, 0.008], [-0.4, 1.1, 0.02, 0.24, 0.017, 0.012, 0.022], [-0.3, 1.1, 0.40, 0.20, 0.018, 0.012, 0.022], [-0.6, 1.0, -0.62, 0.24, 0.014, 0.010, 0.018]]);
    for (const s of [-1, 1]) { c.L([[s * 0.95, 0.65, 0.014], [s * 1.1, 0.22, 0.026], [s * 1.10, -0.12, 0.022], V(s * 0.089, -0.06, 0.040)], 0.019, 0.011, { color: grad(c.def.hair, c.def.hairTip) }); c.L([[s * 1.2, 0.6, 0.016], [s * 1.36, 0.2, 0.030], [s * 1.5, -0.1, 0.028], [s * 1.56, -0.34, 0.022]], 0.022, 0.012, { color: grad(c.def.hair, c.def.hairTip) }); }
    shell(c, 13, 1.5, 2 * PI - 1.5, (a, t, i) => { c.L([[a, 1.0, 0.014], [a, 0.45, 0.030], [a + 0.05, -0.1, 0.030], [a + 0.12, -0.55, 0.020], [a + 0.2, -0.82 - 0.1 * (i % 2), 0.028]], 0.030, 0.015, { color: grad(c.def.hair, c.def.hairTip), pow: 3 }); });
    shell(c, 12, -2.9, 2.9, (a, t, i) => c.L([[a, 1.42, 0.010], [a + 0.15, 1.0, 0.026 + 0.008 * (i % 2)], [a + 0.3, 0.62, 0.034], [a + 0.4, 0.34, 0.026 + 0.008 * (i % 3)]], 0.026, 0.012, { color: grad(c.def.hair, c.def.hairTip, 2), pow: 2 }));
    // brass loupe pushed up on a strap
    { const C = c.hp(V(0, 0, 0)); c.m.grid(6, 64, (r, k) => { const v = r / 6 * 2 * PI, az = k / 64 * 2 * PI, d = c.sk(az, 0.52 + 0.05 * Math.sin(az), 0.052 + 0.003 * Math.cos(v)); d.y += Math.sin(v) * 0.007; return c.hp(d); }, { closed: true, color: '#4c3327', kind: KIND.leather, w: { head: 1 }, center: () => C });
      const p = c.sk(0.62, 0.58, 0.052), n = p.clone().normalize(); for (const [r, z, col, kind] of [[0.030, 0.0, '#a97a30', 3], [0.027, 0.012, brass, 3], [0.022, 0.022, brass, 3]]) c.m.tube([{ p: c.hp(p.clone().addScaledVector(n, z)).toArray(), r, w: { head: 1 } }, { p: c.hp(p.clone().addScaledVector(n, z + 0.012)).toArray(), r, w: { head: 1 } }], { ref: [0, 1, 0], color: col, kind, seg: 28, sub: 2, capLen: 0.1, zdir: [1, 0, 0] });
      c.m.tube([{ p: c.hp(p.clone().addScaledVector(n, 0.034)).toArray(), r: 0.018, w: { head: 1 } }, { p: c.hp(p.clone().addScaledVector(n, 0.037)).toArray(), r: 0.018, w: { head: 1 } }], { ref: [0, 1, 0], color: '#8ef0ff', kind: 3, seg: 24, sub: 2, zdir: [1, 0, 0] }); }
  } };

// ---------------------------------------------------------------- DR AMANO
const amano = { id: 'amano', name: 'Dr. Kaoru Amano', role: 'The physician', color: '#8f7fd6', body: { H: 1.80, male: true, sw: 0.152, chest: 0.95, waist: 0.90, hip: 0.94, skin: '#fbe2d8', jaw: 0.94, faceW: 0.97, limb: 0.94, headK: 1.05 }, hair: '#7a6f9c', hairTip: '#c9bfe8',
  face: { iris: ['#3c1a4e', '#8a4fb0', '#e0b4ff'], lash: '#2a2238', brow: '#5d5480', skinShade: '#dba2a2', eh: 0.0345, ew: 0.050, tilt: 0.13, lashW: 1.0, lashes: 0, browT: 0.95, browTilt: 0.06, blush: 0.06, irisH: 0.58, irisW: 0.28, droop: 0.95, bangShadow: false },
  build(c) {
    const wh = '#f4f2f7', sd = '#d9d4e4', lav = '#a596df', vest = '#4b4468', gold = '#dfb961';
    c.shell(0.92, 1.335, 0.006, { color: '#e9e6f5' }); collar(c, '#f7f5fb', { r: 0.055, open: 0.22, point: 0.036 }); tie(c, '#7c5fc4', { off: 0.013, end: 1.07 }); c.button(1.235, F, 0.030, 0.007, gold);
    c.shell(0.93, 1.24, 0.012, { color: vest, arc: [y => F + lerp(0.01, 0.34, sst(1.12, 1.24, y)), y => F - lerp(0.01, 0.34, sst(1.12, 1.24, y)) + 2 * PI] }); for (let i = 0; i < 4; i++) c.button(0.975 + i * 0.045, F - 0.04, 0.015, 0.007, gold);
    const op = y => lerp(0.36, 0.44, sst(1.0, 1.3, y));
    c.shell(0.93, 1.316, 0.020, { color: wh, arc: [y => F + op(y), y => F - op(y) + 2 * PI], seg: 60 });
    c.skirt(0.945, 0.66, { color: wh, arc: [v => F + 0.36 + v * 0.55, v => F - 0.36 - v * 0.55 + 2 * PI], off: 0.022, flare: 0.045, pleat: (a, v) => 0.008 * v * Math.sin(a * 6), follow: 0.35, rows: 24, seg: 70, hem: (a, v) => -0.16 * v * Math.max(0, -Math.sin(a)), tail: true });
    c.shell(0.76, 0.95, 0.010, { color: '#e6e3ee' });
    for (const s of [-1, 1]) { lapel(c, s, '#e9e4f6', { bot: 1.0, w: 0.44, inner: 0.36, innerTop: 0.46, off: 0.028, notch: 0.64 }); c.strip([[1.02, F - s * 0.44, 0.036], [1.12, F - s * 0.62, 0.036], [1.2, F - s * 0.80, 0.036]], 0.006, { color: lav, th: 0.003 });
      c.armTube(s, { off: 0.014, color: wh, end: 0.455 }); cuff(c, s, 0.44, 0.035, 0.03, lav, 0.007); c.hand(s, { color: '#3b3654', kind: KIND.leather, off: 0.0012, cuff: '#f7f5fb' });
      c.legTube(s, { y0: 0.86, y1: 0.065, off: 0.012, color: '#e6e3ee', flare: y => 0.008 * sst(0.4, 0.08, y) }); c.shoe(s, { color: '#4b4468' }); pocket(c, 0.90, F - s * 0.95, 0.42, 0.022, sd, 0.034); c.button(1.0, F - s * 0.46, 0.028, 0.009, gold); }
    c.panel((u, v) => [1.17 + 0.030 * v * (0.6 + 0.4 * Math.sin(u * 9)), F - 0.78 - (u - 0.5) * 0.26, 0.028], { color: lav, rows: 8, cols: 12 });
    // star-chart pocket watch chain
    for (let i = 0; i < 22; i++) { const t = i / 21, p = c.tp(1.0 - 0.04 * Math.sin(t * PI), lerp(F - 0.04, F - 0.34, t), 0.022); c.m.ball(p.toArray(), 0.0038, 0.0038, 0.0038, { color: gold, kind: KIND.metal, rows: 6, cols: 6, w: { spine: 1 } }); }
    // ---- hair: centre-parted curtains, long low tail over the shoulder
    c.cap(grad('#665c88', '#7a6f9c'), hairline(0.78, 0.20, -0.72), 0.012);
    for (const s of [-1, 1]) { const g = grad(c.def.hair, c.def.hairTip, 1.6);
      c.L([[s * 0.03, 0.95, 0.004], [s * 0.18, 0.80, 0.034], [s * 0.56, 0.40, 0.040], [s * 0.84, 0.0, 0.028], V(s * 0.080, -0.075, 0.064)], 0.022, 0.011, { color: g, pow: 3.2 }); c.L([[s * 0.05, 1.0, 0.004], [s * 0.30, 0.80, 0.036], [s * 0.76, 0.36, 0.040], [s * 1.0, -0.08, 0.030], V(s * 0.090, -0.105, 0.052), V(s * 0.078, -0.14, 0.064)], 0.025, 0.012, { color: g, pow: 3.2 }); c.L([[s * 0.1, 1.05, 0.006], [s * 0.5, 0.80, 0.034], [s * 1.02, 0.30, 0.038], [s * 1.22, -0.2, 0.026], V(s * 0.092, -0.12, 0.022)], 0.028, 0.013, { color: g, pow: 3.2 });
      c.L([[s * -0.02, 0.9, 0.006], [s * 0.06, 0.72, 0.036], [s * 0.22, 0.36, 0.040], [s * 0.30, 0.06, 0.024]], 0.010, 0.007, { color: g });
      shell(c, 5, 1.0, 1.9, a => c.L([[s * a * 0.6, 1.2, 0.010], [s * a, 0.7, 0.028], [s * (a + 0.2), 0.15, 0.030], [s * lerp(a + 0.4, PI, 0.4), -0.35, 0.016], [s * PI * 0.92, -0.62, 0.006]], 0.030, 0.013, { pow: 4 })); }
    shell(c, 9, 2.0, 2 * PI - 2.0, a => c.L([[a, 1.2, 0.012], [a, 0.6, 0.028], [a, 0.0, 0.028], [lerp(a, PI, 0.5), -0.5, 0.012], [PI, -0.72, 0.004]], 0.032, 0.013, { pow: 4 }));
    const tp = [V(0, -0.100, -0.070), V(0.045, -0.150, -0.072), V(0.100, -0.190, -0.02), V(0.118, -0.260, 0.060), V(0.112, -0.370, 0.085), V(0.104, -0.470, 0.080), V(0.108, -0.54, 0.082)];
    for (const [dx, dz, w] of [[0, 0, 0.030], [0.014, -0.006, 0.020], [-0.014, 0.004, 0.018], [0.004, 0.010, 0.016]]) c.L(tp.map((p, i) => V(p.x + dx * (i > 1 ? 1 : 0.3), p.y - Math.abs(dx) * 1.2 * (i === 6 ? -1.5 : 0), p.z + dz)), w, 0.020, { rows: 34, pow: 4, color: grad(c.def.hair, c.def.hairTip, 1.3), out: () => V(0.5, 0.1, 1).normalize(), w: v => ({ head: 1 - sst(0.0, 0.4, v), chest: sst(0.0, 0.4, v) }) });
    c.m.ball(c.hp(V(0.032, -0.140, -0.074)).toArray(), 0.024, 0.016, 0.022, { color: '#7c5fc4', w: { head: 0.7, chest: 0.3 } });
    // gold half-rim glasses with chain
    for (const s of [-1, 1]) { const cx = s * 0.0405, cy = -0.026, W = 0.030, H = 0.0215, z = x => 0.111 - Math.pow(Math.abs(x) / 0.075, 2) * 0.030; const P = []; for (let i = 0; i <= 18; i++) { const a = PI * 0.96 + i / 18 * PI * 1.08; const x = cx + Math.cos(a) * W; P.push({ p: c.hp(V(x, cy + Math.sin(a) * H, z(x))).toArray(), r: 0.0014, w: { head: 1 } }); } c.m.tube(P, { color: gold, kind: KIND.metal, seg: 8, sub: 2, ref: [0, 0, 1] }); c.m.tube([{ p: c.hp(V(s * 0.0705, -0.024, z(0.0705))).toArray(), r: 0.0014, w: { head: 1 } }, { p: c.hp(V(s * 0.097, -0.018, 0.03)).toArray(), r: 0.0015, w: { head: 1 } }, { p: c.hp(V(s * 0.100, -0.015, -0.02)).toArray(), r: 0.0015, w: { head: 1 } }], { color: gold, kind: KIND.metal, seg: 8, ref: [0, 1, 0] }); }
    c.m.tube([{ p: c.hp(V(-0.011, -0.022, 0.1095)).toArray(), r: 0.0014, w: { head: 1 } }, { p: c.hp(V(0, -0.0185, 0.112)).toArray(), r: 0.0014, w: { head: 1 } }, { p: c.hp(V(0.011, -0.022, 0.1095)).toArray(), r: 0.0014, w: { head: 1 } }], { color: gold, kind: KIND.metal, seg: 8, ref: [0, 0, 1] });
    c.m.ball(c.hp(V(-0.104, -0.048, -0.004)).toArray(), 0.005, 0.005, 0.005, { color: gold, kind: KIND.metal, w: { head: 1 }, rows: 8, cols: 8 }); c.m.tube([{ p: c.hp(V(-0.104, -0.05, -0.004)).toArray(), r: 0.0012, w: { head: 1 } }, { p: c.hp(V(-0.105, -0.085, -0.004)).toArray(), r: 0.004, w: { head: 1 } }], { color: '#7c5fc4', kind: KIND.metal, seg: 8, ref: [0, 0, 1] });
  } };

// Companions: invisible driver rigs for user-supplied models (web/models/cast.json).
const plainFace = { iris: ['#2a2a40', '#5a6a9a', '#b0c0e0'], lash: '#1a1a22', brow: '#2a2a30', skinShade: '#e3a89a' };
const partner = { id: 'partner', name: 'Kogoro Mouri', role: 'Companion', color: '#7a6ad8', body: { H: 1.80, male: true, sw: 0.165 }, hair: '#222', face: plainFace, build() {} };
const friend = { id: 'friend', name: 'Ran Mouri', role: 'Companion', color: '#d86a9a', body: { H: 1.62, bust: 0.4 }, hair: '#333', face: plainFace, build() {} };
export const CAST = { sora, hatano, aoi, shizuka, hana, ren, amano, partner, friend };
export const makeCharacter = id => new Character(CAST[id]);
