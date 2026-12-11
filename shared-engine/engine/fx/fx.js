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
