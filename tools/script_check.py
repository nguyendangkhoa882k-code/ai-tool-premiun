"""Check a Vietnamese or English voiceover script (.md, .txt, or episodes/<slug>/script_vo.json).
Measures pacing, duration, hook strength, and AI clichés without judging creative taste.

Usage:
  python tools/script_check.py <script.md|script.txt|script_vo.json> [--short] [--en] [--wpm N]

Defaults:
  - Vietnamese (`vi-VN-NamMinhNeural`, rate "+6%"): ~245 syllables/min (target 620-700 syllables for 2m30-3m00 narrative;
    220-290 syllables for 55-70s Shorts with --short).
  - English (`--en`): 150 wpm.

Exit code 1 on FAIL. Warnings are signals to review, not rigid rules.
"""
import json
import os
import re
import sys

AI_TELLS_VI = [
    "trong thế giới ngày nay",
    "trong thời đại ngày nay",
    "trong xã hội hiện đại",
    "hãy cùng khám phá",
    "hãy cùng tìm hiểu",
    "không chỉ là",
    "một minh chứng cho thấy",
    "thay đổi cuộc chơi",
    "mở khóa sức mạnh",
    "nâng tầm",
    "liền mạch",
    "tối ưu hóa trải nghiệm",
    "bạn có biết rằng",
    "điều ít ai biết",
    "sự thật gây sốc mà không ai nói",
    "hãy tưởng tượng một thế giới",
    "không thể phủ nhận rằng",
    "bước vào hành trình",
    "nói lời tạm biệt với",
    "đó chính là lý do tại sao",
]

AI_TELLS_EN = [
    "delve", "tapestry", "testament to", "in today's fast-paced", "in today's world", "ever-evolving",
    "game-changer", "game changer", "revolutionize", "unlock the power", "unleash", "elevate your",
    "seamless", "seamlessly", "cutting-edge", "next level", "look no further", "imagine a world",
    "buckle up", "let's dive in", "dive into", "without further ado", "it's not just", "isn't just",
    "more than just", "the best part?", "here's the thing", "picture this", "say goodbye to",
    "transform the way", "embark", "journey", "realm", "landscape", "supercharge", "harness",
    "leverage", "robust", "crucial", "pivotal", "let that sink in", "this changes everything",
]

WEAK_OPENERS_VI = [
    "xin chào các bạn",
    "chào các bạn",
    "chào mừng các bạn",
    "hello các bạn",
    "trong video hôm nay",
    "hôm nay mình sẽ",
    "hôm nay chúng ta sẽ",
    "bạn có bao giờ tự hỏi",
    "bạn có biết không",
    "các bạn thân mến",
]

WEAK_OPENERS_EN = [
    "hey guys", "hi guys", "welcome back", "in this video", "today we're going to",
    "today i'm going to", "have you ever wondered", "did you know", "hello everyone", "what's up",
]

NOT_X_ITS_Y_EN = re.compile(
    r"\b(it's|it is|this is|that's|this isn't|it isn't|that isn't)\s+(not\s+)?(just\s+|only\s+)?"
    r"(a |an |the )?[\w' -]{1,30}[.,;:—–-]+\s*(it's|it is|this is|that's)\b"
)
NOT_X_MA_Y_VI = re.compile(r"không\s+(chỉ\s+)?phải\s+là[^.!?\n]{1,45}[,;:—–-]+\s*mà\s+(chính\s+)?là")


def load(path):
    if path.lower().endswith(".json"):
        data = json.loads(open(path, encoding="utf-8").read())
        raw_parts = data.get("parts", [])
        parts = []
        for idx, p in enumerate(raw_parts, 1):
            lines = p if isinstance(p, list) else [str(p)]
            parts.append({"name": f"Part {idx}", "lines": [l.strip() for l in lines if str(l).strip()]})
        meta = {
            "pause_sec": float(data.get("pause_sec", 0.0)),
            "max_duration": data.get("max_duration"),
            "rate": data.get("rate"),
        }
        return parts, meta

    text = open(path, encoding="utf-8").read()
    parts, cur, started = [], None, False
    for line in text.splitlines():
        s = line.strip()
        head = re.match(r"^(##\s+(.+)|===\s*(.+?)\s*===)$", s)
        if head:
            started = True
            cur = {"name": (head.group(2) or head.group(3)).strip(), "lines": []}
            parts.append(cur)
            continue
        if not started or not s or s == "---" or s.startswith("#") or s.startswith(">"):
            continue
        cur["lines"].append(s)
    if not parts:
        parts = [{"name": "script", "lines": [l.strip() for l in text.splitlines() if l.strip()]}]
    return parts, {}


def clean(s):
    s = re.sub(r"<break[^>]*/>", " ", s)
    s = re.sub(r"\[[^\]]*\]", " ", s)  # strip [visual: ...] / [proof: ...] cues
    return s.replace("…", ", ").replace("’", "'").replace("“", '"').replace("”", '"')


