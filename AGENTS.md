---
description: Index of installed 3D/2D video style blueprints, reference folders, and workflow rules for video-tool-premium.
---

# Video Tool Premium — Installed Styles & Workflow Rules

When the user asks to create a video or demo in one of the styles below, **read the corresponding Master Prompt file and inspect its `refs/` stills first** before writing any code or prompts.

## Installed Style Blueprints (`styles/` — 12 Styles, REAS v2 Upgraded)

| Aliases / Style Name | Prompt / Guide File | References | Engine & Cost |
|---|---|---|---|
| **Rick's Clips / Stickman 3D** | `styles/stickman-3d-style/ANTIGRAVITY_PROMPT.md` (+ `Stickman-3D-Style-Bible.pdf`) | `styles/stickman-3d-style/refs/` (21 stills) | Three.js (`shared-engine/`, free procedural) |
| **Netflix / Magnates Media / Vox Evidence Board** | `styles/documentary-evidence-board/GEMINI_NEON_SKILL.md` | `styles/documentary-evidence-board/refs/` (25 stills) | Code / HTML / Canvas / Three.js + real archival photos (free) |
| **Hoodie Guy Style** *(v2 New)* | `styles/hoodie-guy-reels/HOODIE_GUY_SKILL.md` | `styles/hoodie-guy-reels/refs/` (22 stills) | Canvas2D / Three.js + real stock cutouts + 2D faces (free) |
| **Pixelated 3D / Slow-Mo Pixel Machine** | `styles/pixel-explainer-reels/PIXEL_EXPLAINER_PROMPT.md` | `styles/pixel-explainer-reels/refs/` (28 stills) | Code / Three.js (free) |
| **"In This Town" Roblox / Blocky Story** | `styles/roblox-style-story-reels/BLOCKY_STORY_REELS_PROMPT.md` | `styles/roblox-style-story-reels/refs/` (36 stills) | Three.js (free, v2 anti-clipping QA) |
| **Crayon Capital 2D Explainer** *(v2 New)* | `styles/crayon-capital-2d/CRAYON_CAPITAL_SKILL.md` | `styles/crayon-capital-2d/refs/` (23 stills) | Canvas2D / SVG / Three.js 2D dressed stickmen (free) |
| **Rover Explains** *(v2 Outlier — 3M views)* | `styles/rover-explains/ROVER_EXPLAINS_SKILL.md` | `styles/rover-explains/refs/` (18 stills) | Three.js 2.5D lineless paper diorama (free) |
| **Zack D. Films / Photoreal 3D Shorts** | `styles/photoreal-3d-explainer-shorts/PHOTOREAL_3D_SHORTS_PROMPT.md` | `styles/photoreal-3d-explainer-shorts/refs/` (45 stills) | Three.js + **Mixamo** rigged humans + PBR/HDRI/GLB (free) |
| **Fern / Mannequin 3D Documentary** | `styles/mannequin-doc-3d/MANNEQUIN_DOC_PROMPT.md` | `styles/mannequin-doc-3d/refs/` (61 stills) | Three.js + PBR + **itch.io / Sketchfab** mannequin mesh (free) |
| **Born in Lore** *(v2 Outlier — 7.5M views)* | `styles/born-in-lore/BORN_IN_LORE_SKILL.md` | `styles/born-in-lore/refs/` (22 stills) | Canvas2D / Three.js 2D chibi→adult graphic novel (free) |
| **Tech Mascot Explainer Reels** | `styles/mascot-explainer-reels/MASCOT_EXPLAINER_PROMPT.md` | `styles/mascot-explainer-reels/refs/` (57 stills) | Three.js / 2.5D (free) |
| **Zelva Studio / Ink Story Shorts** | `styles/ink-story-shorts/ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md` (supersedes `INK_STORY_SHORTS_PIPELINE.md` on conflicts) | `styles/ink-story-shorts/refs/` + `antigravity_kit/` (`APPROVED` + `FAILURES`) | Three.js `previs/` + **Kie.ai (Seedance 2.5)** (`tools/kie.mjs`) + optional **ElevenLabs** (`tools/el.mjs`) |

## Competitor Research & AI Script-Training Pipeline (`.agents/skills/` + `playbooks/`)

Before writing any new script or `episodes/<slug>/script_vo.json`, **always lock ONE `style_id` via `playbooks/INDEX.md` first** and read **ONLY** `playbooks/voice_vn.md` + that style's single self-contained playbook (`playbooks/script_<style_id>.md`) + its matching `[STYLE LOCK]` section in `playbooks/hook_rubric.md`. **Never mix script formulas across styles** (e.g., never mix `roblox-story` 2m40 fictional stories with `stickman-3d` 60s real-world paradox explainers). Keep raw competitor downloads/notes in `research/` (gitignored) and distilled rules strictly separated by style in `playbooks/`.

