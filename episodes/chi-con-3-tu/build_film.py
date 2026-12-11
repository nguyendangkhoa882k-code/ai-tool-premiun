"""Build film.json and audio/sfx_events.json for 'Chỉ còn 3 từ — Cứu cả thị trấn 5.000 người' (Roblox Blocky Story)."""
import json
import pathlib
import re
import sys

EP_DIR = pathlib.Path(__file__).resolve().parent
SHARED_PIPE = EP_DIR.parent.parent / "shared-engine" / "pipeline"
sys.path.insert(0, str(SHARED_PIPE))
from vo_namminh import find_phrase_t0  # noqa: E402

TIMINGS_PATH = EP_DIR / "audio" / "word_timings.json"
FILM_PATH = EP_DIR / "film.json"
SFX_PATH = EP_DIR / "audio" / "sfx_events.json"

DANGER_WORDS = {
    "0", "00", "03", "3", "4", "5", "90", "câm", "nứt", "toác", "vỡ", "đập",
    "đỏ", "phút", "giây", "nguy", "lạnh", "rầm", "tan", "tành", "nuốt", "chửng",
    "cướp", "giật", "ném", "không", "đủ", "cắt", "tắt", "xám", "kinh", "hoàng",
}
SUCCESS_WORDS = {
    "5000", "5.000", "tặng", "bừng", "sáng", "rực", "cứu", "mỉm", "cười",
    "vẫy", "tay", "đỉnh", "hơn", "giảm", "99", "sân", "khấu",
}


def norm_word(w: str) -> str:
    return re.sub(r"[^\w]", "", w.lower())


def build_karaoke_chunks(words, pauses):
    """Group word timings into crisp 2-3 word Roblox karaoke caption chunks (never crossing pauses/sentences)."""
    chunks = []
    cur = []
    p_ranges = [(p["t0"], p["t1"]) for p in pauses]

    def inside_pause(t):
        return any(a - 0.05 <= t <= b + 0.05 for a, b in p_ranges)

    def flush():
        nonlocal cur
        if not cur:
            return
        text_low = " ".join(norm_word(x["w"]) for x in cur)
        chant_color = None
        if "tiền mua từ" in text_low:
            chant_color = "#EE8E41"
        elif "vàng trên đồi" in text_low or text_low in ("vàng", "trên", "đồi", "vàng trên", "trên đồi"):
            # Highlight the iconic 3 words in bold yellow!
            if cur[0]["t0"] > 110.0 and cur[0]["t0"] < 145.0:
                chant_color = "#F8F30C"

        w_objs = []
        for idx, x in enumerate(cur):
            nw = norm_word(x["w"])
            col = None
            if nw in DANGER_WORDS:
                col = "#E1335D"
            elif nw in SUCCESS_WORDS:
                col = "#4CD964"
            t1_adj = cur[idx + 1]["t0"] if idx + 1 < len(cur) else x["t1"] + 0.06
            w_objs.append({
                "w": x["w"],
                "t0": round(x["t0"], 3),
                "t1": round(max(x["t1"], t1_adj), 3),
                **({"color": col} if col else {}),
            })
        chunks.append({
            "t0": round(cur[0]["t0"], 3),
            "t1": round(cur[-1]["t1"] + 0.08, 3),
            "words": w_objs,
            **({"chantColor": chant_color} if chant_color else {}),
        })
        cur = []

    for w in words:
        if inside_pause(w["t0"]):
            flush()
            continue
        if cur:
            prev = cur[-1]
            gap = w["t0"] - prev["t1"]
            prev_end = prev["w"][-1] in ".?!:,"
            char_len = sum(len(x["w"]) + 1 for x in cur) + len(w["w"])
            # Keep signature 3-word phrases ("Tiền mua từ!", "Vàng! Trên! Đồi!") together when close
            if gap > 0.38 or (prev["w"][-1] in ".?!:") or len(cur) >= 3 or char_len > 20 or (prev_end and len(cur) >= 2):
                flush()
        cur.append(w)
    flush()
    return chunks


def find_t(words, part_idx, phrase, after=0.0, fallback=None):
    try:
        return float(find_phrase_t0(words, part_idx, phrase, start_after=after))
    except Exception as e:
        if fallback is not None:
            print(f"  [warn] phrase not matched: '{phrase}' p{part_idx} after {after:.1f}s ({e}) -> fallback {fallback:.2f}s")
            return fallback
        raise


