import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeBlockyAvatar, makeBlockyDog } from '@engine/roblox/avatar.js';
import { mulberry32, clamp, lerp, easeOutCubic } from '@engine/prng.js';

// ============================================================================
// EPISODE: "Chỉ còn 3 từ — Cứu cả thị trấn 5.000 người"
// 6 Diverse "In This Town" Roblox Blocky 3D Environments:
//   1. townRoad      — Thung Lũng 100 Từ (2 Factions, Shops, Blocky Dog, Kiên)
//   2. hydroDam      — Đập Thủy Điện (Catwalk, Expanding Crack, Water Jets, 5-Min Alarm)
//   3. policeAlarm   — Chốt Cảnh Sát & Trạm Còi Báo Động 4 Từ (Quiz #1)
//   4. auctionStage  — Quảng Trường & Sân Khấu Đấu Giá (5.000 Crowd, Decoy, Mic, Quiz #2, "VÀNG TRÊN ĐỒI!")
//   5. hilltopFlood  — Đỉnh Đồi Cao & Cơn Lũ Vỡ Đập (Roll Call Stampede + Flooded Valley)
//   6. goldenPayoff  — Hoàng Hôn Trên Đồi & Món Quà 5.000 Từ (Golden Orbs + Kiên Wave Finale)
// ============================================================================

const texCache = new Map();

function cachedTex(key, w, h, drawFn, repeatX = 1, repeatY = 1) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  texCache.set(key, tex);
  return tex;
}

function getAsphaltTex(repX = 2, repY = 10) {
  return cachedTex(`asphalt_${repX}_${repY}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3d4148';
    ctx.fillRect(0, 0, w, h);
    const rand = mulberry32(4211);
    for (let i = 0; i < 2400; i++) {
      const v = rand() > 0.5 ? 78 : 42;
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.45)`;
      ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 2, 2 + rand() * 2);
    }
    // Crisp white dashed centerline
    ctx.fillStyle = '#edf1f7';
    ctx.fillRect(w * 0.47, h * 0.12, w * 0.06, h * 0.42);
  }, repX, repY);
}

function getGrassTex(repX = 14, repY = 14) {
  return cachedTex(`grass_${repX}_${repY}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5eb652';
    ctx.fillRect(0, 0, w, h);
    const rand = mulberry32(7331);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(122,212,92,0.38)' : 'rgba(58,136,54,0.34)';
      ctx.fillRect(rand() * w, rand() * h, 3 + rand() * 5, 3 + rand() * 5);
    }
  }, repX, repY);
}

function getConcreteTex(repX = 6, repY = 3) {
  return cachedTex(`concrete_${repX}_${repY}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#aeb6bf';
    ctx.fillRect(0, 0, w, h);
    const rand = mulberry32(9901);
    for (let i = 0; i < 1800; i++) {
      const v = rand() > 0.5 ? 205 : 135;
      ctx.fillStyle = `rgba(${v},${v + 3},${v + 6},0.30)`;
      ctx.fillRect(rand() * w, rand() * h, 3 + rand() * 4, 2 + rand() * 3);
    }
    ctx.strokeStyle = 'rgba(72,82,94,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
  }, repX, repY);
}

function getWaterTex(repX = 6, repY = 6) {
  return cachedTex(`water_${repX}_${repY}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2599c7';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(130, 232, 255, 0.35)';
    for (let y = 12; y < h; y += 36) {
      for (let x = 0; x < w; x += 64) {
        ctx.beginPath();
        ctx.roundRect(x + ((y * 7) % 28), y, 42, 8, 4);
        ctx.fill();
      }
    }
  }, repX, repY);
}

function getPlazaTex(repX = 8, repY = 8) {
  return cachedTex(`plaza_${repX}_${repY}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d8d3c8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(120,115,105,0.30)';
    ctx.lineWidth = 4;
    for (let x = 0; x < w; x += 64) {
      for (let y = 0; y < h; y += 64) {
        ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#dfd9ce' : '#cfc9bc';
        ctx.fillRect(x, y, 64, 64);
        ctx.strokeRect(x, y, 64, 64);
      }
    }
  }, repX, repY);
}

function makeCanvasSign(w, h, texW, texH, drawFn, { depth = 0.14, frameColor = '#f4f6f9', emissive = 0.0 } = {}) {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = texW; c.height = texH;
  drawFn(c.getContext('2d'), texW, texH);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const frame = new THREE.Mesh(
    new RoundedBoxGeometry(w + 0.16, h + 0.16, depth, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.65 })
  );
  frame.castShadow = true; frame.receiveShadow = true;
  const faceMat = emissive > 0
    ? new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: emissive, roughness: 0.35 })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  face.position.z = depth * 0.5 + 0.004;
  g.add(frame, face);
  return { group: g, canvas: c, ctx: c.getContext('2d'), tex };
}

function setupSkyAndLights(scene, mood = 'day') {
  const skyColors = {
    day: { top: '#59a9f2', mid: '#9fd4ff', bot: '#dff2ff', fog: '#b9dffc', sun: '#fff6e4', sunInt: 2.05, hemiSky: '#bce2ff', hemiGnd: '#6b9458', hemiInt: 1.32, sunPos: [18, 28, 16] },
    danger: { top: '#3c5673', mid: '#6d8aa6', bot: '#b2c4d4', fog: '#8fa6ba', sun: '#ffe3cc', sunInt: 1.75, hemiSky: '#9ec0db', hemiGnd: '#546858', hemiInt: 1.15, sunPos: [16, 24, 14] },
    golden: { top: '#c97848', mid: '#f2a866', bot: '#ffe4b0', fog: '#f5be82', sun: '#ffd394', sunInt: 2.35, hemiSky: '#ffd9a8', hemiGnd: '#7c6244', hemiInt: 1.25, sunPos: [-20, 14, -22] },
  }[mood] || {};

  const skyTex = cachedTex(`sky_${mood}`, 64, 256, (ctx, w, h) => {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0.0, skyColors.top);
    gr.addColorStop(0.45, skyColors.mid);
    gr.addColorStop(0.72, skyColors.bot);
    gr.addColorStop(1.0, skyColors.bot);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
  });
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(145, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  scene.add(sky);
  scene.fog = new THREE.FogExp2(skyColors.fog, mood === 'golden' ? 0.0055 : 0.0068);

  const hemi = new THREE.HemisphereLight(skyColors.hemiSky, skyColors.hemiGnd, skyColors.hemiInt);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(skyColors.sun, skyColors.sunInt);
  sun.position.set(...skyColors.sunPos);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 95;
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 28;
  sun.shadow.camera.bottom = -28;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(mood === 'golden' ? '#b8d4ff' : '#d6ebff', 0.52);
  fill.position.set(-14, 12, -10);
  scene.add(fill);

  // Floating puffy clouds
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: mood === 'golden' ? '#ffebd2' : '#ffffff', roughness: 0.92 });
  const rand = mulberry32(mood === 'golden' ? 505 : 303);
  for (let i = 0; i < 10; i++) {
    const cg = new THREE.Group();
    const parts = [[0, 0, 0, 3.2, 1.3, 2.0], [-2.0, -0.25, 0.2, 2.2, 1.0, 1.7], [2.1, -0.2, -0.1, 2.4, 1.05, 1.8]];
    for (const [x, y, z, sx, sy, sz] of parts) {
      const m = new THREE.Mesh(new RoundedBoxGeometry(sx, sy, sz, 3, 0.45), cloudMat);
      m.position.set(x, y, z);
      cg.add(m);
    }
    cg.position.set((rand() - 0.5) * 90, 22 + rand() * 14, -60 + rand() * 65);
    cg.scale.setScalar(0.9 + rand() * 0.9);
    scene.add(cg);
    clouds.push({ mesh: cg, baseX: cg.position.x, speed: 0.22 + rand() * 0.18 });
  }
  return { clouds, sun };
}

function makeBlobTree(x, z, scale = 1.0, seed = 1) {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new RoundedBoxGeometry(0.58, 2.3, 0.58, 2, 0.08),
    new THREE.MeshStandardMaterial({ color: '#7c5332', roughness: 0.85 })
  );
  trunk.position.y = 1.15; trunk.castShadow = true; trunk.receiveShadow = true;
  g.add(trunk);

  const leafCol = rand() > 0.5 ? '#48a440' : '#3a9136';
  const leafMat = new THREE.MeshStandardMaterial({ color: leafCol, roughness: 0.82 });
  const crown1 = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.9, 2.4, 3, 0.52), leafMat);
  crown1.position.y = 3.0; crown1.castShadow = true;
  const crown2 = new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.3, 1.6, 3, 0.40), leafMat);
  crown2.position.set(0.15, 4.15, -0.1); crown2.castShadow = true;
  g.add(crown1, crown2);
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return g;
}

function makeRobloxShop({ wallColor = '#f7ebd4', stripeA = '#e8922d', stripeB = '#ffffff', title = 'TIỆM BÁN TỪ', subtitle = '1 TỪ = 100 TRIỆU', badgeColor = '#ffd838' }) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(5.6, 4.2, 4.4, 3, 0.10),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.78 })
  );
  body.position.y = 2.1; body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  // Roof ledge
  const roof = new THREE.Mesh(
    new RoundedBoxGeometry(6.0, 0.45, 4.8, 2, 0.06),
    new THREE.MeshStandardMaterial({ color: stripeA, roughness: 0.68 })
  );
  roof.position.y = 4.35; roof.castShadow = true;
  g.add(roof);

  // Striped awning
  for (let i = 0; i < 7; i++) {
    const aw = new THREE.Mesh(
      new RoundedBoxGeometry(0.76, 0.16, 1.35, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? stripeA : stripeB, roughness: 0.72 })
    );
    aw.position.set(-2.28 + i * 0.76, 2.65, 2.62);
    aw.rotation.x = 0.28;
    aw.castShadow = true;
    g.add(aw);
  }

  // Door + Glass windows
  const door = new THREE.Mesh(
    new RoundedBoxGeometry(1.15, 2.1, 0.14, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.75 })
  );
  door.position.set(-1.35, 1.05, 2.22);
  const winMat = new THREE.MeshStandardMaterial({ color: '#8ad4f5', roughness: 0.22, metalness: 0.15 });
  const win = new THREE.Mesh(new RoundedBoxGeometry(2.3, 1.35, 0.12, 2, 0.03), winMat);
  win.position.set(1.05, 1.48, 2.22);
  g.add(door, win);

  // Rooftop Vietnamese Sign
  const sign = makeCanvasSign(4.8, 1.35, 640, 180, (ctx, w, h) => {
    ctx.fillStyle = '#1a2232';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = badgeColor; ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.font = '800 66px "BeVietnamPro", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = badgeColor;
    ctx.fillText(title, w / 2, h * 0.40, w - 36);
    ctx.font = '800 36px "BeVietnamPro", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(subtitle, w / 2, h * 0.78, w - 36);
  }, { frameColor: stripeA });
  sign.group.position.set(0, 5.25, 1.85);
  g.add(sign.group);
  return g;
}

