import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createPaintedMaterial, addInkOutline } from '@engine/materials/painted.js';
import {
  createGodRayMesh,
  createParticleField,
  createSmokePlume,
  createExplosionCloud,
  createStreakField,
  createPaintedClouds,
  createStressCracks,
  createDebrisBurst,
  createImpactBurst,
} from '@engine/fx/fx.js';
import { clamp, lerp, easeOutBack, easeOutCubic } from '@engine/prng.js';

// ============================================================================
// CINEMA SHOWCASE: "Tại sao máy bay không còn cửa sổ vuông?" (De Havilland Comet)
// 5 High-Detail Stylized 3D Sets + Rim Lighting + 3D Cutaway + Volumetric FX:
//   1. hangar       — Vaulted steel hangar, 3D Comet jetliner, skylight god-rays
//   2. cabin        — Foreground-framed 1952 luxury cabin looking out square window
//   3. archiveRoom  — Dim tungsten basement archive where young engineer is banished
//   4. skyFlight    — 10,000m cloud ocean, jet flight, mid-air breakup & explosion
//   5. cutawayLab   — Live paper-rip + X-ray 90° corner stress vs smooth oval flow
// ============================================================================

function makeSkyDome(topHex, midHex, botHex, sunPos = null) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, topHex);
  g.addColorStop(0.50, midHex);
  g.addColorStop(0.85, botHex);
  g.addColorStop(1.0, botHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  if (sunPos) {
    const sg = ctx.createRadialGradient(sunPos[0], sunPos[1], 4, sunPos[0], sunPos[1], 66);
    sg.addColorStop(0, 'rgba(255,250,220,0.95)');
    sg.addColorStop(0.35, 'rgba(255,205,115,0.55)');
    sg.addColorStop(1, 'rgba(255,160,70,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(120, 28, 18),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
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
  const m = new THREE.Mesh(
    new RoundedBoxGeometry(w, h, 0.14, 2, 0.03),
    [
      new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.7 }),
      new THREE.MeshBasicMaterial({ map: tex }),
      new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.7 }),
    ]
  );
  addInkOutline(m, 1.03);
  return m;
}

