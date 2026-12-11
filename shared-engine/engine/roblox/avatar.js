import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mulberry32, hashString, clamp } from '../prng.js';

// Reusable "In This Town" Blocky Avatar System (BLOCKY_STORY_REELS_PROMPT.md §4)
// Unit u = 0.40m -> total avatar height ~2.02m. Rigid toy limbs pivoting at shoulder & hip.

let sharedKnitNormal = null;
const faceCache = new Map();
const badgeCache = new Map();
const shirtTexCache = new Map();

// Generate fine vertical knit/rib micro-normal map (~60 ribs per torso, §4.3)
export function getKnitNormalMap() {
  if (sharedKnitNormal) return sharedKnitNormal;
  const W = 256, H = 256;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const rand = mulberry32(8088);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      // 48 crisp vertical knit ribs + subtle cross-weave
      const ribDx = Math.cos((x / W) * Math.PI * 2 * 48) * 0.55;
      const weaveDy = Math.sin((y / H) * Math.PI * 2 * 64) * 0.14 + (rand() - 0.5) * 0.08;
      const nx = -ribDx;
      const ny = -weaveDy;
      const nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const idx = (y * W + x) * 4;
      img.data[idx] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  sharedKnitNormal = tex;
  return tex;
}

// Printed cartoon decal face (§4.2): neutral | smile | grin | wink | angry_shout | stern | worried | shocked | o_mouth | sweat_shock | smug | money_eyes | blink
export function getBlockyFaceTexture(face = 'smile', extras = []) {
  const key = `${face}|${extras.join(',')}`;
  if (faceCache.has(key)) return faceCache.get(key);

  const S = 512;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const lx = S * 0.34, rx = S * 0.66, ey = S * 0.45;
  const INK = '#151517';

  // Optional cute blush
  if (extras.includes('blush')) {
    ctx.fillStyle = 'rgba(242, 128, 145, 0.36)';
    ctx.beginPath();
    ctx.ellipse(S * 0.22, S * 0.58, 34, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(S * 0.78, S * 0.58, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- EYES ----
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  if (face === 'blink') {
    ctx.lineWidth = 14;
    for (const x of [lx, rx]) {
      ctx.beginPath();
      ctx.moveTo(x - 24, ey + 4); ctx.lineTo(x + 24, ey + 4);
      ctx.stroke();
    }
  } else if (face === 'shocked' || face === 'sweat_shock') {
    for (const x of [lx, rx]) {
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(x, ey, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(x, ey + 2, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x + 5, ey - 5, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (face === 'money_eyes') {
    // Giant sparkling golden $$ eyes for greedy crowd reacting to "VÀNG TRÊN ĐỒI!"
    for (const x of [lx, rx]) {
      ctx.fillStyle = '#1b1d24';
      ctx.beginPath(); ctx.arc(x, ey, 46, 0, Math.PI * 2); ctx.fill();
      ctx.font = '800 72px "BeVietnamPro", "Poppins", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd838';
      ctx.fillText('$', x, ey + 4);
    }
  } else if (face === 'wink') {
    // Left normal oval, right happy wink arc
    ctx.beginPath(); ctx.ellipse(lx, ey, 22, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(lx + 7, ey - 10, 7, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 16;
    ctx.beginPath(); ctx.arc(rx, ey + 10, 26, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else if (face === 'smug') {
    for (const x of [lx, rx]) {
      ctx.beginPath(); ctx.arc(x, ey + 8, 19, 0, Math.PI); ctx.fill();
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(x - 30, ey + 4); ctx.lineTo(x + 30, ey + 4); ctx.stroke();
    }
  } else {
    // Classic Roblox glossy vertical oval eyes with upper-right highlight dot
    for (const x of [lx, rx]) {
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(x, ey, 22, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x + 7, ey - 10, 7, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ---- BROWS ----
  const by = ey - 58;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 15;
  if (face === 'angry_shout' || face === 'stern') {
    ctx.beginPath();
    ctx.moveTo(lx - 30, by - 12); ctx.lineTo(lx + 28, by + 16);
    ctx.moveTo(rx + 30, by - 12); ctx.lineTo(rx - 28, by + 16);
    ctx.stroke();
  } else if (face === 'worried' || face === 'sweat_shock' || face === 'shocked') {
    ctx.beginPath();
    ctx.moveTo(lx - 30, by + 12); ctx.lineTo(lx + 26, by - 12);
    ctx.moveTo(rx + 30, by + 12); ctx.lineTo(rx - 26, by - 12);
    ctx.stroke();
  } else if (face !== 'money_eyes') {
    ctx.beginPath();
    ctx.arc(lx, by + 26, 36, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, by + 26, 36, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
  }

  // ---- MOUTH ----
  const my = S * 0.69;
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  if (face === 'smile' || face === 'wink' || face === 'blink') {
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(S * 0.5, my - 22, 52, Math.PI * 0.22, Math.PI * 0.78);
    ctx.stroke();
  } else if (face === 'grin' || face === 'money_eyes') {
    ctx.fillStyle = '#5c141c';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(S * 0.34, my - 14);
    ctx.lineTo(S * 0.66, my - 14);
    ctx.quadraticCurveTo(S * 0.65, my + 48, S * 0.50, my + 48);
    ctx.quadraticCurveTo(S * 0.35, my + 48, S * 0.34, my - 14);
    ctx.closePath();
    ctx.fill();
    // White top teeth band
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(S * 0.36, my - 12, S * 0.28, 18);
    // Pink tongue
    ctx.fillStyle = '#f06b82';
    ctx.beginPath(); ctx.ellipse(S * 0.50, my + 34, 34, 16, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.stroke();
  } else if (face === 'angry_shout') {
    ctx.fillStyle = '#541219';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(S * 0.33, my - 18);
    ctx.lineTo(S * 0.67, my - 18);
    ctx.lineTo(S * 0.72, my + 48);
    ctx.lineTo(S * 0.28, my + 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(S * 0.35, my - 16, S * 0.30, 18);
    ctx.fillStyle = '#f06b82';
    ctx.beginPath(); ctx.ellipse(S * 0.50, my + 38, 42, 16, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.stroke();
  } else if (face === 'o_mouth' || face === 'shocked' || face === 'sweat_shock') {
    ctx.fillStyle = '#4e131a';
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.ellipse(S * 0.50, my + 10, 28, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (face === 'smug') {
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(S * 0.40, my + 6);
    ctx.quadraticCurveTo(S * 0.54, my + 12, S * 0.64, my - 10);
    ctx.stroke();
  } else if (face === 'worried') {
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(S * 0.50, my + 34, 44, Math.PI * 1.24, Math.PI * 1.76);
    ctx.stroke();
  } else {
    // neutral / stern flat line
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(S * 0.40, my + 4); ctx.lineTo(S * 0.60, my + 4); ctx.stroke();
  }

  // Sweat drop on sweat_shock
  if (face === 'sweat_shock' || extras.includes('sweat')) {
    const sx = S * 0.84, sy = S * 0.34;
    ctx.fillStyle = '#7cd6ff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 30);
    ctx.quadraticCurveTo(sx + 22, sy + 6, sx, sy + 24);
    ctx.quadraticCurveTo(sx - 22, sy + 6, sx, sy - 30);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // Optional glasses
  if (extras.includes('glasses')) {
    ctx.strokeStyle = '#182436';
    ctx.lineWidth = 12;
    for (const x of [lx, rx]) {
      ctx.beginPath(); ctx.arc(x, ey, 48, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(lx + 48, ey); ctx.lineTo(rx - 48, ey); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  faceCache.set(key, tex);
  return tex;
}

// Front torso clothing print texture (hoodie strings + kangaroo pocket, jacket zipper, uniform badge)
function getTorsoFrontTexture(color, top = 'hoodie') {
  const key = `${color}|${top}`;
  if (shirtTexCache.has(key)) return shirtTexCache.get(key);
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, S, S);

  // Subtle rib shading lines
  ctx.fillStyle = 'rgba(0,0,0,0.045)';
  for (let x = 0; x < S; x += 12) ctx.fillRect(x, 0, 4, S);

  if (top === 'hoodie') {
    // Curved neck seam + 2 white hoodie drawstrings + kangaroo pocket (matches ref 07!)
    ctx.strokeStyle = 'rgba(15,20,28,0.65)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(S * 0.5, -18, 128, Math.PI * 0.28, Math.PI * 0.72); ctx.stroke();

    ctx.strokeStyle = '#ece9df';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(S * 0.43, 52); ctx.lineTo(S * 0.43, 195);
    ctx.moveTo(S * 0.57, 52); ctx.lineTo(S * 0.57, 195);
    ctx.stroke();

    // Pocket trapezoid
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.strokeStyle = 'rgba(15,20,28,0.65)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(S * 0.24, S * 0.62); ctx.lineTo(S * 0.76, S * 0.62);
    ctx.lineTo(S * 0.84, S * 0.96); ctx.lineTo(S * 0.16, S * 0.96);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (top === 'jacket') {
    // Rich white inner tee strip + gold collar trim
    ctx.fillStyle = '#f4f2ec';
    ctx.fillRect(S * 0.41, 0, S * 0.18, S);
    ctx.strokeStyle = '#1b1d24';
    ctx.lineWidth = 8;
    ctx.strokeRect(S * 0.41, -4, S * 0.18, S + 8);
    // Gold VIP crest pocket
    ctx.fillStyle = '#ffd63a';
    ctx.beginPath(); ctx.arc(S * 0.72, S * 0.28, 28, 0, Math.PI * 2); ctx.fill();
  } else if (top === 'uniform') {
    // Police / guard uniform buttons, gold oval badge & black belt
    ctx.fillStyle = '#1a1e26';
    ctx.fillRect(0, S * 0.80, S, S * 0.14);
    ctx.fillStyle = '#f5c528';
    ctx.fillRect(S * 0.43, S * 0.81, S * 0.14, S * 0.12);
    // Oval police badge
    ctx.fillStyle = '#f5c528';
    ctx.strokeStyle = '#1a1e26';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(S * 0.30, S * 0.30, 36, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Center buttons
    for (const by of [0.25, 0.44, 0.63]) {
      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath(); ctx.arc(S * 0.50, S * by, 10, 0, Math.PI * 2); ctx.fill();
    }
  } else if (top === 'mayor') {
    // Fancy suit + red tie + gold lapel pins
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(S * 0.35, 0); ctx.lineTo(S * 0.50, S * 0.46); ctx.lineTo(S * 0.65, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d92d36';
    ctx.beginPath();
    ctx.moveTo(S * 0.46, 0); ctx.lineTo(S * 0.54, 0); ctx.lineTo(S * 0.56, S * 0.52); ctx.lineTo(S * 0.50, S * 0.66); ctx.lineTo(S * 0.44, S * 0.52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd63a';
    ctx.beginPath(); ctx.arc(S * 0.72, S * 0.28, 22, 0, Math.PI * 2); ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  shirtTexCache.set(key, tex);
  return tex;
}

// Floating word-counter pill texture above every citizen's head ("03 TỪ", "9.999 TỪ", "00 TỪ", "5.000 TỪ")
export function getWordBadgeTexture(text, bg = '#18202c', border = '#ff4444', color = '#ffffff') {
  const key = `${text}|${bg}|${border}|${color}`;
  if (badgeCache.has(key)) return badgeCache.get(key);
  const W = 384, H = 128;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(10, 10, W - 20, H - 20, 32);
  ctx.fill(); ctx.stroke();

  ctx.font = '800 58px "BeVietnamPro", "Poppins", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, H / 2 + 3, W - 44);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  badgeCache.set(key, tex);
  return tex;
}

// Build a rounded Roblox blocky avatar (§4)
export function makeBlockyAvatar(opts = {}) {
  const {
    id = 'avatar',
    shirt = '#1D79D9',
    pants = '#222834',
    shoes = '#1D79D9',
    skin = '#D6C8B8',
    hair = 'spiky', // spiky | flat | bun | police_cap | mayor_hat | baker_hat
    hairColor = '#2B2D30',
    top = 'hoodie', // hoodie | jacket | uniform | mayor
    face = 'smile',
    faceExtras = [],
    wordBadge = null, // { text, bg, border, color }
    scale = 1.0,
  } = opts;

  const seed = hashString(id);
  const knitNorm = getKnitNormalMap();
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.60, metalness: 0.0 });
  const clothMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.85, metalness: 0.0, normalMap: knitNorm, normalScale: new THREE.Vector2(0.36, 0.36) });
  const frontTex = getTorsoFrontTexture(shirt, top);
  const torsoFrontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.85, metalness: 0.0, normalMap: knitNorm, normalScale: new THREE.Vector2(0.36, 0.36) });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pants, roughness: 0.85, metalness: 0.0, normalMap: knitNorm, normalScale: new THREE.Vector2(0.25, 0.25) });
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoes, roughness: 0.65, metalness: 0.0 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#eef2f6', roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.48, metalness: 0.04 });

  // ---- BODY ROOT (bobs slightly on walk) ----
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // ---- TORSO (0.80 x 0.80 x 0.40, center at y = 1.18) ----
  const torsoGeo = new RoundedBoxGeometry(0.80, 0.80, 0.40, 3, 0.036);
  const torso = new THREE.Mesh(torsoGeo, clothMat);
  torso.position.set(0, 1.18, 0);
  torso.castShadow = true; torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Crisp printed torso front panel (just 0.002m in front)
  const frontPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.73, 0.73), torsoFrontMat);
  frontPanel.position.set(0, 0, 0.203);
  torso.add(frontPanel);

  // ---- NECK + HEAD (0.42 x 0.42 x 0.42 cube with rounded edges!) ----
  const neck = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.07, 0.18, 2, 0.02), skinMat);
  neck.position.set(0, 0.42, 0);
  torso.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.45, 0);
  torso.add(headPivot);

  const head = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.44, 0.44, 4, 0.042), skinMat);
  head.position.set(0, 0.20, 0);
  head.castShadow = true; head.receiveShadow = true;
  headPivot.add(head);

  // Face decal plane (0.003m in front of head front face)
  const faceMat = new THREE.MeshBasicMaterial({
    map: getBlockyFaceTexture(face, faceExtras),
    transparent: true,
    depthWrite: false,
  });
  const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.40), faceMat);
  facePlane.position.set(0, 0.20, 0.223);
  headPivot.add(facePlane);

  // ---- HAIR / HAT ----
  if (hair === 'spiky') {
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.11, 0.46, 3, 0.03), hairMat);
    cap.position.set(0, 0.41, -0.01); cap.castShadow = true;
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.30, 0.12, 3, 0.025), hairMat);
    back.position.set(0, 0.26, -0.19);
    const sideL = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.20, 0.26, 2, 0.02), hairMat);
    sideL.position.set(-0.21, 0.30, -0.06);
    const sideR = sideL.clone(); sideR.position.x = 0.21;
    headPivot.add(cap, back, sideL, sideR);
    for (const [sx, sz, tilt] of [[-0.08, 0.04, 0.22], [0.02, 0.06, -0.10], [0.11, 0.02, -0.25]]) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 5), hairMat);
      sp.position.set(sx, 0.49, sz); sp.rotation.z = tilt;
      headPivot.add(sp);
    }
  } else if (hair === 'flat') {
    const topSlab = new THREE.Mesh(new RoundedBoxGeometry(0.47, 0.13, 0.47, 3, 0.032), hairMat);
    topSlab.position.set(0, 0.41, -0.01); topSlab.castShadow = true;
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.28, 0.12, 3, 0.025), hairMat);
    back.position.set(0, 0.26, -0.19);
    headPivot.add(topSlab, back);
  } else if (hair === 'police_cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: '#21386e', roughness: 0.65 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#f5c528', roughness: 0.32, metalness: 0.55 });
    const crown = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.17, 0.48, 3, 0.03), capMat);
    crown.position.set(0, 0.44, 0); crown.castShadow = true;
    const brim = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.04, 0.20, 2, 0.012), new THREE.MeshStandardMaterial({ color: '#141924', roughness: 0.5 }));
    brim.position.set(0, 0.37, 0.28);
    const badge = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.09, 0.04, 2, 0.012), goldMat);
    badge.position.set(0, 0.45, 0.24);
    headPivot.add(crown, brim, badge);
  } else if (hair === 'mayor_hat') {
    const blackMat = new THREE.MeshStandardMaterial({ color: '#1b1e26', roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#f5c528', roughness: 0.30, metalness: 0.65 });
    const brim = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.05, 0.64, 3, 0.015), blackMat);
    brim.position.set(0, 0.41, 0); brim.castShadow = true;
    const band = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.08, 0.44, 3, 0.02), goldMat);
    band.position.set(0, 0.47, 0);
    const topCyl = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.28, 0.42, 3, 0.03), blackMat);
    topCyl.position.set(0, 0.62, 0); topCyl.castShadow = true;
    headPivot.add(brim, band, topCyl);
  } else if (hair === 'baker_hat') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f5f6f8', roughness: 0.75 });
    const band = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.14, 0.46, 3, 0.03), whiteMat);
    band.position.set(0, 0.43, 0);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), whiteMat);
    puff.scale.set(1.05, 0.72, 1.05); puff.position.set(0, 0.58, 0);
    headPivot.add(band, puff);
  } else if (hair === 'bun') {
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.12, 0.46, 3, 0.03), hairMat);
    cap.position.set(0, 0.41, -0.01);
    const bun = new THREE.Mesh(new RoundedBoxGeometry(0.20, 0.20, 0.20, 3, 0.05), hairMat);
    bun.position.set(0, 0.52, -0.14);
    headPivot.add(cap, bun);
  }

  // ---- ARMS (pivot at shoulder top y = 1.54, x = ±0.59) ----
  function buildArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.59, 1.54, 0);
    // Sleeve (top 70% = 0.54m)
    const sleeve = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.54, 0.36, 3, 0.032), clothMat);
    sleeve.position.set(0, -0.27, 0); sleeve.castShadow = true; sleeve.receiveShadow = true;
    // Skin hand end (bottom 30% = 0.24m)
    const hand = new THREE.Mesh(new RoundedBoxGeometry(0.35, 0.24, 0.35, 3, 0.032), skinMat);
    hand.position.set(0, -0.65, 0); hand.castShadow = true;
    pivot.add(sleeve, hand);
    bodyPivot.add(pivot);
    return pivot;
  }
  const armL = buildArm(-1);
  const armR = buildArm(1);

  // ---- LEGS (pivot at hip y = 0.78, x = ±0.20) ----
  function buildLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.20, 0.78, 0);
    const pant = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.64, 0.36, 3, 0.03), pantsMat);
    pant.position.set(0, -0.32, 0); pant.castShadow = true; pant.receiveShadow = true;
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.37, 0.11, 0.38, 3, 0.02), shoeMat);
    shoe.position.set(0, -0.68, 0.01); shoe.castShadow = true;
    const sole = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.04, 0.39, 2, 0.01), soleMat);
    sole.position.set(0, -0.755, 0.01);
    pivot.add(pant, shoe, sole);
    bodyPivot.add(pivot);
    return pivot;
  }
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // ---- OPTIONAL FLOATING OVERHEAD WORD COUNTER BADGE (always faces camera via Sprite!) ----
  const badgeMat = new THREE.SpriteMaterial({ transparent: true, depthTest: true });
  const badgeSprite = new THREE.Sprite(badgeMat);
  badgeSprite.position.set(0, 2.38, 0);
  badgeSprite.scale.set(0.84, 0.28, 1);
  badgeSprite.visible = false;
  root.add(badgeSprite);

  function setWordBadge(spec) {
    if (!spec) {
      badgeSprite.visible = false;
      return;
    }
    badgeSprite.visible = true;
    badgeMat.map = getWordBadgeTexture(spec.text, spec.bg || '#18202c', spec.border || '#ff4444', spec.color || '#ffffff');
    badgeMat.needsUpdate = true;
  }
  if (wordBadge) setWordBadge(wordBadge);

  // ---- OPTIONAL HELD PROP (attached to right arm end!) ----
  let propGroup = null;
  let propType = null;
  function setProp(type) {
    if (propType === type) return;
    if (propGroup) {
      armR.remove(propGroup);
      propGroup = null;
    }
    propType = type;
    if (!type) return;
    propGroup = new THREE.Group();
    propGroup.position.set(0, -0.76, 0.24);
    if (type === 'chalkboard_dam' || type === 'chalkboard_99') {
      const frame = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.56, 0.05, 2, 0.015), new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 0.72 }));
      const bc = document.createElement('canvas');
      bc.width = 512; bc.height = 384;
      const bctx = bc.getContext('2d');
      bctx.fillStyle = '#1f2e28'; bctx.fillRect(0, 0, 512, 384);
      bctx.strokeStyle = '#f2f5f0'; bctx.lineWidth = 10; bctx.lineCap = 'round';
      if (type === 'chalkboard_dam') {
        // Chalk drawing of cracking dam + giant wave!
        bctx.strokeRect(48, 86, 175, 220);
        bctx.strokeStyle = '#ff6860'; bctx.lineWidth = 12;
        bctx.beginPath(); bctx.moveTo(135, 86); bctx.lineTo(118, 165); bctx.lineTo(160, 225); bctx.lineTo(128, 306); bctx.stroke();
        bctx.fillStyle = '#6ad4ff';
        bctx.beginPath(); bctx.arc(340, 230, 75, Math.PI, 0); bctx.fill();
        bctx.fillStyle = '#ffffff';
        bctx.font = '800 54px "BeVietnamPro", sans-serif';
        bctx.textAlign = 'center';
        bctx.fillText('VỠ ĐẬP!!', 345, 130);
      } else {
        bctx.fillStyle = '#ffd838';
        bctx.font = '800 84px "BeVietnamPro", sans-serif';
        bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
        bctx.fillText('GIẢM 99%', 256, 145);
        bctx.fillStyle = '#ffffff';
        bctx.font = '800 46px "BeVietnamPro", sans-serif';
        bctx.fillText('BÁN TỪ GIÁ RẺ!', 256, 255);
      }
      const btex = new THREE.CanvasTexture(bc); btex.colorSpace = THREE.SRGBColorSpace;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.48), new THREE.MeshBasicMaterial({ map: btex }));
      face.position.z = 0.028;
      propGroup.add(frame, face);
    } else if (type === 'gold_card') {
      const card = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.20, 0.03, 2, 0.01), new THREE.MeshStandardMaterial({ color: '#ffd83a', emissive: '#ffaa14', emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.7 }));
      propGroup.add(card);
    }
    armR.add(propGroup);
  }

  // ---- POSE EVALUATOR (100% deterministic, rigid toy motion!) ----
  function update(t, { pose = 'idle', faceName = face, extras = faceExtras, badge = null, prop = null } = {}) {
    if (badge !== undefined && badge !== null) setWordBadge(badge);
    if (prop !== undefined) setProp(prop);

    // Deterministic blink every ~3.2s for 3 frames
    const blinkMod = (t + (seed % 11) * 0.29) % 3.4;
    const activeFace = (blinkMod < 0.10 && (faceName === 'smile' || faceName === 'neutral' || faceName === 'stern')) ? 'blink' : faceName;
    faceMat.map = getBlockyFaceTexture(activeFace, extras);

    // Reset transforms
    bodyPivot.position.set(0, 0, 0);
    bodyPivot.rotation.set(0, 0, 0);
    torso.scale.set(1, 1 + Math.sin(t * Math.PI + seed) * 0.01, 1);
    headPivot.rotation.set(0, 0, 0);
    armL.rotation.set(0, 0, 0); armR.rotation.set(0, 0, 0);
    legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0);

    if (pose === 'walk') {
      const s = Math.sin(t * Math.PI * 4.0 + seed * 0.1);
      bodyPivot.position.y = Math.abs(s) * 0.04;
      legL.rotation.x = s * 0.52; legR.rotation.x = -s * 0.52;
      armL.rotation.x = -s * 0.48; armR.rotation.x = s * 0.48;
    } else if (pose === 'run_panic') {
      const s = Math.sin(t * Math.PI * 8.5 + seed * 0.3);
      bodyPivot.position.y = Math.abs(s) * 0.08;
      bodyPivot.rotation.x = 0.16;
      legL.rotation.x = s * 0.85; legR.rotation.x = -s * 0.85;
      armL.rotation.x = -2.35 + s * 0.35; armR.rotation.x = -2.35 - s * 0.35;
      armL.rotation.z = -0.25; armR.rotation.z = 0.25;
    } else if (pose === 'chant_pump') {
      const pump = 0.5 + 0.5 * Math.sin(t * Math.PI * 6.0 + (seed % 7) * 0.5);
      const ang = -(2.05 + pump * 0.72); // 118..160 deg overhead!
      armL.rotation.x = ang; armR.rotation.x = ang;
      armL.rotation.z = -0.18; armR.rotation.z = 0.18;
      headPivot.rotation.x = -0.08 * pump;
      bodyPivot.position.y = pump * 0.04;
    } else if (pose === 'wave') {
      armR.rotation.x = -2.55;
      armR.rotation.z = 0.22 + Math.sin(t * Math.PI * 6.0) * 0.26;
      armL.rotation.z = -0.08;
    } else if (pose === 'point') {
      armR.rotation.x = -1.55;
      armL.rotation.z = -0.10;
    } else if (pose === 'hold_sign') {
      armR.rotation.x = -1.45;
      armL.rotation.x = -0.65;
      bodyPivot.rotation.x = 0.06;
    } else if (pose === 'mic_speak') {
      armL.rotation.x = -0.68; armL.rotation.z = 0.24;
      armR.rotation.x = -0.68; armR.rotation.z = -0.24;
      headPivot.rotation.x = -0.05;
    } else if (pose === 'shocked_up') {
      armL.rotation.x = -2.45; armR.rotation.x = -2.45;
      armL.rotation.z = -0.32; armR.rotation.z = 0.32;
      bodyPivot.rotation.x = -0.08;
    } else if (pose === 'gift_raise') {
      armR.rotation.x = -2.10;
      armR.rotation.z = 0.14;
      armL.rotation.x = -1.85;
      armL.rotation.z = -0.14;
    } else if (pose === 'push_away') {
      armL.rotation.x = -1.60; armR.rotation.x = -1.60;
      bodyPivot.rotation.x = 0.10;
    }
  }

  return { root, headPivot, torso, armL, armR, legL, legR, setWordBadge, setProp, update };
}