// Shared Hero & Key Cast Builders (100% consistent across all 6 environments!)
function buildKien(badgeText = '03 TỪ', badgeBorder = '#E1335D', badgeColor = '#ff6b86') {
  return makeBlockyAvatar({
    id: 'kien',
    shirt: '#1D79D9',
    pants: '#222834',
    shoes: '#1D79D9',
    skin: '#D6C8B8',
    hair: 'spiky',
    hairColor: '#22252b',
    top: 'hoodie',
    face: 'worried',
    wordBadge: { text: badgeText, bg: '#181e2c', border: badgeBorder, color: badgeColor },
  });
}

function buildMayor() {
  return makeBlockyAvatar({
    id: 'mayor',
    shirt: '#202636',
    pants: '#1a1e28',
    shoes: '#181a20',
    skin: '#D6C8B8',
    hair: 'mayor_hat',
    top: 'mayor',
    face: 'smug',
    wordBadge: { text: '9.999 TỪ', bg: '#2c2210', border: '#ffd838', color: '#ffd838' },
  });
}

function buildPolice() {
  return makeBlockyAvatar({
    id: 'police',
    shirt: '#26427a',
    pants: '#1d2638',
    shoes: '#181a20',
    skin: '#D6C8B8',
    hair: 'police_cap',
    top: 'uniform',
    face: 'stern',
    wordBadge: { text: '850 TỪ', bg: '#18243a', border: '#55b8ff', color: '#8ae0ff' },
  });
}

function buildBaker() {
  return makeBlockyAvatar({
    id: 'baker',
    shirt: '#f0ece1',
    pants: '#3a4252',
    shoes: '#6e4528',
    skin: '#D6C8B8',
    hair: 'baker_hat',
    top: 'hoodie',
    face: 'smile',
    wordBadge: { text: '420 TỪ', bg: '#18243a', border: '#ffd838', color: '#ffffff' },
  });
}

function buildRichNpc(id, idx) {
  const shirts = ['#E8922D', '#e67e22', '#f0a52b', '#d97224'];
  const hairs = ['flat', 'spiky', 'bun'];
  const hairCols = ['#2b2d30', '#5e3c22', '#c29242', '#3a2c24'];
  const words = ['9.999 TỪ', '8.500 TỪ', '6.400 TỪ', '5.200 TỪ', '7.800 TỪ'];
  return makeBlockyAvatar({
    id,
    shirt: shirts[idx % shirts.length],
    pants: '#252a36',
    shoes: '#d48228',
    skin: '#D6C8B8',
    hair: hairs[idx % hairs.length],
    hairColor: hairCols[idx % hairCols.length],
    top: 'jacket',
    face: 'grin',
    wordBadge: { text: words[idx % words.length], bg: '#2c2210', border: '#ffd838', color: '#ffd838' },
  });
}

function buildSaverNpc(id, idx) {
  const shirts = ['#1D79D9', '#2589bd', '#2d9c6e', '#3c68c4'];
  const hairs = ['flat', 'bun', 'spiky'];
  const words = ['14 TỪ', '09 TỪ', '18 TỪ', '07 TỪ', '12 TỪ'];
  return makeBlockyAvatar({
    id,
    shirt: shirts[idx % shirts.length],
    pants: '#28303d',
    shoes: '#2b5ea8',
    skin: '#D6C8B8',
    hair: hairs[idx % hairs.length],
    hairColor: idx % 2 === 0 ? '#2b2d30' : '#4a3424',
    top: 'hoodie',
    face: 'neutral',
    wordBadge: { text: words[idx % words.length], bg: '#162234', border: '#4fb8ff', color: '#a8e2ff' },
  });
}

function makeSpeechBurstSprite(text, bg = '#ff9422', color = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#14161a';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 142, 34);
  ctx.fill(); ctx.stroke();
  ctx.font = '800 62px "BeVietnamPro", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 86, 440);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(2.4, 0.9, 1);
  return sp;
}

// ============================================================================
// SET 1: townRoad — Thung Lũng 100 Từ (Opening Hook, Two Factions, Dog, Kiên)
// ============================================================================
function buildTownRoad() {
  const scene = new THREE.Scene();
  const { clouds } = setupSkyAndLights(scene, 'day');

  // Lush rolling grass ground + speckled asphalt road + sidewalks
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ map: getGrassTex(18, 18), roughness: 0.92 })
  );
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true;
  scene.add(grass);

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 90),
    new THREE.MeshStandardMaterial({ map: getAsphaltTex(1, 14), roughness: 0.85 })
  );
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, -10); road.receiveShadow = true;
  scene.add(road);

  const sideMat = new THREE.MeshStandardMaterial({ color: '#d8d2c5', roughness: 0.85 });
  for (const sx of [-4.6, 4.6]) {
    const sw = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.16, 90, 2, 0.03), sideMat);
    sw.position.set(sx, 0.08, -10); sw.receiveShadow = true;
    scene.add(sw);
  }

  // Rolling background green valley hills + distant Hydro Dam foreshadowing!
  const hillMat = new THREE.MeshStandardMaterial({ color: '#53a84a', roughness: 0.90 });
  for (const [hx, hy, hz, rx, ry, rz] of [
    [-26, -2, -26, 20, 12, 18], [26, -2, -26, 20, 13, 18],
    [-34, -2, -46, 24, 18, 22], [34, -2, -46, 24, 18, 22],
  ]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), hillMat);
    hill.scale.set(rx, ry, rz); hill.position.set(hx, hy, hz);
    scene.add(hill);
  }
  const distantDam = new THREE.Mesh(
    new RoundedBoxGeometry(26, 14, 4, 2, 0.2),
    new THREE.MeshStandardMaterial({ map: getConcreteTex(4, 2), roughness: 0.85 })
  );
  distantDam.position.set(0, 7, -54);
  scene.add(distantDam);

  // Giant Iconic Town Welcome Arch Sign at z = -8.5!
  const postMat = new THREE.MeshStandardMaterial({ color: '#8c6239', roughness: 0.8 });
  for (const px of [-4.2, 4.2]) {
    const post = new THREE.Mesh(new RoundedBoxGeometry(0.45, 6.2, 0.45, 2, 0.05), postMat);
    post.position.set(px, 3.1, -8.5); post.castShadow = true;
    scene.add(post);
  }
  const townSign = makeCanvasSign(8.4, 2.25, 1024, 280, (ctx, w, h) => {
    ctx.fillStyle = '#f8f5ec'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#E8922D'; ctx.lineWidth = 18;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 84px "BeVietnamPro", sans-serif';
    ctx.fillStyle = '#182234';
    ctx.fillText('THUNG LŨNG 100 TỪ', w / 2, h * 0.42, w - 60);
    ctx.fillStyle = '#E1335D';
    ctx.font = '800 44px "BeVietnamPro", sans-serif';
    ctx.fillText('NÓI VỀ 0 = CÂM VĨNH VIỄN', w / 2, h * 0.78, w - 60);
  }, { frameColor: '#7a5230', depth: 0.26 });
  townSign.group.position.set(0, 5.45, -8.5);
  scene.add(townSign.group);

  // Two opposing shops lining the street (Yellow Rich side vs Blue Saver side!)
  const richShop = makeRobloxShop({ wallColor: '#fff2d6', stripeA: '#E8922D', stripeB: '#ffffff', title: 'TIỆM BÁN TỪ', subtitle: '1 TỪ = 100 TRIỆU', badgeColor: '#ffd838' });
  richShop.position.set(-8.6, 0, -1.5); richShop.rotation.y = Math.PI * 0.36;
  scene.add(richShop);

  const saverShop = makeRobloxShop({ wallColor: '#e6f2ff', stripeA: '#1D79D9', stripeB: '#ffffff', title: 'TIỆM BẢNG PHẤN', subtitle: 'TIẾT KIỆM TỪ NGỮ', badgeColor: '#66d0ff' });
  saverShop.position.set(8.6, 0, -1.5); saverShop.rotation.y = -Math.PI * 0.36;
  scene.add(saverShop);

  const bakeryShop = makeRobloxShop({ wallColor: '#ffeedd', stripeA: '#e05363', stripeB: '#ffffff', title: 'TIỆM BÁNH MÌ', subtitle: 'NÓNG GIÒN MỖI SÁNG', badgeColor: '#ffd838' });
  bakeryShop.position.set(8.8, 0, -14.5); bakeryShop.rotation.y = -Math.PI * 0.42;
  scene.add(bakeryShop);

  // Blob trees
  for (const [tx, tz, sc, sd] of [
    [-11.5, 6.5, 1.15, 11], [11.5, 6.5, 1.1, 12], [-13, -10, 1.25, 13], [13, -8, 1.2, 14],
    [-10, -21, 1.35, 15], [10.5, -23, 1.3, 16], [-16, 1, 1.0, 17], [16, 2, 1.05, 18],
  ]) {
    scene.add(makeBlobTree(tx, tz, sc, sd));
  }

  // ---- ACTORS ----
  // Left side: Rich Yellow Faction crowd (10 citizens) + Mayor
  const richCrowd = [];
  const richPositions = [
    [-2.4, -3.5], [-1.3, -2.0], [-2.9, -0.5], [-1.5, 0.8], [-2.6, 2.2],
    [-4.0, -2.8], [-4.2, 0.2], [-3.8, 3.0], [-1.6, -5.0], [-3.2, -5.2],
  ];
  richPositions.forEach(([x, z], idx) => {
    const npc = buildRichNpc(`rich_${idx}`, idx);
    npc.root.position.set(x, 0, z);
    npc.root.rotation.y = Math.PI * 0.14;
    scene.add(npc.root);
    richCrowd.push(npc);
  });

  const mayor = buildMayor();
  mayor.root.position.set(-1.7, 0, 2.4);
  mayor.root.rotation.y = 0.22;
  scene.add(mayor.root);

  // Rich Blocky Dog right beside Mayor!
  const dog = makeBlockyDog();
  dog.root.position.set(-0.55, 0, 3.05);
  dog.root.rotation.y = 0.35;
  scene.add(dog.root);

  const barkBurst = makeSpeechBurstSprite('GÂU!! (-1 TỪ)', '#ff4455', '#ffffff');
  barkBurst.position.set(-0.55, 1.85, 3.05);
  barkBurst.visible = false;
  scene.add(barkBurst);

  const chantBurst = makeSpeechBurstSprite('TIỀN MUA TỪ!', '#E8922D', '#ffffff');
  chantBurst.position.set(-2.3, 3.25, 0.5);
  chantBurst.visible = false;
  scene.add(chantBurst);

  // Right side: Saver Blue Faction (6 citizens)
  const saverCrowd = [];
  const saverPositions = [[2.3, -3.4], [3.5, -1.8], [2.1, -0.6], [3.8, 0.8], [2.6, 2.0], [3.9, 3.2]];
  saverPositions.forEach(([x, z], idx) => {
    const npc = buildSaverNpc(`saver_${idx}`, idx);
    npc.root.position.set(x, 0, z);
    npc.root.rotation.y = -Math.PI * 0.18;
    scene.add(npc.root);
    saverCrowd.push(npc);
  });

  // Hero Kiên
  const kien = buildKien('03 TỪ', '#E1335D', '#ff6485');
  kien.root.position.set(1.55, 0, 4.6);
  kien.root.rotation.y = -0.15;
  scene.add(kien.root);

  function update(localTime, _actorMap, _frameIndex, globalTime, shot) {
    const st = shot.state || {};
    const mode = st.mode || 'establish';

    for (const cl of clouds) cl.mesh.position.x = cl.baseX + Math.sin(globalTime * 0.08 + cl.speed * 10) * 3.0;

    // Rich crowd animation
    const chanting = mode === 'chant' || mode === 'establish' || mode === 'dog_bark';
    chantBurst.visible = mode === 'chant';
    if (chantBurst.visible) {
      const s = 1.0 + Math.sin(globalTime * 12) * 0.08;
      chantBurst.scale.set(2.5 * s, 0.92 * s, 1);
    }

    richCrowd.forEach((npc, i) => {
      npc.update(globalTime + i * 0.17, {
        pose: chanting ? 'chant_pump' : 'idle',
        faceName: chanting ? (i % 2 === 0 ? 'angry_shout' : 'grin') : 'smug',
      });
    });

    mayor.update(globalTime, {
      pose: mode === 'chant' ? 'chant_pump' : (mode === 'dog_bark' ? 'point' : 'idle'),
      faceName: mode === 'chant' ? 'angry_shout' : 'smug',
    });

    // Blocky dog bark gag (500 TỪ -> 499 TỪ right on beat!)
    const barkNow = mode === 'dog_bark' && localTime > (st.barkAt ?? 1.4);
    barkBurst.visible = barkNow && localTime < (st.barkAt ?? 1.4) + 1.5;
    dog.root.position.y = barkNow && localTime < (st.barkAt ?? 1.4) + 0.35 ? Math.sin(((localTime - (st.barkAt ?? 1.4)) / 0.35) * Math.PI) * 0.35 : 0;
    dog.update(globalTime, { running: false, badgeText: barkNow ? '499 TỪ' : '500 TỪ' });

    // Saver crowd
    saverCrowd.forEach((npc, i) => {
      npc.update(globalTime + i * 0.21, { pose: 'idle', faceName: i % 2 === 0 ? 'worried' : 'neutral' });
    });

    // Hero Kiên staging by shot mode
    const pulseRed = Math.sin(globalTime * 7) > 0 ? '#E1335D' : '#ff7b96';
    if (mode === 'kien_intro') {
      kien.root.position.set(0.0, 0, 7.6);
      kien.root.rotation.y = 0;
      kien.update(globalTime, {
        pose: st.holdBoard ? 'hold_sign' : 'idle',
        faceName: st.face || 'worried',
        prop: st.holdBoard ? 'chalkboard_dam' : null,
        badge: { text: '03 TỪ', bg: '#181e2c', border: pulseRed, color: '#ff6485' },
      });
    } else if (mode === 'kien_run') {
      kien.root.position.set(0.6, 0, 6.2 - localTime * 2.2);
      kien.root.rotation.y = Math.PI;
      kien.update(globalTime, {
        pose: 'run_panic',
        faceName: 'sweat_shock',
        prop: 'chalkboard_dam',
        badge: { text: '03 TỪ', bg: '#181e2c', border: pulseRed, color: '#ff6485' },
      });
    } else {
      kien.root.position.set(1.65, 0, 4.4);
      kien.root.rotation.y = -0.22;
      kien.update(globalTime, {
        pose: 'idle',
        faceName: 'worried',
        prop: null,
        badge: { text: '03 TỪ', bg: '#181e2c', border: pulseRed, color: '#ff6485' },
      });
    }
  }

  return { scene, update, lightingCtx: {} };
}

