import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const GradeVignetteGrainShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.08 },
    uTintShadows: { value: new THREE.Color('#18243a') },
    uTintHighlights: { value: new THREE.Color('#fff2dc') },
    uSplitStrength: { value: 0.14 },
    uVignette: { value: 0.30 },
    uGrain: { value: 0.022 },
    uFrame: { value: 0.0 },
    uFlash: { value: 0.0 },
    uFlashColor: { value: new THREE.Color('#ff4030') },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform vec3 uTintShadows;
    uniform vec3 uTintHighlights;
    uniform float uSplitStrength;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uFrame;
    uniform float uFlash;
    uniform vec3 uFlashColor;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 c = tex.rgb;

      c = (c - 0.5) * uContrast + 0.5;

      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(luma), c, uSaturation);

      float hiW = smoothstep(0.35, 0.9, luma);
      float shW = 1.0 - smoothstep(0.05, 0.55, luma);
      c = mix(c, c * uTintHighlights * 1.05, hiW * uSplitStrength);
      c = mix(c, c + uTintShadows * 0.18, shW * uSplitStrength);

      vec2 d = (vUv - 0.5) * vec2(1.0, 1.35);
      float vig = 1.0 - smoothstep(0.32, 0.96, length(d)) * uVignette;
      c *= vig;

      float n = hash12(vUv * vec2(1080.0, 1920.0) + vec2(uFrame * 17.13, uFrame * 31.71)) - 0.5;
      c += n * uGrain;

      c = mix(c, uFlashColor, clamp(uFlash, 0.0, 1.0));

      gl_FragColor = vec4(clamp(c, 0.0, 1.0), tex.a);
    }
  `,
};

export const LIGHTING_GRADE_PRESETS = {
  'chamber-cold': {
    exposure: 1.04,
    bloomStrength: 0.28,
    bloomThreshold: 1.30,
    bloomRadius: 0.42,
    saturation: 1.12,
    contrast: 1.09,
    tintShadows: '#15223d',
    tintHighlights: '#f4f7ff',
    splitStrength: 0.14,
    vignette: 0.28,
  },
  'chamber-alert': {
    exposure: 1.02,
    bloomStrength: 0.34,
    bloomThreshold: 1.24,
    bloomRadius: 0.45,
    saturation: 1.15,
    contrast: 1.13,
    tintShadows: '#261428',
    tintHighlights: '#ffe4d4',
    splitStrength: 0.16,
    vignette: 0.36,
  },
  'chamber-macro': {
    exposure: 1.05,
    bloomStrength: 0.30,
    bloomThreshold: 1.28,
    bloomRadius: 0.40,
    saturation: 1.16,
    contrast: 1.11,
    tintShadows: '#181f33',
    tintHighlights: '#ffefc8',
    splitStrength: 0.15,
    vignette: 0.34,
  },
  'canteen-spotlight': {
    exposure: 1.00,
    bloomStrength: 0.28,
    bloomThreshold: 1.32,
    bloomRadius: 0.40,
    saturation: 1.13,
    contrast: 1.14,
    tintShadows: '#171b2e',
    tintHighlights: '#ffe4c4',
    splitStrength: 0.15,
    vignette: 0.38,
  },
  'vault-gold': {
    exposure: 1.04,
    bloomStrength: 0.32,
    bloomThreshold: 1.28,
    bloomRadius: 0.40,
    saturation: 1.18,
    contrast: 1.10,
    tintShadows: '#2e2116',
    tintHighlights: '#ffebad',
    splitStrength: 0.14,
    vignette: 0.26,
  },
  'roblox-day': {
    exposure: 1.02,
    bloomStrength: 0.18,
    bloomThreshold: 1.18,
    bloomRadius: 0.35,
    saturation: 1.10,
    contrast: 1.05,
    tintShadows: '#1b2c3e',
    tintHighlights: '#fff8ec',
    splitStrength: 0.06,
    vignette: 0.14,
  },
  'roblox-golden': {
    exposure: 1.05,
    bloomStrength: 0.28,
    bloomThreshold: 1.12,
    bloomRadius: 0.42,
    saturation: 1.16,
    contrast: 1.08,
    tintShadows: '#2a2238',
    tintHighlights: '#ffd7a3',
    splitStrength: 0.14,
    vignette: 0.20,
  },
  'roblox-danger': {
    exposure: 1.00,
    bloomStrength: 0.30,
    bloomThreshold: 1.15,
    bloomRadius: 0.42,
    saturation: 1.14,
    contrast: 1.12,
    tintShadows: '#28141e',
    tintHighlights: '#ffded4',
    splitStrength: 0.14,
    vignette: 0.26,
  },
  // ---- CINEMA UPGRADE PRESETS (Rick's Clips Grade) ----
  'cinema-sunset': {
    exposure: 1.06,
    bloomStrength: 0.42,
    bloomThreshold: 0.92,
    bloomRadius: 0.48,
    saturation: 1.22,
    contrast: 1.15,
    tintShadows: '#261c3d',
    tintHighlights: '#ffcf86',
    splitStrength: 0.20,
    vignette: 0.28,
  },
  'cinema-sky': {
    exposure: 1.07,
    bloomStrength: 0.34,
    bloomThreshold: 0.96,
    bloomRadius: 0.42,
    saturation: 1.18,
    contrast: 1.13,
    tintShadows: '#122645',
    tintHighlights: '#fff6e0',
    splitStrength: 0.16,
    vignette: 0.22,
  },
  'cinema-hangar': {
    exposure: 1.03,
    bloomStrength: 0.38,
    bloomThreshold: 0.90,
    bloomRadius: 0.44,
    saturation: 1.15,
    contrast: 1.18,
    tintShadows: '#141e30',
    tintHighlights: '#ffdfa8',
    splitStrength: 0.18,
    vignette: 0.36,
  },
  'cinema-cutaway': {
    exposure: 1.05,
    bloomStrength: 0.48,
    bloomThreshold: 0.82,
    bloomRadius: 0.46,
    saturation: 1.24,
    contrast: 1.20,
    tintShadows: '#0e172a',
    tintHighlights: '#e8f5ff',
    splitStrength: 0.16,
    vignette: 0.34,
  },
};

export function createPostPipeline(renderer, scene, camera, width = 1080, height = 1920) {
  const rt = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1);
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.30,
    0.42,
    1.28
  );
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const gradePass = new ShaderPass(GradeVignetteGrainShader);
  composer.addPass(gradePass);

  function applyPreset(presetName, frameIndex, flashAmount = 0, flashColor = '#fff5d6') {
    const p = LIGHTING_GRADE_PRESETS[presetName] || LIGHTING_GRADE_PRESETS['chamber-cold'];
    renderer.toneMappingExposure = p.exposure;
    bloomPass.strength = p.bloomStrength;
    bloomPass.threshold = p.bloomThreshold;
    bloomPass.radius = p.bloomRadius;
    gradePass.uniforms.uSaturation.value = p.saturation;
    gradePass.uniforms.uContrast.value = p.contrast;
    gradePass.uniforms.uTintShadows.value.set(p.tintShadows);
    gradePass.uniforms.uTintHighlights.value.set(p.tintHighlights);
    gradePass.uniforms.uSplitStrength.value = p.splitStrength;
    gradePass.uniforms.uVignette.value = p.vignette;
    gradePass.uniforms.uFrame.value = frameIndex;
    gradePass.uniforms.uFlash.value = flashAmount;
    gradePass.uniforms.uFlashColor.value.set(flashColor);
  }

  function render(targetScene, targetCamera) {
    renderPass.scene = targetScene;
    renderPass.camera = targetCamera;
    composer.render();
  }

  return { composer, renderPass, bloomPass, gradePass, applyPreset, render };
}
