import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createPaintedMaterial, createSignTexture, addInkOutline } from '@engine/materials/painted.js';
import { createGodRayMesh, createParticleField, createDebrisBurst, createImpactBurst } from '@engine/fx/fx.js';
import { mulberry32, clamp, lerp, easeOutCubic } from '@engine/prng.js';

// ============================================================================
// EPISODE: "Thị trấn Hai Mặt Trời — Kẻ đánh cắp cái bóng thứ hai"
// Pure Gripping Survival / Thriller / Surreal Narrative — Rick's Clips Stickman 3D
// 5 Distinct Stylized Painted 3D Environments:
//   1. twinSunPlaza   — Quảng trường Hai Mặt Trời & Rìa Vùng Trắng (Act 1)
//   2. shadowAlley    — Hẻm Chợ Bóng Tối & Bóng Sơn Giả Bị Lộ (Act 2)
//   3. townHall       — Sảnh Đá Hoa Cương 3 Cái Bóng & Đèn Lồng Hút Bóng (Act 3)
//   4. sunTower       — Đỉnh Tháp Điện & Mặt Trời Xanh Nhân Tạo (Act 4)
//   5. midnightClimax — Quảng trường 00:00, Tắt Mặt Trời Xanh & Trả Lại Bóng (Act 5)
// ============================================================================

const shadowTexCache = new Map();

// Crisp stylized Stickman ground shadow silhouette (black or glowing cyan-blue!)
function getShadowTexture(color = '#0d1320', style = 'solid', tuft = false) {
  const key = `${color}|${style}|${tuft}`;
  if (shadowTexCache.has(key)) return shadowTexCache.get(key);
  const W = 256, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  ctx.save();
  if (style === 'dashed') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.setLineDash([20, 16]);
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.24, 52, 46, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.56, 46, 86, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    if (color !== '#0d1320') {
      ctx.shadowColor = color;
      ctx.shadowBlur = 24;
    }
    // Head
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.23, 54, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    // Optional Minh spiky hair tuft silhouette on stolen shadow!
    if (tuft) {
      ctx.beginPath();
      ctx.moveTo(W * 0.44, H * 0.14);
      ctx.lineTo(W * 0.54, H * 0.04);
      ctx.lineTo(W * 0.60, H * 0.15);
      ctx.closePath();
      ctx.fill();
    }
    // Bean torso
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.54, 50, 88, 0, 0, Math.PI * 2);
    ctx.fill();
    // Two legs extending down to feet at bottom (anchor!)
    ctx.lineWidth = 22;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W * 0.42, H * 0.68); ctx.lineTo(W * 0.36, H * 0.94);
    ctx.moveTo(W * 0.58, H * 0.68); ctx.lineTo(W * 0.64, H * 0.94);
    // Arms
    ctx.moveTo(W * 0.36, H * 0.44); ctx.lineTo(W * 0.18, H * 0.60);
    ctx.moveTo(W * 0.64, H * 0.44); ctx.lineTo(W * 0.82, H * 0.60);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  shadowTexCache.set(key, tex);
  return tex;
}

// Create a floor shadow strip anchored cleanly at the character's feet (0, 0.025, 0)
function makeGroundShadow({ color = '#0d1320', opacity = 0.78, angleY = -0.65, len = 2.05, width = 0.95, style = 'solid', tuft = false, additive = false } = {}) {
  const pivot = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, len);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -len * 0.48); // anchor near feet!
  const mat = new THREE.MeshBasicMaterial({
    map: getShadowTexture(color, style, tuft),
    transparent: true,
    opacity,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.028;
  pivot.add(mesh);
  pivot.rotation.y = angleY;
  return { pivot, mesh, mat };
}

function makeSkyDome(topHex, midHex, botHex) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, topHex);
  g.addColorStop(0.48, midHex);
  g.addColorStop(0.82, botHex);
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

// Giant stylized Twin Suns in the sky (Gold Sun left, Artificial Blue Sun right!)
function makeTwinSuns(scene, y = 14.5, z = -42) {
  const goldSun = new THREE.Group();
  const goldCore = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 20, 16),
    new THREE.MeshBasicMaterial({ color: '#ffd966', fog: false })
  );
  const goldHalo = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 4.1, 32),
    new THREE.MeshBasicMaterial({ color: '#ffae33', side: THREE.DoubleSide, transparent: true, opacity: 0.34, fog: false })
  );
  goldSun.add(goldCore, goldHalo);
  goldSun.position.set(-7.5, y, z);
  scene.add(goldSun);

  const blueSun = new THREE.Group();
  const blueCoreMat = new THREE.MeshBasicMaterial({ color: '#5be6ff', fog: false });
  const blueCore = new THREE.Mesh(new THREE.SphereGeometry(2.45, 20, 16), blueCoreMat);
  const blueHaloMat = new THREE.MeshBasicMaterial({ color: '#24b4ff', side: THREE.DoubleSide, transparent: true, opacity: 0.40, fog: false });
  const blueHalo = new THREE.Mesh(new THREE.RingGeometry(2.65, 4.0, 32), blueHaloMat);
  // Subtle dark mechanical ring hinting it's artificial!
  const mechRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.9, 0.14, 10, 32),
    new THREE.MeshBasicMaterial({ color: '#1b283b', fog: false })
  );
  mechRing.rotation.x = 0.45; mechRing.rotation.y = 0.3;
  blueSun.add(blueCore, blueHalo, mechRing);
  blueSun.position.set(7.5, y + 0.6, z);
  scene.add(blueSun);

  return { goldSun, blueSun, blueCoreMat, blueHaloMat };
}

function makePaintedFloor(size, baseHex, darkHex, accentHex, rep = 10) {
  const mat = createPaintedMaterial({ color: baseHex, accent: darkHex, pattern: 'tile', roughness: 0.85, repeat: [rep, rep] });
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
  ctx.fillText(title, 384, subtitle ? 98 : 128, 700);
  if (subtitle) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px "BeVietnamPro", sans-serif';
    ctx.fillText(subtitle, 384, 184, 700);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const box = new THREE.Mesh(new RoundedBoxGeometry(w + 0.14, h + 0.14, 0.14, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#1b2230', roughness: 0.7 }));
  addInkOutline(box, 1.03, 0.88);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.30, roughness: 0.4 }));
  face.position.z = 0.075;
  g.add(box, face);
  return { group: g, canvas: c, ctx, tex };
}

