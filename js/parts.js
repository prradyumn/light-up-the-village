// Procedural 3D parts for the circuit board: real-looking but light (no model files).
// Every "two-ended" part is built along the local x axis from -L/2 to +L/2 (its two terminals), then placed
// between two board posts. Wires are built straight in board space because they curve.
import * as THREE from './lib/three.min.js';
import { mergeGeometries } from './lib/three.min.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

export const M = {};
// Handled metal: fingerprints and tarnish. One 128px noise texture drawn at start-up (no download), used as a
// roughness map (where light catches) and, faintly, as a tint (darker patches).
function tarnish(lo, hi, seed) { return canvasTex(128, 128, (g, w, h) => { let s = seed; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  g.fillStyle = `rgb(${hi},${hi},${hi})`; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const v = lo + (hi - lo) * r(); g.fillStyle = `rgba(${v | 0},${v | 0},${v | 0},${0.25 + r() * 0.35})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 12, 2 + r() * 7, r() * 3, 0, 7); g.fill(); } }, false); }
export function initMaterials() {
  const rough = tarnish(120, 255, 3), tint = tarnish(200, 255, 11); for (const t of [rough, tint]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } tint.colorSpace = THREE.SRGBColorSpace;
  M.brass = new THREE.MeshStandardMaterial({ color: 0xd2a84e, metalness: 1, roughness: 0.44, roughnessMap: rough, map: tint });
  M.steel = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.38, roughnessMap: rough });
  M.copper = new THREE.MeshStandardMaterial({ color: 0xd07a45, metalness: 1, roughness: 0.42, roughnessMap: rough, map: tint });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x1d1c20, metalness: 0.1, roughness: 0.55 });
  M.ceramic = new THREE.MeshStandardMaterial({ color: 0xf1ebe0, metalness: 0, roughness: 0.35 });
  M.red = new THREE.MeshStandardMaterial({ color: 0xc8352b, roughness: 0.45 });
  M.glass = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.08, depthWrite: false, envMapIntensity: 2.4 });
  M.alu = new THREE.MeshStandardMaterial({ color: 0xd7dbe0, metalness: 1, roughness: 0.32, roughnessMap: rough });
  M.filament = new THREE.MeshStandardMaterial({ color: 0x6b5a48, emissive: 0xffb347, emissiveIntensity: 0, metalness: 0.6, roughness: 0.4 });
  M.wood = new THREE.MeshStandardMaterial({ map: woodTex('#c99a62', '#a87a46', 1), roughness: 0.7 });
}
// Pine-like wood grain, drawn once.
export function woodTex(base, grain, seed = 1, w = 1024, h = 512) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); let s = seed * 9301;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 140; i++) { const y = rnd() * h, a = 0.05 + rnd() * 0.12; g.strokeStyle = grain; g.globalAlpha = a; g.lineWidth = 1 + rnd() * 3; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.01 + i) * (4 + rnd() * 6)); g.stroke(); }
    g.globalAlpha = 0.08; for (let i = 0; i < 6; i++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = grain; g.beginPath(); g.ellipse(x, y, 30 + rnd() * 30, 8 + rnd() * 6, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  });
}
// The circuit board: birch plywood, varnished. Top = long grain with slow colour bands and fine pores (colour + a
// grey copy for relief); edges = the plywood's glued layers. Drawn once on canvases.
export function boardWood(w, d) {
  const W = 1024, H = 512; let s = 4242; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#dfbd8c'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { const y = r() * H, gr = g.createLinearGradient(0, y - 60, 0, y + 60), k = r() < 0.5 ? '200,160,105' : '238,210,165';
    gr.addColorStop(0, `rgba(${k},0)`); gr.addColorStop(0.5, `rgba(${k},.35)`); gr.addColorStop(1, `rgba(${k},0)`); g.fillStyle = gr; g.fillRect(0, y - 60, W, 120); }
  for (let i = 0; i < 230; i++) { const y = r() * H, a = 0.04 + r() * 0.13, f = 0.004 + r() * 0.006, ph = r() * 6, amp = 2 + r() * 7;
    g.strokeStyle = r() < 0.8 ? '#a8784a' : '#8a5e36'; g.globalAlpha = a; g.lineWidth = 0.6 + r() * 2.2; g.beginPath();
    for (let x = 0; x <= W; x += 16) { const yy = y + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1 + ph * 2) * amp * 0.25; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }
  g.globalAlpha = 0.25; g.fillStyle = '#7a5530'; for (let i = 0; i < 1800; i++) g.fillRect(r() * W, r() * H, 2 + r() * 5, 0.8);
  g.globalAlpha = 1;
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const bump = canvasTex(W / 2, H / 2, (b, bw, bh) => { b.drawImage(c, 0, 0, bw, bh); }, false); // a darker grain line = a faint groove in the varnish
  for (const t of [map, bump]) { t.anisotropy = 8; t.repeat.set(1 / w, 1 / d); t.offset.set(0.5, 0.5); } // extrude caps use world-space UVs
  const top = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.2, roughness: 0.42, metalness: 0 });
  const ply = canvasTex(16, 128, (e, ew, eh) => { const L = ['#e6c99a', '#caa472', '#e2c391', '#c79e6a', '#e4c695', '#c9a16d', '#dcbb88']; const lh = eh / L.length;
    L.forEach((col, i) => { e.fillStyle = col; e.fillRect(0, i * lh, ew, lh); e.fillStyle = 'rgba(90,60,30,.35)'; e.fillRect(0, i * lh, ew, 1.2); }); });
  ply.wrapS = ply.wrapT = THREE.RepeatWrapping; ply.repeat.set(2, 1 / 0.34);
  const edge = new THREE.MeshStandardMaterial({ map: ply, roughness: 0.6, metalness: 0 });
  return { top, edge };
}
// A board with rounded corners and softened (bevelled) edges, bottom at y = 0 and top at y = h.
export function roundedBoard(w, d, h, r, bev = 0.035) {
  const sh = new THREE.Shape(), x = w / 2, z = d / 2;
  sh.moveTo(-x + r, -z); sh.lineTo(x - r, -z); sh.quadraticCurveTo(x, -z, x, -z + r); sh.lineTo(x, z - r); sh.quadraticCurveTo(x, z, x - r, z); sh.lineTo(-x + r, z); sh.quadraticCurveTo(-x, z, -x, z - r); sh.lineTo(-x, -z + r); sh.quadraticCurveTo(-x, -z, -x + r, -z);
  const gm = new THREE.ExtrudeGeometry(sh, { depth: h - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 6 });
  gm.rotateX(-Math.PI / 2); gm.translate(0, bev, 0); return gm;
}
// Clear glass: a thin bulb is almost invisible face-on and shows up at its edges, where it reflects the room
// (Fresnel). Done by raising the alpha at grazing angles; costs one line in the shader.
export function glassify(mat, edge = 0.75) {
  mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
    `float fres = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.2); diffuseColor.a = mix(diffuseColor.a, ${edge.toFixed(2)}, fres);
     outgoingLight += vec3(0.08) * fres;
     #include <opaque_fragment>`); };
  mat.customProgramCacheKey = () => 'glass' + edge; return mat;
}

// ---------- keeping it light ----------
// Shared geometry: built once per key, reused by every copy of a part.
const GEO = new Map();
export const geo = (key, make) => { let g = GEO.get(key); if (!g) { g = make(); g.userData.shared = true; GEO.set(key, g); } return g; };
// Merge every static mesh under `root` into one mesh per material (+ shadow flag): a bulb drops from ~15 draw
// calls to ~4. Meshes flagged userData.keep, or inside a group flagged userData.dynamic (moving parts), stay as they are.
export function bake(root) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map();
  const walk = o => { for (const c of o.children) { if (c.userData.dynamic) continue; if (c.isMesh && !c.userData.keep && !Array.isArray(c.material) && !c.isInstancedMesh) { const k = c.material.uuid + (c.castShadow ? '|s' : '|n'); (buckets.get(k) || buckets.set(k, []).get(k)).push(c); } walk(c); } };
  walk(root);
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const geos = list.map(m => { const g = m.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.clearGroups(); return g; });
    const flat = geos.some(g => !g.index), all = flat ? geos.map(g => (g.index ? g.toNonIndexed() : g)) : geos;
    const merged = mergeGeometries(all, false); if (!merged) continue;
    const m = new THREE.Mesh(merged, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = true; root.add(m);
    for (const o of list) { o.parent.remove(o); if (!o.geometry.userData.shared) o.geometry.dispose(); }
  }
  return root;
}
function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }

