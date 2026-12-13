import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createPaintedMaterial, addInkOutline } from '@engine/materials/painted.js';
import {
  createGodRayMesh,
  createParticleField,
  createFloorCracks,
  createDebrisBurst,
  createImpactBurst,
  createSmokePlume,
  createPaintedClouds,
  createStressCracks,
  createStreakField,
  createGroundBlobShadow,
} from '@engine/fx/fx.js';
import { mulberry32, clamp, lerp, easeOutBack, easeOutCubic } from '@engine/prng.js';

// ============================================================================
// EPISODE: "Đồ Rơi Hóa Khổng Lồ" (Stickman 3D × 6-Act Fictional Town Story)
// 4 Distinct Stylized Painted 3D Sets:
//   1. townSquare        — Intro kẹo mút ×10, Ông Thị Trưởng thả 500k trùm Tòa Thị Chính, Giường Công Cộng
//   2. dadKitchen        — Bếp gia đình & hạt tiêu hóa bóng bowling đâm vỡ tủ lạnh + khói cay
//   3. schoolAndWorkshop — Hầm cục tẩy khổng lồ, Nam Tay Keo bị Quân chê, Xưởng mộc ấm áp ông nội
//   4. clockTowerStorm   — Tháp đồng hồ 4 tầng bão dông, xe cứu hỏa kẹt cục tẩy, cú thả gối ×10 → ×100
// ============================================================================

function makeSkyDome(topHex, midHex, botHex) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, topHex);
  g.addColorStop(0.52, midHex);
  g.addColorStop(0.86, botHex);
  g.addColorStop(1.0, botHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(120, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
}

function makePaintedFloor(size, baseHex, darkHex, pattern = 'tile', rep = 12) {
  const mat = createPaintedMaterial({ color: baseHex, accent: darkHex, pattern, roughness: 0.86, repeat: [rep, rep] });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}

function makePaintedSign(w, h, bg, fg, title, subtitle = '', border = '#ffd84a') {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 768, 256);
  ctx.strokeStyle = border; ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 748, 236);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.font = '800 66px "BeVietnamPro", sans-serif';
  ctx.fillText(title, 384, subtitle ? 94 : 128, 700);
  if (subtitle) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 40px "BeVietnamPro", sans-serif';
    ctx.fillText(subtitle, 384, 184, 700);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sideMat = new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.8 });
  const board = new THREE.Mesh(
    new RoundedBoxGeometry(w, h, 0.14, 2, 0.03),
    [sideMat, sideMat, sideMat, sideMat, new THREE.MeshBasicMaterial({ map: tex }), sideMat]
  );
  addInkOutline(board, 1.03);
  return board;
}

function makeLightRig(scene, keyHex = '#fff1d0', keyInt = 2.2, fillHex = '#7ba8e8', fillInt = 0.85, ambInt = 0.78) {
  const amb = new THREE.AmbientLight('#ffffff', ambInt);
  const hemi = new THREE.HemisphereLight('#d9ebff', '#5e4c3e', 0.65);
  const key = new THREE.DirectionalLight(keyHex, keyInt);
  key.position.set(8, 14, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const fill = new THREE.DirectionalLight(fillHex, fillInt);
  fill.position.set(-9, 8, -6);
  scene.add(amb, hemi, key, fill);
  return { ambient: amb, hemi, key, fill };
}

function makeTownHouse(w, h, d, wallHex, roofHex) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(w, h, d, 2, 0.05),
    createPaintedMaterial({ color: wallHex, accent: '#3a302b', pattern: 'plaster', roughness: 0.85, repeat: [2, 2] })
  );
  body.position.y = h * 0.5;
  body.castShadow = true; body.receiveShadow = true;
  addInkOutline(body, 1.02);
  g.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.42, 4),
    createPaintedMaterial({ color: roofHex, accent: '#2b1b18', pattern: 'wood', roughness: 0.78, repeat: [2, 2] })
  );
  roof.position.y = h + h * 0.20;
  roof.rotation.y = Math.PI / 4;
  addInkOutline(roof, 1.02);
  g.add(roof);

  const winMat = new THREE.MeshBasicMaterial({ color: '#ffe8a3' });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#3b2b23', roughness: 0.8 });
  for (const wx of [-w * 0.24, w * 0.24]) {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.12), frameMat);
    wf.position.set(wx, h * 0.62, d * 0.5 + 0.03);
    const wg = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.76, 0.14), winMat);
    wg.position.set(wx, h * 0.62, d * 0.5 + 0.04);
    g.add(wf, wg);
  }
  const door = new THREE.Mesh(new RoundedBoxGeometry(0.86, 1.55, 0.14, 2, 0.03), frameMat);
  door.position.set(0, 0.78, d * 0.5 + 0.03);
  g.add(door);
  return g;
}

function makeTree(scale = 1.0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 1.8, 8),
    createPaintedMaterial({ color: '#6b4732', accent: '#3d271a', pattern: 'wood', roughness: 0.9, repeat: [1, 2] })
  );
  trunk.position.y = 0.9;
  addInkOutline(trunk, 1.04);
  g.add(trunk);
  const foliageMat = createPaintedMaterial({ color: '#4c9952', accent: '#2c6633', pattern: 'plaster', roughness: 0.85, repeat: [2, 2] });
  for (const [x, y, z, r] of [[0, 2.35, 0, 0.95], [-0.55, 1.95, 0.2, 0.68], [0.58, 1.98, -0.1, 0.72]]) {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), foliageMat);
    b.position.set(x, y, z);
    addInkOutline(b, 1.03);
    g.add(b);
  }
  g.scale.setScalar(scale);
  return g;
}

// Striped red-and-white swirl lollipop prop (scales from tiny to 4m giant!)
function makeLollipop() {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 2.2, 10),
    new THREE.MeshStandardMaterial({ color: '#f7f2e8', roughness: 0.65 })
  );
  stick.position.y = 1.1;
  addInkOutline(stick, 1.06);

  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff7f0'; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#e63946'; ctx.lineWidth = 28;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 7; a += 0.12) {
    const r = a * 5.2;
    const px = 128 + Math.cos(a) * r;
    const py = 128 + Math.sin(a) * r;
    if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 0.28, 24),
    [
      new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.45 }),
      new THREE.MeshBasicMaterial({ map: tex }),
      new THREE.MeshBasicMaterial({ map: tex }),
    ]
  );
  head.rotation.x = Math.PI / 2;
  head.position.y = 2.65;
  addInkOutline(head, 1.04);

  g.add(stick, head);
  return g;
}

