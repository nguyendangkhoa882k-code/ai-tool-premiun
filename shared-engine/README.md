# Shared Stickman 3D Engine — Low-Token Episode Guide

Create any new 1080×1920 @ 30fps episode under `episodes/<slug>/` with **only 3 files** (never copy or edit `shared-engine/`):

1. `script_vo.json` — Vietnamese narration chunks (`vi-VN-NamMinhNeural`, cached per chunk in `audio/_cache/`):
```json
{
  "voice": "vi-VN-NamMinhNeural",
  "rate": "+6%",
  "pause_sec": 0.0,
  "max_duration": 178.0,
  "parts": [
    ["Câu 1-2...", "Câu 3-4..."]
  ]
}
```
*(Keep 2m30–3m00 Vietnamese scripts to ~620–700 words/syllables at `rate: "+6%"`; `vo_namminh.py` caps `atempo` at `1.08x` so narration never sounds rushed.)*
2. `set.js` *(optional if reusing built-in `testChamber`)* — export `buildSet(boilRegistry)` returning `{ scene, lightingCtx, update(localTime, actorMap, frameIndex, globalTime, shot) }`. Import shared helpers with `@engine/`:
   - `import * as THREE from 'three';`
   - `import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';`
   - `import { createPaintedMaterial, createSignTexture, addInkOutline } from '@engine/materials/painted.js';`
   - `import { createGodRayMesh, createParticleField, createFloorCracks, createDebrisBurst, createImpactBurst } from '@engine/fx/fx.js';`
   - `import { mulberry32, clamp, lerp, easeOutBack, easeOutCubic, easeInOutSine } from '@engine/prng.js';`
3. `build_film.py` — import `find_phrase_t0`, `group_captions` from `shared-engine/pipeline/vo_namminh.py` (`sys.path`), read `audio/word_timings.json`, write `film.json` (`"vo": "audio/mix.wav"`, `"setModule": "./set.js"` or `"set": "testChamber"`) and `audio/sfx_events.json`.

## Built-in Vocabulary (no need to read engine source!)
- **Poses (`poses.js`):** `stand`, `startled-wake`, `hand-on-hip`, `think-chin`, `inspect-hands`, `look-up-awe`, `point-up`, `lean-inspect`, `point-left`, `shout-with-fist-up`, **`walk`, `run`, `laugh`, `sit`, `crouch-inspect`, `pull-rip`, `shrug-dismiss`, `panic-brace`**
- **Faces (`faces.js`):**
  - `eyes`: `dot`, `smug`, `wide`, `happy`, `squint`, `side`, `sleep`
  - `brows`: `flat`, `raised`, `angry`, `worried`, `one-up`
  - `mouth`: `line`, `smirk`, `o`, `open-shout`, `grin-teeth`, `grimace`, `talk-a`, `talk-o`
  - `extras`: `glasses`, `sunglasses`, `sweat-drop`, `blush`, `stress-lines`
- **Held Props (`Character.js`):** `golden-key`, `arrow-key`, `ticket`, `pencil`, **`newspaper`, `blueprint`, `wrench`, `coffee-cup`**
- **Outfits / Hair / Hats (`cast`):** `outfit`: `hoodie` | `jacket` | **`suit-tie` | `engineer` | `pilot` | `lab-coat`**; `hair`: `tuft-brown` | `side-part-black`; `hat`: **`top-hat` | `engineer-cap` | `hard-hat` | `pilot-cap` | `beanie-red` | `crown`**
- **Lighting Presets (`post.js`):** `chamber-cold`, `chamber-alert`, `chamber-macro`, `canteen-spotlight`, `vault-gold`, **`cinema-sunset`, `cinema-sky`, `cinema-hangar`, `cinema-cutaway`**
- **Cinema VFX (`@engine/fx/fx.js`):** `createGodRayMesh`, `createParticleField`, `createFloorCracks`, `createDebrisBurst`, `createImpactBurst`, **`createSmokePlume`, `createExplosionCloud`, `createStreakField`, `createPaintedClouds`, `createStressCracks`, `createGroundBlobShadow`**
- **Camera Moves (`camera.js`):** `pushIn`, `revealPullback`, `trackWith`, `snapZoom` (`triggerAt`, `handheld`, `shakeAfter`, `shakeDecay`, `handheldAmp`, `arcDeg`, `lens`/`lensFrom`/`lensTo`)
- **Transitions:** `cut`, `flashCut` (`flashColor`), `dissolve` (`dissolveFrames`)
- **Overlays in `film.json`:**
  - `quizzes`: `[{ id, t0, t1, title, question, choices: [{ label, bg, border }] }]`
  - `stamps`: `[{ text, t0, t1, cx, cy, rotDeg }]`
  - `truthTally`: `{ t0, t1, title, rows: [{ dot, name, quote, res, ok }] }`
  - `endIris`: `{ start, end, cx, cy }`
- **SFX (`audio/sfx_events.json`):** `boom`, `whoosh`, `tick`, `tick_low`, `quiz_beep`, `quiz_beep_urgent`, `buzzer`, `slam`, `intercom`, `metal`, `glint`, `scratch`, `fanfare`, `pop`, **`jet_roar`, `paper_rip`, `metal_creak`, `explosion`, `crowd_laugh`, `riser`, `glass_crack`, `camera_shutter`, `wind_gust`, `chime_reveal`**; `music_style`: `thriller` | `curious` | **`cinema`** (`clock_ticks: false` recommended for cinema narrative!)

## Commands (Two-Step Low-Token Workflow)
```powershell
# Step 1: Prep VO + film.json + audio mix + ONE compact 12-tile QA sheet (out/qa.jpg)
python shared-engine/pipeline/run_episode.py episodes/<slug> --qa

# Step 2 (after inspecting out/qa.jpg): Export ONE social-ready MP4 (1080x1920, 30fps, CRF 20, -14 LUFS)
python shared-engine/pipeline/run_episode.py episodes/<slug> --render --skip-prep
```
