import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeBlockyAvatar } from '@engine/roblox/avatar.js';
import { mulberry32, clamp, lerp, easeOutCubic, easeOutBack } from '@engine/prng.js';

// ============================================================================
// EPISODE: "Ma Mang Dép Tổ Ong" — Blocky Story (roblox-story)
// DEMO sets:
//   1. villageNight — Cổng làng Giếng Đá ban đêm, dãy nhà ngói, tờ giấy "BÁN ĐẤT MÀ ĐI"
//   2. yardDay      — Sân nhà bà Năm: chuồng gà, gà mái, quả trứng "ĐI ĐI", bếp kiềng + nồi
// ============================================================================

const texCache = new Map();
function cachedTex(key, w, h, drawFn, repX = 1, repY = 1) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repX !== 1 || repY !== 1) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
  }
  texCache.set(key, tex);
  return tex;
}

const std = (color, roughness = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
function rbox(w, h, d, mat, r = 0.04, seg = 2) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function speckleTex(key, base, dots, seed, repX, repY) {
  return cachedTex(key, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const rand = mulberry32(seed);
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = dots[Math.floor(rand() * dots.length)];
      ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 4, 2 + rand() * 4);
    }
  }, repX, repY);
}
const grassTex = () => speckleTex('grass', '#5aae4e', ['rgba(120,206,92,0.4)', 'rgba(52,128,50,0.35)'], 7331, 20, 20);
const dirtTex = (rx = 2, ry = 12) => speckleTex(`dirt_${rx}_${ry}`, '#b98f62', ['rgba(140,100,64,0.45)', 'rgba(214,180,138,0.40)'], 911, rx, ry);
const yardTex = () => speckleTex('yard', '#c9a678', ['rgba(150,112,72,0.40)', 'rgba(226,198,156,0.38)'], 1201, 6, 6);

function roofTileTex() {
  return cachedTex('roof', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b4492f'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      ctx.fillStyle = 'rgba(80,20,10,0.35)'; ctx.fillRect(0, y + 26, w, 6);
      for (let x = (y / 32) % 2 ? 16 : 0; x < w; x += 32) {
        ctx.fillStyle = 'rgba(255,170,130,0.18)'; ctx.fillRect(x + 2, y + 2, 26, 10);
      }
    }
  }, 3, 2);
}

function makeSignPanel(w, h, texW, texH, drawFn, frameColor = '#6b4a2c', depth = 0.12) {
  const c = document.createElement('canvas');
  c.width = texW; c.height = texH;
  drawFn(c.getContext('2d'), texW, texH);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const g = new THREE.Group();
  g.add(rbox(w + 0.14, h + 0.14, depth, std(frameColor, 0.75), 0.03));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
  face.position.z = depth / 2 + 0.004;
  g.add(face);
  return g;
}

// ---- The "ghost note": yellow joss-paper with red brush text ----
function noteTexture() {
  return cachedTex('note', 360, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f2d24b'; ctx.fillRect(0, 0, w, h);
    const rand = mulberry32(42);
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(190,140,30,0.18)' : 'rgba(255,240,160,0.25)';
      ctx.fillRect(rand() * w, rand() * h, 3, 3);
    }
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 8;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.fillStyle = '#b3141e';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 92px "BeVietnamPro", sans-serif';
    ctx.fillText('BÁN', w / 2, h * 0.24);
    ctx.fillText('ĐẤT', w / 2, h * 0.43);
    ctx.fillText('MÀ', w / 2, h * 0.62);
    ctx.fillText('ĐI', w / 2, h * 0.81);
    // dripping ink
    ctx.fillRect(w * 0.30, h * 0.86, 6, 34);
    ctx.fillRect(w * 0.66, h * 0.50, 5, 26);
  });
}
function makeNote(scale = 1) {
  const mat = new THREE.MeshStandardMaterial({ map: noteTexture(), roughness: 0.85, side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * scale, 0.6 * scale), mat);
  m.castShadow = true;
  return m;
}

