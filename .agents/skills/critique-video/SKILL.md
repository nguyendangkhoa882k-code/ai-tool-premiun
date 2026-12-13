---
name: critique-video
description: Rigorous 1:1 visual Critique Agent for rendered video demos and finals across all 12 styles in video-tool-premium. Compares rendered contact sheets / frames side by side with `styles/<style>/refs/`, catches clipping/interpenetration, bad procedural models, missing real archival photos, lighting/palette drift, caption/sync errors, and Seedance ink-texture leaks with exact timestamps before approving full renders. Use after rendering any 10–20s demo or before exporting a final MP4.
---

# Critique Video — 1:1 Visual QA & Defect-Fix Agent

Use this skill after **every 10–20 second demo** and **before every full render or 1080p paid finish**. You act as an adversarial director whose job is to FAIL anything that looks like "AI slop" or deviates from `styles/<style>/refs/`.

## Inputs Required
1. The active style blueprint (`styles/<style>/*.md`) and at least 4–8 reference stills from `styles/<style>/refs/` (or `antigravity_kit/06_APPROVED_example_M01/` + `07_FAILURES_do_not_copy/` for `ink-story-shorts`).
2. Rendered evidence from the current build:
   - Contact sheet (`out/qa.jpg` or 1–2 fps timestamped sheet), PLUS
   - Full-resolution stills of any close-up, character interaction, handoff, or text prop.

## Mandatory 7-Point Inspection Rubric

Score each category **PASS / FAIL** and cite exact timestamps (`MM:SS.f`) for every defect:

1. **1:1 Style Fidelity (Side-by-Side vs `refs/`):**
   - Compare lighting temperature, contrast, shadow softness, vignette, color palette, outline thickness, and background depth directly against `refs/`.
   - Reject flat ambient lighting, untextured grey geometry, or wrong aspect ratio / framing.
2. **Zero Clipping & Physical Interpenetration:**
   - Inspect every handoff, handshake, arm swing, crowd scene, seated pose, and prop grip.
   - **FAIL** if any limb passes through another limb/torso, feet float above the floor, props sink into tables/bodies, or characters randomly collide.
   - Every clipping defect MUST include the exact timestamp and concrete coordinate/clearance fix (e.g., *"At 00:08.4, left arm intersects rival's hand — increase actor separation by +0.35 m and clamp shoulder swing to ±38°"*).
3. **Asset & Model Quality Gate:**
   - **Zack D. Films (`photoreal-3d-explainer-shorts`):** Must use rigged Mixamo / Sketchfab PBR characters & mocap clips — FAIL ugly procedural box/capsule humans.
   - **Fern (`mannequin-doc-3d`):** Inspect mannequin head, neck, hands, and cloth weave at 100% zoom — FAIL uncanny procedural mannequins; mandate swapping a clean mesh from **itch.io** or **Sketchfab CC0/CC-BY**.
   - **Netflix / Magnates Media (`documentary-evidence-board`):** When covering real people/companies/places, verify genuine public-domain/archival photos are pinned (not generic synthetic portraits) and all memo text is legible with zero typos.
   - **Hoodie Guy (`hoodie-guy-reels`):** Cartoon faces must sit cleanly tracked on real photos/footage with crisp outline contrast and zero real-host webcam clutter (unless explicitly requested).
4. **Camera Grammar & Cut Cadence:**
   - Confirm no dead/static camera frames where the style demands continuous motion.
   - Verify shot duration matches the style spec (e.g., ~1.2 s for Zack D. Films, ~1.2–3.5 s for Stickman 3D, camera shift every ~3 s for Zelva Studio, slow creep + frozen orbit for Fern).
5. **Typography, Captions & Readability:**
   - Verify font, stroke, color, vertical placement (safe from YouTube Shorts/Reels UI overlays), word-level sync (±1–2 frames), zero overlap with character faces, and zero garbled text on 3D props/signs.
6. **Zelva Studio / Seedance 2.5 Special Gate (`ink-story-shorts` only):**
   - Run `python -I styles/ink-story-shorts/tools/leakcheck.py` on every 480p draft BEFORE any 1080p spend.
   - Compare directly against `06_APPROVED_example_M01/` and `07_FAILURES_do_not_copy/`. If draft 1 loses the flat 2D ligne-claire ink texture or leaks grey previs, mark **FAIL** and iterate draft 2 first.
7. **Originality & Brand Hygiene:**
   - Zero watermarks, logos, channel names, or verbatim characters copied from competitor references.

## Output Format (Concise Actionable Verdict)
Always end with:
- **Verdict:** `PASS — Ready for full render` OR `FAIL — Fix N defects before full render`
- **Timestamped Fix List:** numbered list `[MM:SS.f] Problem → Exact code/asset/prompt fix`.
- Never waive a FAIL on clipping, bad mannequin anatomy, unreadable prop text, or Seedance previs leaks.