// ============================================================================
// SET 2: hydroDam — Đập Thủy Điện Khổng Lồ (Crack, Water Jets, 5-Min Alarm)
// ============================================================================
function buildHydroDam() {
  const scene = new THREE.Scene();
  const { clouds } = setupSkyAndLights(scene, 'danger');

  // Canyon floor & river channel
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({ map: getGrassTex(14, 14), roughness: 0.9 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);

  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 90),
    new THREE.MeshStandardMaterial({ map: getWaterTex(3, 10), roughness: 0.25 })
  );
  river.rotation.x = -Math.PI / 2; river.position.set(0, 0.05, 22);
  scene.add(river);

  // Rocky canyon side cliffs flanking the dam
  const rockMat = new THREE.MeshStandardMaterial({ color: '#6b727d', roughness: 0.90 });
  for (const [x, y, z, sx, sy, sz] of [
    [-21, 10, -4, 14, 24, 18], [21, 10, -4, 14, 24, 18],
    [-26, 7, 12, 14, 16, 18], [26, 7, 12, 14, 16, 18],
  ]) {
    const cliff = new THREE.Mesh(new RoundedBoxGeometry(sx, sy, sz, 3, 1.2), rockMat);
    cliff.position.set(x, y, z); cliff.receiveShadow = true;
    scene.add(cliff);
  }

  // Towering Stepped Concrete Dam Wall
  const damMat = new THREE.MeshStandardMaterial({ map: getConcreteTex(6, 4), roughness: 0.82 });
  const damMain = new THREE.Mesh(new RoundedBoxGeometry(30, 18, 6.5, 3, 0.25), damMat);
  damMain.position.set(0, 9.0, -5.5); damMain.castShadow = true; damMain.receiveShadow = true;
  scene.add(damMain);

  // Buttress ribs on dam face
  for (const bx of [-10, -5, 5, 10]) {
    const rib = new THREE.Mesh(new RoundedBoxGeometry(1.5, 17, 1.6, 2, 0.12), damMat);
    rib.position.set(bx, 8.5, -2.0); rib.castShadow = true;
    scene.add(rib);
  }

  // Reservoir water behind crest
  const reservoir = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 55),
    new THREE.MeshStandardMaterial({ map: getWaterTex(6, 6), roughness: 0.2 })
  );
  reservoir.rotation.x = -Math.PI / 2; reservoir.position.set(0, 17.5, -34);
  scene.add(reservoir);

  // Continuous Connected Jagged Black Crack + Side Fracture Branches down the dam wall!
  const crackGroup = new THREE.Group();
  const crackMat = new THREE.MeshBasicMaterial({ color: '#0c1016' });
  const crackPts = [
    [0.15, 17.5], [-0.55, 14.8], [0.48, 12.1], [-0.42, 9.4], [0.32, 6.8], [-0.18, 4.1], [0.10, 1.8],
  ];
  const crackMeshes = [];
  for (let i = 0; i < crackPts.length - 1; i++) {
    const [x1, y1] = crackPts[i];
    const [x2, y2] = crackPts[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1) + 0.35;
    const ang = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2;
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.46, len, 0.26, 2, 0.04), crackMat);
    m.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, -2.18);
    m.rotation.z = ang;
    crackGroup.add(m);
    crackMeshes.push(m);
  }
  // Diagonal side fissure branches
  for (const [bx, by, len, ang] of [[-0.95, 13.6, 2.2, 0.72], [0.95, 10.8, 2.4, -0.68], [-0.85, 7.9, 1.9, 0.65]]) {
    const br = new THREE.Mesh(new RoundedBoxGeometry(0.24, len, 0.22, 2, 0.03), crackMat);
    br.position.set(bx, by, -2.18); br.rotation.z = ang;
    crackGroup.add(br);
    crackMeshes.push(br);
  }
  scene.add(crackGroup);

  // Pressurized Outward Water Spray Jets + White Foam Bursts pouring OUT & DOWN from the crack!
  const waterJetMat = new THREE.MeshStandardMaterial({ color: '#8ae8ff', emissive: '#38b6ff', emissiveIntensity: 0.22, transparent: true, opacity: 0.86, roughness: 0.18 });
  const foamMat = new THREE.MeshStandardMaterial({ color: '#eefaff', transparent: true, opacity: 0.90, roughness: 0.45 });
  const jets = [];
  for (let i = 0; i < 6; i++) {
    const jg = new THREE.Group();
    const px = crackPts[i + 1][0] * 0.7;
    const py = 5.4 + i * 2.05;
    jg.position.set(px, py, -2.12);
    // Outward pressurized spray stream arching out (+Z) and downward (-Y)
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.52, 3.6, 10), waterJetMat);
    stream.position.set(0, -0.95, 1.45);
    stream.rotation.x = -0.95;
    // White foamy burst puff right at the crack exit
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), foamMat);
    puff.scale.set(1.25, 0.85, 0.95);
    puff.position.set(0, 0, 0.25);
    // Cascading vertical splash ribbon falling below
    const fall = new THREE.Mesh(new RoundedBoxGeometry(0.55, 3.2, 0.18, 2, 0.08), waterJetMat);
    fall.position.set(0, -2.2, 0.28);
    jg.add(stream, puff, fall);
    scene.add(jg);
    jets.push(jg);
  }
  const overflowCurtain = new THREE.Mesh(
    new RoundedBoxGeometry(10.5, 17.5, 0.55, 2, 0.12),
    new THREE.MeshStandardMaterial({ color: '#7de3ff', transparent: true, opacity: 0.78, roughness: 0.2 })
  );
  overflowCurtain.position.set(0, 9.2, -1.75);
  overflowCurtain.visible = false;
  scene.add(overflowCurtain);

  // Steel Inspection Catwalk at y = 2.4, z = +1.8
  const steelMat = new THREE.MeshStandardMaterial({ color: '#45505e', roughness: 0.55, metalness: 0.45 });
  const catwalk = new THREE.Mesh(new RoundedBoxGeometry(14, 0.26, 2.6, 2, 0.04), steelMat);
  catwalk.position.set(0, 2.27, 1.8); catwalk.receiveShadow = true;
  scene.add(catwalk);
  const rail = new THREE.Mesh(new RoundedBoxGeometry(14, 0.12, 0.12, 2, 0.02), new THREE.MeshStandardMaterial({ color: '#f5b82e', roughness: 0.5 }));
  rail.position.set(0, 3.35, 3.0);
  scene.add(rail);
  for (const px of [-6, -2, 2, 6]) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.28, 2.4, 0.28, 2, 0.04), steelMat);
    leg.position.set(px, 1.15, 2.8); scene.add(leg);
    const post = new THREE.Mesh(new RoundedBoxGeometry(0.12, 1.1, 0.12, 2, 0.02), rail.material);
    post.position.set(px, 2.85, 3.0); scene.add(post);
  }

  // Industrial Pressure Warning Panel (left side of catwalk)
  const panelSign = makeCanvasSign(2.5, 1.45, 512, 300, (ctx, w, h) => {
    ctx.fillStyle = '#181016'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ff3648'; ctx.lineWidth = 14; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff4c5e'; ctx.font = '800 54px "BeVietnamPro", sans-serif';
    ctx.fillText('ÁP SUẤT: 99%', w / 2, h * 0.34);
    ctx.fillStyle = '#F8F30C'; ctx.font = '800 50px "BeVietnamPro", sans-serif';
    ctx.fillText('VỠ TRONG 5 PHÚT!', w / 2, h * 0.72, w - 36);
  }, { frameColor: '#2a303c', emissive: 0.32 });
  panelSign.group.position.set(-2.25, 3.75, 1.55);
  panelSign.group.rotation.y = 0.22;
  scene.add(panelSign.group);

  // Red beacon light on top of panel
  const beaconMat = new THREE.MeshStandardMaterial({ color: '#ff2838', emissive: '#ff1828', emissiveIntensity: 0.65, roughness: 0.3 });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.32, 12), beaconMat);
  beacon.position.set(-2.25, 4.72, 1.55);
  scene.add(beacon);

  // Hero Kiên on catwalk!
  const kien = buildKien('03 TỪ', '#E1335D', '#ff6485');
  kien.root.position.set(1.05, 2.4, 1.75);
  scene.add(kien.root);

  let lastPanelLabel = '5 PHÚT';
  function redrawPanel(timeLabel) {
    if (timeLabel === lastPanelLabel) return;
    lastPanelLabel = timeLabel;
    const ctx = panelSign.ctx;
    const w = 512, h = 300;
    ctx.fillStyle = '#181016'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ff3648'; ctx.lineWidth = 14; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff4c5e'; ctx.font = '800 54px "BeVietnamPro", sans-serif';
    ctx.fillText('NGUY HIỂM!!', w / 2, h * 0.34);
    ctx.fillStyle = '#F8F30C'; ctx.font = '800 52px "BeVietnamPro", sans-serif';
    ctx.fillText(`VỠ TRONG ${timeLabel}!`, w / 2, h * 0.72, w - 36);
    panelSign.tex.needsUpdate = true;
  }

  function update(localTime, _actorMap, _frameIndex, globalTime, shot) {
    const st = shot.state || {};
    const crackLevel = st.crackLevel ?? 0.7;
    const mode = st.mode || 'inspect';
    redrawPanel(st.timeLabel || '5 PHÚT');

    for (const cl of clouds) cl.mesh.position.x = cl.baseX + Math.sin(globalTime * 0.08 + cl.speed * 10) * 3.0;

    // Expand crack width dynamically
    const growth = clamp(crackLevel + localTime * 0.08, 0.2, 1.35);
    crackMeshes.forEach((m, i) => {
      m.scale.set(growth * (1.0 + i * 0.05), 1.0, 1.0);
    });

    // Pulse spraying water jets
    jets.forEach((j, i) => {
      const pulse = 0.75 + 0.35 * Math.sin(globalTime * 14 + i * 1.4);
      j.visible = crackLevel > 0.35;
      j.scale.set(pulse * growth * 0.85, pulse * growth, pulse * 0.85);
    });
    overflowCurtain.visible = !!st.overflow;
    if (overflowCurtain.visible) {
      overflowCurtain.scale.x = 0.85 + Math.sin(globalTime * 10) * 0.08;
    }

    beaconMat.emissiveIntensity = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(globalTime * 10));

    // Kiên animation on catwalk
    if (mode === 'draw_and_run') {
      const runU = clamp((localTime - 0.8) / 1.8, 0, 1);
      kien.root.position.set(lerp(0.8, 5.2, runU), 2.4, 1.75);
      kien.root.rotation.y = runU > 0.05 ? Math.PI * 0.5 : -0.35;
      kien.update(globalTime, {
        pose: runU > 0.05 ? 'run_panic' : 'hold_sign',
        faceName: 'sweat_shock',
        prop: 'chalkboard_dam',
      });
    } else if (mode === 'no_kien') {
      kien.root.visible = false;
    } else {
      kien.root.visible = true;
      kien.root.position.set(1.05, 2.4, 1.75);
      kien.root.rotation.y = st.faceDam ? Math.PI * 0.88 : -0.25;
      kien.update(globalTime, {
        pose: st.holdBoard ? 'hold_sign' : 'shocked_up',
        faceName: 'sweat_shock',
        prop: st.holdBoard ? 'chalkboard_dam' : null,
      });
    }
  }

  return { scene, update, lightingCtx: {} };
}

