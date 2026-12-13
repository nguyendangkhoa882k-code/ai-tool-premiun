import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createPaintedMaterial, addInkOutline } from '@engine/materials/painted.js';
import { createGodRayMesh, createParticleField, createFloorCracks, createDebrisBurst, createImpactBurst } from '@engine/fx/fx.js';
import { mulberry32, clamp, lerp, easeOutBack, easeOutCubic } from '@engine/prng.js';

// ============================================================================
// EPISODE: "Lời hứa biến thành gạch" (Stickman 3D × 6-Act Roblox-Story Script)
// 4 Distinct Stylized Painted 3D Environments:
//   1. townSquare  — Quảng trường thị trấn, bục Ông Thị Trưởng & xe cút kít gạch
//   2. dadKitchen  — Gian bếp nhà Minh & cục gạch sắt "2019" kẹt khung cửa
//   3. schoolYard  — Sân trường "Minh Lưng Trống", góc ấm áp bà ngoại & Bình minh
//   4. stormBridge — Cầu treo nghiêng 45° giữa bão lốc, mưa gạch vàng & cầu sập
// ============================================================================

function makeSkyDome(topHex, midHex, botHex) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, topHex);
  g.addColorStop(0.50, midHex);
  g.addColorStop(0.85, botHex);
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

function makePaintedFloor(size, baseHex, darkHex, pattern = 'tile', rep = 10) {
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
  ctx.fillText(title, 384, subtitle ? 96 : 128, 700);
  if (subtitle) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 40px "BeVietnamPro", sans-serif';
    ctx.fillText(subtitle, 384, 184, 700);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(
    new RoundedBoxGeometry(w, h, 0.14, 2, 0.03),
    [
      new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.8 }),
      new THREE.MeshBasicMaterial({ map: tex }),
      new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.8 }),
    ]
  );
  addInkOutline(board, 1.03);
  return board;
}

function makeBrick(w = 0.56, h = 0.28, d = 0.34, color = '#d64e36', accent = '#9e2e1d', glow = false) {
  const mat = glow
    ? new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 0.45, metalness: 0.15 })
    : createPaintedMaterial({ color, accent, pattern: 'brick', roughness: 0.72, repeat: [1, 1] });
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.035), mat);
  m.castShadow = true; m.receiveShadow = true;
  addInkOutline(m, 1.05);
  return m;
}

function makeBackpack(color = '#5c4033', flat = false) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(0.56, 0.62, flat ? 0.14 : 0.34, 3, 0.06),
    createPaintedMaterial({ color, accent: '#2a1d17', pattern: 'fabric', roughness: 0.85, repeat: [2, 2] })
  );
  addInkOutline(body, 1.05);
  g.add(body);
  const flap = new THREE.Mesh(
    new RoundedBoxGeometry(0.58, 0.18, flat ? 0.16 : 0.36, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#3b281f', roughness: 0.8 })
  );
  flap.position.y = 0.24;
  g.add(flap);
  return g;
}

// Red knitted beanie cap prop (Mũ len đỏ bà ngoại tặng Minh!)
function makeRedBeanie() {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    createPaintedMaterial({ color: '#d93848', accent: '#991f2c', pattern: 'fabric', roughness: 0.85, repeat: [2, 2] })
  );
  addInkOutline(dome, 1.06);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.065, 10, 20),
    new THREE.MeshStandardMaterial({ color: '#f05464', roughness: 0.8 })
  );
  rim.rotation.x = Math.PI / 2;
  const pom = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#fff2d6', roughness: 0.9 })
  );
  pom.position.y = 0.30;
  g.add(dome, rim, pom);
  return g;
}

// White hair bun perched cleanly ABOVE & BEHIND Grandma's head so her 2D eyes/glasses stay 100% unobstructed!
function makeGrandmaBun() {
  const g = new THREE.Group();
  const hairMat = createPaintedMaterial({ color: '#eef2f7', accent: '#b8c2cf', pattern: 'fabric', roughness: 0.85, repeat: [2, 2] });
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
    hairMat
  );
  crown.position.set(0, 1.76, -0.14);
  addInkOutline(crown, 1.05);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), hairMat);
  bun.position.set(0, 1.96, -0.22);
  addInkOutline(bun, 1.06);
  g.add(crown, bun);
  return g;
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

  // Warm windows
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

