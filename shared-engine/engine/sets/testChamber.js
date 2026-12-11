import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createPaintedMaterial, createSignTexture, addInkOutline } from '../materials/painted.js';
import { createGodRayMesh, createParticleField, createImpactBurst } from '../fx/fx.js';
import { mulberry32, clamp, lerp, easeOutBack, easeOutCubic, easeInOutSine } from '../prng.js';

const INK = '#231a17';

function makeRoundedBox(w, h, d, mat, { radius = 0.035, segments = 3, cast = true, recv = true, outline = false, outlineScale = 1.045, boilRegistry = null } = {}) {
  const geo = new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, Math.min(w, h, d) * 0.35));
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = recv;
  if (outline) addInkOutline(m, outlineScale, 0.88, boilRegistry);
  return m;
}

function makeSignBoard(w, h, opts, { emissiveIntensity = 0.0, outline = false, boilRegistry = null } = {}) {
  const g = new THREE.Group();
  const frameMat = createPaintedMaterial({ color: '#2b3038', pattern: 'plain', dabs: 120, roughness: 0.58 });
  const back = makeRoundedBox(w + 0.07, h + 0.07, 0.07, frameMat, { radius: 0.018, outline, boilRegistry });
  const tex = createSignTexture(opts);
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.45,
    metalness: 0.05,
    emissive: emissiveIntensity > 0 ? new THREE.Color('#ffffff') : new THREE.Color('#000000'),
    emissiveMap: emissiveIntensity > 0 ? tex : null,
    emissiveIntensity,
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  face.position.z = 0.038;
  g.add(back, face);
  g.userData.faceMat = faceMat;
  return g;
}

function createChamberWallMaterial(repeatX = 3, seedOffset = 0) {
  const W = 1024, H = 1024;
  const rand = mulberry32(4109 + repeatX * 37 + seedOffset * 131);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#d3d8de';
  ctx.fillRect(0, 0, W, H * 0.65);
  ctx.fillStyle = '#536c7d';
  ctx.fillRect(0, H * 0.65, W, H * 0.35);

  const rows = 12, cols = 6;
  const rh = H / rows, cw = W / cols;
  for (let r = 0; r < rows; r++) {
    const isLower = (r + 0.5) / rows >= 0.65;
    const off = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + off;
      const y = r * rh;
      const v = (rand() - 0.5) * 20;
      ctx.fillStyle = isLower
        ? `rgb(${83 + v},${108 + v},${125 + v})`
        : `rgb(${211 + v},${216 + v},${222 + v})`;
      ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      ctx.strokeStyle = isLower ? 'rgba(24,33,40,0.42)' : 'rgba(55,62,72,0.28)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
    }
  }

  ctx.fillStyle = '#2e3d49';
  ctx.fillRect(0, H * 0.642, W, 24);
  ctx.fillStyle = '#d8b44c';
  ctx.fillRect(0, H * 0.665, W, 8);

  for (let i = 0; i < 650; i++) {
    const x = rand() * W, y = rand() * H;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(20,26,34,0.048)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14 + rand() * 44, 6 + rand() * 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const botG = ctx.createLinearGradient(0, H * 0.78, 0, H);
  botG.addColorStop(0, 'rgba(20,24,28,0)');
  botG.addColorStop(1, 'rgba(20,24,28,0.40)');
  ctx.fillStyle = botG;
  ctx.fillRect(0, H * 0.78, W, H * 0.22);

  const topG = ctx.createLinearGradient(0, 0, 0, H * 0.20);
  topG.addColorStop(0, 'rgba(18,22,30,0.34)');
  topG.addColorStop(1, 'rgba(18,22,30,0)');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, W, H * 0.20);

  ctx.strokeStyle = 'rgba(35,26,23,0.28)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    let x = rand() * W, y = rand() * H;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 44;
      y += (rand() - 0.5) * 44;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(repeatX, 1);
  map.anisotropy = 4;

  return new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0.04 });
}

// Live-updating giant LED countdown board (turns EMERALD GREEN when door unlocks at 00:03!)
function createCountdownBoard(boilRegistry) {
  const g = new THREE.Group();
  const W = 1024, H = 420;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const casingMat = createPaintedMaterial({ color: '#242933', pattern: 'plain', dabs: 140, roughness: 0.52, metalness: 0.25 });
  const casing = makeRoundedBox(2.50, 1.06, 0.18, casingMat, { radius: 0.04, outline: true, outlineScale: 1.028, boilRegistry });
  g.add(casing);

  const screenMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: tex,
    emissiveIntensity: 0.92,
    roughness: 0.25,
    metalness: 0.05,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.32, 0.90), screenMat);
  screen.position.z = 0.095;
  g.add(screen);

  let lastKey = '';
  function update(remSec, greenWin = false) {
    const secInt = Math.max(0, Math.round(remSec));
    const key = `${secInt}|${greenWin ? 1 : 0}`;
    if (key === lastKey) return;
    lastKey = key;

    const mm = String(Math.floor(secInt / 60)).padStart(2, '0');
    const ss = String(secInt % 60).padStart(2, '0');

    ctx.fillStyle = '#11141b';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = greenWin ? '#133121' : '#1d2432';
    ctx.fillRect(16, 16, W - 32, 84);
    ctx.strokeStyle = greenWin ? '#4be382' : '#ffd84a';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 16, W - 32, 84);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 44px "BeVietnamPro", "Poppins", sans-serif';
    ctx.fillStyle = greenWin ? '#6effa0' : '#ffd84a';
    ctx.fillText(greenWin ? 'ĐÃ THOÁT RA ĐÚNG GIỜ!' : 'GIẢI THƯỞNG: 10 TỶ', W / 2, 59);

    ctx.fillStyle = greenWin ? '#0b1e14' : '#190c10';
    ctx.fillRect(30, 118, W - 60, 272);
    ctx.strokeStyle = greenWin ? '#246b42' : '#4a1b20';
    ctx.lineWidth = 5;
    ctx.strokeRect(30, 118, W - 60, 272);

    ctx.save();
    ctx.shadowColor = greenWin ? '#28ff78' : '#ff2828';
    ctx.shadowBlur = 28;
    ctx.fillStyle = greenWin ? '#3dff88' : '#ff3b34';
    ctx.font = '800 205px monospace';
    ctx.fillText(`${mm}:${ss}`, W / 2, 265);
    ctx.restore();

    ctx.fillStyle = greenWin ? '#b5ffd0' : '#ff857a';
    ctx.font = '800 205px monospace';
    ctx.fillText(`${mm}:${ss}`, W / 2, 265);

    tex.needsUpdate = true;
  }

  update(180, false);
  g.userData.update = update;
  return g;
}

function createCctvMonitor(boilRegistry) {
  const g = new THREE.Group();
  const W = 768, H = 560;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const casingMat = createPaintedMaterial({ color: '#262b34', pattern: 'plain', dabs: 120, roughness: 0.55, metalness: 0.2 });
  const casing = makeRoundedBox(1.56, 1.16, 0.16, casingMat, { radius: 0.035, outline: true, outlineScale: 1.032, boilRegistry });
  g.add(casing);

  const screenMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: tex,
    emissiveIntensity: 0.78,
    roughness: 0.22,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.40, 1.00), screenMat);
  screen.position.z = 0.084;
  g.add(screen);

  let lastHalfSec = -1;
  function update(globalTime) {
    const halfSec = Math.floor(globalTime * 2);
    if (halfSec === lastHalfSec) return;
    lastHalfSec = halfSec;

    ctx.fillStyle = '#0d1520';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(90, 180, 255, 0.055)';
    for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 3);

    ctx.strokeStyle = '#4ad2ff';
    ctx.lineWidth = 6;
    const m = 24, cl = 46;
    for (const [x, y, dx, dy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * cl, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * cl);
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '800 38px monospace';
    ctx.fillStyle = '#b4e4ff';
    ctx.fillText('CAM 07 — PHÒNG KÍN', 44, 62);

    if (halfSec % 2 === 0) {
      ctx.fillStyle = '#ff3630';
      ctx.beginPath(); ctx.arc(W - 142, 62, 16, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ff5750';
    ctx.textAlign = 'right';
    ctx.fillText('REC', W - 44, 62);

    ctx.fillStyle = 'rgba(217, 45, 38, 0.24)';
    ctx.fillRect(46, 128, W - 92, 175);
    ctx.strokeStyle = '#ff443a';
    ctx.lineWidth = 5;
    ctx.strokeRect(46, 128, W - 92, 175);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff564c';
    ctx.font = '800 108px "BeVietnamPro", "Poppins", sans-serif';
    ctx.fillText('99 THẤT BẠI', W / 2, 218);

    ctx.fillStyle = '#ffe169';
    ctx.font = '800 50px "BeVietnamPro", "Poppins", sans-serif';
    ctx.fillText('NGƯỜI THỬ NGHIỆM #100', W / 2, 370);

    ctx.fillStyle = '#7ec8e8';
    ctx.font = '700 32px monospace';
    const mm = String(Math.floor(globalTime / 60)).padStart(2, '0');
    const ss = String(Math.floor(globalTime) % 60).padStart(2, '0');
    ctx.fillText(`TRẠNG THÁI: ĐANG THEO DÕI   00:${mm}:${ss}`, W / 2, 466);

    tex.needsUpdate = true;
  }

  update(0);
  g.userData.update = update;
  return g;
}

function createIntercomSpeaker(boilRegistry) {
  const g = new THREE.Group();
  const metalMat = createPaintedMaterial({ color: '#383e48', pattern: 'plain', dabs: 100, roughness: 0.48, metalness: 0.35 });
  const body = makeRoundedBox(0.76, 0.56, 0.24, metalMat, { radius: 0.035, outline: true, outlineScale: 1.04, boilRegistry });
  g.add(body);

  const slatMat = new THREE.MeshStandardMaterial({ color: '#171a20', roughness: 0.7 });
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.032, 0.03), slatMat);
    slat.position.set(0, -0.14 + i * 0.056, 0.125);
    g.add(slat);
  }

  const ledMat = new THREE.MeshStandardMaterial({
    color: '#ff3028',
    emissive: new THREE.Color('#ff2218'),
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), ledMat);
  led.position.set(0.26, 0.19, 0.125);
  g.add(led);

  const rings = [];
  for (let i = 0; i < 3; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      color: '#ff5244',
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.21, 28), rMat);
    ring.position.set(0, 0, 0.16 + i * 0.06);
    g.add(ring);
    rings.push({ mesh: ring, mat: rMat, phase: i / 3 });
  }

  const light = new THREE.PointLight('#ff3628', 1.0, 4.8);
  light.position.set(0, 0, 0.45);
  g.add(light);

  g.userData.update = (globalTime, active = false) => {
    const pulse = 0.5 + 0.5 * Math.sin(globalTime * (active ? 15.0 : 3.0));
    ledMat.emissiveIntensity = active ? (2.0 + pulse * 2.4) : (0.7 + pulse * 0.6);
    light.intensity = active ? (2.4 + pulse * 4.2) : 0.6;
    for (const r of rings) {
      if (!active) {
        r.mat.opacity = 0;
        continue;
      }
      const p = (globalTime * 1.55 + r.phase) % 1;
      r.mesh.scale.setScalar(0.8 + p * 3.5);
      r.mesh.position.z = 0.16 + p * 0.50;
      r.mat.opacity = (1 - p) * 0.68;
    }
  };

  return g;
}