// ============================================================================
// SET 3: policeAlarm — Chốt Cảnh Sát & Trạm Còi Báo Động 4 Từ (Quiz #1)
// ============================================================================
function buildPoliceAlarm() {
  const scene = new THREE.Scene();
  const { clouds } = setupSkyAndLights(scene, 'day');

  // Courtyard asphalt + grass border
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({ map: getGrassTex(16, 16), roughness: 0.92 })
  );
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true;
  scene.add(grass);

  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshStandardMaterial({ map: getPlazaTex(6, 6), roughness: 0.84 })
  );
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.02; plaza.receiveShadow = true;
  scene.add(plaza);

  // Red & White Festival Police Barrier Gate behind actors
  const barrierMatR = new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.55 });
  const barrierMatW = new THREE.MeshStandardMaterial({ color: '#f4f6f9', roughness: 0.55 });
  for (let i = 0; i < 8; i++) {
    const seg = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.28, 0.16, 2, 0.03), i % 2 === 0 ? barrierMatR : barrierMatW);
    seg.position.set(-4.0 + i * 1.15, 1.05, -2.6); seg.castShadow = true;
    scene.add(seg);
  }
  for (const bx of [-4.4, 0, 4.4]) {
    const p = new THREE.Mesh(new RoundedBoxGeometry(0.28, 1.35, 0.28, 2, 0.04), new THREE.MeshStandardMaterial({ color: '#2b3242', roughness: 0.6 }));
    p.position.set(bx, 0.68, -2.6); p.castShadow = true;
    scene.add(p);
  }

  // Overhead Gate Banner "CHỐT AN NINH LỄ HỘI"
  for (const px of [-4.6, 4.6]) {
    const pole = new THREE.Mesh(new RoundedBoxGeometry(0.32, 5.2, 0.32, 2, 0.04), new THREE.MeshStandardMaterial({ color: '#2b3c5e', roughness: 0.6 }));
    pole.position.set(px, 2.6, -2.8); scene.add(pole);
  }
  const gateBanner = makeCanvasSign(8.6, 1.4, 960, 170, (ctx, w, h) => {
    ctx.fillStyle = '#1e335c'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffd838'; ctx.lineWidth = 12; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff'; ctx.font = '800 66px "BeVietnamPro", sans-serif';
    ctx.fillText('CHỐT AN NINH · LỄ HỘI ĐẤU GIÁ', w / 2, h / 2 + 2, w - 48);
  }, { frameColor: '#1b263c' });
  gateBanner.group.position.set(0, 4.65, -2.8);
  scene.add(gateBanner.group);

  // Distant Cracking Dam visible behind gate!
  const farDam = new THREE.Mesh(new RoundedBoxGeometry(24, 14, 4, 2, 0.2), new THREE.MeshStandardMaterial({ map: getConcreteTex(4, 2), roughness: 0.85 }));
  farDam.position.set(0, 6.5, -44);
  scene.add(farDam);
  const farCrack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 9.5, 0.4), new THREE.MeshBasicMaterial({ color: '#10141a' }));
  farCrack.position.set(0, 8.2, -41.8); farCrack.rotation.z = 0.14;
  scene.add(farCrack);

  for (const [tx, tz, sc, sd] of [[-9.5, -5, 1.15, 31], [9.5, -5, 1.2, 32], [-10, 4, 1.05, 33], [10.5, 4, 1.1, 34]]) {
    scene.add(makeBlobTree(tx, tz, sc, sd));
  }

  // ---- CHUNKY RED EMERGENCY ALARM KIOSK (Right side: x = +2.25, z = +0.1) ----
  const kiosk = new THREE.Group();
  const kBody = new THREE.Mesh(
    new RoundedBoxGeometry(2.1, 3.25, 1.05, 3, 0.12),
    new THREE.MeshStandardMaterial({ color: '#d92d3c', roughness: 0.52 })
  );
  kBody.position.y = 1.62; kBody.castShadow = true; kBody.receiveShadow = true;
  kiosk.add(kBody);

  const sirenMat = new THREE.MeshStandardMaterial({ color: '#ff3848', emissive: '#ff1e2e', emissiveIntensity: 0.55, roughness: 0.25 });
  const sirenDome = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), sirenMat);
  sirenDome.position.y = 3.40;
  kiosk.add(sirenDome);

  // Giant crystal-clear Vietnamese 4-Word Lock Screen!
  const lockScreen = makeCanvasSign(1.86, 1.82, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#121826'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ff4458'; ctx.lineWidth = 14; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Red header bar
    ctx.fillStyle = '#E1335D'; ctx.fillRect(18, 18, w - 36, 92);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 44px "BeVietnamPro", sans-serif';
    ctx.fillText('CÒI BÁO ĐỘNG', w / 2, 66);
    // Lock warning
    ctx.fillStyle = '#F8F30C'; ctx.font = '800 54px "BeVietnamPro", sans-serif';
    ctx.fillText('MẬT KHẨU:', w / 2, 200);
    ctx.fillStyle = '#ff4d63'; ctx.font = '800 96px "BeVietnamPro", sans-serif';
    ctx.fillText('4 TỪ', w / 2, 305);
    // Bottom error pill
    ctx.fillStyle = 'rgba(225,51,93,0.28)';
    ctx.fillRect(30, 392, w - 60, 82);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 36px "BeVietnamPro", sans-serif';
    ctx.fillText('KIÊN CHỈ CÒN: 03 TỪ', w / 2, 434);
  }, { frameColor: '#1c2230', emissive: 0.28 });
  lockScreen.group.position.set(0, 2.02, 0.52);
  kiosk.add(lockScreen.group);

  // Voice mic grille below screen
  const micGrille = new THREE.Mesh(
    new RoundedBoxGeometry(0.92, 0.44, 0.12, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#252c3a', roughness: 0.4, metalness: 0.5 })
  );
  micGrille.position.set(0, 0.72, 0.54);
  kiosk.add(micGrille);

  kiosk.position.set(2.35, 0, 0.1);
  kiosk.rotation.y = -0.26;
  scene.add(kiosk);

  // Flying / tossed chalkboard prop (independent mesh for guard toss animation!)
  const tossedBoard = makeCanvasSign(0.84, 0.60, 512, 360, (ctx, w, h) => {
    ctx.fillStyle = '#1f2e28'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ff6860'; ctx.lineWidth = 12;
    ctx.strokeRect(42, 72, 175, 220);
    ctx.beginPath(); ctx.moveTo(128, 72); ctx.lineTo(108, 165); ctx.lineTo(154, 225); ctx.lineTo(122, 292); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 58px "BeVietnamPro", sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('VỠ ĐẬP!!', 350, 190);
  }, { frameColor: '#7a5230', depth: 0.06 }).group;
  tossedBoard.visible = false;
  scene.add(tossedBoard);

  // ---- ACTORS ----
  const police = buildPolice();
  police.root.position.set(-1.65, 0, 0.15);
  police.root.rotation.y = 0.28;
  scene.add(police.root);

  const kien = buildKien('03 TỪ', '#E1335D', '#ff6485');
  kien.root.position.set(-0.25, 0, 1.35);
  scene.add(kien.root);

  function update(localTime, _actorMap, _frameIndex, globalTime, shot) {
    const st = shot.state || {};
    const mode = st.mode || 'toss_board';

    for (const cl of clouds) cl.mesh.position.x = cl.baseX + Math.sin(globalTime * 0.08 + cl.speed * 10) * 3.0;
    sirenMat.emissiveIntensity = 0.28 + 0.58 * (0.5 + 0.5 * Math.sin(globalTime * 9));

    if (mode === 'toss_board') {
      const u = clamp(localTime / 1.4, 0, 1);
      police.root.position.set(-1.55, 0, 0.15);
      police.root.rotation.y = 0.42;
      police.update(globalTime, { pose: 'push_away', faceName: 'smug' });

      kien.root.position.set(-0.25, 0, 1.25);
      kien.root.rotation.y = -0.52;
      kien.update(globalTime, {
        pose: u < 0.28 ? 'hold_sign' : 'shocked_up',
        faceName: 'sweat_shock',
        prop: u < 0.28 ? 'chalkboard_dam' : null,
      });

      tossedBoard.visible = u >= 0.28;
      if (tossedBoard.visible) {
        const fu = clamp((u - 0.28) / 0.72, 0, 1);
        tossedBoard.position.set(lerp(-0.4, -4.4, fu), lerp(1.5, 0.12, fu) + Math.sin(fu * Math.PI) * 1.45, lerp(1.0, 2.2, fu));
        tossedBoard.rotation.set(fu * 3.8, fu * 2.4, fu * 4.5);
      }
    } else if (mode === 'alarm_quiz') {
      tossedBoard.visible = true;
      tossedBoard.position.set(-3.8, 0.10, 2.2);
      tossedBoard.rotation.set(-Math.PI / 2, 0.4, 0.3);

      police.root.position.set(-2.35, 0, -0.3);
      police.root.rotation.y = 0.3;
      police.update(globalTime, { pose: 'idle', faceName: 'smug' });

      kien.root.position.set(0.15, 0, 1.55);
      kien.root.rotation.y = 0.28;
      const pulse = Math.sin(globalTime * 8) > 0 ? '#E1335D' : '#F8F30C';
      kien.update(globalTime, {
        pose: 'idle',
        faceName: 'sweat_shock',
        prop: null,
        badge: { text: '03 TỪ', bg: '#181e2c', border: pulse, color: '#ff6485' },
      });
    } else {
      // Kiên rushing toward alarm
      tossedBoard.visible = false;
      police.update(globalTime, { pose: 'push_away', faceName: 'angry_shout' });
      const runU = clamp(localTime / 1.5, 0, 1);
      kien.root.position.set(lerp(-0.4, 1.05, runU), 0, lerp(1.2, 1.85, runU));
      kien.root.rotation.y = 0.85;
      kien.update(globalTime, { pose: runU < 0.85 ? 'run_panic' : 'shocked_up', faceName: 'sweat_shock', prop: null });
    }
  }

  return { scene, update, lightingCtx: {} };
}

