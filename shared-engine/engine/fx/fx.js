import * as THREE from 'three';
import { mulberry32, clamp, easeOutCubic } from '../prng.js';

// Create a crisp 4-point star glint sprite texture (for sparkles/success glints)
function makeStarTexture(color = '#fff4b8') {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2;
  const grad = ctx.createRadialGradient(cx, cx, 2, cx, cx, cx);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.28, color);
  grad.addColorStop(1, 'rgba(255,244,184,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Sharp 4-point star flare
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx, 6);
  ctx.quadraticCurveTo(cx + 6, cx - 6, S - 6, cx);
  ctx.quadraticCurveTo(cx + 6, cx + 6, cx, S - 6);
  ctx.quadraticCurveTo(cx - 6, cx + 6, 6, cx);
  ctx.quadraticCurveTo(cx - 6, cx - 6, cx, 6);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Create a soft circular dust mote / glow sprite texture
function makeSoftDotTexture(color = '#fff6dc') {
  const S = 64;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Volumetric light shaft / god-ray cone with additive soft fade shader (Section 5)
export function createGodRayMesh({
  topRadius = 0.45,
  bottomRadius = 1.9,
  height = 5.5,
  color = '#ffeec8',
  opacity = 0.16,
} = {}) {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 24, 1, true);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        // Soft edge falloff + fade toward bottom of beam
        float fresnel = pow(abs(dot(vNormal, vViewDir)), 1.35);
        float vertical = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float streak = 0.82 + 0.18 * sin(vUv.x * 18.85 + uTime * 0.7);
        float a = fresnel * vertical * streak * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.update = (t) => { mat.uniforms.uTime.value = t; };
  return mesh;
}

// Seeded drifting dust motes or sparkles inside a volume
export function createParticleField({
  count = 60,
  bounds = [4, 4, 4],
  center = [0, 2, 0],
  color = '#fff4c4',
  size = 0.12,
  style = 'dust', // dust | star | leaf
  speed = 0.35,
  seed = 101,
} = {}) {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const items = [];

  if (style === 'leaf') {
    const leafGeo = new THREE.ShapeGeometry((() => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.07);
      s.quadraticCurveTo(0.06, 0, 0, 0.08);
      s.quadraticCurveTo(-0.06, 0, 0, -0.07);
      return s;
    })());
    const colors = ['#f2b830', '#e68c2e', '#7cc447', '#ffd659'];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(leafGeo, mat);
      const basePos = [
        center[0] + (rand() - 0.5) * bounds[0],
        center[1] + (rand() - 0.5) * bounds[1],
        center[2] + (rand() - 0.5) * bounds[2],
      ];
      const phase = rand() * Math.PI * 2;
      const spd = speed * (0.6 + rand() * 0.8);
      m.scale.setScalar(0.8 + rand() * 0.9);
      group.add(m);
      items.push({ mesh: m, basePos, phase, spd });
    }
    group.userData.update = (t) => {
      for (const it of items) {
        it.mesh.position.set(
          it.basePos[0] + Math.sin(t * 1.4 + it.phase) * 0.45 + t * 0.25,
          it.basePos[1] - ((t * it.spd) % bounds[1]) + bounds[1] * 0.5,
          it.basePos[2] + Math.cos(t * 1.1 + it.phase) * 0.25
        );
        it.mesh.rotation.set(t * 1.5 + it.phase, t * 2.1, Math.sin(t * 2 + it.phase));
      }
    };
    return group;
  }

  const tex = style === 'star' ? makeStarTexture(color) : makeSoftDotTexture(color);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    color: 0xffffff,
    transparent: true,
    opacity: style === 'star' ? 0.92 : 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (let i = 0; i < count; i++) {
    const sp = new THREE.Sprite(mat.clone());
    const basePos = [
      center[0] + (rand() - 0.5) * bounds[0],
      center[1] + (rand() - 0.5) * bounds[1],
      center[2] + (rand() - 0.5) * bounds[2],
    ];
    const baseScale = size * (0.55 + rand() * 1.1);
    const phase = rand() * Math.PI * 2;
    const spd = speed * (0.6 + rand() * 0.9);
    sp.position.set(...basePos);
    sp.scale.setScalar(baseScale);
    group.add(sp);
    items.push({ sprite: sp, basePos, baseScale, phase, spd });
  }

  group.userData.update = (t) => {
    for (const it of items) {
      it.sprite.position.set(
        it.basePos[0] + Math.sin(t * 0.9 + it.phase) * 0.16,
        it.basePos[1] + Math.sin(t * it.spd + it.phase * 1.3) * 0.28 + (style === 'star' ? t * 0.22 : 0),
        it.basePos[2] + Math.cos(t * 0.8 + it.phase) * 0.14
      );
      const twinkle = style === 'star'
        ? 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 6.5 + it.phase), 2)
        : 0.65 + 0.35 * Math.sin(t * 2.2 + it.phase);
      it.sprite.scale.setScalar(it.baseScale * twinkle);
      it.sprite.material.opacity = (style === 'star' ? 0.95 : 0.62) * twinkle;
    }
  };

  return group;
}

