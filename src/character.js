// Anime character: skeleton, sculpted head, body, clothing helpers, hair helpers, and the living layer.
import * as THREE from 'three';
import { MeshB, V, lerp, clamp, sst, catmull, catmullV, KIND } from './builder.js';
import { toonMaterial, outlineMaterial } from './toon.js';
import { Face, FACE } from './face.js';

const BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'hair1', 'hair2',
  'shL', 'armL', 'foreL', 'handL', 'finL', 'idxL', 'shR', 'armR', 'foreR', 'handR', 'finR', 'idxR',
  'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'tail1', 'tail2'];
const PARENT = { hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', hair1: 'head', hair2: 'hair1', shL: 'chest', armL: 'shL', foreL: 'armL', handL: 'foreL', finL: 'handL', idxL: 'handL', shR: 'chest', armR: 'shR', foreR: 'armR', handR: 'foreR', finR: 'handR', idxR: 'handR', thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR', tail1: 'hips', tail2: 'tail1' };
const ARM = 0.36; // rest spread (rad)

// ---------- head sculpt: star-shaped distance field sampled radially ----------
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
const ell = (p, c, r) => { const x = (p.x - c[0]) / r[0], y = (p.y - c[1]) / r[1], z = (p.z - c[2]) / r[2], k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]); return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1; };
function headSDF(p, o) {
  const a = { x: Math.abs(p.x), y: p.y, z: p.z };
  let d = ell(a, [0, 0.030, -0.014], [0.097, 0.106, 0.110]);
  d = smin(d, ell(a, [0, -0.026, 0.020], [0.077 * o.faceW, 0.078, 0.076]), 0.030);
  d = smin(d, ell(a, [0.033 * o.jaw, -0.070, 0.026], [0.030, 0.026, 0.034]), 0.036);
  d = smin(d, ell(a, [0, -0.107 - o.chin, 0.062], [0.017 * o.jaw, 0.017, 0.016]), 0.056);
  d = smin(d, ell(a, [0.047, -0.044, 0.056], [0.022, 0.020, 0.020]), 0.032); // cheek
  // eye plane, softly set in
  const es = Math.exp(-(((a.x - 0.041) / 0.026) ** 2) - ((a.y + 0.016) / 0.021) ** 2) * (a.z > 0 ? 1 : 0); d += es * 0.0045;
  // nose
  d = smin(d, ell(a, [0, -0.048, 0.0965 + o.nose], [0.0065, 0.0105, 0.012]), 0.014);
  d = smin(d, ell(a, [0, -0.022, 0.087], [0.005, 0.022, 0.010]), 0.016);
  // lips
  d = smin(d, ell(a, [0, -0.085, 0.083], [0.013, 0.007, 0.008]), 0.014);
  return d;
}
function makeHeadRadius(o) {
  return dir => { let t = 0.06; for (let i = 0; i < 60; i++) { const d = headSDF({ x: dir.x * t, y: dir.y * t, z: dir.z * t }, o); t -= d * 0.7; if (Math.abs(d) < 1e-5) break; } return t; };
}