// ============================================================================
// SET 4: auctionStage — Quảng Trường Đấu Giá, Vệ Sĩ, Micro, Quiz #2, "VÀNG! TRÊN! ĐỒI!"
// ============================================================================
function buildAuctionStage() {
  const scene = new THREE.Scene();
  const { clouds } = setupSkyAndLights(scene, 'day');

  // Plaza floor & surrounding green valley hills
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ map: getGrassTex(18, 18), roughness: 0.92 })
  );
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true;
  scene.add(grass);

  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshStandardMaterial({ map: getPlazaTex(10, 10), roughness: 0.82 })
  );
  plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.02, 3); plaza.receiveShadow = true;
  scene.add(plaza);

  // Towering Cracking Hydroelectric Dam looming behind the stage!
  const damBack = new THREE.Mesh(
    new RoundedBoxGeometry(36, 20, 6, 3, 0.25),
    new THREE.MeshStandardMaterial({ map: getConcreteTex(6, 3), roughness: 0.84 })
  );
  damBack.position.set(0, 9.5, -36);
  scene.add(damBack);

  const hillMat = new THREE.MeshStandardMaterial({ color: '#4da844', roughness: 0.90 });
  for (const [hx, hy, hz, rx, ry, rz] of [[-26, -2, -32, 18, 16, 16], [26, -2, -32, 18, 16, 16]]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), hillMat);
    h.scale.set(rx, ry, rz); h.position.set(hx, hy, hz);
    scene.add(h);
  }
  const backCrack = new THREE.Mesh(new THREE.BoxGeometry(1.15, 13.5, 0.5), new THREE.MeshBasicMaterial({ color: '#0d131a' }));
  backCrack.position.set(0.4, 11.2, -32.8); backCrack.rotation.z = 0.12;
  scene.add(backCrack);
  const backSpill = new THREE.Mesh(
    new RoundedBoxGeometry(6.8, 15, 0.8, 2, 0.2),
    new THREE.MeshStandardMaterial({ color: '#78e2ff', transparent: true, opacity: 0.80, roughness: 0.2 })
  );
  backSpill.position.set(0.4, 10.5, -32.4);
  backSpill.visible = false;
  scene.add(backSpill);

  // ---- GRAND CENTRAL AUCTION STAGE (y = 0..1.65, z = -4.5) ----
  const stageMat = new THREE.MeshStandardMaterial({ color: '#222b3e', roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f2b824', roughness: 0.34, metalness: 0.55 });
  const stageDeck = new THREE.Mesh(new RoundedBoxGeometry(10.4, 1.65, 5.4, 3, 0.08), stageMat);
  stageDeck.position.set(0, 0.825, -4.5); stageDeck.castShadow = true; stageDeck.receiveShadow = true;
  scene.add(stageDeck);

  const goldTrim = new THREE.Mesh(new RoundedBoxGeometry(10.6, 0.20, 5.6, 2, 0.04), goldMat);
  goldTrim.position.set(0, 1.60, -4.5);
  scene.add(goldTrim);

  // Right-side stairs up to stage (where guards block!)
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.33, 0.55, 2, 0.03), stageMat);
    step.position.set(5.95, 0.165 + s * 0.33, -2.2 - s * 0.52);
    step.receiveShadow = true;
    scene.add(step);
  }

  // Giant LED Jumbotron Screen behind stage!
  const jumbo = makeCanvasSign(9.2, 3.6, 1024, 400, (ctx, w, h) => {
    ctx.fillStyle = '#181e30'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffd838'; ctx.lineWidth = 16; ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd838'; ctx.font = '800 94px "BeVietnamPro", sans-serif';
    ctx.fillText('ĐẤU GIÁ TỪ NGỮ', w / 2, h * 0.38, w - 60);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 58px "BeVietnamPro", sans-serif';
    ctx.fillText('1 TỪ = 100 TRIỆU ĐỒNG', w / 2, h * 0.74, w - 60);
  }, { frameColor: '#f2b824', emissive: 0.25 });
  jumbo.group.position.set(0, 4.45, -6.9);
  scene.add(jumbo.group);

  let lastJumboMode = 'auction';
  function setJumboMode(m) {
    if (m === lastJumboMode) return;
    lastJumboMode = m;
    const ctx = jumbo.ctx, w = 1024, h = 400;
    if (m === 'gold_hype') {
      ctx.fillStyle = '#2d1c08'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#F8F30C'; ctx.lineWidth = 18; ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#F8F30C'; ctx.font = '800 112px "BeVietnamPro", sans-serif';
      ctx.fillText('VÀNG! TRÊN! ĐỒI!', w / 2, h * 0.44, w - 48);
      ctx.fillStyle = '#4CD964'; ctx.font = '800 54px "BeVietnamPro", sans-serif';
      ctx.fillText('$$$ CHẠY NGAY LÊN ĐỈNH ĐỒI $$$', w / 2, h * 0.78, w - 60);
    } else if (m === 'silence') {
      ctx.fillStyle = '#141a28'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#E1335D'; ctx.lineWidth = 16; ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff'; ctx.font = '800 84px "BeVietnamPro", sans-serif';
      ctx.fillText('LỄ HỘI ĐẤU GIÁ', w / 2, h * 0.40, w - 60);
      ctx.fillStyle = '#ff5468'; ctx.font = '800 58px "BeVietnamPro", sans-serif';
      ctx.fillText('CÒN 90 GIÂY TRƯỚC KHI VỠ ĐẬP!', w / 2, h * 0.74, w - 60);
    } else {
      ctx.fillStyle = '#181e30'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffd838'; ctx.lineWidth = 16; ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd838'; ctx.font = '800 94px "BeVietnamPro", sans-serif';
      ctx.fillText('ĐẤU GIÁ TỪ NGỮ', w / 2, h * 0.38, w - 60);
      ctx.fillStyle = '#ffffff'; ctx.font = '800 58px "BeVietnamPro", sans-serif';
      ctx.fillText('1 TỪ = 100 TRIỆU ĐỒNG', w / 2, h * 0.74, w - 60);
    }
    jumbo.tex.needsUpdate = true;
  }

  // ---- HERO CENTRAL MICROPHONE STAND (0, 1.65, -2.2) ----
  const micGroup = new THREE.Group();
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#d8e0eb', roughness: 0.22, metalness: 0.85 });
  const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 16), new THREE.MeshStandardMaterial({ color: '#1b1f2a', roughness: 0.5 }));
  micBase.position.y = 0.04;
  const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.38, 10), chromeMat);
  micPole.position.y = 0.72;
  const micHead = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.24, 0.16, 3, 0.06), chromeMat);
  micHead.position.set(0, 1.44, 0.04); micHead.rotation.x = 0.28;
  micGroup.add(micBase, micPole, micHead);
  micGroup.position.set(0, 1.65, -2.25);
  scene.add(micGroup);

  // Expanding golden sound-wave rings around mic for "VÀNG! TRÊN! ĐỒI!"
  const waveRings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.48, 28),
      new THREE.MeshBasicMaterial({ color: '#F8F30C', side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
    );
    r.position.set(0, 3.08, -2.12);
    scene.add(r);
    waveRings.push(r);
  }

  // Decoy Chalkboard ("GIẢM 99%") that Kiên tosses past the two yellow guards!
  const decoyBoard = makeCanvasSign(0.95, 0.66, 512, 360, (ctx, w, h) => {
    ctx.fillStyle = '#1f2e28'; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd838'; ctx.font = '800 90px "BeVietnamPro", sans-serif';
    ctx.fillText('GIẢM 99%', w / 2, 130);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 48px "BeVietnamPro", sans-serif';
    ctx.fillText('BÁN TỪ GIÁ RẺ!', w / 2, 245);
  }, { frameColor: '#7a5230', depth: 0.06 }).group;
  decoyBoard.visible = false;
  scene.add(decoyBoard);

  // ---- TWO GREEDY YELLOW-VEST STAGE GUARDS ----
  const guard1 = buildRichNpc('guard_1', 0);
  guard1.setWordBadge({ text: '4.500 TỪ', bg: '#2c2210', border: '#ffd838', color: '#ffd838' });
  const guard2 = buildRichNpc('guard_2', 2);
  guard2.setWordBadge({ text: '3.800 TỪ', bg: '#2c2210', border: '#ffd838', color: '#ffd838' });
  scene.add(guard1.root, guard2.root);

  // ---- DENSE FESTIVAL CROWD (keep x > +3.6 clear as the VIP Stage Stairs corridor!) ----
  const crowd = [];
  const rand = mulberry32(8842);
  for (let row = 0; row < 4; row++) {
    for (let col = -4; col <= 2; col++) {
      if (row === 0 && (col === -1 || col === 0 || col === 1)) continue; // Leave front center clear for Mayor/Baker/Dog
      const idx = row * 7 + (col + 4);
      const isRich = idx % 3 !== 2;
      const npc = isRich ? buildRichNpc(`c_${idx}`, idx) : buildSaverNpc(`c_${idx}`, idx);
      const bx = col * 1.65 + (rand() - 0.5) * 0.35;
      const bz = 1.6 + row * 2.15 + (rand() - 0.5) * 0.35;
      npc.root.position.set(bx, 0, bz);
      npc.root.rotation.y = Math.PI + (rand() - 0.5) * 0.3;
      scene.add(npc.root);
      crowd.push({ npc, bx, bz, idx });
    }
  }
  const mayor = buildMayor();
  mayor.root.position.set(-1.55, 0, 1.85); mayor.root.rotation.y = Math.PI - 0.25;
  scene.add(mayor.root);
  const baker = buildBaker();
  baker.root.position.set(1.55, 0, 1.95); baker.root.rotation.y = Math.PI + 0.25;
  scene.add(baker.root);
  const dog = makeBlockyDog({ badge: { text: '499 TỪ', bg: '#2c2210', border: '#ffd838', color: '#ffd838' } });
  dog.root.position.set(0.0, 0, 2.25); dog.root.rotation.y = Math.PI;
  scene.add(dog.root);

  // Hero Kiên
  const kien = buildKien('03 TỪ', '#E1335D', '#ff6485');
  scene.add(kien.root);

  function update(localTime, _actorMap, _frameIndex, globalTime, shot) {
    const st = shot.state || {};
    const mode = st.mode || 'crowd_chant';
    const crowdMode = st.crowdMode || 'chant';
    setJumboMode(st.jumboMode || 'auction');

    for (const cl of clouds) cl.mesh.position.x = cl.baseX + Math.sin(globalTime * 0.08 + cl.speed * 10) * 3.0;
    backSpill.visible = !!st.damOverflow;

    // Crowd faces & poses
    crowd.forEach(({ npc, bx, bz, idx }) => {
      npc.root.position.set(bx, 0, bz);
      if (crowdMode === 'chant') {
        npc.root.rotation.y = Math.PI + Math.sin(idx) * 0.2;
        npc.update(globalTime + idx * 0.13, { pose: 'chant_pump', faceName: idx % 2 === 0 ? 'angry_shout' : 'grin' });
      } else if (crowdMode === 'silence') {
        npc.root.rotation.y = Math.PI;
        npc.update(globalTime + idx * 0.11, { pose: 'idle', faceName: 'o_mouth' });
      } else if (crowdMode === 'laugh') {
        npc.root.rotation.y = Math.PI;
        npc.update(globalTime + idx * 0.15, { pose: 'point', faceName: 'smug' });
      } else if (crowdMode === 'money_eyes') {
        npc.root.rotation.y = Math.PI;
        npc.update(globalTime + idx * 0.11, { pose: 'shocked_up', faceName: 'money_eyes' });
      }
    });

    const heroCrowdFace = crowdMode === 'money_eyes' ? 'money_eyes' : (crowdMode === 'silence' ? 'o_mouth' : (crowdMode === 'laugh' ? 'smug' : 'grin'));
    const heroCrowdPose = crowdMode === 'money_eyes' ? 'shocked_up' : (crowdMode === 'chant' ? 'chant_pump' : 'idle');
    mayor.update(globalTime, { pose: heroCrowdPose, faceName: heroCrowdFace });
    baker.update(globalTime, { pose: heroCrowdPose, faceName: heroCrowdFace });
    dog.update(globalTime, { running: crowdMode === 'money_eyes', badgeText: '499 TỪ' });

    // Guards & Kiên choreography
    decoyBoard.visible = false;
    waveRings.forEach(r => { r.material.opacity = 0; });

    if (mode === 'guards_block') {
      guard1.root.position.set(5.35, 0, -0.7); guard1.root.rotation.y = 0.22;
      guard2.root.position.set(6.55, 0, -0.7); guard2.root.rotation.y = -0.22;
      guard1.update(globalTime, { pose: 'push_away', faceName: 'stern' });
      guard2.update(globalTime, { pose: 'push_away', faceName: 'smug' });

      kien.root.position.set(5.85, 0, 1.55); kien.root.rotation.y = Math.PI;
      kien.update(globalTime, { pose: 'hold_sign', faceName: 'smug', prop: 'chalkboard_99' });
    } else if (mode === 'decoy_chase') {
      const u = clamp(localTime / 2.2, 0, 1);
      // Board flies off to x = +10.2!
      decoyBoard.visible = true;
      decoyBoard.position.set(lerp(6.2, 10.6, easeOutCubic(u)), 0.35 + Math.sin(clamp(u * 1.4, 0, 1) * Math.PI) * 1.8, lerp(1.0, 0.8, u));
      decoyBoard.rotation.set(0, -0.4, u * 0.4);

      // Both greedy guards sprint right after it (visible in frame while Kiên climbs stairs!)
      const gu = clamp((localTime - 0.15) / 2.8, 0, 1);
      guard1.root.position.set(lerp(5.55, 9.2, gu), 0, lerp(-0.5, 0.5, gu));
      guard1.root.rotation.y = Math.PI * 0.45;
      guard2.root.position.set(lerp(6.65, 9.8, gu), 0, lerp(-0.5, 1.0, gu));
      guard2.root.rotation.y = Math.PI * 0.45;
      guard1.update(globalTime, { pose: 'run_panic', faceName: 'money_eyes' });
      guard2.update(globalTime, { pose: 'run_panic', faceName: 'money_eyes' });

      // Kiên vaults cleanly up the stairs onto the stage!
      const ku = clamp((localTime - 0.2) / 2.8, 0, 1);
      kien.root.position.set(lerp(5.85, 2.2, ku), lerp(0, 1.65, clamp(ku * 1.2, 0, 1)), lerp(1.2, -2.5, ku));
      kien.root.rotation.y = -Math.PI * 0.45;
      kien.update(globalTime, { pose: 'run_panic', faceName: 'grin', prop: null });
    } else {
      // Kiên standing heroically at the Central Microphone!
      guard1.root.position.set(9.8, 0, 0.8); guard1.root.rotation.y = -Math.PI * 0.6;
      guard2.root.position.set(10.6, 0, 1.4); guard2.root.rotation.y = -Math.PI * 0.6;
      guard1.update(globalTime, { pose: 'shocked_up', faceName: 'shocked' });
      guard2.update(globalTime, { pose: 'shocked_up', faceName: 'shocked' });

      kien.root.position.set(0, 1.65, -2.85);
      kien.root.rotation.y = 0;

      // Dynamic word badge countdown!
      let badgeSpec = { text: '03 TỪ', bg: '#181e2c', border: '#E1335D', color: '#ff6485' };
      if (st.badgeSequence === 'countdown_3_to_0') {
        const idx = Math.floor(clamp(localTime / (st.stepSec || 0.72), 0, 3.99));
        if (idx === 0) badgeSpec = { text: '03 TỪ', bg: '#181e2c', border: '#E1335D', color: '#ff6485' };
        else if (idx === 1) badgeSpec = { text: '02 TỪ', bg: '#181e2c', border: '#ff7034', color: '#ffb040' };
        else if (idx === 2) badgeSpec = { text: '01 TỪ', bg: '#261018', border: '#ff1f3d', color: '#F8F30C' };
        else badgeSpec = { text: '00 TỪ', bg: '#2c3038', border: '#6c7280', color: '#9aa2b0' };

        // Animate golden sound-wave pulses on words 1, 2, 3!
        waveRings.forEach((r, ri) => {
          const wt = localTime - ri * (st.stepSec || 0.72);
          if (wt > 0 && wt < 0.9) {
            const p = wt / 0.9;
            r.scale.setScalar(1.0 + p * 7.5);
            r.material.opacity = (1 - p) * 0.85;
          }
        });
      } else if (st.badgeText === '00 TỪ') {
        badgeSpec = { text: '00 TỪ', bg: '#2c3038', border: '#6c7280', color: '#9aa2b0' };
      } else {
        const flash = Math.sin(globalTime * 7) > 0 ? '#E1335D' : '#F8F30C';
        badgeSpec = { text: st.badgeText || '03 TỪ', bg: '#181e2c', border: flash, color: '#ff6485' };
      }

      kien.update(globalTime, {
        pose: st.kienPose || 'mic_speak',
        faceName: st.kienFace || 'stern',
        prop: null,
        badge: badgeSpec,
      });
    }
  }

  return { scene, update, lightingCtx: {} };
}

