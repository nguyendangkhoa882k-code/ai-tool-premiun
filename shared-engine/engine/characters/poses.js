import { lerp, clamp, easeOutBack } from '../prng.js';

export const POSES = {
  stand: {
    bodyOffset: [0, 0],
    bodyTilt: 0,
    squash: 1.0,
    headOffset: [0, 0],
    headTilt: 0,
    leftArm: [-0.24, 1.14, -0.40, 0.92, -0.34, 0.70],
    rightArm: [0.24, 1.14, 0.40, 0.92, 0.34, 0.70],
    leftLeg: [-0.11, 0.64, -0.13, 0.32, -0.14, 0.03],
    rightLeg: [0.11, 0.64, 0.13, 0.32, 0.14, 0.03],
  },
  'startled-wake': {
    bodyOffset: [0, 0.02],
    bodyTilt: -0.07,
    squash: 1.06,
    headOffset: [-0.02, 0.02],
    headTilt: 0.08,
    leftArm: [-0.24, 1.14, -0.46, 1.18, -0.50, 1.38],
    rightArm: [0.24, 1.14, 0.46, 1.16, 0.52, 1.34],
    leftLeg: [-0.11, 0.64, -0.18, 0.32, -0.22, 0.03],
    rightLeg: [0.11, 0.64, 0.18, 0.32, 0.22, 0.03],
  },
  'hand-on-hip': {
    bodyOffset: [0, 0],
    bodyTilt: 0.04,
    squash: 1.0,
    headOffset: [0, 0],
    headTilt: -0.05,
    leftArm: [-0.24, 1.14, -0.46, 0.96, -0.26, 0.78],
    rightArm: [0.24, 1.14, 0.46, 0.96, 0.26, 0.78],
    leftLeg: [-0.11, 0.64, -0.14, 0.32, -0.16, 0.03],
    rightLeg: [0.11, 0.64, 0.14, 0.32, 0.16, 0.03],
  },
  'think-chin': {
    bodyOffset: [0, 0],
    bodyTilt: 0.05,
    squash: 0.99,
    headOffset: [0.02, 0.01],
    headTilt: -0.09,
    leftArm: [-0.24, 1.14, -0.34, 0.94, 0.08, 0.96],
    rightArm: [0.24, 1.14, 0.38, 1.02, 0.10, 1.28],
    leftLeg: [-0.11, 0.64, -0.14, 0.32, -0.16, 0.03],
    rightLeg: [0.11, 0.64, 0.14, 0.32, 0.16, 0.03],
  },
  'inspect-hands': {
    bodyOffset: [0, 0],
    bodyTilt: 0.03,
    squash: 1.01,
    headOffset: [0, -0.02],
    headTilt: -0.07,
    leftArm: [-0.24, 1.12, -0.42, 0.96, -0.24, 1.16],
    rightArm: [0.24, 1.12, 0.42, 0.96, 0.24, 1.16],
    leftLeg: [-0.11, 0.64, -0.14, 0.32, -0.16, 0.03],
    rightLeg: [0.11, 0.64, 0.14, 0.32, 0.16, 0.03],
  },
  'look-up-awe': {
    bodyOffset: [0, 0],
    bodyTilt: -0.05,
    squash: 0.98,
    headOffset: [0, 0.03],
    headTilt: 0.12,
    leftArm: [-0.24, 1.14, -0.38, 0.92, -0.30, 0.74],
    rightArm: [0.24, 1.14, 0.42, 1.04, 0.32, 1.26],
    leftLeg: [-0.11, 0.64, -0.13, 0.32, -0.14, 0.03],
    rightLeg: [0.11, 0.64, 0.13, 0.32, 0.15, 0.03],
  },
  'point-up': {
    bodyOffset: [0, 0],
    bodyTilt: -0.04,
    squash: 1.03,
    headOffset: [0, 0.02],
    headTilt: 0.10,
    leftArm: [-0.24, 1.14, -0.44, 0.96, -0.26, 0.78],
    rightArm: [0.24, 1.16, 0.44, 1.38, 0.42, 1.72],
    leftLeg: [-0.11, 0.64, -0.15, 0.32, -0.17, 0.03],
    rightLeg: [0.11, 0.64, 0.15, 0.32, 0.17, 0.03],
  },
  'lean-inspect': {
    bodyOffset: [0.06, -0.03],
    bodyTilt: 0.11,
    squash: 0.98,
    headOffset: [0.05, 0],
    headTilt: -0.10,
    leftArm: [-0.24, 1.12, -0.44, 0.96, -0.32, 0.76],
    rightArm: [0.24, 1.12, 0.48, 1.06, 0.62, 0.96],
    leftLeg: [-0.11, 0.64, -0.16, 0.32, -0.20, 0.03],
    rightLeg: [0.11, 0.64, 0.18, 0.32, 0.24, 0.03],
  },
  'point-left': {
    bodyOffset: [0, 0],
    bodyTilt: -0.06,
    squash: 1.02,
    headOffset: [-0.02, 0],
    headTilt: -0.06,
    leftArm: [-0.24, 1.15, -0.48, 1.24, -0.74, 1.28],
    rightArm: [0.24, 1.14, 0.46, 0.94, 0.26, 0.78],
    leftLeg: [-0.11, 0.64, -0.16, 0.32, -0.18, 0.03],
    rightLeg: [0.11, 0.64, 0.14, 0.32, 0.16, 0.03],
  },
  'shout-with-fist-up': {
    bodyOffset: [0, 0.02],
    bodyTilt: -0.05,
    squash: 1.06,
    headOffset: [0, 0.03],
    headTilt: 0.08,
    leftArm: [-0.24, 1.15, -0.46, 0.96, -0.28, 0.78],
    rightArm: [0.24, 1.16, 0.46, 1.42, 0.48, 1.78],
    leftLeg: [-0.11, 0.64, -0.18, 0.32, -0.22, 0.03],
    rightLeg: [0.11, 0.64, 0.18, 0.32, 0.22, 0.03],
  },
};

