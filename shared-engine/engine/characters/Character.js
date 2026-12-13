import * as THREE from 'three';
import { getFaceTexture } from './faces.js';
import { evaluateRig } from './poses.js';
import { clamp, hashString } from '../prng.js';
import { createGroundBlobShadow } from '../fx/fx.js';

const INK_COLOR = '#231a17';

// Build a rounded jelly-bean/egg 2D shape (wider at bottom, snug at top)
function makeBeanShape(w, h) {
  const s = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  s.moveTo(0, -hh);
  s.bezierCurveTo(hw * 1.14, -hh, hw * 1.10, hh * 0.15, hw * 0.84, hh * 0.82);
  s.bezierCurveTo(hw * 0.58, hh * 1.05, -hw * 0.58, hh * 1.05, -hw * 0.84, hh * 0.82);
  s.bezierCurveTo(-hw * 1.10, hh * 0.15, -hw * 1.14, -hh, 0, -hh);
  return s;
}

// Build an ellipse 2D shape
function makeEllipseShape(rx, ry) {
  const s = new THREE.Shape();
  s.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
  return s;
}

// Build a thick quadratic Bézier rubber-hose ribbon geometry with round caps
function buildBezierRibbonGeo(p0, p1, p2, halfWidth, segments = 14) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const mt = 1 - t;
    pts.push(new THREE.Vector2(
      mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
      mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]
    ));
  }

  const positions = [];
  const indices = [];

  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const nx = -ty * halfWidth;
    const ny = tx * halfWidth;
    positions.push(pts[i].x + nx, pts[i].y + ny, 0);
    positions.push(pts[i].x - nx, pts[i].y - ny, 0);
    if (i < pts.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Crisp painted CanvasTexture for the bean body (vertical gradient + outfit details + directional shadow crescent)
function makeBodyTexture(spec) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);

  const base = new THREE.Color(spec.color || '#f28a2e');
  const dark = base.clone().multiplyScalar(0.84);
  const grad = ctx.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, '#' + base.getHexString());
  grad.addColorStop(1, '#' + dark.getHexString());
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Subtle painterly cloth streaks
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(0, 70 + i * 70, S, 10);
  }

  // Outfit details drawn in crisp ink
  ctx.strokeStyle = INK_COLOR;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Collar V + small white undershirt triangle
  ctx.fillStyle = '#fbfbf9';
  ctx.beginPath();
  ctx.moveTo(S * 0.36, S * 0.08);
  ctx.lineTo(S * 0.50, S * 0.25);
  ctx.lineTo(S * 0.64, S * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.stroke();

  if (spec.outfit === 'hoodie') {
    // Hoodie drawstrings
    ctx.strokeStyle = '#fbfbf9';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(S * 0.44, S * 0.20); ctx.lineTo(S * 0.43, S * 0.42);
    ctx.moveTo(S * 0.56, S * 0.20); ctx.lineTo(S * 0.57, S * 0.40);
    ctx.stroke();
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Front kangaroo pocket
    ctx.lineWidth = 9;
    ctx.strokeStyle = INK_COLOR;
    ctx.beginPath();
    ctx.moveTo(S * 0.24, S * 0.80);
    ctx.lineTo(S * 0.30, S * 0.62);
    ctx.lineTo(S * 0.70, S * 0.62);
    ctx.lineTo(S * 0.76, S * 0.80);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fill();
    ctx.stroke();
  } else if (spec.outfit === 'suit-tie') {
    // Executive blazer lapels + crisp red/gold tie
    ctx.fillStyle = spec.tieColor || '#c9332b';
    ctx.beginPath();
    ctx.moveTo(S * 0.46, S * 0.22);
    ctx.lineTo(S * 0.54, S * 0.22);
    ctx.lineTo(S * 0.56, S * 0.66);
    ctx.lineTo(S * 0.50, S * 0.78);
    ctx.lineTo(S * 0.44, S * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.stroke();
    // Suit lapels + gold pocket square
    ctx.beginPath();
    ctx.moveTo(S * 0.34, S * 0.10); ctx.lineTo(S * 0.43, S * 0.46); ctx.lineTo(S * 0.28, S * 0.34);
    ctx.moveTo(S * 0.66, S * 0.10); ctx.lineTo(S * 0.57, S * 0.46); ctx.lineTo(S * 0.72, S * 0.34);
    ctx.stroke();
    ctx.fillStyle = '#ffd84a';
    ctx.fillRect(S * 0.64, S * 0.48, S * 0.12, S * 0.05);
  } else if (spec.outfit === 'engineer') {
    // Suspenders + ruler/pen breast pocket (classic Rick's Clips engineer!)
    ctx.fillStyle = '#4a3525';
    ctx.fillRect(S * 0.32, S * 0.12, S * 0.07, S * 0.80);
    ctx.fillRect(S * 0.61, S * 0.12, S * 0.07, S * 0.80);
    ctx.lineWidth = 7;
    ctx.strokeRect(S * 0.32, S * 0.12, S * 0.07, S * 0.80);
    ctx.strokeRect(S * 0.61, S * 0.12, S * 0.07, S * 0.80);
    // Brass suspender buttons + ruler sticking out of pocket
    ctx.fillStyle = '#ffd644';
    ctx.beginPath();
    ctx.arc(S * 0.355, S * 0.64, 14, 0, Math.PI * 2);
    ctx.arc(S * 0.645, S * 0.64, 14, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(S * 0.62, S * 0.28, S * 0.06, S * 0.18);
  } else if (spec.outfit === 'pilot') {
    // Captain double-breasted coat + gold wing emblem
    ctx.fillStyle = '#ffd644';
    ctx.fillRect(S * 0.24, S * 0.30, S * 0.18, S * 0.05);
    ctx.fillRect(S * 0.58, S * 0.30, S * 0.18, S * 0.05);
    ctx.lineWidth = 8;
    for (const by of [0.46, 0.62, 0.78]) {
      for (const bx of [0.42, 0.58]) {
        ctx.beginPath(); ctx.arc(S * bx, S * by, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
  } else if (spec.outfit === 'lab-coat') {
    // Crisp white lab coat opening + dark inner shirt + pocket pen
    ctx.fillStyle = '#2d3a4f';
    ctx.fillRect(S * 0.43, S * 0.22, S * 0.14, S * 0.72);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(S * 0.43, S * 0.22); ctx.lineTo(S * 0.43, S * 0.94);
    ctx.moveTo(S * 0.57, S * 0.22); ctx.lineTo(S * 0.57, S * 0.94);
    ctx.stroke();
  } else {
    // Jacket buttons & pocket
    ctx.lineWidth = 9;
    for (const by of [0.36, 0.52, 0.68]) {
      ctx.fillStyle = '#fff5dc';
      ctx.beginPath();
      ctx.arc(S * 0.50, S * by, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Name tag badge
  if (spec.nametag) {
    ctx.save();
    ctx.translate(S * 0.69, S * 0.36);
    ctx.rotate(-0.06);
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(-72, -30, 144, 60, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK_COLOR;
    ctx.font = '800 32px "BeVietnamPro", "Poppins", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.nametag, 0, 2);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Custom shader for flat 2D ink head/body with screen-space directional shading crescent + scene tint + rim light
function createLitFlatMaterial(mapTex, baseColorHex = '#ffffff') {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: mapTex },
      uBaseColor: { value: new THREE.Color(baseColorHex) },
      uSceneTint: { value: new THREE.Color('#ffffff') },
      uLightDir2D: { value: new THREE.Vector2(0.7, 0.7) }, // projected key light dir in char plane
      uShadowColor: { value: new THREE.Color('#cfd3e2') },
      uRimColor: { value: new THREE.Color('#ffb347') },
      uRimStrength: { value: 0.0 },
      uRimDir2D: { value: new THREE.Vector2(0.0, -1.0) },
      uIsHead: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec2 vNormPos;
      uniform float uIsHead;
      void main() {
        vUv = uv;
        // ShapeGeometry UV is in shape coordinates; normalize approx -1..1
        vNormPos = position.xy / (uIsHead > 0.5 ? vec2(0.32, 0.29) : vec2(0.29, 0.34));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uBaseColor;
      uniform vec3 uSceneTint;
      uniform vec2 uLightDir2D;
      uniform vec3 uShadowColor;
      uniform vec3 uRimColor;
      uniform float uRimStrength;
      uniform vec2 uRimDir2D;
      uniform float uIsHead;
      varying vec2 vUv;
      varying vec2 vNormPos;

      void main() {
        vec4 tex = uIsHead > 0.5 ? vec4(1.0) : texture2D(uMap, vUv);
        vec3 col = tex.rgb * uBaseColor;

        // Soft directional shading crescent on side away from key light (25% of width, max 32% drop)
        vec2 p = vNormPos;
        float ndl = dot(p, normalize(uLightDir2D));
        float shadowBand = smoothstep(0.18, -0.78, ndl);
        col = mix(col, col * uShadowColor, shadowBand * 0.52);

        // Tiny soft specular highlight on lit side
        float hiSpot = smoothstep(0.55, 0.92, ndl) * smoothstep(0.95, 0.55, length(p));
        col = mix(col, vec3(1.0, 0.995, 0.97), hiSpot * 0.22);

        // Multiply gently by scene ambient tint (never turns black; minimum 65% floor)
        vec3 safeTint = max(uSceneTint, vec3(0.65));
        col *= safeTint;

        // Edge rim light facing strong practical light (e.g. desk lamp / golden glow)
        float edge = smoothstep(0.62, 0.96, length(p));
        float rimSide = smoothstep(-0.1, 0.85, dot(normalize(p + vec2(0.0001)), normalize(uRimDir2D)));
        col = mix(col, uRimColor, edge * rimSide * uRimStrength);

        // Keep flat 2D head/body below HDR bloom threshold so ink lines stay razor crisp
        col = min(col, vec3(0.95));

        gl_FragColor = vec4(col, tex.a);
      }
    `,
  });
}

// Create hair vector shape sitting snugly over top of head (0.31 rx, 0.285 ry)
function buildHairGroup(hairType) {
  const g = new THREE.Group();
  const inkMat = new THREE.MeshBasicMaterial({ color: INK_COLOR, side: THREE.DoubleSide });

  if (hairType === 'tuft-brown') {
    const fillMat = new THREE.MeshBasicMaterial({ color: '#7c4c29', side: THREE.DoubleSide });
    const hiMat = new THREE.MeshBasicMaterial({ color: '#aa6f42', side: THREE.DoubleSide });

    const s = new THREE.Shape();
    s.moveTo(-0.30, 0.08);
    s.bezierCurveTo(-0.32, 0.24, -0.18, 0.30, -0.05, 0.31);
    // Iconic top tuft spike!
    s.quadraticCurveTo(-0.02, 0.45, 0.06, 0.44);
    s.quadraticCurveTo(0.10, 0.36, 0.09, 0.30);
    s.bezierCurveTo(0.22, 0.29, 0.32, 0.22, 0.30, 0.08);
    // Wavy bangs across forehead
    s.quadraticCurveTo(0.20, 0.20, 0.10, 0.16);
    s.quadraticCurveTo(0.0, 0.23, -0.10, 0.17);
    s.quadraticCurveTo(-0.22, 0.21, -0.30, 0.08);

    const geo = new THREE.ShapeGeometry(s, 24);
    const outline = new THREE.Mesh(geo, inkMat);
    outline.scale.set(1.07, 1.08, 1);
    outline.position.z = -0.002;
    const fill = new THREE.Mesh(geo, fillMat);

    // Subtle painted highlight wave
    const hs = new THREE.Shape();
    hs.moveTo(-0.18, 0.21);
    hs.quadraticCurveTo(0.0, 0.29, 0.18, 0.21);
    hs.quadraticCurveTo(0.0, 0.24, -0.18, 0.21);
    const hi = new THREE.Mesh(new THREE.ShapeGeometry(hs, 16), hiMat);
    hi.position.z = 0.002;

    g.add(outline, fill, hi);
  } else if (hairType === 'side-part-black') {
    const fillMat = new THREE.MeshBasicMaterial({ color: '#312622', side: THREE.DoubleSide });
    const hiMat = new THREE.MeshBasicMaterial({ color: '#58453e', side: THREE.DoubleSide });

    const s = new THREE.Shape();
    s.moveTo(-0.30, 0.09);
    s.bezierCurveTo(-0.33, 0.27, -0.14, 0.33, 0.04, 0.32);
    s.bezierCurveTo(0.22, 0.31, 0.33, 0.22, 0.30, 0.07);
    // Slick side-part swoop
    s.quadraticCurveTo(0.16, 0.19, 0.02, 0.17);
    s.lineTo(-0.08, 0.24);
    s.quadraticCurveTo(-0.20, 0.19, -0.30, 0.09);

    const geo = new THREE.ShapeGeometry(s, 24);
    const outline = new THREE.Mesh(geo, inkMat);
    outline.scale.set(1.07, 1.08, 1);
    outline.position.z = -0.002;
    const fill = new THREE.Mesh(geo, fillMat);

    const hs = new THREE.Shape();
    hs.moveTo(-0.12, 0.24);
    hs.quadraticCurveTo(0.06, 0.30, 0.20, 0.22);
    hs.quadraticCurveTo(0.06, 0.25, -0.12, 0.24);
    const hi = new THREE.Mesh(new THREE.ShapeGeometry(hs, 16), hiMat);
    hi.position.z = 0.002;

    g.add(outline, fill, hi);
  }
  return g;
}

// Built-in 2D head-locked hats (always sit cleanly above eyebrows, move/tilt seamlessly with headGroup!)
function buildHatGroup(hatType) {
  const g = new THREE.Group();
  if (!hatType) return g;
  const inkMat = new THREE.MeshBasicMaterial({ color: INK_COLOR, side: THREE.DoubleSide });
  const addShape = (shape, fillHex, zOff = 0) => {
    const geo = new THREE.ShapeGeometry(shape, 20);
    const out = new THREE.Mesh(geo, inkMat);
    out.scale.set(1.07, 1.09, 1);
    out.position.z = zOff - 0.002;
    const fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: fillHex, side: THREE.DoubleSide }));
    fill.position.z = zOff;
    g.add(out, fill);
  };

  if (hatType === 'top-hat') {
    const brim = new THREE.Shape();
    brim.absellipse(0, 0.26, 0.40, 0.065, 0, Math.PI * 2, false, 0);
    addShape(brim, '#272b36', 0.002);
    const cyl = new THREE.Shape();
    cyl.moveTo(-0.24, 0.26); cyl.lineTo(-0.27, 0.64); cyl.lineTo(0.27, 0.64); cyl.lineTo(0.24, 0.26); cyl.closePath();
    addShape(cyl, '#272b36', 0.004);
    const band = new THREE.Shape();
    band.moveTo(-0.245, 0.28); band.lineTo(-0.25, 0.36); band.lineTo(0.25, 0.36); band.lineTo(0.245, 0.28); band.closePath();
    addShape(band, '#d93d32', 0.006);
  } else if (hatType === 'engineer-cap') {
    const dome = new THREE.Shape();
    dome.moveTo(-0.30, 0.22); dome.bezierCurveTo(-0.32, 0.46, 0.32, 0.46, 0.30, 0.22); dome.closePath();
    addShape(dome, '#3a6ea5', 0.002);
    const visor = new THREE.Shape();
    visor.moveTo(-0.26, 0.22); visor.quadraticCurveTo(0.08, 0.17, 0.40, 0.22); visor.quadraticCurveTo(0.16, 0.29, -0.26, 0.25); visor.closePath();
    addShape(visor, '#1e3c5e', 0.005);
    const stripe = new THREE.Shape();
    stripe.moveTo(-0.06, 0.24); stripe.lineTo(-0.04, 0.41); stripe.lineTo(0.04, 0.41); stripe.lineTo(0.06, 0.24); stripe.closePath();
    addShape(stripe, '#e8f1fa', 0.004);
  } else if (hatType === 'hard-hat') {
    const dome = new THREE.Shape();
    dome.moveTo(-0.32, 0.22); dome.bezierCurveTo(-0.33, 0.50, 0.33, 0.50, 0.32, 0.22); dome.closePath();
    addShape(dome, '#f5c211', 0.002);
    const brim = new THREE.Shape();
    brim.absellipse(0.04, 0.22, 0.38, 0.055, 0, Math.PI * 2, false, 0);
    addShape(brim, '#e5a50a', 0.005);
  } else if (hatType === 'pilot-cap') {
    const crown = new THREE.Shape();
    crown.moveTo(-0.28, 0.24); crown.lineTo(-0.35, 0.44); crown.quadraticCurveTo(0, 0.50, 0.35, 0.44); crown.lineTo(0.28, 0.24); crown.closePath();
    addShape(crown, '#1d2d44', 0.002);
    const visor = new THREE.Shape();
    visor.absellipse(0, 0.22, 0.32, 0.055, 0, Math.PI * 2, false, 0);
    addShape(visor, '#11161f', 0.005);
    const badge = new THREE.Shape();
    badge.absellipse(0, 0.34, 0.09, 0.055, 0, Math.PI * 2, false, 0);
    addShape(badge, '#ffd644', 0.006);
  } else if (hatType === 'beanie-red') {
    const dome = new THREE.Shape();
    dome.moveTo(-0.30, 0.22); dome.bezierCurveTo(-0.31, 0.48, 0.31, 0.48, 0.30, 0.22); dome.closePath();
    addShape(dome, '#d93848', 0.002);
    const cuff = new THREE.Shape();
    cuff.absellipse(0, 0.22, 0.32, 0.065, 0, Math.PI * 2, false, 0);
    addShape(cuff, '#f05464', 0.005);
    const pom = new THREE.Shape();
    pom.absellipse(0, 0.47, 0.09, 0.09, 0, Math.PI * 2, false, 0);
    addShape(pom, '#fff2d6', 0.006);
  } else if (hatType === 'crown') {
    const cr = new THREE.Shape();
    cr.moveTo(-0.26, 0.24); cr.lineTo(-0.28, 0.50); cr.lineTo(-0.12, 0.37); cr.lineTo(0, 0.55); cr.lineTo(0.12, 0.37); cr.lineTo(0.28, 0.50); cr.lineTo(0.26, 0.24); cr.closePath();
    addShape(cr, '#ffd644', 0.004);
  }
  return g;
}

// Create a small held prop attached to the character's right hand
function buildHeldProp(propType) {
  const g = new THREE.Group();
  const inkMat = new THREE.MeshBasicMaterial({ color: INK_COLOR, side: THREE.DoubleSide });

  if (propType === 'golden-key') {
    // Glowing golden key / trophy diploma raised on the summit
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#ffd644',
      emissive: '#ffb820',
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.7,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 10, 20), goldMat);
    ring.position.y = 0.28;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.28, 0.04), goldMat);
    shaft.position.y = 0.06;
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 0.04), goldMat);
    tooth1.position.set(0.055, -0.02, 0);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.034, 0.04), goldMat);
    tooth2.position.set(0.045, -0.07, 0);
    g.add(ring, shaft, tooth1, tooth2);
  } else if (propType === 'arrow-key') {
    // Exact miniature brass arrow key pulled from the balance scale!
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#ffe066',
      emissive: '#ffb820',
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.78,
    });
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(0, 0.24);
    arrowShape.lineTo(0.075, 0.13);
    arrowShape.lineTo(0.028, 0.13);
    arrowShape.lineTo(0.028, -0.08);
    arrowShape.lineTo(-0.028, -0.08);
    arrowShape.lineTo(-0.028, 0.13);
    arrowShape.lineTo(-0.075, 0.13);
    arrowShape.closePath();
    const aGeo = new THREE.ShapeGeometry(arrowShape);
    const outline = new THREE.Mesh(aGeo, inkMat);
    outline.scale.set(1.18, 1.12, 1);
    outline.position.z = -0.003;
    const fill = new THREE.Mesh(aGeo, goldMat);
    const t1 = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.026), goldMat);
    t1.position.set(0.045, -0.02, 0.002);
    const t2 = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.026), goldMat);
    t2.position.set(0.040, -0.06, 0.002);
    g.add(outline, fill, t1, t2);
  } else if (propType === 'newspaper') {
    // Classic Rick's Clips front-page newspaper held up to camera!
    const c = document.createElement('canvas');
    c.width = 256; c.height = 320;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f5ebd6'; ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#231a17'; ctx.lineWidth = 10; ctx.strokeRect(6, 6, 244, 308);
    ctx.fillStyle = '#231a17'; ctx.textAlign = 'center';
    ctx.font = '800 22px "BeVietnamPro", sans-serif';
    ctx.fillText('TIN HÀNG KHÔNG', 128, 42);
    ctx.fillRect(20, 56, 216, 4);
    ctx.fillStyle = '#b82520';
    ctx.font = '900 32px "BeVietnamPro", sans-serif';
    ctx.fillText('NỮ HOÀNG', 128, 102);
    ctx.fillText('BẦU TRỜI!', 128, 140);
    ctx.fillStyle = '#3d5a80'; ctx.fillRect(28, 162, 200, 96);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(58, 196, 140, 26);
    ctx.fillStyle = '#555'; ctx.fillRect(28, 272, 200, 10); ctx.fillRect(28, 290, 150, 10);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    page.position.set(0.06, 0.14, 0.01);
    g.add(page);
  } else if (propType === 'blueprint') {
    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.42, 10),
      new THREE.MeshStandardMaterial({ color: '#2b6cb0', roughness: 0.7 })
    );
    roll.rotation.z = 0.65;
    roll.position.set(0.06, 0.10, 0.01);
    g.add(roll);
  } else if (propType === 'wrench') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.03), new THREE.MeshStandardMaterial({ color: '#9aa5b4', metalness: 0.7, roughness: 0.3 }));
    bar.position.y = 0.12;
    const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.024, 8, 12, Math.PI * 1.45), new THREE.MeshStandardMaterial({ color: '#9aa5b4', metalness: 0.7, roughness: 0.3 }));
    jaw.position.y = 0.30;
    g.add(bar, jaw);
  } else if (propType === 'coffee-cup') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.11, 12), new THREE.MeshStandardMaterial({ color: '#f7f5f0', roughness: 0.5 }));
    cup.position.set(0.02, 0.06, 0.01);
    g.add(cup);
  } else if (propType === 'ticket') {
    // Flashy red-gold "VIP SHORTCUT" ticket held by Tùng
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.14), inkMat);
    back.scale.set(1.12, 1.15, 1);
    back.position.z = -0.002;
    const front = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.14),
      new THREE.MeshBasicMaterial({ color: '#e83f35', side: THREE.DoubleSide })
    );
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.04),
      new THREE.MeshBasicMaterial({ color: '#ffd84a', side: THREE.DoubleSide })
    );
    stripe.position.z = 0.002;
    g.add(back, front, stripe);
  } else if (propType === 'pencil') {
    const shaft = new THREE.Mesh(
      new THREE.PlaneGeometry(0.045, 0.26),
      new THREE.MeshBasicMaterial({ color: '#f5c518', side: THREE.DoubleSide })
    );
    const outline = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.285), inkMat);
    outline.position.z = -0.002;
    g.add(outline, shaft);
    g.rotation.z = -0.45;
  }
  return g;
}

export class StickmanCharacter {
  constructor(id, spec) {
    this.id = id;
    this.spec = spec;
    this.seed = hashString(id);
    this.root = new THREE.Group();
    this.billboard = new THREE.Group();
    this.root.add(this.billboard);

    this.H = 0.62; // head diameter ~0.62m -> total height ~1.86m (3H)
    const bodyW = (spec.bodyW ?? 0.90) * this.H;
    const bodyH = (spec.bodyH ?? 1.05) * this.H;

    const inkMat = new THREE.MeshBasicMaterial({ color: INK_COLOR, side: THREE.DoubleSide });
    // Invisible-to-camera real shadow caster (Three.js shadow map renders it via MeshDepthMaterial!)
    this.shadowMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // ---- BODY GROUP ----
    this.bodyGroup = new THREE.Group();
    this.billboard.add(this.bodyGroup);

    const beanShape = makeBeanShape(bodyW, bodyH);
    const beanGeo = new THREE.ShapeGeometry(beanShape, 28);
    // Normalize ShapeGeometry UVs from [-w/2..w/2, -h/2..h/2] to [0..1]
    const bPos = beanGeo.attributes.position;
    const bUv = new Float32Array(bPos.count * 2);
    for (let i = 0; i < bPos.count; i++) {
      bUv[i * 2] = (bPos.getX(i) / bodyW) + 0.5;
      bUv[i * 2 + 1] = (bPos.getY(i) / bodyH) + 0.5;
    }
    beanGeo.setAttribute('uv', new THREE.BufferAttribute(bUv, 2));

    this.bodyTex = makeBodyTexture(spec);
    this.bodyFillMat = createLitFlatMaterial(this.bodyTex, '#ffffff');
    this.bodyFillMat.uniforms.uIsHead.value = 0.0;

    this.bodyOutline = new THREE.Mesh(beanGeo, inkMat);
    this.bodyOutline.scale.set(1.11, 1.095, 1);
    this.bodyOutline.position.set(0, 0.94, 0.0);

    this.bodyFill = new THREE.Mesh(beanGeo, this.bodyFillMat);
    this.bodyFill.position.set(0, 0.94, 0.005);

    this.bodyShadow = new THREE.Mesh(beanGeo, this.shadowMat);
    this.bodyShadow.position.set(0, 0.94, 0);
    this.bodyShadow.castShadow = true;

    this.bodyGroup.add(this.bodyOutline, this.bodyFill, this.bodyShadow);

    // ---- HEAD GROUP ----
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.54, 0.012); // overlaps top of bean body ~10%
    this.bodyGroup.add(this.headGroup);

    const headRx = this.H * 0.50;
    const headRy = this.H * 0.46; // 1.0 W x 0.92 H
    const headGeo = new THREE.ShapeGeometry(makeEllipseShape(headRx, headRy), 36);

    this.headFillMat = createLitFlatMaterial(null, '#f4f3ee');
    this.headFillMat.uniforms.uIsHead.value = 1.0;

    this.headOutline = new THREE.Mesh(headGeo, inkMat);
    this.headOutline.scale.set(1.115, 1.12, 1);
    this.headOutline.position.z = 0.0;
    this.headOutline.renderOrder = 1;

    this.headFill = new THREE.Mesh(headGeo, this.headFillMat);
    this.headFill.position.z = 0.004;
    this.headFill.renderOrder = 2;

    this.headShadow = new THREE.Mesh(headGeo, this.shadowMat);
    this.headShadow.castShadow = true;

    // Face plane on top of head (higher renderOrder guarantees face NEVER hides behind headFill on high-angle shots!)
    this.faceMat = new THREE.MeshBasicMaterial({
      map: getFaceTexture({}),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(this.H * 0.94, this.H * 0.94), this.faceMat);
    this.faceMesh.position.set(0, -0.01, 0.012);
    this.faceMesh.renderOrder = 3;

    // Hair sits above face; optional 2D hat locks cleanly atop headGroup!
    this.hairGroup = buildHairGroup(spec.hair || 'tuft-brown');
    this.hairGroup.position.set(0, 0, 0.016);
    this.hairGroup.traverse(o => { if (o.isMesh) o.renderOrder = 4; });

    this.hatGroup = buildHatGroup(spec.hat || null);
    this.hatGroup.position.set(0, 0, 0.020);
    this.hatGroup.traverse(o => { if (o.isMesh) o.renderOrder = 5; });

    this.headGroup.add(this.headOutline, this.headFill, this.headShadow, this.faceMesh, this.hairGroup, this.hatGroup);

    // Automatic soft ground contact shadow under every Stickman's feet
    this.groundShadow = createGroundBlobShadow({ radiusX: 0.48, radiusZ: 0.22, opacity: 0.34 });
    this.root.add(this.groundShadow);

    // ---- LIMBS GROUP (attached inside bodyGroup so arms/legs stay seamlessly locked to tilted/squashed torso!) ----
    this.limbsGroup = new THREE.Group();
    this.limbsGroup.position.z = 0.018;
    this.bodyGroup.add(this.limbsGroup);

    this.inkMat = inkMat;
    this.limbMeshes = {};
    this.limbShadowMeshes = {};
    for (const name of ['leftArm', 'rightArm', 'leftLeg', 'rightLeg']) {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), inkMat);
      const sm = new THREE.Mesh(new THREE.BufferGeometry(), this.shadowMat);
      sm.castShadow = true;
      this.limbsGroup.add(m, sm);
      this.limbMeshes[name] = m;
      this.limbShadowMeshes[name] = sm;
    }

    // Dot hands + Section 12 signature 2px white highlight spark on every dot hand!
    const handGeo = new THREE.CircleGeometry(this.H * 0.068, 16);
    const sparkGeo = new THREE.CircleGeometry(this.H * 0.018, 10);
    const whiteMat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });

    this.hands = {};
    for (const side of ['leftArm', 'rightArm']) {
      const hg = new THREE.Group();
      const dot = new THREE.Mesh(handGeo, inkMat);
      const spark = new THREE.Mesh(sparkGeo, whiteMat);
      spark.position.set(-this.H * 0.022, this.H * 0.022, 0.002);
      hg.add(dot, spark);
      this.limbsGroup.add(hg);
      this.hands[side] = hg;
    }

    // Rounded nub feet pointing sideways
    const footGeo = new THREE.ShapeGeometry(makeEllipseShape(this.H * 0.095, this.H * 0.042), 14);
    this.feet = {};
    for (const side of ['leftLeg', 'rightLeg']) {
      const f = new THREE.Mesh(footGeo, inkMat);
      this.limbsGroup.add(f);
      this.feet[side] = f;
    }

    // Optional held prop on right hand
    this.heldProp = null;
    this.heldPropType = null;
  }

  setHeldProp(propType) {
    if (this.heldPropType === propType) return;
    if (this.heldProp) {
      this.hands.rightArm.remove(this.heldProp);
      this.heldProp = null;
    }
    this.heldPropType = propType;
    if (propType) {
      this.heldProp = buildHeldProp(propType);
      this.heldProp.position.set(0.02, 0.02, 0.004);
      this.hands.rightArm.add(this.heldProp);
    }
  }

  update(actorSpec, localTime, fps, camera, lightingCtx) {
    // Cylindrical billboard: rotate around Y only so stickman stays upright when camera tilts
    const pos = this.root.position;
    const dx = camera.position.x - pos.x;
    const dz = camera.position.z - pos.z;
    this.billboard.rotation.y = Math.atan2(dx, dz);

    // Optional horizontal flip (facing left vs right)
    const flipX = actorSpec.flipX ? -1 : 1;
    this.billboard.scale.x = flipX;

    // Evaluate rig (pose-to-pose snap + idle breathing + optional cycle)
    const rig = evaluateRig(actorSpec, localTime, fps, this.seed);
    const scaleY = rig.squash;
    const scaleX = 1 / Math.sqrt(Math.max(scaleY, 0.5));

    this.bodyGroup.position.set(rig.bodyOffset[0], rig.bodyOffset[1], 0);
    this.bodyGroup.rotation.z = rig.bodyTilt;
    this.bodyGroup.scale.set(scaleX, scaleY, 1);

    this.headGroup.position.set(rig.headOffset[0], 1.54 + rig.headOffset[1], 0.012);
    this.headGroup.rotation.z = rig.headTilt;

    // Screen-space clamped limb & outline thickness so ink stays crisp (~7px at 1080w)
    const dist = Math.max(camera.position.distanceTo(pos), 1.4);
    const limbHalfW = clamp(dist * 0.0082, 0.024, 0.040);

    for (const name of ['leftArm', 'rightArm', 'leftLeg', 'rightLeg']) {
      const L = rig[name];
      const p0 = [L[0], L[1]];
      const p1 = [L[2], L[3]];
      const p2 = [L[4], L[5]];
      const geo = buildBezierRibbonGeo(p0, p1, p2, limbHalfW, 12);
      this.limbMeshes[name].geometry.dispose();
      this.limbMeshes[name].geometry = geo;
      this.limbShadowMeshes[name].geometry.dispose();
      this.limbShadowMeshes[name].geometry = geo.clone();

      if (this.hands[name]) {
        this.hands[name].position.set(p2[0], p2[1], 0.003);
      }
      if (this.feet[name]) {
        const dir = name === 'leftLeg' ? -1 : 1;
        this.feet[name].position.set(p2[0] + dir * 0.035, p2[1], 0.002);
      }
    }

    // Ground contact shadow toggle (disable for airborne/sitting high props)
    if (this.groundShadow) this.groundShadow.visible = !actorSpec.noShadow;

    // Held prop
    this.setHeldProp(actorSpec.prop || null);

    // ---- EXPRESSION SWAP + BLINK ----
    const faceCues = actorSpec.faces || [{ at: 0, eyes: 'dot', brows: 'flat', mouth: 'smirk' }];
    let activeFace = faceCues[0];
    for (let i = 0; i < faceCues.length; i++) {
      if (localTime >= faceCues[i].at) activeFace = faceCues[i];
    }

    // Deterministic blink every ~3.2s for 2 frames (unless wide/sleep/squint)
    const blinkPeriod = 3.1 + (this.seed % 11) * 0.1;
    const blinkMod = (localTime + (this.seed % 7) * 0.35) % blinkPeriod;
    let eyes = activeFace.eyes || 'dot';
    if (blinkMod < 2 / fps && (eyes === 'dot' || eyes === 'smug' || eyes === 'side')) {
      eyes = 'sleep';
    }

    const extras = [...(this.spec.defaultExtras || []), ...(activeFace.extras || [])];
    const sweatPhase = (localTime * 1.4) % 1;
    this.faceMat.map = getFaceTexture({
      eyes,
      brows: activeFace.brows || 'flat',
      mouth: activeFace.mouth || 'smirk',
      extras,
      sweatPhase,
    });

    // ---- SCENE LIGHT DIRECTION + TINTING + RIM LIGHT ----
    // Project 3D key light direction into the billboard's local 2D plane
    const lightWorld = lightingCtx.keyDir || new THREE.Vector3(0.6, 0.8, 0.5);
    const invQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -this.billboard.rotation.y);
    const localLight = lightWorld.clone().applyQuaternion(invQuat);
    const lx2d = localLight.x * flipX;
    const ly2d = localLight.y;

    for (const mat of [this.headFillMat, this.bodyFillMat]) {
      mat.uniforms.uLightDir2D.value.set(lx2d, ly2d);
      mat.uniforms.uSceneTint.value.copy(lightingCtx.tint || new THREE.Color('#ffffff'));
      mat.uniforms.uShadowColor.value.copy(lightingCtx.shadowTint || new THREE.Color('#cfd3e2'));
      mat.uniforms.uRimColor.value.copy(lightingCtx.rimColor || new THREE.Color('#ffb347'));
      mat.uniforms.uRimStrength.value = lightingCtx.rimStrength ?? 0.0;
      mat.uniforms.uRimDir2D.value.copy(lightingCtx.rimDir2D || new THREE.Vector2(0, -1));
    }
  }
}
