import * as THREE from 'three';
import { clamp, lerp, easeInOutSine, easeOutExpo, valueNoise1D } from './prng.js';

// Compute vertical FOV in degrees from a 35mm-equivalent focal length on a 9:16 vertical sensor
export function fovFromLens(lensMm = 40) {
  // 35mm film vertical gate height for 9:16 framing ~ 36mm vertical sensor
  const sensorHeight = 36;
  return (2 * Math.atan(sensorHeight / (2 * lensMm)) * 180) / Math.PI;
}

export function createCamera(width = 1080, height = 1920) {
  const camera = new THREE.PerspectiveCamera(fovFromLens(40), width / height, 0.08, 180);
  return camera;
}

// Sealed camera evaluator: every shot moves continuously with zero static frames
export function applyCameraForShot(camera, shot, localTime, duration, frameIndex, shotSeed = 101) {
  const cam = shot.camera;
  const rawU = clamp(localTime / Math.max(duration, 0.001), 0, 1);

  let u;
  if (cam.move === 'snapZoom') {
    // Fast 4-frame punch-in near triggerAt (or shot start), then continued gentle push
    const triggerAt = cam.triggerAt ?? 0.35;
    if (localTime < triggerAt) {
      u = (localTime / Math.max(triggerAt, 0.01)) * 0.18;
    } else {
      const snapU = clamp((localTime - triggerAt) / 0.16, 0, 1); // ~5 frames snappy punch
      const restU = clamp((localTime - triggerAt - 0.16) / Math.max(duration - triggerAt - 0.16, 0.1), 0, 1);
      u = 0.18 + easeOutExpo(snapU) * 0.68 + restU * 0.14;
    }
  } else if (cam.move === 'revealPullback') {
    u = easeInOutSine(rawU);
  } else {
    u = easeInOutSine(rawU);
  }

  const from = cam.from || [0, 1.5, 4];
  const to = cam.to || from;
  const lookFrom = cam.lookFrom || cam.lookAt || [0, 1.2, 0];
  const lookTo = cam.lookTo || cam.lookAt || lookFrom;

  let px = lerp(from[0], to[0], u);
  let py = lerp(from[1], to[1], u);
  let pz = lerp(from[2], to[2], u);

  let lx = lerp(lookFrom[0], lookTo[0], u);
  let ly = lerp(lookFrom[1], lookTo[1], u);
  let lz = lerp(lookFrom[2], lookTo[2], u);

  // Subtle orbital arc around look target if arcDeg specified
  if (cam.arcDeg) {
    const ang = ((cam.arcDeg * (u - 0.5)) * Math.PI) / 180;
    const dx = px - lx;
    const dz = pz - lz;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    px = lx + dx * cos - dz * sin;
    pz = lz + dx * sin + dz * cos;
  }

  // Deterministic handheld camera tension shake (used on impacts/traps)
  let roll = cam.rollDeg ? (cam.rollDeg * Math.PI) / 180 : 0;
  if (cam.handheld) {
    const startShake = cam.shakeAfter ?? 0;
    if (localTime >= startShake) {
      const decay = cam.shakeDecay ? Math.exp(-(localTime - startShake) * cam.shakeDecay) : 1;
      const amp = (cam.handheldAmp ?? 0.045) * decay;
      const t = frameIndex * 0.42;
      px += valueNoise1D(t, shotSeed + 11) * amp;
      py += valueNoise1D(t + 7.3, shotSeed + 23) * amp;
      roll += valueNoise1D(t * 0.8 + 13.1, shotSeed + 37) * amp * 0.35;
    }
  }

  const lensFrom = cam.lensFrom ?? cam.lens ?? 40;
  const lensTo = cam.lensTo ?? cam.lens ?? lensFrom;
  const lens = lerp(lensFrom, lensTo, u);

  camera.fov = fovFromLens(lens);
  camera.updateProjectionMatrix();
  camera.position.set(px, py, pz);
  camera.lookAt(lx, ly, lz);
  if (roll !== 0) {
    camera.rotateZ(roll);
  }
}