// Detailed multi-part 1952 De Havilland Comet 3D Jetliner (can switch square vs oval windows & split in half!)
function buildJetliner({ oval = false, split = false } = {}) {
  const root = new THREE.Group();
  const frontHalf = new THREE.Group();
  const rearHalf = new THREE.Group();
  root.add(frontHalf, rearHalf);

  const silverMat = new THREE.MeshStandardMaterial({ color: '#d8e0ea', metalness: 0.68, roughness: 0.24 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: '#8f9dad', metalness: 0.62, roughness: 0.34 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#c4322b', metalness: 0.25, roughness: 0.4 });
  const cockpitMat = new THREE.MeshStandardMaterial({ color: '#1b3554', metalness: 0.85, roughness: 0.15 });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: '#ffe49c', emissive: '#ffbd4a', emissiveIntensity: 0.95, roughness: 0.2,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#2b3240', metalness: 0.5, roughness: 0.4 });

  // Front fuselage section (x = 0 .. +5.2)
  const frontCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 5.0, 24), silverMat);
  frontCyl.rotation.z = Math.PI / 2;
  frontCyl.position.x = 2.5;
  frontCyl.castShadow = true;
  addInkOutline(frontCyl, 1.018);
  frontHalf.add(frontCyl);

  // Tapered nose cone
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.18, 22, 16), silverMat);
  nose.scale.set(2.15, 0.96, 0.96);
  nose.position.set(5.0, -0.04, 0);
  addInkOutline(nose, 1.018);
  frontHalf.add(nose);

  // Cockpit wraparound glass
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 1.38), cockpitMat);
  cockpit.position.set(5.35, 0.38, 0);
  cockpit.rotation.z = -0.22;
  frontHalf.add(cockpit);

  // Rear fuselage section (x = -5.6 .. 0)
  const rearCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.18, 5.6, 24), silverMat);
  rearCyl.rotation.z = Math.PI / 2;
  rearCyl.position.x = -2.8;
  rearCyl.castShadow = true;
  addInkOutline(rearCyl, 1.018);
  rearHalf.add(rearCyl);

  // Tail cone + tall swept vertical stabilizer + horizontal tailplanes
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.55, 0.18), silverMat);
  tailFin.position.set(-4.65, 1.65, 0);
  tailFin.rotation.z = 0.24;
  addInkOutline(tailFin, 1.025);
  const finStripe = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.22), stripeMat);
  finStripe.position.set(-4.55, 2.25, 0);
  finStripe.rotation.z = 0.24;
  const hTail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 4.6), bellyMat);
  hTail.position.set(-4.9, 0.55, 0);
  rearHalf.add(tailFin, finStripe, hTail);

  // Swept wings + embedded Comet dual turbojet nacelles (attached to frontHalf near wing root)
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 6.2), silverMat);
    wing.position.set(0.3, -0.45, side * 3.5);
    wing.rotation.y = side * -0.28;
    wing.rotation.x = side * 0.04;
    addInkOutline(wing, 1.02);
    frontHalf.add(wing);

    // Dual wing-root jet engine nacelles (signature Comet design!)
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 2.2, 14), bellyMat);
    nacelle.rotation.z = Math.PI / 2;
    nacelle.position.set(0.75, -0.46, side * 1.68);
    const glowRing = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 14),
      new THREE.MeshBasicMaterial({ color: '#ff8a3d', side: THREE.DoubleSide })
    );
    glowRing.rotation.y = -Math.PI / 2;
    glowRing.position.set(-0.36, -0.46, side * 1.68);
    frontHalf.add(nacelle, glowRing);
  }

  // Red cheatline stripe along both sides
  for (const side of [-1, 1]) {
    const sf = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.16, 0.05), stripeMat);
    sf.position.set(2.45, -0.18, side * 1.17);
    const sr = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.15, 0.05), stripeMat);
    sr.position.set(-2.45, -0.18, side * 1.02);
    frontHalf.add(sf);
    rearHalf.add(sr);
  }

  // Passenger windows on BOTH sides (SHARP 90° SQUARE vs SMOOTH OVAL!)
  const squareWindows = [];
  const ovalWindows = [];
  const winXs = [-2.2, -1.2, -0.35, 0.55, 1.45, 2.35, 3.25, 4.10];
  for (const wx of winXs) {
    const parent = wx >= 0 ? frontHalf : rearHalf;
    const zRad = wx >= 0 ? 1.17 : lerp(1.16, 0.90, clamp(-wx / 4.0, 0, 1));
    for (const side of [-1, 1]) {
      // Sharp SQUARE window
      const sqG = new THREE.Group();
      const sqF = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.08), frameMat);
      const sqP = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.10), winGlowMat);
      sqG.add(sqF, sqP);
      sqG.position.set(wx, 0.24, side * zRad);
      sqG.visible = !oval;
      parent.add(sqG);
      squareWindows.push(sqG);

      // Smooth OVAL window
      const ovG = new THREE.Group();
      const ovF = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 18), frameMat);
      ovF.rotation.x = Math.PI / 2; ovF.scale.set(0.86, 1.0, 1.18);
      const ovP = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.10, 18), winGlowMat);
      ovP.rotation.x = Math.PI / 2; ovP.scale.set(0.86, 1.0, 1.18);
      ovG.add(ovF, ovP);
      ovG.position.set(wx, 0.24, side * zRad);
      ovG.visible = oval;
      parent.add(ovG);
      ovalWindows.push(ovG);
    }
  }

  // Highlighted neon-red warning corner bracket on hero front-side square window (x = 1.45, z = +1.19)
  const cornerHighlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.64, 0.05),
    new THREE.MeshBasicMaterial({ color: '#ff3b30', wireframe: false, transparent: true, opacity: 0.0 })
  );
  cornerHighlight.position.set(1.45, 0.24, 1.21);
  frontHalf.add(cornerHighlight);

  // Retractable tricycle landing gear (visible in hangar)
  const gearGroup = new THREE.Group();
  const strutMat = new THREE.MeshStandardMaterial({ color: '#3b424d', metalness: 0.7, roughness: 0.35 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1f26', roughness: 0.9 });
  for (const [gx, gz] of [[4.2, 0], [0.4, 1.65], [0.4, -1.65]]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8), strutMat);
    strut.position.set(gx, -1.45, gz);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 14), tireMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(gx, -1.92, gz);
    gearGroup.add(strut, wheel);
  }
  frontHalf.add(gearGroup);

  function setWindowStyle(isOval) {
    squareWindows.forEach(w => { w.visible = !isOval; });
    ovalWindows.forEach(w => { w.visible = isOval; });
  }

  return { root, frontHalf, rearHalf, gearGroup, cornerHighlight, setWindowStyle };
}