// Helper: create a 3D gleaming Brass Arrow Key (used on balance scale AND flying into door keyhole!)
function createBrassArrowKeyMesh(boilRegistry, includeTeeth = true) {
  const g = new THREE.Group();
  const brightKeyBrass = new THREE.MeshStandardMaterial({
    color: '#ffe066',
    emissive: new THREE.Color('#ffb820'),
    emissiveIntensity: 0.26,
    roughness: 0.20,
    metalness: 0.78,
  });

  // Upper arrow head + shaft (visible on scale)
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.23);
  arrowShape.lineTo(0.070, 0.12);
  arrowShape.lineTo(0.027, 0.12);
  arrowShape.lineTo(0.027, -0.09);  // lower shaft hidden inside scale socket!
  arrowShape.lineTo(-0.027, -0.09);
  arrowShape.lineTo(-0.027, 0.12);
  arrowShape.lineTo(-0.070, 0.12);
  arrowShape.closePath();

  const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  arrowGeo.translate(0, 0, -0.011);

  const body = new THREE.Mesh(arrowGeo, brightKeyBrass);
  body.castShadow = true;
  addInkOutline(body, 1.09, 0.94, boilRegistry);
  g.add(body);

  if (includeTeeth) {
    // Hidden golden key teeth along lower shaft (exposed when pulled out of scale!)
    const t1 = makeRoundedBox(0.056, 0.024, 0.020, brightKeyBrass, { radius: 0.004, outline: true, outlineScale: 1.12, boilRegistry });
    t1.position.set(0.044, -0.032, 0);
    const t2 = makeRoundedBox(0.046, 0.022, 0.020, brightKeyBrass, { radius: 0.004, outline: true, outlineScale: 1.12, boilRegistry });
    t2.position.set(0.040, -0.070, 0);
    g.add(t1, t2);
  }

  g.userData.mat = brightKeyBrass;
  return g;
}