// ---- Sky / lights ----
function setupSky(scene, mood) {
  const P = {
    night: { top: '#0a1430', mid: '#1c2f58', bot: '#34507e', fog: '#203458', fogD: 0.026, hemiSky: '#8fa8e0', hemiGnd: '#2c3a2c', hemiInt: 0.95, keyCol: '#a9c2ff', keyInt: 1.9, keyPos: [-14, 22, 10] },
    day: { top: '#4f9fe6', mid: '#98cdf6', bot: '#e2f2ff', fog: '#bfe0f8', fogD: 0.012, hemiSky: '#bfe0ff', hemiGnd: '#7a8f55', hemiInt: 1.25, keyCol: '#fff3df', keyInt: 2.15, keyPos: [-10, 16, 9] },
  }[mood];
  const skyTex = cachedTex(`sky_${mood}`, 64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, P.top); g.addColorStop(0.5, P.mid); g.addColorStop(0.8, P.bot); g.addColorStop(1, P.bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(140, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })));
  scene.fog = new THREE.FogExp2(P.fog, P.fogD);
  scene.add(new THREE.HemisphereLight(P.hemiSky, P.hemiGnd, P.hemiInt));
  const key = new THREE.DirectionalLight(P.keyCol, P.keyInt);
  key.position.set(...P.keyPos);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { near: 2, far: 80, left: -22, right: 22, top: 22, bottom: -22 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03;
  scene.add(key);
  const fill = new THREE.DirectionalLight(mood === 'night' ? '#5a74b8' : '#d8ecff', mood === 'night' ? 0.55 : 0.5);
  fill.position.set(12, 8, 14);
  scene.add(fill);

  const clouds = [];
  const cloudMat = std(mood === 'night' ? '#4a5f8c' : '#ffffff', 0.95);
  const rand = mulberry32(mood === 'night' ? 77 : 303);
  for (let i = 0; i < 7; i++) {
    const cg = new THREE.Group();
    for (const [x, y, z, sx, sy, sz] of [[0, 0, 0, 3.2, 1.3, 2], [-2, -0.25, 0.2, 2.2, 1, 1.7], [2.1, -0.2, -0.1, 2.4, 1.05, 1.8]]) {
      const m = new THREE.Mesh(new RoundedBoxGeometry(sx, sy, sz, 3, 0.45), cloudMat);
      m.position.set(x, y, z); cg.add(m);
    }
    cg.position.set((rand() - 0.5) * 80, 20 + rand() * 12, -70 + rand() * 40);
    cg.scale.setScalar(0.9 + rand());
    scene.add(cg);
    clouds.push({ mesh: cg, baseX: cg.position.x, sp: 0.2 + rand() * 0.2 });
  }
  return { clouds };
}

// ---- Props ----
function makeBamboo(x, z, seed = 1, h = 6) {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  const stalkMat = std('#6f9a3a', 0.7);
  const leafMat = std('#3f8a34', 0.85);
  for (let i = 0; i < 7; i++) {
    const sh = h * (0.7 + rand() * 0.4);
    const s = rbox(0.16, sh, 0.16, stalkMat, 0.05);
    const ox = (rand() - 0.5) * 1.1, oz = (rand() - 0.5) * 1.1;
    s.position.set(ox, sh / 2, oz);
    s.rotation.z = (rand() - 0.5) * 0.18; s.rotation.x = (rand() - 0.5) * 0.18;
    g.add(s);
    const leaf = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.9, 1.3, 3, 0.4), leafMat);
    leaf.position.set(ox * 1.3, sh - 0.2, oz * 1.3); leaf.castShadow = true;
    g.add(leaf);
  }
  g.position.set(x, 0, z);
  return g;
}

