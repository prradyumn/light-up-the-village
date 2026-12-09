// The room around the circuit board: a lab bench against a tiled wall, lit by a window on the left and the
// ceiling lights. Everything is procedural (canvas textures, no downloads). The same room, simplified, is
// rendered once into an environment map, so metal and glass reflect a window and ceiling strips, not a void.
import * as THREE from './lib/three.min.js';
import { canvasTex } from './parts.js';

// Seeded random, so the textures look the same on every device.
const rng = seed => () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

// Environment: a grey room, a bright window on the left, two warm ceiling strips, a dark floor.
// Colours above 1 are light sources (the PMREM render keeps them in half float).
function envScene() {
  const s = new THREE.Scene(), box = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide })); m.position.set(x, y, z); s.add(m); return m; };
  box(30, 12, 30, new THREE.Color(0.42, 0.43, 0.45), 0, 4, 0); // walls + ceiling
  const flat = (w, h, c, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); };
  flat(30, 30, new THREE.Color(0.16, 0.13, 0.11), 0, -1.9, 0, 0, -Math.PI / 2); // floor
  flat(11, 5.5, new THREE.Color(5.5, 6.0, 7.0), -14.8, 5, 2, Math.PI / 2); // window (cool daylight)
  for (const z of [-3, 4]) flat(9, 0.7, new THREE.Color(7, 6.4, 5.6), 0, 9.9, z, 0, Math.PI / 2); // ceiling strips (warm white)
  flat(18, 6, new THREE.Color(0.85, 0.87, 0.9), 0, 3, -14.8); // tiled wall behind the bench
  return s;
}

// Black epoxy-resin lab bench top: faint mottling and wipe marks, in colour and in roughness.
function benchMaps() {
  let r = rng(7);
  const spots = (g, w, h, lo, hi, n, a) => { for (let i = 0; i < n; i++) { const v = lo + (hi - lo) * r(); g.fillStyle = `rgba(${v | 0},${v | 0},${(v + 4) | 0},${a})`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 40, 4 + r() * 18, r() * 3, 0, 7); g.fill(); } };
  const map = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#3d434b'; g.fillRect(0, 0, w, h); spots(g, w, h, 44, 80, 260, 0.12);
    for (let i = 0; i < 2600; i++) { const v = 40 + r() * 60; g.fillStyle = `rgba(${v},${v},${v + 6},.5)`; g.fillRect(r() * w, r() * h, 1, 1); } });
  r = rng(19);
  const rough = canvasTex(512, 256, (g, w, h) => { g.fillStyle = 'rgb(120,120,120)'; g.fillRect(0, 0, w, h); spots(g, w, h, 60, 190, 220, 0.2);
    g.strokeStyle = 'rgba(70,70,70,.25)'; for (let i = 0; i < 14; i++) { g.lineWidth = 10 + r() * 30; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + (r() - .5) * 80, w * .7, y + (r() - .5) * 80, w, y + (r() - .5) * 40); g.stroke(); } }, false);
  for (const t of [map, rough]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 1.6); }
  return { map, rough };
}

// Glazed white wall tiles with grey grout: glossy tiles, matte grout, and a slight tone change per tile.
function tileMaps() {
  const n = 4, r = rng(3), G = 2;
  const draw = (rough) => (g, w, h) => { const s = w / n; g.fillStyle = rough ? 'rgb(235,235,235)' : '#d3d8de'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = rough ? 55 : 246 + (r() - 0.5) * 8; g.fillStyle = rough ? `rgb(${v},${v},${v})` : `rgb(${v | 0},${(v + 2) | 0},${(v + 5) | 0})`; g.fillRect(i * s + G, j * s + G, s - 2 * G, s - 2 * G); } };
  const map = canvasTex(512, 512, draw(false)), rough = canvasTex(512, 512, draw(true), false);
  for (const t of [map, rough]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 2.1); }
  return { map, rough };
}

// A soft dark rounded rectangle, used as contact shadow (ambient occlusion) under the board and along the wall.
// (Used as alphaMap, which reads the green channel: white = full shadow, black = none.)
function softShadowTex() {
  return canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const p = 30;
    g.shadowColor = '#fff'; g.shadowBlur = 22; g.shadowOffsetX = 1000; g.fillStyle = '#fff'; g.fillRect(p - 1000, p, w - 2 * p, h - 2 * p); }, false); // shadowBlur works everywhere (ctx.filter doesn't on Safari)
}
function wallFootTex() { return canvasTex(4, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false); }

export const BENCH_Y = -0.36; // top of the bench (the board sits on it)

// Builds lights, environment, bench and wall into `s`. Returns the lights the board animates.
export function buildLab(s, renderer, board = { w: 9.4, d: 5.6 }) {
  const pm = new THREE.PMREMGenerator(renderer); const env = envScene(); s.environment = pm.fromScene(env, 0.035).texture; s.environmentIntensity = 0.62;
  env.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); pm.dispose();
  // Daylight from the window (left, high, a little in front): the shadow-casting key.
  const key = new THREE.DirectionalLight(0xfff3e4, 2.6); key.position.set(-6, 9, 9); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -6.2, right: 6.2, top: 4.6, bottom: -4.6, near: 6, far: 26 }); // hugs the board: more shadow texels per part
  key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.radius = 3; s.add(key);
  // Soft fill: sky-ish from above, warm bounce from the bench; and the ceiling lights from front-right (no shadow).
  const hemi = new THREE.HemisphereLight(0xdde6f5, 0x4a3d30, 0.28); s.add(hemi);
  const fill = new THREE.DirectionalLight(0xffe6c8, 0.3); fill.position.set(7, 10, 4); s.add(fill);

  // Bench: one box, top in epoxy resin, sides darker; a rounded front lip.
  const bm = benchMaps(), top = new THREE.MeshStandardMaterial({ color: 0xffffff, map: bm.map, roughness: 0.55, roughnessMap: bm.rough, metalness: 0 });
  const side = new THREE.MeshStandardMaterial({ color: 0x2b3037, roughness: 0.6 });
  const bench = new THREE.Mesh(new THREE.BoxGeometry(34, 0.5, 9.6), [side, side, top, side, side, side]); bench.position.set(0, BENCH_Y - 0.25, 1.4); bench.receiveShadow = true; s.add(bench);
  // Tiled wall behind the bench.
  // Vertex colours fall off away from the window (left) and up toward the ceiling, so the wall isn't flat.
  const wg = new THREE.PlaneGeometry(40, 14), wc = [0.86, 0.78, 1.0, 0.9]; wg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(wc.flatMap(v => [v, v, v])), 3));
  const tm = tileMaps(), wall = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ map: tm.map, roughnessMap: tm.rough, roughness: 1, metalness: 0, vertexColors: true }));
  wall.position.set(0, BENCH_Y + 7, -3.4); s.add(wall);
  // Contact shadows: under the board (the board sits flat, so the bench darkens round its foot) and where bench meets wall.
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(board.w + 1.6, board.d + 1.4), new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: softShadowTex(), transparent: true, opacity: 0.55, depthWrite: false }));
  ao.rotation.x = -Math.PI / 2; ao.position.y = BENCH_Y + 0.004; ao.renderOrder = 1; s.add(ao);
  const foot = new THREE.Mesh(new THREE.PlaneGeometry(40, 0.7), new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: wallFootTex(), transparent: true, opacity: 0.35, depthWrite: false }));
  foot.position.set(0, BENCH_Y + 0.35, -3.39); s.add(foot);
  return { key, hemi, fill };
}
