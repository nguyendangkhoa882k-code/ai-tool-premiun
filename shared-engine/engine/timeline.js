import * as THREE from 'three';
import { createRenderer, createStylizedEnvMap } from './renderer.js';
import { createPostPipeline } from './post.js';
import { createCamera, applyCameraForShot } from './camera.js';
import { StickmanCharacter } from './characters/Character.js';
import { updateInkBoil } from './materials/painted.js';
import { CaptionOverlay } from './captions.js';
import { RobloxOverlay } from './roblox/overlays.js';
import { buildTestChamber } from './sets/testChamber.js';
import { clamp, hashString } from './prng.js';

const BUILTIN_SETS = {
  testChamber: buildTestChamber,
};

async function loadEpisodeSets(film, filmUrl) {
  const builders = { ...BUILTIN_SETS };
  const baseUrl = new URL('.', new URL(filmUrl, location.href)).href;

  // Optional single set module: "setModule": "./set.js" (exports buildSet or SETS map)
  if (film.setModule) {
    const mod = await import(new URL(film.setModule, baseUrl).href);
    if (mod.SETS) Object.assign(builders, mod.SETS);
    if (typeof mod.buildSet === 'function') builders.custom = mod.buildSet;
    if (typeof mod.default === 'function') builders.custom = mod.default;
  }

  // Optional map of named set modules: "setModules": { "vaultRoom": "./vaultRoom.js" }
  if (film.setModules && typeof film.setModules === 'object') {
    for (const [name, relPath] of Object.entries(film.setModules)) {
      const mod = await import(new URL(relPath, baseUrl).href);
      const fn = mod[name] || mod.buildSet || mod.default || (mod.SETS && mod.SETS[name]);
      if (typeof fn === 'function') builders[name] = fn;
    }
  }
  return builders;
}