// ============================================================================
// SET 5: hilltopFlood — Đỉnh Đồi Cao, Cuộc Chạy Đua Roll-Call & Vỡ Đập Đại Hồng Thủy
// ============================================================================
function buildHilltopFlood() {
  const scene = new THREE.Scene();
  const { clouds } = setupSkyAndLights(scene, 'danger');

  // Valley floor (y = 0)
  const valleyFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ map: getGrassTex(18, 18), roughness: 0.92 })
  );
  valleyFloor.rotation.x = -Math.PI / 2; valleyFloor.receiveShadow = true;
  scene.add(valleyFloor);

  // Sloping green hillside ramp sloping smoothly UP from valley (z = -3.5, y = 0) to hilltop (z = +9.5, y = 6.2)!
  const hillMat = new THREE.MeshStandardMaterial({ map: getGrassTex(8, 8), roughness: 0.90 });
  const rampSlopeAngle = -Math.atan2(6.2, 13.0); // Negative X rotation raises +Z end!
  const ramp = new THREE.Mesh(new RoundedBoxGeometry(30, 1.4, 15.2, 3, 0.3), hillMat);
  ramp.position.set(0, 2.45, 3.0);
  ramp.rotation.x = rampSlopeAngle;
  ramp.receiveShadow = true;
  scene.add(ramp);

  const plateau = new THREE.Mesh(new RoundedBoxGeometry(34, 6.4, 18, 3, 0.4), hillMat);
  plateau.position.set(0, 3.0, 18.0);
  plateau.receiveShadow = true;
  scene.add(plateau);

  // Wooden hilltop lookout fence along the plateau ridge (z = +9.6, y = 6.2)
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8a5d34', roughness: 0.82 });
  for (let fx = -11; fx <= 11; fx += 2.2) {
    const post = new THREE.Mesh(new RoundedBoxGeometry(0.18, 1.15, 0.18, 2, 0.03), woodMat);
    post.position.set(fx, 6.72, 9.6); scene.add(post);
  }
  const railTop = new THREE.Mesh(new RoundedBoxGeometry(22.4, 0.12, 0.12, 2, 0.02), woodMat);
  railTop.position.set(0, 7.12, 9.6); scene.add(railTop);

  // Miniature/Mid-scale Valley Town & Auction Stage below (y = 0, z = -26..-8)
  const valRoad = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 26), new THREE.MeshStandardMaterial({ map: getAsphaltTex(1, 5), roughness: 0.85 }));
  valRoad.rotation.x = -Math.PI / 2; valRoad.position.set(0, 0.04, -18);
  scene.add(valRoad);

  const miniStage = new THREE.Mesh(new RoundedBoxGeometry(8.0, 1.6, 4.0, 2, 0.08), new THREE.MeshStandardMaterial({ color: '#222b3e', roughness: 0.65 }));
  miniStage.position.set(0, 0.8, -16);
  const miniArch = new THREE.Mesh(new RoundedBoxGeometry(7.6, 3.2, 0.5, 2, 0.08), new THREE.MeshStandardMaterial({ color: '#f2b824', roughness: 0.4 }));
  miniArch.position.set(0, 3.2, -17.6);
  scene.add(miniStage, miniArch);

  for (const [hx, hz, col] of [[-8.5, -14, '#E8922D'], [8.5, -14, '#1D79D9'], [-9.2, -22, '#e05363'], [9.2, -22, '#f0a52b']]) {
    const house = new THREE.Mesh(new RoundedBoxGeometry(4.2, 3.4, 3.6, 2, 0.1), new THREE.MeshStandardMaterial({ color: '#f4ecd8', roughness: 0.8 }));
    house.position.set(hx, 1.7, hz);
    const roof = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.55, 4.0, 2, 0.08), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }));
    roof.position.set(hx, 3.6, hz);
    scene.add(house, roof);
  }

  // ---- SHATTERABLE HYDROELECTRIC DAM AT VALLEY END (z = -34) ----
  const damMat = new THREE.MeshStandardMaterial({ map: getConcreteTex(5, 3), roughness: 0.84 });
  const damL = new THREE.Mesh(new RoundedBoxGeometry(14, 16, 5, 2, 0.2), damMat);
  damL.position.set(-14, 8, -34);
  const damR = new THREE.Mesh(new RoundedBoxGeometry(14, 16, 5, 2, 0.2), damMat);
  damR.position.set(14, 8, -34);
  scene.add(damL, damR);

  // Shattering center dam chunks!
  const damChunks = [];
  for (let i = 0; i < 12; i++) {
    const ch = new THREE.Mesh(new RoundedBoxGeometry(3.6, 3.8, 3.2, 2, 0.15), damMat);
    const bx = -5.4 + (i % 4) * 3.6;
    const by = 2.2 + Math.floor(i / 4) * 4.2;
    ch.position.set(bx, by, -34);
    scene.add(ch);
    damChunks.push({ mesh: ch, bx, by, vx: (bx * 0.45), vy: 3.5 + (i % 3) * 2.2, vz: 10 + (i % 4) * 4.5, rx: (i % 2 ? 1 : -1) * 2.6 });
  }

  // ---- MASSIVE ANIMATED FLOOD WAVE + CURLING FOAM PLUMES + FLOODED VALLEY SEA ----
  const floodWave = new THREE.Group();
  const waveBody = new THREE.Mesh(
    new RoundedBoxGeometry(44, 7.6, 14, 4, 2.2),
    new THREE.MeshStandardMaterial({ map: getWaterTex(6, 3), color: '#2cb8e6', emissive: '#0e4c6b', emissiveIntensity: 0.16, roughness: 0.22 })
  );
  waveBody.position.set(0, 3.6, 0);
  const foamRoll = new THREE.Mesh(
    new RoundedBoxGeometry(45, 2.6, 4.4, 3, 1.15),
    new THREE.MeshStandardMaterial({ color: '#eafaff', roughness: 0.50 })
  );
  foamRoll.position.set(0, 7.1, 5.8);
  floodWave.add(waveBody, foamRoll);
  // Dramatic crest foam plumes along wave front!
  for (let p = -5; p <= 5; p++) {
    const pl = new THREE.Mesh(new THREE.SphereGeometry(1.4 + (Math.abs(p) % 2) * 0.5, 10, 8), foamRoll.material);
    pl.position.set(p * 3.8, 7.8 + (p % 2) * 0.7, 6.4);
    floodWave.add(pl);
  }
  floodWave.position.set(0, 0, -40);
  floodWave.visible = false;
  scene.add(floodWave);

  const foamCrest = new THREE.Mesh(
    new RoundedBoxGeometry(22, 6.5, 5.5, 3, 1.6),
    new THREE.MeshStandardMaterial({ color: '#dff8ff', transparent: true, opacity: 0.88, roughness: 0.45 })
  );
  foamCrest.position.set(0, 8.2, -31);
  foamCrest.visible = false;
  scene.add(foamCrest);

  const valleySea = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 56),
    new THREE.MeshStandardMaterial({ map: getWaterTex(10, 8), color: '#2ca9d6', roughness: 0.22 })
  );
  valleySea.rotation.x = -Math.PI / 2;
  valleySea.position.set(0, 0.01, -22);
  valleySea.visible = false;
  scene.add(valleySea);

  // Tipped baker bread cart for funny Roll Call beat!
  const cartGroup = new THREE.Group();
  const cartBox = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.9, 0.95, 2, 0.06), woodMat);
  cartBox.position.y = 0.55;
  const baguetteMat = new THREE.MeshStandardMaterial({ color: '#e6a84c', roughness: 0.72 });
  for (let b = 0; b < 4; b++) {
    const bag = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.16, 0.65, 2, 0.06), baguetteMat);
    bag.position.set(-0.4 + b * 0.26, 1.08, 0); bag.rotation.y = b * 0.3;
    cartGroup.add(bag);
  }
  cartGroup.add(cartBox);
  cartGroup.position.set(-2.4, 3.6, 4.4);
  cartGroup.rotation.z = 0.55;
  scene.add(cartGroup);

  // ---- ROLL CALL HEROES & STAMPEDE CROWD ----
  const mayor = buildMayor();
  const baker = buildBaker();
  const dog = makeBlockyDog({ badge: { text: '499 TỪ', bg: '#2c2210', border: '#ffd838', color: '#ffd838' } });
  const kien = buildKien('00 TỪ', '#6c7280', '#9aa2b0');
  scene.add(mayor.root, baker.root, dog.root, kien.root);

  const runners = [];
  const rand = mulberry32(3199);
  for (let i = 0; i < 20; i++) {
    const npc = i % 3 !== 2 ? buildRichNpc(`r_${i}`, i) : buildSaverNpc(`r_${i}`, i);
    scene.add(npc.root);
    runners.push({ npc, laneX: (rand() - 0.5) * 14, offset: rand() * 5.0, idx: i });
  }

  function rampY(z) {
    if (z <= -3.5) return 0;
    if (z >= 9.5) return 6.2;
    return ((z + 3.5) / 13.0) * 6.2;
  }

  function update(localTime, _actorMap, _frameIndex, globalTime, shot) {
    const st = shot.state || {};
    const mode = st.mode || 'stampede_mayor';

    for (const cl of clouds) cl.mesh.position.x = cl.baseX + Math.sin(globalTime * 0.08 + cl.speed * 10) * 3.0;

    const isFlood = mode === 'dam_burst' || mode === 'valley_flooded';
    if (!isFlood) {
      // Intact dam behind them while everyone sprints uphill!
      damChunks.forEach(c => { c.mesh.position.set(c.bx, c.by, -34); c.mesh.rotation.set(0, 0, 0); });
      floodWave.visible = false; foamCrest.visible = false; valleySea.visible = false;
      kien.root.visible = false;

      const sprintZ = lerp(1.5, 8.8, clamp(localTime / 2.2, 0, 1));
      if (mode === 'stampede_mayor') {
        mayor.root.position.set(0, rampY(sprintZ), sprintZ);
        mayor.root.rotation.y = 0;
        mayor.update(globalTime, { pose: 'run_panic', faceName: 'money_eyes' });
        baker.root.position.set(-2.5, rampY(sprintZ - 2.4), sprintZ - 2.4);
        baker.update(globalTime, { pose: 'run_panic', faceName: 'money_eyes' });
        dog.root.position.set(2.4, rampY(sprintZ - 3.2), sprintZ - 3.2);
        dog.update(globalTime, { running: true, badgeText: '499 TỪ' });
      } else if (mode === 'stampede_baker') {
        baker.root.position.set(0, rampY(sprintZ), sprintZ);
        baker.root.rotation.y = 0;
        baker.update(globalTime, { pose: 'run_panic', faceName: 'money_eyes' });
        mayor.root.position.set(2.6, rampY(sprintZ + 2.2), sprintZ + 2.2);
        mayor.update(globalTime, { pose: 'run_panic', faceName: 'money_eyes' });
        dog.root.position.set(-2.4, rampY(sprintZ - 1.5), sprintZ - 1.5);
        dog.update(globalTime, { running: true, badgeText: '499 TỪ' });
      } else {
        // stampede_dog — blocky dog zooming past everyone!
        dog.root.position.set(0, rampY(sprintZ + 0.5), sprintZ + 0.5);
        dog.root.rotation.y = 0;
        dog.update(globalTime, { running: true, badgeText: '499 TỪ' });
        mayor.root.position.set(-2.8, rampY(sprintZ - 1.2), sprintZ - 1.2);
        mayor.update(globalTime, { pose: 'run_panic', faceName: 'money_eyes' });
        baker.root.position.set(2.8, rampY(sprintZ - 1.8), sprintZ - 1.8);
        baker.update(globalTime, { pose: 'run_panic', faceName: 'money_eyes' });
      }

      runners.forEach(({ npc, laneX, offset, idx }) => {
        const rz = -3.0 + ((localTime * 4.5 + offset * 2.2) % 12.5);
        npc.root.position.set(laneX, rampY(rz), rz);
        npc.root.rotation.y = 0;
        npc.update(globalTime + idx * 0.14, { pose: 'run_panic', faceName: 'money_eyes' });
      });
    } else {
      // DAM BURST & MASSIVE FLOOD!
      const prog = mode === 'valley_flooded' ? 1.0 : clamp(localTime / (st.burstDur || 2.8), 0, 1);
      damChunks.forEach(c => {
        c.mesh.position.set(c.bx + c.vx * prog * 1.4, Math.max(0.5, c.by + c.vy * prog - 9.8 * prog * prog), -34 + c.vz * prog * 1.8);
        c.mesh.rotation.set(c.rx * prog, c.rx * prog * 0.7, c.rx * prog * 0.5);
      });

      floodWave.visible = prog < 0.96;
      foamCrest.visible = prog < 0.72;
      const waveZ = lerp(-33, -6, easeOutCubic(prog));
      floodWave.position.set(0, lerp(0.8, 0.0, prog), waveZ);
      foamCrest.position.set(0, lerp(8.5, 12.0, prog), -31 + prog * 4.5);
      foamCrest.scale.setScalar(0.85 + Math.sin(prog * Math.PI) * 0.55);

      valleySea.visible = prog > 0.12;
      valleySea.position.y = lerp(0.5, 4.2, easeOutCubic(prog));

      // Everyone safe up on the hilltop plateau watching the flooded valley in awe!
      kien.root.visible = true;
      kien.root.position.set(0, 6.2, 11.4);
      kien.root.rotation.y = Math.PI;
      kien.update(globalTime, { pose: 'idle', faceName: 'worried', badge: { text: '00 TỪ', bg: '#2c3038', border: '#6c7280', color: '#9aa2b0' } });

      mayor.root.position.set(-2.2, 6.2, 11.6); mayor.root.rotation.y = Math.PI;
      mayor.update(globalTime, { pose: 'shocked_up', faceName: 'shocked' });
      baker.root.position.set(2.2, 6.2, 11.6); baker.root.rotation.y = Math.PI;
      baker.update(globalTime, { pose: 'shocked_up', faceName: 'shocked' });
      dog.root.position.set(1.1, 6.2, 11.8); dog.root.rotation.y = Math.PI;
      dog.update(globalTime, { running: false, badgeText: '499 TỪ' });

      runners.forEach(({ npc, idx }) => {
        const ang = -1.1 + (idx / 19) * 2.2;
        const rad = 3.2 + (idx % 3) * 1.4;
        npc.root.position.set(Math.sin(ang) * rad * 1.9, 6.2, 12.2 + Math.cos(ang) * 2.2 + (idx % 3) * 1.1);
        npc.root.rotation.y = Math.PI;
        npc.update(globalTime + idx * 0.12, { pose: 'idle', faceName: 'o_mouth' });
      });
    }
  }

  return { scene, update, lightingCtx: {} };
}

