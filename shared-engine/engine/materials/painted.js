import * as THREE from 'three';
import { mulberry32, hashString, clamp } from '../prng.js';

const materialCache = new Map();
const textureCache = new Map();

function hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function rgbStr(r, g, b, a = 1) {
  return `rgba(${clamp(Math.round(r), 0, 255)},${clamp(Math.round(g), 0, 255)},${clamp(Math.round(b), 0, 255)},${a})`;
}

// Compute a subtle Sobel normal map from a Canvas2D diffuse texture
function generateNormalTexture(srcCanvas, strength = 1.4) {
  const w = 256;
  const h = 256;
  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  const sctx = small.getContext('2d');
  sctx.drawImage(srcCanvas, 0, 0, w, h);
  const img = sctx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const octx = outCanvas.getContext('2d');
  const out = octx.createImageData(w, h);

  const lum = (x, y) => {
    const xx = (x + w) % w;
    const yy = (y + h) % h;
    const idx = (yy * w + xx) * 4;
    return (img[idx] * 0.299 + img[idx + 1] * 0.587 + img[idx + 2] * 0.114) / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = lum(x - 1, y - 1), t = lum(x, y - 1), tr = lum(x + 1, y - 1);
      const l = lum(x - 1, y), r = lum(x + 1, y);
      const bl = lum(x - 1, y + 1), b = lum(x, y + 1), br = lum(x + 1, y + 1);
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);
      const idx = (y * w + x) * 4;
      out.data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      out.data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      out.data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      out.data[idx + 3] = 255;
    }
  }
  octx.putImageData(out, 0, 0);
  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Procedural painterly Canvas2D texture generator (Section 4.2 of ANTIGRAVITY_PROMPT.md)
