// The workbench: a 3D wooden circuit board on Grandpa's table, lit by dusk and by whatever bulbs you light.
// Owns the Three.js scene, the parts on the board, the circuit solve, the moving current dots and the
// screen positions of everything the DOM layer needs (slot buttons, part handles).
import * as THREE from './lib/three.min.js';
import { gsap } from './lib/gsap.min.js';
import { RoomEnvironment } from './lib/three.min.js';
import { solve } from './circuit.js';
import { initMaterials, M, woodTex, posts, wire, bake, cell, bulb, knifeSwitch, croc, testObject, glowTex, canvasTex } from './parts.js';

// What each part is, electrically. R in ohms, V in volts (one cell = 1.5 V).
export const PART = {
  wire: { name: 'Wire', R: 0.02 },
  cell: { name: 'Cell', V: 1.5, r: 0.5 },
  bulb: { name: 'Bulb', R: 10 },
  switch: { name: 'Switch', R: 0.01 },
  key: { name: 'Iron key', R: 0.05, conducts: true },
  coin: { name: 'Coin', R: 0.05, conducts: true },
  foil: { name: 'Momo foil', R: 0.08, conducts: true },
  pencil: { name: 'Pencil lead', R: 9, conducts: true },
  bamboo: { name: 'Dry bamboo', conducts: false },
  rubber: { name: 'Rubber band', conducts: false },
  comb: { name: 'Plastic comb', conducts: false },
};
// A flat arrow that floats over a cell, pointing to its + end: the way that cell pushes current.
let _arrowGeo = null;
function pushArrow() {
  if (!_arrowGeo) { const sh = new THREE.Shape(); sh.moveTo(-0.3, -0.045); sh.lineTo(0.12, -0.045); sh.lineTo(0.12, -0.11); sh.lineTo(0.3, 0); sh.lineTo(0.12, 0.11); sh.lineTo(0.12, 0.045); sh.lineTo(-0.3, 0.045); sh.closePath(); _arrowGeo = new THREE.ShapeGeometry(sh); _arrowGeo.rotateX(-Math.PI / 2); }
  const m = new THREE.Mesh(_arrowGeo, new THREE.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  m.position.y = 0.36; m.renderOrder = 7; m.visible = false; m.castShadow = false; m.userData.noPick = true; return m;
}
const TEST = ['key', 'coin', 'foil', 'pencil', 'bamboo', 'rubber', 'comb'];
export const isTest = t => TEST.includes(t);

export class Board {
  constructor(host) {
    this.host = host;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; // shadows redraw only while parts move (see wake) r.setClearColor(0x000000, 0);
    r.domElement.className = 'gl'; host.prepend(r.domElement);
    initMaterials();
    const s = this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.45;
    this.cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 100); this.home = { pos: new THREE.Vector3(0, 5.9, 10.8), look: new THREE.Vector3(0, -0.5, -0.7) };
    this.look = this.home.look.clone(); this.cam.position.copy(this.home.pos); this.cam.lookAt(this.look);
    // Dusk light: a cool sky fill, a warm lamp key from the left (casts soft shadows).
    const hemi = this.hemi = new THREE.HemisphereLight(0x9fb2e6, 0x2a1c12, 0.62); s.add(hemi);
    const key = this.key = new THREE.DirectionalLight(0xffe0b8, 1.4); key.position.set(-5, 10, 6); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 30 }); key.shadow.bias = -0.0004; key.shadow.radius = 4; s.add(key);
    const rim = new THREE.DirectionalLight(0x7f9cff, 0.5); rim.position.set(4, 5, -8); s.add(rim);
    // Table and board.
    const tableTex = woodTex('#5a3a22', '#2d1c10', 3); tableTex.wrapS = tableTex.wrapT = THREE.RepeatWrapping; tableTex.repeat.set(3, 2);
    // Grandpa's table, pushed against the window: a thick top with a soft lighter rim along the back.
    const tmat = new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.6, color: 0x9a7658 }), tside = new THREE.MeshStandardMaterial({ color: 0x3b2516, roughness: 0.7 });
    const table = new THREE.Mesh(new THREE.BoxGeometry(34, 0.5, 9.6), [tside, tside, tmat, tside, tside, tside]); table.position.set(0, -0.61, 1.4); table.receiveShadow = true; s.add(table);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(34, 0.16, 0.35), new THREE.MeshStandardMaterial({ color: 0x6e4a2e, roughness: 0.55 })); sill.position.set(0, -0.3, -3.25); sill.receiveShadow = true; s.add(sill);
    const bw = 9.4, bd = 5.6;
    const top = woodTex('#d9ae73', '#b0844c', 7); const side = new THREE.MeshStandardMaterial({ color: 0x8c5e33, roughness: 0.7 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.34, bd), [side, side, new THREE.MeshStandardMaterial({ map: top, roughness: 0.62 }), side, side, side]);
    board.position.y = -0.17; board.receiveShadow = true; board.castShadow = true; s.add(board);
    this.layer = new THREE.Group(); s.add(this.layer);
    // Current dots: one Points cloud, positions rewritten each frame.
    this.maxDots = 600; this.dotPos = new Float32Array(this.maxDots * 3);
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(this.dotPos, 3)); dg.setDrawRange(0, 0);
    this.dots = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.26, map: glowTex(), color: 0x7fdcff, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    this.dots.frustumCulled = false; this.dots.renderOrder = 9; s.add(this.dots);
    // Comet trails: two fainter, smaller copies of every dot, a little behind it along the path.
    this.trails = [0.12, 0.24].map((lag, k) => { const pos = new Float32Array(this.maxDots * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setDrawRange(0, 0);
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.2 - k * 0.06, map: glowTex(), color: 0x5fc8ff, transparent: true, opacity: 0.55 - k * 0.22, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
      pts.frustumCulled = false; pts.renderOrder = 9; s.add(pts); return { pos, g, pts, lag }; });
    this.showCurrent = true; this.t = 0; this.items = new Map(); this.slots = new Map(); this.posts = {}; this.res = null; this.ray = new THREE.Raycaster();
    this.par = { x: 0, y: 0, tx: 0, ty: 0 };
    this.lamps = []; this.lamp(0); this.lit = 0; this.awake = 2; this.shadowAwake = 2; this._v = new THREE.Vector3(); this._c = new THREE.Color();
  }
  // A point light for the i-th bulb. Lights are never removed, so the light count (and shaders) stay stable.
  lamp(i) { while (this.lamps.length <= i) { const l = new THREE.PointLight(0xffb866, 0, 9, 1.6); this.scene.add(l); this.lamps.push(l); } return this.lamps[i]; }
  // Keep rendering for `s` seconds (and redraw shadows, if parts move). Idle boards don't redraw at all.
  wake(s = 1, shadow = true) { this.awake = Math.max(this.awake, s); if (shadow) this.shadowAwake = Math.max(this.shadowAwake, s); }
  size(w, h, dpr) { this.w = w; this.h = h; this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 1.5 ? 32 * 1.5 / (w / h) * 0.9 : 32; this.cam.updateProjectionMatrix(); this.wake(0.5, false); }

  // ---------- building a chamber ----------
  // Build one of each part out of sight and compile its shaders while the title screen is idle,
  // so the first house doesn't stall (on slow phones the first compile can take a few seconds).
  warm() {
    if (this._warmed) return; this._warmed = true;
    const g = new THREE.Group();
    try {
      g.add(posts({ a: [0, 0], b: [1, 0] }), wire([0, 0], [1, 0]), cell(), bulb(), knifeSwitch(), croc(1), testObject('key'));
      this.scene.add(g);
      const done = () => this.scene.remove(g); // compiling never uploads geometry, so nothing to free
      const p = this.renderer.compileAsync ? this.renderer.compileAsync(g, this.cam, this.scene) : (this.renderer.compile(g, this.cam, this.scene), null);
      if (p && p.then) p.then(done, done); else done();
    } catch (e) { this.scene.remove(g); }
  }
  load(def) {
    this.layer.clear(); this.items.clear(); this.slots.clear(); this.def = def; this.posts = def.posts;
    this.postSet = posts(def.posts); this.layer.add(this.postSet);
    for (const p of def.parts) {
      if (p.slot) this.slots.set(p.id, { ...p, item: null });
      else this.put(p.id, p.type, p, true);
    }
    this.crocs = []; for (const c of def.crocs || []) { const m = croc(c.dir); this.crocs.push(m); m.scale.setScalar(1.35); m.position.set(c.at[0], 0.28, c.at[1]); m.rotation.y = c.rot || 0; this.layer.add(m); }
    this.solve(); this.wake(2);
  }
  // Build a part's 3D object between its two posts.
  build(type, spec, opts = {}) {
    const A = this.posts[spec.a], B = this.posts[spec.b];
    if (type === 'wire') return wire(A, B, opts.color || spec.color || 0xc8352b, spec.bow || [0, 0]);
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const g = type === 'cell' ? cell(L) : type === 'bulb' ? bulb(L, !!opts.fused) : type === 'switch' ? knifeSwitch(L) : testObject(type);
    if (isTest(type)) g.scale.multiplyScalar(1.45);
    const wrap = new THREE.Group(); wrap.add(g); wrap.position.set((A[0] + B[0]) / 2, 0, (A[1] + B[1]) / 2); wrap.rotation.y = -Math.atan2(B[1] - A[1], B[0] - A[0]);
    wrap.userData = { inner: g, ...g.userData };
    if (isTest(type)) wrap.userData.path = [new THREE.Vector3(-L / 2, 0.3, 0), new THREE.Vector3(L / 2, 0.3, 0)];
    return wrap;
  }
  put(id, type, spec, instant = false, opts = {}) {
    const obj = this.build(type, spec, opts); obj.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow !== false; } }); this.layer.add(obj);
    const it = { id, type, spec, obj, flip: !!opts.flip, open: type === 'switch' ? opts.open !== false : false, fused: !!opts.fused };
    if (type === 'switch') obj.userData.inner.userData.set(it.open);
    if (type === 'cell' && it.flip) obj.userData.body.rotation.y = Math.PI;
    if (type === 'cell') { it.arrow = pushArrow(); obj.userData.body.add(it.arrow); }
    this.items.set(id, it);
    if (!instant) {
      if (type === 'wire') { const tube = obj.children[0], total = tube.geometry.index.count; tube.geometry.setDrawRange(0, 0); const st = { n: 0 };
        gsap.to(st, { n: total, duration: 0.55, ease: 'power2.inOut', onUpdate: () => tube.geometry.setDrawRange(0, Math.floor(st.n / 6) * 6), onComplete: () => { it.drawing = false; tube.geometry.setDrawRange(0, Infinity); this.spark(spec.b); this.tighten(spec.a); this.tighten(spec.b); this.solve(); } }); this.spark(spec.a); this.wake(1.6);
        it.drawing = true; return it; }
      obj.position.y = 1.6; obj.scale.setScalar(0.9);
      gsap.timeline({ onComplete: () => { this.spark(spec.a); this.spark(spec.b); this.tighten(spec.a); this.tighten(spec.b); } })
        .to(obj.position, { y: 0, duration: 0.32, ease: 'power2.in' }).to(obj.scale, { x: 1, y: 1, z: 1, duration: 0.32, ease: 'power1.in' }, 0)
        .to(obj.scale, { x: 1.07, y: 0.8, z: 1.07, duration: 0.07, ease: 'power2.out' }).to(obj.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: 'elastic.out(1, 0.45)' });
    }
    this.wake(1.6); this.solve(); return it;
  }
  // A quarter-turn of a post's nut, as if Grandpa tightened it.
  tighten(k) { const P = this.postSet && this.postSet.userData; if (!P || P.turn[k] == null) return; gsap.to(P.turn, { [k]: P.turn[k] - Math.PI / 2, duration: 0.3, ease: 'back.out(1.6)', onUpdate: () => P.set(k) }); this.wake(0.6); }
  place(slotId, type, opts = {}) { const s = this.slots.get(slotId); if (!s || s.item) return null; s.item = this.put(slotId, type, s, false, opts); if (s.tester) this.bite(true); return s.item; }
  // Crocodile clips: spring open, then close on the object (or snap shut when it's taken out).
  bite(holding) { for (const c of this.crocs || []) { const u = c.userData; gsap.timeline({ onUpdate: () => u.set(u.open) }).to(u, { open: 1, duration: 0.16, ease: 'power2.out' }, holding ? 0.18 : 0).to(u, { open: holding ? 0.16 : 0, duration: 0.14, ease: 'back.in(2)' }, holding ? 0.42 : 0.2); } this.wake(1); }
  remove(slotId) { const s = this.slots.get(slotId); if (!s || !s.item) return null; const it = s.item; s.item = null; this.items.delete(slotId); if (s.tester) this.bite(false);
    gsap.to(it.obj.rotation, { z: 0.35, x: -0.15, duration: 0.32, ease: 'power2.in' }); gsap.to(it.obj.position, { y: 1.4, duration: 0.32, ease: 'power2.in', onComplete: () => this.layer.remove(it.obj) }); this.wake(1); this.solve(); return it; }
  flip(id) { const it = this.items.get(id); if (!it || it.type !== 'cell') return; it.flip = !it.flip; const b = it.obj.userData.body;
    gsap.timeline().to(b.position, { y: 0.9, duration: 0.25, ease: 'power2.out' }).to(b.rotation, { y: it.flip ? Math.PI : 0, duration: 0.35, ease: 'power2.inOut' }, 0.1).to(b.position, { y: 0.38, duration: 0.3, ease: 'bounce.out' }, 0.42);
    setTimeout(() => this.solve(), 700); this.wake(1.5); }
  toggle(id) { const it = this.items.get(id); if (!it || it.type !== 'switch') return; const I = Math.abs(this.current(id)); it.open = !it.open;
    // Breaking a live circuit draws a tiny real spark at the clip (only if current was actually flowing).
    if (it.open && I > 0.004) { const ud = it.obj.userData; it.obj.updateMatrixWorld(true); this.sparkAt(ud.clipAt.clone().applyMatrix4(ud.inner.matrixWorld), false, 0xbfe9ff); }
    const arm = it.obj.userData.inner.userData.arm; gsap.to(arm.rotation, { z: it.open ? 0.95 : 0, duration: 0.28, ease: it.open ? 'power2.out' : 'power3.in', onComplete: () => this.solve() }); this.wake(0.8); }
  swapBulb(id, fused) { const it = this.items.get(id); const spec = it.spec; this.layer.remove(it.obj); this.items.delete(id); const n = this.put(id, 'bulb', spec, false, { fused }); n.fixed = it.fixed; return n; }

  // ---------- electricity ----------
  solve() {
    const el = [];
    for (const it of this.items.values()) {
      if (it.drawing) continue; const { a, b } = it.spec, P = PART[it.type];
      if (it.type === 'cell') { const plus = it.flip ? a : b, minus = it.flip ? b : a; el.push({ id: it.id, kind: 'V', a: plus, b: minus, V: P.V, r: P.r }); }
      else if (it.type === 'switch') { if (!it.open) el.push({ id: it.id, kind: 'R', a, b, R: P.R }); }
      else if (it.type === 'bulb') { if (!it.fused) el.push({ id: it.id, kind: 'R', a, b, R: P.R }); }
      else if (P && P.R) el.push({ id: it.id, kind: 'R', a, b, R: P.R });
    }
    this.res = solve(el); this.dirtyLight = true; this.wake(0.6, false);
    for (const it of this.items.values()) if (it.type === 'bulb') { const on = this.brightness(it.id) > 0.15; if (on && !it.wasOn) { it.obj.updateMatrixWorld(true); this.burst(it.id); this.onLight && this.onLight(it.id); } it.wasOn = on; }
    if (this.onSolve) this.onSolve(this.res);
  }
  current(id) { return (this.res && this.res.I.get(id)) || 0; }
  brightness(id) { const it = this.items.get(id); if (!it || it.type !== 'bulb' || it.fused) return 0; const I = this.current(id), P = I * I * PART.bulb.R; return Math.min(1.15, Math.sqrt(P / 0.744)); }
  shorted() { for (const it of this.items.values()) if (it.type === 'cell' && Math.abs(this.current(it.id)) > 1.2) return true; return false; }

  // ---------- per frame ----------
  frame(dt) {
    this.t += dt; let active = false, li = 0, lit = 0; const v = this._v, col = this._c;
    // Bulbs: filament, glass glow, a halo and a real point light that warms the board.
    // Colour follows the power (P = I²R): dim = deep orange, bright = warm white, as a real filament does.
    for (const it of this.items.values()) if (it.type === 'bulb') {
      const ud = it.obj.userData, target = this.brightness(it.id), prev = it.b || 0; it.b = prev + (target - prev) * Math.min(1, dt * 7);
      if (Math.abs(target - it.b) > 0.002) active = true;
      if (it.flicker > 0) { it.flicker -= dt; active = true; } const fl = it.flicker > 0 ? (Math.sin(this.t * 90) > 0.2 ? 1 : 0.35) : 1;
      const b = it.b * fl * (1 + Math.sin(this.t * 31) * 0.01), k = Math.min(1, it.b); if (it.b > 0.01) active = true; lit = Math.max(lit, Math.min(1, it.b));
      col.setRGB(1, 0.3 + 0.55 * k, 0.05 + 0.55 * k * k); // colour temperature rises with power
      ud.filMat.emissive.copy(col); ud.filMat.emissiveIntensity = b * 9;
      const gm = ud.glass.material; gm.emissive.copy(col).multiplyScalar(b * 0.6); gm.opacity = 0.22 + b * 0.35;
      if (!it.halo) { it.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd08a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); it.halo.position.set(0, ud.lampTop || 1, 0); it.halo.renderOrder = 8; it.obj.add(it.halo); }
      it.halo.material.color.copy(col); it.halo.material.opacity = Math.min(1, b * 0.95); it.halo.scale.setScalar(1.2 + b * 2.6);
      const l = this.lamp(li++); it.obj.localToWorld(v.set(0, ud.lampTop || 1, 0)); l.position.copy(v); l.color.copy(col); l.intensity = b * 14;
    }
    for (let i = li; i < this.lamps.length; i++) this.lamps[i].intensity = 0;
    // The room answers the bulb: a little darker while it's dark, warmer as it lights.
    this.lit += (lit - this.lit) * Math.min(1, dt * 4); const L = this.lit;
    this.hemi.intensity = 0.62 + 0.16 * L; this.key.intensity = 1.4 + 0.25 * L; this.key.color.setRGB(1, 0.878 - 0.05 * L, 0.72 - 0.1 * L);
    // Push arrows on the cells (only when 2+ cells): blue and gliding when they push the same way, red and shaking when they oppose.
    let cells = 0, Imax = 0; for (const it of this.items.values()) if (it.type === 'cell') { cells++; Imax = Math.max(Imax, Math.abs(this.current(it.id))); }
    const oppose = cells >= 2 && Imax < 0.004;
    for (const it of this.items.values()) if (it.arrow) {
      const show = cells >= 2 && !it.drawing, m = it.arrow.material; m.opacity += ((show ? 0.9 : 0) - m.opacity) * Math.min(1, dt * 6); it.arrow.visible = m.opacity > 0.01;
      if (it.arrow.visible) { active = true; m.color.setHex(oppose ? 0xff5a4a : 0x6fd8ff); it.arrow.position.x = oppose ? Math.sin(this.t * 40) * 0.015 : ((this.t * 0.5) % 0.3) - 0.15; }
    }
    // Heat: a wire carrying a big current (a short circuit, > 1 A here) warms up, glows and smokes. Cools when it stops.
    for (const it of this.items.values()) if (it.type === 'wire') { const I = Math.abs(this.current(it.id)), h0 = it.heat || 0;
      it.heat = Math.max(0, Math.min(1, h0 + (I > 1 ? dt * 0.35 * Math.min(2, I - 0.5) : -dt * 0.25))); if (!it.heat && !h0) continue; active = true;
      const ins = it.obj.userData.ins; if (ins) ins.emissive.setRGB(1, 0.22 + 0.2 * it.heat, 0.04).multiplyScalar(it.heat * it.heat * 0.9);
      if (it.heat > 0.45 && Math.random() < dt * 6) { const p = it.obj.userData.path; this.smoke(p[(Math.random() * p.length) | 0]); } }
    // Current dots: spaced along every part that carries current, moving + → − through the outside circuit.
    let n = 0; const dp = this.dotPos;
    if (this.showCurrent && this.res) for (const it of this.items.values()) {
      let I = this.current(it.id); if (Math.abs(I) < 0.004) continue;
      const path = this.worldPath(it); if (!path) continue;
      // For cells, current inside goes from − to +; the stored current is "out of +", so flow runs − → + along the cell.
      const forward = it.type === 'cell' ? (I > 0) !== it.flip : I > 0;
      // Speed shows how much current flows: one cell ≈ 1.4, two cells ≈ 2.3 board units a second.
      const speed = Math.min(3.2, 0.4 + Math.abs(I) * 7), gap = 0.42, len = path.len, off = (this.t * speed) % gap;
      for (let d = off; d < len && n < this.maxDots; d += gap) { this.at(path, forward ? d : len - d, v); dp[n * 3] = v.x; dp[n * 3 + 1] = v.y + 0.07; dp[n * 3 + 2] = v.z;
        for (const tr of this.trails) { const dd = Math.max(0, d - tr.lag * speed * 0.6); this.at(path, forward ? dd : len - dd, v); tr.pos[n * 3] = v.x; tr.pos[n * 3 + 1] = v.y + 0.07; tr.pos[n * 3 + 2] = v.z; } n++; }
    }
    if (n || this.dotsShown) { this.dots.geometry.setDrawRange(0, n); this.dots.geometry.attributes.position.needsUpdate = true;
      for (const tr of this.trails) { tr.g.setDrawRange(0, n); tr.g.attributes.position.needsUpdate = true; } active = true; } this.dotsShown = n > 0;
    // Gentle parallax on the camera.
    const P = this.par; if (Math.abs(P.tx - P.x) + Math.abs(P.ty - P.y) > 1e-4) active = true;
    P.x += (P.tx - P.x) * Math.min(1, dt * 3); P.y += (P.ty - P.y) * Math.min(1, dt * 3);
    if (!this.camBusy) { this.cam.position.set(this.home.pos.x + P.x * 0.5, this.home.pos.y - P.y * 0.25, this.home.pos.z); this.cam.lookAt(this.look); } else active = true;
    if (Math.abs(L - lit) > 0.002) active = true;
    // Only draw when something changes; only redraw shadows while parts move.
    if (this.shadowAwake > 0) { this.shadowAwake -= dt; this.renderer.shadowMap.needsUpdate = true; active = true; }
    if (this.awake > 0) { this.awake -= dt; active = true; }
    this.drew = active; if (active) this.renderer.render(this.scene, this.cam);
  }
  worldPath(it) {
    if (it._wp) return it._wp;
    const ud = it.obj.userData; let pts = ud.path; if (!pts) return null;
    it.obj.updateMatrixWorld(true);
    pts = ud.world ? pts.map(p => p.clone()) : pts.map(p => p.clone().applyMatrix4(it.obj.matrixWorld));
    const seg = []; let len = 0; for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); seg.push(l); len += l; }
    const wp = { pts, seg, len }; if (Math.abs(it.obj.position.y) < 1e-4 && Math.abs(it.obj.scale.y - 1) < 1e-4) it._wp = wp; return wp;
  }
  at(path, d, out = new THREE.Vector3()) { const { pts, seg } = path; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) return out.copy(pts[i]).lerp(pts[i + 1], d / seg[i]); d -= seg[i]; } return out.copy(pts[pts.length - 1]); }

  // A tiny burst of light where a part touches a post.
  spark(postId, big = false) { const p = this.posts[postId]; if (p) this.sparkAt(new THREE.Vector3(p[0], 0.3, p[1]), big); }
  sparkAt(pos, big = false, color) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: color || (big ? 0xffe2a0 : 0x9fe6ff), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    sp.position.copy(pos); sp.scale.setScalar(0.1); this.scene.add(sp); this.wake(0.6, false);
    gsap.to(sp.scale, { x: big ? 2.4 : 0.9, y: big ? 2.4 : 0.9, duration: 0.35, ease: 'power2.out' }); gsap.to(sp.material, { opacity: 0, duration: 0.45, delay: 0.1, onComplete: () => { this.scene.remove(sp); sp.material.dispose(); } });
  }
  // A puff of smoke rising from a hot wire.
  smoke(at) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x8a8580, transparent: true, opacity: 0.55, depthWrite: false })); sp.position.copy(at); sp.position.y += 0.1; sp.scale.setScalar(0.2); this.scene.add(sp);
    gsap.to(sp.position, { y: at.y + 1.2 + Math.random() * 0.6, x: at.x + (Math.random() - 0.5) * 0.5, duration: 1.8, ease: 'power1.out' }); gsap.to(sp.scale, { x: 0.9, y: 0.9, duration: 1.8 });
    gsap.to(sp.material, { opacity: 0, duration: 1.8, ease: 'power1.in', onComplete: () => { this.scene.remove(sp); sp.material.dispose(); } }); this.wake(1.9, false); }
  // Bulb power-up: a quick flicker and a ring of light when a bulb first comes on.
  burst(id) {
    const it = this.items.get(id); if (!it) return; const top = new THREE.Vector3(0, it.obj.userData.lampTop || 1, 0).applyMatrix4(it.obj.matrixWorld);
    const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd89a, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0.9 }));
    ring.position.copy(top); ring.scale.setScalar(0.5); this.scene.add(ring); this.wake(1, false);
    gsap.to(ring.scale, { x: 6, y: 6, duration: 0.9, ease: 'power2.out' }); gsap.to(ring.material, { opacity: 0, duration: 0.9, ease: 'power2.in', onComplete: () => { this.scene.remove(ring); ring.material.dispose(); } });
    it.flicker = 0.6;
  }
  setQuality(low) { this.low = low; this.renderer.shadowMap.enabled = !low; this.key.castShadow = !low; this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); this.wake(1); }
  // Which part (if any) is under a screen point (normalised device coords).
  pickPart(nx, ny) {
    this.ray.setFromCamera({ x: nx, y: ny }, this.cam); let best = null, bd = 1e9;
    for (const it of this.items.values()) { if (it.type === 'wire') continue; const h = this.ray.intersectObject(it.obj, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = it; } }
    return best;
  }
  // ---------- screen helpers for the DOM layer ----------
  toScreen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * 100, y: (1 - v.y) / 2 * 100 }; }
  slotScreen(id) { const s = this.slots.get(id); const A = this.posts[s.a], B = this.posts[s.b]; let mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2; if (s.bow) { mx += s.bow[0]; mz += s.bow[1]; } return this.toScreen(mx, 0.45, mz); }
  partScreen(id, y = 0.9) { const it = this.items.get(id); if (!it) return null; const p = new THREE.Vector3(0, y, 0); it.obj.updateMatrixWorld(true); if (it.type === 'wire') { const c = it.obj.userData.curve.getPoint(0.5); return this.toScreen(c.x, c.y + 0.2, c.z); } p.applyMatrix4(it.obj.matrixWorld); return this.toScreen(p.x, p.y, p.z); }
  // Fly the camera to look closely at a part, and back.
  focus(id, close = 3.4) {
    const it = this.items.get(id); if (!it) return; const c = new THREE.Vector3(); it.obj.getWorldPosition(c); c.y += (it.obj.userData.lampTop || 0.8) * 0.85;
    this.camBusy = true; const to = c.clone().add(new THREE.Vector3(0, 1.9, close));
    return new Promise(res => { gsap.to(this.cam.position, { x: to.x, y: to.y, z: to.z, duration: 1.1, ease: 'power2.inOut', onUpdate: () => this.cam.lookAt(this.look) }); gsap.to(this.look, { x: c.x, y: c.y, z: c.z, duration: 1.1, ease: 'power2.inOut', onComplete: res }); });
  }
  unfocus() { return new Promise(res => { gsap.to(this.cam.position, { x: this.home.pos.x, y: this.home.pos.y, z: this.home.pos.z, duration: 1, ease: 'power2.inOut', onUpdate: () => this.cam.lookAt(this.look) }); gsap.to(this.look, { x: this.home.look.x, y: this.home.look.y, z: this.home.look.z, duration: 1, ease: 'power2.inOut', onComplete: () => { this.camBusy = false; res(); } }); }); }
}