| Task | Skill | Tool |
|---|---|---|
| Analyze a competitor channel (Winners ≥ 2× vs Losers < 0.5×) | `channel-analysis` | `python tools/yt.py channel / transcript / watch / comments` |
| Find a channel's breakout video (≥ 3× rolling median) | `breakout-detector` | `python tools/yt.py channel --days 730` |
| Dissect 1–3 reference videos (script beats + retention timing) | `video-breakdown` | `python tools/yt.py watch` / `tools/reel_fetch.py` |
| Batch-study TikTok / IG Reels / Shorts for script patterns | `study` | `python tools/reel_fetch.py` / `tools/yt.py watch` |
| Scan `playbooks/competitors.md` for newly viral weekly trends | `outlier-pulse` | `python tools/yt.py channel / search` |
| Distill 15–30 winning hooks into `playbooks/hook_rubric.md` & grade hooks | `hook-machine` | `python tools/yt.py channel / transcript` |
| Write/punch up Vietnamese scripts & `script_vo.json` from `playbooks/` | `script` | `python tools/script_check.py <file>` |
| 1:1 Visual QA & Critique Agent on 10–20 s demos / pre-render QA sheets | `critique-video` | Inspect `out/qa.jpg` / stills vs `styles/<style>/refs/` (`.claude/agents/video-critic.md` on Claude Code) |

## Core Production Rules

1. **Token-Efficient Stickman 3D Production (`shared-engine/`)**:
   - Never copy `engine/` or `export.mjs` into new episodes. For any Stickman 3D video, read **only `shared-engine/README.md`** (~55 lines) instead of re-reading `ANTIGRAVITY_PROMPT.md` or source JS files, and place new episodes under `episodes/<slug>/` with only `script_vo.json`, optional `set.js`, and `build_film.py`.
   - Run **one command** (`python shared-engine/pipeline/run_episode.py episodes/<slug> --qa`) to prepare VO + timeline + audio mix + **one compact 12-tile `out/qa.jpg`**, inspect that single `qa.jpg`, then export **one single social-ready MP4** (`--render --skip-prep`, 1080×1920 @ 30fps, H.264 High **CRF 20**, AAC 192k -14 LUFS). Do not generate duplicate CRF 16 master files, per-episode `preview.html`, or multi-sheet post-render contact sheets unless explicitly requested.
   - Skip the separate 10–20s demo when the user approves a full script or asks directly for a full episode; otherwise start with a short demo for brand-new untested styles.
2. **Never copy reference characters, logos, or stories** — replicate craft, camera grammar, lighting, typography, and pacing with original content.
3. **Use installed Antigravity skills & v2 Critique / Dual-Tool Workflow** together with these style blueprints:
   - `threejs-*` for modern Three.js r186 scenes, lighting, materials, shaders, and animation
   - `shot-director` for sealed camera moves and pacing
   - `webapp-testing` (Playwright) and **`critique-video`** (`.agents/skills/critique-video/SKILL.md` / `.claude/agents/video-critic.md`) to inspect rendered frames side by side with `refs/` and catch clipping, uncanny procedural models, missing real archival photos, or lighting mismatches before final export
   - `watch` and `rea-video` when reverse-engineering any new style outside `styles/` (using `prompts/REAS-prompt.md`)
   - **Multi-agent token discipline:** Use parallel subagents only during initial style/demo bootstrap (e.g., building a brand-new set or 15 s demo); revert to a single agent for routine episode renders. Workspace is also synced via [`CLAUDE.md`](./CLAUDE.md) for dual-tool Antigravity + Claude Code usage.
4. **API Keys & Spend Guardrails**:
   - All API keys (`KIE_API_KEY`, `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, `YOUTUBE_API_KEY`) live in `.env` at the workspace root. Never print or commit `.env`.
   - For `ink-story-shorts` (paid Kie.ai / ElevenLabs calls), always pass `tools/leakcheck.py` on drafts and confirm with the user before spending credits on 1080p final generations.
5. **Default Vietnamese Voiceover (User Preference)**:
   - For all Vietnamese videos and demos in this workspace, **always use Microsoft Edge TTS voice `vi-VN-NamMinhNeural`** via `shared-engine/pipeline/vo_namminh.py` with default **`RATE = "+6%"`** (clear, natural, unhurried storytelling pace — never `"+15%"`), `boundary="WordBoundary"`, and 2-sentence chunk caching.
   - **Never rush narration with aggressive `atempo`:** `vo_namminh.py` enforces **`MAX_ATEMPO = 1.08`**. Keep 2m30–3m00 full Vietnamese narrative scripts around **620–700 words/syllables** so natural reading lands cleanly inside 2m30–3m00 without speeding up the voice.
   - Never substitute Gemini TTS or another voice for Vietnamese narration unless the user explicitly asks to change it. If Edge TTS throttles transiently, retry politely with cached short chunks rather than switching voices.