// Growing hand-inked floor crack polylines (for Shot 2 trapdoor fracture)
export function createFloorCracks(center = [0, 0.015, 0], seed = 202) {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  group.position.set(...center);
  const mat = new THREE.MeshBasicMaterial({ color: '#231a17', side: THREE.DoubleSide });
  const branches = [];

  for (let b = 0; b < 7; b++) {
    const angle = (b / 7) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    let x = 0, z = 0;
    const segs = [];
    for (let s = 0; s < 5; s++) {
      const len = 0.22 + rand() * 0.22;
      const a = angle + (rand() - 0.5) * 0.65;
      const nx = x + Math.cos(a) * len;
      const nz = z + Math.sin(a) * len;
      const w = Math.max(0.012, 0.036 - s * 0.005);
      const geo = new THREE.PlaneGeometry(len, w);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((x + nx) / 2, 0, (z + nz) / 2);
      mesh.rotation.y = -Math.atan2(nz - z, nx - x);
      mesh.visible = false;
      group.add(mesh);
      segs.push(mesh);
      x = nx; z = nz;
    }
    branches.push(segs);
  }

  group.userData.update = (progress) => {
    const p = clamp(progress, 0, 1);
    for (const segs of branches) {
      for (let i = 0; i < segs.length; i++) {
        segs[i].visible = p > i / segs.length;
      }
    }
  };
  return group;
}

// Deterministic debris burst chunks with dark ink outlines (Section 11)
export function createDebrisBurst(origin = [0, 0.08, 0], count = 14, seed = 303) {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  group.position.set(...origin);

  const rockMat = new THREE.MeshStandardMaterial({ color: '#8f8479', roughness: 0.85 });
  const inkMat = new THREE.MeshBasicMaterial({ color: '#231a17', side: THREE.BackSide });
  const chunks = [];

  for (let i = 0; i < count; i++) {
    const geo = new THREE.DodecahedronGeometry(0.055 + rand() * 0.055, 0);
    const mesh = new THREE.Mesh(geo, rockMat);
    const hull = new THREE.Mesh(geo, inkMat);
    hull.scale.setScalar(1.16);
    mesh.add(hull);
    mesh.castShadow = true;
    mesh.visible = false;
    group.add(mesh);

    const ang = rand() * Math.PI * 2;
    const spd = 1.1 + rand() * 1.9;
    chunks.push({
      mesh,
      vx: Math.cos(ang) * spd,
      vy: 2.2 + rand() * 2.6,
      vz: Math.sin(ang) * spd,
      rx: (rand() - 0.5) * 9,
      ry: (rand() - 0.5) * 9,
    });
  }

  group.userData.update = (tSinceImpact) => {
    const active = tSinceImpact > 0;
    for (const c of chunks) {
      c.mesh.visible = active;
      if (!active) continue;
      const t = tSinceImpact;
      const y = c.vy * t - 4.9 * t * t;
      c.mesh.position.set(c.vx * t, Math.max(-2.5, y), c.vz * t);
      c.mesh.rotation.set(c.rx * t, c.ry * t, 0);
      const s = 1 - clamp((t - 0.8) / 0.6, 0, 1);
      c.mesh.scale.setScalar(Math.max(0.001, s));
    }
  };
  return group;
}

// Impact ink burst lines around a dramatic moment
export function createImpactBurst(pos = [0, 1.4, 0.2], color = '#231a17') {
  const group = new THREE.Group();
  group.position.set(...pos);
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const rays = [];
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + 0.15;
    const geo = new THREE.PlaneGeometry(0.32, 0.032);
    const m = new THREE.Mesh(geo, mat);
    m.rotation.z = ang;
    group.add(m);
    rays.push({ mesh: m, ang });
  }
  group.userData.update = (tSinceImpact) => {
    const active = tSinceImpact >= 0 && tSinceImpact < 0.28;
    group.visible = active;
    if (!active) return;
    const u = easeOutCubic(clamp(tSinceImpact / 0.28, 0, 1));
    const r = 0.45 + u * 0.65;
    for (const ray of rays) {
      ray.mesh.position.set(Math.cos(ray.ang) * r, Math.sin(ray.ang) * r, 0);
      ray.mesh.scale.set(1 - u * 0.7, 1 - u * 0.5, 1);
    }
  };
  return group;
}

