// High-detail rigged models (Mixamo skeleton) driven by the procedural Character rig.
// The procedural character stays as an invisible "driver": its bone rotations are retargeted
// every frame onto the model's bones (world-space deltas plus a rest-direction correction).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toonMaterial, outlineMaterial } from './toon.js';

const MAP = {
  hips: 'Hips', spine: 'Spine', chest: 'Spine2', neck: 'Neck', head: 'Head',
  shL: 'LeftShoulder', armL: 'LeftArm', foreL: 'LeftForeArm', handL: 'LeftHand',
  shR: 'RightShoulder', armR: 'RightArm', foreR: 'RightForeArm', handR: 'RightHand',
  thighL: 'LeftUpLeg', shinL: 'LeftLeg', footL: 'LeftFoot',
  thighR: 'RightUpLeg', shinR: 'RightLeg', footR: 'RightFoot',
};
const CHILD = { armL: 'foreL', foreL: 'handL', armR: 'foreR', foreR: 'handR', thighL: 'shinL', shinL: 'footL', thighR: 'shinR', shinR: 'footR' };
const CHILD_T = { LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand', RightArm: 'RightForeArm', RightForeArm: 'RightHand', LeftUpLeg: 'LeftLeg', LeftLeg: 'LeftFoot', RightUpLeg: 'RightLeg', RightLeg: 'RightFoot' };
const loader = new GLTFLoader();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _m = new THREE.Matrix4();

export async function attachModel(c, url, o = {}) {
  const gltf = await loader.loadAsync(url);
  const root = gltf.scene, bones = {};
  root.traverse(n => { if (n.isBone) { const k = n.name.replace(/^mixamorig[:_]?/i, ''); bones[k] = n; } });
  const meshes = []; root.traverse(n => { if (n.isMesh) meshes.push(n); });
  for (const m of meshes) {
    const map = m.material.map || null; if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; }
    const mat = toonMaterial({ map }); mat.uniforms.uTexMix = { value: o.toon ?? 0.55 }; mat.defines = { TEXMIX: 1 };
    m.material = mat; m.castShadow = true; m.frustumCulled = false; m.layers.enable(1);
    const ol = m.clone(); ol.material = outlineMaterial(o.outline ?? 1.3, 0.0); ol.castShadow = false; m.parent.add(ol);
  }
  if (o.face) setupFace(c, meshes, o.face);
  const holder = new THREE.Group(); holder.add(root); c.group.parent?.add(holder) ?? null; c.model = { holder, root, bones, pairs: [] };
  // hide the procedural body, keep its skeleton running
  c.group.traverse(n => { if (n.isMesh) n.visible = false; });
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const modelQ = b => { _m.multiplyMatrices(rootInv, b.matrixWorld); return new THREE.Quaternion().setFromRotationMatrix(_m.extractRotation(_m)); };
  const modelP = b => new THREE.Vector3().setFromMatrixPosition(_m.multiplyMatrices(rootInv, b.matrixWorld));
  const order = []; root.traverse(n => { if (n.isBone) order.push(n); });
  for (const [mine, tname] of Object.entries(MAP)) {
    const tb = bones[tname]; if (!tb) continue;
    const rest = modelQ(tb), corr = new THREE.Quaternion();
    if (CHILD[mine] && bones[CHILD_T[tname]]) {
      const dT = modelP(bones[CHILD_T[tname]]).sub(modelP(tb)).normalize();
      const dM = c.j[CHILD[mine]].clone().sub(c.j[mine]).normalize();
      corr.setFromUnitVectors(dT, dM);
    }
    c.model.pairs.push({ mine, tb, rest, corr, idx: order.indexOf(tb) });
  }
  c.model.pairs.sort((a, b) => a.idx - b.idx);
  c.model.hipsRest = bones.Hips?.position.clone();
  c.model.headBone = bones.Head;
  c.model.scale = o.height ? o.height / c.body.H : 1;
  // the camera and gaze use the model's real head
  c.headWorld = (out = new THREE.Vector3()) => (c.model.headBone ? c.model.headBone.getWorldPosition(out).add(_v.set(0, (o.headUp ?? 0.08), 0)) : out);
  const upd = c.update.bind(c);
  c.update = (dt, ctx) => { upd(dt, ctx); retarget(c); if (c.faceMats) for (const m of c.faceMats) { m.uniforms.uBlink.value = c.blinkAmt || 0; m.uniforms.uOpen.value = c.mouthOpen || 0; } };
  return c;
}