function makeTownHouse(x, z, rotY, wallHex, roofHex, boilRegistry) {
  const g = new THREE.Group();
  const wallMat = createPaintedMaterial({ color: wallHex, accent: '#2c3648', pattern: 'plaster', roughness: 0.85, repeat: [2, 2] });
  const roofMat = createPaintedMaterial({ color: roofHex, accent: '#1d2433', pattern: 'brick', roughness: 0.78 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(4.4, 5.2, 4.0, 2, 0.08), wallMat);
  body.position.y = 2.6; body.castShadow = true; body.receiveShadow = true;
  addInkOutline(body, 1.03, 0.88, boilRegistry);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(4.9, 0.75, 4.5, 2, 0.08), roofMat);
  roof.position.y = 5.45;
  addInkOutline(roof, 1.03, 0.88, boilRegistry);
  g.add(body, roof);

  const winMat = new THREE.MeshStandardMaterial({ color: '#ffe59c', emissive: '#ffbb44', emissiveIntensity: 0.35, roughness: 0.3 });
  for (const wx of [-1.1, 1.1]) {
    const win = new THREE.Mesh(new RoundedBoxGeometry(0.95, 1.15, 0.10, 2, 0.02), winMat);
    win.position.set(wx, 3.25, 2.02);
    g.add(win);
  }
  const door = new THREE.Mesh(new RoundedBoxGeometry(1.15, 2.0, 0.12, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#3b2c26', roughness: 0.8 }));
  door.position.set(0, 1.0, 2.02);
  g.add(door);

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

function makeClockTower(x, z, timeStr, boilRegistry) {
  const g = new THREE.Group();
  const stoneMat = createPaintedMaterial({ color: '#525d73', accent: '#2c3445', pattern: 'brick', roughness: 0.84, repeat: [2, 4] });
  const shaft = new THREE.Mesh(new RoundedBoxGeometry(3.4, 10.5, 3.4, 2, 0.10), stoneMat);
  shaft.position.y = 5.25; shaft.castShadow = true;
  addInkOutline(shaft, 1.035, 0.88, boilRegistry);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.0, 4), new THREE.MeshStandardMaterial({ color: '#252e40', roughness: 0.7 }));
  roof.position.y = 12.0; roof.rotation.y = Math.PI / 4;
  addInkOutline(roof, 1.04, 0.88, boilRegistry);
  g.add(shaft, roof);

  const clockSign = makePaintedSign(2.4, 1.25, '#101522', '#ff4d5e', timeStr, 'GIỜ KIỂM TRA 00:00', '#42d4ff');
  clockSign.group.position.set(0, 8.2, 1.76);
  g.add(clockSign.group);

  g.position.set(x, 0, z);
  return { group: g, clockSign };
}

function makeShadowLantern() {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#222834', roughness: 0.35, metalness: 0.72 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 12), metalMat);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.14, 12), metalMat);
  cap.position.y = 0.68;
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.20, 0.56, 16),
    new THREE.MeshStandardMaterial({ color: '#78e8ff', emissive: '#22c8ff', emissiveIntensity: 0.42, transparent: true, opacity: 0.72, roughness: 0.15 })
  );
  glass.position.y = 0.36;
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshBasicMaterial({ color: '#aef4ff' })
  );
  core.position.y = 0.36;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6), metalMat);
    bar.position.set(Math.cos(a) * 0.22, 0.36, Math.sin(a) * 0.22);
    g.add(bar);
  }
  g.add(base, cap, glass, core);
  return { group: g, core, glass };
}