// =========================================================================
// CLUE #1 + TWIST #3/#4: ANIMATED STEEL VAULT DOOR WITH SWINGING HINGE & KEY UNLOCK!
// =========================================================================
function createSteelVaultDoor(boilRegistry) {
  const g = new THREE.Group(); // local +Z faces inward into room; hinge at x = -0.84

  const frameMat = createPaintedMaterial({ color: '#272c34', pattern: 'plain', dabs: 180, roughness: 0.52, metalness: 0.35 });
  const doorMat = createPaintedMaterial({ color: '#4b5563', pattern: 'concrete', dabs: 450, roughness: 0.56, metalness: 0.32 });
  const rivetMat = new THREE.MeshStandardMaterial({ color: '#303740', roughness: 0.4, metalness: 0.55 });
  const brassMat = createPaintedMaterial({ color: '#e6b843', pattern: 'gold', dabs: 90, roughness: 0.28, metalness: 0.68, inkLines: false });

  // Surrounding steel doorway frame (stays fixed in wall!)
  const leftPost = makeRoundedBox(0.18, 2.74, 0.32, frameMat, { radius: 0.03 });
  leftPost.position.set(-0.92, 1.37, 0.02);
  const rightPost = makeRoundedBox(0.18, 2.74, 0.32, frameMat, { radius: 0.03 });
  rightPost.position.set(0.92, 1.37, 0.02);
  const topBeam = makeRoundedBox(2.04, 0.20, 0.34, frameMat, { radius: 0.03 });
  topBeam.position.set(0, 2.66, 0.03);
  g.add(leftPost, rightPost, topBeam);

  // ---- HINGED DOOR LEAF PIVOT (swings outward into bright outer hallway when unlocked!) ----
  const hingePivot = new THREE.Group();
  hingePivot.position.set(-0.84, 0, 0.04);
  g.add(hingePivot);

  const leafGroup = new THREE.Group();
  leafGroup.position.set(0.84, 0, 0);
  hingePivot.add(leafGroup);

  const door = makeRoundedBox(1.68, 2.54, 0.16, doorMat, { radius: 0.03, outline: true, outlineScale: 1.02, boilRegistry });
  door.position.set(0, 1.28, 0);
  leafGroup.add(door);

  for (const ry of [0.42, 2.18]) {
    const bar = makeRoundedBox(1.54, 0.16, 0.06, frameMat, { radius: 0.02 });
    bar.position.set(0, ry, 0.09);
    leafGroup.add(bar);
    for (let i = -3; i <= 3; i++) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.04, 12), rivetMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(i * 0.22, ry, 0.125);
      leafGroup.add(bolt);
    }
  }

  // Steel pull handle
  const handleBar = makeRoundedBox(0.06, 0.44, 0.06, rivetMat, { radius: 0.015 });
  handleBar.position.set(0.64, 1.28, 0.18);
  const hTop = makeRoundedBox(0.06, 0.06, 0.12, rivetMat, { radius: 0.01 });
  hTop.position.set(0.64, 1.46, 0.12);
  const hBot = makeRoundedBox(0.06, 0.06, 0.12, rivetMat, { radius: 0.01 });
  hBot.position.set(0.64, 1.10, 0.12);
  leafGroup.add(handleBar, hTop, hBot);

  // ---- BRASS LOCK PLATE WITH EMPTY ARROW-SHAPED KEYHOLE ----
  const lockGroup = new THREE.Group();
  lockGroup.position.set(0.0, 1.38, 0.09);
  leafGroup.add(lockGroup);

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.045, 28), brassMat);
  plate.rotation.x = Math.PI / 2;
  plate.castShadow = true;
  addInkOutline(plate, 1.06, 0.90, boilRegistry);
  lockGroup.add(plate);

  const lc = document.createElement('canvas');
  lc.width = 512; lc.height = 512;
  const lctx = lc.getContext('2d');
  const gGrad = lctx.createRadialGradient(220, 210, 20, 256, 256, 250);
  gGrad.addColorStop(0, '#ffe89c');
  gGrad.addColorStop(0.65, '#d6a438');
  gGrad.addColorStop(1, '#966c1a');
  lctx.fillStyle = gGrad;
  lctx.fillRect(0, 0, 512, 512);
  lctx.strokeStyle = INK;
  lctx.lineWidth = 10;
  lctx.beginPath(); lctx.arc(256, 256, 224, 0, Math.PI * 2); lctx.stroke();

  for (const ang of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
    const sx = 256 + Math.cos(ang) * 182, sy = 256 + Math.sin(ang) * 182;
    lctx.fillStyle = '#825d18';
    lctx.beginPath(); lctx.arc(sx, sy, 14, 0, Math.PI * 2); lctx.fill();
    lctx.strokeStyle = INK; lctx.lineWidth = 4; lctx.stroke();
  }

  lctx.fillStyle = '#090708';
  lctx.strokeStyle = INK;
  lctx.lineWidth = 12;
  lctx.lineJoin = 'round';
  lctx.beginPath();
  lctx.moveTo(256, 92);
  lctx.lineTo(352, 226); lctx.lineTo(294, 226);
  lctx.lineTo(294, 392); lctx.lineTo(218, 392);
  lctx.lineTo(218, 226); lctx.lineTo(160, 226);
  lctx.closePath();
  lctx.fill(); lctx.stroke();
  lctx.strokeStyle = 'rgba(255, 224, 120, 0.35)';
  lctx.lineWidth = 5; lctx.stroke();

  const lockTex = new THREE.CanvasTexture(lc);
  lockTex.colorSpace = THREE.SRGBColorSpace;
  const lockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.225, 32),
    new THREE.MeshStandardMaterial({ map: lockTex, roughness: 0.32, metalness: 0.45 })
  );
  lockFace.position.z = 0.026;
  lockGroup.add(lockFace);

  // Flying brass arrow key inserted into lock during `unlocking`!
  const insertKey = createBrassArrowKeyMesh(boilRegistry, true);
  insertKey.scale.setScalar(0.92);
  insertKey.position.set(0, -0.05, 0.45);
  insertKey.visible = false;
  lockGroup.add(insertKey);

  // Impact spark burst when key snaps & unlocks ("CẠCH!")
  const unlockBurst = createImpactBurst([0, 0, 0.08], '#ffe36e');
  unlockBurst.visible = false;
  lockGroup.add(unlockBurst);

  const lockLabel = makeSignBoard(0.68, 0.20, {
    text: 'Ổ KHÓA CHÍNH',
    bg: '#1c2129',
    border: '#e6b843',
    textColor: '#ffefc2',
    fontSize: 42,
  });
  lockLabel.position.set(0, 1.00, 0.09);
  leafGroup.add(lockLabel);

  // Header Sign: swaps cleanly between RED "ĐÃ KHÓA" and EMERALD GREEN "ĐÃ MỞ"
  const lockedTex = createSignTexture({
    text: 'ĐÃ KHÓA',
    subtext: 'CẦN CHÌA KHÓA THOÁT RA',
    bg: '#9e1918',
    border: '#ffd84a',
    textColor: '#ffffff',
    accentColor: '#ffd84a',
    fontSize: 60,
    hazard: true,
  });
  const unlockedTex = createSignTexture({
    text: 'ĐÃ MỞ!',
    subtext: 'CỬA THOÁT HIỂM ĐÃ KÍCH HOẠT',
    bg: '#136b38',
    border: '#72ffa6',
    textColor: '#ffffff',
    accentColor: '#a8ffc8',
    fontSize: 62,
  });

  const statusSign = makeSignBoard(1.42, 0.46, {
    text: 'ĐÃ KHÓA',
    subtext: 'CẦN CHÌA KHÓA THOÁT RA',
    bg: '#9e1918',
    border: '#ffd84a',
    textColor: '#ffffff',
    accentColor: '#ffd84a',
    fontSize: 60,
    hazard: true,
  }, { emissiveIntensity: 0.28, outline: true, boilRegistry });
  statusSign.position.set(0, 3.04, 0.12);
  g.add(statusSign);

  const alarmMat = new THREE.MeshStandardMaterial({
    color: '#ff3428',
    emissive: new THREE.Color('#ff2418'),
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const alarmDome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), alarmMat);
  alarmDome.position.set(0, 3.42, 0.14);
  g.add(alarmDome);

  const doorLight = new THREE.PointLight('#ff3b2f', 2.4, 5.2);
  doorLight.position.set(0, 3.25, 0.65);
  g.add(doorLight);

  let isUnlockedSign = false;
  function setUnlockedLook(unlocked) {
    if (unlocked === isUnlockedSign) return;
    isUnlockedSign = unlocked;
    const fm = statusSign.userData.faceMat;
    fm.map = unlocked ? unlockedTex : lockedTex;
    fm.emissiveMap = fm.map;
    fm.needsUpdate = true;
    alarmMat.color.set(unlocked ? '#3dff88' : '#ff3428');
    alarmMat.emissive.set(unlocked ? '#20e86c' : '#ff2418');
    doorLight.color.set(unlocked ? '#48ff94' : '#ff3b2f');
  }

  g.userData.update = (globalTime, localTime, doorMode = 'locked') => {
    const pulse = 0.5 + 0.5 * Math.sin(globalTime * 7.5);
    insertKey.visible = false;
    unlockBurst.visible = false;

    if (doorMode === 'locked') {
      setUnlockedLook(false);
      hingePivot.rotation.y = 0;
      alarmMat.emissiveIntensity = 1.4 + pulse * 1.4;
      doorLight.intensity = 1.8 + pulse * 2.2;
    } else if (doorMode === 'unlocking') {
      // 0.0-0.55s key flies into arrow keyhole; 0.55-0.95s turns 90° + spark burst + green sign; 0.95-2.0s swings wide open!
      insertKey.visible = true;
      if (localTime < 0.55) {
        const u = easeOutCubic(clamp(localTime / 0.55, 0, 1));
        insertKey.position.set(0, -0.05, lerp(0.75, 0.04, u));
        insertKey.rotation.z = 0;
        setUnlockedLook(false);
        hingePivot.rotation.y = 0;
      } else if (localTime < 0.95) {
        const u = easeOutBack(clamp((localTime - 0.55) / 0.35, 0, 1), 1.4);
        insertKey.position.set(0, -0.05, 0.04);
        insertKey.rotation.z = -u * (Math.PI * 0.5);
        setUnlockedLook(localTime >= 0.72);
        unlockBurst.userData.update(localTime - 0.72);
        hingePivot.rotation.y = 0;
      } else {
        const u = easeOutCubic(clamp((localTime - 0.95) / 1.15, 0, 1));
        insertKey.position.set(0, -0.05, 0.04);
        insertKey.rotation.z = -Math.PI * 0.5;
        setUnlockedLook(true);
        hingePivot.rotation.y = -u * 1.62; // swings outward (-93 deg) into bright freedom hallway!
      }
      alarmMat.emissiveIntensity = 2.0 + pulse * 1.2;
      doorLight.intensity = 2.8 + pulse * 1.8;
    } else if (doorMode === 'open') {
      setUnlockedLook(true);
      hingePivot.rotation.y = -1.62;
      alarmMat.emissiveIntensity = 2.2;
      doorLight.intensity = 3.2;
    } else if (doorMode === 'closing') {
      setUnlockedLook(false);
      const u = easeInOutSine(clamp(localTime / 2.2, 0, 1));
      hingePivot.rotation.y = lerp(-1.55, -0.14, u);
      alarmMat.emissiveIntensity = 1.6 + pulse * 1.4;
      doorLight.intensity = 2.0 + pulse * 1.5;
    }
  };

  return g;
}

