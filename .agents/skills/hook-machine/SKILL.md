---
name: hook-machine
description: Build and apply a data-backed hook rubric (playbooks/hook_rubric.md) extracted from winning competitor videos (outlier ≥ 2x), then generate, score (1-10), and upgrade Vietnamese or English opening hooks for new episodes. Use when the user asks to extract competitor hooks, build a hook playbook, generate hooks, or grade/improve a script's opening.
---

# Hook Machine (Competitor-Trained Hook Rubric)

Goal: Turn real winning competitor hooks into an objective scoring & generation rubric stored in `playbooks/hook_rubric.md`, so every new script opens with proven scroll-stopping tension.

## 1. Build or Refresh `playbooks/hook_rubric.md`
1. **Pick source channels:** Use channels from `playbooks/competitors.md`, existing `research/<channel>_*.md` reports, or channels named by the user.
2. **Collect winners (`outlier ≥ 2×`):**
   - Run `python tools/yt.py channel <channel> --days 180 --json` (uses `YOUTUBE_API_KEY` in root `.env`), or reuse existing `research/` notes.
   - If no API key is configured, ask the user for 10–15 winning video URLs directly (`transcript` and `watch` work without a key) and mark the rubric `partial`.
3. **Extract 15–30 real hooks:**
   - Run `python tools/yt.py transcript <url> --lang <en|vi|auto>` and copy the **exact first 10–20 seconds**.
   - For top examples, inspect frames 1–3 from `python tools/yt.py watch <url>` to log what happens **visually** in seconds 0–3 alongside the spoken hook.
4. **Cluster into reusable patterns:**
   - Group by mechanic (e.g., *Absurd World Rule*, *Visceral Self-Sabotage*, *High-Stakes Countdown*, *Counter-Intuitive Paradox*, *Smug Foil vs. Underdog*, *Impossible Choice / Riddle*).
   - Note time-to-tension (seconds), word count, and visual pairing.
5. **Write strictly isolated rules into `playbooks/hook_rubric.md` (under a dedicated `[STYLE LOCK: <style_id> ONLY]` section) AND mirror into `playbooks/script_<style_id>.md`**, each containing:
   - Rule ID (`R1..` for `roblox-story`, `S1..` for `stickman-3d`, etc.) & mechanic
   - 1 real source example (video + outlier ×)
   - 1 Vietnamese adaptation template (natural spoken Vietnamese, never stiff translationese)
   - **Never mix hook patterns across different styles.** When grading or generating hooks for `<style_id>`, load ONLY `Mục 0` (universal baseline) + the matching `[STYLE LOCK: <style_id> ONLY]` section.

**Fixed baseline principles (always keep in rubric):**
- Open immediately on stakes, paradox, or a vivid world rule — zero greeting or filler (*"xin chào"*, *"trong video hôm nay"*).
- Open an information gap; **never spoil the twist/answer** in the hook.
- Pair the spoken hook with an unmistakable **visual change within the first 2 seconds**.
- Keep the opening hook tight: ~15–25 Vietnamese syllables for Shorts, or ~25–45 syllables (≤ 12 s) to lock the premise in 2m30–3m00 stories.
- Speak like a real storyteller (`playbooks/voice_vn.md`), not translated marketing copy.

## 2. Generate or Grade Hooks
- **For a new episode/topic:** Read `playbooks/hook_rubric.md` and `playbooks/voice_vn.md`. Draft **6–8 hooks** across different proven patterns, score each **1–10** against the rubric (cite hit/missed rules), and recommend the top 2.
- **To upgrade a draft hook:** Keep the user's original idea as baseline, score it honestly against the rubric, list exact missed rules, and provide **3 sharper upgrades** preserving their core premise.