function makeHouse({ wall = '#efe2c4', door = '#7a4b2a', litWindow = false } = {}) {
  const g = new THREE.Group();
  const body = rbox(3.6, 2.5, 3.0, std(wall, 0.85), 0.08);
  body.position.y = 1.25; g.add(body);
  const roofMat = std('#ffffff', 0.7, { map: roofTileTex() });
  for (const s of [-1, 1]) {
    const slab = rbox(4.2, 0.18, 2.05, roofMat, 0.05);
    slab.position.set(0, 3.05, s * 0.78);
    slab.rotation.x = s * 0.62;
    g.add(slab);
  }
  const ridge = rbox(4.3, 0.22, 0.3, std('#8e3522', 0.7), 0.06);
  ridge.position.set(0, 3.62, 0); g.add(ridge);
  // gable fill
  const gable = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.6, 1.15, 4, 1), std(wall, 0.85));
  gable.rotation.y = Math.PI / 4; gable.scale.set(1.25, 1, 0.68);
  gable.position.set(0, 3.0, 0); g.add(gable);
  const d = rbox(0.95, 1.8, 0.1, std(door, 0.7), 0.03);
  d.position.set(-0.5, 0.92, 1.52); g.add(d);
  const win = rbox(0.9, 0.7, 0.08, litWindow ? std('#ffd27a', 0.4, { emissive: '#ffb347', emissiveIntensity: 1.2 }) : std('#3a4a63', 0.4), 0.03);
  win.position.set(0.95, 1.45, 1.52); g.add(win);
  const step = rbox(1.4, 0.16, 0.6, std('#9a9286', 0.9), 0.03);
  step.position.set(-0.5, 0.08, 1.85); g.add(step);
  g.userData.doorFront = new THREE.Vector3(-0.5, 1.3, 1.585); // local position for stuck note
  return g;
}

function makeVillageGate() {
  const g = new THREE.Group();
  const pillarMat = std('#d9cfb4', 0.85);
  const mossMat = std('#7d8f62', 0.9);
  for (const x of [-2.3, 2.3]) {
    const p = rbox(0.7, 3.4, 0.7, pillarMat, 0.05);
    p.position.set(x, 1.7, 0); g.add(p);
    const cap = rbox(0.95, 0.25, 0.95, mossMat, 0.05);
    cap.position.set(x, 3.5, 0); g.add(cap);
    const base = rbox(0.95, 0.35, 0.95, mossMat, 0.05);
    base.position.set(x, 0.17, 0); g.add(base);
  }
  const beam = rbox(5.6, 0.7, 0.6, pillarMat, 0.05);
  beam.position.set(0, 3.95, 0); g.add(beam);
  const roofMat = std('#ffffff', 0.7, { map: roofTileTex() });
  for (const s of [-1, 1]) {
    const slab = rbox(6.6, 0.16, 0.9, roofMat, 0.04);
    slab.position.set(0, 4.5, s * 0.32); slab.rotation.x = s * 0.55; g.add(slab);
  }
  const ridge = rbox(6.8, 0.2, 0.26, std('#8e3522', 0.7), 0.06);
  ridge.position.set(0, 4.72, 0); g.add(ridge);
  for (const x of [-3.35, 3.35]) {
    const curl = rbox(0.3, 0.4, 0.26, std('#8e3522', 0.7), 0.08);
    curl.position.set(x, 4.85, 0); curl.rotation.z = x > 0 ? -0.5 : 0.5; g.add(curl);
  }
  const sign = makeSignPanel(4.2, 0.58, 840, 116, (ctx, w, h) => {
    ctx.fillStyle = '#2b1e14'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f4d27a';
    ctx.font = '800 76px "BeVietnamPro", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('LÀNG GIẾNG ĐÁ', w / 2, h / 2 + 4, w - 40);
  }, '#5a3a22', 0.1);
  sign.position.set(0, 3.95, 0.34); g.add(sign);
  return g;
}