// =========================================================================
// HOLLOW HINGED COLOR BOX (supports open lid + optional 5KG 9999 GOLD BARS inside Blue Box!)
// =========================================================================
function createLockedBox({ color, title, label, w = 0.46, h = 0.30, d = 0.34, hasGoldBars = false, boilRegistry = null }) {
  const g = new THREE.Group();
  const boxMat = createPaintedMaterial({ color, pattern: 'plain', dabs: 240, roughness: 0.55, metalness: 0.08, grimeBottom: 0.22 });
  const darkInsideMat = new THREE.MeshStandardMaterial({ color: '#14171f', roughness: 0.92 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#333842', roughness: 0.38, metalness: 0.65 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e5b842', roughness: 0.30, metalness: 0.70 });

  const bodyH = h * 0.74;
  const wallT = 0.032;

  // Hollow recessed lower box (bottom + 4 walls so when lid opens you see INSIDE!)
  const bot = makeRoundedBox(w, wallT, d, boxMat, { radius: 0.010, outline: true, outlineScale: 1.04, boilRegistry });
  bot.position.y = wallT * 0.5;
  const frontW = makeRoundedBox(w, bodyH, wallT, boxMat, { radius: 0.012, outline: true, outlineScale: 1.04, boilRegistry });
  frontW.position.set(0, bodyH * 0.5, d * 0.5 - wallT * 0.5);
  const backW = makeRoundedBox(w, bodyH, wallT, boxMat, { radius: 0.012 });
  backW.position.set(0, bodyH * 0.5, -d * 0.5 + wallT * 0.5);
  const leftW = makeRoundedBox(wallT, bodyH, d - wallT * 2, boxMat, { radius: 0.010 });
  leftW.position.set(-w * 0.5 + wallT * 0.5, bodyH * 0.5, 0);
  const rightW = makeRoundedBox(wallT, bodyH, d - wallT * 2, boxMat, { radius: 0.010 });
  rightW.position.set(w * 0.5 - wallT * 0.5, bodyH * 0.5, 0);

  // Dark matte interior lining (makes EMPTY Red/Yellow boxes unmistakably pitch-black empty!)
  const innerFloor = new THREE.Mesh(new THREE.PlaneGeometry(w - wallT * 2.05, d - wallT * 2.05), darkInsideMat);
  innerFloor.rotation.x = -Math.PI / 2;
  innerFloor.position.y = wallT + 0.004;
  const innerBack = new THREE.Mesh(new THREE.PlaneGeometry(w - wallT * 2.05, bodyH - wallT), darkInsideMat);
  innerBack.position.set(0, bodyH * 0.52, -d * 0.5 + wallT + 0.003);
  g.add(bot, frontW, backW, leftW, rightW, innerFloor, innerBack);

  // ---- OPTIONAL 5KG 9999 GOLD BARS INSIDE THE BLUE BOX (TWIST #4 GRAND PAYOFF!!) ----
  let goldGroup = null;
  let goldLight = null;
  let goldRay = null;
  let goldStars = null;
  if (hasGoldBars) {
    goldGroup = new THREE.Group();
    const goldBarMat = new THREE.MeshStandardMaterial({
      color: '#f2be2c',
      emissive: new THREE.Color('#d98c10'),
      emissiveIntensity: 0.16,
      roughness: 0.24,
      metalness: 0.78,
    });
    const barStampTex = createSignTexture({
      text: '999.9',
      subtext: '10 TỶ',
      bg: '#e8b024',
      border: '#7a5208',
      textColor: '#422802',
      accentColor: '#5c3a04',
      width: 256,
      height: 128,
      fontSize: 48,
    });
    const barTopMat = new THREE.MeshStandardMaterial({
      map: barStampTex,
      emissive: new THREE.Color('#cc8814'),
      emissiveIntensity: 0.10,
      roughness: 0.26,
      metalness: 0.68,
    });

    // Stack 2 glistening rows of chunky beveled gold ingots!
    for (let layer = 0; layer < 2; layer++) {
      const cols = layer === 0 ? 3 : 2;
      const rows = 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const bw = 0.115, bh = 0.068, bd = 0.115;
          const bar = makeRoundedBox(bw, bh, bd, goldBarMat, { radius: 0.014, outline: true, outlineScale: 1.07, boilRegistry });
          const xOff = (c - (cols - 1) * 0.5) * 0.125;
          const zOff = (r - 0.5) * 0.125;
          bar.position.set(xOff, wallT + bh * 0.5 + layer * (bh * 0.92), zOff);
          bar.rotation.y = (layer * 0.12) + (c - 1) * 0.05;
          const stamp = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.78, bd * 0.50), barTopMat);
          stamp.rotation.x = -Math.PI / 2;
          stamp.position.y = bh * 0.505;
          bar.add(stamp);
          goldGroup.add(bar);
        }
      }
    }

    goldLight = new THREE.PointLight('#ffcc33', 0.0, 5.5);
    goldLight.position.set(0, 0.36, 0.08);
    goldGroup.add(goldLight);

    goldRay = createGodRayMesh({ topRadius: 0.18, bottomRadius: 0.68, height: 2.1, color: '#ffe070', opacity: 0.13 });
    goldRay.position.set(0, 1.15, 0);
    goldRay.rotation.z = Math.PI; // widest cone beaming UPWARD out of the open box!
    goldRay.visible = false;
    goldGroup.add(goldRay);

    goldStars = createParticleField({
      count: 34,
      bounds: [0.85, 1.25, 0.65],
      center: [0, 0.65, 0],
      color: '#ffe570',
      size: 0.11,
      style: 'star',
      speed: 0.55,
      seed: 9999,
    });
    goldStars.visible = false;
    goldGroup.add(goldStars);

    g.add(goldGroup);
  }

  // ---- HINGED LID PIVOT AT BACK TOP EDGE ----
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, bodyH, -d * 0.5);
  g.add(lidPivot);

  const lidH = h * 0.26;
  const lid = makeRoundedBox(w + 0.025, lidH, d + 0.025, boxMat, { radius: 0.024, outline: true, outlineScale: 1.045, boilRegistry });
  lid.position.set(0, lidH * 0.5, d * 0.5);
  lidPivot.add(lid);

  const latchPlate = makeRoundedBox(0.085, 0.11, 0.03, metalMat, { radius: 0.008 });
  latchPlate.position.set(0, 0.0, d + 0.015);
  const padlock = makeRoundedBox(0.055, 0.065, 0.032, brassMat, { radius: 0.008 });
  padlock.position.set(0, -0.07, d + 0.024);
  lidPivot.add(latchPlate, padlock);

  const topTex = createSignTexture({
    text: title,
    bg: color,
    border: '#231a17',
    textColor: color === '#f0bc2e' ? '#1c1512' : '#ffffff',
    width: 384,
    height: 160,
    fontSize: 66,
  });
  const topSticker = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.80, d * 0.52),
    new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.58 })
  );
  topSticker.rotation.x = -Math.PI / 2;
  topSticker.position.set(0, lidH + 0.004, d * 0.5);
  lidPivot.add(topSticker);

  // Front crisp sticker label on lower box wall
  const labelTex = createSignTexture({
    text: label,
    subtext: title,
    bg: '#fffaf0',
    border: '#231a17',
    textColor: '#1a1412',
    accentColor: color === '#f0bc2e' ? '#b8321c' : '#2c3e50',
    width: 512,
    height: 220,
    fontSize: 54,
  });
  const sticker = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.88, bodyH * 0.68),
    new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.65 })
  );
  sticker.position.set(0, bodyH * 0.46, d * 0.5 + 0.006);
  g.add(sticker);

  g.userData.setOpen = (amount, globalTime = 0, goldFx = false) => {
    const a = clamp(amount, 0, 1);
    lidPivot.rotation.x = -a * 2.02; // swings open ~116 deg!
    padlock.visible = a < 0.08;
    if (goldGroup) {
      const showGold = a > 0.12;
      goldGroup.visible = showGold;
      goldLight.intensity = showGold ? (goldFx ? 3.2 : 1.8) * a : 0;
      goldRay.visible = showGold && goldFx;
      goldStars.visible = showGold && goldFx;
      if (goldRay.visible) goldRay.userData.update(globalTime);
      if (goldStars.visible) goldStars.userData.update(globalTime);
    }
  };
  g.userData.setOpen(0, 0, false);

  return g;
}

// =========================================================================
// CLUE #4: OPEN UNSEALED GREY BOX + OPTIONAL GLOWING RED HIGHLIGHT RING ON LID
// =========================================================================
function createUnsealedRuleBox(boilRegistry) {
  const g = new THREE.Group();
  const mat = createPaintedMaterial({ color: '#8d96a3', pattern: 'plain', dabs: 200, roughness: 0.68, grimeBottom: 0.25 });
  const darkIn = new THREE.MeshStandardMaterial({ color: '#3b414a', roughness: 0.82 });

  const w = 0.50, h = 0.16, d = 0.34, t = 0.028;
  const bot = makeRoundedBox(w, t, d, mat, { radius: 0.008, outline: true, outlineScale: 1.04, boilRegistry });
  bot.position.y = t * 0.5;
  const fw = makeRoundedBox(w, h, t, mat, { radius: 0.008 });
  fw.position.set(0, h * 0.5, d * 0.5 - t * 0.5);
  const bw = makeRoundedBox(w, h, t, mat, { radius: 0.008 });
  bw.position.set(0, h * 0.5, -d * 0.5 + t * 0.5);
  const lw = makeRoundedBox(t, h, d - t * 2, mat, { radius: 0.008 });
  lw.position.set(-w * 0.5 + t * 0.5, h * 0.5, 0);
  const rw = makeRoundedBox(t, h, d - t * 2, mat, { radius: 0.008 });
  rw.position.set(w * 0.5 - t * 0.5, h * 0.5, 0);
  const innerFloor = new THREE.Mesh(new THREE.PlaneGeometry(w - t * 2, d - t * 2), darkIn);
  innerFloor.rotation.x = -Math.PI / 2;
  innerFloor.position.y = t + 0.003;
  g.add(bot, fw, bw, lw, rw, innerFloor);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, h, -d * 0.5 + t * 0.5);
  lidGroup.rotation.x = -1.78;
  g.add(lidGroup);

  const lidMesh = makeRoundedBox(w + 0.01, 0.032, d, mat, { radius: 0.01, outline: true, outlineScale: 1.04, boilRegistry });
  lidMesh.position.set(0, 0.016, d * 0.5);
  lidGroup.add(lidMesh);

  const ruleTex = createSignTexture({
    text: 'MỌI HỘP ĐỀU NÓI DỐI',
    subtext: '★ CẢNH BÁO LUẬT CHƠI ★',
    bg: '#1c222b',
    border: '#ff5244',
    textColor: '#ffd84a',
    accentColor: '#ff7066',
    width: 640,
    height: 360,
    fontSize: 58,
  });
  const lidFace = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.04, d - 0.04),
    new THREE.MeshStandardMaterial({ map: ruleTex, roughness: 0.5, emissive: new THREE.Color('#221808'), emissiveIntensity: 0.15 })
  );
  lidFace.rotation.x = Math.PI / 2;
  lidFace.position.set(0, -0.003, d * 0.5);
  lidGroup.add(lidFace);

  // Glowing 3D red paradox highlight frame circling the lid during Twist #1!
  const hlMat = new THREE.MeshBasicMaterial({ color: '#ff382e', side: THREE.DoubleSide });
  const hlFrame = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.21, 36), hlMat);
  hlFrame.rotation.x = Math.PI / 2;
  hlFrame.scale.set(1.22, 0.72, 1);
  hlFrame.position.set(0, -0.010, d * 0.5);
  hlFrame.visible = false;
  lidGroup.add(hlFrame);

  g.userData.setHighlight = (on, globalTime) => {
    hlFrame.visible = !!on;
    if (on) {
      const p = 1.0 + Math.sin(globalTime * 12) * 0.04;
      hlFrame.scale.set(1.22 * p, 0.72 * p, 1);
    }
  };

  return g;
}