export async function initEngine({ webglCanvas, captionCanvas, compositeCanvas, filmUrl }) {
  const res = await fetch(filmUrl);
  if (!res.ok) throw new Error(`Failed to fetch ${filmUrl}: ${res.status}`);
  const film = await res.json();

  const W = film.width || 1080;
  const H = film.height || 1920;
  const FPS = film.fps || 30;
  const totalFrames = Math.round((film.duration || 10.0) * FPS);

  const renderer = createRenderer(webglCanvas, W, H);
  const envMap = createStylizedEnvMap(renderer);
  const camera = createCamera(W, H);

  const prevCanvas = document.createElement('canvas');
  prevCanvas.width = W;
  prevCanvas.height = H;
  const prevCtx = prevCanvas.getContext('2d');

  compositeCanvas.width = W;
  compositeCanvas.height = H;
  const compCtx = compositeCanvas.getContext('2d');

  const isRoblox = film.style === 'roblox';
  const captionOverlay = isRoblox ? null : new CaptionOverlay(captionCanvas, W, H);
  const robloxOverlay = isRoblox ? new RobloxOverlay(captionCanvas, W, H) : null;
  const setBuilders = await loadEpisodeSets(film, filmUrl);

  const boilRegistry = [];
  const setsMap = new Map();
  const setActorsMap = new Map();

  for (const shot of film.shots) {
    const setName = shot.set || 'custom';
    if (!setsMap.has(setName)) {
      const builder = setBuilders[setName];
      if (!builder) throw new Error(`Unknown set "${setName}". Available: ${Object.keys(setBuilders).join(', ')}`);
      const built = builder(boilRegistry);
      built.scene.environment = envMap;
      built.scene.environmentIntensity = isRoblox ? 0.30 : 0.38;
      setsMap.set(setName, built);

      const actorMap = new Map();
      if (!isRoblox) {
        for (const [castId, castSpec] of Object.entries(film.cast || {})) {
          const ch = new StickmanCharacter(castId, castSpec);
          ch.root.visible = false;
          built.scene.add(ch.root);
          actorMap.set(castId, ch);
        }
      }
      setActorsMap.set(setName, actorMap);
    }
  }

  const firstSetName = film.shots[0].set || 'custom';
  const firstScene = setsMap.get(firstSetName).scene;
  const post = createPostPipeline(renderer, firstScene, camera, W, H);

  function findShotIndex(t) {
    for (let i = 0; i < film.shots.length; i++) {
      const s = film.shots[i];
      if (t >= s.t0 && t < s.t1) return i;
    }
    return film.shots.length - 1;
  }

  function renderSingleShot(shot, globalTime, frameIndex, flashAmount = 0, flashColor = '#fff5d6') {
    const setName = shot.set || 'custom';
    const built = setsMap.get(setName);
    const actorMap = setActorsMap.get(setName);
    const localTime = clamp(globalTime - shot.t0, 0, Math.max(shot.t1 - shot.t0, 0.001));
    const duration = Math.max(shot.t1 - shot.t0, 0.001);

    for (const ch of actorMap.values()) ch.root.visible = false;
    for (const aSpec of shot.actors || []) {
      const ch = actorMap.get(aSpec.id);
      if (!ch) continue;
      ch.root.visible = true;
      ch.root.position.set(aSpec.pos[0], aSpec.pos[1], aSpec.pos[2]);
      ch.root.scale.setScalar(aSpec.scale ?? 1.0);
    }

    applyCameraForShot(camera, shot, localTime, duration, frameIndex, hashString(shot.id));
    built.update(localTime, actorMap, frameIndex, globalTime, shot);

    for (const aSpec of shot.actors || []) {
      const ch = actorMap.get(aSpec.id);
      if (!ch) continue;
      ch.update(aSpec, localTime, FPS, camera, built.lightingCtx);
    }

    updateInkBoil(boilRegistry, frameIndex);
    post.applyPreset(shot.lighting || 'chamber-cold', frameIndex, flashAmount, flashColor);
    post.render(built.scene, camera);
  }

  let showDebug = false;

  function renderFrame(frameIndex) {
    const f = clamp(Math.round(frameIndex), 0, totalFrames - 1);
    const t = f / FPS;
    const idx = findShotIndex(t);
    const shot = film.shots[idx];
    const localT = t - shot.t0;

    const trans = shot.transitionIn || 'cut';
    let flashAmount = 0;
    const flashColor = shot.flashColor || '#fff7d6';

    if (trans === 'flashCut') {
      const flashDur = 2 / FPS;
      if (localT < flashDur) {
        flashAmount = 0.85 - (localT / flashDur) * 0.40;
      } else if (localT < flashDur * 2.6) {
        flashAmount = (1.0 - (localT - flashDur) / (flashDur * 1.6)) * 0.30;
      }
    }

    if (isRoblox) {
      renderSingleShot(shot, t, f, flashAmount, flashColor);
      robloxOverlay.applyScreenFx(compCtx, webglCanvas, {
        time: t,
        fps: FPS,
        impactFrames: film.impactFrames || [],
        glitchCuts: film.glitchCuts || [],
        gradeDim: shot.gradeDim ?? film.gradeDim ?? 0.84,
      });
      robloxOverlay.render({
        time: t,
        fps: FPS,
        karaokeChunks: film.karaokeChunks || [],
        statCards: film.statCards || [],
        quizzes: film.quizzes || [],
        ctaCard: film.ctaCard || null,
        showDebug,
        shotId: shot.id,
        frameIndex: f,
      });
      compCtx.drawImage(captionCanvas, 0, 0, W, H);
      return;
    }

    if (trans === 'dissolve' && idx > 0) {
      const dissDur = (shot.dissolveFrames ?? 8) / FPS;
      if (localT < dissDur) {
        const prevShot = film.shots[idx - 1];
        renderSingleShot(prevShot, t, f, 0);
        prevCtx.clearRect(0, 0, W, H);
        prevCtx.drawImage(webglCanvas, 0, 0, W, H);

        renderSingleShot(shot, t, f, 0);
        const alpha = clamp(localT / dissDur, 0, 1);
        compCtx.clearRect(0, 0, W, H);
        compCtx.globalAlpha = 1;
        compCtx.drawImage(prevCanvas, 0, 0, W, H);
        compCtx.globalAlpha = alpha;
        compCtx.drawImage(webglCanvas, 0, 0, W, H);
        compCtx.globalAlpha = 1;
      } else {
        renderSingleShot(shot, t, f, flashAmount, flashColor);
        compCtx.clearRect(0, 0, W, H);
        compCtx.drawImage(webglCanvas, 0, 0, W, H);
      }
    } else {
      renderSingleShot(shot, t, f, flashAmount, flashColor);
      compCtx.clearRect(0, 0, W, H);
      compCtx.drawImage(webglCanvas, 0, 0, W, H);
    }

    captionOverlay.render({
      time: t,
      fps: FPS,
      captions: film.captions || [],
      quizzes: film.quizzes || [],
      stamps: film.stamps || [],
      truthTally: film.truthTally || null,
      iris: film.endIris || null,
      showDebug,
      shotId: shot.id,
      frameIndex: f,
    });
    compCtx.drawImage(captionCanvas, 0, 0, W, H);
  }

  return {
    film,
    fps: FPS,
    width: W,
    height: H,
    totalFrames,
    renderFrame,
    compositeCanvas,
    setDebug(v) { showDebug = !!v; },
    grabDataUrl(mime = 'image/jpeg', quality = 0.95) {
      return compositeCanvas.toDataURL(mime, quality);
    },
  };
}