def main():
    if not TIMINGS_PATH.exists():
        raise SystemExit(f"Missing {TIMINGS_PATH}. Run vo_namminh.py first.")
    data = json.loads(TIMINGS_PATH.read_text(encoding="utf-8"))
    words = data["words"]
    pauses = data["quizzes"]
    dur = float(data["total_duration"])
    q1 = pauses[0]
    q2 = pauses[1]
    print(f"Loaded VO timings: {dur:.2f}s, {len(words)} words, Q1={q1['t0']:.2f}-{q1['t1']:.2f}s, Q2={q2['t0']:.2f}-{q2['t1']:.2f}s")

    # ---- ANCHOR KEY STORY MOMENTS TO EXACT SPOKEN TIMESTAMPS ----
    # Part 0 (0 -> Q1)
    t_two_factions = find_t(words, 0, "Dân thị trấn chia làm hai phe", 3.0, 7.5)
    t_chant = find_t(words, 0, "Tiền mua từ", t_two_factions, t_two_factions + 4.0)
    t_dog = find_t(words, 0, "con chó nhà giàu", t_chant, t_chant + 4.0)
    t_dog_bark = find_t(words, 0, "sủa một tiếng", t_dog, t_dog + 2.5)
    t_kien_intro = find_t(words, 0, "Còn đây là Kiên", t_dog, t_dog + 5.0)
    t_kien_board = find_t(words, 0, "bảng phấn vẽ tay", t_kien_intro, t_kien_intro + 4.5)
    t_festival = find_t(words, 0, "lễ hội đấu giá", t_kien_board, t_kien_board + 4.0)
    t_dam_crack = find_t(words, 0, "con đập thủy điện", t_festival, t_festival + 4.5)
    t_pressure = find_t(words, 0, "Đồng hồ áp suất", t_dam_crack, t_dam_crack + 3.5)
    t_kien_run = find_t(words, 0, "vẽ vội hình con đập", t_pressure, t_pressure + 4.5)
    t_police_toss = find_t(words, 0, "gã bảo vệ cười khẩy", t_kien_run, t_kien_run + 4.0)
    t_alarm_box = find_t(words, 0, "hộp còi báo động", t_police_toss, t_police_toss + 3.5)
    t_alarm_4w = find_t(words, 0, "mật khẩu 4 từ", t_alarm_box, t_alarm_box + 2.5)
    t_quiz1_intro = find_t(words, 0, "Dừng lại 5 giây", t_alarm_4w, q1["t0"] - 9.0)

    # Part 1 (Q1 -> Q2)
    p1_start = q1["t1"]
    t_wrong_shout = p1_start
    t_wrong_beg = find_t(words, 1, "Xin thêm 1 từ", p1_start + 3.0, p1_start + 8.5)
    t_target_stage = find_t(words, 1, "nhắm thẳng lên sân khấu", t_wrong_beg, t_wrong_beg + 4.5)
    t_guards = find_t(words, 1, "hai gã vệ sĩ áo vàng", t_target_stage, t_target_stage + 4.0)
    t_decoy_toss = find_t(words, 1, "Giảm 99", t_guards, t_guards + 3.5)
    t_guards_chase = find_t(words, 1, "Hai gã vệ sĩ tham lam", t_decoy_toss, t_decoy_toss + 3.0)
    t_stage_silence = find_t(words, 1, "Cả quảng trường đột ngột im bặt", t_guards_chase, t_guards_chase + 4.5)
    t_dam_90s = find_t(words, 1, "tường đập vang tiếng rắc", t_stage_silence, t_stage_silence + 4.5)
    t_crowd_laugh = find_t(words, 1, "Khoan đã", t_dam_90s, t_dam_90s + 6.5)
    t_quiz2_intro = find_t(words, 1, "Với đúng 3 từ duy nhất", t_crowd_laugh, q2["t0"] - 7.5)

    # Part 2 (Q2 -> End)
    p2_start = q2["t1"]
    t_silence_mic = p2_start
    t_three_words = find_t(words, 2, "Vàng", p2_start + 2.0, p2_start + 7.2)
    t_badge_zero = find_t(words, 2, "Bảng đếm trên đầu Kiên", t_three_words, t_three_words + 2.5)
    t_money_eyes = find_t(words, 2, "mắt cả 5000 người", t_badge_zero, t_badge_zero + 3.5)
    t_roll_mayor = find_t(words, 2, "Ông Thị Trưởng", t_money_eyes, t_money_eyes + 2.0)
    t_roll_baker = find_t(words, 2, "Bác bán bánh", t_roll_mayor, t_roll_mayor + 2.2)
    t_roll_dog = find_t(words, 2, "con chó 500 từ", t_roll_baker, t_roll_baker + 2.2)
    t_dam_burst = find_t(words, 2, "rầm", t_roll_dog, t_roll_dog + 3.5)
    t_flood_wide = find_t(words, 2, "Dòng nước khổng lồ", t_dam_burst, t_dam_burst + 2.5)
    t_hill_silence = find_t(words, 2, "Im lặng", t_flood_wide, t_flood_wide + 4.5)
    t_mayor_gift = find_t(words, 2, "Không ai bảo ai", t_hill_silence, t_hill_silence + 6.5)
    t_badge_5000 = find_t(words, 2, "bừng sáng vàng rực", t_mayor_gift, t_mayor_gift + 5.0)
    t_finale_wave = find_t(words, 2, "Kiên không nói gì nữa", t_badge_5000, t_badge_5000 + 3.0)
    t_cta = find_t(words, 2, "Comment 3 từ", t_finale_wave, dur - 4.0)

    # Build contiguous shot list (auto-stitching t1 = next shot's t0 so there are ZERO gaps/overlaps!)
    raw_shots = [
        # --- ACT 1: TOWN ROAD & WORLD RULE ---
        {
            "id": "s01_town_arch",
            "t0": 0.0,
            "set": "townRoad",
            "lighting": "roblox-day",
            "state": {"mode": "establish"},
            "camera": {"move": "pushIn", "lens": 34, "from": [0.0, 4.6, 13.5], "to": [0.0, 3.6, 8.2], "lookFrom": [0.0, 2.8, -6.0], "lookTo": [0.0, 2.4, -7.0]},
        },
        {
            "id": "s02_two_factions",
            "t0": t_two_factions,
            "set": "townRoad",
            "lighting": "roblox-day",
            "state": {"mode": "establish"},
            "camera": {"move": "pushIn", "lens": 38, "from": [0.4, 2.5, 9.2], "to": [-0.8, 2.1, 6.4], "lookFrom": [0.0, 1.5, 0.5], "lookTo": [-1.2, 1.5, 0.2]},
        },
        {
            "id": "s03_rich_chant",
            "t0": max(t_two_factions + 2.2, t_chant - 0.8),
            "set": "townRoad",
            "lighting": "roblox-day",
            "state": {"mode": "chant"},
            "camera": {"move": "snapZoom", "triggerAt": 0.6, "lensFrom": 36, "lensTo": 46, "from": [-1.2, 1.7, 6.2], "to": [-1.6, 1.85, 4.6], "lookFrom": [-2.0, 1.8, 0.8], "lookTo": [-2.0, 1.9, 0.8], "handheld": True, "handheldAmp": 0.025},
        },
        {
            "id": "s04_dog_bark",
            "t0": t_dog,
            "set": "townRoad",
            "lighting": "roblox-day",
            "state": {"mode": "dog_bark", "barkAt": max(0.6, t_dog_bark - t_dog)},
            "camera": {"move": "pushIn", "lens": 45, "from": [0.8, 1.4, 6.0], "to": [0.2, 1.15, 4.8], "lookFrom": [-0.7, 0.95, 2.9], "lookTo": [-0.55, 0.9, 3.05]},
        },
        {
            "id": "s05_kien_hero_stat",
            "t0": t_kien_intro,
            "set": "townRoad",
            "lighting": "roblox-day",
            "state": {"mode": "kien_intro", "holdBoard": False, "face": "worried"},
            "camera": {"move": "pushIn", "lens": 42, "from": [0.35, 1.95, 12.6], "to": [0.0, 1.85, 11.4], "lookFrom": [0.0, 1.85, 7.6], "lookTo": [0.0, 1.88, 7.6]},
        },
        {
            "id": "s06_kien_chalkboard",
            "t0": t_kien_board,
            "set": "townRoad",
            "lighting": "roblox-day",
            "state": {"mode": "kien_intro", "holdBoard": True, "face": "worried"},
            "camera": {"move": "pushIn", "lens": 44, "from": [-1.1, 1.5, 10.5], "to": [-0.5, 1.45, 9.7], "lookFrom": [0.15, 1.38, 7.6], "lookTo": [0.2, 1.42, 7.6]},
        },

        # --- ACT 2: FESTIVAL & HYDRO DAM CRISIS ---
        {
            "id": "s07_festival_valley",
            "t0": t_festival,
            "set": "auctionStage",
            "lighting": "roblox-day",
            "state": {"mode": "crowd_chant", "crowdMode": "chant", "jumboMode": "auction"},
            "camera": {"move": "revealPullback", "lens": 32, "from": [0.0, 3.4, 9.0], "to": [0.0, 6.2, 13.5], "lookFrom": [0.0, 3.2, -5.0], "lookTo": [0.0, 5.2, -16.0]},
        },
        {
            "id": "s08_dam_crack",
            "t0": t_dam_crack,
            "set": "hydroDam",
            "lighting": "roblox-danger",
            "state": {"mode": "inspect", "crackLevel": 0.72, "faceDam": True, "timeLabel": "5 PHÚT"},
            "camera": {"move": "snapZoom", "triggerAt": 0.4, "lensFrom": 30, "lensTo": 42, "from": [2.2, 5.2, 13.5], "to": [1.0, 7.8, 9.2], "lookFrom": [0.0, 9.5, -2.5], "lookTo": [0.0, 10.2, -2.5], "handheld": True, "handheldAmp": 0.04},
        },
        {
            "id": "s09_pressure_panel",
            "t0": t_pressure,
            "set": "hydroDam",
            "lighting": "roblox-danger",
            "state": {"mode": "inspect", "crackLevel": 0.90, "faceDam": False, "timeLabel": "5 PHÚT"},
            "camera": {"move": "pushIn", "lens": 33, "from": [-0.65, 4.3, 11.4], "to": [-0.85, 4.1, 9.8], "lookFrom": [-0.90, 3.75, 1.6], "lookTo": [-0.95, 3.75, 1.6], "handheld": True, "handheldAmp": 0.025},
        },
        {
            "id": "s10_kien_draw_run",
            "t0": t_kien_run,
            "set": "hydroDam",
            "lighting": "roblox-danger",
            "state": {"mode": "draw_and_run", "crackLevel": 0.95, "timeLabel": "5 PHÚT"},
            "camera": {"move": "pushIn", "lens": 40, "from": [0.5, 4.1, 6.8], "to": [3.2, 4.0, 6.2], "lookFrom": [1.2, 3.6, 1.75], "lookTo": [3.6, 3.5, 1.75]},
        },

        # --- POLICE GATE & 4-WORD ALARM LOCK + QUIZ #1 ---
        {
            "id": "s11_police_toss",
            "t0": t_police_toss,
            "set": "policeAlarm",
            "lighting": "roblox-day",
            "state": {"mode": "toss_board"},
            "camera": {"move": "pushIn", "lens": 36, "from": [-0.85, 1.95, 7.0], "to": [-1.05, 1.85, 6.0], "lookFrom": [-0.85, 1.55, 0.5], "lookTo": [-0.90, 1.55, 0.5], "handheld": True, "handheldAmp": 0.028},
        },
        {
            "id": "s12_alarm_rush",
            "t0": t_alarm_box,
            "set": "policeAlarm",
            "lighting": "roblox-day",
            "state": {"mode": "rush_alarm"},
            "camera": {"move": "pushIn", "lens": 38, "from": [0.5, 2.0, 6.6], "to": [1.5, 1.9, 5.1], "lookFrom": [1.6, 1.65, 0.8], "lookTo": [1.8, 1.75, 0.5]},
        },
        {
            "id": "s13_alarm_4words",
            "t0": t_alarm_4w,
            "set": "policeAlarm",
            "lighting": "roblox-danger",
            "state": {"mode": "alarm_quiz"},
            "camera": {"move": "snapZoom", "triggerAt": 0.35, "lensFrom": 40, "lensTo": 50, "from": [1.6, 1.95, 5.4], "to": [1.8, 1.9, 4.1], "lookFrom": [1.9, 1.85, 0.6], "lookTo": [2.05, 1.9, 0.3]},
        },
        {
            "id": "s14_quiz1_question",
            "t0": t_quiz1_intro,
            "set": "policeAlarm",
            "lighting": "roblox-danger",
            "state": {"mode": "alarm_quiz"},
            "camera": {"move": "pushIn", "lens": 38, "from": [0.4, 2.2, 6.5], "to": [1.2, 2.05, 5.4], "lookFrom": [1.4, 1.75, 0.9], "lookTo": [1.6, 1.85, 0.8], "arcDeg": 8},
        },
        {
            "id": "s15_quiz1_countdown",
            "t0": q1["t0"],
            "set": "policeAlarm",
            "lighting": "roblox-danger",
            "state": {"mode": "alarm_quiz"},
            "camera": {"move": "pushIn", "lens": 34, "from": [0.85, 2.25, 6.8], "to": [1.15, 2.15, 5.9], "lookFrom": [1.35, 1.85, 0.7], "lookTo": [1.45, 1.85, 0.6], "arcDeg": -10},
        },

        # --- ACT 3: ELIMINATING WRONG CHOICES & STAGE HEIST ---
        {
            "id": "s16_wrong_shout",
            "t0": t_wrong_shout,
            "set": "auctionStage",
            "lighting": "roblox-day",
            "state": {"mode": "crowd_chant", "crowdMode": "chant", "jumboMode": "auction"},
            "camera": {"move": "pushIn", "lens": 36, "from": [-2.2, 2.2, 8.6], "to": [0.8, 2.0, 6.2], "lookFrom": [0.0, 1.5, 2.2], "lookTo": [0.0, 1.5, 1.5], "handheld": True, "handheldAmp": 0.03},
        },
        {
            "id": "s17_wrong_beg",
            "t0": t_wrong_beg,
            "set": "auctionStage",
            "lighting": "roblox-day",
            "state": {"mode": "crowd_chant", "crowdMode": "chant", "jumboMode": "auction"},
            "camera": {"move": "pushIn", "lens": 42, "from": [-1.8, 2.8, 6.8], "to": [-1.0, 3.6, 4.2], "lookFrom": [0.0, 4.1, -6.5], "lookTo": [0.0, 4.4, -6.8]},
        },
        {
            "id": "s18_target_mic",
            "t0": t_target_stage,
            "set": "auctionStage",
            "lighting": "roblox-day",
            "state": {"mode": "guards_block", "crowdMode": "chant", "jumboMode": "auction"},
            "camera": {"move": "pushIn", "lens": 42, "from": [0.0, 2.4, 3.4], "to": [0.0, 3.0, 0.4], "lookFrom": [0.0, 2.9, -2.3], "lookTo": [0.0, 3.0, -2.3]},
        },
        {
            "id": "s19_guards_block",
            "t0": t_guards,
            "set": "auctionStage",
            "lighting": "roblox-day",
            "state": {"mode": "guards_block", "crowdMode": "chant", "jumboMode": "auction"},
            "camera": {"move": "pushIn", "lens": 38, "from": [6.1, 2.2, 6.4], "to": [5.95, 2.0, 5.0], "lookFrom": [5.9, 1.45, 0.3], "lookTo": [5.9, 1.45, 0.1]},
        },
        {
            "id": "s20_decoy_99",
            "t0": t_decoy_toss,
            "set": "auctionStage",
            "lighting": "roblox-day",
            "state": {"mode": "guards_block", "crowdMode": "chant", "jumboMode": "auction"},
            "camera": {"move": "snapZoom", "triggerAt": 0.3, "lensFrom": 40, "lensTo": 48, "from": [5.4, 1.75, 4.8], "to": [5.7, 1.65, 3.8], "lookFrom": [5.85, 1.45, 1.4], "lookTo": [5.85, 1.45, 1.4]},
        },
        {
            "id": "s21_guards_chase",
            "t0": t_guards_chase,
            "set": "auctionStage",
            "lighting": "roblox-day",
            "state": {"mode": "decoy_chase", "crowdMode": "chant", "jumboMode": "auction"},
            "camera": {"move": "pushIn", "lens": 28, "from": [8.4, 3.6, 10.6], "to": [6.8, 3.4, 9.2], "lookFrom": [6.8, 1.8, -0.2], "lookTo": [5.4, 2.0, -0.8]},
        },
        {
            "id": "s22_stage_silence",
            "t0": t_stage_silence,
            "set": "auctionStage",
            "lighting": "roblox-day",
            "state": {"mode": "mic_hero", "crowdMode": "silence", "jumboMode": "silence", "kienPose": "mic_speak", "kienFace": "stern", "damOverflow": True},
            "camera": {"move": "revealPullback", "lens": 34, "from": [0.0, 3.3, 1.6], "to": [0.0, 4.0, 6.2], "lookFrom": [0.0, 3.1, -2.8], "lookTo": [0.0, 3.1, -2.8]},
        },
        {
            "id": "s23_dam_90sec",
            "t0": t_dam_90s,
            "set": "hydroDam",
            "lighting": "roblox-danger",
            "state": {"mode": "no_kien", "crackLevel": 1.25, "overflow": True, "timeLabel": "90 GIÂY"},
            "camera": {"move": "snapZoom", "triggerAt": 0.4, "lensFrom": 30, "lensTo": 40, "from": [-1.8, 5.5, 14.2], "to": [-0.4, 7.6, 9.6], "lookFrom": [0.0, 9.8, -2.0], "lookTo": [0.0, 10.6, -2.0], "handheld": True, "handheldAmp": 0.055},
        },
        {
            "id": "s24_crowd_mock",
            "t0": t_crowd_laugh,
            "set": "auctionStage",
            "lighting": "roblox-danger",
            "state": {"mode": "mic_hero", "crowdMode": "laugh", "jumboMode": "silence", "kienPose": "mic_speak", "kienFace": "worried", "damOverflow": True},
            "camera": {"move": "pushIn", "lens": 38, "from": [0.2, 3.4, -0.5], "to": [0.0, 2.5, 0.9], "lookFrom": [0.0, 1.4, 4.2], "lookTo": [0.0, 1.45, 3.2]},
        },
        {
            "id": "s25_quiz2_setup",
            "t0": t_quiz2_intro,
            "set": "auctionStage",
            "lighting": "roblox-danger",
            "state": {"mode": "mic_hero", "crowdMode": "silence", "jumboMode": "silence", "kienPose": "mic_speak", "kienFace": "stern", "damOverflow": True},
            "camera": {"move": "pushIn", "lens": 46, "from": [0.8, 3.35, 1.1], "to": [0.0, 3.25, -0.15], "lookFrom": [0.0, 3.2, -2.8], "lookTo": [0.0, 3.2, -2.8]},
        },
        {
            "id": "s26_quiz2_countdown",
            "t0": q2["t0"],
            "set": "auctionStage",
            "lighting": "roblox-danger",
            "state": {"mode": "mic_hero", "crowdMode": "silence", "jumboMode": "silence", "kienPose": "mic_speak", "kienFace": "stern", "damOverflow": True},
            "camera": {"move": "pushIn", "lens": 38, "from": [-0.8, 3.65, 2.3], "to": [0.8, 3.55, 2.0], "lookFrom": [0.0, 3.65, -2.8], "lookTo": [0.0, 3.65, -2.8], "arcDeg": 12},
        },

        # --- ACT 4: SILENCE -> "VÀNG! TRÊN! ĐỒI!" -> STAMPEDE -> DAM BURST ---
        {
            "id": "s27_silence_breath",
            "t0": t_silence_mic,
            "set": "auctionStage",
            "lighting": "roblox-danger",
            "state": {"mode": "mic_hero", "crowdMode": "silence", "jumboMode": "silence", "kienPose": "mic_speak", "kienFace": "stern", "damOverflow": True},
            "camera": {"move": "pushIn", "lens": 44, "from": [0.0, 3.45, 1.2], "to": [0.0, 3.35, 0.25], "lookFrom": [0.0, 3.40, -2.85], "lookTo": [0.0, 3.45, -2.85]},
        },
        {
            "id": "s28_three_words",
            "t0": t_three_words,
            "set": "auctionStage",
            "lighting": "roblox-day",
            "state": {
                "mode": "mic_hero",
                "crowdMode": "silence",
                "jumboMode": "gold_hype",
                "kienPose": "mic_speak",
                "kienFace": "angry_shout",
                "badgeSequence": "countdown_3_to_0",
                "stepSec": max(0.55, (t_badge_zero - t_three_words) / 3.0),
                "damOverflow": True,
            },
            "camera": {"move": "snapZoom", "triggerAt": 0.15, "lensFrom": 40, "lensTo": 46, "from": [0.0, 3.45, 0.75], "to": [0.0, 3.42, 0.15], "lookFrom": [0.0, 3.48, -2.85], "lookTo": [0.0, 3.55, -2.85], "handheld": True, "handheldAmp": 0.022},
        },
        {
            "id": "s29_badge_zero",
            "t0": t_badge_zero,
            "set": "auctionStage",
            "lighting": "roblox-day",
            "state": {"mode": "mic_hero", "crowdMode": "silence", "jumboMode": "gold_hype", "kienPose": "idle", "kienFace": "worried", "badgeText": "00 TỪ", "damOverflow": True},
            "camera": {"move": "pushIn", "lens": 46, "from": [0.3, 3.65, 0.5], "to": [0.0, 3.72, 0.0], "lookFrom": [0.0, 3.65, -2.85], "lookTo": [0.0, 3.75, -2.85]},
        },
        {
            "id": "s30_money_eyes",
            "t0": t_money_eyes,
            "set": "auctionStage",
            "lighting": "roblox-day",
            "state": {"mode": "mic_hero", "crowdMode": "money_eyes", "jumboMode": "gold_hype", "kienPose": "idle", "kienFace": "smile", "badgeText": "00 TỪ"},
            "camera": {"move": "snapZoom", "triggerAt": 0.25, "lensFrom": 36, "lensTo": 44, "from": [-0.3, 2.35, -1.5], "to": [-0.2, 2.15, -0.5], "lookFrom": [-0.4, 1.55, 2.2], "lookTo": [-0.4, 1.55, 2.2]},
        },
        {
            "id": "s31_rollcall_mayor",
            "t0": t_roll_mayor,
            "set": "hilltopFlood",
            "lighting": "roblox-day",
            "state": {"mode": "stampede_mayor"},
            "camera": {"move": "pushIn", "lens": 36, "from": [1.5, 6.8, 9.2], "to": [0.8, 7.2, 9.35], "lookFrom": [0.0, 4.0, 3.5], "lookTo": [0.0, 5.5, 6.2], "handheld": True, "handheldAmp": 0.035},
        },
        {
            "id": "s32_rollcall_baker",
            "t0": t_roll_baker,
            "set": "hilltopFlood",
            "lighting": "roblox-day",
            "state": {"mode": "stampede_baker"},
            "camera": {"move": "pushIn", "lens": 36, "from": [-1.8, 6.8, 9.2], "to": [-0.9, 7.2, 9.35], "lookFrom": [-0.4, 4.0, 3.5], "lookTo": [0.0, 5.5, 6.2], "handheld": True, "handheldAmp": 0.035},
        },
        {
            "id": "s33_rollcall_dog",
            "t0": t_roll_dog,
            "set": "hilltopFlood",
            "lighting": "roblox-day",
            "state": {"mode": "stampede_dog"},
            "camera": {"move": "pushIn", "lens": 40, "from": [1.2, 6.4, 9.2], "to": [0.4, 7.0, 9.35], "lookFrom": [0.0, 3.9, 4.0], "lookTo": [0.0, 5.4, 6.6], "handheld": True, "handheldAmp": 0.038},
        },
        {
            "id": "s34_dam_burst",
            "t0": max(t_roll_dog + 1.8, t_dam_burst - 0.55),
            "set": "hilltopFlood",
            "lighting": "roblox-danger",
            "state": {"mode": "dam_burst", "burstDur": 2.9},
            "camera": {"move": "revealPullback", "lens": 28, "from": [0.0, 11.2, 4.5], "to": [0.0, 13.4, 10.5], "lookFrom": [0.0, 5.2, -24.0], "lookTo": [0.0, 3.5, -16.0], "handheld": True, "handheldAmp": 0.08, "shakeAfter": 0.5, "shakeDecay": 0.65},
        },
        {
            "id": "s35_flood_overlook",
            "t0": t_flood_wide,
            "set": "hilltopFlood",
            "lighting": "roblox-danger",
            "state": {"mode": "valley_flooded"},
            "camera": {"move": "pushIn", "lens": 32, "from": [3.5, 10.8, 16.5], "to": [-2.2, 10.0, 15.2], "lookFrom": [0.0, 5.5, -6.0], "lookTo": [0.0, 4.5, -12.0]},
        },

        # --- ACT 5: GOLDEN SUNSET PAYOFF & 5.000 TỪ GIFT + CTA ---
        {
            "id": "s36_hilltop_silence",
            "t0": t_hill_silence,
            "set": "goldenPayoff",
            "lighting": "roblox-golden",
            "state": {"mode": "silence_respect"},
            "camera": {"move": "pushIn", "lens": 42, "from": [0.6, 2.2, 5.4], "to": [0.0, 1.85, 3.8], "lookFrom": [0.0, 1.55, 0.0], "lookTo": [0.0, 1.60, 0.0]},
        },
        {
            "id": "s37_gift_orbs",
            "t0": t_mayor_gift,
            "set": "goldenPayoff",
            "lighting": "roblox-golden",
            "state": {"mode": "gift_stream", "giftDur": max(2.8, t_badge_5000 - t_mayor_gift + 1.2)},
            "camera": {"move": "revealPullback", "lens": 36, "from": [0.0, 2.1, 4.2], "to": [0.0, 3.1, 6.6], "lookFrom": [0.0, 1.9, -0.4], "lookTo": [0.0, 2.0, -0.4], "arcDeg": 16},
        },
        {
            "id": "s38_badge_5000_gold",
            "t0": t_badge_5000,
            "set": "goldenPayoff",
            "lighting": "roblox-golden",
            "state": {"mode": "finale_wave"},
            "camera": {"move": "snapZoom", "triggerAt": 0.2, "lensFrom": 40, "lensTo": 50, "from": [-0.8, 2.25, 4.6], "to": [0.0, 2.15, 3.5], "lookFrom": [0.0, 2.15, 0.0], "lookTo": [0.0, 2.25, 0.0]},
        },
        {
            "id": "s39_finale_wave_cta",
            "t0": t_finale_wave,
            "set": "goldenPayoff",
            "lighting": "roblox-golden",
            "state": {"mode": "finale_wave"},
            "camera": {"move": "pushIn", "lens": 44, "from": [0.0, 1.85, 4.1], "to": [0.0, 1.75, 3.45], "lookFrom": [0.0, 1.65, 0.0], "lookTo": [0.0, 1.65, 0.0]},
        },
    ]

    # Sanitize & stitch contiguous shot boundaries cleanly
    shots = []
    for i, s in enumerate(raw_shots):
        t0 = round(float(s["t0"]), 3)
        if i > 0 and t0 <= shots[-1]["t0"] + 0.5:
            t0 = round(shots[-1]["t0"] + 1.2, 3)
        s["t0"] = t0
        shots.append(s)
    for i in range(len(shots)):
        shots[i]["t1"] = round(shots[i + 1]["t0"] if i + 1 < len(shots) else dur, 3)

    # ---- STAT CARD HUD, QUIZZES, IMPACT FRAME, GLITCH CUTS, CTA CARD ----
    stat_cards = [
        {
            "t0": round(t_kien_intro + 0.25, 3),
            "t1": round(t_festival - 0.25, 3),
            "pill": "CƯ DÂN #409",
            "subtitle": "THUNG LŨNG 100 TỪ",
            "rows": [
                [{"k": "TÊN:", "v": "KIÊN", "color": "#ffffff"}, {"k": "NGHỀ:", "v": "THỢ ỐNG", "color": "#7fd4ff"}],
                [{"k": "CÒN LẠI:", "v": "03 TỪ", "color": "#ff546e"}, {"k": "GIAO TIẾP:", "v": "BẢNG PHẤN", "color": "#F8F30C"}],
            ],
        },
    ]

    quizzes = [
        {
            "t0": round(q1["t0"], 3),
            "t1": round(q1["t1"], 3),
            "title": "SUY LUẬN TRONG 5 GIÂY!",
            "question": "Còi đòi 4 từ, Kiên chỉ còn 3 từ — Cậu sẽ làm gì?",
            "choices": [
                {"label": "A. HÉT 'ĐẬP VỠ!'", "border": "#E1335D", "color": "#ff7a92"},
                {"label": "B. XIN THÊM 1 TỪ", "border": "#EE8E41", "color": "#ffc078"},
                {"label": "C. LÊN SÂN KHẤU", "border": "#4CD964", "color": "#8af59b"},
            ],
        },
        {
            "t0": round(q2["t0"], 3),
            "t1": round(q2["t1"], 3),
            "title": "THỬ THÁCH CUỐI · 5 GIÂY!",
            "question": "3 từ nào khiến 5.000 người tự chạy lên đỉnh đồi?",
            "choices": [
                {"label": "A. ĐẬP SẮP VỠ!", "border": "#E1335D", "color": "#ff7a92"},
                {"label": "B. CHẠY LÊN ĐỒI!", "border": "#EE8E41", "color": "#ffc078"},
                {"label": "C. ??? (3 TỪ)", "border": "#F8F30C", "color": "#F8F30C"},
            ],
        },
    ]

    impact_frames = [
        {"t0": round(t_dam_burst, 3), "cx": 0.50, "cy": 0.38},
    ]

    glitch_cuts = [
        {"t0": round(t_festival, 3)},
        {"t0": round(t_police_toss, 3)},
        {"t0": round(t_stage_silence, 3)},
        {"t0": round(t_roll_mayor, 3)},
        {"t0": round(t_hill_silence, 3)},
    ]

    cta_card = {
        "t0": round(min(t_cta - 1.5, dur - 5.5), 3),
        "t1": round(dur, 3),
        "top": "COMMENT BÊN DƯỚI",
        "big": "3 TỪ CỦA BẠN?",
        "bottom": 'CÂU NÀO ĐỈNH HƠN "VÀNG TRÊN ĐỒI"?',
    }

    # 16 hand-picked QA timestamps covering ALL 6 sets + Stat Card + Dog + Dam + Police + Quiz 1 + Decoy + Quiz 2 + 3 Words + $$ + Stampede + Flood + 5.000 Orbs + Final CTA!
    def mid(sid):
        for s in shots:
            if s["id"] == sid:
                return round((s["t0"] + s["t1"]) * 0.5, 2)
        return 1.0

    qa_times = [
        mid("s01_town_arch"),        # 1. townRoad arch sign
        mid("s04_dog_bark"),         # 2. townRoad dog 499 TỪ
        mid("s05_kien_hero_stat"),   # 3. townRoad Kiên + Stat Card HUD
        mid("s08_dam_crack"),        # 4. hydroDam crack + jets
        mid("s09_pressure_panel"),   # 5. hydroDam 5-min alarm panel
        mid("s11_police_toss"),      # 6. policeAlarm guard tossing board
        round(q1["t0"] + 2.2, 2),    # 7. policeAlarm 4-word lock + Quiz #1 HUD
        mid("s19_guards_block"),     # 8. auctionStage 2 yellow guards + GIẢM 99%
        mid("s21_guards_chase"),     # 9. auctionStage decoy chase & stage vault
        round(q2["t0"] + 2.2, 2),    # 10. auctionStage mic + Quiz #2 HUD
        round(t_three_words + 1.1, 2),  # 11. auctionStage "VÀNG! TRÊN! ĐỒI!" + soundwaves
        mid("s30_money_eyes"),       # 12. auctionStage $$ money eyes crowd
        mid("s31_rollcall_mayor"),   # 13. hilltopFlood Mayor stampede uphill
        round(t_dam_burst + 1.3, 2), # 14. hilltopFlood dam shattered + flood surge
        round(t_mayor_gift + 2.2, 2),# 15. goldenPayoff sunset + golden orbs stream
        round(dur - 1.6, 2),         # 16. goldenPayoff 5.000 TỪ + Kiên wave + CTA
    ]

    karaoke_chunks = build_karaoke_chunks(words, pauses)

    film = {
        "slug": "chi-con-3-tu",
        "title": "Chỉ còn 3 từ — Cứu cả thị trấn 5.000 người",
        "style": "roblox",
        "setModule": "./set.js",
        "width": 1080,
        "height": 1920,
        "fps": 30,
        "duration": round(dur, 3),
        "gradeDim": 0.85,
        "vo": "audio/mix.wav",
        "shots": shots,
        "karaokeChunks": karaoke_chunks,
        "statCards": stat_cards,
        "quizzes": quizzes,
        "impactFrames": impact_frames,
        "glitchCuts": glitch_cuts,
        "ctaCard": cta_card,
        "qaTimes": qa_times,
    }
    FILM_PATH.write_text(json.dumps(film, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {FILM_PATH.name}: {len(shots)} shots, {len(karaoke_chunks)} karaoke chunks, {len(qa_times)} QA picks")

    # ---- AUDIO MIX / PROCEDURAL SFX EVENTS ----
    sfx_events = [
        {"at": 0.15, "sfx": "whoosh", "gain": 0.55},
        {"at": round(t_dog_bark, 3), "sfx": "pop", "gain": 0.85},
        {"at": round(t_kien_intro + 0.25, 3), "sfx": "intercom", "gain": 0.55},
        {"at": round(t_dam_crack, 3), "sfx": "boom", "gain": 0.90},
        {"at": round(t_pressure, 3), "sfx": "quiz_beep_urgent", "gain": 0.70},
        {"at": round(t_pressure + 0.45, 3), "sfx": "quiz_beep_urgent", "gain": 0.65},
        {"at": round(t_police_toss + 0.35, 3), "sfx": "slam", "gain": 0.85},
        {"at": round(t_alarm_4w, 3), "sfx": "buzzer", "gain": 0.80},
        {"at": round(t_decoy_toss + 0.2, 3), "sfx": "whoosh", "gain": 0.75},
        {"at": round(t_guards_chase + 0.3, 3), "sfx": "pop", "gain": 0.70},
        {"at": round(t_stage_silence, 3), "sfx": "scratch", "gain": 0.75},
        {"at": round(t_dam_90s, 3), "sfx": "boom", "gain": 0.95},
        # Iconic 3 words impact pops
        {"at": round(t_three_words, 3), "sfx": "boom", "gain": 0.72},
        {"at": round(t_three_words + 0.75, 3), "sfx": "boom", "gain": 0.78},
        {"at": round(t_three_words + 1.50, 3), "sfx": "boom", "gain": 0.88},
        {"at": round(t_badge_zero, 3), "sfx": "metal", "gain": 0.65},
        {"at": round(t_money_eyes, 3), "sfx": "glint", "gain": 0.90},
        {"at": round(t_roll_mayor, 3), "sfx": "whoosh", "gain": 0.75},
        {"at": round(t_roll_baker, 3), "sfx": "whoosh", "gain": 0.70},
        {"at": round(t_roll_dog, 3), "sfx": "pop", "gain": 0.80},
        # MASSIVE DAM BURST!
        {"at": round(t_dam_burst, 3), "sfx": "slam", "gain": 1.00},
        {"at": round(t_dam_burst + 0.08, 3), "sfx": "boom", "gain": 1.00},
        {"at": round(t_dam_burst + 0.55, 3), "sfx": "whoosh", "gain": 0.95},
        # 5.000 TỪ Golden Gift Payoff!
        {"at": round(t_mayor_gift + 0.8, 3), "sfx": "glint", "gain": 0.75},
        {"at": round(t_mayor_gift + 2.0, 3), "sfx": "glint", "gain": 0.85},
        {"at": round(t_badge_5000, 3), "sfx": "fanfare", "gain": 0.95},
        {"at": round(t_badge_5000 + 0.25, 3), "sfx": "glint", "gain": 0.85},
    ]

    sfx_doc = {
        "duration": round(dur, 3),
        "music_style": "curious",
        "quizzes": [
            [round(q1["t0"], 3), round(q1["t1"], 3)],
            [round(q2["t0"], 3), round(q2["t1"], 3)],
        ],
        "shot_starts": [s["t0"] for s in shots[1:]],
        # Dramatic [SILENCE] drops right before the 3 words and on the hilltop aftermath!
        "silence_ranges": [
            [round(t_stage_silence, 3), round(t_dam_90s, 3)],
            [round(t_silence_mic, 3), round(t_three_words + 0.15, 3)],
            [round(t_hill_silence, 3), round(t_mayor_gift - 0.2, 3)],
        ],
        "lift_ranges": [
            [round(t_mayor_gift, 3), round(dur, 3)],
        ],
        "events": sfx_events,
    }
    SFX_PATH.write_text(json.dumps(sfx_doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {SFX_PATH.name}: {len(sfx_events)} SFX cues, {len(sfx_doc['silence_ranges'])} silence drops")


if __name__ == "__main__":
    main()
