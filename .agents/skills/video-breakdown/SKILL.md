---
name: video-breakdown
description: Watch and dissect 1-3 reference competitor videos (YouTube, Shorts, TikTok, Reels) frame by frame + transcript to reverse-engineer their hook, beat structure, escalation, twist timing, and visual-to-narration pairing, then distill reusable rules into playbooks/. Use when the user pastes competitor links and asks how a video's script/story works or wants to learn its pacing/structure.
---

# Reference Video Breakdown (Script & Retention Beats)

Goal: Understand *why* a competitor video holds attention by inspecting **both visuals and spoken words**, then convert proven mechanics into reusable rules in `playbooks/`.

*(Note: For deep production/3D/shader/VFX reverse-engineering of a new visual style, pair with the installed global `rea-video` skill and `prompts/REAS-prompt.md`. Use `video-breakdown` specifically for **script structure, hook mechanics, retention beats, and storytelling rules**.)*

## 1. Gather Evidence (No Guessing)
- **YouTube / Shorts:**
  - `python tools/yt.py watch <url> [--every 2] [--lang en|vi|auto]`: downloads ≤480p into `research/<id>/`, extracts frames every 2 s + 12-tile contact sheets (`sheets/sheet_001.jpg`, ...) + transcript. No API key needed.
  - **Inspect every contact sheet in order** using `read_file` and align with the transcript so every visual beat is observed directly, not guessed.
  - Optional stats (requires `YOUTUBE_API_KEY` in root `.env`):
    - `python tools/yt.py video <url>` (views, likes, comments, duration, date)
    - `python tools/yt.py channel <channel> --days 120` (outlier × vs channel median)
    - `python tools/yt.py comments <url> --max 40` (what viewers react to / argue about)
- **TikTok / Instagram Reels:**
  - `python tools/reel_fetch.py <url>` → `research/reels/<id>/` (`video.mp4`, `audio.mp3`, 1fps frames, `contact.jpg`, `meta.json`).

## 2. Dissect the Script Mechanics
Produce a structured breakdown covering:
1. **Performance context:** views vs channel median (outlier ×), duration, comment sentiment.
2. **Timestamped Beat Map:** `[0:00–0:05] Hook` → `Setup / World Rule` → `Conflict / Foil` → `Escalation Beats` → `Interactive Pause / Re-hook` (if any) → `Twist / Payoff` → `Ending / Comment Trigger`, showing **Spoken Line** side by side with **On-Screen Visual Action**.
3. **Pacing metrics:** words/syllables per beat, visual change frequency, exact timestamp (% of runtime) where the twist/answer drops.
4. **Why it works vs. what to skip:** separate transferable narrative craft from competitor-specific gimmicks.

## 3. Distill into `playbooks/`
- Propose exact, concise rules to lock into:
  - `playbooks/script_<style>.md` (beat blueprint, conflict structure, anti-patterns)
  - `playbooks/hook_rubric.md` (new hook pattern + example)
- Only lock rules into `playbooks/` when confirmed by the user (stamped with date & source video).
- **Zero plagiarism:** borrow *structure, tension mechanics, and pacing* only — never copy characters, stories, or wording.
