---
name: script
description: Write, rewrite, or punch up high-retention Vietnamese (or English) video scripts trained on competitor playbooks (playbooks/script_<style>.md, playbooks/hook_rubric.md, playbooks/voice_vn.md), aligned with video-tool-premium's styles/ and episodes/<slug>/script_vo.json pacing rules. Use whenever the user asks to write a script, brainstorm a story/episode, fix boring or AI-sounding lines, or convert an idea into script_vo.json.
---

# Competitor-Trained Script Skill (`video-tool-premium`)

Goal: Write original, high-retention scripts that execute the **proven structural formulas extracted from competitors** (`playbooks/`) while staying 100% original in story/characters and fitting `video-tool-premium`'s audio & visual production pipeline.

## 1. Lock ONE Style First — Strict Isolation Rule (Mandatory)
Before drafting a single line, **identify exactly ONE `style_id`** from `playbooks/INDEX.md` (e.g., `roblox-story`, `stickman-3d`, `stickman-riddle`).
- **If the user didn't specify which style/format they want, ASK them to pick one first — NEVER guess and NEVER blend rules from two different styles.**
- Read **ONLY** these files for the chosen style:
  1. `playbooks/INDEX.md` — confirm exact `style_id`, genre (fiction vs. real-world non-fiction), duration, and syllable budget.
  2. `playbooks/voice_vn.md` — Vietnamese spoken storytelling voice and banned AI-translation clichés.
  3. `playbooks/script_<style_id>.md` — **the single self-contained playbook** for that style (contains its own Hook patterns, Act timing, visual pairing, and Anti-Patterns).
  4. *(Optional)* Only the matching `[STYLE LOCK: <style_id> ONLY]` section in `playbooks/hook_rubric.md`.
- **ZERO CROSS-CONTAMINATION:**
  - Never put `roblox-story` tropes (*"Ở thị trấn này..."*, 3-gag fictional montage, 2m40 length) into a `stickman-3d` 60s real-world explainer!
  - Never put `stickman-3d` non-fiction cutaway formulas into a `roblox-story` fictional tale!
- If the target style has no playbook yet, tell the user and either offer to analyze 1–2 competitor channels first (`channel-analysis`) or confirm writing with the core retention rules below.

## 2. Clarify Essentials Before Writing (Only What's Unclear)
If missing, ask briefly (with recommended default first):
- Target style (`styles/` — e.g., Stickman 3D, Roblox Story, Photoreal 3D, Mannequin Doc, Ink Story).
- Target format & runtime:
  - **Full narrative episode (2m30–3m00):** **620–700 Vietnamese syllables** (fits `vi-VN-NamMinhNeural` at `rate: "+6%"` without rushing; `vo_namminh.py` caps `atempo` at `1.08×`).
  - **Vertical Short (55–70 s):** **220–290 Vietnamese syllables**.
- Core premise / twist / moral payoff (never invent fake real-world statistics if making a factual explainer; mark any unverified facts clearly).

## 3. Core Retention & Storytelling Rules
Apply the rules from `playbooks/script_<style>.md` together with these fundamentals:
1. **Zero-filler hook (0–5 s):** Drop straight into the weird world rule, paradox, or threat. Never start with greetings or meta intros.
2. **Concrete visual stakes:** Every beat must be *picture-able* in 3D/2D. Include brief `[visual: ...]` notes in draft `.md` so `set.js` / `build_film.py` or `shot-director` knows exactly what happens on screen.
3. **Causal beat linking ("nhưng" / "nên"):** Connect beats via contradiction (`nhưng`, `bất ngờ`) or consequence (`nên`, `kết quả là`), never lazy lists (`và rồi... sau đó...`).
4. **Escalation & mid-video re-hooks:** Escalate danger/stakes in 2–3 distinct steps. For 2m30–3m00 stories (like Stickman/Roblox riddles), place 1–2 crisp interactive pause/re-hook beats (e.g., 5-second viewer challenge) before the climax.
5. **Delayed payoff + earned twist:** Hold the final answer/twist until ~70–85% of runtime so curiosity carries watch time all the way through.
6. **Comment trigger ending:** Close within 5–10 seconds after the payoff with a tight, natural question viewers genuinely want to debate in comments.
7. **Exact spoken Vietnamese:** Short punchy sentences mixed with occasional rhythmic longer lines; zero stiff translated idioms; never overwrite the user's own lines without asking.
8. **Originality guardrail:** Borrow *mechanics, pacing, and structural formulas* from competitors — **never** copy their characters, plotlines, or dialogue.

## 4. Output Formats
1. **Draft stage (`script.md` or chat review):** Present structured parts (`## Part 1`, `---` between beats) with `[visual: ...]` cues, word/syllable count, and hook score against `playbooks/hook_rubric.md`.
2. **Production stage (`episodes/<slug>/script_vo.json`):** Once approved, write clean spoken lines (no `[visual: ...]` tags inside spoken text!) matching `shared-engine/README.md`:
   ```json
   {
     "voice": "vi-VN-NamMinhNeural",
     "rate": "+6%",
     "pause_sec": 0.0,
     "max_duration": 178.0,
     "parts": [
       ["Beat 1-2...", "Beat 3-4..."]
     ]
   }
   ```
   *(Set `pause_sec: 5.0` only when the episode uses interactive 5-second pause quizzes between `parts`.)*

## 5. Mandatory Automated Check
Run on every finished draft and `script_vo.json`:
```powershell
python tools/script_check.py <path-to-script.md-or-script_vo.json>
# Add --short for 60-70s Shorts, --en for English scripts
```
Fix every `FAIL` (e.g., weak opener), review `WARN` items (syllable budget, AI clichés, overly long sentences), verify the hook's open loop is fully paid off, and report the final syllable count + estimated runtime to the user.