// ---------- binding posts (all posts of a board in 3 draw calls) ----------
// Heights shared by posts, wire loops and part lugs, so everything sits on the same screw.
export const POST = { loopY: 0.105, washerY: 0.15, nutY: 0.21 };
export function posts(list) {
  const g = new THREE.Group(), brass = [], steel = [], keys = Object.keys(list);
  const flange = geo('flange', () => new THREE.CylinderGeometry(0.17, 0.19, 0.08, 24).translate(0, 0.04, 0));
  const washer = geo('washer', () => new THREE.CylinderGeometry(0.13, 0.13, 0.025, 24).translate(0, POST.washerY, 0));
  const screw = geo('screw', () => mergeGeometries([new THREE.CylinderGeometry(0.045, 0.045, 0.22, 12).translate(0, 0.19, 0).toNonIndexed(), new THREE.SphereGeometry(0.045, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.3, 0).toNonIndexed()]));
  for (const k of keys) { const [x, z] = list[k]; brass.push(flange.clone().translate(x, 0, z), washer.clone().translate(x, 0, z)); steel.push(screw.clone().translate(x, 0, z)); }
  if (keys.length) { g.add(mesh(mergeGeometries(brass), M.brass)); g.add(mesh(mergeGeometries(steel), M.steel)); }
  // Knurled nuts: one instanced mesh; a 10-sided nut so a quarter-turn is visible.
  const nutGeo = geo('nut', () => { const n = new THREE.CylinderGeometry(0.11, 0.11, 0.09, 10); n.translate(0, POST.nutY, 0); return n; });
  const nuts = new THREE.InstancedMesh(nutGeo, M.brass, Math.max(1, keys.length)); nuts.castShadow = true; nuts.receiveShadow = true; nuts.count = keys.length;
  const turn = {}, dummy = new THREE.Object3D();
  const set = k => { const i = keys.indexOf(k); if (i < 0) return; dummy.position.set(list[k][0], 0, list[k][1]); dummy.rotation.y = turn[k] || 0; dummy.updateMatrix(); nuts.setMatrixAt(i, dummy.matrix); nuts.instanceMatrix.needsUpdate = true; };
  keys.forEach(k => { turn[k] = (k.charCodeAt(0) * 0.7) % 1; set(k); }); g.add(nuts);
  g.userData = { turn, set }; return g;
}