// ============================================================================
// CINEMA VFX UPGRADE HELPERS (Volumetric smoke, explosions, speed/rain streaks,
// painted sky clouds, glowing stress fracture lines, soft ground blob shadows)
// ============================================================================

function makeSoftCloudPuffTexture(innerHex = '#f5f2eb', outerHex = '#7c8491') {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S * 0.46, S * 0.42, 6, S * 0.5, S * 0.5, S * 0.48);
  g.addColorStop(0.0, innerHex);
  g.addColorStop(0.55, outerHex);
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Billowing painted smoke / steam / jet exhaust plume
export function createSmokePlume({
  origin = [0, 0, 0],
  count = 18,
  color = '#d9dce0',
  darkColor = '#58606b',
  spread = 0.9,
  riseSpeed = 1.8,
  maxScale = 2.4,
  life = 2.2,
  seed = 404,
} = {}) {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  group.position.set(...origin);
  const tex = makeSoftCloudPuffTexture(color, darkColor);
  const puffs = [];

  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    group.add(sp);
    puffs.push({
      sprite: sp,
      offset: i / count,
      dx: (rand() - 0.5) * spread,
      dz: (rand() - 0.5) * spread,
      driftX: (rand() - 0.5) * 0.9,
      baseScale: 0.55 + rand() * 0.55,
    });
  }

  group.userData.update = (t) => {
    for (const p of puffs) {
      const u = ((t / life) + p.offset) % 1.0;
      p.sprite.position.set(
        p.dx + p.driftX * u,
        u * riseSpeed * life,
        p.dz
      );
      const sc = p.baseScale * (0.45 + easeOutCubic(u) * maxScale);
      p.sprite.scale.setScalar(sc);
      p.sprite.material.opacity = Math.sin(u * Math.PI) * 0.78;
    }
  };
  return group;
}

// Cinema-grade mid-air or ground explosion fireball + towering volumetric smoke cloud
export function createExplosionCloud({
  origin = [0, 0, 0],
  fireColor = '#ffaa2b',
  smokeColor = '#4a3d38',
  scale = 1.0,
  seed = 505,
} = {}) {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  group.position.set(...origin);

  const fireTex = makeSoftCloudPuffTexture('#fff6b8', fireColor);
  const smokeTex = makeSoftCloudPuffTexture('#7d6357', smokeColor);

  const core = new THREE.Sprite(new THREE.SpriteMaterial({
    map: fireTex, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  group.add(core);

  const puffs = [];
  for (let i = 0; i < 20; i++) {
    const isFire = i < 7;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: isFire ? fireTex : smokeTex,
      transparent: true,
      opacity: 0.0,
      blending: isFire ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    }));
    const ang = rand() * Math.PI * 2;
    const rad = (isFire ? 0.55 : 1.15) * (0.4 + rand() * 0.85);
    group.add(sp);
    puffs.push({
      sprite: sp,
      isFire,
      vx: Math.cos(ang) * rad,
      vy: (isFire ? 0.5 : 1.35) + rand() * 1.4,
      vz: Math.sin(ang) * rad * 0.6,
      maxS: (isFire ? 2.1 : 3.2) * (0.7 + rand() * 0.65) * scale,
      delay: rand() * 0.14,
    });
  }

  group.userData.update = (t) => {
    const active = t >= 0;
    group.visible = active;
    if (!active) return;
    const cu = clamp(t / 0.45, 0, 1);
    core.scale.setScalar((0.8 + easeOutCubic(cu) * 4.8) * scale);
    core.material.opacity = (1.0 - cu) * 0.95;

    for (const p of puffs) {
      const lt = Math.max(0, t - p.delay);
      const life = p.isFire ? 0.85 : 2.6;
      const u = clamp(lt / life, 0, 1);
      p.sprite.visible = lt > 0 && u < 1;
      if (!p.sprite.visible) continue;
      const eu = easeOutCubic(u);
      p.sprite.position.set(p.vx * eu * scale, p.vy * eu * scale, p.vz * eu * scale);
      p.sprite.scale.setScalar(0.4 * scale + eu * p.maxS);
      p.sprite.material.opacity = p.isFire ? (1 - u) * 0.92 : Math.sin(Math.min(u * 1.25, 1) * Math.PI) * 0.85;
    }
  };
  return group;
}