def tokens(s):
    # Unicode-aware token counter so Vietnamese syllables with diacritics are counted accurately
    return re.findall(r"[^\W_]+(?:['%$.:-][^\W_]+)*", clean(s), flags=re.UNICODE)


def fmt_mmss(sec):
    sec = max(0, int(round(sec)))
    return f"{sec // 60}:{sec % 60:02d}"


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        sys.exit(2)

    path = args[0]
    short = "--short" in args
    en = "--en" in args
    default_wpm = 150.0 if en else 245.0
    wpm = float(args[args.index("--wpm") + 1]) if "--wpm" in args else default_wpm

    parts, meta = load(path)
    res = []

    def add(level, check, msg):
        res.append((level, check, msg))

    pause_sec = meta.get("pause_sec", 0.0)
    t, total_words, timeline = 0.0, 0, []
    for idx, p in enumerate(parts):
        n = sum(len(tokens(l)) for l in p["lines"])
        total_words += n
        timeline.append((t, p["name"], n))
        t += n / wpm * 60.0
        if idx < len(parts) - 1 and pause_sec > 0:
            t += pause_sec
    total = t

    all_lines = [(p["name"], l) for p in parts for l in p["lines"]]
    if not all_lines:
        add("FAIL", "script", "no spoken lines found")
    else:
        first_clean = clean(all_lines[0][1]).lower().strip(' "\'«»')
        openers = WEAK_OPENERS_EN if en else (WEAK_OPENERS_VI + WEAK_OPENERS_EN)
        for o in openers:
            if first_clean.startswith(o):
                add("FAIL", "hook", f"opens with weak filler '{o}': start directly on tension, paradox, or stakes")
        first_sent = re.split(r"[.!?]+", clean(all_lines[0][1]))[0].strip()
        n_first = len(tokens(first_sent))
        if short and n_first > (14 if en else 22):
            add("WARN", "hook", f"opening sentence is {n_first} words; tighten first beat for instant scroll-stop")

    ai_tells = AI_TELLS_EN if en else (AI_TELLS_VI + AI_TELLS_EN)
    max_sent = 25 if en else 34
    for name, line in all_lines:
        low = clean(line).lower()
        for phrase in ai_tells:
            if phrase in low:
                add("WARN", "ai-tell", f"[{name}] '{phrase}': rewrite in concrete, spoken language")
        if NOT_X_ITS_Y_EN.search(low) or NOT_X_MA_Y_VI.search(low):
            add("WARN", "ai-tell", f"[{name}] 'không phải X mà là Y' / 'not X, it's Y' template: state Y directly")
        for sent in re.split(r"[.!?]+", clean(line)):
            n = len(tokens(sent))
            if n > max_sent:
                add("WARN", "ear", f"[{name}] {n}-word sentence (>{max_sent}), split for breath: '{sent.strip()[:70]}...'")

    spoken = " ".join(clean(l) for _, l in all_lines).lower()
    if en:
        n_then = len(re.findall(r"\band then\b", spoken))
        if n_then >= 2:
            add("WARN", "flow", f"'and then' x{n_then}: link beats with 'but' or 'so'")
    else:
        n_roi = len(re.findall(r"\bvà\s+rồi\b|\bsau\s+đó\b", spoken))
        if n_roi >= 3:
            add("WARN", "flow", f"'và rồi / sau đó' x{n_roi}: ưu tiên nối beat bằng 'nhưng' hoặc 'nên / vì thế'")

    # Pacing & workspace-specific duration guardrails (AGENTS.md rule 5)
    if not en:
        if short:
            if total_words > 310:
                add("WARN", "length", f"{total_words} syllables (~{fmt_mmss(total)}) may run past 70s Short target (220-290 syllables)")
        else:
            if total_words > 740:
                add("WARN", "length", f"{total_words} syllables (~{fmt_mmss(total)}) exceeds 620-700 target for 2m30-3m00 natural NamMinh pacing")
            elif total_words < 550 and total > 100:
                add("INFO", "length", f"{total_words} syllables (~{fmt_mmss(total)}) — shorter than standard 2m30-3m00 (620-700 syllables)")

    if meta.get("max_duration") and total > float(meta["max_duration"]):
        add("WARN", "budget", f"estimated {total:.1f}s exceeds script_vo.json max_duration={meta['max_duration']}s (vo_namminh caps atempo at 1.08x)")

    print(f"Script: {os.path.basename(path)} | {total_words} words/syllables | est. {fmt_mmss(total)} (@ {wpm:.0f} wpm"
          + (f", +{pause_sec:g}s pauses" if pause_sec else "") + ")")
    for start_t, name, n in timeline:
        print(f"  [{fmt_mmss(start_t)}] {name} ({n} words)")
    if not res:
        print("ALL CHECKS PASSED")
    else:
        for lvl, chk, msg in res:
            print(f"  {lvl:4} [{chk}] {msg}")
    if any(lvl == "FAIL" for lvl, _, _ in res):
        sys.exit(1)


if __name__ == "__main__":
    main()