// ---- Blocky hen ----
function makeHen() {
  const g = new THREE.Group();
  const white = std('#f4f1ea', 0.8);
  const body = rbox(0.62, 0.5, 0.72, white, 0.1, 3); body.position.y = 0.32; g.add(body);
  const tail = rbox(0.34, 0.32, 0.16, white, 0.06); tail.position.set(0, 0.62, -0.36); tail.rotation.x = -0.4; g.add(tail);
  const headG = new THREE.Group(); headG.position.set(0, 0.72, 0.28); g.add(headG);
  const head = rbox(0.32, 0.32, 0.32, white, 0.06, 3); headG.add(head);
  const comb = rbox(0.08, 0.16, 0.22, std('#d8312b', 0.6), 0.03); comb.position.set(0, 0.22, 0.02); headG.add(comb);
  const beak = rbox(0.12, 0.08, 0.12, std('#f2b01e', 0.5), 0.02); beak.position.set(0, -0.02, 0.2); headG.add(beak);
  const wattle = rbox(0.07, 0.1, 0.05, std('#d8312b', 0.6), 0.02); wattle.position.set(0, -0.12, 0.17); headG.add(wattle);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#141416' });
  const eyes = [];
  for (const x of [-0.165, 0.165]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), eyeMat);
    e.position.set(x, 0.05, 0.07); headG.add(e); eyes.push(e);
  }
  const wings = [];
  for (const x of [-0.33, 0.33]) {
    const w = rbox(0.08, 0.34, 0.5, std('#e6e1d6', 0.8), 0.04);
    w.position.set(x, 0.36, -0.02); g.add(w); wings.push(w);
  }
  return { root: g, headG, eyes, wings };
}

function eggTexture() {
  return cachedTex('egg', 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#efe4cf'; ctx.fillRect(0, 0, w, h);
    const rand = mulberry32(5);
    for (let i = 0; i < 300; i++) { ctx.fillStyle = 'rgba(190,160,120,0.25)'; ctx.fillRect(rand() * w, rand() * h, 2, 2); }
    ctx.fillStyle = '#7a0d12';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 54px "BeVietnamPro", sans-serif';
    ctx.fillText('ĐI ĐI', w * 0.25, h * 0.5); // u = 0.25 faces +Z
  });
}
function makeEgg(withText = true) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 28, 20),
    withText ? new THREE.MeshStandardMaterial({ map: eggTexture(), roughness: 0.55 }) : std('#fbfaf6', 0.35)
  );
  m.scale.set(1, 1.28, 1);
  m.castShadow = true;
  return m;
}

function buildBaNam() {
  const av = makeBlockyAvatar({
    id: 'ba_nam', shirt: '#8a5a3c', pants: '#2a2a2e', shoes: '#5a4632',
    skin: '#D6C8B8', hair: 'none', top: 'jacket', face: 'neutral',
  });
  // khăn rằn: checkered scarf wrapped over the head
  const checker = cachedTex('khanran', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f2f0ea'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d1f24';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2 === 0) ctx.fillRect(x * 16, y * 16, 16, 16);
  });
  const scarfMat = new THREE.MeshStandardMaterial({ map: checker, roughness: 0.85 });
  const top = rbox(0.5, 0.14, 0.5, scarfMat, 0.04); top.position.set(0, 0.43, -0.01);
  const back = rbox(0.5, 0.32, 0.12, scarfMat, 0.03); back.position.set(0, 0.28, -0.2);
  const knot = rbox(0.14, 0.12, 0.12, scarfMat, 0.03); knot.position.set(0.2, 0.47, 0.12); knot.rotation.z = -0.4;
  const greyFringe = rbox(0.46, 0.05, 0.05, std('#c9c9c9', 0.6), 0.02); greyFringe.position.set(0, 0.37, 0.22);
  av.headPivot.add(top, back, knot, greyFringe);
  return av;
}

