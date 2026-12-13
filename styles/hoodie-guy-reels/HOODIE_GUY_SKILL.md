# Hoodie Guy Style Reels: Master Skill Blueprint (Antigravity + Claude Code)

> **How to use:** Read this entire file and inspect the 22 extracted stills in `styles/hoodie-guy-reels/refs/` before writing any code. Built from frame-by-frame analysis of `@hoodieguystories` top viral shorts (51.6M & 50.4M views).
> **Voiceover-Only House Rule (from REAS v2):** Exclude the original creator's live-action human host in a grey hoodie. Our 1-of-1 version uses clean voiceover (`vi-VN-NamMinhNeural` at `+6%` for Vietnamese, or snappy comedic voice for English) + real photographic/stock cutouts + expressive 2D cartoon faces/eyes composited cleanly on top.

---

## 0. The Look in One Paragraph

Vertical **1080×1920, 30 fps** comedic explainer/skit shorts where **photorealistic animals, real-world cutout objects, and photorealistic human bodies** are brought to life with **bold, hand-drawn 2D cartoon faces and oversized googly eyes + thick flat eyebrows** composited right on top. The humor lives in the contrast between National-Geographic-grade real imagery and deadpan/unhinged 2D cartoon facial expressions, snappy Gen-Z/everyday phrasing, and tight visual gags.

---

## 1. Two Proven Script Formats (Measured from 50M+ View Refs)

### Format A — Escalating Listicle Explainer (`GMNw3SjJCg0`, 65 s, ~205 words, ~190 WPM)
- **Hook (0–3 s):** Direct superlative list promise: *"These are four [subjects] with the most [extreme adjective]..."* (Vietnamese: *"Đây là 4 loài [X] có số phận thảm nhất hành tinh..."*).
- **4 Escalating Entries (~13–16 s each):**
  1. `First is...` (weird/unfair baseline)
  2. `Next is...` (existential loop / absurd twist)
  3. `But even worse is...` (brutal/shocking escalation)
  4. `Then lastly...` (bleakest punchline + absurd number: *"for over 400 years"*)
- **Voice & Perspective:** Second-person immersive (*"You hatch from an egg... you wait underground for 17 years... you float aimlessly..."*), zero fluff, zero intro/outro CTA.

### Format B — Historical / Animal Dialogue Skit (`5Q9tiox6n1M`, 60 s, fast back-and-forth)
- **Top Title Pill (0–3 s):** Rounded black pill at top-center (`"How humans and dogs became friends..."`).
- **Structure:** Opens mid-conflict (*"Hey, BACK OFF. This is my kill."*), rapid 1–3 s shot/reverse-shot between real-photo animals wearing cartoon eyes and real-bodied humans wearing hand-drawn 2D heads, using modern casual slang in prehistoric/historical settings, ending on an ironic payoff line.

---

## 2. Visual Compositing Grammar (Measured from `refs/`)

### 2.1 Animal Face Overlay System (refs `01`, `12`, `16`, `20`)
- **Base layer:** Real high-res photograph or masked PNG cutout of the animal (`wolf`, `anglerfish`, `jellyfish`, `shark`, `spider`, etc.) over a softly blurred photographic habitat background (tundra, deep-sea teal gradient `#083446 → #03151e`, forest floor).
- **Cartoon Eyes (`Canvas2D` / SVG vector layer tracked to animal head):**
  - Oversized crisp white circular/oval sclera (`#FFFFFF`) with a soft dark-grey outer shadow/rim (`3–4 px`, `#2b2b2b` + subtle drop shadow so eyes sit *on* the fur/skin instead of looking flatly pasted).
  - Small solid black pupils (`#0D0D0D`, ~22–28% of eye diameter) that snap instantaneously toward the speaker, camera, or threat (never slow linear sliding).
  - **Signature Thick Eyebrows / Droopy Lids:** Rounded rectangular flat brown/charcoal bars (`#4A3E35` or `#3D352E`, corner radius 40%) placed directly above or slicing across the top 35% of the eye:
    - *Angry / territorial:* inward V-slant (`±18°`, ref `01`).
    - *Depressed / deadpan:* flat or outer-drooping heavy lids covering top 40% of eye (refs `12`, `16`, `20`).
    - *Shocked:* wide white circles, tiny pinpoint pupils, raised thin brows.
    - *Crying / begging:* glossy oversized pupils + shimmering animated tear drops rolling down the snout.