// Crisp diagonal rain streaks or fast high-altitude air speed lines
export function createStreakField({
  count = 75,
  bounds = [14, 10, 10],
  center = [0, 3, 0],
  color = '#d9eeff',
  length = 1.4,
  width = 0.028,
  angleZ = -0.35,
  speed = 18.0,
  opacity = 0.48,
  axis = 'x', // 'x' for horizontal jet wind streaks | 'y' for diagonal rain
  seed = 606,
} = {}) {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const geo = axis === 'x' ? new THREE.PlaneGeometry(length, width) : new THREE.PlaneGeometry(width, length);
  const mat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false,
  });
  const items = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    if (axis === 'y') m.rotation.z = angleZ;
    const base = [
      center[0] + (rand() - 0.5) * bounds[0],
      center[1] + (rand() - 0.5) * bounds[1],
      center[2] + (rand() - 0.5) * bounds[2],
    ];
    const spd = speed * (0.75 + rand() * 0.5);
    m.position.set(...base);
    group.add(m);
    items.push({ mesh: m, base, spd, phase: rand() });
  }
  group.userData.update = (t) => {
    for (const it of items) {
      if (axis === 'x') {
        const span = bounds[0];
        const x = center[0] + span * 0.5 - (((t * it.spd) + it.phase * span) % span);
        it.mesh.position.set(x, it.base[1], it.base[2]);
      } else {
        const span = bounds[1];
        const y = center[1] + span * 0.5 - (((t * it.spd) + it.phase * span) % span);
        const xOff = (center[1] - y) * Math.tan(angleZ);
        it.mesh.position.set(it.base[0] + xOff, y, it.base[2]);
      }
    }
  };
  return group;
}

// Fluffy stylized painted 3D clouds drifting across sky domes
export function createPaintedClouds({
  count = 14,
  area = [34, 24],
  yRange = [-2, 6],
  zCenter = -12,
  color = '#ffffff',
  tint = '#d9e7f7',
  scale = 1.0,
  speed = 1.6,
  seed = 707,
} = {}) {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0.0 });
  const botMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.95, metalness: 0.0 });
  const clouds = [];

  for (let i = 0; i < count; i++) {
    const cg = new THREE.Group();
    const puffs = 4 + Math.floor(rand() * 3);
    for (let j = 0; j < puffs; j++) {
      const r = (0.75 + rand() * 0.95) * scale;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), j % 2 === 0 ? topMat : botMat);
      m.position.set((j - puffs * 0.5) * 0.85 * scale, (rand() - 0.3) * 0.45 * scale, (rand() - 0.5) * 0.65 * scale);
      m.scale.set(1.25, 0.72, 0.95);
      cg.add(m);
    }
    const bx = (rand() - 0.5) * area[0];
    const by = yRange[0] + rand() * (yRange[1] - yRange[0]);
    const bz = zCenter + (rand() - 0.5) * area[1];
    cg.position.set(bx, by, bz);
    group.add(cg);
    clouds.push({ mesh: cg, bx, by, bz, spd: speed * (0.7 + rand() * 0.6) });
  }

  group.userData.update = (t) => {
    const halfW = area[0] * 0.55;
    for (const c of clouds) {
      let x = c.bx - t * c.spd;
      while (x < -halfW) x += halfW * 2;
      c.mesh.position.set(x, c.by, c.bz);
    }
  };
  return group;
}

// Glowing animated jagged stress/fracture crack branches on vertical XY plane (metal fatigue, glass crack!)
export function createStressCracks({
  center = [0, 0, 0],
  color = '#ff3b2f',
  radius = 1.4,
  branches = 5,
  seed = 808,
} = {}) {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  group.position.set(...center);
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const allBranches = [];

  for (let b = 0; b < branches; b++) {
    const baseAng = (b / branches) * Math.PI * 2 + (rand() - 0.5) * 0.4;
    let x = 0, y = 0;
    const segs = [];
    for (let s = 0; s < 6; s++) {
      const len = (radius / 5.5) * (0.7 + rand() * 0.6);
      const ang = baseAng + (rand() - 0.5) * 0.7;
      const nx = x + Math.cos(ang) * len;
      const ny = y + Math.sin(ang) * len;
      const w = Math.max(0.014, 0.044 - s * 0.005);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len * 1.05, w), mat);
      m.position.set((x + nx) * 0.5, (y + ny) * 0.5, 0.004);
      m.rotation.z = Math.atan2(ny - y, nx - x);
      m.visible = false;
      group.add(m);
      segs.push(m);
      x = nx; y = ny;
    }
    allBranches.push(segs);
  }

  group.userData.update = (progress) => {
    const p = clamp(progress, 0, 1);
    for (const segs of allBranches) {
      for (let i = 0; i < segs.length; i++) {
        segs[i].visible = p > i / segs.length;
      }
    }
  };
  return group;
}

// Soft elliptical ground contact shadow so Stickmen feel grounded on every floor
export function createGroundBlobShadow({ radiusX = 0.52, radiusZ = 0.24, opacity = 0.36 } = {}) {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S * 0.48);
  g.addColorStop(0, `rgba(12, 16, 26, ${opacity})`);
  g.addColorStop(0.65, `rgba(12, 16, 26, ${opacity * 0.45})`);
  g.addColorStop(1, 'rgba(12, 16, 26, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.014;
  return m;
}