// ============================================================================
// SET 1: villageNight
// ============================================================================
function buildVillageNight() {
  const scene = new THREE.Scene();
  const { clouds } = setupSky(scene, 'night');

  const grass = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), std('#ffffff', 0.95, { map: grassTex() }));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 80), std('#ffffff', 0.92, { map: dirtTex() }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.015, -10); road.receiveShadow = true; scene.add(road);
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(40, 3.2), std('#ffffff', 0.92, { map: dirtTex(10, 1) }));
  lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.016, -10.4); lane.receiveShadow = true; scene.add(lane);

  const gate = makeVillageGate(); gate.position.set(0, 0, -3.2); scene.add(gate);

  // Row of 4 houses behind the gate, facing +Z
  const houses = [];
  const specs = [[-9, '#e8dcc0', false], [-4.4, '#efe2c4', true], [4.4, '#f1e6c9', false], [9, '#e2d6bb', true]];
  for (const [x, wall, lit] of specs) {
    const h = makeHouse({ wall, litWindow: lit });
    h.position.set(x, 0, -14);
    scene.add(h); houses.push(h);
  }
  // Notes stuck on every door
  const doorNotes = houses.map((h) => {
    const n = makeNote(1);
    const p = h.userData.doorFront.clone().add(h.position);
    n.position.copy(p); n.position.z += 0.02;
    n.rotation.z = (h.position.x % 3) * 0.04;
    scene.add(n);
    return n;
  });

  // Bamboo + banyan-ish blob trees
  for (const [x, z, s] of [[-5.2, -2.6, 11], [5.4, -2.2, 12], [-13.5, -9, 13], [13.5, -8.5, 14], [-7, -19, 15], [7, -19.5, 16]]) {
    scene.add(makeBamboo(x, z, s));
  }

  // Moon
  const moon = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff4d2', fog: false }));
  moon.position.set(-18, 30, -70); scene.add(moon);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(5.2, 24, 16), new THREE.MeshBasicMaterial({ color: '#c8d6ff', transparent: true, opacity: 0.18, fog: false }));
  halo.position.copy(moon.position); scene.add(halo);

  // Warm lamp glows from lit windows
  for (const h of [houses[1], houses[3]]) {
    const pl = new THREE.PointLight('#ffb05a', 3.0, 7, 2);
    pl.position.set(h.position.x + 0.95, 1.5, -12.1); scene.add(pl);
  }

  // Falling note (s02) — starts above, flutters onto house[2]'s door
  const flyNote = makeNote(1);
  scene.add(flyNote);
  const flyTarget = houses[2].userData.doorFront.clone().add(houses[2].position);
  flyTarget.z += 0.03;
  doorNotes[2].visible = false; // replaced by the flying one

  // Drifting leaves
  const leafMat = std('#7aa04a', 0.8, { side: THREE.DoubleSide });
  const leaves = [];
  const lr = mulberry32(99);
  for (let i = 0; i < 26; i++) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), leafMat);
    l.userData = { x0: (lr() - 0.5) * 12, y0: 0.4 + lr() * 4, z0: -1 - lr() * 12, sp: 0.8 + lr() * 1.2, ph: lr() * 6 };
    scene.add(l); leaves.push(l);
  }

  function update(localTime, actorMap, frameIndex, globalTime, shot) {
    const st = shot.state || {};
    const mode = st.mode || 'gate';
    for (const c of clouds) c.mesh.position.x = c.baseX + Math.sin(globalTime * 0.05 + c.sp * 9) * 2.5;
    for (const l of leaves) {
      const u = l.userData;
      const x = ((u.x0 + globalTime * u.sp * 1.6 + 8) % 16) - 8;
      l.position.set(x, u.y0 + Math.sin(globalTime * 2 + u.ph) * 0.3, u.z0);
      l.rotation.set(globalTime * 3 + u.ph, globalTime * 2, u.ph);
    }

    // Flying note: before landing it tumbles in the wind; after, it is stuck to the door
    const landAt = st.landAt ?? 1.8;
    if (mode === 'gate') {
      // Note blows through the gate at the start of the hook
      const u = clamp(localTime / 3.0, 0, 1);
      flyNote.position.set(lerp(-3.5, 2.5, u), 2.4 + Math.sin(localTime * 4) * 0.35, lerp(-1.5, -2.2, u));
      flyNote.rotation.set(Math.sin(localTime * 5) * 0.8, localTime * 2.2, Math.cos(localTime * 4) * 0.6);
    } else if (mode === 'noteFall' && localTime < landAt) {
      const u = easeOutCubic(clamp(localTime / landAt, 0, 1));
      flyNote.position.set(
        lerp(flyTarget.x + 1.4, flyTarget.x, u) + Math.sin(localTime * 6) * 0.25 * (1 - u),
        lerp(flyTarget.y + 2.2, flyTarget.y, u),
        lerp(flyTarget.z + 1.6, flyTarget.z, u)
      );
      flyNote.rotation.set(Math.sin(localTime * 7) * 0.9 * (1 - u), Math.sin(localTime * 5) * 1.2 * (1 - u), Math.cos(localTime * 6) * 0.7 * (1 - u));
    } else {
      flyNote.position.copy(flyTarget);
      // Stuck note flaps slightly in the wind
      flyNote.rotation.set(Math.sin(globalTime * 6) * 0.06, 0, 0.05);
    }
    for (const n of doorNotes) if (n.visible) n.rotation.x = Math.sin(globalTime * 5 + n.position.x) * 0.06;
  }

  return { scene, update, lightingCtx: {} };
}

