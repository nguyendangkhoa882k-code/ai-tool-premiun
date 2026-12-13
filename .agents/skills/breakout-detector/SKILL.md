---
name: breakout-detector
description: Find the exact breakout video where a competitor channel spiked (≥ 3x rolling median after a flat stretch) and reverse-engineer what changed in topic, hook, script structure, or format to train our AI script playbooks. Use when the user asks "when did X blow up", "video nào giúp kênh X bùng nổ", or wants to find a channel's winning turning point.
---

# Competitor Breakout Detector

Goal: Pinpoint the turning-point video that propelled a competitor channel and isolate the exact script/format change that caused the spike.

## Inputs
- Channel (`@handle`, URL, or channel ID).
- Look-back window: default **730 days** (`--days 730 --max 500`); use `60–120` days for newer channels.
- Format filter: `--shorts`, `--long`, or both.

## 1. Run
1. `python tools/yt.py channel <id|@handle> --days 730 --max 500 --json` (uses `YOUTUBE_API_KEY` in workspace root `.env`).
2. Sort chronologically (oldest → newest). Compute a **rolling median of the previous 5–10 uploads**.
   - A **breakout** is a video hitting **≥ 3×** that rolling median, especially when subsequent uploads stay at a higher new baseline (not an isolated fluke).
   - Note that API view totals are current cumulative views, so older videos had longer to accumulate — always state this caveat.
3. Select the primary breakout (plus up to 2 secondary breakouts).
4. Compare the breakout against the **5 videos immediately before it** and **5 videos after it**:
   - Topic & premise
   - Title & thumbnail packaging
   - Exact opening hook (`python tools/yt.py transcript <url> --lang <en|vi|auto>`, first ~20 s)
   - Script structure, conflict/twist timing, duration
   - Run `python tools/yt.py watch <url>` on the main breakout video and inspect its contact sheets in `research/<id>/sheets/`.
5. Check whether the creator repeated the winning formula afterward (and how performance responded).
6. Never invent data; report any missing fields or API limits honestly.

## 2. Output & Playbook Feed
- Present a **Before vs. Breakout vs. After** comparison table plus the exact turning-point shift in scriptwriting.
- Save raw notes to `research/breakout_<channel>_<YYYY-MM-DD>.md`.
- Summarize **3 concrete script rules** to add to `playbooks/script_<style>.md` and `playbooks/hook_rubric.md` (adapted in original Vietnamese wording — never copied).
- For frame-by-frame pacing/visual craft on the breakout video, hand off to `video-breakdown` (script/beats) or global `rea-video` (production/3D craft).
