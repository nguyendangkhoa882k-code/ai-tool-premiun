---
name: channel-analysis
description: Deep-analyze a competitor YouTube channel over a date range to extract winning vs. losing script structures, hooks, topics, pacing, and non-obvious patterns, then distill reusable rules into playbooks/ for AI scriptwriting. Use when the user says "analyze <channel>", "phân tích kênh <X>", "soi đối thủ <X>", or wants to learn a competitor's script formula.
---

# Competitor Channel Analysis (Script & Style Extraction)

Goal: Compare a competitor's **Winners (outlier ≥ 2×)** against **Losers (< 0.5×)** and average uploads to extract provable scriptwriting formulas that can train `playbooks/script_<style>.md` and `playbooks/hook_rubric.md`.

## Inputs (ask only if missing)
- Channel (`@handle`, URL, or channel ID) — or pick from `playbooks/competitors.md`.
- Target style in `styles/` that this channel maps to (e.g., `stickman-3d`, `roblox-story`, `photoreal-3d`, `mannequin-doc`, `ink-story`).
- Date range: default **90–120 days** (use `--shorts` or `--long` if filtering format).

## 1. Gather Data with `tools/yt.py`
1. `python tools/yt.py channel <channel> --days 120 --json` (add `--shorts` or `--long` as needed).
   - Reads `YOUTUBE_API_KEY` from workspace root `.env`. If missing, tell the user to add `YOUTUBE_API_KEY=...` to `.env` and stop for stats (note: `transcript` and `watch` still work without an API key if the user gives specific URLs).
2. Split uploads into **Winners** (`outlier ≥ 2.0×`), **Mid** (`0.5×–1.99×`), and **Losers** (`< 0.5×`).
3. Pull transcripts (`python tools/yt.py transcript <url> --lang <en|vi|auto>`) for all Winners (up to 10) + 4–5 Losers/average videos to compare:
   - Exact **first 15–20 seconds (Hook)**
   - Narrative arc (setup → conflict/foil → escalation → reveal/twist → ending/CTA)
   - Duration, word count, and beat pacing
4. Watch the **top 1–3 Winners** (`python tools/yt.py watch <url>`) and read every contact sheet in `research/<id>/sheets/` to see how visual reveals sync with narration beats.
5. Pull comments (`python tools/yt.py comments <url> --max 40`) on top 2 Winners to identify emotional triggers, debate hooks, and lines viewers quote.
6. Never invent numbers. If a call fails (quota/private video), report what is missing.

## 2. Compare Winners vs. Losers
Analyze side by side:
- **Opening hook pattern** (paradox, self-sabotage, bold rule of the world, stakes-first, countdown, question)
- **Conflict & character foil** (what creates tension in seconds 5–25?)
- **Mid-video retention / escalation** (countdowns, gauges, micro-quizzes, rising stakes, re-hooks)
- **Payoff / Twist timestamp** (at what % of runtime does the reveal land?)
- **Comment bait / ending** (what sparks debate or replay?)
- **Non-obvious patterns**: rules that hold for almost all Winners and fail on Losers. Every insight must cite ≥ 2 concrete videos as proof.
- **Anti-patterns**: concrete reasons why the `< 0.5×` videos flopped.

## 3. Save & Distill into Playbooks
1. Save detailed raw analysis to `research/<channel>_<YYYY-MM-DD>.md` (tables of Winners/Losers, hook quotes, 5+ Non-Obvious Patterns, reusable Vietnamese hook templates).
2. Propose (or update on user confirmation) the distilled script rules in:
   - `playbooks/script_<style>.md` (narrative structure, beat timing, retention mechanics, anti-patterns)
   - `playbooks/hook_rubric.md` (via `hook-machine`)
   - `playbooks/competitors.md` (add the channel if not already listed)