// ---------- wire ----------
// Insulated wire lying on the board. Each end is stripped: bare copper runs to the post and curls round its screw,
// under the washer, like a real binding post. The insulation has a faint printed stripe.
let _stripe = null;
const stripeTex = () => (_stripe = _stripe || canvasTex(4, 64, (g, w, h) => { g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, h * 0.44, w, h * 0.07); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, h * 0.9, w, h * 0.1); }));
const UP = V3(0, 1, 0);
function rod(p, q, r, segs = 6) { const d = q.clone().sub(p), c = new THREE.CylinderGeometry(r, r, d.length(), segs); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); c.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); return c; }
export function wire(a, b, color = 0xc8352b, bow = [0, 0]) {
  const g = new THREE.Group(), y0 = POST.loopY, A = V3(a[0], y0, a[1]), B = V3(b[0], y0, b[1]);
  const mid = A.clone().lerp(B, 0.5); mid.x += bow[0]; mid.z += bow[1];
  const dA = mid.clone().sub(A).setY(0).normalize(), dB = mid.clone().sub(B).setY(0).normalize();
  let seed = Math.abs(Math.round(a[0] * 97 + a[1] * 31 + b[0] * 17 + b[1] * 7)) + 1; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280) - 0.5;
  // Insulation path: leaves each post low, then rests on the board along a quadratic arc with a slight hand-laid wobble.
  const E1 = A.clone().addScaledVector(dA, 0.62).setY(0.07), E2 = B.clone().addScaledVector(dB, 0.62).setY(0.07), pts = [A.clone().addScaledVector(dA, 0.26).setY(0.1), E1];
  const C = V3(2 * mid.x - (E1.x + E2.x) / 2, 0, 2 * mid.z - (E1.z + E2.z) / 2);
  for (let i = 1; i <= 5; i++) { const t = i / 6, u = 1 - t, p = V3(u * u * E1.x + 2 * u * t * C.x + t * t * E2.x, 0.062 + Math.abs(rnd()) * 0.03, u * u * E1.z + 2 * u * t * C.z + t * t * E2.z);
    const tan = V3(2 * u * (C.x - E1.x) + 2 * t * (E2.x - C.x), 0, 2 * u * (C.z - E1.z) + 2 * t * (E2.z - C.z)).normalize(); p.x += -tan.z * rnd() * 0.08; p.z += tan.x * rnd() * 0.08; pts.push(p); }
  pts.push(E2, B.clone().addScaledVector(dB, 0.26).setY(0.1));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const c = new THREE.Color(color).offsetHSL(rnd() * 0.01, 0, rnd() * 0.04);
  const ins = new THREE.MeshStandardMaterial({ color: c, map: stripeTex(), roughness: 0.34, metalness: 0 });
  g.add(mesh(new THREE.TubeGeometry(curve, 72, 0.055, 10, false), ins)); // children[0]: the tube (drawn in when placed)
  // Bare copper: a lead from the insulation to the post, curled 300° round the screw.
  const cu = [];
  for (const [P, d] of [[A, dA], [B, dB]]) {
    cu.push(rod(P.clone().addScaledVector(d, 0.07), P.clone().addScaledVector(d, 0.3).setY(0.1), 0.022));
    const loop = new THREE.TorusGeometry(0.075, 0.021, 6, 18, Math.PI * 1.7); loop.rotateX(-Math.PI / 2); loop.rotateY(Math.atan2(-d.z, d.x) + Math.PI * 0.15); loop.translate(P.x, y0, P.z); cu.push(loop);
  }
  g.add(mesh(mergeGeometries(cu), M.copper));
  g.userData.curve = curve; g.userData.ins = ins;
  // Path for the current dots: post → along the wire → post.
  g.userData.path = [A.clone(), ...curve.getSpacedPoints(48), B.clone()]; g.userData.world = true;
  return g;
}
export function wirePath(curve, n = 40) { return curve.getSpacedPoints(n); }

