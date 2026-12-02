// Procedural modelling kit: everything is a smooth grid with skin weights, colours and material kinds.
import * as THREE from 'three';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const KIND = { cloth: 0, skin: 1, hair: 2, metal: 3, leather: 4 };
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function catmull(arr, t) { // arr of numbers, t 0..1
  const n = arr.length - 1, f = clamp(t) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
  return cr(arr[Math.max(0, i - 1)], arr[i], arr[i + 1], arr[Math.min(n, i + 2)], u);
}
export const catmullV = (pts, t) => V(catmull(pts.map(p => p.x), t), catmull(pts.map(p => p.y), t), catmull(pts.map(p => p.z), t));

export class MeshB {
  constructor(bones) { this.bones = bones; this.p = []; this.n = []; this.t = []; this.uv = []; this.c = []; this.k = []; this.si = []; this.sw = []; this.i = []; this.no = []; }
  bi(name) { const i = this.bones.indexOf(name); if (i < 0) throw new Error('bone ' + name); return i; }
  // fn(r,c)->Vector3 ; o: closed, color (string | fn(v,u,P)->Color|string), kind, w (object | fn(v,u,P)->object), center fn(r) for orientation
  grid(rows, cols, fn, o = {}) {
    const closed = !!o.closed, P = [];
    for (let r = 0; r < rows; r++) { const row = []; for (let c = 0; c < cols; c++) row.push(fn(r, c)); P.push(row); }
    const at = (r, c) => P[clamp(r, 0, rows - 1)][closed ? (c + cols) % cols : clamp(c, 0, cols - 1)];
    const N = [], T = []; let orient = 0;
    const A = V(), B = V(), D = V();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      A.subVectors(at(r, c + 1), at(r, c - 1)); B.subVectors(at(r + 1, c), at(r - 1, c));
      const nn = V().crossVectors(B, A);
      if (nn.lengthSq() < 1e-16) { // pole: use neighbour ring average direction
        nn.copy(B.lengthSq() > 1e-14 ? B : V(0, 1, 0)); if (r === 0) nn.negate(); nn.userPole = true; nn.pole = true;
      }
      nn.normalize(); N.push(nn); T.push(B.clone().normalize());
      if (o.center && !nn.pole) { D.subVectors(P[r][c], o.center(r)); orient += Math.sign(D.dot(nn)); }
    }
    let flip = o.flip ? -1 : 1; if (o.center) flip = orient < 0 ? -1 : 1;
    const base = this.p.length / 3, col = new THREE.Color();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const q = P[r][c], nn = N[r * cols + c], v = rows > 1 ? r / (rows - 1) : 0, u = closed ? c / cols : (cols > 1 ? c / (cols - 1) : 0);
      const s = nn.pole ? 1 : flip;
      this.p.push(q.x, q.y, q.z); this.n.push(nn.x * s, nn.y * s, nn.z * s);
      const tt = T[r * cols + c]; this.t.push(tt.x, tt.y, tt.z);
      const uv = o.uv ? o.uv(v, u, q) : [u, v]; this.uv.push(uv[0], uv[1]);
      const cc = typeof o.color === 'function' ? o.color(v, u, q) : o.color; col.set(cc ?? '#888'); this.c.push(col.r, col.g, col.b);
      this.k.push(o.kind ?? 0);
      const w = typeof o.w === 'function' ? o.w(v, u, q) : (o.w || { [this.bones[0]]: 1 });
      const e = Object.entries(w).filter(x => x[1] > 0.001).sort((a, b) => b[1] - a[1]).slice(0, 4); let sum = e.reduce((s2, x) => s2 + x[1], 0);
      for (let k = 0; k < 4; k++) { this.si.push(e[k] ? this.bi(e[k][0]) : 0); this.sw.push(e[k] ? e[k][1] / sum : 0); }
    }
    const cmax = closed ? cols : cols - 1;
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cmax; c++) {
      const c2 = (c + 1) % cols, a = base + r * cols + c, b = base + r * cols + c2, d = base + (r + 1) * cols + c, e2 = base + (r + 1) * cols + c2;
      if (o.keep && !o.keep(r, c, P)) continue;
      if (flip > 0) this.i.push(a, d, b, b, d, e2); else this.i.push(a, b, d, b, e2, d);
    }
    return this;
  }
  // Loft along control rings {p:[x,y,z], r | rx,rz,(rzb), w:{}}.
  tube(ctrl, o = {}) {
    const sub = o.sub ?? 4, seg = o.seg ?? 16, n = (ctrl.length - 1) * sub + 1;
    const rings = [];
    const bones = [...new Set(ctrl.flatMap(c => Object.keys(c.w || {})))];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), g = k => catmull(ctrl.map(c => k(c)), t);
      const lin = k => { const f = t * (ctrl.length - 1), a = Math.min(ctrl.length - 2, Math.floor(f)); return lerp(k(ctrl[a]), k(ctrl[a + 1]), f - a); };
      const w = {}; for (const b of bones) w[b] = lin(c => c.w?.[b] || 0);
      rings.push({ p: V(g(c => c.p[0]), g(c => c.p[1]), g(c => c.p[2])), rx: Math.max(1e-4, g(c => c.rx ?? c.r)), rz: Math.max(1e-4, g(c => c.rz ?? c.r)), rb: Math.max(1e-4, g(c => c.rzb ?? c.rz ?? c.r)), w });
    }
    // frames
    const ref = o.ref ? V(...o.ref) : V(1, 0, 0);
    rings.forEach((R, i) => {
      if (o.flat) { R.X = V(1, 0, 0); R.Z = V(0, 0, 1); return; }
      const a = rings[Math.max(0, i - 1)].p, b = rings[Math.min(n - 1, i + 1)].p, t = V().subVectors(b, a).normalize();
      R.X = ref.clone().addScaledVector(t, -ref.dot(t)).normalize(); R.Z = V().crossVectors(R.X, t).normalize(); if (o.zdir ? R.Z.dot(V(...o.zdir)) < 0 : R.Z.z < -0.2) R.Z.negate();
    });
    // rounded ends
    const list = rings.map((R, i) => ({ ...R, v: i / (n - 1) }));
    const cap = (R, dir, amt) => [0.35, 0.75, 1].map(k => { const s = Math.sqrt(Math.max(0, 1 - k * k)); return { ...R, rx: Math.max(R.rx * s, 1e-5), rz: Math.max(R.rz * s, 1e-5), rb: Math.max(R.rb * s, 1e-5), p: R.p.clone().addScaledVector(dir, amt * k) }; });
    if (o.capEnd !== false && !o.arc) { const R = list[list.length - 1], d = V().subVectors(R.p, list[list.length - 2].p).normalize(); list.push(...cap(R, d, (o.capLen ?? 0.6) * Math.min(R.rx, R.rz))); }
    if (o.capStart && !o.arc) { const R = list[0], d = V().subVectors(R.p, list[1].p).normalize(); list.unshift(...cap(R, d, (o.capLen ?? 0.6) * Math.min(R.rx, R.rz)).reverse()); }
    const closed = !o.arc, cols = closed ? seg : seg + 1, a0 = o.arc ? o.arc[0] : 0, a1 = o.arc ? o.arc[1] : Math.PI * 2;
    return this.grid(list.length, cols, (r, c) => {
      const R = list[r], aa0 = typeof a0 === 'function' ? a0(R.v) : a0, aa1 = typeof a1 === 'function' ? a1(R.v) : a1;
      const a = lerp(aa0, aa1, closed ? c / cols : c / (cols - 1)), m = o.mod ? o.mod(a, R.v, R.p) : 1;
      const s = Math.sin(a), co = Math.cos(a), sq = o.sq ?? 1; // sq<1 squarer
      const ss = Math.sign(s) * Math.pow(Math.abs(s), sq), cc = Math.sign(co) * Math.pow(Math.abs(co), sq);
      return R.p.clone().addScaledVector(R.X, cc * R.rx * m).addScaledVector(R.Z, ss * (s > 0 ? R.rz : R.rb) * m);
    }, { ...o, closed, center: r => list[r].p, w: o.w || ((v, u, q) => list[Math.round(v * (list.length - 1))].w) });
  }
  // Pointed, flattened strand. pts: Vector3[], width/thick in metres, out: outward dir function at point.
  lock(pts, width, thick, o = {}) {
    const rows = o.rows ?? 14, cols = o.cols ?? 8, prof = o.prof || (t => Math.pow(Math.max(0, 1 - Math.pow(t, o.pow ?? 2.2)), 0.8) * (0.72 + 0.28 * Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5)));
    const c = [], X = [], Z = [];
    for (let r = 0; r < rows; r++) c.push(catmullV(pts, r / (rows - 1)));
    for (let r = 0; r < rows; r++) {
      const t = V().subVectors(c[Math.min(rows - 1, r + 1)], c[Math.max(0, r - 1)]).normalize();
      const out = o.out ? o.out(c[r], r / (rows - 1)) : V(c[r].x, c[r].y, c[r].z).normalize();
      const z = out.clone().addScaledVector(t, -out.dot(t)).normalize(); Z.push(z); X.push(V().crossVectors(t, z).normalize());
    }
    const twist = o.twist || 0;
    return this.grid(rows, cols, (r, k) => {
      const v = r / (rows - 1), pr = prof(v), a = k / cols * Math.PI * 2, ta = twist * v;
      const x = Math.cos(a) * width * pr, zz = (Math.sin(a) > 0 ? Math.sin(a) : Math.sin(a) * 0.6) * thick * Math.max(pr, 0.0) * (1);
      const x2 = x * Math.cos(ta) - zz * Math.sin(ta), z2 = x * Math.sin(ta) + zz * Math.cos(ta);
      return c[r].clone().addScaledVector(X[r], x2).addScaledVector(Z[r], z2);
    }, { closed: true, center: r => c[r], kind: KIND.hair, ...o });
  }
  ball(c, rx, ry, rz, o = {}) {
    const R = o.rows ?? 12, C = o.cols ?? 16, ce = V(...c);
    return this.grid(R, C, (r, k) => { const th = r / (R - 1) * Math.PI, a = k / C * Math.PI * 2, s = Math.max(Math.sin(th), 1e-4); return V(c[0] + Math.cos(a) * s * rx, c[1] + Math.cos(th) * ry, c[2] + Math.sin(a) * s * rz); }, { closed: true, center: () => ce, ...o });
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.uv, 2)); g.setAttribute('aCol', f(this.c, 3));
    g.setAttribute('aKind', f(this.k, 1)); g.setAttribute('aTan', f(this.t, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', f(this.sw, 4));
    g.setIndex(this.i); return g;
  }
}