// ============================================================================
// SET 1: twinSunPlaza — Quảng Trường Hai Mặt Trời & Vùng Trắng (Act 1)
// ============================================================================
function buildTwinSunPlaza(boilRegistry) {
  const scene = new THREE.Scene();
  scene.add(makeSkyDome('#1a2b4c', '#33527d', '#86a2be'));
  scene.fog = new THREE.FogExp2('#5a7599', 0.012);

  const hemi = new THREE.HemisphereLight('#a8d8ff', '#3a4256', 1.15);
  const goldLight = new THREE.DirectionalLight('#ffdf9e', 1.65);
  goldLight.position.set(-14, 18, 10);
  const blueLight = new THREE.DirectionalLight('#54d8ff', 1.25);
  blueLight.position.set(14, 16, 10);
  scene.add(hemi, goldLight, blueLight);

  makeTwinSuns(scene, 13.5, -42);

  // Cobblestone square
  scene.add(makePaintedFloor(90, '#6a7488', '#424b5e', '#8c96ab', 14));

  // Clock tower center-back
  const tower = makeClockTower(0, -14.5, 'CÒN 12 TIẾNG', boilRegistry);
  scene.add(tower.group);

  // Town houses on left & back-left
  scene.add(makeTownHouse(-8.8, -6.5, 0.55, '#6a748c', '#333d52', boilRegistry));
  scene.add(makeTownHouse(-9.5, 1.5, 0.72, '#5e6b82', '#2d374c', boilRegistry));
  scene.add(makeTownHouse(8.8, -8.5, -0.45, '#64728a', '#303b50', boilRegistry));

  // Luminous WHITE ZONE ("VÙNG TRẮNG") mist wall on far right edge!
  const whiteWall = new THREE.Mesh(
    new RoundedBoxGeometry(4.5, 14, 24, 3, 0.8),
    new THREE.MeshBasicMaterial({ color: '#eef4ff', transparent: true, opacity: 0.90 })
  );
  whiteWall.position.set(11.2, 6.5, -3.5);
  scene.add(whiteWall);
  const whiteSign = makePaintedSign(3.6, 1.35, '#181c28', '#ff5468', 'VÙNG TRẮNG', 'THIẾU 1 BÓNG = TRỤC XUẤT', '#ff5468');
  whiteSign.group.position.set(7.8, 3.1, -4.5);
  whiteSign.group.rotation.y = -0.68;
  scene.add(whiteSign.group);

  // Dual floor shadows attached to key actors (Minh loses cyan shadow; Citizens keep BOTH!)
  const minhBlack = makeGroundShadow({ color: '#0d1320', opacity: 0.80, angleY: 0.62, len: 2.15 });
  const minhCyan = makeGroundShadow({ color: '#38dcff', opacity: 0.75, angleY: -0.62, len: 2.15, additive: true });
  const minhGhost = makeGroundShadow({ color: '#4ee6ff', opacity: 0.65, angleY: -0.62, len: 2.15, style: 'dashed', additive: true });
  scene.add(minhBlack.pivot, minhCyan.pivot, minhGhost.pivot);

  const otherShadows = [];
  for (const id of ['cit1', 'cit2', 'patrol1']) {
    const b = makeGroundShadow({ color: '#0d1320', opacity: 0.78, angleY: 0.62, len: 2.0 });
    const c = makeGroundShadow({ color: '#34d4ff', opacity: 0.72, angleY: -0.62, len: 2.0, additive: true });
    scene.add(b.pivot, c.pivot);
    otherShadows.push({ id, b, c });
  }

  // Volumetric patrol sweep cone for Act 1 rule explanation
  const patrolCone = createGodRayMesh({ color: '#d8f4ff', topRadius: 0.25, bottomRadius: 2.8, height: 11, opacity: 0.22 });
  patrolCone.position.set(2.5, 5.2, -2.5);
  patrolCone.rotation.z = 0.22;
  scene.add(patrolCone);

  const motes = createParticleField({ count: 65, bounds: [18, 10, 18], center: [0, 5, -2], color: '#8ae8ff', size: 0.16, style: 'dust' });
  scene.add(motes);

  const lightingCtx = {
    keyDir: new THREE.Vector3(-0.6, 0.8, 0.5).normalize(),
    tint: new THREE.Color('#eef4ff'),
    shadowTint: new THREE.Color('#8ea2c4'),
    rimColor: new THREE.Color('#42d4ff'),
    rimStrength: 0.32,
    rimDir2D: new THREE.Vector2(1, 0.3),
  };

  function update(localTime, actorMap, _frameIndex, globalTime, shot) {
    const st = shot.state || {};
    motes.userData.update(globalTime);
    patrolCone.visible = !!st.showSweep;
    patrolCone.rotation.z = Math.sin(globalTime * 1.4) * 0.35;

    const minh = actorMap.get('minh');
    if (minh && minh.root.visible) {
      const p = minh.root.position;
      minhBlack.pivot.visible = true;
      minhBlack.pivot.position.set(p.x, p.y, p.z);
      minhCyan.pivot.position.set(p.x, p.y, p.z);
      minhGhost.pivot.position.set(p.x, p.y, p.z);

      if (st.minhHasCyan === false) {
        minhCyan.pivot.visible = false;
        minhGhost.pivot.visible = true;
        minhGhost.mat.opacity = 0.35 + 0.35 * Math.sin(globalTime * 7);
      } else if (st.minhHasCyan === 'fading') {
        const fade = clamp(1 - localTime / 1.4, 0, 1);
        minhCyan.pivot.visible = fade > 0.02;
        minhCyan.mat.opacity = 0.78 * fade;
        minhGhost.pivot.visible = true;
        minhGhost.mat.opacity = (1 - fade) * 0.65;
      } else {
        minhCyan.pivot.visible = true;
        minhCyan.mat.opacity = 0.75;
        minhGhost.pivot.visible = false;
      }
    } else {
      minhBlack.pivot.visible = false;
      minhCyan.pivot.visible = false;
      minhGhost.pivot.visible = false;
    }

    for (const s of otherShadows) {
      const ch = actorMap.get(s.id);
      const vis = !!(ch && ch.root.visible);
      s.b.pivot.visible = vis;
      s.c.pivot.visible = vis;
      if (vis) {
        s.b.pivot.position.copy(ch.root.position);
        s.c.pivot.position.copy(ch.root.position);
      }
    }
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 2: shadowAlley — Hẻm Chợ Bóng Tối & Bóng Sơn Giả Bị Lộ (Act 2)
// ============================================================================
function buildShadowAlley(boilRegistry) {
  const scene = new THREE.Scene();
  scene.add(makeSkyDome('#0e1320', '#182236', '#28354c'));
  scene.fog = new THREE.FogExp2('#161e2e', 0.028);

  scene.add(new THREE.HemisphereLight('#7a9ac4', '#2b3246', 1.35));
  const alleyKey = new THREE.DirectionalLight('#ffe0b5', 1.75);
  alleyKey.position.set(-6, 12, 8);
  const cyanBounce = new THREE.PointLight('#38dcff', 3.8, 18);
  cyanBounce.position.set(0, 2.8, -1.2);
  scene.add(alleyKey, cyanBounce);

  // Wet dark alley asphalt floor (legible painted blue-slate so black & cyan shadows both pop!)
  scene.add(makePaintedFloor(60, '#4c566b', '#31384a', '#63708a', 12));

  // Flanking brick alley walls + overhead concrete underpass bridge
  const brickMat = createPaintedMaterial({ color: '#3d4354', accent: '#242936', pattern: 'brick', roughness: 0.88, repeat: [5, 3] });
  for (const wx of [-5.2, 5.2]) {
    const wall = new THREE.Mesh(new RoundedBoxGeometry(1.2, 8.5, 28, 2, 0.08), brickMat);
    wall.position.set(wx, 4.25, -4);
    addInkOutline(wall, 1.025, 0.85, boilRegistry);
    scene.add(wall);
  }
  const bridge = new THREE.Mesh(new RoundedBoxGeometry(11.6, 2.2, 9.0, 2, 0.12), brickMat);
  bridge.position.set(0, 7.6, -5.5);
  addInkOutline(bridge, 1.025, 0.85, boilRegistry);
  scene.add(bridge);

  // Glowing Neon Market Sign "CHỢ BÓNG TỐI · ĐỒ CẤM"
  const marketSign = makePaintedSign(4.6, 1.4, '#141222', '#38e0ff', 'CHỢ BÓNG TỐI', 'SƠN BÓNG GIẢ · ĐỒ CẤM', '#ff4d63');
  marketSign.group.position.set(0, 5.2, -7.8);
  scene.add(marketSign.group);

  // Wooden smuggler crate table + glowing cyan spray paint cans!
  const crate = new THREE.Mesh(
    new RoundedBoxGeometry(1.6, 1.0, 1.0, 2, 0.05),
    createPaintedMaterial({ color: '#6e4c32', accent: '#3e291a', pattern: 'wood', roughness: 0.86 })
  );
  crate.position.set(0.0, 0.5, -1.5);
  addInkOutline(crate, 1.035, 0.88, boilRegistry);
  scene.add(crate);

  const canMat = new THREE.MeshStandardMaterial({ color: '#2bd4ff', emissive: '#14a8e0', emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.4 });
  for (const cx of [-0.38, 0.0, 0.38]) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.38, 12), canMat);
    can.position.set(cx, 1.19, -1.45);
    addInkOutline(can, 1.06, 0.88);
    scene.add(can);
  }

  // Hanging amber/red paper lanterns
  const lanternMat = new THREE.MeshStandardMaterial({ color: '#ff9642', emissive: '#ff6a18', emissiveIntensity: 0.42, roughness: 0.4 });
  for (const [lx, lz] of [[-3.4, -3.5], [3.4, -3.5], [-3.4, 1.2], [3.4, 1.2]]) {
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), lanternMat);
    lan.position.set(lx, 4.4, lz);
    scene.add(lan);
  }

  // Patrol Searchlight Cone + Red Alert Flash light!
  const searchCone = createGodRayMesh({ color: '#fff3c4', topRadius: 0.25, bottomRadius: 3.1, height: 10.5, opacity: 0.26 });
  searchCone.position.set(-3.2, 4.8, 0.5);
  searchCone.rotation.z = -0.35;
  scene.add(searchCone);

  const alertLight = new THREE.PointLight('#ff2838', 0.0, 18);
  alertLight.position.set(-2.5, 4.0, 2.0);
  scene.add(alertLight);

  // ---- KEY STORY VISUAL: MINH'S REAL BLACK SHADOW vs FROZEN PAINTED CYAN SHADOW! ----
  const minhBlack = makeGroundShadow({ color: '#0a0e16', opacity: 0.85, angleY: 0.58, len: 2.0 });
  const fakePaintShadow = makeGroundShadow({ color: '#2de4ff', opacity: 0.85, angleY: -0.58, len: 2.0, additive: true });
  scene.add(minhBlack.pivot, fakePaintShadow.pivot);

  const lightingCtx = {
    keyDir: new THREE.Vector3(-0.4, 0.85, 0.5).normalize(),
    tint: new THREE.Color('#dce6f5'),
    shadowTint: new THREE.Color('#6a7b9c'),
    rimColor: new THREE.Color('#34d4ff'),
    rimStrength: 0.36,
    rimDir2D: new THREE.Vector2(0.8, 0.4),
  };

  function update(localTime, actorMap, _frameIndex, globalTime, shot) {
    const st = shot.state || {};
    const mode = st.mode || 'market';
    const minh = actorMap.get('minh');

    searchCone.visible = mode === 'caught' || mode === 'chase';
    alertLight.intensity = (mode === 'caught' || mode === 'chase') ? (2.5 + 2.5 * Math.sin(globalTime * 14)) : 0;

    if (mode === 'caught' && minh && minh.root.visible) {
      // Minh steps right (x = -0.85 -> +0.85) while the painted cyan shadow STAYS FROZEN at x = -0.85 — BOTH clearly in frame!
      const walkU = clamp(localTime / 2.2, 0, 1);
      const mx = lerp(-0.85, 0.90, easeOutCubic(walkU));
      const bob = Math.abs(Math.sin(localTime * 10)) * 0.06;
      minh.root.position.set(mx, bob, 0.8);
      minhBlack.pivot.visible = true;
      minhBlack.pivot.position.set(mx, 0, 0.8);

      // FROZEN painted fake shadow left behind on asphalt!
      fakePaintShadow.pivot.visible = true;
      fakePaintShadow.pivot.position.set(-0.85, 0, 0.8);
      searchCone.rotation.z = lerp(-0.48, -0.18, walkU);
    } else if (mode === 'chase' && minh && minh.root.visible) {
      const runU = clamp(localTime / 2.4, 0, 1);
      minh.root.position.set(lerp(-0.2, 2.4, runU), Math.abs(Math.sin(localTime * 15)) * 0.09, lerp(1.5, -4.5, runU));
      minhBlack.pivot.visible = true;
      minhBlack.pivot.position.set(minh.root.position.x, 0, minh.root.position.z);
      fakePaintShadow.pivot.visible = false;

      const p1 = actorMap.get('patrol1');
      if (p1 && p1.root.visible) {
        p1.root.position.set(lerp(-2.2, 0.6, runU), Math.abs(Math.sin(localTime * 14 + 1)) * 0.08, lerp(2.8, -2.2, runU));
      }
      const p2 = actorMap.get('patrol2');
      if (p2 && p2.root.visible) {
        p2.root.position.set(lerp(-3.2, -0.5, runU), Math.abs(Math.sin(localTime * 14 + 2)) * 0.08, lerp(3.4, -1.6, runU));
      }
    } else {
      fakePaintShadow.pivot.visible = !!st.showPaintedOnGround;
      if (minh && minh.root.visible) {
        minhBlack.pivot.visible = true;
        minhBlack.pivot.position.copy(minh.root.position);
        fakePaintShadow.pivot.position.copy(minh.root.position);
      } else {
        minhBlack.pivot.visible = false;
      }
    }
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 3: townHall — Sảnh Đá Hoa Cương 3 Cái Bóng & Đèn Lồng Hút Bóng (Act 3)
// ============================================================================
function buildTownHall(boilRegistry) {
  const scene = new THREE.Scene();
  scene.add(makeSkyDome('#182236', '#2a3c58', '#526c8c'));
  scene.fog = new THREE.FogExp2('#243044', 0.015);

  scene.add(new THREE.HemisphereLight('#cde4ff', '#3c4252', 1.15));
  const goldBeamLight = new THREE.DirectionalLight('#ffe4a6', 1.75);
  goldBeamLight.position.set(-10, 14, 6);
  const blueBeamLight = new THREE.DirectionalLight('#48dcff', 1.45);
  blueBeamLight.position.set(10, 14, 6);
  scene.add(goldBeamLight, blueBeamLight);

  // Rich cool slate-blue marble floor so ALL 3 MAYOR SHADOWS (1 black + 2 vivid cyan!) POP WITH 100% CLARITY!
  scene.add(makePaintedFloor(50, '#5a6882', '#3f4b61', '#7585a3', 10));

  // Back wall with grand arched windows & gold-trimmed banner "TÒA THỊ CHÍNH"
  const wallMat = createPaintedMaterial({ color: '#4c576e', accent: '#323a4d', pattern: 'plaster', roughness: 0.82, repeat: [6, 3] });
  const backWall = new THREE.Mesh(new RoundedBoxGeometry(24, 11, 1.0, 2, 0.08), wallMat);
  backWall.position.set(0, 5.5, -7.2);
  scene.add(backWall);

  const hallSign = makePaintedSign(4.6, 1.15, '#192234', '#ffd84a', 'TÒA THỊ CHÍNH', 'PHÒNG MẬT THỊ TRƯỞNG', '#ffd84a');
  hallSign.group.position.set(0, 6.2, -6.6);
  scene.add(hallSign.group);

  // Grand fluted marble pillars (foreground left pillar is where Minh hides & peeks!)
  const pillarMat = createPaintedMaterial({ color: '#bcc6d6', accent: '#8d99ad', pattern: 'concrete', roughness: 0.72 });
  for (const [px, pz] of [[-2.75, 1.6], [3.6, 1.6], [-4.8, -3.8], [4.8, -3.8]]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 9.5, 14), pillarMat);
    pil.position.set(px, 4.75, pz);
    addInkOutline(pil, 1.035, 0.88, boilRegistry);
    scene.add(pil);
  }

  // Two crossing volumetric sunbeams (Gold from left + Cyan from right!)
  const rayGold = createGodRayMesh({ color: '#ffd978', topRadius: 0.8, bottomRadius: 3.2, height: 11, opacity: 0.16 });
  rayGold.position.set(-2.5, 5.0, -1.8); rayGold.rotation.z = -0.35;
  const rayBlue = createGodRayMesh({ color: '#46dcff', topRadius: 0.8, bottomRadius: 3.2, height: 11, opacity: 0.18 });
  rayBlue.position.set(2.8, 5.0, -1.8); rayBlue.rotation.z = 0.35;
  scene.add(rayGold, rayBlue);

  // ---- MAYOR'S 3 UNMISTAKABLE SHADOWS ON THE SLATE MARBLE FLOOR!! ----
  const mayorBlack = makeGroundShadow({ color: '#0a0e16', opacity: 0.90, angleY: 0.78, len: 2.35, width: 1.05 });
  const mayorCyanOwn = makeGroundShadow({ color: '#38d0ff', opacity: 0.88, angleY: -0.35, len: 2.20, width: 1.00, additive: true });
  // THE STOLEN 3RD SHADOW (Minh's spiky hair silhouette, trembling & clearly separated!)
  const mayorStolen3rd = makeGroundShadow({ color: '#3cf4ff', opacity: 0.96, angleY: -1.32, len: 2.40, width: 1.08, tuft: true, additive: true });
  scene.add(mayorBlack.pivot, mayorCyanOwn.pivot, mayorStolen3rd.pivot);

  // Velvet Pedestal + Mayor's Glowing Glass Shadow Lantern (for Secret Room Close-up!)
  const pedestal = new THREE.Mesh(
    new RoundedBoxGeometry(1.05, 1.25, 1.05, 2, 0.06),
    createPaintedMaterial({ color: '#4a202c', accent: '#2b1018', pattern: 'plain', roughness: 0.75 })
  );
  pedestal.position.set(2.15, 0.625, -2.0);
  addInkOutline(pedestal, 1.035, 0.88, boilRegistry);
  const lantern = makeShadowLantern();
  lantern.group.position.set(2.15, 1.28, -2.0);
  lantern.group.scale.setScalar(1.35);
  scene.add(pedestal, lantern.group);

  const lanternLight = new THREE.PointLight('#38dcff', 2.8, 10);
  lanternLight.position.set(2.15, 1.9, -2.0);
  scene.add(lanternLight);

  const wisps = createParticleField({ count: 40, bounds: [1.2, 1.4, 1.2], center: [2.15, 1.75, -2.0], color: '#78f2ff', size: 0.14, style: 'star' });
  scene.add(wisps);

  const lightingCtx = {
    keyDir: new THREE.Vector3(-0.5, 0.85, 0.4).normalize(),
    tint: new THREE.Color('#f4f7ff'),
    shadowTint: new THREE.Color('#96a8c4'),
    rimColor: new THREE.Color('#42dcff'),
    rimStrength: 0.34,
    rimDir2D: new THREE.Vector2(1, 0.3),
  };

  function update(_localTime, actorMap, _frameIndex, globalTime, _shot) {
    wisps.userData.update(globalTime * 1.4);
    lantern.core.scale.setScalar(0.9 + 0.16 * Math.sin(globalTime * 8));

    const mayor = actorMap.get('mayor');
    if (mayor && mayor.root.visible) {
      const p = mayor.root.position;
      mayorBlack.pivot.visible = true;
      mayorCyanOwn.pivot.visible = true;
      mayorStolen3rd.pivot.visible = true;
      mayorBlack.pivot.position.set(p.x, p.y, p.z);
      mayorCyanOwn.pivot.position.set(p.x, p.y, p.z);
      mayorStolen3rd.pivot.position.set(p.x, p.y, p.z);
      // Stolen 3rd shadow visibly trembles & struggles to pull away!!
      mayorStolen3rd.pivot.rotation.y = -1.32 + Math.sin(globalTime * 14) * 0.14;
      mayorStolen3rd.mesh.scale.set(1 + Math.sin(globalTime * 11) * 0.05, 1, 1 + Math.cos(globalTime * 9) * 0.06);
    } else {
      mayorBlack.pivot.visible = false;
      mayorCyanOwn.pivot.visible = false;
      mayorStolen3rd.pivot.visible = false;
    }
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 4: sunTower — Đỉnh Tháp Điện & Mặt Trời Xanh Nhân Tạo (Act 4)
// ============================================================================
function buildSunTower(boilRegistry) {
  const scene = new THREE.Scene();
  scene.add(makeSkyDome('#0a1224', '#132444', '#1e3c68'));
  scene.fog = new THREE.FogExp2('#11203a', 0.014);

  scene.add(new THREE.HemisphereLight('#6cc8ff', '#1b2234', 1.05));
  const sunGlow = new THREE.PointLight('#3cd8ff', 4.5, 28);
  sunGlow.position.set(0, 7.2, -7.5);
  const deckFill = new THREE.DirectionalLight('#ffd8a8', 0.95);
  deckFill.position.set(-8, 10, 10);
  scene.add(sunGlow, deckFill);

  // Industrial steel generator platform
  const deck = new THREE.Mesh(
    new RoundedBoxGeometry(14, 0.8, 14, 2, 0.06),
    createPaintedMaterial({ color: '#394354', accent: '#232a36', pattern: 'concrete', roughness: 0.72, repeat: [6, 6] })
  );
  deck.position.set(0, -0.4, 0);
  scene.add(deck);

  // Safety hazard railing along back edge
  const railMat = new THREE.MeshStandardMaterial({ color: '#f0b830', roughness: 0.55 });
  const railBar = new THREE.Mesh(new RoundedBoxGeometry(13.6, 0.12, 0.12, 2, 0.02), railMat);
  railBar.position.set(0, 1.15, -4.6);
  scene.add(railBar);

  // ---- GIANT ARTIFICIAL BLUE SUN UP CLOSE (CAGED IN IRON RINGS!) ----
  const artiSun = new THREE.Group();
  const artiMat = new THREE.MeshStandardMaterial({ color: '#68ecff', emissive: '#22c4ff', emissiveIntensity: 0.75, roughness: 0.2 });
  const artiCore = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 18), artiMat);
  const ironMat = new THREE.MeshStandardMaterial({ color: '#242d3d', roughness: 0.45, metalness: 0.7 });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.24, 12, 36), ironMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.20, 12, 36), ironMat);
  ring2.rotation.x = Math.PI * 0.45;
  artiSun.add(artiCore, ring1, ring2);
  artiSun.position.set(0, 7.5, -9.2);
  scene.add(artiSun);

  // Heavy pulsing blue power cables feeding down from the Artificial Blue Sun into the Master Breaker!
  const cableMat = new THREE.MeshStandardMaterial({ color: '#32c8ff', emissive: '#1498e0', emissiveIntensity: 0.40, roughness: 0.3 });
  for (const cx of [-2.4, 0, 2.4]) {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 7.8, 10), cableMat);
    cable.position.set(cx, 3.6, -5.8);
    cable.rotation.x = -0.52;
    scene.add(cable);
  }

  // ---- MASTER BREAKER LEVER BOX + DIGITAL 00:00 TIMER (Front-Right: x = +1.35, z = -1.6) ----
  const boxGroup = new THREE.Group();
  const boxMesh = new THREE.Mesh(
    new RoundedBoxGeometry(2.1, 2.6, 0.95, 2, 0.08),
    createPaintedMaterial({ color: '#343d4e', accent: '#202632', pattern: 'concrete', roughness: 0.65 })
  );
  boxMesh.position.y = 1.3;
  addInkOutline(boxMesh, 1.035, 0.88, boilRegistry);
  boxGroup.add(boxMesh);

  const timerSign = makePaintedSign(1.85, 0.88, '#101522', '#ff4d5e', 'HẸN GIỜ: 00:00', 'NGẮT MẶT TRỜI XANH', '#38dcff');
  timerSign.group.position.set(0, 2.02, 0.50);
  boxGroup.add(timerSign.group);

  // Giant Red Master Lever pivoting cleanly!
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, 1.05, 0.48);
  const arm = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.95, 0.14, 2, 0.03), ironMat);
  arm.position.y = 0.42;
  const handle = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.22, 0.22, 2, 0.04), new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.4 }));
  handle.position.y = 0.88;
  addInkOutline(handle, 1.05, 0.88);
  leverPivot.add(arm, handle);
  boxGroup.add(leverPivot);

  boxGroup.position.set(1.05, 0, -1.5);
  boxGroup.rotation.y = -0.20;
  scene.add(boxGroup);

  const sparks = createParticleField({ count: 70, bounds: [12, 9, 10], center: [0, 4.5, -4], color: '#68ecff', size: 0.16, style: 'star' });
  scene.add(sparks);
  const flipBurst = createImpactBurst([1.05, 1.35, -1.0], '#ffd84a');
  flipBurst.visible = false;
  scene.add(flipBurst);

  const lightingCtx = {
    keyDir: new THREE.Vector3(0, 0.9, -0.4).normalize(),
    tint: new THREE.Color('#cceeff'),
    shadowTint: new THREE.Color('#426085'),
    rimColor: new THREE.Color('#4ae6ff'),
    rimStrength: 0.50,
    rimDir2D: new THREE.Vector2(0, 1),
  };

  function update(localTime, _actorMap, _frameIndex, globalTime, shot) {
    const st = shot.state || {};
    const flipped = !!st.flipped;
    sparks.userData.update(globalTime * 1.5);

    ring1.rotation.z = globalTime * (flipped ? 0.05 : 0.65);
    ring2.rotation.y = globalTime * (flipped ? 0.04 : -0.55);

    if (flipped) {
      const u = clamp(localTime / 0.35, 0, 1);
      leverPivot.rotation.x = lerp(-0.65, 2.35, easeOutCubic(u)); // SNAPS DOWN!!
      const shutU = clamp((localTime - 0.15) / 0.5, 0, 1);
      artiMat.emissiveIntensity = lerp(0.75, 0.02, shutU);
      artiMat.color.set(shutU > 0.5 ? '#1b2434' : '#68ecff');
      cableMat.emissiveIntensity = lerp(0.40, 0.0, shutU);
      sunGlow.intensity = lerp(4.5, 0.3, shutU);
      flipBurst.userData.update(localTime);
    } else {
      leverPivot.rotation.x = -0.65;
      artiMat.emissiveIntensity = 0.68 + 0.12 * Math.sin(globalTime * 6);
      artiMat.color.set('#68ecff');
      cableMat.emissiveIntensity = 0.38;
      sunGlow.intensity = 4.5;
      flipBurst.visible = false;
    }
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 5: midnightClimax — Quảng Trường 00:00, Tắt Mặt Trời Xanh & Trả Lại Bóng (Act 5)
// ============================================================================
function buildMidnightClimax(boilRegistry) {
  const scene = new THREE.Scene();
  const skyMesh = makeSkyDome('#0c1428', '#1a2846', '#334866');
  scene.add(skyMesh);
  scene.fog = new THREE.FogExp2('#18243a', 0.012);

  const hemi = new THREE.HemisphereLight('#88b8e8', '#222838', 1.05);
  const goldLight = new THREE.DirectionalLight('#ffda8c', 1.75);
  goldLight.position.set(-14, 18, 10);
  const blueLight = new THREE.DirectionalLight('#4ad8ff', 1.45);
  blueLight.position.set(14, 16, 10);
  scene.add(hemi, goldLight, blueLight);

  const suns = makeTwinSuns(scene, 13.5, -42);

  // Clean wide night square floor so the 1-shadow vs 2-shadow twist is INSTANTLY OBVIOUS!
  scene.add(makePaintedFloor(90, '#626c80', '#3e4658', '#838ea6', 14));

  const tower = makeClockTower(0, -15.5, '23:59', boilRegistry);
  scene.add(tower.group);

  // Elevated Marble Mayor Podium (left-center: x = -2.2, z = -2.5)
  const podium = new THREE.Mesh(
    new RoundedBoxGeometry(3.8, 0.95, 3.0, 2, 0.08),
    createPaintedMaterial({ color: '#8d97aa', accent: '#5c6678', pattern: 'concrete', roughness: 0.72 })
  );
  podium.position.set(-2.2, 0.475, -2.5);
  addInkOutline(podium, 1.03, 0.88, boilRegistry);
  scene.add(podium);

  // White Zone Wall on far right edge!
  const whiteWall = new THREE.Mesh(
    new RoundedBoxGeometry(4.5, 14, 24, 3, 0.8),
    new THREE.MeshBasicMaterial({ color: '#eef4ff', transparent: true, opacity: 0.92 })
  );
  whiteWall.position.set(10.5, 6.5, -2.0);
  scene.add(whiteWall);

  // Mayor's Shadow Lantern (held beside podium, then SHATTERS!)
  const lantern = makeShadowLantern();
  lantern.group.position.set(-1.35, 1.95, -2.1);
  lantern.group.scale.setScalar(1.1);
  scene.add(lantern.group);

  const shatterDebris = createDebrisBurst([-1.35, 1.0, -2.1], 22, 515);
  shatterDebris.visible = false;
  scene.add(shatterDebris);

  // Patrol Spotlight Cone (first pins Minh, then SWINGS to lock onto Mayor!)
  const spotlight = createGodRayMesh({ color: '#fff3c4', topRadius: 0.35, bottomRadius: 3.0, height: 12, opacity: 0.25 });
  spotlight.position.set(2.2, 5.8, 0.0);
  scene.add(spotlight);

  // ---- DRAMATIC SHADOW SYSTEM (THE HEART OF THE TWIST!) ----
  const minhBlack = makeGroundShadow({ color: '#0b101c', opacity: 0.86, angleY: 0.65, len: 2.1 });
  const minhCyan = makeGroundShadow({ color: '#38e4ff', opacity: 0.88, angleY: -0.65, len: 2.1, tuft: true, additive: true });
  scene.add(minhBlack.pivot, minhCyan.pivot);

  const mayorBlack = makeGroundShadow({ color: '#0b101c', opacity: 0.86, angleY: 0.65, len: 2.1 });
  const mayorCyanExposed = makeGroundShadow({ color: '#26f0ff', opacity: 0.95, angleY: -0.75, len: 2.35, tuft: true, additive: true });
  scene.add(mayorBlack.pivot, mayorCyanExposed.pivot);

  const crowdShadows = [];
  for (const id of ['cit1', 'cit2', 'cit3', 'patrol1', 'patrol2']) {
    const b = makeGroundShadow({ color: '#0b101c', opacity: 0.82, angleY: 0.65, len: 1.95 });
    const c = makeGroundShadow({ color: '#34d4ff', opacity: 0.72, angleY: -0.65, len: 1.95, additive: true });
    scene.add(b.pivot, c.pivot);
    crowdShadows.push({ id, b, c });
  }

  // ---- 24 SOARING CYAN SHADOW SPIRITS FLYING FREE FROM SHATTERED LANTERN! ----
  const spiritMat = new THREE.MeshBasicMaterial({ color: '#5beeff', transparent: true, opacity: 0.92 });
  const spirits = [];
  const rand = mulberry32(4409);
  for (let i = 0; i < 24; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(i === 0 ? 0.26 : 0.14, 10, 8), spiritMat);
    sp.visible = false;
    scene.add(sp);
    spirits.push({
      mesh: sp,
      isMinh: i === 0,
      tx: i === 0 ? 2.2 : (6.5 + rand() * 5.0),
      ty: i === 0 ? 0.35 : (2.5 + rand() * 7.5),
      tz: i === 0 ? 0.4 : (-8.0 + rand() * 10.0),
      delay: i === 0 ? 0.0 : (rand() * 0.55),
    });
  }

  let lastClock = '23:59';
  function setClockText(txt) {
    if (txt === lastClock) return;
    lastClock = txt;
    const ctx = tower.clockSign.ctx;
    ctx.fillStyle = '#101522'; ctx.fillRect(0, 0, 768, 256);
    ctx.strokeStyle = txt === '00:00' ? '#ff4d5e' : '#42d4ff'; ctx.lineWidth = 14; ctx.strokeRect(10, 10, 748, 236);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = txt === '00:00' ? '#ff4d5e' : '#ffd84a';
    ctx.font = '800 84px "BeVietnamPro", sans-serif';
    ctx.fillText(txt, 384, 104);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 38px "BeVietnamPro", sans-serif';
    ctx.fillText(txt === '00:00' ? 'MẶT TRỜI XANH TẮT!' : 'GIỜ KIỂM TRA', 384, 192);
    tower.clockSign.tex.needsUpdate = true;
  }

  const lightingCtx = {
    keyDir: new THREE.Vector3(-0.6, 0.85, 0.5).normalize(),
    tint: new THREE.Color('#eef2ff'),
    shadowTint: new THREE.Color('#7888a8'),
    rimColor: new THREE.Color('#ffd84a'),
    rimStrength: 0.35,
    rimDir2D: new THREE.Vector2(-1, 0.4),
  };

  function update(localTime, actorMap, _frameIndex, globalTime, shot) {
    const st = shot.state || {};
    const phase = st.phase || 'before_blackout';
    const blueOff = phase !== 'before_blackout' && phase !== 'finale';
    setClockText(phase === 'before_blackout' ? '23:59' : '00:00');

    // Toggle Artificial Blue Sun!
    if (blueOff) {
      suns.blueCoreMat.color.set('#182030');
      suns.blueHaloMat.opacity = 0.0;
      blueLight.intensity = 0.12;
    } else {
      suns.blueCoreMat.color.set('#5be6ff');
      suns.blueHaloMat.opacity = 0.42;
      blueLight.intensity = 1.45;
    }

    // Lantern & shatter spirits
    shatterDebris.visible = phase === 'lantern_shatter';
    if (phase === 'lantern_shatter') {
      lantern.group.visible = localTime < 0.35;
      lantern.group.position.y = lerp(1.95, 1.0, clamp(localTime / 0.35, 0, 1));
      if (localTime >= 0.30) shatterDebris.userData.update(localTime - 0.30);

      spirits.forEach(s => {
        const u = clamp((localTime - 0.32 - s.delay) / 1.45, 0, 1);
        s.mesh.visible = u > 0.01 && u < 0.99;
        if (s.mesh.visible) {
          s.mesh.position.set(
            lerp(-1.35, s.tx, easeOutCubic(u)),
            lerp(1.05, s.ty, u) + Math.sin(u * Math.PI) * (s.isMinh ? 2.4 : 3.2),
            lerp(-2.1, s.tz, easeOutCubic(u))
          );
        }
      });
    } else {
      lantern.group.visible = phase === 'before_blackout' || phase === 'blackout_reveal';
      lantern.group.position.set(-1.35, 1.95, -2.1);
      spirits.forEach(s => { s.mesh.visible = false; });
    }

    // Spotlight aims at Minh before blackout, then locks onto Mayor!
    if (phase === 'before_blackout') {
      spotlight.position.set(2.2, 5.8, 0.4);
      spotlight.rotation.z = 0.08;
    } else {
      spotlight.position.set(-2.2, 6.2, -2.5);
      spotlight.rotation.z = -0.10;
    }

    // Minh shadows
    const minh = actorMap.get('minh');
    if (minh && minh.root.visible) {
      minhBlack.pivot.visible = true;
      minhBlack.pivot.position.copy(minh.root.position);
      const restored = phase === 'finale' || (phase === 'lantern_shatter' && localTime > 1.35);
      minhCyan.pivot.visible = restored;
      minhCyan.pivot.position.copy(minh.root.position);
    } else {
      minhBlack.pivot.visible = false;
      minhCyan.pivot.visible = false;
    }

    // Mayor shadows: STILL HAS BLAZING CYAN 2ND SHADOW WHEN BLUE SUN IS OFF!!
    const mayor = actorMap.get('mayor');
    if (mayor && mayor.root.visible) {
      const p = mayor.root.position;
      mayorBlack.pivot.visible = true;
      mayorBlack.pivot.position.set(p.x, p.y + 0.01, p.z);
      const exposed = phase === 'before_blackout' || phase === 'blackout_reveal' || (phase === 'lantern_shatter' && localTime < 0.45);
      mayorCyanExposed.pivot.visible = exposed;
      mayorCyanExposed.pivot.position.set(p.x, p.y + 0.01, p.z);
      mayorCyanExposed.mat.opacity = phase === 'blackout_reveal' ? (0.82 + 0.18 * Math.sin(globalTime * 10)) : 0.78;
    } else {
      mayorBlack.pivot.visible = false;
      mayorCyanExposed.pivot.visible = false;
    }

    // Crowd shadows: ONLY 1 black shadow during blackout!
    for (const s of crowdShadows) {
      const ch = actorMap.get(s.id);
      const vis = !!(ch && ch.root.visible);
      s.b.pivot.visible = vis;
      s.c.pivot.visible = vis && !blueOff;
      if (vis) {
        s.b.pivot.position.copy(ch.root.position);
        s.c.pivot.position.copy(ch.root.position);
      }
    }
  }

  return { scene, lightingCtx, update };
}

export const SETS = {
  twinSunPlaza: buildTwinSunPlaza,
  shadowAlley: buildShadowAlley,
  townHall: buildTownHall,
  sunTower: buildSunTower,
  midnightClimax: buildMidnightClimax,
};
