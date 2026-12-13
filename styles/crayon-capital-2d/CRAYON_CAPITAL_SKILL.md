# Crayon Capital 2D Explainer: Master Skill Blueprint (Antigravity + Claude Code)

> **How to use:** Read this entire file and inspect the extracted stills in `styles/crayon-capital-2d/refs/` before writing any code. Measured from `@crayon_capital` top viral videos (`HawmGu7oNrc` — 4.33M views, `1GowFTjbUnk` — 2.56M views).

---

## 0. The Look in One Paragraph

Widescreen **1920×1080 (16:9), 30 fps** 2D vector animation explaining complex finance, business, and tech stories (*"___ Explained Like You're 5"*). The cast are **dressed 2D stickmen** (oversized round heads with distinct vector hair, cel-shaded capsule torsos wearing recognizable outfits like suits/dresses/polos, single-stroke curved black stick limbs, minimalist dot eyes) acting inside **clean, flat-shaded, black-outlined 2D illustrated scenes**. Short dramatized dialogues pop next to speakers as **handwritten white comic text with black outlines and a short white pointer tick** — no narration subtitles.

---

## 1. Script & Storytelling Formula (Measured from `HawmGu7oNrc` & `1GowFTjbUnk`)

- **Pacing:** ~155–170 WPM narration alternating with acted 2-character mini-skits. Works for both **long-form (10–18 min)** and **condensed 60–90 s explainers**.
- **Opening Cold-Open Hook (0–18 s):**
  1. Lead with an absurd contrast or irony (*"He lied about $1 stocks, made millions, and only served 22 months in jail."*).
  2. State the thesis (*"This is the story of [Name], the [archetype] who [paradox]."*).
  3. Twist kicker (*"And the wildest part? People still cheer for him."*).
- **Chapter Datelines & Mini-Skits:**
  - Jump into origin scenes with a clean place + year beat (*"Bayside, Queens, 1962."*).
  - Every 30–60 s, cut from narrator exposition into a **5–15 s acted dialogue** between two dressed stickmen to dramatize the hustle, pitch, or failure.
- **Voice Devices:** Punchy rule-of-three lists (*"No trucks, no storage, no clue"*), dry meta-asides (*"Yes, really."*), visual metaphors (chessboard vs Capitol dome for geopolitical power plays, sticky notes for life milestones).

---

## 2. Character Spec: Dressed 2D Stickmen (Measured from `refs/`)

Draw as crisp vector geometry (`Canvas2D` / SVG / orthographic `Three.js` `ShapeGeometry`) — never blurry bitmaps:

| Part | Geometry & Proportions (Head diameter = `1.0 H`) | Fill & Outline |
|---|---|---|
| **Head** | Slightly wide oval (`1.05 W × 0.95 H`) | Protagonist/named leads: warm peach `#F5D6B2` with a soft 1-step right/bottom shadow crescent (`#DFBD97`). Secondary NPCs: clean white `#FFFFFF` with light grey shadow (`#E6E6E6`). Outline: `#111111`, **4.5–5.5 px** at 1080p. |
| **Hair / Hats** | Layered solid vector shape hugging top/sides of head (side-part swoop, wavy bob, straw hat, glasses) | Flat solid color (`#222222`, `#4D2E19`, `#D9B66C`) + 1–2 minimalist black ink hair-fold strokes. |
| **Torso (Dressed)** | Rounded bell/capsule (`0.95 H` wide × `1.25 H` tall), sitting directly below a tiny 3–4 px neck gap | Always **clothed** in flat-filled 2D outfits (navy suit + white collar + grey tie; cream polo + navy shorts; yellow sundress; plaid flannel) with a clean vertical 15% cel-shadow band on the shaded side. |
| **Arms** | Single smooth quadratic Bézier black stroke (`5–6 px`, round caps), NO elbows or fingers | Gestures animate by bending control points + snapping end points onto props (brochures, coolers, pens, cups). |
| **Legs & Feet** | Two straight/slightly bowed black strokes (`0.9 H` tall) with tiny horizontal L-tick feet | Rest on a soft semi-transparent oval ground shadow (`rgba(0,0,0,0.22)`). |
| **Face** | Two solid black oval dot eyes, tiny curved brows, instant-swap mouth (`line`, `smile`, `frown`, `open-white-D` talking mouth, `closed-sleep` arcs + dark eye bags) | Swaps instantaneously on spoken beats (never slow tweening). |

