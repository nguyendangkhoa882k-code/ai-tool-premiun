# Video Tool Premium — Claude Code & Dual-Tool Production Guide (`CLAUDE.md`)

> Synchronized with [`AGENTS.md`](./AGENTS.md). Use this workspace in **Claude Code** or **Antigravity** — both share the exact same 12 style blueprints (`styles/`), REAS v2 prompt (`prompts/REAS-prompt.md`), script playbooks (`playbooks/`), shared Stickman 3D engine (`shared-engine/`), and Critique Agent QA rubric.

## 1. Dual-Tool Token-Saving Workflow (Antigravity + Claude Code)

- **Phase A (Heavy frame analysis & packaging):** Use Antigravity (or `tools/yt.py watch` + `prompts/REAS-prompt.md`) to study new competitor videos frame by frame and generate `styles/<slug>/SKILL.md` + `styles/<slug>/refs/`.
- **Phase B (Code generation & 3D/2D rendering):** Load `styles/<slug>/*.md` + `styles/<slug>/refs/` into **Claude Code** (recommended: Opus at high effort) or **Antigravity** and give the topic + target duration.
- **Multi-Agent Bootstrap Rule:** Spawn parallel subagents ONLY during initial style exploration, multi-shot demo bootstrap, or independent set building. Switch back to single-agent execution for routine episode production to conserve token limits.
- **Demo-First + Critique Agent Gate (MANDATORY):** For any new style or new custom set, render a **10–20 second demo** first, then invoke the Critique Agent (`.claude/agents/video-critic.md` on Claude Code, or `.agents/skills/critique-video/SKILL.md` on Antigravity) side by side against `refs/` to catch clipping, uncanny procedural models, missing real archival photos, or style drift with exact timestamps before full export.

## 2. Installed Style Blueprints (`styles/` — 12 Styles)

Always read the target style's Master Prompt file and inspect its `refs/` stills before writing any code or prompts:

| # | Style Name / Aliases | Master Prompt / Skill File | References | Engine & Assets |
|---|---|---|---|---|
| 1 | **Rick's Clips / Stickman 3D** | `styles/stickman-3d-style/ANTIGRAVITY_PROMPT.md` *(for routine episodes read only `shared-engine/README.md`)* | `styles/stickman-3d-style/refs/` (21 stills) | Three.js (`shared-engine/`, free procedural) |
| 2 | **Netflix / Magnates Media / Vox Evidence Board** | `styles/documentary-evidence-board/GEMINI_NEON_SKILL.md` | `styles/documentary-evidence-board/refs/` (25 stills) | Code / HTML / Canvas / Three.js + real archival photos |
| 3 | **Hoodie Guy Style** *(v2 New)* | `styles/hoodie-guy-reels/HOODIE_GUY_SKILL.md` | `styles/hoodie-guy-reels/refs/` (22 stills) | HTML5 Canvas / Three.js + real stock photos/footage + cartoon faces |
| 4 | **"In This Town" Roblox / Blocky Story** | `styles/roblox-style-story-reels/BLOCKY_STORY_REELS_PROMPT.md` | `styles/roblox-style-story-reels/refs/` (36 stills) | Three.js (free, anti-clipping QA) |
| 5 | **Crayon Capital 2D Explainer** *(v2 New)* | `styles/crayon-capital-2d/CRAYON_CAPITAL_SKILL.md` | `styles/crayon-capital-2d/refs/` (23 stills) | Canvas2D / SVG / Three.js 2D (dressed stickmen) |
| 6 | **Rover Explains** *(v2 Outlier — 3M views)* | `styles/rover-explains/ROVER_EXPLAINS_SKILL.md` | `styles/rover-explains/refs/` (18 stills) | Three.js 2.5D lineless paper diorama |
| 7 | **Zack D. Films / Photoreal 3D Shorts** | `styles/photoreal-3d-explainer-shorts/PHOTOREAL_3D_SHORTS_PROMPT.md` | `styles/photoreal-3d-explainer-shorts/refs/` (45 stills) | Three.js + **Mixamo** rigged humans + PBR/HDRI/GLB |
| 8 | **Fern / Mannequin 3D Documentary** | `styles/mannequin-doc-3d/MANNEQUIN_DOC_PROMPT.md` | `styles/mannequin-doc-3d/refs/` (61 stills) | Three.js + PBR + **itch.io / Sketchfab** mannequin mesh |
| 9 | **Born in Lore** *(v2 Outlier — 7.5M views)* | `styles/born-in-lore/BORN_IN_LORE_SKILL.md` | `styles/born-in-lore/refs/` (22 stills) | Canvas2D / Three.js 2D chibi→adult graphic novel |
| 10 | **Zelva Studio / Ink Story Shorts** | `styles/ink-story-shorts/ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md` | `styles/ink-story-shorts/antigravity_kit/` (`APPROVED` + `FAILURES`) | Three.js `previs/` + **Kie.ai (Seedance 2.5 + GPT Image 2.6 Flare)** |
| 11 | **Pixelated 3D / Slow-Mo Pixel Machine** | `styles/pixel-explainer-reels/PIXEL_EXPLAINER_PROMPT.md` | `styles/pixel-explainer-reels/refs/` (28 stills) | Three.js cel/pixel render (music-driven, no VO) |
| 12 | **Tech Mascot Explainer Reels** | `styles/mascot-explainer-reels/MASCOT_EXPLAINER_PROMPT.md` | `styles/mascot-explainer-reels/refs/` (57 stills) | Three.js / 2.5D + bottom-third 2D mascot |

## 3. Core Production Rules

1. **Token-Efficient Stickman 3D (`shared-engine/`):**
   - Never copy `engine/` or `export.mjs` into new episodes. Read only `shared-engine/README.md` and create `episodes/<slug>/` with `script_vo.json`, optional `set.js`, and `build_film.py`.
   - Two-step workflow: `python shared-engine/pipeline/run_episode.py episodes/<slug> --qa` → inspect `out/qa.jpg` via Critique Agent → `python shared-engine/pipeline/run_episode.py episodes/<slug> --render --skip-prep` (1080×1920 @ 30fps, CRF 20, AAC 192k -14 LUFS).
2. **Style Isolation for Scripts (`playbooks/INDEX.md`):**
   - Always lock ONE `style_id` via `playbooks/INDEX.md` first and read ONLY `playbooks/voice_vn.md` + that style's single playbook (`playbooks/script_<style_id>.md`). Never mix script formulas across styles.
3. **Default Vietnamese Voiceover:**
   - Always use Microsoft Edge TTS voice **`vi-VN-NamMinhNeural`** via `shared-engine/pipeline/vo_namminh.py` with `RATE = "+6%"`, `MAX_ATEMPO = 1.08`, and 2-sentence chunk caching unless the user explicitly asks to switch voices.
4. **Spend & Security Guardrails:**
   - All API keys live in `.env` at the workspace root (`KIE_API_KEY`, `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, `YOUTUBE_API_KEY`). Never print or commit `.env`.
   - For `ink-story-shorts` (paid Kie.ai calls), every 480p draft MUST pass `styles/ink-story-shorts/tools/leakcheck.py` AND user confirmation before spending credits on 1080p finishes.
5. **Originality (1 of 1):**
   - Never copy reference characters, logos, brands, or stories — replicate only craft, camera grammar, lighting, typography, and pacing with original content.
