// Painted anime face: drawn at high resolution on a canvas and projected onto the 3D head.
import * as THREE from 'three';
export const FACE = { x0: -0.105, y0: -0.135, size: 0.21, px: 1024 };
const K = FACE.px / FACE.size;
const X = x => (x - FACE.x0) * K, Y = y => FACE.px - (y - FACE.y0) * K;

export const EXPR = {
  neutral:  { open: 1, brow: 0, browY: 0, low: 0, mouth: 'line' },
  smile:    { open: 0.92, brow: -0.05, browY: 0.002, low: 0.25, mouth: 'smile' },
  happy:    { open: 0.0, arc: 1, brow: -0.06, browY: 0.005, low: 0, mouth: 'grin' },
  smirk:    { open: 0.8, brow: 0.12, browY: 0, low: 0.2, mouth: 'smirk', skew: 1 },
  angry:    { open: 0.84, brow: 0.36, browY: -0.005, low: 0.18, mouth: 'frown' },
  worried:  { open: 0.95, brow: -0.28, browY: 0.003, low: 0, mouth: 'wavy', sweat: 1 },
  sad:      { open: 0.68, brow: -0.34, browY: 0.0, low: 0.1, mouth: 'frown' },
  shock:    { open: 1.16, brow: -0.14, browY: 0.008, low: -0.1, mouth: 'o', iris: 0.74 },
  think:    { open: 0.72, brow: 0.12, browY: -0.001, low: 0.1, mouth: 'line', gx: 0.35, gy: -0.1 },
  resolve:  { open: 0.94, brow: 0.22, browY: -0.002, low: 0.06, mouth: 'firm' },
  closed:   { open: 0, brow: -0.02, browY: 0, low: 0, mouth: 'line' },
};