function makeLightRig(scene, {
  keyHex = '#ffeac2', keyInt = 2.4, keyPos = [8, 13, 10],
  fillHex = '#70a4e8', fillInt = 0.75, ambInt = 0.42,
  rimColor = '#ffb85c', rimStrength = 0.45, shadowTint = '#a8b5cc', tint = '#ffffff',
} = {}) {
  const amb = new THREE.AmbientLight('#ffffff', ambInt);
  const hemi = new THREE.HemisphereLight('#cce4ff', '#3a2f2a', 0.45);
  const key = new THREE.DirectionalLight(keyHex, keyInt);
  key.position.set(...keyPos);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const fill = new THREE.DirectionalLight(fillHex, fillInt);
  fill.position.set(-10, 6, -8);
  scene.add(amb, hemi, key, fill);
  return {
    ambient: amb, hemi, key, fill,
    keyDir: new THREE.Vector3(...keyPos).normalize(),
    tint: new THREE.Color(tint),
    shadowTint: new THREE.Color(shadowTint),
    rimColor: new THREE.Color(rimColor),
    rimStrength,
    rimDir2D: new THREE.Vector2(0.8, 0.4),
  };
}

// ============================================================================
// SET 1: GRAND 1952 AVIATION HANGAR (3D Comet Jetliner + God-Rays + Runway)
// ============================================================================
function buildHangar() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#1c2738', 0.015);
  scene.add(makeSkyDome('#2f64a8', '#89bde8', '#f5e1bd', [180, 145]));
  const lightingCtx = makeLightRig(scene, {
    keyHex: '#ffe5b4', keyInt: 2.6, keyPos: [9, 12, 8],
    fillHex: '#5d93d6', fillInt: 0.85, ambInt: 0.44,
    rimColor: '#ffc266', rimStrength: 0.52, shadowTint: '#8e9eb8',
  });

  // Polished concrete hangar floor with painted yellow safety lines
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 46),
    createPaintedMaterial({ color: '#6b7582', accent: '#48505c', pattern: 'concrete', roughness: 0.58, repeat: [14, 14] })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const lineMat = new THREE.MeshBasicMaterial({ color: '#f2c230' });
  for (const lz of [-2.4, 3.2]) {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.14), lineMat);
    ln.rotation.x = -Math.PI / 2;
    ln.position.set(0, 0.012, lz);
    scene.add(ln);
  }

  // Arched steel hangar trusses & side walls (massive architectural scale!)
  const steelMat = createPaintedMaterial({ color: '#394659', accent: '#202833', pattern: 'metal', roughness: 0.6, repeat: [2, 2] });
  for (const tz of [-10, -4, 2, 8]) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.34, 8, 28, Math.PI), steelMat);
    arch.position.set(0, 0, tz);
    scene.add(arch);
  }
  const backDoorLeft = new THREE.Mesh(new THREE.BoxGeometry(6.5, 9.5, 0.45), steelMat);
  backDoorLeft.position.set(-8.6, 4.75, -10.5);
  const backDoorRight = new THREE.Mesh(new THREE.BoxGeometry(6.5, 9.5, 0.45), steelMat);
  backDoorRight.position.set(8.6, 4.75, -10.5);
  scene.add(backDoorLeft, backDoorRight);

  // Iconic vintage banner hanging high inside hangar
  const banner = makePaintedSign(5.6, 1.35, '#1c2b45', '#ffd84a', 'COMET · 1952', 'PHẢN LỰC ĐẦU TIÊN THẾ GIỚI', '#ffd84a');
  banner.position.set(0, 7.6, -7.8);
  scene.add(banner);

  // Hero 3D De Havilland Comet parked cleanly back in hangar so wings NEVER clip foreground actors!
  const jet = buildJetliner({ oval: false });
  jet.root.position.set(-0.4, 2.22, -4.6);
  jet.root.rotation.y = -0.22;
  scene.add(jet.root);

  // Rolling metal red tool chest & wooden boarding stairs (secondary props for depth!)
  const toolCart = new THREE.Mesh(
    new RoundedBoxGeometry(1.1, 0.95, 0.65, 2, 0.04),
    createPaintedMaterial({ color: '#c43b2b', accent: '#781e15', pattern: 'metal', roughness: 0.5, repeat: [1, 1] })
  );
  toolCart.position.set(-3.4, 0.48, 0.8);
  addInkOutline(toolCart, 1.03);
  scene.add(toolCart);

  // Glowing red danger pulse frame + warning stress cracks aligned to moved jet square window!
  const hookCracks = createStressCracks({ center: [0.85, 2.46, -3.16], color: '#ff382e', radius: 0.85, branches: 5, seed: 11 });
  scene.add(hookCracks);

  // Volumetric skylight god-rays + warm hangar dust motes
  const ray1 = createGodRayMesh({ topRadius: 0.7, bottomRadius: 3.2, height: 11, color: '#ffe5a8', opacity: 0.14 });
  ray1.position.set(-2.5, 6.2, -3.0);
  ray1.rotation.z = -0.28;
  const ray2 = createGodRayMesh({ topRadius: 0.6, bottomRadius: 2.8, height: 11, color: '#ffe5a8', opacity: 0.12 });
  ray2.position.set(3.4, 6.2, -2.0);
  ray2.rotation.z = -0.28;
  scene.add(ray1, ray2);

  const motes = createParticleField({ count: 40, bounds: [12, 6, 10], center: [0, 3, -1], color: '#ffebb8', size: 0.075, speed: 0.25, seed: 21 });
  scene.add(motes);

  // Press camera flash burst sprite!
  const camFlash = createImpactBurst([2.2, 1.6, 1.5], '#ffffff');
  camFlash.visible = false;
  scene.add(camFlash);

  function update(localTime, actorMap, frameIndex, globalTime, shot) {
    const mode = shot?.state?.mode || 'default';
    jet.setWindowStyle(mode === 'oval_redesign');
    jet.cornerHighlight.material.opacity = mode === 'warn_corner' ? (0.35 + 0.35 * Math.sin(globalTime * 14)) : 0.0;
    hookCracks.visible = mode === 'warn_corner';
    if (hookCracks.visible) hookCracks.userData.update(clamp((localTime - 0.35) / 1.1, 0, 1));

    camFlash.visible = mode === 'press_flash';
    if (camFlash.visible) camFlash.userData.update((localTime * 1.6) % 0.6);

    ray1.userData.update(globalTime);
    ray2.userData.update(globalTime);
    motes.userData.update(globalTime);
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 2: FOREGROUND-FRAMED 1952 LUXURY CABIN (Looking out giant SQUARE window!)
// ============================================================================
function buildCabin() {
  const scene = new THREE.Scene();
  scene.add(makeSkyDome('#2f7be0', '#87c5fa', '#e8f5ff', [128, 120]));
  const lightingCtx = makeLightRig(scene, {
    keyHex: '#fff0d4', keyInt: 2.1, keyPos: [-4, 6, 5],
    fillHex: '#8bc4ff', fillInt: 1.1, ambInt: 0.55,
    rimColor: '#99d5ff', rimStrength: 0.50, shadowTint: '#8a7e76',
  });

  // Fluffy painted 3D clouds streaming rapidly past OUTSIDE the square window!
  const clouds = createPaintedClouds({
    count: 14, area: [38, 12], yRange: [-1.0, 4.2], zCenter: -8.0,
    color: '#ffffff', tint: '#cde0f5', scale: 1.15, speed: 6.5, seed: 33,
  });
  scene.add(clouds);

  // Cabin floor & lush red aisle carpet
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    createPaintedMaterial({ color: '#7a252a', accent: '#4d1418', pattern: 'fabric', roughness: 0.9, repeat: [4, 4] })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // Curved cream-beige aircraft interior wall WITH A REAL CUTOUT SQUARE WINDOW!
  const wallMat = createPaintedMaterial({ color: '#f0e4ce', accent: '#c9b799', pattern: 'plaster', roughness: 0.78, repeat: [3, 2] });
  // Build wall around a giant square opening (x = -0.95..+0.95, y = 1.15..2.55) at z = -1.6
  const topW = new THREE.Mesh(new THREE.BoxGeometry(9.0, 2.2, 0.35), wallMat); topW.position.set(0, 3.65, -1.6);
  const botW = new THREE.Mesh(new THREE.BoxGeometry(9.0, 1.15, 0.35), wallMat); botW.position.set(0, 0.575, -1.6);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.45, 0.35), wallMat); leftW.position.set(-2.75, 1.85, -1.6);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.45, 0.35), wallMat); rightW.position.set(2.75, 1.85, -1.6);
  scene.add(topW, botW, leftW, rightW);

  // Crisp sharp 90° wooden/brass SQUARE window frame!
  const trimMat = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.45, metalness: 0.25 });
  for (const [x, y, w, h] of [
    [0, 2.58, 2.08, 0.14], [0, 1.12, 2.08, 0.14],
    [-0.98, 1.85, 0.14, 1.56], [0.98, 1.85, 0.14, 1.56],
  ]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.44), trimMat);
    bar.position.set(x, y, -1.58);
    addInkOutline(bar, 1.03);
    scene.add(bar);
  }

  // Luxury red-velvet vintage airplane armchair in front of the window
  const seatMat = createPaintedMaterial({ color: '#a82c32', accent: '#69181c', pattern: 'fabric', roughness: 0.85, repeat: [2, 2] });
  const cushion = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.34, 0.95, 2, 0.06), seatMat);
  cushion.position.set(-0.2, 0.48, -0.55);
  const backrest = new THREE.Mesh(new RoundedBoxGeometry(1.15, 1.18, 0.28, 2, 0.06), seatMat);
  backrest.position.set(-0.2, 1.08, -0.95);
  addInkOutline(cushion, 1.02); addInkOutline(backrest, 1.02);
  scene.add(cushion, backrest);

  function update(localTime, actorMap, frameIndex, globalTime) {
    clouds.userData.update(globalTime);
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 3: DIM BASEMENT ARCHIVE ROOM (Banished Young Engineer!)
// ============================================================================
function buildArchiveRoom() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#141923', 0.045);
  scene.add(makeSkyDome('#0d121a', '#161f2e', '#1c2433'));
  const lightingCtx = makeLightRig(scene, {
    keyHex: '#ffd180', keyInt: 2.1, keyPos: [0, 5.2, 0.5],
    fillHex: '#355078', fillInt: 0.55, ambInt: 0.30,
    rimColor: '#ffbf5e', rimStrength: 0.60, shadowTint: '#626f87', tint: '#ebe2d5',
  });

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    createPaintedMaterial({ color: '#454c57', accent: '#2b3038', pattern: 'concrete', roughness: 0.85, repeat: [8, 8] })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(14, 7, 0.4),
    createPaintedMaterial({ color: '#39424f', accent: '#242a33', pattern: 'brick', roughness: 0.9, repeat: [5, 3] })
  );
  backWall.position.set(0, 3.5, -3.2);
  scene.add(backWall);

  // Towering dusty steel archive filing cabinets on both sides
  const cabMat = createPaintedMaterial({ color: '#566270', accent: '#323a45', pattern: 'metal', roughness: 0.65, repeat: [1, 3] });
  for (const cx of [-2.4, -1.5, 1.6, 2.5]) {
    const cab = new THREE.Mesh(new RoundedBoxGeometry(0.82, 3.2, 0.78, 2, 0.03), cabMat);
    cab.position.set(cx, 1.6, -2.55);
    addInkOutline(cab, 1.025);
    scene.add(cab);
  }

  // Wooden desk with cardboard archive boxes & stacked blueprints
  const desk = new THREE.Mesh(
    new RoundedBoxGeometry(2.1, 0.92, 0.95, 2, 0.03),
    createPaintedMaterial({ color: '#785032', accent: '#452b18', pattern: 'wood', roughness: 0.82, repeat: [2, 1] })
  );
  desk.position.set(0, 0.46, -0.7);
  addInkOutline(desk, 1.02);
  scene.add(desk);

  const sign = makePaintedSign(2.4, 0.64, '#242b38', '#ffd84a', 'KHO HỒ SƠ', 'TẦNG HẦM B2', '#8294b0');
  sign.position.set(0, 3.45, -2.92);
  scene.add(sign);

  // Overhead swinging tungsten lamp + warm volumetric light cone
  const lampCone = createGodRayMesh({ topRadius: 0.25, bottomRadius: 2.4, height: 4.8, color: '#ffd37d', opacity: 0.22 });
  lampCone.position.set(0, 2.75, -0.5);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff2bd' }));
  bulb.position.set(0, 5.1, -0.5);
  scene.add(lampCone, bulb);

  const dust = createParticleField({ count: 35, bounds: [4.5, 4.0, 4.0], center: [0, 2.0, -0.5], color: '#ffe5a8', size: 0.065, speed: 0.22, seed: 44 });
  scene.add(dust);

  function update(localTime, actorMap, frameIndex, globalTime) {
    lampCone.rotation.z = Math.sin(globalTime * 1.7) * 0.05;
    lampCone.userData.update(globalTime);
    dust.userData.update(globalTime);
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 4: 10,000M HIGH-ALTITUDE SKY (Smooth Flight -> Mid-Air Breakup -> Golden Sunset)
// ============================================================================
function buildSkyFlight() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#8ec6f5', 0.008);
  const daySky = makeSkyDome('#1854a8', '#5fa8eb', '#d9eeff', [200, 95]);
  const sunsetSky = makeSkyDome('#2c2254', '#d96348', '#ffd075', [128, 148]);
  sunsetSky.visible = false;
  scene.add(daySky, sunsetSky);

  const lightingCtx = makeLightRig(scene, {
    keyHex: '#fff0cc', keyInt: 2.7, keyPos: [10, 14, 8],
    fillHex: '#63a4eb', fillInt: 1.0, ambInt: 0.50,
    rimColor: '#ffba52', rimStrength: 0.65, shadowTint: '#8da4c7',
  });

  // Lush sea of fluffy painted 3D clouds far below & around!
  const clouds = createPaintedClouds({
    count: 22, area: [48, 34], yRange: [-5.5, -1.5], zCenter: -6,
    color: '#ffffff', tint: '#b8d2ed', scale: 1.55, speed: 5.5, seed: 55,
  });
  scene.add(clouds);

  // Rushing high-altitude air speed lines (NOT snow dots!)
  const speedLines = createStreakField({
    count: 55, bounds: [24, 12, 12], center: [0, 2, -2],
    color: '#e8f5ff', length: 2.2, width: 0.032, speed: 24.0, opacity: 0.42, axis: 'x', seed: 66,
  });
  scene.add(speedLines);

  // Hero 3D Comet Jetliner soaring at 10,000m!
  const jet = buildJetliner({ oval: false });
  jet.gearGroup.visible = false; // landing gear retracted in flight!
  jet.root.position.set(0, 1.8, -2.0);
  scene.add(jet.root);

  // Glowing red stress fracture erupting along square window mid-air!
  const airCracks = createStressCracks({ center: [0.0, 2.05, -0.76], color: '#ff3026', radius: 1.4, branches: 6, seed: 77 });
  airCracks.visible = false;
  scene.add(airCracks);

  // Billowing cinema fireball & volumetric smoke explosion + debris chunks!
  const explosion = createExplosionCloud({ origin: [0.0, 1.9, -1.6], fireColor: '#ff9624', smokeColor: '#3d332f', scale: 1.35, seed: 88 });
  explosion.visible = false;
  scene.add(explosion);

  const debris = createDebrisBurst([0, 1.8, -1.8], 22, 99);
  debris.visible = false;
  scene.add(debris);

  // Twin jet exhaust plumes
  const exhaust = createSmokePlume({ origin: [-2.4, 1.4, -2.0], count: 14, color: '#ffffff', darkColor: '#c4d8ed', spread: 0.4, riseSpeed: 0.2, maxScale: 1.6, life: 1.2, seed: 91 });
  scene.add(exhaust);

  function update(localTime, actorMap, frameIndex, globalTime, shot) {
    const phase = shot?.state?.phase || 'cruise';
    const isSunset = phase === 'sunset_oval';
    daySky.visible = !isSunset;
    sunsetSky.visible = isSunset;
    scene.fog.color.set(isSunset ? '#e69765' : '#8ec6f5');

    jet.setWindowStyle(isSunset);
    clouds.userData.update(globalTime);
    speedLines.userData.update(globalTime);
    exhaust.userData.update(globalTime);

    if (phase === 'cruise' || phase === 'sunset_oval') {
      jet.root.position.set(0, 1.8 + Math.sin(globalTime * 2.2) * 0.16, -2.0);
      jet.root.rotation.set(Math.sin(globalTime * 1.4) * 0.04, isSunset ? -0.35 : -0.18, 0.05);
      jet.frontHalf.position.set(0, 0, 0); jet.frontHalf.rotation.set(0, 0, 0);
      jet.rearHalf.position.set(0, 0, 0); jet.rearHalf.rotation.set(0, 0, 0);
      airCracks.visible = false;
      explosion.visible = false;
      debris.visible = false;
    } else if (phase === 'crack_buildup') {
      jet.root.position.set(Math.sin(globalTime * 45) * 0.04, 1.8 + Math.cos(globalTime * 38) * 0.04, -2.0);
      jet.root.rotation.set(0.03, 0.0, 0.02);
      jet.frontHalf.position.set(0, 0, 0); jet.frontHalf.rotation.set(0, 0, 0);
      jet.rearHalf.position.set(0, 0, 0); jet.rearHalf.rotation.set(0, 0, 0);
      airCracks.visible = true;
      airCracks.userData.update(clamp(localTime / 1.4, 0, 1));
      explosion.visible = false;
      debris.visible = false;
    } else if (phase === 'breakup') {
      const u = clamp(localTime / 1.8, 0, 1);
      const eu = easeOutCubic(u);
      // Fuselage literally tears apart in two halves mid-air!
      jet.frontHalf.position.set(eu * 2.8, -eu * 1.6, eu * 0.6);
      jet.frontHalf.rotation.set(eu * 0.4, 0, -eu * 0.65);
      jet.rearHalf.position.set(-eu * 2.6, -eu * 2.2, -eu * 0.5);
      jet.rearHalf.rotation.set(-eu * 0.5, 0, eu * 0.85);
      airCracks.visible = false;
      explosion.visible = true;
      explosion.userData.update(localTime);
      debris.visible = true;
      debris.userData.update(localTime);
    }
  }

  return { scene, lightingCtx, update };
}