// ============================================================================
// SET 6: goldenPayoff — Hoàng Hôn Trên Đồi & Món Quà 5.000 Từ (Warm Finale + CTA)
// ============================================================================
function buildGoldenPayoff() {
  const scene = new THREE.Scene();
  const { clouds } = setupSkyAndLights(scene, 'golden');

  // Hilltop plateau bathed in sunset gold
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ map: getGrassTex(18, 18), color: '#b8d97c', roughness: 0.90 })
  );
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);

  // Serene golden-lit flooded valley visible behind ridge
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 80),
    new THREE.MeshStandardMaterial({ map: getWaterTex(12, 6), color: '#58b4d8', roughness: 0.25 })
  );
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, -3.5, -50);
  scene.add(sea);

  // Wooden lookout rail behind crowd
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8a5d34', roughness: 0.82 });
  for (let fx = -14; fx <= 14; fx += 2.8) {
    const p = new THREE.Mesh(new RoundedBoxGeometry(0.18, 1.15, 0.18, 2, 0.03), woodMat);
    p.position.set(fx, 0.58, -9.0); scene.add(p);
  }
  const rail = new THREE.Mesh(new RoundedBoxGeometry(28.5, 0.12, 0.12, 2, 0.02), woodMat);
  rail.position.set(0, 1.0, -9.0); scene.add(rail);

  for (const [tx, tz, sc, sd] of [[-11, -5, 1.2, 61], [11, -5, 1.15, 62], [-13, 3, 1.3, 63], [13, 3, 1.25, 64]]) {
    scene.add(makeBlobTree(tx, tz, sc, sd));
  }

  // ---- HERO KIÊN CENTER STAGE ----
  const kien = buildKien('00 TỪ', '#6c7280', '#9aa2b0');
  kien.root.position.set(0, 0, 0);
  scene.add(kien.root);

  // Grateful Mayor, Police, Baker, Dog, and 26 Crowd Citizens forming warm semicircle!
  const mayor = buildMayor();
  mayor.root.position.set(-1.9, 0, -1.6); mayor.root.rotation.y = 0.65;
  scene.add(mayor.root);

  const police = buildPolice();
  police.root.position.set(1.9, 0, -1.6); police.root.rotation.y = -0.65;
  scene.add(police.root);

  const baker = buildBaker();
  baker.root.position.set(-3.4, 0, -2.8); baker.root.rotation.y = 0.72;
  scene.add(baker.root);

  const dog = makeBlockyDog({ badge: { text: '498 TỪ', bg: '#2c2210', border: '#ffd838', color: '#ffd838' } });
  dog.root.position.set(1.15, 0, 0.55); dog.root.rotation.y = -0.75;
  scene.add(dog.root);

  const crowd = [];
  const rand = mulberry32(9911);
  for (let i = 0; i < 24; i++) {
    const ang = -1.25 + (i / 23) * 2.50;
    const rad = 3.8 + (i % 3) * 1.55;
    const x = Math.sin(ang) * rad * 1.25;
    const z = -Math.cos(ang) * rad - 0.8;
    const npc = i % 3 !== 2 ? buildRichNpc(`g_${i}`, i) : buildSaverNpc(`g_${i}`, i);
    npc.root.position.set(x, 0, z);
    npc.root.rotation.y = Math.atan2(-x, -z);
    scene.add(npc.root);
    crowd.push({ npc, x, z, idx: i });
  }

  // ---- 48 ANIMATED GOLDEN WORD-TRANSFER LIGHT ORBS ----
  const orbMat = new THREE.MeshStandardMaterial({ color: '#ffe04a', emissive: '#ffaa18', emissiveIntensity: 0.42, roughness: 0.25 });
  const orbs = [];
  for (let i = 0; i < 48; i++) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), orbMat);
    orb.visible = false;
    scene.add(orb);
    const src = crowd[i % crowd.length];
    orbs.push({ mesh: orb, sx: src.x, sz: src.z, delay: (i / 48) * 0.55, arcH: 0.9 + rand() * 1.15 });
  }

  // Subtle celebratory golden halo ring behind Kiên's 5.000 TỪ badge
  const haloRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.70, 32),
    new THREE.MeshBasicMaterial({ color: '#ffd838', side: THREE.DoubleSide, transparent: true, opacity: 0 })
  );
  haloRing.position.set(0, 2.38, -0.1);
  scene.add(haloRing);

  function update(localTime, _actorMap, _frameIndex, globalTime, shot) {
    const st = shot.state || {};
    const mode = st.mode || 'silence_respect';

    for (const cl of clouds) cl.mesh.position.x = cl.baseX + Math.sin(globalTime * 0.06 + cl.speed * 10) * 2.5;

    let giftU = 0;
    if (mode === 'gift_stream') {
      giftU = clamp(localTime / (st.giftDur || 3.2), 0, 1);
    } else if (mode === 'finale_wave') {
      giftU = 1.0;
    }

    // Animate golden orbs flowing from crowd raised hands into Kiên's badge!
    orbs.forEach((o, i) => {
      if (mode === 'gift_stream') {
        const u = clamp((giftU - o.delay) / 0.42, 0, 1);
        o.mesh.visible = u > 0.01 && u < 0.99;
        if (o.mesh.visible) {
          o.mesh.position.set(
            lerp(o.sx, 0, easeOutCubic(u)),
            lerp(1.9, 2.38, u) + Math.sin(u * Math.PI) * o.arcH,
            lerp(o.sz, 0, easeOutCubic(u))
          );
          const sc = 0.6 + Math.sin(u * Math.PI) * 0.9;
          o.mesh.scale.setScalar(sc);
        }
      } else {
        o.mesh.visible = false;
      }
    });

    // Live Kiên badge upgrade (00 TỪ -> 100 TỪ -> 1.000 TỪ -> 5.000 TỪ GOLD!)
    let badgeSpec = { text: '00 TỪ', bg: '#2c3038', border: '#6c7280', color: '#9aa2b0' };
    if (mode === 'gift_stream') {
      if (giftU < 0.28) badgeSpec = { text: '00 TỪ', bg: '#2c3038', border: '#6c7280', color: '#9aa2b0' };
      else if (giftU < 0.52) badgeSpec = { text: '100 TỪ', bg: '#2c2210', border: '#ffd838', color: '#ffffff' };
      else if (giftU < 0.78) badgeSpec = { text: '1.000 TỪ', bg: '#2c2210', border: '#ffd838', color: '#F8F30C' };
      else badgeSpec = { text: '5.000 TỪ', bg: '#3a2908', border: '#F8F30C', color: '#F8F30C' };
    } else if (mode === 'finale_wave') {
      badgeSpec = { text: '5.000 TỪ', bg: '#3a2908', border: '#F8F30C', color: '#F8F30C' };
    }

    haloRing.material.opacity = (badgeSpec.text === '5.000 TỪ') ? (0.45 + 0.25 * Math.sin(globalTime * 6)) : 0;
    haloRing.scale.setScalar(1.0 + Math.sin(globalTime * 4) * 0.12);

    const crowdPose = mode === 'silence_respect' ? 'idle' : (mode === 'gift_stream' ? 'gift_raise' : 'chant_pump');
    const crowdFace = mode === 'silence_respect' ? 'o_mouth' : 'grin';

    mayor.update(globalTime, {
      pose: mode === 'silence_respect' ? 'idle' : 'gift_raise',
      faceName: mode === 'silence_respect' ? 'worried' : 'grin',
      prop: mode === 'gift_stream' ? 'gold_card' : null,
    });
    police.update(globalTime, { pose: crowdPose, faceName: crowdFace });
    baker.update(globalTime, { pose: crowdPose, faceName: crowdFace });
    dog.update(globalTime, { running: false, badgeText: mode === 'silence_respect' ? '499 TỪ' : '498 TỪ' });

    crowd.forEach(({ npc, idx }) => {
      npc.update(globalTime + idx * 0.15, { pose: crowdPose, faceName: crowdFace });
    });

    kien.update(globalTime, {
      pose: mode === 'finale_wave' ? 'wave' : (mode === 'gift_stream' && giftU > 0.6 ? 'shocked_up' : 'idle'),
      faceName: mode === 'finale_wave' ? 'smile' : (mode === 'gift_stream' ? (giftU > 0.7 ? 'grin' : 'o_mouth') : 'worried'),
      extras: mode === 'finale_wave' ? ['blush'] : [],
      badge: badgeSpec,
    });
  }

  return { scene, update, lightingCtx: {} };
}

export const SETS = {
  townRoad: buildTownRoad,
  hydroDam: buildHydroDam,
  policeAlarm: buildPoliceAlarm,
  auctionStage: buildAuctionStage,
  hilltopFlood: buildHilltopFlood,
  goldenPayoff: buildGoldenPayoff,
};