export class Face {
  // d: iris [dark, mid, light], lash, brow colour, style params
  constructor(d) {
    this.d = { ew: 0.0520, eh: 0.0440, ex: 0.0415, ey: -0.022, tilt: 0.0, lashW: 1, skinShade: '#e7a79c', browT: 1, mouthY: -0.085, blush: 0.22, ...d };
    this.c = document.createElement('canvas'); this.c.width = this.c.height = FACE.px;
    this.g = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    this.key = ''; this.state = { expr: 'neutral', blink: 1, mouth: null, gx: 0, gy: 0 }; this.draw();
  }
  set(p) { Object.assign(this.state, p); const s = this.state; const key = [s.expr, s.blink.toFixed(1), s.mouth, s.gx.toFixed(1), s.gy.toFixed(1)].join(); if (key !== this.key) { this.key = key; this.draw(); } }
  draw() {
    const g = this.g, d = this.d, s = this.state, e = EXPR[s.expr] || EXPR.neutral;
    g.clearRect(0, 0, FACE.px, FACE.px); g.lineCap = g.lineJoin = 'round';
    // soft bang shadow on the forehead
    if (d.bangShadow !== false) {
      g.fillStyle = d.skinShade; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(X(-0.1), Y(0.08));
      const n = 9, by = d.bangY ?? 0.030; g.lineTo(X(-0.1), Y(by - 0.02));
      for (let i = 0; i <= n; i++) { const x = -0.085 + 0.17 * i / n; g.lineTo(X(x), Y(by - 0.006 + (i % 2 ? 0.013 : -0.004) - 0.010 * Math.abs(x) / 0.085)); }
      g.lineTo(X(0.1), Y(0.08)); g.fill(); g.globalAlpha = 1;
    }
    // cheeks
    for (const sx of [-1, 1]) { const cx = X(sx * 0.053), cy = Y(d.ey - 0.033), r = 0.024 * K; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); const bl = d.blush + (s.expr === 'happy' ? 0.25 : 0); gr.addColorStop(0, `rgba(240,92,92,${bl})`); gr.addColorStop(1, 'rgba(240,92,92,0)'); g.fillStyle = gr; g.save(); g.translate(0, cy); g.scale(1, 0.6); g.translate(0, -cy); g.fillRect(cx - r, cy - r, 2 * r, 2 * r); g.restore(); }
    if (d.freckles) { g.fillStyle = 'rgba(176,92,60,.5)'; for (const sx of [-1, 1]) for (const [a, b] of [[.036, -.047], [.045, -.051], [.054, -.046], [.041, -.056], [.051, -.057], [.03, -.052]]) { g.beginPath(); g.arc(X(sx * a), Y(b), 2.6, 0, 7); g.fill(); } }
    if (d.stubble) { g.fillStyle = 'rgba(70,60,70,.20)'; g.beginPath(); g.moveTo(X(-0.075), Y(-0.06)); g.quadraticCurveTo(X(-0.04), Y(-0.07), X(-0.026), Y(-0.072)); g.quadraticCurveTo(X(0), Y(-0.062), X(0.026), Y(-0.072)); g.quadraticCurveTo(X(0.04), Y(-0.07), X(0.075), Y(-0.06)); g.lineTo(X(0.06), Y(-0.14)); g.lineTo(X(-0.06), Y(-0.14)); g.fill(); g.fillStyle = 'rgba(40,34,44,.5)'; let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 170; i++) { const a = rnd() * 2 - 1, b = rnd(); const x = a * 0.052, y = -0.074 - b * 0.05; if (Math.abs(x) < 0.024 && Math.abs(y + 0.085) < 0.009) continue; if (x * x / 0.0034 + (y + 0.07) ** 2 / 0.0029 > 1) continue; g.fillRect(X(x), Y(y), 2, 5); } }
    for (const sx of [-1, 1]) this.eye(sx, e);
    for (const sx of [-1, 1]) this.brow(sx, e);
    // nose: a small shadow tick and a lit dot
    g.fillStyle = d.skinShade; g.beginPath(); g.moveTo(X(0.0005), Y(-0.046)); g.quadraticCurveTo(X(0.007), Y(-0.056), X(0.001), Y(-0.0585)); g.quadraticCurveTo(X(-0.003), Y(-0.0575), X(-0.0035), Y(-0.056)); g.quadraticCurveTo(X(0.002), Y(-0.055), X(0.0005), Y(-0.046)); g.fill();
    g.strokeStyle = 'rgba(120,52,48,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(-0.003), Y(-0.0575)); g.quadraticCurveTo(X(0.0005), Y(-0.0597), X(0.004), Y(-0.0573)); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(X(-0.0012), Y(-0.0500), 2.6, 4.2, 0, 0, 7); g.fill();
    if (d.age) { g.strokeStyle = 'rgba(140,70,66,.42)'; g.lineWidth = 3; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(X(sx * 0.018), Y(-0.062)); g.quadraticCurveTo(X(sx * 0.029), Y(-0.070), X(sx * 0.030), Y(-0.084)); g.stroke(); g.beginPath(); g.moveTo(X(sx * 0.028), Y(d.ey - 0.029)); g.quadraticCurveTo(X(sx * 0.040), Y(d.ey - 0.035), X(sx * 0.052), Y(d.ey - 0.030)); g.stroke(); } }
    this.mouth(s.mouth || e.mouth, e);
    if (d.mole) { g.fillStyle = '#4a2a30'; g.beginPath(); g.arc(X(d.mole[0]), Y(d.mole[1]), 4.2, 0, 7); g.fill(); }
    if (e.sweat) { g.save(); g.translate(X(0.066), Y(0.012)); g.fillStyle = 'rgba(190,228,255,.9)'; g.strokeStyle = 'rgba(70,110,160,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(6, -8, 14, 2, 10, 14); g.arc(0, 14, 10, 0, Math.PI); g.bezierCurveTo(-14, 2, -6, -8, 0, -30); g.fill(); g.stroke(); g.restore(); }
    this.tex.needsUpdate = true;
  }
  eye(sx, e) {
    const g = this.g, d = this.d, s = this.state;
    const w = d.ew * K, h = d.eh * K, o = Math.max(0, e.open * (d.openK ?? 1) * s.blink);
    g.save(); g.translate(X(sx * d.ex), Y(d.ey)); g.scale(sx, 1); g.rotate(-d.tilt); // local: +x = outer corner
    const top = -h * 0.50 * (d.topK ?? 1), bot = h * 0.46;
    const inX = -w * 0.50, outX = w * 0.50, inY = h * 0.16, outY = h * (d.outY ?? -0.02);
    const openTop = lerp(bot * 0.55, top, Math.min(o, 1.15)), lowY = bot * (1 - 0.35 * Math.max(0, e.low)) * (e.low < 0 ? 1.06 : 1);
    const lid = (dy = 0) => { g.moveTo(inX, inY + (1 - Math.min(1, o)) * h * 0.12); g.bezierCurveTo(inX + w * 0.16, openTop * (d.round ?? 1.12) + dy, outX - w * 0.30, openTop * (d.round ?? 1.12) * (d.droop ?? 1) + dy, outX, outY + (1 - Math.min(1, o)) * h * 0.22); };
    if (o < 0.14) { // closed
      const up = e.arc ? -1 : 1; g.strokeStyle = d.lash; g.lineWidth = 9 * d.lashW; g.beginPath(); g.moveTo(inX, h * 0.18); g.bezierCurveTo(inX + w * 0.2, h * (0.2 + up * 0.22), outX - w * 0.25, h * (0.2 + up * 0.26), outX, h * 0.10); g.stroke();
      g.lineWidth = 5; g.beginPath(); g.moveTo(outX - 4, h * 0.13); g.lineTo(outX + 13, h * (0.13 + up * 0.04)); g.moveTo(outX - 16, h * 0.2); g.lineTo(outX + 4, h * 0.27); g.stroke(); g.restore(); return;
    }
    const shape = () => { g.beginPath(); lid(); g.bezierCurveTo(outX - w * 0.04, lowY * 0.75, outX - w * 0.22, lowY, w * 0.03, lowY); g.bezierCurveTo(inX + w * 0.22, lowY, inX + w * 0.03, lowY * 0.8, inX, inY); g.closePath(); };
    g.save(); shape(); g.clip();
    const wg = g.createLinearGradient(0, top, 0, bot); wg.addColorStop(0, '#c9c6dc'); wg.addColorStop(0.34, '#f3f1f8'); wg.addColorStop(1, '#ffffff'); g.fillStyle = wg; g.fillRect(-w, -h, 2 * w, 2 * h);
    // iris
    const k = e.iris ?? 1, iw = w * (d.irisW ?? 0.325) * k, ih = h * (d.irisH ?? 0.50) * k;
    const gx = ((e.gx || 0) + s.gx) * sx * w * 0.13 - w * 0.02, gy = ((e.gy || 0) - s.gy) * h * 0.1 + h * 0.0;
    g.save(); g.translate(gx, gy);
    const ig = g.createLinearGradient(0, -ih, 0, ih); ig.addColorStop(0, d.iris[0]); ig.addColorStop(0.42, d.iris[1]); ig.addColorStop(1, d.iris[2]);
    g.fillStyle = ig; g.beginPath(); g.ellipse(0, 0, iw, ih, 0, 0, 7); g.fill();
    g.save(); g.clip();
    // radial iris fibres
    g.strokeStyle = d.iris[2]; g.globalAlpha = 0.38; g.lineWidth = 2.2; for (let i = 0; i < 34; i++) { const a = Math.PI * (0.02 + 0.96 * i / 33); g.beginPath(); g.moveTo(Math.cos(a) * iw * 0.46, Math.sin(a) * ih * 0.46); g.lineTo(Math.cos(a) * iw * (0.78 + 0.14 * (i % 3) / 2), Math.sin(a) * ih * (0.78 + 0.14 * (i % 3) / 2)); g.stroke(); }
    g.globalAlpha = 1;
    // lower crescent glow
    const cg = g.createRadialGradient(0, ih * 0.75, 0, 0, ih * 0.75, iw * 0.95); cg.addColorStop(0, 'rgba(255,255,255,.62)'); cg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = cg; g.fillRect(-iw, 0, 2 * iw, ih);
    g.restore();
    g.fillStyle = d.pupil || '#17121f'; g.beginPath(); g.ellipse(0, ih * 0.02, iw * 0.42, ih * 0.46, 0, 0, 7); g.fill();
    g.strokeStyle = d.iris[0]; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, iw - 2, ih - 2, 0, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(20,12,30,.55)'; g.lineWidth = 3; g.stroke();
    g.restore();
    // upper lid shadow
    g.fillStyle = 'rgba(40,24,62,.42)'; g.beginPath(); lid(0); g.bezierCurveTo(outX - w * 0.3, openTop * 1.1 + h * 0.20, inX + w * 0.2, openTop * 1.1 + h * 0.20, inX, inY); g.fill();
    g.restore();
    // highlights over everything (always toward screen-left, so un-mirror)
    g.save(); shape(); g.clip(); g.translate(gx, gy); g.scale(sx, 1); g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(-iw * 0.36, -ih * 0.36, iw * 0.30, ih * 0.22, -0.4, 0, 7); g.fill();
    g.globalAlpha = 0.9; g.beginPath(); g.ellipse(iw * 0.42, ih * 0.42, iw * 0.14, ih * 0.10, 0, 0, 7); g.fill(); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(-iw * 0.05, ih * 0.66, iw * 0.09, ih * 0.05, 0, 0, 7); g.fill();
    g.restore();
    // upper lash: tapered filled stroke
    const lw = 14.5 * d.lashW; g.fillStyle = d.lash; g.beginPath(); lid(); const ex = outX + w * 0.10, ey2 = outY + (1 - Math.min(1, o)) * h * 0.22 + (d.lashDown ? h * 0.12 : -h * 0.05); g.lineTo(ex, ey2); g.bezierCurveTo(outX - w * 0.22, openTop * 1.12 * (d.droop ?? 1) - lw * 1.5, inX + w * 0.16, openTop * 1.12 - lw * 1.15, inX - w * 0.03, inY - 1); g.closePath(); g.fill();
    if (d.lashes !== 0) { g.beginPath(); for (const [a, b, c2, d2] of (d.lashes ? [[0.36, -0.22, 0.60, -0.40], [0.44, -0.12, 0.68, -0.22], [0.26, -0.36, 0.44, -0.56]] : [[0.40, -0.16, 0.62, -0.28]])) { const ky = Math.min(1, o); g.moveTo(w * a - 8, h * b * ky + 4); g.quadraticCurveTo(w * (a + c2) / 2, h * (b + d2) / 2 * ky, w * c2, h * d2 * ky); g.quadraticCurveTo(w * (a + c2) / 2 + 6, h * (b + d2) / 2 * ky + 7, w * a + 7, h * b * ky + 10); } g.fill(); }
    // warm edge inside the lash
    g.strokeStyle = 'rgba(150,60,60,.35)'; g.lineWidth = 3; g.beginPath(); lid(-lw * 1.5); g.stroke();
    // double eyelid
    g.strokeStyle = 'rgba(130,60,62,.65)'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(inX + w * 0.14, openTop * 0.95 - lw * 0.9); g.bezierCurveTo(inX + w * 0.34, openTop * 1.15 - lw * 2.0, outX - w * 0.3, openTop * 1.12 - lw * 2.0, outX - w * 0.02, outY - lw * 1.9 + (1 - Math.min(1, o)) * h * 0.2); g.stroke();
    // lower lash
    g.strokeStyle = d.lash; g.globalAlpha = 0.82; g.lineWidth = 4 * Math.min(1.1, d.lashW); g.beginPath(); g.moveTo(outX - w * 0.02, h * 0.16); g.bezierCurveTo(outX - w * 0.08, lowY * 0.86, outX - w * 0.2, lowY + 1, w * 0.08, lowY + 1); g.stroke(); g.globalAlpha = 1;
    g.restore();
  }
  brow(sx, e) {
    const g = this.g, d = this.d; g.save(); g.translate(X(sx * (d.ex + 0.001)), Y(d.ey + d.eh * 0.5 + (d.browH ?? 0.0165) + e.browY + (e.skew && sx > 0 ? 0.005 : 0))); g.scale(sx, 1); g.rotate((e.skew && sx < 0 ? -0.05 : e.brow) + (d.browTilt || 0));
    const w = (d.browL ?? 0.046) * K, t = 8.5 * d.browT; g.fillStyle = d.brow; g.beginPath(); g.moveTo(-w * 0.48, t * 0.4); g.quadraticCurveTo(-w * 0.1, -t * 1.5, w * 0.54, t * 0.5); g.quadraticCurveTo(-w * 0.06, -t * 0.05, -w * 0.46, t * 1.5); g.closePath(); g.fill(); g.restore();
  }
  mouth(m, e) {
    const g = this.g, d = this.d, w = (d.mouthW ?? 0.0165) * K; g.save(); g.translate(X(0), Y(d.mouthY)); const ink = '#6b2a33';
    g.strokeStyle = ink; g.lineWidth = 4.2; g.beginPath();
    const open = (rx, ry, smile = 0) => {
      g.beginPath(); g.moveTo(-rx, -ry * 0.5 * smile); g.quadraticCurveTo(0, -ry * (smile ? 0.0 : 1.05), rx, -ry * 0.5 * smile); g.bezierCurveTo(rx * 0.95, ry * 0.9, rx * 0.4, ry * 1.15, 0, ry * 1.15); g.bezierCurveTo(-rx * 0.4, ry * 1.15, -rx * 0.95, ry * 0.9, -rx, -ry * 0.5 * smile); g.closePath();
      g.fillStyle = '#7d2433'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ee8387'; g.beginPath(); g.ellipse(0, ry * 1.15, rx * 0.72, ry * 0.62, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -ry * (smile ? 0.42 : 0.95), rx * 0.9, ry * 0.52, 0, 0, 7); g.fill(); g.restore(); g.stroke();
    };
    if (m === 'line') { g.moveTo(-w * 0.72, 0); g.quadraticCurveTo(0, 5, w * 0.72, 0); g.stroke(); }
    else if (m === 'firm') { g.moveTo(-w * 0.75, 2); g.quadraticCurveTo(0, -3, w * 0.75, 2); g.stroke(); }
    else if (m === 'smile') { g.moveTo(-w, -7); g.quadraticCurveTo(0, 15, w, -7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(-w - 4, -10); g.lineTo(-w + 3, -4); g.moveTo(w + 4, -10); g.lineTo(w - 3, -4); g.stroke(); }
    else if (m === 'grin') open(w * 1.1, 24, 1);
    else if (m === 'smirk') { g.moveTo(-w * 0.7, 3); g.quadraticCurveTo(w * 0.2, 9, w * 1.05, -10); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(w * 1.08, -15); g.lineTo(w * 1.0, -5); g.stroke(); }
    else if (m === 'frown') { g.moveTo(-w * 0.8, 6); g.quadraticCurveTo(0, -8, w * 0.8, 6); g.stroke(); }
    else if (m === 'wavy') { g.moveTo(-w * 0.9, 2); g.bezierCurveTo(-w * 0.5, -9, -w * 0.2, 9, w * 0.1, 0); g.bezierCurveTo(w * 0.35, -7, w * 0.6, 5, w * 0.9, 0); g.stroke(); }
    else if (m === 'o') open(w * 0.62, 20);
    else if (m === 'a') open(w * 0.85, 17);
    else if (m === 'i') open(w * 0.95, 8);
    else if (m === 'e') open(w * 0.75, 12);
    if (d.lip) { g.globalAlpha = 0.5; g.fillStyle = d.lip; g.beginPath(); g.moveTo(-w * 0.7, 0); g.quadraticCurveTo(-w * 0.25, -11, 0, -6); g.quadraticCurveTo(w * 0.25, -11, w * 0.7, 0); g.quadraticCurveTo(0, 19, -w * 0.7, 0); if (['line', 'firm', 'smile', 'frown', 'smirk'].includes(m)) g.fill(); g.globalAlpha = 1; }
    else if (['line', 'firm', 'smile', 'frown', 'smirk', 'wavy'].includes(m)) { g.strokeStyle = 'rgba(190,96,92,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-w * 0.28, 18); g.quadraticCurveTo(0, 21, w * 0.28, 18); g.stroke(); }
    g.restore();
  }
}
function lerp(a, b, t) { return a + (b - a) * t; }