export class Character {
  constructor(def) {
    this.def = def; const b = this.body = { H: 1.62, sw: 0.145, chest: 1, waist: 1, hip: 1, bust: 0, limb: 1, headK: 1.08, male: false, skin: '#ffe2d2', faceW: 1, jaw: 1, chin: 0, nose: 0, ...def.body };
    this.group = new THREE.Group(); this.group.name = def.id;
    this.group.scale.setScalar(b.H / 1.62);
    this.headC = V(0, 1.494, 0.012); // head centre, base units
    this.hk = b.headK;
    this.hr = makeHeadRadius(b);
    this.buildBones();
    this.m = new MeshB(BONES); this.hairM = new MeshB(BONES);
    this.maps = []; // extra textured meshes
    this.head();
    def.build(this);
    this.finish();
    this.t = Math.random() * 10; this.look = null; this.gesture = 'idle'; this.gw = 0; this.talk = 0; this.mood = 'neutral'; this.blinkT = 1 + Math.random() * 3; this.walk = 0; this.lookY = 0; this.lookP = 0; this.pose = {}; this.sway = { x: 0, v: 0 }; this.lastRY = 0;
  }
  buildBones() {
    const b = this.body, s = this.sh = V(b.sw - 0.010, 1.262, -0.004), d = V(Math.sin(ARM), -Math.cos(ARM), 0);
    const j = {}; j.root = V(0, 0, 0); j.hips = V(0, 0.865, 0); j.spine = V(0, 0.965, 0); j.chest = V(0, 1.09, 0); j.neck = V(0, 1.325, -0.006); j.head = V(0, 1.388, 0.0); j.hair1 = V(0, 1.45, -0.08); j.hair2 = V(0, 1.22, -0.1);
    j.shL = V(0.035, 1.285, 0); j.armL = s.clone(); j.foreL = s.clone().addScaledVector(d, 0.245); j.handL = s.clone().addScaledVector(d, 0.463); j.finL = s.clone().addScaledVector(d, 0.535); j.idxL = j.finL.clone().add(V(0, 0, 0.022));
    j.thighL = V(0.077 * b.hip, 0.845, 0); j.shinL = V(0.082 * b.hip, 0.465, 0.006); j.footL = V(0.084 * b.hip, 0.078, -0.01); j.tail1 = V(0, 0.95, -0.09); j.tail2 = V(0, 0.6, -0.12);
    for (const k of Object.keys(j)) if (k.endsWith('L')) j[k.slice(0, -1) + 'R'] = V(-j[k].x, j[k].y, j[k].z);
    this.j = j; this.b = {};
    const list = BONES.map(n => { const bo = new THREE.Bone(); bo.name = n; this.b[n] = bo; return bo; });
    for (const n of BONES) { const p = PARENT[n]; if (p) { this.b[p].add(this.b[n]); this.b[n].position.copy(j[n]).sub(j[p]); } }
    this.group.add(this.b.root); this.skel = new THREE.Skeleton(list); this.group.updateMatrixWorld(true); this.skel.calculateInverses = this.skel.calculateInverses;
  }
  // ---- head ----
  hp(p) { return V(this.headC.x + p.x * this.hk, 1.388 + (this.headC.y - 1.388 + p.y) * this.hk, this.headC.z + p.z * this.hk); }
  headDir(az, el) { return V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); }
  // point over the skull: azimuth (0 front, + = character left), elevation, offset (metres). Local head units.
  sk(az, el, off = 0) { const d = this.headDir(az, el); return d.multiplyScalar(this.hr(d) + off); }
  head() {
    const b = this.body, R = 64, C = 96, self = this;
    this.faceM = new MeshB(BONES);
    this.faceM.grid(R, C, (r, c) => { const el = Math.PI / 2 - r / (R - 1) * Math.PI, az = c / C * Math.PI * 2; const e2 = clamp(el, -1.5705, 1.5705); return self.hp(self.sk(az, e2)); },
      { closed: true, center: () => self.hp(V(0, 0, 0)), kind: KIND.skin, color: b.skin, w: { head: 1 } });
    // ears
    for (const s of [-1, 1]) {
      const c = V(s * 0.093, -0.020, -0.008);
      this.m.grid(10, 18, (r, k) => { const a = k / 18 * Math.PI * 2, q = r / 9, ry = 0.031 * (1 - 0.12 * Math.sin(a)), rz = 0.019; const bowl = q < 0.55 ? -0.004 * (1 - q / 0.55) : 0.006 * Math.sin((q - 0.55) / 0.45 * Math.PI); const sc = Math.max(0.02, q); return self.hp(V(c.x + s * (bowl + 0.004 + Math.max(0, -Math.cos(a)) * 0.008 * q), c.y + Math.sin(a) * ry * sc, c.z + Math.cos(a) * rz * sc - 0.006 * Math.sin(a) * sc)); }, { closed: true, flip: s < 0, kind: KIND.skin, color: (v) => v < 0.5 ? this.shadeSkin : b.skin, w: { head: 1 } });
      this.m.tube([{ p: self.hp(V(s * 0.078, -0.02, -0.006)).toArray(), rx: 0.022, rz: 0.015, w: { head: 1 } }, { p: self.hp(V(s * 0.099, -0.02, -0.013)).toArray(), rx: 0.028, rz: 0.017, w: { head: 1 } }], { ref: [0, 1, 0], kind: KIND.skin, color: b.skin, sub: 2, capLen: 0.2 });
    }
    // neck
    const n = b.male ? 1.18 : 1;
    this.m.tube([{ p: [0, 1.270, -0.012], rx: 0.062 * n, rz: 0.054 * n, w: { chest: 1 } }, { p: [0, 1.315, -0.010], rx: 0.043 * n, rz: 0.042 * n, w: { chest: 0.4, neck: 0.6 } }, { p: [0, 1.350, -0.004], rx: 0.038 * n, rz: 0.040 * n, w: { neck: 1 } }, { p: [0, 1.385, 0.0], rx: 0.038 * n, rz: 0.041 * n, w: { neck: 0.4, head: 0.6 } }, { p: [0, 1.43, 0.002], rx: 0.042 * n, rz: 0.044 * n, w: { head: 1 } }], { flat: true, kind: KIND.skin, color: (v) => v > 0.40 ? this.shadeSkin2 : b.skin, seg: 24, sub: 6 });
  }
  get shadeSkin() { return this._ss ||= '#' + new THREE.Color(this.body.skin).multiply(new THREE.Color('#e6a79c')).getHexString(); }
  get shadeSkin2() { return this._s2 ||= '#' + new THREE.Color(this.body.skin).lerp(new THREE.Color('#dd9a92'), 0.42).getHexString(); }
  // ---- torso measurement ----
  torso(y) {
    const b = this.body, ys = [0.76, 0.82, 0.88, 0.94, 1.0, 1.06, 1.12, 1.18, 1.24, 1.285, 1.315, 1.335];
    const M = b.male, w = M ? [.118, .128, .126, .120, .118, .124, .136, .146, .148, .125, .075, .052] : [.130, .140, .131, .113, .104, .110, .120, .126, .124, .104, .062, .046];
    const zf = M ? [.085, .088, .088, .086, .084, .088, .098, .104, .095, .070, .052, .046] : [.085, .090, .086, .078, .073, .078, .084, .088, .080, .060, .046, .042];
    const zb = M ? [.100, .104, .092, .080, .076, .084, .094, .098, .092, .074, .054, .046] : [.102, .110, .092, .074, .068, .074, .082, .084, .080, .066, .050, .042];
    const t = clamp((y - ys[0]) / (ys[ys.length - 1] - ys[0])); let i = 0; while (i < ys.length - 2 && y > ys[i + 1]) i++;
    const f = (i + clamp((y - ys[i]) / (ys[i + 1] - ys[i]))) / (ys.length - 1);
    const kW = y < 0.92 ? b.hip : y < 1.06 ? lerp(b.waist, b.chest, sst(1.0, 1.1, y)) : b.chest; const kk = y < 1.0 ? lerp(b.hip, b.waist, sst(0.86, 0.97, y)) : kW;
    const sw = y > 1.1 ? lerp(1, b.sw / (M ? 0.172 : 0.145), 0.5 * sst(1.1, 1.22, y)) : 1;
    return { rx: catmull(w, f) * kk * sw, zf: catmull(zf, f) * kk, zb: catmull(zb, f) * kk, z: -0.004 - 0.006 * sst(1.15, 1.3, y) + 0.008 * Math.exp(-(((y - 0.97) / 0.07) ** 2)) };
  }
  bustOff(y, a) { const b = this.body; if (!b.bust) return 0; let o = 0; for (const s of [-1, 1]) { const ca = Math.PI / 2 - s * 0.56; let da = Math.abs(a - ca); o += Math.exp(-((da / 0.42) ** 2) - ((y - 1.165) / (y < 1.165 ? 0.044 : 0.066)) ** 2); } return o * 0.036 * b.bust; }
  // point on torso: angle (π/2 = front), offset
  tp(y, a, off = 0) { const t = this.torso(y), s = Math.sin(a), c = Math.cos(a), o = off + (s > 0 ? this.bustOff(y, a) : 0); return V(c * (t.rx + o), y, t.z + s * ((s > 0 ? t.zf : t.zb) + o)); }
  tn(y, a) { const e = 0.004, A = this.tp(y, a + 0.02).sub(this.tp(y, a - 0.02)), B = this.tp(y + e, a).sub(this.tp(y - e, a)); const n = A.cross(B).normalize(); const r = V(Math.cos(a), 0, Math.sin(a)); return n.dot(r) < 0 ? n.negate() : n; }
  tw(y, P) { // torso weights
    if (y < 0.90) { const k = sst(0.90, 0.76, y) * 0.55; const L = P ? sst(-0.05, 0.05, P.x) : 0.5; return { hips: 1 - k, thighL: k * L, thighR: k * (1 - L) }; }
    if (y < 1.0) { const t = sst(0.90, 1.0, y); return { hips: 1 - t, spine: t }; }
    const t = sst(1.0, 1.13, y); return { spine: 1 - t, chest: t };
  }
  // cloth shell over torso. off(y,a) metres.
  shell(y0, y1, off, o = {}) {
    const rows = o.rows ?? 30, seg = o.seg ?? 48, arc = o.arc, cols = arc ? seg + 1 : seg, f = typeof off === 'function' ? off : () => off, m = o.mesh || this.m;
    const P = (v, u) => { const y = lerp(y0, y1, v), a0 = arc ? (typeof arc[0] === 'function' ? arc[0](y) : arc[0]) : 0, a1 = arc ? (typeof arc[1] === 'function' ? arc[1](y) : arc[1]) : Math.PI * 2; const a = lerp(a0, a1, u); return this.tp(y, a, f(y, a, v, u)); };
    return m.grid(rows, cols, (r, c) => P(r / (rows - 1), arc ? c / seg : c / seg), { closed: !arc, center: r => V(0, lerp(y0, y1, r / (rows - 1)), 0), w: (v, u, q) => this.tw(q.y, q), ...o });
  }
  // skirt / coat tail: from waist ring down with flare. shape(v,a)->{rx,zf,zb} multipliers handled through flare + pleat
  skirt(y0, y1, o) {
    const rows = o.rows ?? 22, seg = o.seg ?? 72, arc = o.arc, cols = arc ? seg + 1 : seg, m = o.mesh || this.m, hipY = 0.82;
    const base = y => { const t = this.torso(Math.max(y, hipY)); return t; };
    return m.grid(rows, cols, (r, c) => {
      const v = r / (rows - 1), y = lerp(y0, y1, v), u = c / seg, a0 = arc ? (typeof arc[0] === 'function' ? arc[0](v) : arc[0]) : 0, a1 = arc ? (typeof arc[1] === 'function' ? arc[1](v) : arc[1]) : Math.PI * 2, a = lerp(a0, a1, u);
      const t = base(y), fl = (o.off ?? 0.006) + (o.flare ?? 0.1) * Math.pow(v, o.pow ?? 1.1) + (o.pleat ? o.pleat(a, v) : 0), s = Math.sin(a), co = Math.cos(a);
      return V(co * (t.rx + fl * (o.side ?? 1)), y + (o.hem ? o.hem(a, v) : 0), t.z + s * ((s > 0 ? t.zf : t.zb) + fl) + (o.zo ? o.zo(v, a) : 0));
    }, { closed: !arc, center: r => V(0, lerp(y0, y1, r / (rows - 1)), 0), w: (v, u, q) => { const k = sst(y0, y0 - 0.45, q.y) * (o.follow ?? 0.6), L = sst(-0.09, 0.09, q.x), kn = sst(0.5, 0.2, q.y) * (o.knee ?? 0.25); if (o.tail) { const b = sst(0.02, -0.06, q.z); return { hips: (1 - k) + k * 0.0, thighL: k * L * (1 - b * 0.8), thighR: k * (1 - L) * (1 - b * 0.8), tail1: k * b * 0.8 }; } return { hips: 1 - k, thighL: k * L * (1 - kn), thighR: k * (1 - L) * (1 - kn), shinL: k * L * kn, shinR: k * (1 - L) * kn }; }, ...o });
  }
  // ribbon laid on torso through [y,a] points; width along surface, thickness out
  strip(pts, width, o = {}) {
    const n = o.n ?? 20, P = [], N = []; const f = t => { const y = catmull(pts.map(p => p[0]), t), a = catmull(pts.map(p => p[1]), t), of = catmull(pts.map(p => p[2] ?? o.off ?? 0.01), t); return [y, a, of]; };
    for (let i = 0; i < n; i++) { const [y, a, of] = f(i / (n - 1)); P.push(this.tp(y, a, of)); N.push(this.tn(y, a)); }
    return this.ribbon(P, N, width, o);
  }
  ribbon(P, N, width, o = {}) {
    const n = P.length, th = o.th ?? 0.004, W = typeof width === 'function' ? width : () => width, prof = [[-1, 0], [-0.94, 1], [0, 1.15], [0.94, 1], [1, 0], [0, -0.4]];
    return (o.mesh || this.m).grid(n, prof.length, (r, c) => { const t = V().subVectors(P[Math.min(n - 1, r + 1)], P[Math.max(0, r - 1)]).normalize(), x = V().crossVectors(t, N[r]).normalize(); return P[r].clone().addScaledVector(x, prof[c][0] * W(r / (n - 1)) * 0.5).addScaledVector(N[r], prof[c][1] * th); }, { closed: true, center: r => P[r].clone().addScaledVector(N[r], th * 0.3), w: (v, u, q) => this.tw(q.y, q), ...o });
  }
  // flat panel on torso (lapels, collars, pockets): corners functions (u,v)->[y,a,off]
  panel(fn, o = {}) {
    const R = o.rows ?? 12, C = o.cols ?? 10, th = o.th ?? 0.005;
    const edge = (u, v) => Math.min(1, Math.min(u, 1 - u, v, 1 - v) / 0.02);
    (o.mesh || this.m).grid(R + 2, C + 2, (r, c) => { const v = clamp((r - 1) / (R - 1)), u = clamp((c - 1) / (C - 1)); const ed = (r === 0 || c === 0 || r === R + 1 || c === C + 1); const q = fn(u, v); return this.tp(q[0], q[1], (q[2] ?? 0.012) + (ed ? -th : 0)); }, { center: () => V(0, 1.1, 0), w: (v, u, q) => this.tw(q.y, q), ...o });
  }
  button(y, a, off, r, color, kind = KIND.metal) { const p = this.tp(y, a, off), n = this.tn(y, a), q = p.clone().addScaledVector(n, 0.004); this.m.tube([{ p: p.toArray(), r, w: this.tw(y, p) }, { p: q.toArray(), r, w: this.tw(y, p) }], { sub: 1, seg: 12, color, kind, ref: [0, 1, 0], capLen: 0.4 }); }
  // ---- limbs ----
  armPt(s, t, z = 0, out = 0) { const d = V(Math.sin(ARM), -Math.cos(ARM), 0), p = this.sh.clone().addScaledVector(d, t).add(V(Math.cos(ARM) * out, Math.sin(ARM) * out, z)); p.x *= s; return p; }
  armTube(s, o) { // from shoulder slope to t=end
    const S = s > 0 ? 'L' : 'R', k = this.body.limb * (this.body.male ? 1.16 : 1), w = this.body.sw; const r0 = o.r || [0.046, 0.045, 0.040, 0.036, 0.034, 0.029, 0.0245]; const off = o.off ?? 0, end = o.end ?? 0.463;
    const ring = (t, r, wt) => ({ p: this.armPt(s, t).toArray(), rx: r * k + off + (o.flare ? o.flare(t) : 0), rz: r * k * 1.02 + off + (o.flare ? o.flare(t) : 0), w: wt });
    const all = [
      { p: [s * (w - 0.085), 1.268, -0.006], rx: 0.030 * k + off * 0.7, rz: 0.050 * k + off * 0.7, w: { chest: 1 } },
      { p: [s * (w - 0.040), 1.262, -0.005], rx: 0.040 * k + off * 0.8, rz: 0.052 * k + off * 0.8, w: { chest: 0.55, ['arm' + S]: 0.45 } },
      ring(0.015, r0[0], { chest: 0.15, ['arm' + S]: 0.85 }), ring(0.07, r0[1], { ['arm' + S]: 1 }), ring(0.15, r0[2], { ['arm' + S]: 1 }),
      ring(0.215, r0[3], { ['arm' + S]: 0.82, ['fore' + S]: 0.18 }), ring(0.262, r0[3] * 0.99, { ['arm' + S]: 0.25, ['fore' + S]: 0.75 }), ring(0.31, r0[4], { ['fore' + S]: 1 }), ring(0.39, r0[5], { ['fore' + S]: 1 }), ring(0.463, r0[6], { ['fore' + S]: 0.75, ['hand' + S]: 0.25 })];
    // cut at end
    const ts = [-1, -0.5, 0.015, 0.07, 0.15, 0.215, 0.262, 0.31, 0.39, 0.463]; const list = all.filter((_, i) => ts[i] <= end + 1e-4 && ts[i] >= (o.start ?? -2));
    if (end < 0.46 && !ts.includes(end)) list.push(ring(end, catmull([r0[0], r0[1], r0[2], r0[3], r0[4], r0[5], r0[6]], end / 0.463), end < 0.23 ? { ['arm' + S]: 1 } : { ['fore' + S]: 1 }));
    (o.mesh || this.m).tube(list, { seg: 20, sub: 5, ref: [s * Math.cos(ARM), Math.sin(ARM), 0], ...o });
  }
  hand(s, o = {}) {
    const S = s > 0 ? 'L' : 'R', col = o.color || this.body.skin, kind = o.kind ?? KIND.skin, k = this.body.male ? 1.12 : 1, m = this.m, H = 'hand' + S, off = o.off || 0;
    const P = (t, z, out = 0) => this.armPt(s, t, z, out).toArray(), ref = [0, 0, 1];
    m.tube([{ p: P(0.452, 0), rx: 0.0225 * k + off, rz: 0.0175 * k + off, w: { [H]: 0.5, ['fore' + S]: 0.5 } }, { p: P(0.478, 0.001), rx: 0.027 * k + off, rz: 0.0155 * k + off, w: { [H]: 1 } }, { p: P(0.51, 0.001), rx: 0.034 * k + off, rz: 0.0145 * k + off, w: { [H]: 1 } }, { p: P(0.540, 0.001), rx: 0.033 * k + off, rz: 0.0125 * k + off, w: { [H]: 1 } }], { ref, color: col, kind, seg: 16, sub: 4, capLen: 0.7 });
    const L = [0.056, 0.062, 0.057, 0.046];
    for (let f = 0; f < 4; f++) {
      const z = (0.0245 - f * 0.0163) * k, B = f === 0 ? 'idx' + S : 'fin' + S, l = L[f] * k, r = (f === 3 ? 0.0068 : 0.0078) * k + off * 0.6, sp = (1.5 - f) * 0.004, cv = f === 0 ? 0.6 : 1;
      m.tube([{ p: P(0.528, z * 0.97), r: r * 1.08, w: { [H]: 0.7, [B]: 0.3 } }, { p: P(0.545, z), r, w: { [B]: 0.9, [H]: 0.1 } }, { p: P(0.545 + l * 0.42, z + sp * 0.5, -0.0035 * cv), r: r * 1.0, w: { [B]: 1 } }, { p: P(0.545 + l * 0.75, z + sp * 0.8, -0.010 * cv), r: r * 0.9, w: { [B]: 1 } }, { p: P(0.545 + l, z + sp, -0.019 * cv), r: r * 0.66, w: { [B]: 1 } }], { ref, color: col, kind, seg: 10, sub: 3, capLen: 0.9 });
    }
    m.tube([{ p: P(0.472, 0.014 * k, -0.002), r: 0.0125 * k + off, w: { [H]: 1 } }, { p: P(0.500, 0.032 * k, -0.007), r: 0.0115 * k + off, w: { [H]: 1 } }, { p: P(0.526, 0.043 * k, -0.013), r: 0.0092 * k + off, w: { [H]: 1 } }, { p: P(0.551, 0.047 * k, -0.018), r: 0.0066 * k + off, w: { [H]: 1 } }], { ref: [1, 0, 0], color: col, kind, seg: 10, sub: 3, capLen: 0.9 });
    if (o.cuff) m.tube([{ p: P(0.442, 0), r: 0.026 * k + off + 0.003, w: { ['fore' + S]: 1 } }, { p: P(0.462, 0), r: 0.027 * k + off + 0.004, w: { ['fore' + S]: 0.7, [H]: 0.3 } }], { ref, color: o.cuff, seg: 18, sub: 2, capStart: true, capLen: 0.15 });
  }
  legTube(s, o) {
    const S = s > 0 ? 'L' : 'R', k = this.body.limb * (this.body.male ? 1.1 : 1), j = this.j, off = o.off ?? 0, h = this.body.hip;
    const x = y => s * lerp(0.084, 0.077, sst(0.08, 0.85, y)) * h; const prof = o.prof || [[0.86, .088, -0.006], [0.78, .085, 0.0], [0.68, .076, .004], [0.58, .066, .005], [0.50, .056, .006], [0.455, .051, .007], [0.40, .049, .0], [0.33, .052, -0.010], [0.24, .045, -0.014], [0.15, .034, -0.012], [0.09, .030, -0.010]];
    const y0 = o.y0 ?? 0.86, y1 = o.y1 ?? 0.09; const ring = y => { const ys = prof.map(p => p[0]); let i = 0; while (i < prof.length - 2 && y < ys[i + 1]) i++; const t = clamp((ys[i] - y) / (ys[i] - ys[i + 1])); return { r: lerp(prof[i][1], prof[i + 1][1], t), z: lerp(prof[i][2], prof[i + 1][2], t) }; };
    const list = []; const n = o.n ?? 12; for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n), q = ring(y); const T = sst(0.90, 0.74, y), K = sst(0.51, 0.41, y), F = sst(0.13, 0.06, y); const r = q.r * k + off + (o.flare ? o.flare(y) : 0); list.push({ p: [x(y), y, q.z], rx: r * (y > 0.7 ? 0.94 : 0.96), rz: r, w: { hips: (1 - T) * 0.9, ['thigh' + S]: (T) * (1 - K) + (1 - T) * 0.1, ['shin' + S]: T * K * (1 - F), ['foot' + S]: T * K * F } }); }
    (o.mesh || this.m).tube(list, { flat: true, seg: 22, sub: 3, capEnd: o.capEnd ?? false, ...o });
  }
  shoe(s, o = {}) {
    const S = s > 0 ? 'L' : 'R', k = this.body.male ? 1.13 : 1, x = s * 0.086 * this.body.hip, w = { ['foot' + S]: 1 }, m = this.m, ky = o.heel || 0;
    const c = o.color || '#2b2430', kind = o.kind ?? KIND.leather;
    m.tube([{ p: [x, 0.048 + ky, -0.062 * k], rx: 0.024, rz: 0.038, w }, { p: [x, 0.052 + ky, -0.035 * k], rx: 0.034 * k, rz: 0.046, w }, { p: [x, 0.054 + ky * 0.9, 0.005], rx: 0.036 * k, rz: 0.048, w }, { p: [x + s * 0.003, 0.043 + ky * 0.5, 0.05 * k], rx: 0.038 * k, rz: 0.036, w }, { p: [x + s * 0.005, 0.031, 0.095 * k], rx: 0.041 * k, rz: 0.026, w }, { p: [x + s * 0.004, 0.026, 0.128 * k], rx: 0.033 * k, rz: 0.020, w }, { p: [x + s * 0.002, 0.023, 0.147 * k], rx: 0.016 * k, rz: 0.013, w }], { ref: [1, 0, 0], color: c, kind, seg: 20, sub: 4, capStart: true, capLen: 0.7, zdir: [0, 1, 0] });
    // sole
    m.tube([{ p: [x, 0.010, -0.072 * k], rx: 0.026, rz: 0.011, w }, { p: [x, 0.010, -0.03 * k], rx: 0.036 * k, rz: 0.012, w }, { p: [x, 0.010, 0.03], rx: 0.036 * k, rz: 0.011, w }, { p: [x + s * 0.005, 0.010, 0.095 * k], rx: 0.044 * k, rz: 0.011, w }, { p: [x + s * 0.003, 0.010, 0.145 * k], rx: 0.026 * k, rz: 0.010, w }], { ref: [1, 0, 0], color: o.sole || '#191418', seg: 18, sub: 4, capStart: true, capLen: 1, zdir: [0, 1, 0], sq: 0.8 });
    if (o.boot) m.tube([{ p: [x, 0.075, -0.012], r: 0.044 * k, w }, { p: [x, 0.13, -0.013], r: 0.043 * k, w: { ['foot' + S]: 0.5, ['shin' + S]: 0.5 } }, { p: [x, o.boot * 0.55 + 0.05, -0.014], r: 0.052 * k, w: { ['shin' + S]: 1 } }, { p: [x, o.boot, -0.010], r: 0.060 * k, w: { ['shin' + S]: 1 } }], { flat: true, color: c, kind, seg: 24, sub: 5, capEnd: false });
    if (o.boot) { m.tube([{ p: [x, o.boot - 0.018, -0.010], r: 0.0612 * k, w: { ['shin' + S]: 1 } }, { p: [x, o.boot + 0.004, -0.010], r: 0.063 * k, w: { ['shin' + S]: 1 } }], { flat: true, color: o.trim || c, kind, seg: 24, sub: 2, capEnd: false }); }
    if (o.laces) for (let i = 0; i < 4; i++) m.tube([{ p: [x - 0.018, 0.098 - i * 0.012 + ky, 0.022 + i * 0.017], r: 0.0034, w }, { p: [x, 0.104 - i * 0.012 + ky, 0.024 + i * 0.017], r: 0.0034, w }, { p: [x + 0.018, 0.098 - i * 0.012 + ky, 0.022 + i * 0.017], r: 0.0034, w }], { ref: [0, 1, 0], color: o.laces, seg: 6, sub: 2 });
  }
  // ---- hair ----
  cap(color, hairline, off = 0.010, o = {}) {
    const R = 44, C = 84;
    this.hairM.grid(R, C, (r, c) => { const el = Math.PI / 2 - r / (R - 1) * 2.5, az = c / C * Math.PI * 2; const e2 = clamp(el, -1.5, 1.57), az2 = az > Math.PI ? az - Math.PI * 2 : az; const hl = hairline(Math.abs(az2)); const e3 = Math.max(e2, hl); const k = clamp((e3 - hl) / 0.25); return this.hp(this.sk(az2, e3, lerp(0.001, off + (o.vol ? o.vol(az2, e3) : 0), Math.sqrt(k)))); },
      { closed: true, center: () => this.hp(V(0, 0, 0)), kind: KIND.hair, color, w: { head: 1 }, uv: (v, u) => [u * 26, v] });
  }
  // control: list of [az, el, off] (skull) or Vector3 in head-local metres
  L(ctrl, width, thick, o = {}) {
    const pts = ctrl.map(c => c.isVector3 ? this.hp(c) : this.hp(this.sk(c[0], c[1], c[2] ?? 0.012))), hc = this.hp(V(0, 0, 0));
    this.hairM.lock(pts, width * this.hk, thick * this.hk, { out: (p) => { const d = V(p.x, 0, p.z - hc.z).normalize().multiplyScalar(0.10); return p.y < hc.y - 0.02 ? V(p.x, 0, p.z - hc.z).normalize() : V().subVectors(p, hc).normalize(); }, w: { head: 1 }, color: this.def.hair, ...o });
  }
  // ---- assembly ----
  texMesh(tex, o = {}) { const m = new MeshB(BONES); this.maps.push({ m, tex, o }); return m; }
  finish() {
    const bind = (geo, mat, cast = true) => { const s = new THREE.SkinnedMesh(geo, mat); s.frustumCulled = false; s.castShadow = cast; s.layers.enable(1); this.group.add(s); s.bind(this.skel, new THREE.Matrix4()); return s; };
    this.skel.bones.forEach(b => b.updateMatrixWorld(true));
    // inverses in base units (group scale must not enter)
    const keep = this.group.scale.clone(); this.group.scale.setScalar(1); this.group.updateMatrixWorld(true); this.skel.calculateInverses();
    this.mats = [];
    const add = (mb, mat, ow, cast = true) => { const g = mb.geometry(); this.mats.push(mat); bind(g, mat, cast); if (ow) bind(g, outlineMaterial(ow, mb === this.faceM ? 0.12 : 0.16), false); this.tris = (this.tris || 0) + mb.i.length / 3; };
    // anime normal transfer: hair near the head shades like one smooth volume
    { const H = this.hairM, c = this.hp(V(0, 0.015, -0.01)); for (let i = 0; i < H.p.length / 3; i++) { const p = V(H.p[i * 3], H.p[i * 3 + 1], H.p[i * 3 + 2]), d = p.clone().sub(c), k = clamp(1.25 - d.length() / (0.20 * this.hk)) * 0.78; const n = V(H.n[i * 3], H.n[i * 3 + 1], H.n[i * 3 + 2]).lerp(d.normalize(), k).normalize(); H.n[i * 3] = n.x; H.n[i * 3 + 1] = n.y; H.n[i * 3 + 2] = n.z; } }
    add(this.m, toonMaterial(), 1.5); add(this.hairM, toonMaterial(), 1.5);
    for (const t of this.maps) add(t.m, toonMaterial({ map: t.tex }), 1.5);
    this.face = new Face(this.def.face);
    // planar UV for the face
    const fm = this.faceM; for (let i = 0; i < fm.uv.length / 2; i++) { const x = (fm.p[i * 3] - this.headC.x) / this.hk, y = (fm.p[i * 3 + 1] - 1.388) / this.hk - (this.headC.y - 1.388); fm.uv[i * 2] = (x - FACE.x0) / FACE.size; fm.uv[i * 2 + 1] = (y - FACE.y0) / FACE.size; }
    const zc = this.headC.z; const fmat = toonMaterial({ map: this.face.tex, face: true }); add(fm, fmat, 1.2);
    // the group matrix is applied through bones; bindMode attached uses the mesh's own matrix
    this.group.scale.copy(keep); this.group.updateMatrixWorld(true);
  }
  flash(v) { for (const m of this.mats) m.uniforms.uFlash.value = v; }
  // ---- living layer ----
  setMood(m) { this.mood = m; }
  update(dt, ctx = {}) {
    this.t += dt; const t = this.t, b = this.b, M = this.body.male, R = {};
    const want = (bone, x = 0, y = 0, z = 0) => { R[bone] = [x, y, z]; };
    const br = Math.sin(t * 1.7), sw = Math.sin(t * 0.6);
    const g = this.walk > 0.05 ? 'walk' : this.gesture;
    const down = ARM - (this.def.armRest ?? 0.17); // bring arms closer to the body
    want('hips', 0, 0.03 * sw, 0.012 * sw); want('spine', 0.012 * br, 0, -0.012 * sw); want('chest', 0.014 * br, -0.02 * sw, -0.008 * sw);
    const A = { armL: [0.04 + 0.015 * br, 0, -down], foreL: [-0.16, 0, 0], armR: [0.04 + 0.015 * br, 0, down], foreR: [-0.16, 0, 0], handL: [0, 0, -0.05], handR: [0, 0, 0.05], finL: [0, 0, -0.25], finR: [0, 0, 0.25], idxL: [0, 0, -0.12], idxR: [0, 0, 0.12] };
    const s2 = Math.sin(t * 2.6), s3 = Math.sin(t * 1.9 + 1);
    const G = {
      idle: {},
      talk: { armR: [-0.35 + 0.10 * s3, -0.2, down - 0.06], foreR: [-1.15 + 0.22 * s2, 0.35, 0.25], handR: [0.1 * s2, -0.5, 0.2], finR: [0, 0, 0.35] },
      talk2: { armR: [-0.32 + 0.06 * s3, 0, down - 0.08], foreR: [-1.0 + 0.16 * s2, 0.3, 0.2], armL: [-0.32 - 0.06 * s3, 0, -down + 0.08], foreL: [-1.0 - 0.16 * s2, -0.3, -0.2], handL: [0, 0.4, -0.2], handR: [0, -0.4, 0.2] },
      think: { armR: [-0.62, 0.1, down + 0.06], foreR: [-2.16, 0.0, -0.12], handR: [-0.2, -0.3, 0.1], finR: [0, 0, 1.2], armL: [-0.42, 0, -down - 0.10], foreL: [-1.32, 0.75, 0.2], head: [0.10, 0, 0.06] },
      cross: { armR: [-0.52, 0, down + 0.10], foreR: [-1.34, -1.05, 0.0], armL: [-0.46, 0, -down - 0.10], foreL: [-1.40, 1.05, 0.0], chest: [-0.03 + 0.012 * br, 0, 0] },
      hips: { armR: [0.25, 0.0, -0.36], foreR: [-0.5, 0.0, 1.35], handR: [0, 0, 0.5], chest: [-0.02, 0.05, 0.02], hips: [0, 0.05, 0.05] },
      clasp: { armR: [-0.20, 0, down + 0.02], foreR: [-0.98, -0.62, 0], armL: [-0.20, 0, -down - 0.02], foreL: [-0.98, 0.62, 0], handR: [0, 0, 0.2], handL: [0, 0, -0.2], head: [0.06, 0, 0] },
      point: { armR: [-1.42, 0.10, down - 0.08], foreR: [-0.10, 0, 0], handR: [0, 0, 0], finR: [0, 0, 1.75], idxR: [0, 0, 0.0], armL: [0.2, 0, -down], chest: [0.02, 0.30, 0], hips: [0, 0.12, 0], spine: [0.06, 0.1, 0] },
      note: { armR: [-0.45, 0, down], foreR: [-1.35, -0.45 + 0.02 * s2, 0.0], armL: [-0.45, 0, -down], foreL: [-1.30, 0.45, 0], head: [0.14, 0, 0] },
      slump: { armR: [-0.05, 0, down - 0.04], armL: [-0.05, 0, -down + 0.04], spine: [0.16, 0, 0], chest: [0.16, 0, 0], head: [0.36, 0, 0] },
      shock: { armR: [-0.7, 0, down - 0.3], foreR: [-1.2, 0.4, 0.4], armL: [-0.7, 0, -down + 0.3], foreL: [-1.2, -0.4, -0.4], spine: [-0.10, 0, 0], chest: [-0.06, 0, 0] },
      nervous: { armL: [-0.4, 0, -down - 0.12], foreL: [-1.6, 1.2, 0], armR: [-0.15, 0, down], foreR: [-0.5, 0, 0], head: [0.08, 0.10 * s3, 0], chest: [0.04, 0.05, 0] },
    };
    Object.assign(R, A); if (G[g]) for (const k of Object.keys(G[g])) R[k] = G[g][k];
    if (g === 'walk') {
      this.ph = (this.ph || 0) + dt * (this.walkRate || 7.4); const p = this.ph, s = Math.sin(p), k = Math.min(1, this.walk);
      R.thighL = [-0.52 * s * k, 0, 0]; R.thighR = [0.52 * s * k, 0, 0]; R.shinL = [(0.18 + 0.75 * Math.max(0, Math.cos(p))) * k, 0, 0]; R.shinR = [(0.18 + 0.75 * Math.max(0, -Math.cos(p))) * k, 0, 0];
      R.footL = [-0.14 * Math.cos(p) * k, 0, 0]; R.footR = [0.14 * Math.cos(p) * k, 0, 0];
      R.armL = [0.46 * s * k, 0, -down]; R.armR = [-0.46 * s * k, 0, down]; R.foreL = [-0.45 - 0.25 * Math.max(0, -s), 0, 0]; R.foreR = [-0.45 - 0.25 * Math.max(0, s), 0, 0];
      R.hips = [0.05, 0.10 * s, 0.03 * Math.cos(p)]; R.chest = [0.04, -0.15 * s, 0]; R.tail1 = [0.18 + 0.1 * Math.sin(p * 2), 0, 0];
      b.root.position.y = lerp(b.root.position.y, -0.018 + 0.016 * Math.abs(Math.cos(p)), 0.3);
    } else b.root.position.y = lerp(b.root.position.y, 0, 0.15);
    // gaze
    let yaw = 0, pit = 0;
    if (this.look) { const hp = this.headWorld(_v), d = _v2.copy(this.look).sub(hp); const q = this.group.rotation.y; const wy = Math.atan2(d.x, d.z) - q; yaw = Math.atan2(Math.sin(wy), Math.cos(wy)); if (Math.abs(yaw) > 1.9) yaw *= 0.2; yaw = clamp(yaw, -1.05, 1.05); pit = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.4, 0.4); }
    this.lookY = lerp(this.lookY, yaw, 1 - Math.exp(-dt * 5)); this.lookP = lerp(this.lookP, pit, 1 - Math.exp(-dt * 5));
    const ho = R.head || [0, 0, 0], nod = this.talk > 0 ? 0.035 * Math.sin(t * 5.1) + 0.03 * Math.sin(t * 2.3) : 0;
    R.neck = [this.lookP * 0.35 + ho[0] * 0.4, this.lookY * 0.36 + ho[1] * 0.4, 0]; R.head = [this.lookP * 0.55 + ho[0] * 0.6 + nod + 0.012 * br, this.lookY * 0.52 + ho[1], ho[2] + (this.talk > 0 ? 0.03 * Math.sin(t * 1.7) : 0.015 * sw)];
    // sway: hair and tails follow turning with a spring
    const ry = this.group.rotation.y + this.lookY * 0.6, dr = Math.atan2(Math.sin(ry - this.lastRY), Math.cos(ry - this.lastRY)); this.lastRY = ry;
    const S = this.sway; S.v += (-S.x * 60 - S.v * 7) * dt - dr * 1.6; S.x = clamp(S.x + S.v * dt, -0.6, 0.6);
    R.hair1 = [0.02 * Math.sin(t * 1.3) + (g === 'walk' ? 0.10 + 0.04 * Math.sin(this.ph * 2) : 0) - this.lookP * 0.5, S.x * 0.6, S.x * 0.35 + 0.015 * Math.sin(t * 1.1)]; R.hair2 = [0.03 * Math.sin(t * 1.3 - 0.8) + (g === 'walk' ? 0.10 : 0), S.x * 0.5, S.x * 0.5 + 0.02 * Math.sin(t * 1.1 - 0.8)];
    R.tail1 ||= [0.015 * Math.sin(t * 1.2), 0, S.x * 0.3];
    const kf = 1 - Math.exp(-dt * (g === 'walk' ? 16 : g === 'point' || g === 'shock' ? 13 : 6.5));
    for (const n of BONES) { if (n === 'root') continue; const r = R[n] || [0, 0, 0], e = b[n].rotation; e.x = lerp(e.x, r[0], kf); e.y = lerp(e.y, r[1], kf); e.z = lerp(e.z, r[2], kf); }
    // face
    this.blinkT -= dt; if (this.blinkT < -0.16) this.blinkT = (Math.random() < 0.18 ? 0.12 : 1.8 + Math.random() * 3.4);
    const bl = this.blinkT < 0 ? (this.blinkT < -0.03 && this.blinkT > -0.11 ? 0 : 0.4) : 1;
    const moodLid = { happy: 0.92, closed: 1, smile: 0.18, smirk: 0.22, angry: 0.2, sad: 0.32, think: 0.28, resolve: 0.12, shock: 0 }[this.mood] ?? 0;
    this.blinkAmt = Math.max(1 - bl, moodLid);
    // mouth follows the typed text: every character typed moves the jaw toward a vowel/consonant shape
    this.mouthT = (this.mouthT || 0) - dt; const mt = this.mouthT > 0 ? this.mouthGoal : 0;
    this.mouthOpen = lerp(this.mouthOpen || 0, mt, 1 - Math.exp(-dt * 28));
    let mouth = null; if (this.talk > 0) { this.talk -= dt; const q = Math.floor(t * 9.5); mouth = ['a', null, 'i', 'e', null, 'a', 'o', 'e', 'i', null][(q * 7 + (q >> 2)) % 10]; }
    this.sac = (this.sac ?? 0) - dt; if (this.sac < 0) { this.sac = 0.8 + Math.random() * 2; this.sx = Math.random() < 0.6 ? 0 : (Math.random() - 0.5) * 0.5; }
    const lead = clamp((yaw - this.lookY) * 1.2, -0.7, 0.7);
    this.face.set({ expr: this.mood, blink: bl, mouth, gx: Math.round((this.sx + lead) * 5) / 5, gy: 0 });
  }
  typeTick(ch) { this.mouthT = 0.09; this.mouthGoal = /[aeiouAEIOU]/.test(ch) ? 0.85 + Math.random() * 0.15 : /[\s.,!?…—-]/.test(ch) ? 0.05 : 0.35 + Math.random() * 0.2; }
  headWorld(o = V()) { return this.b.head.getWorldPosition(o).add(_up.set(0, 0.095 * this.group.scale.y, 0)); }
}
const _v = V(), _v2 = V(), _up = V();
export { BONES, V, lerp, clamp, sst, KIND, catmull, catmullV };