### 2.2 Human Head-Swap System (refs `04`, `08`)
- **Base body:** Real photographic torso/costume (fur coat, suit, medieval tunic, modern jacket) with real hands holding real props (spear, coffee, phone) over a shallow-DOF real landscape.
- **2D Hand-Drawn Head Overlay:** Replaces the real head cleanly at the collar:
  - Thick slightly uneven black ink outline (`4–6 px`, `#111111`), warm flat skin fill (`#B89572` / `#D9B391`), simple shadow crease under brows and nose bridge, dark solid hair/beard silhouette with stray sketchy hair strokes.
  - Exaggerated wide oval eyes with tiny pupils + mouth-swap rig (`closed-frown`, `open-yell`, `smirk`, `talk-a`, `talk-o`) swapped instantaneously on audio amplitude/phonemes (no mushy morphing).

### 2.3 Motion & Cut Rhythm (Code-Only deterministic Canvas2D / Three.js)
- **No static slides:** Every cutout subject floats/bobs (`sin(t * 2.2) * 8 px`), tilts gently (`±2°`), or does snappy 3-frame squash-and-stretch pops (`easeOutBack`) on entrance and comedic beats.
- **Background motion:** Slow Ken Burns drift (`scale 1.0 → 1.07`) + floating ambient particles (tiny blurred underwater bubbles, dust motes, embers).
- **Hard cuts every 1.2–2.8 s** (or instant punch-in zoom `1.0 → 1.25×` on a punchline word with a subtle camera shake).

---

## 3. Typography & Caption Rules (Measured from `refs/`)

- **Format A (Listicle):** Single bold word (or 1–2 short words) centered in the **upper third (`y ≈ 16–20%`)**, rounded bold sans-serif (`Be Vietnam Pro ExtraBold` / `Poppins ExtraBold`, white `#FFFFFF`, heavy black stroke `10–14 px` at 1080w). Keeps the centered animal completely unobstructed.
- **Format B (Dialogue Skit):**
  - Opening hook title pill at `y ≈ 11–16%`: solid black rounded container (`rgba(0,0,0,0.88)`, `border-radius: 18 px`), crisp white bold text, shown for first 2.5–3 s only.
  - Spoken dialogue captions at `y ≈ 72–76%`: short 3–6 word line, white bold sans-serif with thick black outline.
- **Vietnamese Adaptation:** Use `shared-engine/fonts/BeVietnamPro-ExtraBold.ttf` with proper diacritic spacing and `vi-VN-NamMinhNeural` (`+6%`).

---

## 4. Technical Stack & Asset Sourcing (100% Free)

- **Renderer:** Deterministic HTML5 Canvas2D or Three.js orthographic layer composer (`renderFrame(i)` → Puppeteer → FFmpeg `1080×1920 @ 30fps`, H.264 CRF 20, AAC 192k `-14 LUFS`).
- **Real Photos / Cutouts:** Fetch CC0 / royalty-free photos from **Wikimedia Commons**, **Pexels**, **Unsplash**, or **Pixabay**; remove subject background locally (Python `rembg` / alpha mask) for clean floating cutouts over blurred habitat plates. Log sources in `CREDITS.md`.
- **SFX & Music:** Subtle comedic underscore (`-16 dB` under VO) + crisp pop/boing/whoosh/bubble/record-scratch SFX timed to every eye snap and subject entrance.

---

## 5. QA & v2 Critique Agent Gate (15-Second Demo First)

Before rendering a full 60 s reel, produce a **15-second demo** (hook + 1 complete animal/human beat) and run `.agents/skills/critique-video/SKILL.md` / `.claude/agents/video-critic.md`:
- [ ] **No live-action hoodie host:** Background is clean atmospheric habitat; no webcam silhouette clutter.
- [ ] **Face tracking & integration:** Eyes/brows/2D heads align accurately to the real animal eyes/human neck with soft drop shadows — never floating awkwardly off the face or clipping past the frame.
- [ ] **Expression cadence:** Eyes/brows/mouth swap on every beat/clause (never frozen > 1.5 s).
- [ ] **Caption clearance:** Upper-third single-word captions (Format A) or lower-third dialogue lines (Format B) never cover the animal's eyes or cartoon face.
- [ ] **Originality:** Zero reference channel branding, audio rips, or copied scripts.

---

## 6. Reference Stills Index (`refs/`, 22 frames)

- `01–11` (`5Q9tiox6n1M` — *"How Dogs Became Our Friends..."*): Title pill, wolf angry cartoon eyes, prehistoric human real-body + 2D sketchy cartoon head swap, shot/reverse-shot dialogue framing.
- `12–22` (`GMNw3SjJCg0` — *"Animals With Depressing Lives..."*): Deep-sea gradient habitat, deadpan half-lidded eyes on anglerfish / immortal jellyfish / Greenland shark, upper-third single-word black-stroked captions, bubble particle depth.
