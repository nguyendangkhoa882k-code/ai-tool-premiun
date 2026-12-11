import * as THREE from 'three';

// Crisp 512x512 CanvasTexture face expression generator (Section 3.3 of ANTIGRAVITY_PROMPT.md).
// Instant expression swaps timed to spoken words.

const INK = '#231a17';
const faceCache = new Map();

export function getFaceTexture(spec = {}) {
  const {
    eyes = 'dot',       // dot | smug | wide | happy | squint | side | sleep
    brows = 'flat',     // flat | raised | angry | worried | one-up
    mouth = 'smirk',    // line | smirk | o | open-shout | grin-teeth | grimace | talk-a | talk-o
    extras = [],        // ['glasses', 'sunglasses', 'sweat-drop', 'blush', 'stress-lines', 'sparkle-eyes']
    sweatPhase = 0,     // 0..1 deterministic slide down
  } = spec;

  const key = `${eyes}|${brows}|${mouth}|${extras.join(',')}|${Math.round(sweatPhase * 12)}`;
  if (faceCache.has(key)) return faceCache.get(key);

  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const lx = S * 0.36;
  const rx = S * 0.64;
  const ey = S * 0.45;

  // Blush (behind eyes)
  if (extras.includes('blush')) {
    ctx.fillStyle = 'rgba(242, 120, 128, 0.36)';
    ctx.beginPath();
    ctx.ellipse(S * 0.24, S * 0.56, 36, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(S * 0.76, S * 0.56, 36, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- EYES ----
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  if (eyes === 'dot') {
    for (const x of [lx, rx]) {
      ctx.beginPath();
      ctx.ellipse(x, ey, 16, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x - 5, ey - 6, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
    }
  } else if (eyes === 'smug') {
    for (const x of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(x, ey + 6, 15, 0, Math.PI);
      ctx.fill();
      // Heavy flat half-closed eyelid
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(x - 28, ey + 2);
      ctx.lineTo(x + 28, ey + 2);
      ctx.stroke();
    }
  } else if (eyes === 'wide') {
    for (const x of [lx, rx]) {
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.arc(x, ey, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(x, ey + 2, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (eyes === 'happy') {
    ctx.lineWidth = 16;
    for (const x of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(x, ey + 14, 28, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (eyes === 'squint') {
    ctx.lineWidth = 15;
    // Left >
    ctx.beginPath();
    ctx.moveTo(lx - 24, ey - 18);
    ctx.lineTo(lx + 18, ey);
    ctx.lineTo(lx - 24, ey + 18);
    ctx.stroke();
    // Right <
    ctx.beginPath();
    ctx.moveTo(rx + 24, ey - 18);
    ctx.lineTo(rx - 18, ey);
    ctx.lineTo(rx + 24, ey + 18);
    ctx.stroke();
  } else if (eyes === 'side') {
    for (const x of [lx, rx]) {
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.ellipse(x, ey, 24, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(x + 9, ey + 2, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (eyes === 'sleep') {
    ctx.lineWidth = 14;
    for (const x of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(x, ey - 4, 24, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  }

  // ---- BROWS ----
  const by = ey - 52;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 15;
  if (brows === 'flat') {
    ctx.beginPath();
    ctx.moveTo(lx - 28, by); ctx.lineTo(lx + 24, by);
    ctx.moveTo(rx - 24, by); ctx.lineTo(rx + 28, by);
    ctx.stroke();
  } else if (brows === 'raised') {
    ctx.beginPath();
    ctx.arc(lx, by + 18, 32, Math.PI * 1.2, Math.PI * 1.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, by + 18, 32, Math.PI * 1.18, Math.PI * 1.8);
    ctx.stroke();
  } else if (brows === 'angry') {
    ctx.beginPath();
    ctx.moveTo(lx - 30, by - 12); ctx.lineTo(lx + 28, by + 16);
    ctx.moveTo(rx + 30, by - 12); ctx.lineTo(rx - 28, by + 16);
    ctx.stroke();
  } else if (brows === 'worried') {
    ctx.beginPath();
    ctx.moveTo(lx - 30, by + 14); ctx.lineTo(lx + 26, by - 12);
    ctx.moveTo(rx + 30, by + 14); ctx.lineTo(rx - 26, by - 12);
    ctx.stroke();
  } else if (brows === 'one-up') {
    ctx.beginPath();
    ctx.moveTo(lx - 28, by + 6); ctx.lineTo(lx + 24, by + 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, by + 12, 32, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  }

  // ---- MOUTH ----
  const my = S * 0.67;
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  if (mouth === 'line') {
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(S * 0.42, my);
    ctx.lineTo(S * 0.58, my);
    ctx.stroke();
  } else if (mouth === 'smirk') {
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(S * 0.40, my + 6);
    ctx.quadraticCurveTo(S * 0.52, my + 12, S * 0.63, my - 10);
    ctx.stroke();
  } else if (mouth === 'o') {
    ctx.fillStyle = '#3b1517';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.ellipse(S * 0.50, my + 4, 24, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mouth === 'open-shout') {
    ctx.fillStyle = '#3c1318';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(S * 0.34, my - 14);
    ctx.lineTo(S * 0.66, my - 14);
    ctx.quadraticCurveTo(S * 0.68, my + 58, S * 0.50, my + 58);
    ctx.quadraticCurveTo(S * 0.32, my + 58, S * 0.34, my - 14);
    ctx.closePath();
    ctx.fill();
    // Red tongue
    ctx.fillStyle = '#e5545c';
    ctx.beginPath();
    ctx.ellipse(S * 0.50, my + 42, 36, 18, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mouth === 'grin-teeth') {
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(S * 0.34, my - 10);
    ctx.lineTo(S * 0.66, my - 10);
    ctx.quadraticCurveTo(S * 0.65, my + 40, S * 0.50, my + 40);
    ctx.quadraticCurveTo(S * 0.35, my + 40, S * 0.34, my - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Vertical tooth lines
    ctx.lineWidth = 7;
    for (const tx of [0.42, 0.50, 0.58]) {
      ctx.beginPath();
      ctx.moveTo(S * tx, my - 8);
      ctx.lineTo(S * tx, my + 36);
      ctx.stroke();
    }
  } else if (mouth === 'grimace') {
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.roundRect(S * 0.34, my - 10, S * 0.32, 34, 14);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(S * 0.35, my + 7);
    ctx.lineTo(S * 0.65, my + 7);
    for (const tx of [0.43, 0.50, 0.57]) {
      ctx.moveTo(S * tx, my - 9);
      ctx.lineTo(S * tx, my + 23);
    }
    ctx.stroke();
  } else if (mouth === 'talk-a') {
    ctx.fillStyle = '#3b1517';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.ellipse(S * 0.50, my + 6, 36, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5545c';
    ctx.beginPath();
    ctx.ellipse(S * 0.50, my + 20, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mouth === 'talk-o') {
    ctx.fillStyle = '#3b1517';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.ellipse(S * 0.50, my + 6, 20, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // ---- EXTRAS ----
  if (extras.includes('glasses')) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.fillStyle = 'rgba(220, 240, 255, 0.16)';
    for (const x of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(x, ey, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(lx + 46, ey);
    ctx.lineTo(rx - 46, ey);
    ctx.stroke();
  }

  if (extras.includes('sunglasses')) {
    // Signature sunset-gradient reflection sunglasses (orange -> gold -> sky -> blue)
    for (const [cx, w] of [[lx - 4, 86], [rx + 4, 86]]) {
      const x0 = cx - w / 2;
      const y0 = ey - 32;
      const h = 64;
      const grad = ctx.createLinearGradient(cx, y0, cx, y0 + h);
      grad.addColorStop(0.0, '#1f4ea8');
      grad.addColorStop(0.35, '#4eb9ef');
      grad.addColorStop(0.65, '#ffd447');
      grad.addColorStop(1.0, '#f26b26');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#181210';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.roundRect(x0, y0, w, h, [12, 12, 26, 26]);
      ctx.fill();
      ctx.stroke();
      // Diagonal white specular slash
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x0 + 18, y0 + 14);
      ctx.lineTo(x0 + 36, y0 + 48);
      ctx.stroke();
    }
    ctx.strokeStyle = '#181210';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(lx + 38, ey - 10);
    ctx.lineTo(rx - 38, ey - 10);
    ctx.stroke();
  }

  if (extras.includes('sweat-drop')) {
    const sx = S * 0.80;
    const sy = S * 0.30 + sweatPhase * 70;
    ctx.fillStyle = '#7ad4ff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 26);
    ctx.quadraticCurveTo(sx + 20, sy + 4, sx, sy + 20);
    ctx.quadraticCurveTo(sx - 20, sy + 4, sx, sy - 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sx - 5, sy + 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (extras.includes('stress-lines')) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    for (let i = 0; i < 4; i++) {
      const x = S * 0.16 + i * 16;
      ctx.beginPath();
      ctx.moveTo(x, S * 0.22);
      ctx.lineTo(x + 4, S * 0.32);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  faceCache.set(key, tex);
  return tex;
}