// Painted Vietnamese 500.000đ bill canvas texture (used tiny in Mayor's hand AND giant draped over Town Hall!)
function makeBanknoteMesh(w, h, segsW = 12, segsH = 6) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5bb8d4'; ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#7ad0e8'; ctx.fillRect(18, 18, 476, 220);
  ctx.strokeStyle = '#1f5e75'; ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 484, 228);
  // Decorative oval center
  ctx.fillStyle = '#d9f4fc';
  ctx.beginPath(); ctx.ellipse(256, 128, 118, 72, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1f5e75'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = '#144459';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 58px "BeVietnamPro", sans-serif';
  ctx.fillText('500.000', 256, 114);
  ctx.font = '800 32px "BeVietnamPro", sans-serif';
  ctx.fillText('ĐỒNG', 256, 166);
  // Corner numbers
  ctx.font = '800 28px "BeVietnamPro", sans-serif';
  ctx.fillText('500K', 64, 52); ctx.fillText('500K', 448, 208);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(w, h, segsW, segsH);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}

// Fluffy quilted white-cream cotton pillow with crisp painted seams (never blooms out!)
function makePillow(w = 1.0, h = 0.42, d = 0.72, glow = false) {
  const g = new THREE.Group();
  const baseMat = glow
    ? new THREE.MeshStandardMaterial({ color: '#f7f1e3', emissive: '#ffdf9e', emissiveIntensity: 0.16, roughness: 0.88 })
    : createPaintedMaterial({ color: '#ede4d5', accent: '#c9bca8', pattern: 'fabric', roughness: 0.94, repeat: [3, 3] });
  const core = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d) * 0.42), baseMat);
  core.castShadow = true; core.receiveShadow = true;
  addInkOutline(core, 1.035);
  g.add(core);

  // Subtle painted blue-gold piping trim around middle edge so giant pillow silhouette pops cleanly!
  const pipingMat = new THREE.MeshStandardMaterial({ color: '#6b9ac4', roughness: 0.8 });
  const piping = new THREE.Mesh(new RoundedBoxGeometry(w * 1.02, h * 0.12, d * 1.02, 2, 0.03), pipingMat);
  addInkOutline(piping, 1.02);
  g.add(piping);

  // Soft corner puffs for unmistakable pillow silhouette!
  const cornerMat = new THREE.MeshStandardMaterial({ color: '#e5dac7', roughness: 0.92 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(h * 0.30, 10, 8), cornerMat);
      tuft.position.set(sx * w * 0.46, 0, sz * d * 0.44);
      tuft.scale.set(1.1, 0.65, 1.1);
      addInkOutline(tuft, 1.04);
      g.add(tuft);
    }
  }
  // Distinct quilted button dimples on top face
  const buttonMat = new THREE.MeshStandardMaterial({ color: '#8f8270', roughness: 0.85 });
  for (const bx of [-w * 0.24, 0, w * 0.24]) {
    for (const bz of [-d * 0.16, d * 0.16]) {
      const dimple = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.08, h * 0.08, 0.05, 10), buttonMat);
      dimple.position.set(bx, h * 0.49, bz);
      g.add(dimple);
    }
  }
  return g;
}

// Giant blue-wrapper white pencil eraser block with arched pedestrian tunnel!
function makeGiantEraser(withTunnel = true) {
  const g = new THREE.Group();
  const rubberMat = createPaintedMaterial({ color: '#f5f2eb', accent: '#d6cfc2', pattern: 'plaster', roughness: 0.88, repeat: [2, 2] });
  const sleeveMat = createPaintedMaterial({ color: '#2b6cb0', accent: '#1a4373', pattern: 'fabric', roughness: 0.75, repeat: [2, 2] });

  if (withTunnel) {
    // Left pillar, right pillar, and thick top bridge forming a clean open arch tunnel!
    const leftP = new THREE.Mesh(new RoundedBoxGeometry(1.55, 3.6, 2.8, 2, 0.08), rubberMat);
    leftP.position.set(-1.72, 1.8, 0);
    const rightP = new THREE.Mesh(new RoundedBoxGeometry(1.55, 3.6, 2.8, 2, 0.08), rubberMat);
    rightP.position.set(1.72, 1.8, 0);
    const topB = new THREE.Mesh(new RoundedBoxGeometry(5.0, 1.35, 2.84, 2, 0.08), rubberMat);
    topB.position.set(0, 2.95, 0);
    addInkOutline(leftP, 1.02); addInkOutline(rightP, 1.02); addInkOutline(topB, 1.02);
    // Dark tunnel backing shadow
    const tunnelDark = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 2.28, 2.55),
      new THREE.MeshBasicMaterial({ color: '#1a1e26' })
    );
    tunnelDark.position.set(0, 1.14, -0.05);
    g.add(leftP, rightP, topB, tunnelDark);
  } else {
    const block = new THREE.Mesh(new RoundedBoxGeometry(4.8, 3.4, 2.6, 3, 0.14), rubberMat);
    block.position.set(0, 1.7, 0);
    addInkOutline(block, 1.02);
    g.add(block);
  }

  // Blue paper sleeve band around upper portion + printed label "TẨY BÚT CHÌ"
  const band = new THREE.Mesh(new RoundedBoxGeometry(5.12, 1.25, 2.94, 2, 0.05), sleeveMat);
  band.position.set(0, 2.98, 0);
  addInkOutline(band, 1.02);
  const label = makePaintedSign(3.6, 0.84, '#1b4f8c', '#ffe36e', 'TẨY BÚT CHÌ', 'BỊ RƠI 1 LẦN', '#ffffff');
  label.position.set(0, 3.0, 1.48);
  g.add(band, label);
  return g;
}

// Bulky yellow rubber sticky gloves attached to Nam's left/right hands (outside body, never blocking face!)
function makeStickyGlovesPair() {
  const g = new THREE.Group();
  const gloveMat = createPaintedMaterial({ color: '#f5c724', accent: '#c9930e', pattern: 'fabric', roughness: 0.65, repeat: [2, 2] });
  const glueMat = new THREE.MeshStandardMaterial({ color: '#fff3a1', emissive: '#ffde59', emissiveIntensity: 0.25, roughness: 0.25 });
  for (const sx of [-1, 1]) {
    const mitt = new THREE.Group();
    const palm = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.34, 0.24, 3, 0.08), gloveMat);
    addInkOutline(palm, 1.06);
    const drip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glueMat);
    drip.position.set(0, -0.16, 0.06);
    drip.scale.set(0.8, 1.4, 0.8);
    mitt.add(palm, drip);
    mitt.position.set(sx * 0.44, 0.72, 0.12);
    g.add(mitt);
  }
  return g;
}