---

## 3. Environments, Lighting & Transitions (Measured from `refs/`)

- **2D Illustrated Backgrounds:** Every object (curtains, boardwalk planks, coolers, suburban siding, diner booths, desks, books, Capitol dome, chess pieces) has a **consistent crisp black ink outline (`3–4 px`)** and **2-tone flat cel shading** (base color + 1 hard shadow tone, zero photoreal noise).
- **Atmospheric Lighting Overlays:**
  - Stage scenes: diagonal soft translucent white spotlight cones + colorful confetti pills (`ref 01`).
  - Dramatic/geopolitical metaphors: desaturated slate-blue sky (`#23333D`), dark billowing cartoon storm clouds framing the top edge, high-contrast black/cream chessboard foreground (`ref 14`).
  - Night study / grind scenes: deep navy wall (`#223552`), moonlit window, warm desk wood (`#7A4E31`), bright yellow sticky notes (`#F2C929`) carrying 2-word story beats (`STUDY HARD`, `SURVIVE LIFE`, `ref 16`).
- **Transitions:** Clean hard cuts between dialogue beats, **0.4–0.6 s cross-dissolves** between montage memories (`ref 12`), and smooth slow camera pans/zooms (`scale 1.0 → 1.08`) so no frame ever sits completely frozen.

---

## 4. Typography & On-Screen Text

- **NO narration subtitles.** Keep the screen clean like an animated short film.
- **Acted Dialogue Callouts (`refs 03, 06`):** Placed floating near the speaking character's upper-left or upper-right head:
  - Playful bold comic/handwritten italic font (e.g., *Patrick Hand / Comic Neue / Caveat Brush* or Vietnamese-safe handwritten bold font), pure white `#FFFFFF` with thick `#111111` stroke (`7–9 px`).
  - A **short solid white diagonal pointer tick** pointing from the text toward the character's head (no bulky speech bubble box).
- **In-World Prop Text (`refs 03, 06, 16`):** Simple hand-lettered dark ink text on signs, brochures, book covers, and yellow sticky notes (`ICE`, `USDA PRIME`, `STUDY HARD`).

---

## 5. Technical Pipeline & Multi-Agent Speedup (100% Free Code)

- **Engine:** Deterministic HTML5 Canvas2D / SVG-to-Canvas (or orthographic Three.js) `renderFrame(frameIndex)` exported via Puppeteer + FFmpeg (`1920×1080 @ 30fps`, H.264 CRF 20, AAC 192k `-14 LUFS`).
- **v2 Multi-Agent Tip:** During initial demo creation, parallelize **character sheet / rig**, **2D scene plates**, and **audio + lip-sync timeline** across agents to build faster, then revert to single-agent execution for long episodes to conserve tokens.

---

## 6. QA & v2 Critique Agent Gate (15–20 s Demo First)

Render a **15–20 second demo** (cold-open beat + one 2-character dialogue skit) and run `.agents/skills/critique-video/SKILL.md` / `.claude/agents/video-critic.md`:
- [ ] **100% 2D consistency:** Uniform black ink outline weights across characters and backgrounds; zero stray 3D gradients or photoreal textures.
- [ ] **Dressed silhouettes:** Every named character has distinct hair + clothed torso + readable prop — never bare default stick figures.
- [ ] **Hand motion & zero clipping:** Curved stick arms hold props cleanly and gesture during dialogue without awkward intersections or detached strokes.
- [ ] **Dialogue callouts:** Floating comic text + white pointer tick sit cleanly away from faces and stay on screen long enough to read.
- [ ] **Originality:** Original script, original visual metaphors, zero copied brand logos except when factually required by a real business story.

---

## 7. Reference Stills Index (`refs/`)

- `HawmGu7oNrc` (*Wolf of Wall Street Explained Like You're 5*): Red curtain spotlight + confetti hero shot, boardwalk lemonade/ice stand + floating dialogue text, door-to-door brochure pitch + open-D talking mouth, office/Wall Street skits.
- `1GowFTjbUnk` (*NVIDIA Explained Like You're 5*): Diner table cross-dissolve transition, dark geopolitical chessboard + Capitol dome storm clouds, late-night desk with `STUDY HARD` / `SURVIVE LIFE` sticky notes.