// =========================================================================
// CLUE #2 + LIVE WEIGHING + KEY EXTRACTION: ANTIQUE BRASS BALANCE SCALE
// =========================================================================
function createBrassBalanceScale(boilRegistry) {
  const g = new THREE.Group();

  const brassMat = createPaintedMaterial({ color: '#e8ba42', pattern: 'gold', dabs: 140, roughness: 0.26, metalness: 0.72, inkLines: false });
  const darkBrass = createPaintedMaterial({ color: '#9c7322', pattern: 'gold', dabs: 90, roughness: 0.38, metalness: 0.65, inkLines: false });

  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.155, 0.048, 24), darkBrass);
  base1.position.y = 0.024;
  base1.castShadow = true;
  addInkOutline(base1, 1.055, 0.88, boilRegistry);

  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.105, 0.052, 20), brassMat);
  base2.position.y = 0.072;
  base2.castShadow = true;

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.038, 0.38, 16), brassMat);
  pillar.position.y = 0.27;
  pillar.castShadow = true;
  addInkOutline(pillar, 1.12, 0.85, boilRegistry);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.055, 18), darkBrass);
  collar.position.y = 0.46;
  g.add(base1, base2, pillar, collar);

  // Balance beam assembly
  const beamGroup = new THREE.Group();
  beamGroup.position.set(0, 0.47, 0);
  g.add(beamGroup);

  const beam = makeRoundedBox(0.68, 0.034, 0.034, brassMat, { radius: 0.01, outline: true, outlineScale: 1.06, boilRegistry });
  beamGroup.add(beam);

  // Dark empty center socket visible once the brass arrow key is pulled out!
  const emptySocket = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 14), new THREE.MeshStandardMaterial({ color: '#1b1610', roughness: 0.8 }));
  emptySocket.position.set(0, 0.015, 0);
  beamGroup.add(emptySocket);

  const pans = [];
  for (const side of [-1, 1]) {
    const panHanger = new THREE.Group();
    panHanger.position.set(side * 0.30, -0.01, 0);
    beamGroup.add(panHanger);

    for (let c = 0; c < 3; c++) {
      const ang = (c / 3) * Math.PI * 2;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.26, 6), darkBrass);
      rod.position.set(Math.cos(ang) * 0.062, -0.13, Math.sin(ang) * 0.062);
      rod.rotation.z = -Math.cos(ang) * 0.40;
      rod.rotation.x = Math.sin(ang) * 0.40;
      panHanger.add(rod);
    }

    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.095, 0.034, 24), brassMat);
    pan.position.y = -0.255;
    pan.castShadow = true;
    addInkOutline(pan, 1.06, 0.86, boilRegistry);
    panHanger.add(pan);
    pans.push(panHanger);
  }

  // Miniature weighing proxy boxes resting directly on the left & right brass pans during weigh shots!
  const panRedBox = createLockedBox({ color: '#d9352b', title: 'ĐỎ', label: 'HỘP ĐỎ', w: 0.20, h: 0.14, d: 0.16, boilRegistry });
  panRedBox.position.set(0, -0.238, 0);
  panRedBox.visible = false;
  pans[0].add(panRedBox);

  const panBlueBox = createLockedBox({ color: '#2864c8', title: 'XANH 5KG', label: 'NẶNG 5KG!', w: 0.22, h: 0.16, d: 0.17, boilRegistry });
  panBlueBox.position.set(0, -0.238, 0);
  panBlueBox.visible = false;
  pans[1].add(panBlueBox);

  const panYellowBox = createLockedBox({ color: '#f0bc2e', title: 'VÀNG', label: 'HỘP VÀNG', w: 0.20, h: 0.14, d: 0.16, boilRegistry });
  panYellowBox.position.set(0, -0.238, 0);
  panYellowBox.visible = false;
  pans[1].add(panYellowBox);

  // ---- SECRET HERO KEY: THE REMOVABLE BRASS ARROW POINTER ----
  const arrowPointer = createBrassArrowKeyMesh(boilRegistry, true);
  arrowPointer.position.set(0, 0.02, 0);
  beamGroup.add(arrowPointer);

  // Crisp 4-point golden star glint sprite on the arrow tip
  const starC = document.createElement('canvas');
  starC.width = 128; starC.height = 128;
  const sctx = starC.getContext('2d');
  const sg = sctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  sg.addColorStop(0, '#ffffff');
  sg.addColorStop(0.28, '#ffe780');
  sg.addColorStop(1, 'rgba(255,230,120,0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 128, 128);
  sctx.fillStyle = '#ffffff';
  sctx.beginPath();
  sctx.moveTo(64, 6); sctx.quadraticCurveTo(70, 58, 122, 64);
  sctx.quadraticCurveTo(70, 70, 64, 122); sctx.quadraticCurveTo(58, 70, 6, 64);
  sctx.quadraticCurveTo(58, 58, 64, 6);
  sctx.fill();
  const starTex = new THREE.CanvasTexture(starC);
  starTex.colorSpace = THREE.SRGBColorSpace;

  const glintMat = new THREE.SpriteMaterial({
    map: starTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glint = new THREE.Sprite(glintMat);
  glint.position.set(0.018, 0.205, 0.035);
  glint.scale.setScalar(0.16);
  arrowPointer.add(glint);

  g.userData.update = (globalTime, localTime, scaleMode = 'idle', glintBoost = 0) => {
    panRedBox.visible = false;
    panBlueBox.visible = false;
    panYellowBox.visible = false;
    arrowPointer.visible = true;
    arrowPointer.position.set(0, 0.02, 0);
    arrowPointer.rotation.set(0, 0, 0);

    let tilt = Math.sin(globalTime * 1.45) * 0.016;

    if (scaleMode === 'weighBlueRed') {
      // Heavy 5kg Blue Box SLAMS right pan down!
      panRedBox.visible = true;
      panBlueBox.visible = true;
      const slamU = clamp(localTime / 0.42, 0, 1);
      const bounce = localTime > 0.42 ? Math.sin((localTime - 0.42) * 18) * Math.exp(-(localTime - 0.42) * 6.5) * 0.06 : 0;
      tilt = -easeOutCubic(slamU) * 0.34 + bounce;
    } else if (scaleMode === 'weighBlueRedHeld') {
      panRedBox.visible = true;
      panBlueBox.visible = true;
      tilt = -0.34 + Math.sin(globalTime * 1.6) * 0.006;
    } else if (scaleMode === 'weighRedYellow') {
      // Red & Yellow boxes settle DEAD HORIZONTAL (0.00 rad — both empty!)
      panRedBox.visible = true;
      panYellowBox.visible = true;
      tilt = Math.sin(localTime * 7.5) * Math.exp(-localTime * 2.4) * 0.16;
    } else if (scaleMode === 'weighRedYellowHeld') {
      panRedBox.visible = true;
      panYellowBox.visible = true;
      tilt = 0.0;
    } else if (scaleMode === 'extractKey') {
      // Brass arrow key RISES smoothly out of the fulcrum socket & spins to reveal golden key teeth!
      const riseU = easeOutBack(clamp(localTime / 0.85, 0, 1), 1.35);
      arrowPointer.position.set(0, 0.02 + riseU * 0.28, 0.04 * riseU);
      const spinU = clamp((localTime - 0.55) / 1.15, 0, 1);
      arrowPointer.rotation.y = easeInOutSine(spinU) * Math.PI * 2.0;
      tilt = Math.sin(globalTime * 2.0) * 0.012;
      glintBoost = Math.max(glintBoost, 1.0);
    } else if (scaleMode === 'keyRemoved') {
      arrowPointer.visible = false;
      tilt = 0.0;
    }

    beamGroup.rotation.z = tilt;
    for (const p of pans) p.rotation.z = -tilt;

    if (glintBoost > 0 && arrowPointer.visible) {
      const f = 0.35 + 0.65 * Math.max(0, Math.sin(globalTime * 4.6));
      glintMat.opacity = clamp(f * glintBoost * 0.90, 0, 0.92);
      glint.scale.setScalar(0.10 + f * 0.11 * glintBoost);
      arrowPointer.userData.mat.emissiveIntensity = 0.24 + f * 0.40 * glintBoost;
    } else {
      glintMat.opacity = 0;
      arrowPointer.userData.mat.emissiveIntensity = 0.20;
    }
  };

  return g;
}

// =========================================================================
// CLUE #3: POLAROID PHOTO "10 PHÚT TRƯỚC"
// =========================================================================
function createPolaroidPhotoProp(boilRegistry) {
  const g = new THREE.Group();

  const W = 768, H = 920;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f5f1e6';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, W - 14, H - 14);

  const px = 48, py = 48, pw = W - 96, ph = 668;
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();

  ctx.fillStyle = '#b4bdc7';
  ctx.fillRect(px, py, pw, ph * 0.62);
  ctx.fillStyle = '#475e6f';
  ctx.fillRect(px, py + ph * 0.62, pw, ph * 0.38);
  ctx.fillStyle = '#293742';
  ctx.fillRect(px, py + ph * 0.60, pw, 16);

  ctx.strokeStyle = 'rgba(35,42,50,0.22)';
  ctx.lineWidth = 3;
  for (let y = py; y < py + ph; y += 56) {
    ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px + pw, y); ctx.stroke();
  }

  // LEFT HALF: Steel door with golden arrow plugged INSIDE the lock!
  ctx.fillStyle = '#434d5a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.fillRect(px + 28, py + 76, 260, 520);
  ctx.strokeRect(px + 28, py + 76, 260, 520);

  ctx.fillStyle = '#a8221e';
  ctx.fillRect(px + 68, py + 32, 180, 36);
  ctx.fillStyle = '#ffd84a';
  ctx.font = '800 22px "BeVietnamPro", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ĐÃ KHÓA', px + 158, py + 58);

  const lcx = px + 158, lcy = py + 336;
  ctx.fillStyle = '#cf9e36';
  ctx.beginPath(); ctx.arc(lcx, lcy, 72, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 7; ctx.stroke();

  ctx.save();
  ctx.fillStyle = '#ffe566';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(lcx, lcy - 52);
  ctx.lineTo(lcx + 42, lcy - 4); ctx.lineTo(lcx + 18, lcy - 4);
  ctx.lineTo(lcx + 18, lcy + 52); ctx.lineTo(lcx - 18, lcy + 52);
  ctx.lineTo(lcx - 18, lcy - 4); ctx.lineTo(lcx - 42, lcy - 4);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(lcx - 8, lcy - 18, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // RIGHT HALF: Brass balance scale MISSING its center arrow pointer!
  ctx.fillStyle = '#333a45';
  ctx.fillRect(px + 330, py + 480, 330, 180);
  ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.strokeRect(px + 330, py + 480, 330, 180);

  const scx = px + 495, scy = py + 480;
  ctx.fillStyle = '#d9ab3a';
  ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(scx - 52, scy - 26, 104, 26, 8); ctx.fill(); ctx.stroke();
  ctx.fillRect(scx - 12, scy - 188, 24, 162); ctx.strokeRect(scx - 12, scy - 188, 24, 162);
  ctx.fillRect(scx - 118, scy - 196, 236, 18); ctx.strokeRect(scx - 118, scy - 196, 236, 18);

  for (const side of [-1, 1]) {
    const panX = scx + side * 102;
    ctx.beginPath();
    ctx.moveTo(panX, scy - 178); ctx.lineTo(panX - 34, scy - 84);
    ctx.moveTo(panX, scy - 178); ctx.lineTo(panX + 34, scy - 84);
    ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#e5b842';
    ctx.beginPath(); ctx.ellipse(panX, scy - 80, 44, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Flat empty socket on beam (NO arrow pointer!)
  ctx.fillStyle = '#5c4414';
  ctx.fillRect(scx - 16, scy - 208, 32, 12);
  ctx.strokeRect(scx - 16, scy - 208, 32, 12);

  ctx.fillStyle = '#ff9838';
  ctx.font = '800 30px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('T - 10:00', px + pw - 22, py + ph - 26);

  const pv = ctx.createRadialGradient(W / 2, py + ph / 2, 140, W / 2, py + ph / 2, 460);
  pv.addColorStop(0, 'rgba(255,255,255,0)');
  pv.addColorStop(1, 'rgba(15,20,28,0.28)');
  ctx.fillStyle = pv;
  ctx.fillRect(px, py, pw, ph);
  ctx.restore();

  ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.strokeRect(px, py, pw, ph);

  ctx.fillStyle = '#1f1917';
  ctx.font = '800 62px "BeVietnamPro", "Poppins", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('10 PHÚT TRƯỚC', W / 2, 818);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const standMat = new THREE.MeshStandardMaterial({ color: '#2b303a', roughness: 0.48, metalness: 0.55 });
  const standBase = makeRoundedBox(0.22, 0.022, 0.14, standMat, { radius: 0.006 });
  standBase.position.set(0, 0.011, 0);
  const standBack = makeRoundedBox(0.08, 0.24, 0.02, standMat, { radius: 0.005 });
  standBack.position.set(0, 0.12, -0.05);
  standBack.rotation.x = 0.24;
  g.add(standBase, standBack);

  const cardHolder = new THREE.Group();
  cardHolder.position.set(0, 0.23, 0.015);
  cardHolder.rotation.x = -0.26;
  g.add(cardHolder);

  const cardBack = makeRoundedBox(0.36, 0.43, 0.014, new THREE.MeshStandardMaterial({ color: '#f3eee2', roughness: 0.72 }), {
    radius: 0.004,
    outline: true,
    outlineScale: 1.045,
    boilRegistry,
  });
  const cardFront = new THREE.Mesh(
    new THREE.PlaneGeometry(0.352, 0.422),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.02 })
  );
  cardFront.position.z = 0.008;
  cardHolder.add(cardBack, cardFront);

  // Two subtle glowing golden reveal rings (only visible during Twist #3 flashback comparison!)
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffe14d', side: THREE.DoubleSide });
  const ringDoor = new THREE.Mesh(new THREE.RingGeometry(0.044, 0.056, 28), ringMat);
  ringDoor.position.set(-0.072, 0.024, 0.014);
  ringDoor.visible = false;
  const ringScale = new THREE.Mesh(new THREE.RingGeometry(0.044, 0.056, 28), ringMat);
  ringScale.position.set(0.076, 0.068, 0.014);
  ringScale.visible = false;
  cardHolder.add(ringDoor, ringScale);

  g.userData.setClueRings = (on, globalTime) => {
    ringDoor.visible = !!on;
    ringScale.visible = !!on;
    if (on) {
      const s = 1.0 + Math.sin(globalTime * 10) * 0.08;
      ringDoor.scale.setScalar(s);
      ringScale.scale.setScalar(s);
    }
  };

  return g;
}

// =========================================================================
// MAIN UNIFIED 3D SET: CONCRETE TEST CHAMBER + BRIGHT FREEDOM OUTER CORRIDOR
// =========================================================================
export function buildTestChamber(boilRegistry) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#141a24');
  scene.fog = new THREE.Fog('#1b2433', 10.5, 24);

  const hemi = new THREE.HemisphereLight('#c4dcff', '#3d4654', 0.86);
  scene.add(hemi);

  const keyDir = new THREE.Vector3(0.45, 0.88, 0.45).normalize();
  const keyLight = new THREE.DirectionalLight('#f4f7ff', 2.45);
  keyLight.position.set(3.2, 6.2, 3.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 18;
  const sc = 5.5;
  keyLight.shadow.camera.left = -sc; keyLight.shadow.camera.right = sc;
  keyLight.shadow.camera.top = sc; keyLight.shadow.camera.bottom = -sc;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const tableSpot = new THREE.SpotLight('#fff0d2', 14.0, 9.5, Math.PI * 0.28, 0.45, 1.3);
  tableSpot.position.set(0.15, 4.35, 0.85);
  tableSpot.target.position.set(0.15, 0.88, 0.45);
  tableSpot.castShadow = true;
  tableSpot.shadow.mapSize.set(1024, 1024);
  tableSpot.shadow.bias = -0.0005;
  scene.add(tableSpot, tableSpot.target);

  const doorFill = new THREE.PointLight('#d8e8ff', 4.5, 6.0);
  doorFill.position.set(-2.1, 1.85, -0.75);
  scene.add(doorFill);

  // Alert crimson overhead wash light (activates during Twist #1 / K's laugh!)
  const alertLight = new THREE.PointLight('#ff3024', 0.0, 12.0);
  alertLight.position.set(0, 3.8, -0.5);
  scene.add(alertLight);

  // ---- MAIN CHAMBER FLOOR, CEILING, BACK & RIGHT WALLS ----
  const floorMat = createPaintedMaterial({ color: '#7e8691', pattern: 'tile', repeat: [6, 6], dabs: 900, roughness: 0.62, metalness: 0.08 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.6), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const wallBackMat = createChamberWallMaterial(3, 1);
  const wallSideMat = createChamberWallMaterial(3, 2);
  const wallSidePlain = createPaintedMaterial({ color: '#aeb8c4', pattern: 'concrete', dabs: 350, roughness: 0.78 });

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.9), wallBackMat);
  backWall.position.set(0, 2.45, -3.35);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 4.9), wallSideMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.55, 2.45, 0.6);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  // ---- LEFT WALL WITH REAL DOORWAY CUTOUT (door opens z = -1.68 .. -0.02, y = 0 .. 2.58) ----
  // Left-back segment (z = -3.50 .. -1.68, width = 1.82)
  const lwBack = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 4.9), wallSideMat);
  lwBack.rotation.y = Math.PI / 2;
  lwBack.position.set(-3.55, 2.45, -2.60);
  lwBack.receiveShadow = true;
  // Left-front segment (z = -0.02 .. +4.70, width = 4.72)
  const lwFront = new THREE.Mesh(new THREE.PlaneGeometry(4.76, 4.9), wallSideMat);
  lwFront.rotation.y = Math.PI / 2;
  lwFront.position.set(-3.55, 2.45, 2.34);
  lwFront.receiveShadow = true;
  // Lintel above doorway (z = -1.70 .. 0.00, y = 2.58 .. 4.90)
  const lwTop = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 2.32), wallSidePlain);
  lwTop.rotation.y = Math.PI / 2;
  lwTop.position.set(-3.55, 3.74, -0.85);
  scene.add(lwBack, lwFront, lwTop);

  // ---- BRIGHT WHITE-CYAN OUTER FREEDOM HALLWAY BEYOND THE STEEL DOOR (x = -3.55 .. -7.6) ----
  const hallWallMat = createPaintedMaterial({ color: '#e6f4ff', pattern: 'tile', repeat: [3, 2], dabs: 300, roughness: 0.45 });
  const hallFloorMat = createPaintedMaterial({ color: '#dbe8f2', pattern: 'tile', repeat: [3, 3], dabs: 300, roughness: 0.35, metalness: 0.1 });
  const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.6), hallFloorMat);
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(-5.7, 0.0, -0.85);
  hallFloor.receiveShadow = true;
  const hallBack = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.9), hallWallMat);
  hallBack.rotation.y = Math.PI / 2;
  hallBack.position.set(-7.6, 2.45, -0.85);
  const hallSide1 = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.9), hallWallMat);
  hallSide1.position.set(-5.7, 2.45, -3.35);
  const hallSide2 = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.9), hallWallMat);
  hallSide2.rotation.y = Math.PI;
  hallSide2.position.set(-5.7, 2.45, 1.65);
  const hallCeil = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.6), new THREE.MeshBasicMaterial({ color: '#f0f8ff' }));
  hallCeil.rotation.x = Math.PI / 2;
  hallCeil.position.set(-5.7, 4.6, -0.85);
  const hallLight = new THREE.PointLight('#dff6ff', 14.0, 10.0);
  hallLight.position.set(-5.0, 3.0, -0.85);
  const exitBanner = makeSignBoard(1.80, 0.56, {
    text: 'LỐI THOÁT',
    subtext: 'CHÚC MỪNG VƯỢT QUA',
    bg: '#136b38',
    border: '#72ffa6',
    textColor: '#ffffff',
    accentColor: '#c4ffda',
    fontSize: 58,
  }, { emissiveIntensity: 0.35 });
  exitBanner.position.set(-7.48, 2.65, -0.85);
  exitBanner.rotation.y = Math.PI / 2;
  scene.add(hallFloor, hallBack, hallSide1, hallSide2, hallCeil, hallLight, exitBanner);

  // ---- CEILING & FIXTURES ----
  const ceilMat = createPaintedMaterial({ color: '#39414d', pattern: 'tile', repeat: [4, 4], dabs: 350, roughness: 0.85, grimeBottom: 0 });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 8.6), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.82, 0.6);
  scene.add(ceiling);

  const panelEmissive = new THREE.MeshBasicMaterial({ color: '#eef5ff' });
  const frameDark = createPaintedMaterial({ color: '#272c35', pattern: 'plain', dabs: 100, roughness: 0.6 });
  for (const [fx, fz] of [[-1.5, -1.6], [1.5, -1.6], [0.0, 0.5]]) {
    const fix = makeRoundedBox(1.35, 0.08, 0.45, frameDark, { radius: 0.02, cast: false });
    fix.position.set(fx, 4.76, fz);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.20, 0.32), panelEmissive);
    glow.rotation.x = Math.PI / 2;
    glow.position.set(fx, 4.715, fz);
    scene.add(fix, glow);
  }

  const godRay = createGodRayMesh({ topRadius: 0.55, bottomRadius: 2.3, height: 5.4, color: '#dcecff', opacity: 0.11 });
  godRay.position.set(0.35, 2.45, -0.35);
  godRay.rotation.z = 0.14;
  scene.add(godRay);

  const dust = createParticleField({ count: 65, bounds: [5.2, 3.8, 4.8], center: [0, 2.1, -0.4], color: '#e6f0ff', size: 0.085, style: 'dust', speed: 0.25, seed: 707 });
  scene.add(dust);

  // ---- SET DRESSING ----
  const pipeMat = createPaintedMaterial({ color: '#4c5766', pattern: 'plain', dabs: 120, roughness: 0.48, metalness: 0.45 });
  const redPipeMat = createPaintedMaterial({ color: '#a8342d', pattern: 'plain', dabs: 90, roughness: 0.52, metalness: 0.35 });
  const pillarMat = createPaintedMaterial({ color: '#3b4452', pattern: 'concrete', repeat: [1, 3], dabs: 240, roughness: 0.72 });

  for (const [px, pz] of [[-3.42, -3.22], [3.42, -3.22]]) {
    const col = makeRoundedBox(0.38, 4.9, 0.38, pillarMat, { radius: 0.03 });
    col.position.set(px, 2.45, pz);
    scene.add(col);
  }

  const mainPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 7.2, 14), pipeMat);
  mainPipe.rotation.z = Math.PI / 2; mainPipe.position.set(0, 4.35, -3.18);
  const redPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 7.2, 12), redPipeMat);
  redPipe.rotation.z = Math.PI / 2; redPipe.position.set(0, 4.16, -3.20);
  scene.add(mainPipe, redPipe);

  for (const [vx, vy, vz, ry] of [[-2.45, 2.55, -3.30, 0], [3.49, 3.35, -1.20, -Math.PI / 2]]) {
    const vent = makeRoundedBox(0.68, 0.42, 0.06, frameDark, { radius: 0.015, cast: false });
    vent.position.set(vx, vy, vz); vent.rotation.y = ry;
    scene.add(vent);
  }

  const tapeMat = new THREE.MeshStandardMaterial({ color: '#e8bc32', roughness: 0.62 });
  const stripF = new THREE.Mesh(new THREE.PlaneGeometry(2.90, 0.09), tapeMat);
  stripF.rotation.x = -Math.PI / 2; stripF.position.set(0, 0.004, 1.32);
  const stripB = new THREE.Mesh(new THREE.PlaneGeometry(2.90, 0.09), tapeMat);
  stripB.rotation.x = -Math.PI / 2; stripB.position.set(0, 0.004, -0.44);
  const stripL = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 1.84), tapeMat);
  stripL.rotation.x = -Math.PI / 2; stripL.position.set(-1.44, 0.004, 0.44);
  const stripR = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 1.84), tapeMat);
  stripR.rotation.x = -Math.PI / 2; stripR.position.set(1.44, 0.004, 0.44);
  scene.add(stripF, stripB, stripL, stripR);

  const drain = makeRoundedBox(0.46, 0.015, 0.46, frameDark, { radius: 0.005, cast: false });
  drain.position.set(-1.45, 0.006, -1.95);
  scene.add(drain);

  const camDome = new THREE.Group();
  camDome.position.set(2.95, 4.18, -2.95);
  const camMount = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 16), frameDark);
  const camGlass = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshStandardMaterial({ color: '#11161f', roughness: 0.15, metalness: 0.7 }));
  camGlass.position.y = -0.07;
  const camLed = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff3028' }));
  camLed.position.set(-0.08, -0.04, 0.08);
  camDome.add(camMount, camGlass, camLed);
  scene.add(camDome);

  // ---- WALL HERO PROPS ----
  const countdownBoard = createCountdownBoard(boilRegistry);
  countdownBoard.position.set(0.0, 3.22, -3.25);
  scene.add(countdownBoard);

  const intercomSpeaker = createIntercomSpeaker(boilRegistry);
  intercomSpeaker.position.set(-2.15, 3.35, -3.22);
  scene.add(intercomSpeaker);

  const cctvMonitor = createCctvMonitor(boilRegistry);
  cctvMonitor.position.set(2.15, 2.95, -3.22);
  cctvMonitor.rotation.y = -0.14;
  scene.add(cctvMonitor);

  const ruleBoard = makeSignBoard(1.96, 0.92, {
    text: 'CẦM TRÊN TAY = SỞ HỮU',
    subtext: 'LUẬT PHÒNG #10 — RA CỬA TRƯỚC 00:00',
    bg: '#132234',
    border: '#49c8ff',
    textColor: '#ffffff',
    accentColor: '#ffd84a',
    width: 768,
    height: 360,
    fontSize: 54,
  }, { emissiveIntensity: 0.24, outline: true, boilRegistry });
  ruleBoard.position.set(3.48, 2.48, -0.85);
  ruleBoard.rotation.y = -Math.PI / 2;
  scene.add(ruleBoard);

  const breaker = makeRoundedBox(0.56, 0.72, 0.14, frameDark, { radius: 0.02 });
  breaker.position.set(2.15, 1.55, -3.28);
  const breakerStripe = makeSignBoard(0.42, 0.22, {
    text: 'NGUỒN ĐIỆN',
    bg: '#b5221d',
    border: '#ffd84a',
    textColor: '#ffffff',
    fontSize: 42,
    hazard: true,
  });
  breakerStripe.position.set(2.15, 1.62, -3.20);
  scene.add(breaker, breakerStripe);

  const cautionPoster = makeSignBoard(1.25, 0.62, {
    text: 'PHÒNG THÍ NGHIỆM #10',
    subtext: 'KHÔNG CÓ LỐI THOÁT PHỤ',
    bg: '#232830',
    border: '#e5b832',
    textColor: '#ffefc2',
    accentColor: '#ff5244',
    width: 512,
    height: 256,
    fontSize: 44,
    hazard: true,
  });
  cautionPoster.position.set(-1.95, 1.95, -3.28);
  scene.add(cautionPoster);

  const steelDoor = createSteelVaultDoor(boilRegistry);
  steelDoor.position.set(-3.52, 0.0, -0.85);
  steelDoor.rotation.y = Math.PI / 2;
  scene.add(steelDoor);

  // ---- STEEL LAB TABLE & HERO PROPS ----
  const tableTopY = 0.88;
  const tableMat = createPaintedMaterial({ color: '#39414e', pattern: 'concrete', dabs: 320, roughness: 0.48, metalness: 0.45 });
  const legMat = createPaintedMaterial({ color: '#262c36', pattern: 'plain', dabs: 120, roughness: 0.55, metalness: 0.5 });

  const tableGroup = new THREE.Group();
  tableGroup.position.set(0.0, 0.0, 0.45);
  scene.add(tableGroup);

  const tableTop = makeRoundedBox(2.44, 0.10, 1.08, tableMat, { radius: 0.025, outline: true, outlineScale: 1.018, boilRegistry });
  tableTop.position.y = tableTopY - 0.05;
  tableGroup.add(tableTop);

  for (const [lx, lz] of [[-1.08, -0.42], [1.08, -0.42], [-1.08, 0.42], [1.08, 0.42]]) {
    const leg = makeRoundedBox(0.11, tableTopY - 0.08, 0.11, legMat, { radius: 0.02 });
    leg.position.set(lx, (tableTopY - 0.08) * 0.5, lz);
    tableGroup.add(leg);
  }
  const crossBar = makeRoundedBox(2.16, 0.06, 0.06, legMat, { radius: 0.015 });
  crossBar.position.set(0, 0.24, 0);
  tableGroup.add(crossBar);

  // Metallic display riser along back half of table
  const riserH = 0.18;
  const riserMat = createPaintedMaterial({ color: '#272e3a', pattern: 'plain', dabs: 140, roughness: 0.46, metalness: 0.45 });
  const boxRiser = makeRoundedBox(1.86, riserH, 0.44, riserMat, { radius: 0.018, outline: true, outlineScale: 1.02, boilRegistry });
  boxRiser.position.set(-0.14, tableTopY + riserH * 0.5, -0.25);
  tableGroup.add(boxRiser);

  const boxBaseY = tableTopY + riserH;
  const redBox = createLockedBox({
    color: '#d9352b',
    title: 'HỘP ĐỎ',
    label: 'CHÌA KHÓA Ở ĐÂY',
    w: 0.46, h: 0.30, d: 0.34,
    boilRegistry,
  });
  redBox.position.set(-0.74, boxBaseY, -0.25);
  redBox.rotation.y = 0.06;
  tableGroup.add(redBox);

  const blueBox = createLockedBox({
    color: '#2864c8',
    title: 'HỘP XANH',
    label: 'KHÔNG CÓ CHÌA',
    w: 0.48, h: 0.34, d: 0.36,
    hasGoldBars: true,
    boilRegistry,
  });
  blueBox.position.set(-0.14, boxBaseY, -0.26);
  tableGroup.add(blueBox);

  const yellowBox = createLockedBox({
    color: '#f0bc2e',
    title: 'HỘP VÀNG',
    label: 'XANH CÓ BOM!',
    w: 0.46, h: 0.30, d: 0.34,
    boilRegistry,
  });
  yellowBox.position.set(0.46, boxBaseY, -0.25);
  yellowBox.rotation.y = -0.06;
  tableGroup.add(yellowBox);

  const unsealedBox = createUnsealedRuleBox(boilRegistry);
  unsealedBox.position.set(-0.84, tableTopY, 0.28);
  unsealedBox.rotation.y = 0.22;
  tableGroup.add(unsealedBox);

  const brassScale = createBrassBalanceScale(boilRegistry);
  brassScale.position.set(0.34, tableTopY, 0.32);
  brassScale.rotation.y = -0.08;
  tableGroup.add(brassScale);

  const polaroidPhoto = createPolaroidPhotoProp(boilRegistry);
  polaroidPhoto.position.set(0.88, tableTopY, 0.32);
  polaroidPhoto.rotation.y = -0.24;
  tableGroup.add(polaroidPhoto);

  const lightingCtx = {
    keyDir,
    tint: new THREE.Color('#eef4ff'),
    shadowTint: new THREE.Color('#b6c2dc'),
    rimColor: new THREE.Color('#ffe0a8'),
    rimStrength: 0.28,
    rimDir2D: new THREE.Vector2(0.4, 0.85),
  };

  function evalLid(spec, localTime) {
    if (spec === 'openAnim') {
      return easeOutBack(clamp(localTime / 0.55, 0, 1), 1.35);
    }
    if (spec === 'slowOpenAnim') {
      return easeOutCubic(clamp((localTime - 0.35) / 1.10, 0, 1));
    }
    return typeof spec === 'number' ? spec : 0;
  }

  function update(localTime, actorMap, frameIndex, globalTime = 0, shot = null) {
    const st = (shot && shot.state) || {};
    const shotDur = shot ? Math.max(shot.t1 - shot.t0, 0.001) : 1.0;
    const shotU = clamp(localTime / shotDur, 0, 1);

    // 1. Live LED Countdown Clock
    let remSec = Math.max(0, 180 - globalTime);
    if (typeof st.timerFrom === 'number' && typeof st.timerTo === 'number') {
      remSec = lerp(st.timerFrom, st.timerTo, shotU);
    } else if (typeof st.timerSec === 'number') {
      remSec = st.timerSec;
    }
    countdownBoard.userData.update(remSec, !!st.timerGreen);

    // 2. CCTV, Speaker, Steel Door
    cctvMonitor.userData.update(globalTime);
    intercomSpeaker.userData.update(globalTime, !!st.speakerActive);
    steelDoor.userData.update(globalTime, localTime, st.doorMode || 'locked');

    // 3. Boxes & Weighing Visibility (hide riser boxes while their clones are physically sitting on the scale pans!)
    const scaleMode = st.scaleMode || 'idle';
    const hideRed = scaleMode === 'weighBlueRed' || scaleMode === 'weighBlueRedHeld' || scaleMode === 'weighRedYellow' || scaleMode === 'weighRedYellowHeld';
    const hideBlue = scaleMode === 'weighBlueRed' || scaleMode === 'weighBlueRedHeld';
    const hideYellow = scaleMode === 'weighRedYellow' || scaleMode === 'weighRedYellowHeld';
    redBox.visible = !hideRed;
    blueBox.visible = !hideBlue;
    yellowBox.visible = !hideYellow;

    // Optionally hide blue box during top-down empty-box reveal? No, keep blue box closed in middle between open empty Red & Yellow!
    redBox.userData.setOpen(evalLid(st.redLid, localTime), globalTime, false);
    yellowBox.userData.setOpen(evalLid(st.yellowLid, localTime), globalTime, false);
    blueBox.userData.setOpen(evalLid(st.blueLid, localTime), globalTime, !!st.goldReveal);

    // 4. Unsealed Grey Box Lid Paradox Ring
    unsealedBox.userData.setHighlight(!!st.highlightGreyLid, globalTime);

    // 5. Brass Scale & Arrow Glint
    brassScale.userData.update(globalTime, localTime, scaleMode, st.arrowGlint ?? 0);

    // 6. Polaroid Photo Clue Rings (for Twist #3 flashback comparison)
    polaroidPhoto.userData.setClueRings(!!st.photoClueRings, globalTime);

    // 7. Atmosphere & Dynamic Mood Lighting
    godRay.userData.update(globalTime);
    dust.userData.update(globalTime);

    if (st.alertMode) {
      alertLight.intensity = 4.2 + Math.sin(globalTime * 10) * 1.6;
      lightingCtx.tint.set('#ffdedc');
      lightingCtx.rimColor.set('#ff4b3e');
      lightingCtx.rimStrength = 0.55;
    } else if (st.goldReveal) {
      alertLight.intensity = 0;
      lightingCtx.tint.set('#fff4d4');
      lightingCtx.rimColor.set('#ffd644');
      lightingCtx.rimStrength = 0.65;
    } else if (st.doorMode === 'open') {
      alertLight.intensity = 0;
      lightingCtx.tint.set('#eefbff');
      lightingCtx.rimColor.set('#80f0ff');
      lightingCtx.rimStrength = 0.45;
    } else {
      alertLight.intensity = 0;
      lightingCtx.tint.set('#eef4ff');
      lightingCtx.rimColor.set('#ffdca8');
      lightingCtx.rimStrength = 0.26;
    }
  }

  return { scene, lightingCtx, update };
}