function lerpArr(a, b, t) {
  return a.map((v, i) => lerp(v, b[i], t));
}

export function interpolatePose(poseA, poseB, t) {
  return {
    bodyOffset: lerpArr(poseA.bodyOffset, poseB.bodyOffset, t),
    bodyTilt: lerp(poseA.bodyTilt, poseB.bodyTilt, t),
    squash: lerp(poseA.squash, poseB.squash, t),
    headOffset: lerpArr(poseA.headOffset, poseB.headOffset, t),
    headTilt: lerp(poseA.headTilt, poseB.headTilt, t),
    leftArm: lerpArr(poseA.leftArm, poseB.leftArm, t),
    rightArm: lerpArr(poseA.rightArm, poseB.rightArm, t),
    leftLeg: lerpArr(poseA.leftLeg, poseB.leftLeg, t),
    rightLeg: lerpArr(poseA.rightLeg, poseB.rightLeg, t),
  };
}

export function evaluateRig(actorSpec, localTime, fps = 30, charSeed = 1) {
  const cues = actorSpec.poses || [{ at: 0, pose: actorSpec.pose || 'stand' }];
  let activeIdx = 0;
  for (let i = 0; i < cues.length; i++) {
    if (localTime >= cues[i].at) activeIdx = i;
  }

  const curr = cues[activeIdx];
  const prev = activeIdx > 0 ? cues[activeIdx - 1] : curr;
  const snapDur = (curr.snapFrames ?? 4) / fps;
  const dt = localTime - curr.at;
  const poseA = POSES[prev.pose] || POSES.stand;
  const poseB = POSES[curr.pose] || POSES.stand;

  let rig;
  if (activeIdx === 0 || dt >= snapDur) {
    rig = interpolatePose(poseB, poseB, 1);
  } else {
    const u = easeOutBack(clamp(dt / snapDur, 0, 1), 1.6);
    rig = interpolatePose(poseA, poseB, u);
  }

  // Idle breathing (±1.5% squash at 0.4 Hz) + subtle head bob (seeded per character)
  const breath = Math.sin(localTime * Math.PI * 2 * 0.4 + charSeed * 1.7);
  rig.squash *= 1 + breath * 0.015;
  rig.headOffset[1] += breath * 0.008;

  return rig;
}