function makeLightRig(scene, keyHex = '#fff1d0', keyInt = 2.1, fillHex = '#7ba8e8', fillInt = 0.85, ambInt = 0.75) {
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

// ============================================================================
// SET 1: TOWN SQUARE (Intro rule, Mayor crushed by 3m tower, Wheelbarrow kid)
// ============================================================================
function buildTownSquare(boilRegistry) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#b8d6f0', 0.015);
  scene.add(makeSkyDome('#4f93e0', '#9cc8f2', '#e8f1fa'));
  const lightingCtx = makeLightRig(scene, '#fff3d6', 2.2, '#8bb9f0', 0.8, 0.82);

  scene.add(makePaintedFloor(44, '#c7b8a3', '#8c7d6b', 'tile', 14));

  // Surrounding colorful town houses
  const houses = [
    [-7.5, -8.5, 4.4, 5.2, 3.6, '#f2d399', '#b84a39', 0.22],
    [0.0, -10.5, 5.6, 6.2, 4.0, '#d9e3f0', '#3d5a80', 0.0],
    [7.6, -8.2, 4.5, 5.0, 3.6, '#f2c1b6', '#8f3d38', -0.22],
    [-10.2, -2.5, 4.0, 4.6, 3.6, '#cde0c9', '#4f7356', 0.65],
    [10.2, -2.5, 4.0, 4.6, 3.6, '#eddcb9', '#9c5233', -0.65],
  ];
  for (const [x, z, w, h, d, wc, rc, ry] of houses) {
    const house = makeTownHouse(w, h, d, wc, rc);
    house.position.set(x, 0, z);
    house.rotation.y = ry;
    scene.add(house);
  }
  for (const [x, z, sc] of [[-5.0, -5.2, 1.0], [5.4, -5.4, 1.08], [-7.2, 2.2, 0.9]]) {
    const t = makeTree(sc);
    t.position.set(x, 0, z);
    scene.add(t);
  }

  // Main town sign arch at back
  const townBanner = makePaintedSign(4.6, 1.25, '#2b3a55', '#ffd84a', 'THỊ TRẤN LỜI HỨA', 'HỨA CÀNG TO · GẠCH CÀNG NẶNG', '#ffd84a');
  townBanner.position.set(0, 4.8, -6.2);
  scene.add(townBanner);

  // ---- INTRO RULE PROPS: Falling brick + Chained Iron Broken-Promise Block ----
  const introGroup = new THREE.Group();
  const introPack = makeBackpack('#5a463a', false);
  introPack.position.set(-1.35, 0.85, -0.35);
  const fallingBrick = makeBrick(0.76, 0.38, 0.46, '#e05238', '#9e2816', true);
  fallingBrick.position.set(-1.35, 3.8, -0.35);
  const introImpact = createImpactBurst('#ffd84a', 14);
  introImpact.position.set(-1.35, 1.15, -0.35);
  introImpact.visible = false;

  // Heavy iron broken-promise block + chains on right villager
  const ironGroup = new THREE.Group();
  const ironBlock = makeBrick(0.98, 0.92, 0.66, '#3b424d', '#1c2026', false);
  ironBlock.position.set(1.55, 1.05, -0.45);
  const ironSign = makePaintedSign(0.90, 0.34, '#1b1f26', '#ff645a', 'THẤT HỨA', '', '#ff645a');
  ironSign.position.set(1.55, 1.08, -0.06);
  ironGroup.add(ironBlock, ironSign);
  introGroup.add(introPack, fallingBrick, introImpact, ironGroup);
  scene.add(introGroup);

  // ---- MAYOR PODIUM & 3-METER BRICK TOWER ----
  const mayorGroup = new THREE.Group();
  const stage = new THREE.Mesh(
    new RoundedBoxGeometry(4.4, 0.55, 2.8, 2, 0.05),
    createPaintedMaterial({ color: '#7d4e38', accent: '#4a2d1f', pattern: 'wood', roughness: 0.85, repeat: [3, 1] })
  );
  stage.position.set(0, 0.275, -1.0);
  addInkOutline(stage, 1.02);
  const podium = new THREE.Mesh(
    new RoundedBoxGeometry(0.88, 1.05, 0.64, 2, 0.04),
    createPaintedMaterial({ color: '#5c3322', accent: '#2e1810', pattern: 'wood', roughness: 0.78, repeat: [2, 2] })
  );
  podium.position.set(-1.35, 1.07, -0.45);
  addInkOutline(podium, 1.03);
  const podiumSign = makePaintedSign(3.0, 0.88, '#8c2323', '#ffd84a', 'SỬA HẾT Ổ GÀ!', 'LỜI HỨA KHAI XUÂN', '#ffd84a');
  podiumSign.position.set(0, 4.75, -2.2);

  // 3m wobbling tower of 9 bricks perched right ABOVE squashed Mayor's head so his flat face is visible!
  const mayorTower = new THREE.Group();
  const rand = mulberry32(101);
  for (let i = 0; i < 9; i++) {
    const b = makeBrick(0.92 + (rand() - 0.5) * 0.12, 0.28, 0.58, i % 2 === 0 ? '#d94d34' : '#c96228', '#802314');
    b.position.set((rand() - 0.5) * 0.12, 0.14 + i * 0.28, (rand() - 0.5) * 0.06);
    b.rotation.y = (rand() - 0.5) * 0.18;
    mayorTower.add(b);
  }
  mayorTower.position.set(0, 5.5, -0.95);
  const mayorDebris = createDebrisBurst('#e8c097', 18);
  mayorDebris.position.set(0, 0.9, -1.0);
  mayorDebris.visible = false;
  mayorGroup.add(stage, podium, podiumSign, mayorTower, mayorDebris);
  scene.add(mayorGroup);

  // ---- WHEELBARROW KID PROPS ----
  const wheelGroup = new THREE.Group();
  const wbPivot = new THREE.Group();
  const tray = new THREE.Mesh(
    new RoundedBoxGeometry(1.25, 0.52, 0.84, 2, 0.05),
    createPaintedMaterial({ color: '#3975b5', accent: '#1f446b', pattern: 'metal', roughness: 0.65, repeat: [2, 1] })
  );
  tray.position.set(0.45, 0.66, 0);
  addInkOutline(tray, 1.04);
  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.12, 16),
    new THREE.MeshStandardMaterial({ color: '#22262e', roughness: 0.8 })
  );
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(1.12, 0.26, 0);
  const handleMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.8 });
  for (const hz of [-0.30, 0.30]) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 8), handleMat);
    h.rotation.z = Math.PI / 2;
    h.position.set(-0.28, 0.68, hz);
    wbPivot.add(h);
  }
  // Pile of 12 bricks in wheelbarrow
  for (let i = 0; i < 12; i++) {
    const b = makeBrick(0.42, 0.22, 0.28, i % 3 === 0 ? '#e67e22' : '#d64e36', '#852516');
    const row = Math.floor(i / 4);
    b.position.set(0.15 + (i % 4) * 0.20, 0.95 + row * 0.22, ((i % 2) - 0.5) * 0.24);
    b.rotation.y = (i * 0.37) % 0.6 - 0.3;
    wbPivot.add(b);
  }
  const wbSign = makePaintedSign(1.85, 0.54, '#243447', '#ffd84a', 'MAI TRẢ TẨY!', '', '#ffd84a');
  wbSign.position.set(0.45, 2.05, 0);
  wbPivot.add(tray, wheel, wbSign);
  wheelGroup.add(wbPivot);
  scene.add(wheelGroup);

  const dust = createParticleField(45, { color: '#fff7de', spread: 14, height: 6, size: 0.08 });
  scene.add(dust);

  function update(localTime, actorMap, frameIndex, globalTime, shot) {
    const mode = shot?.state?.mode || 'intro_rule';
    introGroup.visible = mode === 'intro_rule' || mode === 'iron_penalty';
    mayorGroup.visible = mode === 'mayor_promise' || mode === 'mayor_crush';
    wheelGroup.visible = mode === 'wheelbarrow';
    townBanner.visible = mode !== 'mayor_promise' && mode !== 'mayor_crush';

    if (mode === 'intro_rule') {
      const dropU = clamp((localTime - 0.5) / 0.55, 0, 1);
      fallingBrick.position.y = lerp(4.2, 1.18, easeOutCubic(dropU));
      fallingBrick.rotation.z = (1 - dropU) * 0.35;
      introImpact.visible = localTime >= 1.0 && localTime <= 1.75;
      if (introImpact.visible) introImpact.userData.update(localTime - 1.0);
      ironGroup.visible = false;
    } else if (mode === 'iron_penalty') {
      fallingBrick.position.y = 1.18;
      introImpact.visible = false;
      ironGroup.visible = true;
      const slamU = clamp(localTime / 0.45, 0, 1);
      ironGroup.position.y = lerp(2.2, 0.0, easeOutBack(slamU));
    }

    if (mode === 'mayor_promise') {
      mayorTower.visible = false;
      mayorDebris.visible = false;
      const mayor = actorMap.get('mayor');
      if (mayor) mayor.root.scale.set(1, 1, 1);
    } else if (mode === 'mayor_crush') {
      mayorTower.visible = true;
      const dropU = clamp(localTime / 0.35, 0, 1);
      // Rest right atop squashed Mayor's head (stage 0.55 + squashed height ~0.92 = 1.48) so his squashed face pops!
      mayorTower.position.y = lerp(6.0, 1.48, easeOutCubic(dropU));
      mayorTower.rotation.z = Math.sin(globalTime * 7.5) * 0.045 * dropU;
      mayorDebris.visible = localTime >= 0.32 && localTime <= 1.6;
      if (mayorDebris.visible) mayorDebris.userData.update(localTime - 0.32);
      const mayor = actorMap.get('mayor');
      if (mayor) {
        const squash = lerp(1.0, 0.56, easeOutCubic(dropU));
        mayor.root.scale.set(lerp(1.0, 1.32, dropU), squash, 1.0);
      }
    }

    if (mode === 'wheelbarrow') {
      const rollX = lerp(-1.55, 0.15, clamp(localTime / 4.2, 0, 1));
      wbPivot.position.set(rollX + 0.65, 0, 0.4);
      wheel.rotation.z = -rollX * 3.5;
      const fr = actorMap.get('friend');
      if (fr) {
        fr.root.position.x = rollX - 0.45;
        fr.root.position.y = Math.abs(Math.sin(globalTime * 9)) * 0.08;
      }
    }

    dust.userData?.update?.(globalTime);
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 2: DAD'S KITCHEN (Fridge-sized "2019" iron block wedged in doorway!)
// ============================================================================
function buildDadKitchen() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#f5e6d3', 0.02);
  scene.add(makeSkyDome('#ffe8c8', '#f5d9b5', '#d9b896'));
  const lightingCtx = makeLightRig(scene, '#fff0cc', 2.0, '#f2b880', 0.7, 0.85);

  scene.add(makePaintedFloor(24, '#e6d7c3', '#c2ae94', 'tile', 10));

  // Back kitchen wall with doorway opening in center (x = -0.85 to +0.85)
  const wallMat = createPaintedMaterial({ color: '#f7ebd9', accent: '#d6c1a7', pattern: 'plaster', roughness: 0.9, repeat: [3, 2] });
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(6.0, 5.2, 0.45), wallMat);
  leftWall.position.set(-3.85, 2.6, -1.2);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(6.0, 5.2, 0.45), wallMat);
  rightWall.position.set(3.85, 2.6, -1.2);
  const topHeader = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.4, 0.45), wallMat);
  topHeader.position.set(0, 4.0, -1.2);
  scene.add(leftWall, rightWall, topHeader);

  // Wooden door frame around x = -0.85..+0.85, height 2.8
  const frameMat = createPaintedMaterial({ color: '#7a4f31', accent: '#4a2e1a', pattern: 'wood', roughness: 0.8, repeat: [1, 3] });
  for (const fx of [-0.90, 0.90]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.85, 0.56), frameMat);
    post.position.set(fx, 1.425, -1.2);
    addInkOutline(post, 1.03);
    scene.add(post);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.18, 0.56), frameMat);
  lintel.position.set(0, 2.85, -1.2);
  addInkOutline(lintel, 1.03);
  scene.add(lintel);

  // Kitchen counter & cabinets on right side
  const counter = new THREE.Mesh(
    new RoundedBoxGeometry(3.2, 1.05, 1.0, 2, 0.04),
    createPaintedMaterial({ color: '#a8d1c2', accent: '#6b9c8a', pattern: 'wood', roughness: 0.75, repeat: [2, 1] })
  );
  counter.position.set(3.0, 0.525, -0.35);
  addInkOutline(counter, 1.02);
  scene.add(counter);

  // GIANT FRIDGE-SIZED IRON BLOCK "2019 · DỌN KHO" welded onto Dad's back (label cleanly ABOVE Dad's head!)
  const giantBlock = new THREE.Group();
  const ironMesh = makeBrick(1.70, 2.35, 1.10, '#3b434f', '#1c2129', false);
  ironMesh.position.set(0, 1.52, -0.78);
  const ironLabel = makePaintedSign(1.56, 0.68, '#1f252e', '#ff6b5c', '2019', 'HỨA DỌN KHO', '#ff6b5c');
  ironLabel.position.set(0, 2.24, -0.18);
  giantBlock.add(ironMesh, ironLabel);
  scene.add(giantBlock);

  const scrapeSpark = createImpactBurst('#ffd84a', 10);
  scrapeSpark.position.set(0.75, 1.45, -1.15);
  scene.add(scrapeSpark);

  function update(localTime, actorMap, frameIndex, globalTime) {
    const dad = actorMap.get('dad');
    const wiggle = Math.sin(globalTime * 11) * 0.06;
    if (dad) {
      dad.root.position.set(wiggle, 0, -0.45);
      dad.root.rotation.y = 0.42 + Math.sin(globalTime * 5) * 0.12;
      giantBlock.position.copy(dad.root.position);
      giantBlock.rotation.y = dad.root.rotation.y;
    }
    scrapeSpark.userData.update((globalTime * 1.4) % 1.0);
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 3: SCHOOL YARD (Minh Empty Pack vs Long Gold Stack, Grandma Warmth, Finale)
// ============================================================================
function buildSchoolYard() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#d9ecff', 0.012);
  const daySky = makeSkyDome('#5aa0eb', '#a6d2fa', '#edf5fc');
  const sunriseSky = makeSkyDome('#ff9d5c', '#ffd185', '#fff2cc');
  sunriseSky.visible = false;
  scene.add(daySky, sunriseSky);
  const lightingCtx = makeLightRig(scene, '#fff3d1', 2.25, '#99c4f2', 0.8, 0.85);

  scene.add(makePaintedFloor(44, '#d9cdb8', '#a89a84', 'tile', 14));

  // School building facade at back
  const school = new THREE.Mesh(
    new RoundedBoxGeometry(14.0, 5.8, 4.2, 2, 0.06),
    createPaintedMaterial({ color: '#f5dfa6', accent: '#c9a66b', pattern: 'plaster', roughness: 0.85, repeat: [4, 2] })
  );
  school.position.set(0, 2.9, -9.2);
  addInkOutline(school, 1.015);
  scene.add(school);

  const schoolSign = makePaintedSign(5.0, 1.15, '#2b4a78', '#ffd84a', 'TRƯỜNG THỊ TRẤN', '', '#ffffff');
  schoolSign.position.set(0, 5.1, -6.95);
  scene.add(schoolSign);

  for (const [x, z, sc] of [[-5.6, -5.0, 1.1], [5.8, -5.2, 1.15], [-7.5, 1.5, 0.95], [7.5, 1.2, 1.0]]) {
    const t = makeTree(sc);
    t.position.set(x, 0, z);
    scene.add(t);
  }

  // Minh's flat empty backpack (Stage 3)
  const minhEmptyPack = makeBackpack('#4b75b8', true);
  scene.add(minhEmptyPack);

  // Long's flashy GOLD brick tower!
  const longGoldTower = new THREE.Group();
  const longPack = makeBackpack('#29241e', false);
  longPack.position.set(0, 0.82, -0.32);
  longGoldTower.add(longPack);
  for (let i = 0; i < 6; i++) {
    const gb = makeBrick(0.68, 0.26, 0.42, '#f5c527', '#b8860b', true);
    gb.position.set((i % 2 === 0 ? -0.04 : 0.04), 1.18 + i * 0.27, -0.34);
    longGoldTower.add(gb);
  }
  scene.add(longGoldTower);

  // Grandma's tiny warm glowing single brick + wooden walking cane + red knitted beanie!
  const grandmaGlowBrick = makeBrick(0.38, 0.20, 0.24, '#ffbe55', '#d97a26', true);
  scene.add(grandmaGlowBrick);

  const grandmaCane = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.03, 1.05, 8),
    new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.8 })
  );
  scene.add(grandmaCane);

  const redBeanie = makeRedBeanie();
  scene.add(redBeanie);

  const grandmaBun = makeGrandmaBun();
  scene.add(grandmaBun);

  // Minh's Finale Tall Glowing Promise Tower (10 warm amber-gold bricks!)
  const finaleTower = new THREE.Group();
  const finalePack = makeBackpack('#3c5e99', false);
  finalePack.position.set(0, 0.82, -0.34);
  finaleTower.add(finalePack);
  const fRand = mulberry32(77);
  for (let i = 0; i < 10; i++) {
    const b = makeBrick(0.76 - i * 0.015, 0.27, 0.48, i % 2 === 0 ? '#f2b830' : '#e8962c', '#9e5814', true);
    b.position.set((fRand() - 0.5) * 0.08, 1.15 + i * 0.27, -0.36);
    b.rotation.y = (fRand() - 0.5) * 0.12;
    finaleTower.add(b);
  }
  scene.add(finaleTower);

  // Warm sunrise god-ray & golden dust
  const godRay = createGodRayMesh('#ffe08a', 0.24, 14, 5.2);
  godRay.position.set(-2.5, 6.2, -3.5);
  godRay.rotation.z = -0.32;
  scene.add(godRay);

  const warmMotes = createParticleField(60, { color: '#ffe599', spread: 12, height: 6, size: 0.09 });
  scene.add(warmMotes);

  function update(localTime, actorMap, frameIndex, globalTime, shot) {
    const mode = shot?.state?.mode || 'minh_bully';
    const isSunrise = mode === 'grandma_warm' || mode === 'morning_finale';
    daySky.visible = !isSunrise;
    sunriseSky.visible = isSunrise;
    godRay.visible = isSunrise;
    scene.fog.color.set(isSunrise ? '#ffdfad' : '#d9ecff');

    const minh = actorMap.get('minh');
    const long = actorMap.get('long');
    const grandma = actorMap.get('grandma');

    minhEmptyPack.visible = !!(minh && minh.root.visible && mode !== 'morning_finale');
    if (minhEmptyPack.visible) {
      minhEmptyPack.position.set(minh.root.position.x, minh.root.position.y + 0.82, minh.root.position.z - 0.24);
    }

    longGoldTower.visible = !!(long && long.root.visible && mode === 'minh_bully');
    if (longGoldTower.visible) {
      longGoldTower.position.copy(long.root.position);
    }

    grandmaGlowBrick.visible = !!(grandma && grandma.root.visible && (mode === 'grandma_warm' || mode === 'morning_finale'));
    if (grandmaGlowBrick.visible) {
      grandmaGlowBrick.position.set(
        grandma.root.position.x + 0.16,
        grandma.root.position.y + 0.96 + Math.sin(globalTime * 3.5) * 0.04,
        grandma.root.position.z - 0.28
      );
    }

    grandmaCane.visible = !!(grandma && grandma.root.visible && mode === 'morning_finale');
    if (grandmaCane.visible) {
      grandmaCane.position.set(grandma.root.position.x - 0.42, 0.52, grandma.root.position.z + 0.18);
      grandmaCane.rotation.z = 0.12;
    }

    finaleTower.visible = !!(minh && minh.root.visible && mode === 'morning_finale');
    if (finaleTower.visible) {
      // Gentle slow heavy walking sway!
      const stepBob = Math.abs(Math.sin(globalTime * 2.8)) * 0.04;
      finaleTower.position.set(minh.root.position.x, minh.root.position.y + stepBob, minh.root.position.z);
      finaleTower.rotation.z = Math.sin(globalTime * 2.8) * 0.035;
    }

    // Red knitted beanie perched cleanly atop Minh's crown (above eyes) + white hair bun behind Grandma's crown!
    redBeanie.visible = !!(minh && minh.root.visible && (mode === 'grandma_warm' || mode === 'morning_finale'));
    if (redBeanie.visible) {
      redBeanie.position.set(minh.root.position.x, minh.root.position.y + 1.74, minh.root.position.z - 0.05);
    }

    grandmaBun.visible = !!(grandma && grandma.root.visible);
    if (grandmaBun.visible) {
      grandmaBun.position.copy(grandma.root.position);
    }

    warmMotes.userData?.update?.(globalTime);
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 4: STORM SUSPENSION BRIDGE (Tilt 45°, Cable Snap, Brick Slam Climax, Collapse!)
// ============================================================================
function buildStormBridge() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#243854', 0.016);
  scene.add(makeSkyDome('#15243b', '#274063', '#42648c'));
  const lightingCtx = makeLightRig(scene, '#d4e8ff', 2.05, '#7cb2eb', 1.25, 0.98);

  // Lightning flash directional light
  const lightning = new THREE.DirectionalLight('#f0f8ff', 0.0);
  lightning.position.set(-4, 18, 6);
  scene.add(lightning);

  // Raging dark-cyan foaming river far below the bridge (y = -4.2)
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    createPaintedMaterial({ color: '#1d4d70', accent: '#3d82b0', pattern: 'tile', roughness: 0.32, repeat: [18, 18] })
  );
  river.rotation.x = -Math.PI / 2;
  river.position.y = -4.0;
  scene.add(river);

  // Bright foam streaks scrolling fast across river
  const foamStrips = [];
  const foamMat = new THREE.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.72 });
  for (let i = 0; i < 20; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.34), foamMat);
    f.rotation.x = -Math.PI / 2;
    f.position.set((i % 4 - 1.5) * 6.5, -3.92, -14 + Math.floor(i / 4) * 6.2);
    scene.add(f);
    foamStrips.push(f);
  }

  // Valley rocky banks at near (z = +5.5) and far (z = -9.5)
  const rockMat = createPaintedMaterial({ color: '#4c5766', accent: '#28303b', pattern: 'plaster', roughness: 0.88, repeat: [4, 2] });
  const nearBank = new THREE.Mesh(new RoundedBoxGeometry(18, 5.0, 7.0, 2, 0.2), rockMat);
  nearBank.position.set(0, -2.5, 7.5);
  const farBank = new THREE.Mesh(new RoundedBoxGeometry(18, 5.0, 8.0, 2, 0.2), rockMat);
  farBank.position.set(0, -2.5, -12.0);
  scene.add(nearBank, farBank);

  // Bridge stone/steel towers + warm glowing bridge lanterns so bridge silhouette pops clearly!
  const towerMat = createPaintedMaterial({ color: '#616f85', accent: '#2f3742', pattern: 'concrete', roughness: 0.82, repeat: [1, 3] });
  const lanternMat = new THREE.MeshBasicMaterial({ color: '#ffdc75' });
  for (const tz of [4.2, -8.2]) {
    for (const tx of [-2.4, 2.4]) {
      const p = new THREE.Mesh(new RoundedBoxGeometry(0.65, 6.2, 0.65, 2, 0.04), towerMat);
      p.position.set(tx, 2.6, tz);
      addInkOutline(p, 1.03);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), lanternMat);
      lamp.position.set(tx, 5.65, tz);
      scene.add(p, lamp);
    }
    const cross = new THREE.Mesh(new RoundedBoxGeometry(5.4, 0.45, 0.55, 2, 0.03), towerMat);
    cross.position.set(0, 5.2, tz);
    scene.add(cross);
  }
  const bridgeWarmGlow = new THREE.PointLight('#ffd270', 2.4, 18);
  bridgeWarmGlow.position.set(0, 3.8, 1.5);
  scene.add(bridgeWarmGlow);

  // ---- TILTABLE / BREAKABLE SUSPENSION BRIDGE DECK ----
  const bridgePivot = new THREE.Group();
  bridgePivot.position.set(0, 0, -2.0); // center between z=+4.2 and z=-8.2

  const plankMat = createPaintedMaterial({ color: '#a87449', accent: '#5c3a1f', pattern: 'wood', roughness: 0.84, repeat: [4, 2] });
  const railMat = new THREE.MeshStandardMaterial({ color: '#a85a42', roughness: 0.78, metalness: 0.32 });

  // Split into near half (z = 0..+6.2) and far half (z = -6.2..0) so bridge can BREAK IN HALF!
  const nearHalf = new THREE.Group();
  const farHalf = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const zLocal = -5.8 + i * 0.77;
    const plank = new THREE.Mesh(new RoundedBoxGeometry(4.4, 0.22, 0.64, 2, 0.02), plankMat);
    plank.position.set(0, -0.11, zLocal);
    plank.receiveShadow = true;
    addInkOutline(plank, 1.02);
    if (zLocal >= 0) nearHalf.add(plank);
    else farHalf.add(plank);
  }
  // Rusty side guardrails
  for (const rx of [-2.15, 2.15]) {
    const rNear = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 6.2), railMat);
    rNear.position.set(rx, 0.92, 3.1);
    const rFar = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 6.2), railMat);
    rFar.position.set(rx, 0.92, -3.1);
    nearHalf.add(rNear);
    farHalf.add(rFar);
    for (const pz of [-5.5, -3.0, -0.6, 0.6, 3.0, 5.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.0, 0.09), railMat);
      post.position.set(rx, 0.45, pz);
      if (pz >= 0) nearHalf.add(post);
      else farHalf.add(post);
    }
  }
  bridgePivot.add(nearHalf, farHalf);
  scene.add(bridgePivot);

  // Suspension cables (left cable SNAPS during crisis!)
  const cableMat = new THREE.MeshStandardMaterial({ color: '#2a3038', roughness: 0.5, metalness: 0.6 });
  const rightCable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 13.0, 8), cableMat);
  rightCable.rotation.x = Math.PI / 2;
  rightCable.position.set(2.35, 3.4, -2.0);
  const leftCable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 13.0, 8), cableMat);
  leftCable.rotation.x = Math.PI / 2;
  leftCable.position.set(-2.35, 3.4, -2.0);
  scene.add(rightCable, leftCable);

  const snapSpark = createImpactBurst('#ffdd55', 20);
  snapSpark.position.set(-2.35, 3.4, -0.8);
  snapSpark.visible = false;
  scene.add(snapSpark);

  // Grandma's umbrella (flies away when gust hits!)
  const umbrella = new THREE.Group();
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(0.68, 0.34, 12),
    new THREE.MeshStandardMaterial({ color: '#d94854', roughness: 0.7 })
  );
  canopy.position.y = 0.65;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6), new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.6 }));
  shaft.position.y = 0.25;
  umbrella.add(canopy, shaft);
  scene.add(umbrella);

  // ---- MINH'S GROWING PROMISE BRICK MOUNTAIN (Up to 8 Glowing Golden-Stone Bricks!) ----
  const minhPackGroup = new THREE.Group();
  const minhPack = makeBackpack('#3b64a8', false);
  minhPack.position.set(0, 0.82, -0.34);
  minhPackGroup.add(minhPack);
  const promiseBricks = [];
  const pRand = mulberry32(42);
  for (let i = 0; i < 8; i++) {
    const b = makeBrick(0.78, 0.29, 0.50, i % 2 === 0 ? '#f5be36' : '#e08b28', '#8c4b0e', true);
    b.userData.targetY = 1.16 + i * 0.29;
    b.userData.offX = (pRand() - 0.5) * 0.10;
    b.position.set(b.userData.offX, 5.5, -0.36);
    b.visible = false;
    minhPackGroup.add(b);
    promiseBricks.push(b);
  }
  scene.add(minhPackGroup);

  // Floor anchor cracks & golden impact burst when promise bricks slam!
  const anchorCracks = createFloorCracks('#ffcf4a', 1.8);
  anchorCracks.position.set(0, 0.04, 0.2);
  anchorCracks.visible = false;
  scene.add(anchorCracks);

  const brickSlamBurst = createImpactBurst('#ffd84a', 20);
  brickSlamBurst.visible = false;
  scene.add(brickSlamBurst);

  // Worker empty backpacks + Grandma's white bun!
  const w1Pack = makeBackpack('#5c524a', true);
  const w2Pack = makeBackpack('#5c524a', true);
  const stormGrandmaBun = makeGrandmaBun();
  scene.add(w1Pack, w2Pack, stormGrandmaBun);

  // Horizontal storm rain streaks + flying tin roof sheet
  const rain = createParticleField(120, { color: '#a8ccf0', spread: 16, height: 9, size: 0.07 });
  scene.add(rain);

  const tinSheet = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.04, 1.1),
    new THREE.MeshStandardMaterial({ color: '#7a8899', roughness: 0.45, metalness: 0.6 })
  );
  scene.add(tinSheet);

  function update(localTime, actorMap, frameIndex, globalTime, shot) {
    const phase = shot?.state?.phase || 'storm_onset';
    const brickCount = shot?.state?.bricks ?? 0;

    // Periodic dramatic lightning flash
    const flashCycle = (globalTime * 0.42) % 1.0;
    lightning.intensity = (flashCycle > 0.92 && flashCycle < 0.96) ? 3.2 : 0.0;

    // Scrolling river foam
    for (const f of foamStrips) {
      f.position.x = ((f.position.x + 12 + globalTime * 4.5) % 24) - 12;
    }

    // Horizontal howling rain + flying corrugated tin roof
    rain.userData?.update?.(globalTime * 2.4);
    rain.rotation.z = -0.55;
    tinSheet.position.set(-8 + ((globalTime * 7.5) % 18), 3.4 + Math.sin(globalTime * 4) * 0.6, -4.5);
    tinSheet.rotation.set(globalTime * 2.5, globalTime * 1.8, 0.4);

    // Bridge tilt & cable snap!
    if (phase === 'storm_onset') {
      bridgePivot.rotation.z = Math.sin(globalTime * 3.5) * 0.08;
      leftCable.visible = true;
      snapSpark.visible = false;
      nearHalf.rotation.x = 0; farHalf.rotation.x = 0;
      nearHalf.position.y = 0; farHalf.position.y = 0;
    } else if (phase === 'cable_snap') {
      const u = clamp(localTime / 0.65, 0, 1);
      bridgePivot.rotation.z = lerp(0.05, 0.48, easeOutBack(u)) + Math.sin(globalTime * 5.0) * 0.035;
      leftCable.visible = localTime < 0.25;
      snapSpark.visible = localTime >= 0.20 && localTime <= 1.25;
      if (snapSpark.visible) snapSpark.userData.update(localTime - 0.20);
      nearHalf.rotation.x = 0; farHalf.rotation.x = 0;
    } else if (phase === 'rescue_collapse') {
      leftCable.visible = false;
      snapSpark.visible = false;
      const cu = clamp((localTime - 0.9) / 1.4, 0, 1);
      bridgePivot.rotation.z = lerp(0.42, 0.22, cu);
      // Bridge planks split & plunge into the river behind Minh & Grandma!
      farHalf.rotation.x = lerp(0, -0.78, easeOutCubic(cu));
      farHalf.position.y = lerp(0, -2.4, easeOutCubic(cu));
      nearHalf.rotation.x = lerp(0, 0.52, easeOutCubic(cu));
      nearHalf.position.y = lerp(0, -1.5, easeOutCubic(cu));
    } else {
      leftCable.visible = false;
      snapSpark.visible = false;
      bridgePivot.rotation.z = 0.42 + Math.sin(globalTime * 4.5) * 0.03;
      nearHalf.rotation.x = 0; farHalf.rotation.x = 0;
      nearHalf.position.y = 0; farHalf.position.y = 0;
    }

    // Grandma's umbrella + white bun
    const grandma = actorMap.get('grandma');
    stormGrandmaBun.visible = !!(grandma && grandma.root.visible);
    if (stormGrandmaBun.visible) stormGrandmaBun.position.copy(grandma.root.position);
    if (grandma && grandma.root.visible && phase === 'storm_onset') {
      umbrella.visible = true;
      umbrella.position.set(grandma.root.position.x + 0.35, grandma.root.position.y + 1.15, grandma.root.position.z + 0.15);
      umbrella.rotation.z = -0.35 + Math.sin(globalTime * 9) * 0.12;
    } else if (phase === 'cable_snap') {
      umbrella.visible = true;
      umbrella.position.set(lerp(0.5, 6.5, clamp(localTime / 1.4, 0, 1)), 2.2 + localTime * 1.4, -1.8);
      umbrella.rotation.z = -localTime * 4.5;
    } else {
      umbrella.visible = false;
    }

    // Workers empty backpacks pushed by storm gust!
    const w1 = actorMap.get('worker1');
    const w2 = actorMap.get('worker2');
    w1Pack.visible = !!(w1 && w1.root.visible);
    w2Pack.visible = !!(w2 && w2.root.visible);
    if (w1Pack.visible) {
      if (phase === 'workers_blown') w1.root.position.x = -0.6 + Math.sin(globalTime * 7) * 0.15 + clamp(localTime * 0.45, 0, 0.9);
      w1Pack.position.set(w1.root.position.x, w1.root.position.y + 0.82, w1.root.position.z - 0.25);
    }
    if (w2Pack.visible) {
      if (phase === 'workers_blown') w2.root.position.x = 0.8 + Math.sin(globalTime * 6.5) * 0.15 + clamp(localTime * 0.55, 0, 1.0);
      w2Pack.position.set(w2.root.position.x, w2.root.position.y + 0.82, w2.root.position.z - 0.25);
    }

    // Minh's glowing Promise Brick Mountain!
    const minh = actorMap.get('minh');
    minhPackGroup.visible = !!(minh && minh.root.visible);
    if (minhPackGroup.visible) {
      minhPackGroup.position.copy(minh.root.position);
      const isSlamming = phase === 'brick_slam_1' || phase === 'brick_slam_multi';
      for (let i = 0; i < promiseBricks.length; i++) {
        const b = promiseBricks[i];
        if (i < brickCount) {
          b.visible = true;
          if (isSlamming && i >= (phase === 'brick_slam_1' ? 0 : 1)) {
            const delay = (i - (phase === 'brick_slam_1' ? 0 : 1)) * 0.28;
            const u = clamp((localTime - delay) / 0.34, 0, 1);
            b.position.y = lerp(5.4, b.userData.targetY, easeOutCubic(u));
          } else {
            b.position.y = b.userData.targetY;
          }
        } else {
          b.visible = false;
        }
      }
      anchorCracks.visible = brickCount >= 1 && phase !== 'rescue_collapse' && phase !== 'storm_crowd_awe';
      if (anchorCracks.visible) {
        anchorCracks.position.set(minh.root.position.x, minh.root.position.y + 0.05, minh.root.position.z);
      }
      brickSlamBurst.visible = isSlamming && localTime >= 0.22 && localTime <= 1.35;
      if (brickSlamBurst.visible) {
        brickSlamBurst.position.set(minh.root.position.x, minh.root.position.y + 1.25, minh.root.position.z - 0.30);
        brickSlamBurst.userData.update((localTime - 0.22) % 0.6);
      }
    }
  }

  return { scene, lightingCtx, update };
}

export const SETS = {
  townSquare: buildTownSquare,
  dadKitchen: buildDadKitchen,
  schoolYard: buildSchoolYard,
  stormBridge: buildStormBridge,
};