// ============================================================================
// SET 2: yardDay — sân nhà bà Năm
// ============================================================================
function buildYardDay() {
  const scene = new THREE.Scene();
  const { clouds } = setupSky(scene, 'day');

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), std('#ffffff', 0.95, { map: grassTex() }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), std('#ffffff', 0.92, { map: yardTex() }));
  yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.012, -0.5); yard.receiveShadow = true; scene.add(yard);

  // House back wall
  const house = makeHouse({ wall: '#f1e3c2' });
  house.position.set(0.6, 0, -5.4); house.scale.setScalar(1.35); scene.add(house);

  // Bamboo fence
  const fenceMat = std('#b99a5a', 0.85);
  for (let i = 0; i < 26; i++) {
    const p = rbox(0.12, 1.2, 0.12, fenceMat, 0.04);
    p.position.set(-6 + i * 0.48, 0.6, -3.2); scene.add(p);
  }
  for (const y of [0.45, 0.95]) {
    const rail = rbox(12.4, 0.08, 0.08, fenceMat, 0.03); rail.position.set(0, y, -3.12); scene.add(rail);
  }

  // Chicken coop (open front) on legs
  const wood = std('#8c5f36', 0.8);
  const coop = new THREE.Group(); coop.position.set(-1.7, 0, -1.2); scene.add(coop);
  for (const [x, z] of [[-0.75, -0.55], [0.75, -0.55], [-0.75, 0.55], [0.75, 0.55]]) {
    const leg = rbox(0.12, 0.45, 0.12, wood, 0.03); leg.position.set(x, 0.22, z); coop.add(leg);
  }
  const floor = rbox(1.7, 0.1, 1.3, wood, 0.03); floor.position.y = 0.48; coop.add(floor);
  const backW = rbox(1.7, 1.1, 0.08, wood, 0.03); backW.position.set(0, 1.05, -0.62); coop.add(backW);
  for (const x of [-0.82, 0.82]) { const sw = rbox(0.08, 1.1, 1.3, wood, 0.03); sw.position.set(x, 1.05, 0); coop.add(sw); }
  const cRoof = rbox(2.0, 0.1, 1.6, std('#ffffff', 0.7, { map: roofTileTex() }), 0.03);
  cRoof.position.set(0, 1.66, 0.05); cRoof.rotation.x = 0.16; coop.add(cRoof);
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 14), std('#e2c25e', 0.95));
  straw.position.set(0, 0.6, 0.05); straw.receiveShadow = true; coop.add(straw);
  const coopSign = makeSignPanel(0.9, 0.26, 360, 104, (ctx, w, h) => {
    ctx.fillStyle = '#f6efe0'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3a2614'; ctx.font = '800 58px "BeVietnamPro", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('GÀ BÀ NĂM', w / 2, h / 2 + 3, w - 20);
  }, '#6b4a2c', 0.05);
  coopSign.position.set(0, 1.45, 0.7); coop.add(coopSign);

  const hen = makeHen();
  hen.root.position.set(0, 0.62, 0.0); coop.add(hen.root);

  // The egg: lives in world space so it can be handed around
  const egg = makeEgg(true); scene.add(egg);
  const eggPeeled = makeEgg(false); scene.add(eggPeeled);
  const nestEggPos = new THREE.Vector3(-1.7, 0.78, -0.72);

  // Clay stove (3 kiềng blocks) + pot + fire
  const stove = new THREE.Group(); stove.position.set(1.9, 0, -1.3); scene.add(stove);
  const clay = std('#a65a36', 0.9);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const b = rbox(0.22, 0.36, 0.22, clay, 0.05); b.position.set(Math.cos(a) * 0.3, 0.18, Math.sin(a) * 0.3); stove.add(b);
  }
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.42, 20), std('#3a3c42', 0.45, { metalness: 0.3 }));
  pot.position.y = 0.58; pot.castShadow = true; stove.add(pot);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.38, 20), std('#cfe6ee', 0.2));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.77; stove.add(water);
  const fireMat = std('#ff8a2a', 0.5, { emissive: '#ff6a00', emissiveIntensity: 2.2 });
  const flames = [];
  for (let i = 0; i < 4; i++) {
    const f = rbox(0.14, 0.2, 0.14, fireMat, 0.05); f.position.set((i - 1.5) * 0.1, 0.12, 0); stove.add(f); flames.push(f);
  }
  const fireLight = new THREE.PointLight('#ff8a3a', 2.2, 4, 2); fireLight.position.set(0, 0.3, 0.3); stove.add(fireLight);
  const steamMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.55 });
  const steam = [];
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.22, 0.22, 2, 0.1), steamMat);
    stove.add(s); steam.push(s);
  }
  const splash = [];
  for (let i = 0; i < 10; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), std('#d6eef6', 0.2));
    d.visible = false; stove.add(d); splash.push(d);
  }

  // Banana plant
  const banana = new THREE.Group(); banana.position.set(4.6, 0, -2.4); scene.add(banana);
  const trunk = rbox(0.34, 2.2, 0.34, std('#7f9a4a', 0.8), 0.08); trunk.position.y = 1.1; banana.add(trunk);
  for (let i = 0; i < 5; i++) {
    const leaf = rbox(0.5, 0.06, 2.0, std('#4fa043', 0.8), 0.03);
    const a = (i / 5) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.7, 2.3, Math.sin(a) * 0.7);
    leaf.rotation.y = -a + Math.PI / 2; leaf.rotation.x = 0.5;
    banana.add(leaf);
  }

  const baNam = buildBaNam(); scene.add(baNam.root);
  const handEgg = makeEgg(true); handEgg.position.set(0, -0.82, 0.12); baNam.armR.add(handEgg);
  const handPeeled = makeEgg(false); handPeeled.position.set(0, -0.82, 0.12); baNam.armR.add(handPeeled);

  function update(localTime, actorMap, frameIndex, globalTime, shot) {
    const st = shot.state || {};
    const mode = st.mode || 'lay';
    for (const c of clouds) c.mesh.position.x = c.baseX + Math.sin(globalTime * 0.05 + c.sp * 9) * 2.5;

    // fire + steam
    flames.forEach((f, i) => { f.scale.y = 0.8 + Math.abs(Math.sin(globalTime * 9 + i * 1.7)) * 0.7; });
    fireLight.intensity = 1.9 + Math.sin(globalTime * 13) * 0.4;
    steam.forEach((s, i) => {
      const u = ((globalTime * 0.45 + i / steam.length) % 1);
      s.position.set(Math.sin(i * 2.1 + globalTime) * 0.12, 0.85 + u * 1.3, Math.cos(i * 1.3) * 0.1);
      s.scale.setScalar(0.6 + u * 1.2);
      s.visible = true;
    });

    // Defaults
    egg.visible = false; eggPeeled.visible = false; handEgg.visible = false; handPeeled.visible = false;
    splash.forEach((d) => { d.visible = false; });
    hen.root.position.y = 0.62; hen.headG.rotation.set(0, 0, 0);
    hen.wings.forEach((w) => { w.rotation.z = 0; });
    hen.eyes.forEach((e) => e.scale.setScalar(1));

    if (mode === 'lay' || mode === 'eggCu') {
      baNam.root.position.set(0.15, 0, 0.35);
      baNam.root.rotation.y = mode === 'lay' ? -0.75 : -0.35;
      const layAt = st.layAt ?? 1.6;
      const laid = mode === 'eggCu' || localTime >= layAt;
      if (mode === 'lay' && !laid) {
        // hen strains: bob + wing flaps
        hen.root.position.y = 0.62 + Math.abs(Math.sin(localTime * 10)) * 0.05;
        hen.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.abs(Math.sin(localTime * 12)) * 0.5; });
      }
      if (laid) {
        const dt = mode === 'eggCu' ? 9 : localTime - layAt;
        // hen hops up startled, egg pops out to the coop lip
        hen.root.position.y = 0.62 + (dt < 0.5 ? Math.sin((dt / 0.5) * Math.PI) * 0.35 : 0);
        hen.eyes.forEach((e) => e.scale.setScalar(1.6));
        hen.headG.rotation.y = mode === 'eggCu' ? 0.5 : 0;
        egg.visible = true;
        const u = easeOutBack(clamp(dt / 0.45, 0, 1));
        egg.position.set(nestEggPos.x, lerp(0.7, nestEggPos.y, u), lerp(-1.1, nestEggPos.z, u));
        egg.rotation.set(0, 0, mode === 'eggCu' ? 0 : Math.sin(dt * 8) * 0.25 * Math.max(0, 1 - dt));
      }
      const face = mode === 'eggCu' ? 'sweat_shock' : (laid ? 'shocked' : 'neutral');
      baNam.update(globalTime, { pose: laid ? 'shocked_up' : 'idle', faceName: face });
    } else if (mode === 'pot') {
      baNam.root.position.set(0.95, 0, -0.55);
      baNam.root.rotation.y = 0.55;
      const dropAt = st.dropAt ?? 0.7;
      baNam.update(globalTime, { pose: 'point', faceName: 'sweat_shock' });
      if (localTime < dropAt) {
        handEgg.visible = true;
        baNam.armR.rotation.x = -1.2 - Math.sin(localTime * 30) * 0.05; // trembling hand over the pot
      } else {
        const dt = localTime - dropAt;
        egg.visible = dt < 0.35;
        const u = clamp(dt / 0.35, 0, 1);
        const start = new THREE.Vector3();
        handEgg.getWorldPosition(start);
        egg.position.set(lerp(start.x, 1.9, u), lerp(start.y, 0.8, u * u), lerp(start.z, -1.3, u));
        if (dt >= 0.3 && dt < 1.0) {
          splash.forEach((d, i) => {
            const a = (i / splash.length) * Math.PI * 2;
            const k = (dt - 0.3) / 0.7;
            d.visible = true;
            d.position.set(Math.cos(a) * 0.12 * (1 + k * 3), 0.8 + Math.sin(k * Math.PI) * 0.5, Math.sin(a) * 0.12 * (1 + k * 3));
          });
        }
      }
    } else if (mode === 'eat') {
      baNam.root.position.set(0.95, 0, -0.35);
      baNam.root.rotation.y = 0.2;
      baNam.update(globalTime, { pose: 'idle', faceName: 'smug' });
      // raise peeled egg to the mouth and take bites
      baNam.armR.rotation.set(-2.0, 0, -0.45);
      handPeeled.visible = true;
      const bites = Math.floor(clamp((localTime - 0.6) / 0.55, 0, 3));
      const s = [1, 0.78, 0.55, 0.0][bites];
      handPeeled.scale.set(s, 1.28 * s, s);
      baNam.headPivot.rotation.x = Math.sin(localTime * 14) * 0.04; // chewing nod
    }
  }

  return { scene, update, lightingCtx: {} };
}

export const SETS = {
  villageNight: buildVillageNight,
  yardDay: buildYardDay,
};