export function createPaintedMaterial(opts = {}) {
  const {
    color = '#d9ccb8',
    accent = null,
    pattern = 'plain', // plain | brick | wood | tile | checker | concrete | plaster | book | paper | gold | foliage
    dabs = 700,
    inkLines = true,
    grimeBottom = 0.25,
    roughness = 0.72,
    metalness = 0.05,
    repeat = [1, 1],
    normalStrength = 1.1,
    size = 512,
    emissive = '#000000',
    emissiveIntensity = 0,
    seedKey = null,
  } = opts;

  const key = JSON.stringify({
    color, accent, pattern, dabs, inkLines, grimeBottom,
    roughness, metalness, repeat, normalStrength, size, emissive, emissiveIntensity, seedKey,
  });
  if (materialCache.has(key)) return materialCache.get(key);

  const rand = mulberry32(hashString(key));
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const [br, bg, bb] = hexToRgb(color);
  const [ar, ag, ab] = accent ? hexToRgb(accent) : [br * 0.85, bg * 0.84, bb * 0.82];

  // 1. Base fill
  ctx.fillStyle = rgbStr(br, bg, bb);
  ctx.fillRect(0, 0, size, size);

  // 2. Pattern layer
  if (pattern === 'brick') {
    const rows = 8;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset;
        const y = r * rh;
        const v = (rand() - 0.5) * 34;
        ctx.fillStyle = rgbStr(br + v, bg + v * 0.9, bb + v * 0.85);
        ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
        // Subtle painted highlight on top edge of each brick
        ctx.fillStyle = 'rgba(255,248,235,0.12)';
        ctx.fillRect(x + 4, y + 4, cw - 8, 5);
        // Mortar & soft dark bevel
        ctx.strokeStyle = 'rgba(42,32,28,0.42)';
        ctx.lineWidth = 4;
        ctx.strokeRect(x + 2, y + 2, cw - 4, rh - 4);
      }
    }
  } else if (pattern === 'wood') {
    const planks = 6;
    const ph = size / planks;
    for (let i = 0; i < planks; i++) {
      const v = (rand() - 0.5) * 26;
      ctx.fillStyle = rgbStr(br + v, bg + v * 0.85, bb + v * 0.7);
      ctx.fillRect(0, i * ph, size, ph - 2);
      // Grain strokes
      for (let g = 0; g < 18; g++) {
        const gy = i * ph + rand() * (ph - 4);
        ctx.strokeStyle = rgbStr(br - 24, bg - 22, bb - 18, 0.14 + rand() * 0.14);
        ctx.lineWidth = 1.5 + rand() * 2.5;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(size * 0.33, gy + (rand() - 0.5) * 7, size * 0.66, gy + (rand() - 0.5) * 7, size, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(35,26,23,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, i * ph);
      ctx.lineTo(size, i * ph);
      ctx.stroke();
    }
  } else if (pattern === 'tile') {
    const n = 4;
    const s = size / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const v = (rand() - 0.5) * 18;
        ctx.fillStyle = rgbStr(br + v, bg + v, bb + v);
        ctx.fillRect(c * s + 3, r * s + 3, s - 6, s - 6);
        ctx.strokeStyle = 'rgba(35,26,23,0.32)';
        ctx.lineWidth = 3;
        ctx.strokeRect(c * s + 1.5, r * s + 1.5, s - 3, s - 3);
      }
    }
  } else if (pattern === 'checker') {
    const n = 4;
    const s = size / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const isDark = (r + c) % 2 === 1;
        ctx.fillStyle = isDark ? rgbStr(ar, ag, ab) : rgbStr(br, bg, bb);
        ctx.fillRect(c * s, r * s, s, s);
      }
    }
  } else if (pattern === 'concrete') {
    // Speckled painterly stone pavement (like ref 21)
    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rx = 2 + rand() * 5;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(35,26,23,0.16)' : 'rgba(255,252,244,0.22)';
      ctx.beginPath();
      ctx.ellipse(x, y, rx, rx * 0.6, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Expansion joints
    ctx.strokeStyle = 'rgba(35,26,23,0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.5);
    ctx.lineTo(size, size * 0.5);
    ctx.stroke();
  } else if (pattern === 'book') {
    // Rich painted book cover with gold trim frame
    ctx.strokeStyle = 'rgba(255,216,102,0.55)';
    ctx.lineWidth = 10;
    ctx.strokeRect(26, 26, size - 52, size - 52);
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, size - 84, size - 84);
  } else if (pattern === 'paper') {
    // Ruled handwritten notes & subtle diagram strokes
    ctx.strokeStyle = 'rgba(90,120,175,0.22)';
    ctx.lineWidth = 2;
    for (let y = 40; y < size - 30; y += 26) {
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(size - 28, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(35,26,23,0.45)';
    ctx.lineWidth = 3;
    for (let y = 52; y < size - 50; y += 26) {
      const len = 140 + rand() * (size - 220);
      ctx.beginPath();
      ctx.moveTo(42, y);
      ctx.lineTo(42 + len, y + (rand() - 0.5) * 3);
      ctx.stroke();
    }
  } else if (pattern === 'gold') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#ffe694');
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, '#b8821d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // 3. Hand-painted brush dabs (mottling)
  for (let i = 0; i < dabs; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 8 + rand() * 34;
    const ry = 4 + rand() * 14;
    const ang = rand() * Math.PI;
    const delta = (rand() - 0.5) * 36;
    const alpha = 0.03 + rand() * 0.065;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = rgbStr(br + delta, bg + delta, bb + delta, alpha);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. Bottom / edge grime AO
  if (grimeBottom > 0) {
    const g = ctx.createLinearGradient(0, size * 0.55, 0, size);
    g.addColorStop(0, 'rgba(30,22,18,0)');
    g.addColorStop(1, `rgba(30,22,18,${grimeBottom})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // 5. Occasional hand-wobbly ink cracks / accents
  if (inkLines) {
    const count = pattern === 'brick' || pattern === 'concrete' ? 5 : 2;
    ctx.strokeStyle = 'rgba(35,26,23,0.32)';
    ctx.lineWidth = 2;
    for (let k = 0; k < count; k++) {
      let x = rand() * size;
      let y = rand() * size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (rand() - 0.5) * 38;
        y += (rand() - 0.5) * 38;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat[0], repeat[1]);
  map.anisotropy = 4;

  const matOpts = {
    map,
    roughness,
    metalness,
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
  };

  if (normalStrength > 0) {
    const normalMap = generateNormalTexture(canvas, normalStrength);
    normalMap.repeat.set(repeat[0], repeat[1]);
    matOpts.normalMap = normalMap;
    matOpts.normalScale = new THREE.Vector2(0.45, 0.45);
  }

  const mat = new THREE.MeshStandardMaterial(matOpts);
  materialCache.set(key, mat);
  return mat;
}

// Create readable painted 3D sign / poster / whiteboard texture
export function createSignTexture(opts) {
  const {
    text = '',
    subtext = '',
    bg = '#243040',
    border = '#231a17',
    textColor = '#fff9eb',
    accentColor = '#ffd84a',
    width = 512,
    height = 256,
    fontSize = 68,
    hazard = false,
  } = opts;
  const key = JSON.stringify(opts);
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(hashString(key));

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Brush mottling on sign
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    ctx.beginPath();
    ctx.ellipse(rand() * width, rand() * height, 20 + rand() * 40, 8 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Optional hazard diagonal stripes top & bottom
  if (hazard) {
    ctx.save();
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, width, 24);
    ctx.fillRect(0, height - 24, width, 24);
    ctx.fillStyle = '#1b1412';
    for (let x = -40; x < width + 40; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 18, 0); ctx.lineTo(x + 4, 24); ctx.lineTo(x - 14, 24);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, height - 24); ctx.lineTo(x + 18, height - 24); ctx.lineTo(x + 4, height); ctx.lineTo(x - 14, height);
      ctx.fill();
    }
    ctx.restore();
  }

  // Border frame
  ctx.strokeStyle = border;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, width - 14, height - 14);

  // Main text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${fontSize}px "BeVietnamPro", "Poppins", "Segoe UI", sans-serif`;
  const ty = subtext ? height * 0.42 : height * 0.52;
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1e1613';
  ctx.strokeText(text, width / 2, ty, width - 56);
  ctx.fillStyle = textColor;
  ctx.fillText(text, width / 2, ty, width - 56);

  if (subtext) {
    ctx.font = `700 ${Math.round(fontSize * 0.45)}px "BeVietnamPro", "Poppins", "Segoe UI", sans-serif`;
    ctx.fillStyle = accentColor;
    ctx.fillText(subtext, width / 2, height * 0.74, width - 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

// Selective inverted-hull ink outline ONLY for hero story props (Section 4.3 + Section 12 1-frame ink boil)
export function addInkOutline(mesh, scaleFactor = 1.035, opacity = 0.88, boilRegistry = null) {
  const mat = new THREE.MeshBasicMaterial({
    color: '#231a17',
    side: THREE.BackSide,
    transparent: opacity < 1,
    opacity,
  });
  const hull = new THREE.Mesh(mesh.geometry, mat);
  hull.scale.setScalar(scaleFactor);
  hull.userData.baseScale = scaleFactor;
  hull.renderOrder = 0;
  mesh.add(hull);
  if (boilRegistry) {
    boilRegistry.push(hull);
  }
  return hull;
}

// Section 12 signature touch: 1-frame ink "boil" (outline jitters subtly every 3 frames)
export function updateInkBoil(boilRegistry, frameIndex) {
  const step = Math.floor(frameIndex / 3);
  for (let i = 0; i < boilRegistry.length; i++) {
    const hull = boilRegistry[i];
    const rand = mulberry32((step * 7919 + i * 104729 + 42) >>> 0);
    const base = hull.userData.baseScale || 1.035;
    const jitterS = base + (rand() - 0.5) * 0.008;
    hull.scale.set(jitterS, jitterS, jitterS);
    hull.position.set(
      (rand() - 0.5) * 0.006,
      (rand() - 0.5) * 0.006,
      0
    );
  }
}