function retarget(c) {
  const M = c.model, g = c.group; M.holder.position.copy(g.position); M.holder.quaternion.copy(g.quaternion); M.holder.visible = g.visible;
  M.holder.updateMatrixWorld(true);
  const gInv = _q2.copy(g.quaternion).invert();
  const rootQ = M.root.getWorldQuaternion(new THREE.Quaternion()), rootQinv = rootQ.clone().invert();
  for (const p of M.pairs) {
    const mb = c.b[p.mine];
    const D = mb.getWorldQuaternion(_q).premultiply(gInv);           // driver bone, model space (rest = identity)
    const desired = D.clone().multiply(p.corr).multiply(p.rest);       // target, model space
    const parent = p.tb.parent; parent.updateWorldMatrix(true, false);
    const pq = parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(rootQinv);
    p.tb.quaternion.copy(pq.invert().multiply(desired));
    p.tb.updateMatrixWorld(true);
  }
  if (M.hipsRest && M.pairs[0]) M.pairs.find(p => p.mine === 'hips')?.tb.position.copy(M.hipsRest).add(_v.set(0, c.b.root.position.y * M.scale / (M.root.scale.y || 1), 0));
}

// Blink + talk layer: eye/mouth positions are in the model's rest pose (model space, metres).
function setupFace(c, meshes, f) {
  c.faceMats = [];
  for (const m of meshes) {
    const pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv;
    const zAt = (x, y, rx, ry, q = 0.4) => { const zs = []; for (let i = 0; i < pos.count; i++) { const dx = (pos.getX(i) - x) / rx, dy = (pos.getY(i) - y) / ry; if (dx * dx + dy * dy < 1) zs.push(pos.getZ(i)); } if (!zs.length) return null; zs.sort((a, b) => a - b); const zmax = zs[zs.length - 1], front = zs.filter(z => z > zmax - 0.05); return front[Math.floor(front.length * q)]; };
    const [eL, eR] = f.eyes, [ex, ey] = f.eye, mo = f.mouth;
    const zL = zAt(eL[0], eL[1], ex * 0.6, ey * 0.6), zR = zAt(eR[0], eR[1], ex * 0.6, ey * 0.6), zM = zAt(mo[0], mo[1], f.mouthW, 0.008, 0.6);
    // depth range of the front surface inside each eye (curved faces, sunken eyes): [nearest-back, front]
    const zRange = (x, y) => { const zs = []; for (let i = 0; i < pos.count; i++) { const dx = (pos.getX(i) - x) / (ex * 1.3), dy = (pos.getY(i) - y + ey * 0.12) / (ey * 1.6); if (dx * dx + dy * dy < 1) zs.push(pos.getZ(i)); } zs.sort((a, b) => b - a); const front = zs.filter(z => z > zs[0] - 0.05); return front.length ? [front[front.length - 1], front[0]] : null; };
    const rL = zRange(eL[0], eL[1]), rR = zRange(eR[0], eR[1]);
    if (zL == null || zM == null) continue;
    // skin colour: many texels on the nose bridge and cheeks (front surface only), keep skin-like ones, take the median
    let skin = new THREE.Color('#ffd9c4');
    try {
      const img = m.material.uniforms.uMap.value.image, W = 256, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, W, H); const px = g.getImageData(0, 0, W, H).data, cands = [];
      const yTop = Math.min(eL[1], eR[1]) - ey * 1.2, yBot = mo[1] + 0.012, zMin = Math.max(zM, zL) - 0.03;
      for (let i = 0; i < pos.count; i += 3) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        if (y > yTop || y < yBot || z < zMin || Math.abs(x) > Math.abs(eL[0] - eR[0]) * 0.75) continue;
        const u = Math.min(W - 1, Math.max(0, uv.getX(i) * W | 0)), v = Math.min(H - 1, Math.max(0, uv.getY(i) * H | 0)), k = (v * W + u) * 4, r = px[k], gg = px[k + 1], b = px[k + 2];
        if (r > 140 && r >= gg && gg >= b - 6 && r - b > 18 && r - b < 120) cands.push([r, gg, b]); }
      if (cands.length > 5) { cands.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2])); const c = cands[cands.length >> 1]; skin = new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace); }
      else console.warn('skin sample: too few skin texels', cands.length);
    } catch (e) { console.warn('skin sample', e); }
    const mat = m.material; mat.defines.FACEFX = 1;
    Object.assign(mat.uniforms, { uEyeL: { value: new THREE.Vector4(eL[0], eL[1] - ey * 0.12, rL ? rL[0] : zL - 0.03, rL ? rL[1] : zL + 0.01) }, uEyeR: { value: new THREE.Vector4(eR[0], eR[1] - ey * 0.12, rR ? rR[0] : (zR ?? zL) - 0.03, rR ? rR[1] : (zR ?? zL) + 0.01) }, uEyeS: { value: new THREE.Vector2(ex * 1.1, ey * 1.38) },
      uMouth: { value: new THREE.Vector4(mo[0], mo[1], zM, f.mouthW) }, uSkin: { value: skin }, uBlink: { value: 0 }, uOpen: { value: 0 } });
    mat.needsUpdate = true; c.faceMats.push(mat);
  }
}