// ============================================================================
// SET 1: TOWN SQUARE (Intro Lollipop ×10, Mayor 500k Bill, Public Bed Finale)
// ============================================================================
function buildTownSquare() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#b8d6f0', 0.013);
  const daySky = makeSkyDome('#4f93e0', '#9cc8f2', '#e8f1fa');
  const sunsetSky = makeSkyDome('#ff8f54', '#ffc77d', '#fff0c7');
  sunsetSky.visible = false;
  scene.add(daySky, sunsetSky);
  const lightingCtx = makeLightRig(scene, '#fff3d6', 2.25, '#8bb9f0', 0.82, 0.84);

  scene.add(makePaintedFloor(48, '#c7b8a3', '#8c7d6b', 'tile', 16));

  // Colorful painted town square backdrop + Town Hall
  const townHall = makeTownHouse(6.4, 6.2, 4.4, '#e3ebf5', '#345278');
  townHall.position.set(0, 0, -9.2);
  scene.add(townHall);
  const hallSign = makePaintedSign(4.2, 0.92, '#223859', '#ffd84a', 'TÒA THỊ CHÍNH', '', '#ffd84a');
  hallSign.position.set(0, 4.8, -6.9);
  scene.add(hallSign);

  const sideHouses = [
    [-7.8, -7.8, 4.4, 5.0, 3.6, '#f2d399', '#b84a39', 0.25],
    [7.8, -7.8, 4.4, 5.0, 3.6, '#f2c1b6', '#8f3d38', -0.25],
    [-10.4, -2.0, 4.0, 4.6, 3.6, '#cde0c9', '#4f7356', 0.65],
    [10.4, -2.0, 4.0, 4.6, 3.6, '#eddcb9', '#9c5233', -0.65],
  ];
  for (const [x, z, w, h, d, wc, rc, ry] of sideHouses) {
    const hMesh = makeTownHouse(w, h, d, wc, rc);
    hMesh.position.set(x, 0, z);
    hMesh.rotation.y = ry;
    scene.add(hMesh);
  }
  for (const [x, z, sc] of [[-5.2, -4.6, 1.0], [5.4, -4.8, 1.05], [-7.0, 2.2, 0.92]]) {
    const t = makeTree(sc); t.position.set(x, 0, z); scene.add(t);
  }

  // ---- MODE 1: INTRO LOLLIPOP ×10 ----
  const introGroup = new THREE.Group();
  const ruleSign = makePaintedSign(4.5, 1.25, '#2b3a55', '#ffd84a', 'RƠI = TO ×10', 'KHÔNG THỂ THU NHỎ!', '#ff6b5c');
  ruleSign.position.set(0, 5.85, -4.4);
  const lollipop = makeLollipop();
  lollipop.position.set(-0.25, 0, -0.3);
  const introImpact = createImpactBurst([-0.25, 0.45, -0.3], '#ffdc5c');
  const introCracks = createFloorCracks([-0.25, 0.03, -0.3], 201);
  introCracks.scale.setScalar(1.4);
  introGroup.add(ruleSign, lollipop, introImpact, introCracks);
  scene.add(introGroup);

  // ---- MODE 2: MAYOR 500K BILL ----
  const mayorGroup = new THREE.Group();
  const stage = new THREE.Mesh(
    new RoundedBoxGeometry(4.2, 0.55, 2.6, 2, 0.05),
    createPaintedMaterial({ color: '#7d4e38', accent: '#4a2d1f', pattern: 'wood', roughness: 0.85, repeat: [3, 1] })
  );
  stage.position.set(0, 0.275, -1.2);
  addInkOutline(stage, 1.02);
  const smallBill = makeBanknoteMesh(0.42, 0.21, 2, 2);
  smallBill.position.set(0.35, 1.45, -1.0);
  const giantBill = makeBanknoteMesh(8.0, 4.1, 16, 8);
  giantBill.position.set(0, 5.15, -4.8);
  giantBill.rotation.x = -0.18;
  const billBurst = createImpactBurst([0.35, 0.85, -1.0], '#6ce0ff');
  mayorGroup.add(stage, smallBill, giantBill, billBurst);
  scene.add(mayorGroup);

  // ---- MODE 3: PUBLIC BED FINALE ----
  const finaleGroup = new THREE.Group();
  const publicPillow = makePillow(4.0, 1.48, 2.8, false);
  publicPillow.position.set(0, 0.74, -0.4);
  const bedSign = makePaintedSign(3.6, 1.0, '#223859', '#ffe36e', 'GIƯỜNG CÔNG CỘNG', 'LỚN NHẤT THẾ GIỚI', '#ffd84a');
  bedSign.position.set(0, 4.45, -2.2);
  const signPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 8), new THREE.MeshStandardMaterial({ color: '#5c3c24' }));
  signPostL.position.set(-1.45, 2.1, -2.2);
  const signPostR = signPostL.clone(); signPostR.position.x = 1.45;
  // Crisp small floating "Z" snooze badges cleanly to the right of Mayor, below bedSign!
  const zzzBubbles = [];
  for (let i = 0; i < 3; i++) {
    const zCard = makePaintedSign(0.38 + i * 0.07, 0.34 + i * 0.05, '#2b4a78', '#ffe875', 'Z', '', '#ffd84a');
    zCard.position.set(0.75 + i * 0.34, 2.35 + i * 0.35, 0.15);
    finaleGroup.add(zCard);
    zzzBubbles.push(zCard);
  }
  const warmRay = createGodRayMesh({ color: '#ffd87a', opacity: 0.24, height: 14, bottomRadius: 4.5 });
  warmRay.position.set(-2.5, 6.5, -3.5);
  warmRay.rotation.z = -0.32;
  finaleGroup.add(publicPillow, bedSign, signPostL, signPostR, warmRay);
  scene.add(finaleGroup);

  const dust = createParticleField({ count: 45, bounds: [14, 6, 12], center: [0, 3, -1], color: '#fff7de', size: 0.09, seed: 101 });
  scene.add(dust);

  function update(localTime, actorMap, frameIndex, globalTime, shot) {
    const mode = shot?.state?.mode || 'intro_lollipop';
    introGroup.visible = mode === 'intro_lollipop' || mode === 'intro_rule_2';
    mayorGroup.visible = mode === 'mayor_drop' || mode === 'mayor_giant_bill';
    finaleGroup.visible = mode === 'finale_bed';
    hallSign.visible = mode === 'mayor_drop' || mode === 'mayor_giant_bill';

    const isSunset = mode === 'finale_bed';
    daySky.visible = !isSunset;
    sunsetSky.visible = isSunset;
    scene.fog.color.set(isSunset ? '#ffdfad' : '#b8d6f0');

    if (mode === 'intro_lollipop') {
      // Drop small lollipop from hand (0..0.9s), then BOOM scale to 1.35 (~4.2m tall!)
      if (localTime < 0.85) {
        const u = clamp(localTime / 0.85, 0, 1);
        lollipop.scale.setScalar(0.16);
        lollipop.position.set(-0.25, lerp(1.25, 0.02, u * u), -0.3);
        lollipop.rotation.z = lerp(0.5, 0.0, u);
        introImpact.visible = false;
        introCracks.visible = false;
      } else {
        const popU = clamp((localTime - 0.85) / 0.32, 0, 1);
        lollipop.scale.setScalar(lerp(0.16, 1.32, easeOutBack(popU)));
        lollipop.position.set(-0.25, 0, -0.3);
        lollipop.rotation.z = Math.sin(globalTime * 4) * 0.04;
        introImpact.userData.update(localTime - 0.85);
        introCracks.visible = true;
        introCracks.userData.update(popU);
      }
    } else if (mode === 'intro_rule_2') {
      // Second drop → EVEN BIGGER (2.05x giant!)
      const popU = clamp(localTime / 0.4, 0, 1);
      lollipop.scale.setScalar(lerp(1.32, 2.05, easeOutBack(popU)));
      lollipop.position.set(-0.25, 0, -0.3);
      introImpact.userData.update(localTime);
      introCracks.visible = true;
      introCracks.userData.update(1.0);
    }

    if (mode === 'mayor_drop') {
      const u = clamp((localTime - 0.5) / 0.8, 0, 1);
      smallBill.visible = true;
      smallBill.position.set(0.35 + Math.sin(u * 6) * 0.12, lerp(1.65, 0.56, u), -0.8);
      smallBill.rotation.z = Math.sin(u * 8) * 0.4;
      giantBill.visible = false;
      billBurst.visible = false;
    } else if (mode === 'mayor_giant_bill') {
      smallBill.visible = false;
      giantBill.visible = true;
      const u = clamp(localTime / 0.55, 0, 1);
      giantBill.scale.setScalar(lerp(0.12, 1.0, easeOutBack(u)));
      giantBill.position.set(0, lerp(0.9, 5.25, easeOutCubic(u)) + Math.sin(globalTime * 2.5) * 0.14, lerp(-0.8, -4.8, easeOutCubic(u)));
      // Billowing wave vertex animation
      const pos = giantBill.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        pos.setZ(i, Math.sin(vx * 0.8 + globalTime * 4.5) * 0.35 + Math.cos(vy * 1.0 + globalTime * 3.2) * 0.22);
      }
      pos.needsUpdate = true;
      billBurst.userData.update(localTime);
    }

    if (mode === 'finale_bed') {
      warmRay.userData.update(globalTime);
      // Gentle snoring bounce on Mayor sleeping atop giant white public pillow!
      const mayor = actorMap.get('mayor');
      if (mayor) {
        mayor.root.position.set(0.0, 1.38 + Math.sin(globalTime * 2.2) * 0.04, -0.35);
      }
      for (let i = 0; i < zzzBubbles.length; i++) {
        const phase = (globalTime * 0.75 + i * 0.33) % 1.0;
        zzzBubbles[i].position.y = 2.25 + phase * 1.15;
        zzzBubbles[i].position.x = 0.85 + Math.sin(phase * 3.5) * 0.14 + i * 0.28;
      }
    }

    dust.userData?.update?.(globalTime);
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 2: DAD'S KITCHEN (Peppercorn → Giant Bowling Ball Smashing Fridge!)
// ============================================================================
function buildDadKitchen() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#f5e6d3', 0.018);
  scene.add(makeSkyDome('#ffe8c8', '#f5d9b5', '#d9b896'));
  const lightingCtx = makeLightRig(scene, '#fff0cc', 2.1, '#f2b880', 0.75, 0.88);

  scene.add(makePaintedFloor(24, '#e6d7c3', '#c2ae94', 'tile', 10));

  // Warm kitchen walls
  const wallMat = createPaintedMaterial({ color: '#f7ebd9', accent: '#d6c1a7', pattern: 'plaster', roughness: 0.9, repeat: [3, 2] });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 6.2, 0.4), wallMat);
  backWall.position.set(0, 3.1, -2.4);
  scene.add(backWall);

  // Kitchen counter + stove + frying pan with fried egg!
  const counter = new THREE.Mesh(
    new RoundedBoxGeometry(4.2, 1.05, 1.15, 2, 0.04),
    createPaintedMaterial({ color: '#99ccb9', accent: '#5d9480', pattern: 'wood', roughness: 0.78, repeat: [3, 1] })
  );
  counter.position.set(-1.7, 0.525, -1.6);
  addInkOutline(counter, 1.02);
  scene.add(counter);

  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.08, 16), new THREE.MeshStandardMaterial({ color: '#2b2f38', roughness: 0.45, metalness: 0.5 }));
  pan.position.set(-1.3, 1.10, -1.5);
  const eggWhite = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 14), new THREE.MeshBasicMaterial({ color: '#fffef5' }));
  eggWhite.position.set(-1.3, 1.14, -1.5);
  const eggYolk = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffae19' }));
  eggYolk.position.set(-1.3, 1.16, -1.5);
  scene.add(pan, eggWhite, eggYolk);

  // White refrigerator on right side (gets dented/cracked open when peppercorn bowling ball hits!)
  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(2.0, 0, -1.55);
  const fridgeBody = new THREE.Mesh(
    new RoundedBoxGeometry(1.55, 2.85, 1.25, 3, 0.08),
    createPaintedMaterial({ color: '#eef4fa', accent: '#b7c7d9', pattern: 'metal', roughness: 0.42, repeat: [1, 2] })
  );
  fridgeBody.position.y = 1.425;
  addInkOutline(fridgeBody, 1.02);
  const fridgeDoor = new THREE.Mesh(
    new RoundedBoxGeometry(1.48, 1.75, 0.14, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 })
  );
  fridgeDoor.position.set(0, 1.0, 0.64);
  addInkOutline(fridgeDoor, 1.03);
  fridgeGroup.add(fridgeBody, fridgeDoor);
  scene.add(fridgeGroup);

  // Giant bumpy black peppercorn bowling ball!
  const pepperMat = createPaintedMaterial({ color: '#262322', accent: '#0d0c0b', pattern: 'concrete', roughness: 0.82, repeat: [3, 3] });
  const pepperBall = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 2), pepperMat);
  pepperBall.castShadow = true;
  addInkOutline(pepperBall, 1.04);
  scene.add(pepperBall);

  const pepperSign = makePaintedSign(2.5, 0.66, '#2b201c', '#ffd84a', '1 HẠT TIÊU ×10', '', '#ff6b5c');
  pepperSign.position.set(0.0, 3.65, -2.0);
  scene.add(pepperSign);

  const pepperImpact = createImpactBurst([1.25, 0.85, -0.75], '#ffae42');
  scene.add(pepperImpact);

  const spicySmoke = createSmokePlume({ origin: [1.35, 1.15, -0.85], count: 12, color: '#f5e4c8', darkColor: '#b5946e', spread: 0.75, riseSpeed: 0.85, maxScale: 0.95, life: 2.2, seed: 405 });
  scene.add(spicySmoke);

  const floorCrack = createFloorCracks([-0.6, 0.03, -0.5], 205);
  scene.add(floorCrack);

  function update(localTime, actorMap, frameIndex, globalTime) {
    // 0..0.65s: tiny peppercorn drops -> 0.65..1.4s: BOOM expands & rolls straight into fridge!
    if (localTime < 0.65) {
      const u = clamp(localTime / 0.65, 0, 1);
      pepperBall.scale.setScalar(0.08);
      pepperBall.position.set(-0.9, lerp(1.35, 0.08, u * u), -0.6);
      fridgeDoor.rotation.y = 0;
      fridgeGroup.rotation.z = 0;
      pepperImpact.visible = false;
      floorCrack.visible = false;
    } else {
      const rollU = clamp((localTime - 0.65) / 0.85, 0, 1);
      const popU = clamp((localTime - 0.65) / 0.25, 0, 1);
      pepperBall.scale.setScalar(lerp(0.08, 1.0, easeOutBack(popU)));
      pepperBall.position.set(lerp(-0.9, 1.25, easeOutCubic(rollU)), 0.68, lerp(-0.6, -0.82, rollU));
      pepperBall.rotation.z = -rollU * 5.2;
      floorCrack.visible = true;
      floorCrack.userData.update(popU);
      const hitU = clamp((localTime - 1.35) / 0.35, 0, 1);
      fridgeDoor.rotation.y = lerp(0, 1.15, easeOutBack(hitU));
      fridgeDoor.position.x = lerp(0, 0.52, easeOutBack(hitU));
      fridgeGroup.rotation.z = lerp(0, -0.14, easeOutBack(hitU));
      pepperImpact.userData.update(localTime - 1.30);
    }
    spicySmoke.userData?.update?.(globalTime * 0.9);
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 3: SCHOOL HALL & GRANDPA'S WORKSHOP
// (Mode: eraser_tunnel | nam_bully | grandpa_workshop)
// ============================================================================
function buildSchoolAndWorkshop() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#d9ecff', 0.012);
  const daySky = makeSkyDome('#5aa0eb', '#a6d2fa', '#edf5fc');
  const warmSky = makeSkyDome('#c98548', '#f2b974', '#ffe4b5');
  warmSky.visible = false;
  scene.add(daySky, warmSky);
  const lightingCtx = makeLightRig(scene, '#fff3d1', 2.2, '#99c4f2', 0.82, 0.85);

  scene.add(makePaintedFloor(44, '#d9cdb8', '#a89a84', 'tile', 14));

  // ---- SUBSET A: SCHOOL HALLWAY + GIANT ERASER TUNNEL ----
  const schoolGroup = new THREE.Group();
  const schoolWall = new THREE.Mesh(
    new RoundedBoxGeometry(16, 5.8, 3.6, 2, 0.06),
    createPaintedMaterial({ color: '#f5dfa6', accent: '#c9a66b', pattern: 'plaster', roughness: 0.85, repeat: [4, 2] })
  );
  schoolWall.position.set(0, 2.9, -7.8);
  addInkOutline(schoolWall, 1.015);
  const schoolSign = makePaintedSign(4.6, 1.05, '#2b4a78', '#ffd84a', 'CẤM RƠI ĐỒ!', 'TRƯỜNG THỊ TRẤN', '#ffffff');
  schoolSign.position.set(0, 5.1, -5.85);

  const giantEraser = makeGiantEraser(true);
  giantEraser.position.set(0, 0, -1.6);

  const schoolTrees = [[-5.6, -4.6, 1.05], [5.8, -4.8, 1.1]];
  for (const [x, z, sc] of schoolTrees) {
    const t = makeTree(sc); t.position.set(x, 0, z); schoolGroup.add(t);
  }
  schoolGroup.add(schoolWall, schoolSign, giantEraser);
  scene.add(schoolGroup);

  // Nam's bulky yellow sticky gloves (attached cleanly to Nam in nam_bully mode!)
  const stickyGloves = makeStickyGlovesPair();
  scene.add(stickyGloves);

  // ---- SUBSET B: GRANDPA'S WARM WOOD WORKSHOP + TIN BOX + TINY PILLOW ----
  const workshopGroup = new THREE.Group();
  const woodWall = new THREE.Mesh(
    new THREE.BoxGeometry(14, 6.4, 0.4),
    createPaintedMaterial({ color: '#8f5d3b', accent: '#54331d', pattern: 'wood', roughness: 0.88, repeat: [4, 2] })
  );
  woodWall.position.set(0, 3.2, -3.2);
  // Warm sunny window in workshop back wall
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2), new THREE.MeshBasicMaterial({ color: '#ffeaad' }));
  winGlow.position.set(-2.2, 3.5, -2.96);
  // Workbench table
  const bench = new THREE.Mesh(
    new RoundedBoxGeometry(3.8, 1.02, 1.35, 2, 0.04),
    createPaintedMaterial({ color: '#a87043', accent: '#633d1f', pattern: 'wood', roughness: 0.82, repeat: [3, 1] })
  );
  bench.position.set(0, 0.51, -0.45);
  addInkOutline(bench, 1.02);

  // Open silver tin box on workbench containing glowing tiny white pillow (3cm hero prop!)
  const tinBox = new THREE.Group();
  tinBox.position.set(0, 1.06, -0.30);
  const tinMat = createPaintedMaterial({ color: '#aeb9c7', accent: '#6f7b8a', pattern: 'metal', roughness: 0.38, repeat: [1, 1] });
  const tinBase = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.24, 0.68, 2, 0.04), tinMat);
  tinBase.position.y = 0.12;
  addInkOutline(tinBase, 1.04);
  const tinLid = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.08, 0.68, 2, 0.03), tinMat);
  tinLid.position.set(0, 0.48, -0.34);
  tinLid.rotation.x = -1.15;
  addInkOutline(tinLid, 1.04);
  const tinyPillow = makePillow(0.46, 0.22, 0.34, true);
  tinyPillow.position.set(0, 0.30, 0.04);
  tinBox.add(tinBase, tinLid, tinyPillow);

  const workshopRay = createGodRayMesh({ color: '#ffe08a', opacity: 0.24, height: 11, bottomRadius: 3.6 });
  workshopRay.position.set(-1.6, 5.2, -1.6);
  workshopRay.rotation.z = -0.35;
  const warmMotes = createParticleField({ count: 55, bounds: [10, 5.5, 8], center: [0, 2.5, 0], color: '#ffe599', size: 0.09, seed: 309 });
  workshopGroup.add(woodWall, winGlow, bench, tinBox, workshopRay, warmMotes);
  scene.add(workshopGroup);

  function update(localTime, actorMap, frameIndex, globalTime, shot) {
    const mode = shot?.state?.mode || 'eraser_tunnel';
    const isWorkshop = mode === 'grandpa_workshop' || mode === 'tiny_pillow_close';
    schoolGroup.visible = !isWorkshop;
    giantEraser.visible = mode === 'eraser_tunnel';
    workshopGroup.visible = isWorkshop;
    daySky.visible = !isWorkshop;
    warmSky.visible = isWorkshop;
    scene.fog.color.set(isWorkshop ? '#d9a46c' : '#d9ecff');

    const nam = actorMap.get('nam');
    stickyGloves.visible = !!(nam && nam.root.visible && mode === 'nam_bully');
    if (stickyGloves.visible) {
      stickyGloves.position.copy(nam.root.position);
      stickyGloves.rotation.y = nam.root.rotation.y;
    }

    if (mode === 'eraser_tunnel') {
      const tung = actorMap.get('tung');
      if (tung) {
        // Student walking through giant eraser tunnel!
        tung.root.position.z = lerp(-0.6, 1.6, clamp(localTime / 3.5, 0, 1));
      }
    }

    if (isWorkshop) {
      tinyPillow.position.y = 0.30 + Math.sin(globalTime * 3.5) * 0.04;
      tinyPillow.rotation.y = Math.sin(globalTime * 1.4) * 0.2;
      workshopRay.userData.update(globalTime);
      warmMotes.userData?.update?.(globalTime);
    }
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 4: CLOCK TOWER STORM & MEGA PILLOW RESCUE CLIMAX!
// Modes: tower_crisis | truck_blocked | mattress_panic | drop1_pillow | drop2_mega | grandpa_saved | crowd_cheer
// ============================================================================
function buildClockTowerStorm() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#24364f', 0.013);
  const stormSky = makeSkyDome('#142033', '#273d5e', '#435e82');
  const clearSky = makeSkyDome('#ff9452', '#ffcb7d', '#fff0c7');
  clearSky.visible = false;
  scene.add(stormSky, clearSky);
  const lightingCtx = makeLightRig(scene, '#d4e8ff', 2.05, '#7cb2eb', 1.25, 0.96);

  const lightning = new THREE.DirectionalLight('#f0f8ff', 0.0);
  lightning.position.set(-4, 18, 6);
  scene.add(lightning);

  scene.add(makePaintedFloor(56, '#757d8a', '#48505c', 'tile', 18));

  // Painted storm clouds + diagonal storm rain streaks
  const stormClouds = createPaintedClouds({ count: 10, area: [28, 16], yRange: [11.0, 14.5], zCenter: -10, color: '#3b4a61', tint: '#232f42', scale: 1.2, speed: 1.8, seed: 709 });
  scene.add(stormClouds);
  const rainStreaks = createStreakField({ count: 85, bounds: [18, 12, 14], center: [0, 5, 0], color: '#a8ccf0', length: 1.5, width: 0.032, angleZ: -0.28, speed: 14.0, opacity: 0.50, axis: 'y', seed: 609 });
  scene.add(rainStreaks);

  // ---- 4-STORY CLOCK TOWER (Hero landmark at z = -4.2) ----
  const towerGroup = new THREE.Group();
  towerGroup.position.set(0, 0, -4.6);

  const towerBody = new THREE.Mesh(
    new RoundedBoxGeometry(3.8, 9.2, 3.8, 2, 0.08),
    createPaintedMaterial({ color: '#c46a52', accent: '#7a3b2a', pattern: 'brick', roughness: 0.84, repeat: [2, 5] })
  );
  towerBody.position.y = 4.6;
  towerBody.castShadow = true; towerBody.receiveShadow = true;
  addInkOutline(towerBody, 1.02);

  const towerRoof = new THREE.Mesh(
    new THREE.ConeGeometry(3.1, 3.2, 4),
    createPaintedMaterial({ color: '#364966', accent: '#1c283b', pattern: 'wood', roughness: 0.78, repeat: [2, 2] })
  );
  towerRoof.position.y = 10.7;
  towerRoof.rotation.y = Math.PI / 4;
  addInkOutline(towerRoof, 1.02);

  // Glowing clock face at y = 7.4
  const clockFace = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.18, 0.16, 24),
    new THREE.MeshBasicMaterial({ color: '#fff3c4' })
  );
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(0, 7.4, 1.92);
  addInkOutline(clockFace, 1.04);
  const handH = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.08), new THREE.MeshBasicMaterial({ color: '#1b1f26' }));
  handH.position.set(0, 7.65, 2.02);
  const handM = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.10, 0.08), new THREE.MeshBasicMaterial({ color: '#1b1f26' }));
  handM.position.set(0.32, 7.4, 2.02);

  // Wooden scaffolding beam jutting forward at y = 6.1 (4th-story roof ledge where Grandpa clings!)
  const beamPivot = new THREE.Group();
  beamPivot.position.set(0, 6.1, 1.85);
  const beamMesh = new THREE.Mesh(
    new RoundedBoxGeometry(0.42, 0.30, 2.8, 2, 0.03),
    createPaintedMaterial({ color: '#8f5e38', accent: '#4d2f18', pattern: 'wood', roughness: 0.85, repeat: [1, 3] })
  );
  beamMesh.position.set(0, 0, 1.35);
  addInkOutline(beamMesh, 1.04);
  const beamCrack = createStressCracks({ center: [0, 0.22, 0.72], color: '#ffe159', radius: 0.95, branches: 5, seed: 811 });
  beamPivot.add(beamMesh, beamCrack);

  // Falling broken scaffold debris
  const scaffoldDebris = createDebrisBurst([0, 5.2, 3.0], 20, 315);

  towerGroup.add(towerBody, towerRoof, clockFace, handH, handM, beamPivot, scaffoldDebris);
  scene.add(towerGroup);

  const warmTowerLight = new THREE.PointLight('#ffd270', 2.4, 20);
  warmTowerLight.position.set(0, 5.5, 1.0);
  scene.add(warmTowerLight);

  // ---- SUBSET: FIRETRUCK BLOCKED BY GIANT ERASER AT INTERSECTION! ----
  const truckGroup = new THREE.Group();
  const roadEraser = makeGiantEraser(false);
  roadEraser.scale.setScalar(0.68);
  roadEraser.position.set(-1.35, 0, -0.65);
  roadEraser.rotation.y = 0.22;
  // Bright red fire ladder truck
  const truck = new THREE.Group();
  truck.scale.setScalar(0.84);
  truck.position.set(1.25, 0, 0.45);
  truck.rotation.y = -0.45;
  const cab = new THREE.Mesh(
    new RoundedBoxGeometry(1.75, 1.55, 2.8, 2, 0.08),
    createPaintedMaterial({ color: '#d92b2b', accent: '#8f1818', pattern: 'metal', roughness: 0.45, repeat: [2, 2] })
  );
  cab.position.y = 1.05;
  addInkOutline(cab, 1.03);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.62, 0.12), new THREE.MeshBasicMaterial({ color: '#a8dcff' }));
  windshield.position.set(0, 1.32, -1.41);
  const ladder = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.26, 3.2, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4, metalness: 0.6 }));
  ladder.position.set(0, 2.02, 0.15);
  ladder.rotation.x = -0.14;
  addInkOutline(ladder, 1.04);
  const sirenRed = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshBasicMaterial({ color: '#ff3b3b' }));
  sirenRed.position.set(-0.42, 1.92, -0.95);
  const sirenBlue = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshBasicMaterial({ color: '#3b9eff' }));
  sirenBlue.position.set(0.42, 1.92, -0.95);
  for (const wx of [-0.88, 0.88]) {
    for (const wz of [-0.85, 0.85]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14), new THREE.MeshStandardMaterial({ color: '#1f2329', roughness: 0.85 }));
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.36, wz);
      truck.add(w);
    }
  }
  const blockSign = makePaintedSign(3.4, 0.86, '#8c1d1d', '#ffe36e', 'KẸT CỨNG!', 'CỤC TẨY CHẮN ĐƯỜNG', '#ffffff');
  blockSign.position.set(0, 4.15, 0.3);
  truck.add(cab, windshield, ladder, sirenRed, sirenBlue);
  truckGroup.add(roadEraser, truck, blockSign);
  scene.add(truckGroup);

  // ---- SUBSET: TWO MEN HOLDING NORMAL MATTRESS AT WAIST LEVEL (faces 100% clear!) ----
  const heldMattress = new THREE.Mesh(
    new RoundedBoxGeometry(1.75, 0.28, 0.95, 3, 0.07),
    createPaintedMaterial({ color: '#6ba8e0', accent: '#3d70a3', pattern: 'fabric', roughness: 0.88, repeat: [3, 2] })
  );
  heldMattress.position.set(-0.55, 0.78, 1.65);
  addInkOutline(heldMattress, 1.03);
  scene.add(heldMattress);

  // ---- NAM'S DISCARDED STICKY GLOVES & HERO PILLOW (Tiny 3cm → Real 30cm → MEGA 3.8m!) ----
  const thrownGloves = makeStickyGlovesPair();
  thrownGloves.position.set(-1.05, 0.14, 2.35);
  thrownGloves.rotation.x = Math.PI / 2;
  scene.add(thrownGloves);

  // False glow so mega pillow keeps crisp painted quilting & blue piping without blooming white!
  const heroPillow = makePillow(1.0, 0.42, 0.74, false);
  scene.add(heroPillow);

  const pillowShadow = createGroundBlobShadow({ radiusX: 2.2, radiusZ: 1.6, opacity: 0.44 });
  pillowShadow.position.set(0, 0.03, -0.8);
  scene.add(pillowShadow);

  const pillowImpact = createImpactBurst([0, 0.65, -0.8], '#fff2b2');
  scene.add(pillowImpact);

  const pillowCracks = createFloorCracks([0, 0.04, -0.8], 222);
  pillowCracks.scale.setScalar(2.0);
  scene.add(pillowCracks);

  const featherBurst = createParticleField({ count: 75, bounds: [9, 6, 7], center: [0, 2.8, -0.8], color: '#ffffff', size: 0.14, style: 'star', speed: 0.65, seed: 911 });
  scene.add(featherBurst);

  function update(localTime, actorMap, frameIndex, globalTime, shot) {
    const mode = shot?.state?.mode || 'tower_crisis';
    const isClear = mode === 'crowd_cheer';
    const isTruck = mode === 'truck_blocked';

    stormSky.visible = !isClear;
    clearSky.visible = isClear;
    stormClouds.visible = !isClear;
    rainStreaks.visible = !isClear;
    towerGroup.visible = !isTruck;
    truckGroup.visible = isTruck;
    heldMattress.visible = mode === 'mattress_panic';
    thrownGloves.visible = (mode === 'rip_gloves' && localTime >= 0.45) || mode === 'drop1_pillow';

    scene.fog.color.set(isClear ? '#ffdfad' : '#24364f');
    const flashCycle = (globalTime * 0.45) % 1.0;
    lightning.intensity = (!isClear && flashCycle > 0.92 && flashCycle < 0.96) ? 3.2 : 0.0;

    if (!isClear) {
      rainStreaks.userData?.update?.(globalTime);
      stormClouds.userData?.update?.(globalTime);
    }

    if (isTruck) {
      const blink = Math.floor(globalTime * 8) % 2 === 0;
      sirenRed.material.color.set(blink ? '#ff2b2b' : '#4a1010');
      sirenBlue.material.color.set(blink ? '#10294a' : '#2b9eff');
      truck.position.z = 0.45 + Math.sin(globalTime * 18) * 0.03;
    }

    // Beam state on 4th-story roof (gentle tilt so Grandpa's feet stay planted ON TOP of beam!)
    if (mode === 'tower_crisis' || mode === 'beam_crack') {
      beamPivot.rotation.x = lerp(0.02, 0.16, clamp(localTime / 2.5, 0, 1)) + Math.sin(globalTime * 8) * 0.03;
      beamCrack.visible = true;
      beamCrack.userData.update(clamp(0.45 + localTime * 0.25, 0, 1));
      scaffoldDebris.visible = mode === 'tower_crisis' && localTime < 1.8;
      if (scaffoldDebris.visible) scaffoldDebris.userData.update(localTime);
    } else if (mode === 'grandpa_saved') {
      const snapU = clamp(localTime / 0.35, 0, 1);
      beamPivot.rotation.x = lerp(0.18, 1.35, easeOutCubic(snapU));
      beamCrack.visible = false;
      scaffoldDebris.visible = localTime < 1.5;
      if (scaffoldDebris.visible) scaffoldDebris.userData.update(localTime);
    } else {
      beamPivot.rotation.x = 0.12;
      beamCrack.visible = false;
      scaffoldDebris.visible = false;
    }

    // Hero pillow progression!
    if (mode === 'rip_gloves') {
      // Nam holds tiny 3cm pillow in front of chest while ripping off yellow sticky gloves!
      heroPillow.visible = true;
      heroPillow.scale.setScalar(0.24);
      heroPillow.position.set(0.32, 1.05 + Math.sin(globalTime * 4) * 0.03, 3.22);
      heroPillow.rotation.y = globalTime * 1.4;
      pillowShadow.visible = false;
      pillowCracks.visible = false;
      pillowImpact.visible = false;
      featherBurst.visible = false;
    } else if (mode === 'drop1_pillow') {
      heroPillow.visible = true;
      heroPillow.rotation.y = 0;
      pillowShadow.visible = false;
      pillowCracks.visible = false;
      featherBurst.visible = false;
      if (localTime < 0.55) {
        const dropU = clamp(localTime / 0.55, 0, 1);
        heroPillow.scale.setScalar(0.24);
        heroPillow.position.set(0.0, lerp(1.15, 0.08, dropU * dropU), 2.55);
        pillowImpact.visible = false;
      } else {
        // BOOM ×10 → real 30cm pillow!
        const popU = clamp((localTime - 0.55) / 0.35, 0, 1);
        heroPillow.scale.setScalar(lerp(0.24, 0.88, easeOutBack(popU)));
        heroPillow.position.set(0.0, 0.24, 2.55);
        pillowImpact.position.set(0.0, 0.45, 2.55);
        pillowImpact.userData.update(localTime - 0.55);
      }
    } else if (mode === 'run_and_drop2') {
      heroPillow.visible = true;
      pillowShadow.visible = false;
      pillowCracks.visible = false;
      pillowImpact.visible = false;
      featherBurst.visible = false;
      const runU = clamp(localTime / 2.2, 0, 1);
      const nam = actorMap.get('nam');
      const curZ = lerp(2.8, -0.4, easeOutCubic(runU));
      if (nam) nam.root.position.set(0, Math.abs(Math.sin(globalTime * 12)) * 0.08, curZ + 0.55);
      heroPillow.scale.setScalar(0.85);
      heroPillow.position.set(0, lerp(1.15, 0.32, clamp((localTime - 2.2) / 0.7, 0, 1)), curZ - 0.1);
    } else if (mode === 'drop2_mega') {
      heroPillow.visible = true;
      const popU = clamp(localTime / 0.42, 0, 1);
      // Scales cleanly to 3.8m × 1.6m × 2.8m mega cushion!
      const s = lerp(0.85, 3.8, easeOutBack(popU));
      heroPillow.scale.set(s, s * 0.95, s);
      heroPillow.position.set(0, s * 0.21, -0.85);
      pillowShadow.visible = true;
      pillowShadow.scale.setScalar(lerp(0.5, 1.85, popU));
      pillowCracks.visible = true;
      pillowCracks.userData.update(popU);
      pillowImpact.position.set(0, 0.85, -0.85);
      pillowImpact.userData.update(localTime);
      featherBurst.visible = true;
      featherBurst.userData?.update?.(globalTime * 1.4);
    } else if (mode === 'grandpa_saved') {
      heroPillow.visible = true;
      pillowShadow.visible = true;
      pillowShadow.scale.setScalar(1.85);
      pillowCracks.visible = true;
      pillowCracks.userData.update(1.0);
      pillowImpact.position.set(0, 1.45, -0.85);
      pillowImpact.userData.update(localTime - 0.82);
      featherBurst.visible = true;
      featherBurst.userData?.update?.(globalTime * 1.2);

      // Grandpa falls from y = 5.4 down onto mega pillow top (y = 1.45), sinks & bounces softly twice!
      const grandpa = actorMap.get('grandpa');
      if (grandpa) {
        if (localTime < 0.85) {
          const fu = clamp(localTime / 0.85, 0, 1);
          grandpa.root.position.set(0, lerp(5.4, 1.42, fu * fu), -0.85);
          heroPillow.scale.set(3.8, 3.6, 3.8);
          heroPillow.position.set(0, 0.78, -0.85);
        } else {
          const bt = localTime - 0.85;
          const damp = Math.exp(-bt * 2.4);
          const squash = 1.0 - Math.sin(bt * 9.0) * 0.24 * damp;
          heroPillow.scale.set(3.8 * (1 + (1 - squash) * 0.3), 3.6 * squash, 3.8 * (1 + (1 - squash) * 0.3));
          heroPillow.position.set(0, 0.78 * squash, -0.85);
          grandpa.root.position.set(0, 1.35 + Math.abs(Math.sin(bt * 6.5)) * 0.45 * damp, -0.85);
        }
      }
    } else if (mode === 'crowd_cheer') {
      heroPillow.visible = true;
      heroPillow.scale.set(3.8, 3.5, 3.8);
      heroPillow.position.set(0, 0.76, -1.0);
      pillowShadow.visible = true;
      pillowCracks.visible = false;
      pillowImpact.visible = false;
      featherBurst.visible = true;
      featherBurst.userData?.update?.(globalTime * 0.6);
    } else {
      heroPillow.visible = false;
      pillowShadow.visible = false;
      pillowCracks.visible = false;
      pillowImpact.visible = false;
      featherBurst.visible = false;
    }
  }

  return { scene, lightingCtx, update };
}

export const SETS = {
  townSquare: buildTownSquare,
  dadKitchen: buildDadKitchen,
  schoolAndWorkshop: buildSchoolAndWorkshop,
  clockTowerStorm: buildClockTowerStorm,
};