// ============================================================================
// SET 5: 3D CUTAWAY & PAPER-RIP LAB (70% Signature Rick's Clips Mechanism Reveal!)
// ============================================================================
function buildCutawayLab() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#0d1629', 0.025);
  scene.add(makeSkyDome('#081021', '#101e3a', '#17294a'));
  const lightingCtx = makeLightRig(scene, {
    keyHex: '#dcecff', keyInt: 1.45, keyPos: [5, 8, 9],
    fillHex: '#3c8ce7', fillInt: 0.85, ambInt: 0.38,
    rimColor: '#4de1ff', rimStrength: 0.22, shadowTint: '#596e8c',
  });

  // Subtle glowing blueprint grid backdrop
  const grid = new THREE.GridHelper(24, 24, '#2a528a', '#183054');
  grid.rotation.x = Math.PI / 2;
  grid.position.set(0, 2.0, -4.0);
  scene.add(grid);

  // ---- PHASE 1: LIVE 3D PAPER-TEARING ANALOGY (sized cleanly for 9:16 portrait!) ----
  const paperGroup = new THREE.Group();
  paperGroup.position.set(0, 1.48, 0.35);
  const paperMat = new THREE.MeshStandardMaterial({ color: '#efe8d5', roughness: 0.9, side: THREE.DoubleSide });
  const paperLeft = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.38, 0.025), paperMat);
  paperLeft.position.set(-0.42, 0, 0);
  addInkOutline(paperLeft, 1.025);
  const paperRight = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.38, 0.025), paperMat);
  paperRight.position.set(0.42, 0, 0);
  addInkOutline(paperRight, 1.025);
  // Glowing red V-notch at top center of the paper!
  const notch = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.28, 3),
    new THREE.MeshBasicMaterial({ color: '#ff3b30' })
  );
  notch.rotation.z = Math.PI;
  notch.position.set(0, 0.62, 0.03);
  const paperRipSpark = createImpactBurst([0, 0.2, 0.1], '#ff453a');
  paperRipSpark.visible = false;
  paperGroup.add(paperLeft, paperRight, notch, paperRipSpark);
  scene.add(paperGroup);

  // ---- PHASE 2: X-RAY SQUARE WINDOW STRESS CONCENTRATION ----
  const squareXray = new THREE.Group();
  squareXray.position.set(0, 1.85, 0);
  const skinMat = new THREE.MeshStandardMaterial({ color: '#2b4060', metalness: 0.65, roughness: 0.35 });
  // Fuselage aluminum skin frame around square hole
  for (const [x, y, w, h] of [
    [0, 1.45, 4.2, 1.2], [0, -1.45, 4.2, 1.2],
    [-1.5, 0, 1.2, 1.8], [1.5, 0, 1.2, 1.8],
  ]) {
    const p = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.22, 2, 0.03), skinMat);
    p.position.set(x, y, 0);
    squareXray.add(p);
  }
  // Glowing red stress hotspots at ALL 4 sharp 90° corners!
  const redHotMat = new THREE.MeshBasicMaterial({ color: '#ff3329' });
  const cornerHotspots = [];
  for (const [cx, cy] of [[-0.90, 0.85], [0.90, 0.85], [-0.90, -0.85], [0.90, -0.85]]) {
    const hs = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), redHotMat);
    hs.position.set(cx, cy, 0.14);
    squareXray.add(hs);
    cornerHotspots.push(hs);
  }
  // Animated stress arrows converging into top-right 90° corner
  const redArrows = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const ar = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), redHotMat);
    ar.userData = { ang };
    squareXray.add(ar);
    redArrows.push(ar);
  }
  const xrayCracks = createStressCracks({ center: [0.92, 0.88, 0.15], color: '#ff5247', radius: 1.35, branches: 5, seed: 121 });
  const sqSign = makePaintedSign(3.0, 0.72, '#3b1215', '#ff6961', 'GÓC VUÔNG 90°', 'DỒN LỰC → NỨT VỠ!', '#ff453a');
  sqSign.position.set(0, 2.55, 0.15);
  squareXray.add(xrayCracks, sqSign);
  scene.add(squareXray);

  // ---- PHASE 3: X-RAY ROUNDED OVAL WINDOW SMOOTH FORCE FLOW ----
  const ovalXray = new THREE.Group();
  ovalXray.position.set(0, 1.85, 0);
  const ovalRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.24, 14, 36),
    new THREE.MeshStandardMaterial({ color: '#3b648f', metalness: 0.65, roughness: 0.3 })
  );
  ovalRing.scale.set(0.82, 1.12, 1.0);
  addInkOutline(ovalRing, 1.03);
  ovalXray.add(ovalRing);

  // Glowing emerald-cyan smooth flow beads gliding seamlessly around oval perimeter!
  const flowMat = new THREE.MeshBasicMaterial({ color: '#38f5c8' });
  const flowBeads = [];
  for (let i = 0; i < 12; i++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), flowMat);
    ovalXray.add(bead);
    flowBeads.push(bead);
  }
  const ovSign = makePaintedSign(3.0, 0.72, '#0e362c', '#45ffc8', 'CỬA BO TRÒN', 'LỰC CHẠY MƯỢT VÒNG QUANH', '#38f5c8');
  ovSign.position.set(0, 2.55, 0.15);
  ovalXray.add(ovSign);
  scene.add(ovalXray);

  function update(localTime, actorMap, frameIndex, globalTime, shot) {
    const mode = shot?.state?.mode || 'paper_flat';
    paperGroup.visible = mode === 'paper_flat' || mode === 'paper_rip';
    squareXray.visible = mode === 'xray_pressure' || mode === 'xray_crack';
    ovalXray.visible = mode === 'xray_oval';

    if (mode === 'paper_flat') {
      const tug = Math.sin(globalTime * 10) * 0.03;
      paperLeft.position.set(-0.42 - Math.abs(tug), 0, 0); paperLeft.rotation.z = 0;
      paperRight.position.set(0.42 + Math.abs(tug), 0, 0); paperRight.rotation.z = 0;
      notch.visible = false;
      paperRipSpark.visible = false;
    } else if (mode === 'paper_rip') {
      notch.visible = true;
      const u = clamp((localTime - 0.25) / 0.55, 0, 1);
      const eu = easeOutBack(u, 1.3);
      paperLeft.position.set(-0.42 - eu * 0.32, -eu * 0.06, 0);
      paperLeft.rotation.z = eu * 0.22;
      paperRight.position.set(0.42 + eu * 0.32, -eu * 0.06, 0);
      paperRight.rotation.z = -eu * 0.22;
      paperRipSpark.visible = localTime >= 0.22 && localTime <= 0.85;
      if (paperRipSpark.visible) paperRipSpark.userData.update(localTime - 0.22);
    }

    if (squareXray.visible) {
      // Rhythmic altitude pressurization breathing (inflate / deflate!)
      const breathe = 1.0 + Math.sin(globalTime * 5.2) * 0.055;
      squareXray.scale.set(breathe, breathe, 1.0);
      const pulse = 0.85 + 0.45 * Math.abs(Math.sin(globalTime * 11));
      cornerHotspots.forEach(h => h.scale.setScalar(pulse));

      for (const ar of redArrows) {
        const u = (globalTime * 1.4) % 1.0;
        const r = lerp(1.05, 0.26, u);
        ar.position.set(0.90 + Math.cos(ar.userData.ang) * r, 0.85 + Math.sin(ar.userData.ang) * r, 0.16);
        ar.rotation.z = ar.userData.ang + Math.PI / 2;
      }
      xrayCracks.visible = mode === 'xray_crack';
      if (xrayCracks.visible) xrayCracks.userData.update(clamp(localTime / 1.4, 0, 1));
    }

    if (ovalXray.visible) {
      for (let i = 0; i < flowBeads.length; i++) {
        const ang = (i / flowBeads.length) * Math.PI * 2 + globalTime * 2.4;
        flowBeads[i].position.set(Math.cos(ang) * 1.12, Math.sin(ang) * 1.46, 0.16);
      }
    }
  }

  return { scene, lightingCtx, update };
}

export const SETS = {
  hangar: buildHangar,
  cabin: buildCabin,
  archiveRoom: buildArchiveRoom,
  skyFlight: buildSkyFlight,
  cutawayLab: buildCutawayLab,
};