// Cute chunky Roblox Blocky Dog with "500 TỪ" / "499 TỪ" word badge!
export function makeBlockyDog(opts = {}) {
  const { color = '#c99352', earColor = '#8c5d2c', badge = { text: '500 TỪ', bg: '#2c2210', border: '#ffd838', color: '#ffd838' } } = opts;
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.72 });
  const earMat = new THREE.MeshStandardMaterial({ color: earColor, roughness: 0.75 });
  const collarMat = new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.5 });

  const body = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.34, 0.72, 3, 0.04), bodyMat);
  body.position.set(0, 0.42, 0); body.castShadow = true;
  const collar = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.32, 0.10, 2, 0.02), collarMat);
  collar.position.set(0, 0.48, 0.32);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.36, 0.36, 3, 0.04), bodyMat);
  head.position.set(0, 0.62, 0.44); head.castShadow = true;
  const snout = new THREE.Mesh(new RoundedBoxGeometry(0.20, 0.16, 0.16, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#e6c294', roughness: 0.7 }));
  snout.position.set(0, 0.56, 0.64);
  const nose = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.06, 0.05, 2, 0.02), new THREE.MeshStandardMaterial({ color: '#1a1a1c', roughness: 0.4 }));
  nose.position.set(0, 0.60, 0.72);
  const earL = new THREE.Mesh(new RoundedBoxGeometry(0.10, 0.24, 0.14, 2, 0.02), earMat);
  earL.position.set(-0.22, 0.62, 0.42); earL.rotation.z = 0.20;
  const earR = earL.clone(); earR.position.x = 0.22; earR.rotation.z = -0.20;

  // Cute glossy dot eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#141416' });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), eyeMat);
  eyeL.position.set(-0.10, 0.67, 0.62);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.10;

  const tail = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.26, 0.09, 2, 0.02), earMat);
  tail.position.set(0, 0.58, -0.36); tail.rotation.x = -0.55;

  const legs = [];
  for (const [lx, lz] of [[-0.14, 0.24], [0.14, 0.24], [-0.14, -0.24], [0.14, -0.24]]) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.28, 0.14, 2, 0.02), bodyMat);
    leg.position.set(lx, 0.14, lz); leg.castShadow = true;
    root.add(leg); legs.push(leg);
  }
  root.add(body, collar, head, snout, nose, earL, earR, eyeL, eyeR, tail);

  const badgeMat = new THREE.SpriteMaterial({
    map: getWordBadgeTexture(badge.text, badge.bg, badge.border, badge.color),
    transparent: true,
  });
  const badgeSp = new THREE.Sprite(badgeMat);
  badgeSp.position.set(0, 1.18, 0.20);
  badgeSp.scale.set(0.76, 0.25, 1);
  root.add(badgeSp);

  function update(t, { running = false, badgeText = null } = {}) {
    if (badgeText) {
      badgeMat.map = getWordBadgeTexture(badgeText, badge.bg, badge.border, badge.color);
    }
    tail.rotation.z = Math.sin(t * 14) * 0.45;
    if (running) {
      const s = Math.sin(t * 18);
      legs[0].rotation.x = s * 0.7; legs[1].rotation.x = -s * 0.7;
      legs[2].rotation.x = -s * 0.7; legs[3].rotation.x = s * 0.7;
      body.position.y = 0.42 + Math.abs(s) * 0.05;
    } else {
      for (const l of legs) l.rotation.x = 0;
      body.position.y = 0.42 + Math.sin(t * 6) * 0.015;
    }
  }

  return { root, update };
}
