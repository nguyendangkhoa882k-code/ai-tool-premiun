---
name: study
description: Batch-study a group of competitor TikToks, Instagram Reels, or YouTube Shorts — extract transcripts, on-screen text, hooks, structures, and core ideas into a comparison table and extract shared winning patterns for playbooks/. Use when the user pastes multiple short-form links and asks to learn from them or extract script patterns in bulk.
---

# Batch Study: Short-Form Competitor Reels / Shorts

Goal: Process a batch of competitor short-form links systematically to uncover the shared script patterns behind the top performers.

## 1. Fetch Every Link (No Guessing)
- **Instagram / TikTok:** `python tools/reel_fetch.py <link1> <link2> ...` → saves `research/reels/<id>/` (`video.mp4`, `audio.mp3`, 1fps `frames/`, `contact.jpg`, `meta.json`).
- **YouTube / Shorts:** `python tools/yt.py watch <url> --lang <en|vi|auto>` (+ `python tools/yt.py video <url>` if `YOUTUBE_API_KEY` is in root `.env`).
- Skip duplicate links. If a download fails, log it and continue with the rest. Never bypass auth/CAPTCHAs.

## 2. Inspect Each Video (`notes.md` inside each video folder)
Read the transcript and inspect `contact.jpg` / `sheets/*.jpg`, then record:
- **TRANSCRIPT:** exact spoken text (mark `[unclear]` where inaudible).
- **ON-SCREEN TEXT:** captions, stamps, quizzes, titles with timestamps.
- **HOOK:** first spoken sentence + first visual (0–3s) and why it stops scrolling.
- **STRUCTURE:** Hook → Setup → Escalation → Payoff/Twist → Ending, with timestamps.
- **PACING & VISUAL LINK:** cuts per 10 s, how narration triggers visual reveals.
- **CORE PREMISE:** one plain sentence summarizing the story/concept.
- **NUMBERS:** views (or likes/comments), publish date, account.
- **ORIGINAL VN ANGLE:** 2–3 fresh Vietnamese premise twists inspired by the mechanic (never copied stories).

## 3. Batch Synthesis
Save under `research/batches/<YYYY-MM-DD>_<topic>/`:
- `ideas.csv` with columns: `#,Premise,Hook_Type,Duration,Video,Likes,Comments,Views`
- `summary.md`: Top 3 script patterns shared by the highest-performing videos (ranked by numbers) + anti-patterns from weaker ones.
- Append candidate rules to `research/lessons_proposed.md` (`date | rule | source`). Move confirmed rules into `playbooks/script_<style>.md` or `playbooks/hook_rubric.md` when the user says to lock them.
