---
name: outlier-pulse
description: Scan competitor channels in playbooks/competitors.md for newly viral videos (last 7 days beating their 90-day median) plus niche keyword discovery, so new winning script trends can be spotted early and fed into playbooks/. Use when the user asks "what's trending among competitors", "đối thủ tuần này có video nào nổ không", or "outlier pulse".
---

# Competitor Outlier Pulse (Trend Radar)

Goal: Catch newly viral competitor videos every week so emerging hooks, premises, and script twists can be studied and added to `playbooks/` before they saturate.

## 1. Watch List
Read `playbooks/competitors.md` (competitor channels grouped by style in `styles/`). If empty, ask the user for 3–5 channels to track or run discovery search first.

## 2. Scan with `tools/yt.py` (Needs `YOUTUBE_API_KEY` in root `.env`)
1. For each tracked channel: `python tools/yt.py channel <@handle|id> --days 90 --json` (add `--shorts` / `--long` matching the channel's format).
   - Outlier × is computed against the channel's 90-day median; keep uploads from the **last 7 days** (adjustable).
2. **Default filter:** keep videos with **≥ 25,000 views OR outlier ≥ 1.5×** (or show all recent if the user asks for all).
3. **Optional niche discovery:** `python tools/yt.py search "<keyword>" --days 7` (max ~3–5 searches per run since each search uses 100 of the 10,000 free daily quota units). Flag high `views_per_sub` channels not in `competitors.md` as `[new channel]`.
4. Sort by `outlier ×` descending. For each hit, note: style, channel, title, views, outlier ×, age, link, and a 1-line hypothesis on the **hook/premise trend**.
5. If `YOUTUBE_API_KEY` is missing or quota runs out, report clearly what was skipped — never invent stats.

## 3. Output
- Show a ranked table in chat and prepend the run to `research/outlier_pulse.md` (keep last 14 runs).
- Recommend the **top 1–2 outliers** worth running `video-breakdown` on to extract new script patterns into `playbooks/`.
- Never create recurring schedules unless the user explicitly asks.
