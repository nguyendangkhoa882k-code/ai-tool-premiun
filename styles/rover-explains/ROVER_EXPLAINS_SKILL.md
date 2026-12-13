# Rover Explains Style (Paper-Diorama 2.5D Lore Documentary): Master Skill Blueprint (Antigravity + Claude Code)

> **How to use:** Read this entire file and inspect the extracted stills in `styles/rover-explains/refs/` before writing any code. Built from frame-by-frame analysis of `@roverexplainsthings` breakout video `ZfffqOOlLAY` (**3.00M views on the channel's very first upload**, 23:56, 1920×1080).

---

## 0. The Look in One Paragraph

Widescreen **1920×1080 (16:9), 30 fps** cinematic **lineless 2.5D/3D paper-cutout diorama animation** (like a high-craft fusion of *South Park* puppet framing, *Kurzgesagt* flat color clarity, and *Three.js* soft-lit miniature theater sets). There are **no black ink outlines** on characters or environments: depth comes purely from **matte low-poly 3D diorama sets, layered color planes, real soft cast shadows, shallow depth-of-field bokeh, glowing practical lights, and floating snow/dust/ember particles**. Characters are compact, flat-shaded 2.5D puppets whose **oversized touching white eyes + expressive angled eyelids** deliver deadpan, tragic, and scheming acting.

---

## 1. Script & Storytelling Formula (Measured from `ZfffqOOlLAY`)

- **Opening Hook (0–38 s — Peak Paradox → Origin Question):**
  1. Open *in media res* at the subject's mythical peak (*"There is a throne at the center of the world... He is quite literally a god."*).
  2. Introduce the inexplicable contradiction (*"He could fix [his scarred face] with a single thought, but he hasn't."*).
  3. Ask the irresistible psychological question (*"So why would a man with the power to do anything keep the one thing he hates the most?"*).
  4. Bridge into the origin (*"To answer that, we have to leave the throne. We have to go back a long way..."*).
- **Narration Voice & Rhythm:**
  - Calm, literary, unhurried third-person storyteller (~150–160 WPM; Vietnamese `vi-VN-NamMinhNeural` at `+6%`).
  - Signature **parallel-contrast sentences**: *"Kings are usually born in castles. Victor von Doom was born in a tent."* / *"He could have checked the numbers, or he could throw Reed out of the room. He threw Reed out of the room."*
  - Alternates tender human detail, tragic sacrifice, hubris, and dry understatement (*"...because he turned out to be a genius, which definitely helped."*).

---

## 2. Character Spec: Lineless 2.5D Paper-Craft Puppets (Measured from `refs/`)

| Element | Specification |
|---|---|
| **Proportions** | Compact stylized puppet, **3.2–3.5 heads tall**. Large smooth oval head (`1.0 W × 0.92 H`), tiny semi-circular side ears, tapered trapezoidal torso, short limbs, small 4-fingered mitten hands (`refs 05, 07, 09, 11`), flat rounded shoes. |
| **No Black Outlines** | **Zero heavy black ink borders.** Shapes read through crisp flat-color value contrast, subtle bevel/extrusion shading (`2–4 cm` paper thickness in 3D), and delicate contact shadows where hair/collars/sleeves overlap. |
| **Signature Eyes** | **Huge paired white ovals** touching (or nearly touching) at the nose bridge (`~48%` of face width combined), rich colored irises (`#5C3B22`, `#3A6F8F`), dark pupils, subtle specular dot. **Heavy flat upper/lower eyelids** slice across the ovals to snap between emotions: `deadpan-flat` (`ref 03`), `sad-slanted` (`ref 07`), `angry-squeezed` (`ref 05`), `smug-half-lid` (`ref 05`), `wide-earnest` (`ref 09`), `bandaged-scheming` (`ref 11`). |
| **Front & Back Rigs** | Build both **front-facing** and **back-facing** puppet planes so group scenes (e.g., classroom lecture hall in `ref 09`) have foreground characters seen from behind watching speakers on stage — instantly creating cinematic depth. |
| **Animation Grammar** | Crisp puppet-theater motion: snappy 3–5 frame head tilts, arm raises, eye-lid snaps, subtle 2 px breathing bob, slight hop-walk cycles — never uncanny rubbery 3D mocap. |

---

## 3. Diorama 3D Environments, Lighting & Atmosphere (Three.js Native!)

This style is an ideal 1:1 match for **Three.js procedural diorama code** (zero paid APIs):
- **Geometry:** Clean architectural primitives (`BoxGeometry`, `ConeGeometry`, `CylinderGeometry`, extruded `ShapeGeometry`) with matte paper/clay materials (`MeshStandardMaterial`, `roughness: 0.85–0.95`, `metalness: 0.0`, subtle facet shading — metallic trims like gold crowns/buckles at `roughness: 0.35`, `metalness: 0.5`).
- **Color Palettes by Mood:**
  - *Cosmic Throne (`ref 01`):* Deep starry navy `#151D44`, ivory marble `#EDEBD8`, emerald tapestry `#3EB55B`, warm gold trim `#D4AE3D`.
  - *Night Camp / Village (`refs 03, 05`):* Cool twilight slate `#2B354D`, muted pine teal `#233A3A`, warm canvas tents `#BA9A66`, glowing amber lanterns/campfire `#FF8C24`.
  - *Snow Tragedy (`ref 07`):* Soft overcast lavender-grey `#787C8F`, crisp snow `#EAECEF`, dark evergreen `#2B3F3B`, cool slate headstone `#8B9499`.
  - *Warm University Hall (`ref 09`):* Cream plaster `#E8DEC0`, dark forest chalkboard `#244F3E`, warm walnut podium `#6E4B32`, crimson rug `#8C2336`.
  - *Hospital Recovery (`ref 11`):* Pale mint hospital tile `#A8C9B5`, sunlit window greens `#90D475`, soft diagonal window light shaft.
- **Lighting & Post-Processing:**
  - Soft directional key light casting gentle `PCFSoftShadowMap` shadows on the diorama floor + cool/warm hemisphere fill so shadows never crush to pure black.
  - **Shallow DOF bokeh** on close-ups (`refs 03, 11`), subtle **bloom** on practical lanterns, magic hand glows, and campfires (`refs 01, 03, 05`), and **instanced floating particles** (snowflakes, golden campfire sparks, sunlit dust motes) in every shot.

---

## 4. Typography & In-World Storytelling Props

- **NO narration subtitles.** Keep the frame clean and cinematic.
- **Character Callout (`ref 03`):** On a character's first close-up, pop their name in clean bold lowercase white sans-serif (`"victor"`) with a curved smooth white hand-drawn arrow pointing to them, held 2–3 s.
- **Readable Diegetic Props (`refs 07, 09`):** Gravestones with serif inscriptions, chalkboards filled with legible hand-drawn equations/graphs, wall posters, books, and glowing magical runes rendered crisp via `CanvasTexture`.

---

## 5. Production Workflow & v2 Multi-Agent Speedup

- **Multi-Agent Parallel Bootstrap:** When building a new episode or demo, parallelize **3 builders** (as shown in REAS v2): (1) Character Puppet Sheet & Expression Rig, (2) 3D Diorama Sets & Lighting Presets, (3) Camera/Timeline & Audio Mix. Revert to single-agent for routine shot assembly to save tokens.
- **Camera Language:** Smooth slow dollies, subtle foreground parallax (peeking past tent poles, desks, or window frames), calm 3–6 s shot holds during emotional storytelling, tighter 1.5–2.5 s cuts during conflict or explosions.

---

## 6. QA & v2 Critique Agent Gate (15–20 s Demo First)

Render a **15–20 second demo** (peak-paradox cold open + one origin scene with name callout) and run `.agents/skills/critique-video/SKILL.md` / `.claude/agents/video-critic.md`:
- [ ] **Lineless matte aesthetic:** Zero accidental black comic outlines; sets look like softly lit miniature paper/matte 3D dioramas with real floor shadows.
- [ ] **Expressive touching eyes:** Eyes read immediately at phone/laptop size and shift expression on every emotional turn.
- [ ] **Depth & atmosphere:** Shallow DOF bokeh on close-ups + floating particles (snow/sparks/dust) + motivated warm practical lights.
- [ ] **Zero clipping:** Characters sit cleanly inside thrones/chairs, feet rest flat on floors with soft shadows, arms/props never pierce torsos.
- [ ] **Originality:** Never copy licensed Marvel/IP characters or reference channel branding — apply this exact diorama puppet craft to original historical, sci-fi, myth, or biography topics.

---

## 7. Reference Stills Index (`refs/`, `ZfffqOOlLAY`)

- `01`: Cosmic throne room wide (gold/ivory/emerald palette, glowing magic palm, seated puppets).
- `03`: Night tent camp close-up (deadpan half-lidded eyes, warm lantern, blurred background, `"victor"` + curved arrow callout).
- `05`: Medieval guards confrontation (three puppets, angry/smug expressions, glowing campfire + floating embers, layered mountain parallax).
- `07`: Snow graveyard tragedy (readable carved headstone, tilted head sad expression, falling snow particles).
- `09`: University lecture hall (front + back-facing puppets, detailed chalk math equations on chalkboard, warm depth).
- `11`: Hospital recovery close-up (bandaged head, scheming eyelids, window sunbeam + dust motes + soft tile bokeh).