// ---------- cell in its holder ----------
// The label is printed twice round the cell (the second copy turned 180°), so a cell flipped end-for-end
// still shows "1.5 V" the right way up instead of its blank back.
function cellLabel() {
  // Cylinder UVs: v runs along the cell (top of the canvas = the + end), u runs around it.
  const t = canvasTex(512, 512, (g, W, h) => {
    const w = W / 2;
    for (const [x0, turn] of [[0, -1], [w, 1]]) {
      const grd = g.createLinearGradient(x0, 0, x0 + w, 0); grd.addColorStop(0, '#123d2e'); grd.addColorStop(0.5, '#2f9a70'); grd.addColorStop(1, '#123d2e'); g.fillStyle = grd; g.fillRect(x0, 0, w, h);
      g.fillStyle = '#e8b64a'; g.fillRect(x0, 0, w, h * 0.24); // gold band at the + end
      const txt = (s, y, size, col) => { g.save(); g.translate(x0 + w / 2, h * y); g.rotate(turn * Math.PI / 2); g.scale(1, 2); g.fillStyle = col; g.font = `900 ${size}px Nunito, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); };
      txt('1.5 V', 0.58, 76, '#fff6e0'); txt('+', 0.12, 96, '#3a2a0a'); txt('–', 0.92, 96, '#fff6e0');
    }
  });
  t.wrapS = THREE.RepeatWrapping; t.offset.x = 0.25; return t;
}
let _cellTex = null, _labelMat = null;
const lathe = (prof, segs = 32) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), segs);
export function cell(L = 1.7) {
  _cellTex = _cellTex || cellLabel(); _labelMat = _labelMat || new THREE.MeshStandardMaterial({ map: _cellTex, roughness: 0.35, metalness: 0.15 });
  const g = new THREE.Group(), holder = new THREE.Group(); g.add(holder);
  const wx = L / 2 - 0.19, len = L - 0.78, r = 0.25, cy = 0.38;
  // Holder: a moulded trough with end walls and low side lips.
  holder.add(mesh(roundedSlab(L - 0.3, 0.6, 0.14, 0.06), M.dark));
  for (const s of [-1, 1]) holder.add(mesh(new THREE.BoxGeometry(0.08, 0.34, 0.56).translate(s * wx, 0.27, 0), M.dark));
  for (const z of [-0.29, 0.29]) holder.add(mesh(new THREE.BoxGeometry(L - 0.5, 0.1, 0.04).translate(0, 0.17, z), M.dark));
  holder.add(mesh(new THREE.BoxGeometry(0.1, 0.025, 0.56).translate(wx, 0.45, 0), M.red)); // "+" end of the holder is marked red
  // Metal: lugs + straps to each wall, a rivet, a brass leaf at +, a spring plate at −.
  const br = [...strap(-L / 2, -(wx + 0.04)), ...strap(L / 2, wx + 0.04)];
  for (const s of [-1, 1]) { br.push(new THREE.BoxGeometry(0.015, 0.2, 0.1).translate(s * (wx + 0.045), 0.22, 0).toNonIndexed(), new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10).rotateZ(Math.PI / 2).translate(s * (wx + 0.05), 0.3, 0).toNonIndexed()); }
  br.push(new THREE.BoxGeometry(0.02, 0.26, 0.16).translate(wx - 0.05, cy, 0).toNonIndexed(), new THREE.BoxGeometry(0.02, 0.22, 0.16).translate(-(wx - 0.05), cy, 0).toNonIndexed());
  holder.add(mesh(mergeGeometries(br), M.brass));
  // Coil spring at the − end (a real helix), squeezed between the plate and the cell.
  const x0 = -(wx - 0.06), x1 = -(len / 2 + 0.035), hel = []; for (let i = 0; i <= 64; i++) { const t = i / 64, a = t * Math.PI * 2 * 4; hel.push(V3(x0 + (x1 - x0) * t, cy + Math.cos(a) * 0.1, Math.sin(a) * 0.1)); }
  holder.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hel), 96, 0.015, 5), M.steel));
  // The cell itself (it flips): label tube, + cap with shoulder and nub, crimp ring, − disc with an insulating ring.
  const body = new THREE.Group(); body.position.y = cy;
  const tube = mesh(new THREE.CylinderGeometry(r, r, len, 40, 1, true), _labelMat); tube.rotation.z = -Math.PI / 2; body.add(tube);
  const capP = mesh(lathe([[r, 0], [r, 0.012], [0.235, 0.03], [0.18, 0.04], [0.1, 0.04], [0.095, 0.05], [0.09, 0.1], [0.07, 0.115], [0, 0.118]]).rotateZ(-Math.PI / 2).translate(len / 2, 0, 0), M.steel); body.add(capP);
  const crimp = mesh(new THREE.TorusGeometry(r, 0.012, 5, 40).rotateY(Math.PI / 2).translate(len / 2 - 0.035, 0, 0), M.dark, false); body.add(crimp);
  const capN = mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.98, 0.03, 40).rotateZ(-Math.PI / 2).translate(-len / 2 - 0.015, 0, 0), M.steel); body.add(capN);
  const ins = mesh(new THREE.TorusGeometry(0.205, 0.03, 4, 32).rotateY(Math.PI / 2).translate(-len / 2 - 0.03, 0, 0), M.dark, false); body.add(ins);
  body.userData.dynamic = true; g.add(body); bake(holder); bake(body); g.userData.body = body; g.userData.path = [V3(-L / 2, 0.13, 0), V3(-wx, 0.13, 0), V3(-len / 2, cy, 0), V3(len / 2, cy, 0), V3(wx, 0.13, 0), V3(L / 2, 0.13, 0)];
  return g;
}

// ---------- bulb in its holder ----------
// Round Bakelite holder, brass straps from the posts to the socket, and inside the glass: a stem with a bead
// holding the two lead-in wires, then the coiled filament between them (the path the current takes).
let _stem = null;
export function bulb(L = 1.5, fused = false) {
  const g = new THREE.Group(), S = 1.35; // the lamp itself is drawn a little larger than life so it reads well
  g.add(mesh(lathe([[0, 0], [0.46, 0], [0.47, 0.02], [0.45, 0.12], [0.42, 0.145], [0, 0.145]], 36), M.dark));
  const br = [...strap(-L / 2, -0.26, 0.155), ...strap(L / 2, 0.26, 0.155)];
  for (const x of [-0.37, 0.37]) br.push(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12).translate(x, 0.175, 0).toNonIndexed());
  g.add(mesh(mergeGeometries(br), M.brass));
  const lamp = new THREE.Group(); lamp.scale.setScalar(S); lamp.position.y = 0.14 - 0.14 * S; g.add(lamp);
  const sock = mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.22, 28), M.dark); sock.position.y = 0.25; lamp.add(sock);
  // Screw cap: one lathe with a rolled thread (3 turns) and a crimped lip where it meets the glass.
  lamp.add(mesh(geo('cap', () => { const p = []; for (let i = 0; i <= 48; i++) { const t = i / 48; p.push(new THREE.Vector2(0.162 + 0.016 * Math.pow(Math.sin(t * Math.PI * 3), 2), 0.34 + t * 0.2)); }
    p.push(new THREE.Vector2(0.172, 0.555), new THREE.Vector2(0.16, 0.57)); return new THREE.LatheGeometry(p, 32); }), M.alu));
  // Glass profile: a straight neck flaring out, then an ellipse closed at the top (r = 0 at the tip, no hole).
  const prof = []; for (let i = 0; i <= 6; i++) { const t = i / 6; prof.push(new THREE.Vector2(0.17 + t * 0.1, 0.56 + t * 0.195)); }
  for (let i = 1; i <= 26; i++) { const f = -0.726 + (Math.PI / 2 + 0.726) * i / 26; prof.push(new THREE.Vector2(Math.max(0, 0.36 * Math.cos(f)), 1 + 0.369 * Math.sin(f))); }
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), glassify(M.glass.clone())); glass.renderOrder = 5; glass.userData.keep = true; lamp.add(glass);
  // Glass stem + bead (shared, slightly more solid glass).
  _stem = _stem || glassify(new THREE.MeshStandardMaterial({ color: 0xe8f4ff, roughness: 0.08, transparent: true, opacity: 0.22, depthWrite: false, envMapIntensity: 2 }), 0.8);
  const stem = new THREE.Mesh(lathe([[0.1, 0.56], [0.06, 0.6], [0.035, 0.66], [0.03, 0.8], [0, 0.8]], 16), _stem); stem.renderOrder = 4; lamp.add(stem);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), _stem); bead.position.y = 0.8; bead.renderOrder = 4; lamp.add(bead);
  const sup = M.steel;
  for (const s of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), sup, false); w.position.set(s * 0.12, 0.78, 0); w.rotation.z = s * 0.12; lamp.add(w); }
  const fil = new THREE.Group(); fil.position.y = 0.99; lamp.add(fil);
  const mat = M.filament.clone();
  const coil = (x0, x1, droop = 0) => { const pts = []; for (let i = 0; i <= 80; i++) { const t = i / 80, x = x0 + (x1 - x0) * t; pts.push(V3(x, Math.sin(t * Math.PI * 14) * 0.022 - droop * t * t, Math.cos(t * Math.PI * 14) * 0.022)); } return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.011, 5), mat); };
  if (fused) { fil.add(coil(-0.15, -0.05, 0.1)); fil.add(coil(0.15, 0.06, 0.08)); } else fil.add(coil(-0.15, 0.15));
  const y = v => 0.14 - 0.14 * S + v * S;
  bake(g); g.userData = { glass, filMat: mat, fused, lampTop: y(1.0), path: [V3(-L / 2, 0.15, 0), V3(-0.12 * S, y(0.6), 0), V3(-0.14 * S, y(0.99), 0), V3(0.14 * S, y(0.99), 0), V3(0.12 * S, y(0.6), 0), V3(L / 2, 0.15, 0)] };
  return g;
}

// ---------- knife switch ----------
// Porcelain base; brass straps from each post to the hinge and to the clip (so the metal path is the current path);
// hinge jaws with a pin; a spring clip of two flared plates; a thin copper blade; an upright insulated handle.
function roundedSlab(w, d, h, r) { const sh = new THREE.Shape(), x = w / 2, z = d / 2; sh.moveTo(-x + r, -z); sh.lineTo(x - r, -z); sh.quadraticCurveTo(x, -z, x, -z + r); sh.lineTo(x, z - r); sh.quadraticCurveTo(x, z, x - r, z); sh.lineTo(-x + r, z); sh.quadraticCurveTo(-x, z, -x, z - r); sh.lineTo(-x, -z + r); sh.quadraticCurveTo(-x, -z, -x + r, -z);
  const g = new THREE.ExtrudeGeometry(sh, { depth: h - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 4 }); g.rotateX(-Math.PI / 2); g.translate(0, 0.02, 0); return g; }
// Lug at the post (under its washer) + a flat strap at height y running to x1.
function strap(x0, x1, y = 0.13, w = 0.14) { const s = [new THREE.BoxGeometry(Math.abs(x1 - x0), 0.02, w).translate((x0 + x1) / 2, y, 0), new THREE.CylinderGeometry(0.11, 0.11, 0.02, 18).translate(x0, 0.125, 0)];
  return s.map(g => g.index ? g.toNonIndexed() : g); }
export function knifeSwitch(L = 1.6) {
  const g = new THREE.Group(), hx = -(L / 2 - 0.42), cx = L / 2 - 0.42, py = 0.32;
  g.add(mesh(roundedSlab(L - 0.25, 0.62, 0.12, 0.08), M.ceramic));
  const br = [...strap(-L / 2, hx + 0.07), ...strap(L / 2, cx - 0.07)];
  for (const x of [-(L / 2 - 0.2), L / 2 - 0.2]) br.push(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12).translate(x, 0.155, 0).toNonIndexed()); // strap screws
  g.add(mesh(mergeGeometries(br), M.brass));
  const cu = [];
  for (const z of [-0.042, 0.042]) {
    cu.push(new THREE.BoxGeometry(0.14, 0.26, 0.02).translate(hx, 0.27, z)); // hinge jaws
    const c = new THREE.BoxGeometry(0.12, 0.27, 0.02); c.translate(0, 0.135, 0); c.rotateX(z > 0 ? -0.13 : 0.13); c.translate(cx, 0.13, z); cu.push(c); // spring clip, flared at the top
  }
  g.add(mesh(mergeGeometries(cu), M.copper));
  const pin = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.15, 10), M.steel); pin.rotation.x = Math.PI / 2; pin.position.set(hx, py, 0); g.add(pin);
  // The moving arm: blade + insulated handle.
  const arm = new THREE.Group(); arm.position.set(hx, py, 0); g.add(arm);
  const len = cx - hx + 0.17;
  const blade = mesh(new THREE.BoxGeometry(len, 0.1, 0.022), M.copper); blade.position.x = len / 2; arm.add(blade);
  const block = mesh(new THREE.BoxGeometry(0.1, 0.09, 0.1), M.dark); block.position.set(len - 0.03, 0.06, 0); arm.add(block);
  const grip = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.2, 16), M.red); grip.position.set(len - 0.03, 0.2, 0); arm.add(grip);
  const knob = mesh(new THREE.SphereGeometry(0.075, 18, 12), M.red); knob.position.set(len - 0.03, 0.32, 0); arm.add(knob);
  arm.userData.dynamic = true; bake(g); bake(arm);
  g.userData = { arm, clipAt: V3(cx, py + 0.04, 0), set(open) { arm.rotation.z = open ? 0.95 : 0; },
    path: [V3(-L / 2, 0.13, 0), V3(hx, 0.13, 0), V3(hx, py, 0), V3(cx, py, 0), V3(cx, 0.13, 0), V3(L / 2, 0.13, 0)] };
  g.userData.set(true); return g;
}

// ---------- the tester gap: two crocodile clips facing each other ----------
// Insulating boot, a pivot with its spring, and two toothed steel jaws with squeeze levers behind the pivot.
// userData.bite(open 0..1): 0 = closed, 1 = wide open. Built pointing +x, turned round for dir < 0.
let _jaw = null;
function jawGeo() {
  if (_jaw) return _jaw; const sh = new THREE.Shape(); sh.moveTo(-0.2, 0.012); sh.lineTo(-0.02, 0.03); sh.quadraticCurveTo(0.2, 0.05, 0.36, 0.02);
  sh.lineTo(0.36, 0); for (let i = 0; i < 7; i++) { const x = 0.36 - i * 0.05; sh.lineTo(x - 0.025, -0.022); sh.lineTo(x - 0.05, 0); } sh.lineTo(-0.2, -0.004); sh.lineTo(-0.2, 0.012);
  _jaw = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }); _jaw.translate(0, 0, -0.05); _jaw.userData.shared = true; return _jaw;
}
export function croc(dir = 1) {
  const outer = new THREE.Group(), g = new THREE.Group(); outer.add(g); g.position.x = 0.15 * dir; if (dir < 0) g.rotation.y = Math.PI;
  const sleeve = new THREE.MeshStandardMaterial({ color: dir > 0 ? 0xc8352b : 0x222226, roughness: 0.5 });
  g.add(mesh(lathe([[0, -0.42], [0.08, -0.42], [0.1, -0.36], [0.12, -0.12], [0.13, -0.06], [0.1, -0.03], [0, -0.03]], 18).rotateZ(-Math.PI / 2), sleeve));
  const spring = mesh(new THREE.TorusGeometry(0.035, 0.012, 5, 14), M.steel); spring.position.set(0.02, 0, 0); g.add(spring);
  const jaws = [1, -1].map(k => { const j = new THREE.Group(); j.position.x = 0.02; j.scale.y = k; j.userData.dynamic = true;
    const m = mesh(jawGeo(), M.steel); m.position.y = 0.004; j.add(m); g.add(j); return j; });
  bake(g);
  const set = o => { jaws[0].rotation.z = 0.5 * o - 0.04; jaws[1].rotation.z = -(0.5 * o - 0.04); };
  set(0); outer.userData = { set, jaws, open: 0 }; return outer;
}

// ---------- things to test across the gap ----------
export function testObject(kind) {
  const g = new THREE.Group();
  const metal = (c, r = 0.3) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: r });
  const plain = (c, r = 0.5) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  if (kind === 'key') {
    const sh = new THREE.Shape(); sh.absarc(-0.42, 0, 0.2, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(-0.42, 0, 0.08, 0, Math.PI * 2, true); sh.holes.push(hole);
    const blade = new THREE.Shape(); blade.moveTo(-0.25, -0.05); blade.lineTo(0.5, -0.05); blade.lineTo(0.5, 0.05); blade.lineTo(0.42, 0.05); blade.lineTo(0.4, 0.12); blade.lineTo(0.32, 0.12); blade.lineTo(0.3, 0.05); blade.lineTo(0.2, 0.05); blade.lineTo(0.18, 0.1); blade.lineTo(0.1, 0.1); blade.lineTo(0.08, 0.05); blade.lineTo(-0.25, 0.05); blade.closePath();
    const opts = { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 };
    const m = metal(0xbfc4cb, 0.35); const a = mesh(new THREE.ExtrudeGeometry(sh, opts), m), b = mesh(new THREE.ExtrudeGeometry(blade, opts), m);
    for (const x of [a, b]) { x.rotation.x = -Math.PI / 2; g.add(x); } g.scale.setScalar(1.25);
  } else if (kind === 'coin') {
    const c = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 40), metal(0xd8b25a, 0.3)); g.add(c);
    const rim = mesh(new THREE.TorusGeometry(0.32, 0.018, 6, 40), metal(0xc49a40, 0.3)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.025; g.add(rim);
  } else if (kind === 'foil') {
    const geo = new THREE.PlaneGeometry(1.1, 0.34, 22, 6), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (Math.sin(p.getX(i) * 23) * 0.02 + Math.cos(p.getY(i) * 31 + p.getX(i) * 7) * 0.025)); geo.computeVertexNormals();
    const m = mesh(geo, new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 1, roughness: 0.22, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; g.add(m);
  } else if (kind === 'pencil') {
    const body = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 6), plain(0xf2c230, 0.45)); body.rotation.z = Math.PI / 2; g.add(body);
    for (const s of [-1, 1]) { const wood = mesh(new THREE.CylinderGeometry(0.025, 0.09, 0.16, 6), plain(0xe0b98a)); wood.rotation.z = -s * Math.PI / 2; wood.position.x = s * 0.48; g.add(wood);
      const lead = mesh(new THREE.CylinderGeometry(0.004, 0.025, 0.06, 8), metal(0x3a3a3e, 0.5)); lead.rotation.z = -s * Math.PI / 2; lead.position.x = s * 0.59; g.add(lead); }
  } else if (kind === 'bamboo') {
    const m = plain(0xb9a35a, 0.6); const b = mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 14), m); b.rotation.z = Math.PI / 2; g.add(b);
    for (const x of [-0.3, 0.25]) { const n = mesh(new THREE.TorusGeometry(0.072, 0.014, 6, 16), plain(0x8f7a3a)); n.rotation.y = Math.PI / 2; n.position.x = x; g.add(n); }
  } else if (kind === 'rubber') {
    const r = mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 40), plain(0xe0503a, 0.7)); r.rotation.x = Math.PI / 2; r.scale.set(1.5, 0.55, 1); g.add(r);
  } else if (kind === 'comb') {
    const m = plain(0x2f78c4, 0.35); const sp = mesh(new THREE.BoxGeometry(1.0, 0.05, 0.12), m); sp.position.z = -0.08; g.add(sp);
    for (let i = 0; i < 16; i++) { const t = mesh(new THREE.BoxGeometry(0.03, 0.04, 0.18), m); t.position.set(-0.46 + i * 0.062, 0, 0.06); g.add(t); }
  }
  g.position.y = 0.2; return bake(g);
}

// Soft round glow sprite (for bulbs, sparks).
let _glow = null;
export function glowTex() { return (_glow = _glow || canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,240,200,.55)'); r.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); })); }
