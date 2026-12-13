"""Build film.json and audio/sfx_events.json for 'Tại sao máy bay không còn cửa sổ vuông?'
Rick's Clips Cinema-Upgraded 60s Stickman 3D Showcase: ~2.3s/shot rapid cutting,
5 detailed 3D sets, new outfits/hats/acting poses, volumetric explosion & 3D X-ray cutaway."""
import json
import pathlib
import sys

EP_DIR = pathlib.Path(__file__).resolve().parent
SHARED_PIPE = EP_DIR.parent.parent / "shared-engine" / "pipeline"
sys.path.insert(0, str(SHARED_PIPE))
from vo_namminh import find_phrase_t0, group_captions  # noqa: E402

TIMINGS_PATH = EP_DIR / "audio" / "word_timings.json"
FILM_PATH = EP_DIR / "film.json"
SFX_PATH = EP_DIR / "audio" / "sfx_events.json"

EMPHASIS_WORDS = [
    "cửa sổ vuông", "nổ tung", "1952", "phòng khách", "tàu ngầm",
    "kho hồ sơ", "nữ hoàng bầu trời", "xé toạc", "rơi xuống biển",
    "tờ giấy", "góc nhọn", "rách toạc", "mười nghìn mét",
    "chín mươi độ", "vết nứt", "vỡ tung", "bo tròn", "1954",
]


def find_t(words, phrase, after=0.0, fallback=None):
    try:
        return float(find_phrase_t0(words, 0, phrase, start_after=after))
    except Exception as e:
        if fallback is not None:
            print(f"  [warn] phrase not matched: '{phrase}' after {after:.1f}s ({e}) -> fallback {fallback:.2f}s")
            return fallback
        raise


def actor(aid, pos, pose="stand", eyes="dot", brows="flat", mouth="line", extras=None, flipX=False, prop=None, scale=1.0, noShadow=False):
    f = {"at": 0, "eyes": eyes, "brows": brows, "mouth": mouth}
    if extras:
        f["extras"] = extras
    a = {
        "id": aid,
        "pos": list(pos),
        "poses": [{"at": 0, "pose": pose}],
        "faces": [f],
        "scale": scale,
    }
    if flipX:
        a["flipX"] = True
    if prop:
        a["prop"] = prop
    if noShadow:
        a["noShadow"] = True
    return a


def main():
    if not TIMINGS_PATH.exists():
        raise SystemExit(f"Missing {TIMINGS_PATH}. Run vo_namminh.py first.")
    data = json.loads(TIMINGS_PATH.read_text(encoding="utf-8"))
    words = data["words"]
    dur = float(data["total_duration"])
    print(f"Loaded VO timings: {dur:.2f}s, {len(words)} words (Rick's Clips 60s Rapid-Cut Showcase)")

    # ---- 24 TIGHT BEAT ANCHORS (~2.3s/shot!) ----
    t01 = 0.0
    t02 = find_t(words, "cửa sổ vuông", 0.5, 2.0)
    t03 = find_t(words, "cất cánh là nổ tung", t02, 4.6)
    t04 = find_t(words, "Chuyện là năm", t03, 7.2)
    t05 = find_t(words, "khoang khách sang", t04, 10.0)
    t06 = find_t(words, "Nghe cậu phản đối", t05, 13.0)
    t07 = find_t(words, "tàu ngầm cửa tròn", t06, 15.8)
    t08 = find_t(words, "đẩy cậu xuống kho", t07, 18.6)
    t09 = find_t(words, "Chuyến bay đầu tiên", t08, 21.0)
    t10 = find_t(words, "phá mọi kỷ lục", t09, 23.6)
    t11 = find_t(words, "báo chí tung hô", t10, 25.8)
    t12 = find_t(words, "Nhưng chưa đầy hai năm", t11, 28.5)
    t13 = find_t(words, "Hai chiếc máy bay", t12, 31.2)
    t14 = find_t(words, "đột ngột xé toạc", t13, 33.8)
    t15 = find_t(words, "không hề có bão", t14, 36.6)
    t16 = find_t(words, "Thật ra thì", t15, 39.2)
    t17 = find_t(words, "chỉ cần khía một góc nhọn", t16, 42.2)
    t18 = find_t(words, "Ở độ cao mười nghìn mét", t17, 45.6)
    t19 = find_t(words, "phồng lên rồi xẹp xuống", t18, 48.0)
    t20 = find_t(words, "Bốn góc vuông", t19, 50.6)
    t21 = find_t(words, "tạo vết nứt âm thầm", t20, 53.2)
    t22 = find_t(words, "Khi bo tròn cửa sổ", t21, 56.0)
    t23 = find_t(words, "Và từ năm", t22, 59.2)
    t24 = find_t(words, "không một chiếc máy bay", t23, max(dur - 3.6, t23 + 1.4))

    # ---- UPGRADED STICKMAN CAST (NEW OUTFITS + HATS!) ----
    cast = {
        "eng": {"color": "#2f7ad6", "outfit": "engineer", "hair": "tuft-brown", "hat": "engineer-cap"},
        "boss": {"color": "#2a2f3d", "outfit": "suit-tie", "tieColor": "#d9382e", "hair": "side-part-black", "hat": "top-hat", "defaultExtras": ["sunglasses"]},
        "pilot": {"color": "#1f324d", "outfit": "pilot", "hair": "side-part-black", "hat": "pilot-cap"},
        "pass1": {"color": "#d6684f", "outfit": "jacket", "hair": "side-part-black"},
        "press": {"color": "#5f7082", "outfit": "suit-tie", "tieColor": "#f2b830", "hair": "tuft-brown"},
    }

    raw_shots = [
        # ---- HOOK (0:00-0:07): 3 RAPID SHOTS! ----
        {
            "id": "s01_hook_wide_hangar",
            "t0": t01,
            "set": "hangar",
            "lighting": "cinema-hangar",
            "state": {"mode": "default"},
            "actors": [
                actor("eng", [1.0, 0, 0.5], "point-up", "squint", "angry", "line", prop="blueprint"),
                actor("boss", [-1.6, 0, 1.0], "hand-on-hip", "smug", "flat", "smirk"),
            ],
            "camera": {"move": "pushIn", "lens": 28, "from": [0.8, 1.8, 7.6], "to": [1.0, 2.1, 5.2], "lookFrom": [0.4, 2.2, -1.6], "lookTo": [0.6, 2.3, -1.6]},
        },
        {
            "id": "s02_hook_ecu_square_window",
            "t0": t02,
            "set": "hangar",
            "lighting": "cinema-hangar",
            "state": {"mode": "warn_corner"},
            "actors": [
                actor("eng", [1.8, 0, -1.5], "point-left", "wide", "worried", "open-shout", flipX=True),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.12, "lensFrom": 40, "lensTo": 56, "from": [1.0, 2.45, 0.2], "to": [0.9, 2.48, -1.0], "lookFrom": [0.85, 2.45, -3.2], "lookTo": [0.85, 2.45, -3.2]},
        },
        {
            "id": "s03_hook_warning_closeup",
            "t0": t03,
            "set": "hangar",
            "lighting": "chamber-alert",
            "transitionIn": "flashCut",
            "flashColor": "#ff5a4a",
            "state": {"mode": "warn_corner"},
            "actors": [
                actor("eng", [0.0, 0, 1.2], "shout-with-fist-up", "wide", "angry", "open-shout", ["stress-lines"]),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.08, "lensFrom": 42, "lensTo": 54, "from": [0.0, 1.65, 3.8], "to": [0.0, 1.60, 2.7], "lookFrom": [0.0, 1.48, 1.2], "lookTo": [0.0, 1.48, 1.2], "handheld": True, "handheldAmp": 0.04},
        },
        # ---- ACT 2: 1952 LUXURY & MOCKING BOSS (0:07-0:28): 8 RAPID SHOTS! ----
        {
            "id": "s04_1952_comet_hero",
            "t0": t04,
            "set": "hangar",
            "lighting": "cinema-sunset",
            "state": {"mode": "default"},
            "actors": [
                actor("boss", [1.8, 0, 1.8], "hand-on-hip", "smug", "raised", "grin-teeth", flipX=True),
                actor("pilot", [-2.2, 0, 1.4], "stand", "happy", "flat", "smirk"),
            ],
            "camera": {"move": "revealPullback", "lens": 26, "from": [-0.5, 2.2, 5.2], "to": [0.5, 3.2, 9.2], "lookFrom": [-0.2, 2.5, -2.5], "lookTo": [0.0, 2.8, -2.6]},
        },
        {
            "id": "s05_luxury_cabin_window",
            "t0": t05,
            "set": "cabin",
            "lighting": "cinema-sky",
            "state": {},
            "actors": [
                actor("pass1", [-0.2, 0.22, -0.45], "sit", "happy", "flat", "smirk", prop="coffee-cup", noShadow=True),
            ],
            "camera": {"move": "pushIn", "lens": 34, "from": [0.6, 1.85, 3.4], "to": [0.2, 1.75, 2.2], "lookFrom": [-0.1, 1.55, -1.2], "lookTo": [0.0, 1.72, -1.6]},
        },
        {
            "id": "s06_boss_laughs_dismiss",
            "t0": t06,
            "set": "hangar",
            "lighting": "cinema-hangar",
            "state": {"mode": "default"},
            "actors": [
                actor("boss", [0.4, 0, 1.4], "laugh", "smug", "raised", "grin-teeth"),
                actor("eng", [-1.1, 0, 1.6], "stand", "side", "worried", "line", prop="blueprint"),
            ],
            "camera": {"move": "pushIn", "lens": 38, "from": [0.2, 1.65, 5.0], "to": [0.35, 1.60, 3.8], "lookFrom": [0.2, 1.4, 1.4], "lookTo": [0.35, 1.45, 1.4]},
        },
        {
            "id": "s07_boss_submarine_zinger",
            "t0": t07,
            "set": "hangar",
            "lighting": "cinema-hangar",
            "state": {"mode": "default"},
            "actors": [
                actor("boss", [0.0, 0, 1.5], "shrug-dismiss", "smug", "one-up", "open-shout"),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.1, "lensFrom": 40, "lensTo": 50, "from": [-0.2, 1.55, 4.1], "to": [0.0, 1.55, 3.1], "lookFrom": [0.0, 1.45, 1.5], "lookTo": [0.0, 1.48, 1.5]},
        },
        {
            "id": "s08_banished_archive",
            "t0": t08,
            "set": "archiveRoom",
            "lighting": "canteen-spotlight",
            "state": {},
            "actors": [
                actor("eng", [0.0, 0, 0.25], "sit", "side", "worried", "line", ["sweat-drop"], prop="blueprint"),
            ],
            "camera": {"move": "revealPullback", "lens": 34, "from": [0.0, 1.6, 2.8], "to": [0.2, 2.1, 4.8], "lookFrom": [0.0, 1.3, 0.0], "lookTo": [0.0, 1.6, -0.5]},
        },
        {
            "id": "s09_maiden_flight_sky",
            "t0": t09,
            "set": "skyFlight",
            "lighting": "cinema-sky",
            "transitionIn": "flashCut",
            "flashColor": "#ffffff",
            "state": {"phase": "cruise"},
            "actors": [],
            "camera": {"move": "trackWith", "lens": 26, "from": [-6.2, 4.4, 11.2], "to": [3.0, 3.6, 9.6], "lookFrom": [0.0, 1.6, -2.0], "lookTo": [0.3, 1.7, -2.0]},
        },
        {
            "id": "s10_speed_record_streak",
            "t0": t10,
            "set": "skyFlight",
            "lighting": "cinema-sky",
            "state": {"phase": "cruise"},
            "actors": [],
            "camera": {"move": "pushIn", "lens": 30, "from": [7.2, 3.8, 6.6], "to": [5.2, 2.9, 4.8], "lookFrom": [0.4, 1.8, -2.0], "lookTo": [0.2, 1.8, -2.0]},
        },
        {
            "id": "s11_newspaper_queen_of_skies",
            "t0": t11,
            "set": "hangar",
            "lighting": "cinema-sunset",
            "state": {"mode": "press_flash"},
            "actors": [
                actor("boss", [-0.25, 0, 1.6], "point-up", "happy", "raised", "grin-teeth", prop="newspaper"),
                actor("press", [-1.9, 0, 1.8], "crouch-inspect", "happy", "raised", "o"),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.15, "lensFrom": 34, "lensTo": 40, "from": [0.1, 1.75, 5.9], "to": [0.15, 1.75, 4.8], "lookFrom": [0.0, 1.60, 1.6], "lookTo": [0.05, 1.65, 1.6]},
        },
        # ---- ACT 3: DISASTER IN CLEAR SKIES (0:28-0:39): 4 RAPID SHOTS! ----
        {
            "id": "s12_clear_sky_omen",
            "t0": t12,
            "set": "skyFlight",
            "lighting": "chamber-cold",
            "state": {"phase": "crack_buildup"},
            "actors": [],
            "camera": {"move": "pushIn", "lens": 42, "from": [0.6, 2.2, 3.4], "to": [0.2, 2.05, 1.5], "lookFrom": [0.0, 2.0, -1.2], "lookTo": [0.0, 2.05, -0.8], "handheld": True, "handheldAmp": 0.04},
        },
        {
            "id": "s13_cabin_panic_passengers",
            "t0": t13,
            "set": "cabin",
            "lighting": "chamber-alert",
            "state": {},
            "actors": [
                actor("pass1", [-0.2, 0.22, -0.45], "panic-brace", "wide", "worried", "open-shout", ["sweat-drop", "stress-lines"], noShadow=True),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.1, "lensFrom": 34, "lensTo": 46, "from": [0.2, 1.6, 2.8], "to": [0.0, 1.5, 1.9], "lookFrom": [-0.2, 1.3, -0.5], "lookTo": [-0.2, 1.3, -0.5], "handheld": True, "handheldAmp": 0.08},
        },
        {
            "id": "s14_midair_breakup_explosion",
            "t0": t14,
            "set": "skyFlight",
            "lighting": "chamber-alert",
            "transitionIn": "flashCut",
            "flashColor": "#ffaa33",
            "state": {"phase": "breakup"},
            "actors": [],
            "camera": {"move": "revealPullback", "lens": 28, "from": [0.2, 2.2, 4.2], "to": [1.5, 3.4, 8.6], "lookFrom": [0.0, 1.8, -1.8], "lookTo": [0.0, 1.5, -1.8], "handheld": True, "handheldAmp": 0.09, "shakeDecay": 0.8},
        },
        {
            "id": "s15_boss_shocked_hangar",
            "t0": t15,
            "set": "hangar",
            "lighting": "chamber-alert",
            "state": {"mode": "default"},
            "actors": [
                actor("boss", [0.0, 0, 1.4], "panic-brace", "wide", "worried", "grimace", ["sweat-drop", "stress-lines"]),
            ],
            "camera": {"move": "pushIn", "lens": 42, "from": [0.0, 1.65, 4.2], "to": [0.0, 1.60, 3.0], "lookFrom": [0.0, 1.45, 1.4], "lookTo": [0.0, 1.48, 1.4]},
        },
        # ---- ACT 4: 70% CUTAWAY & PAPER-RIP ANALOGY (0:39-0:56): 6 RAPID SHOTS! ----
        {
            "id": "s16_paper_intact_resist",
            "t0": t16,
            "set": "cutawayLab",
            "lighting": "cinema-cutaway",
            "state": {"mode": "paper_flat"},
            "actors": [
                actor("eng", [0.0, 0.35, -0.45], "pull-rip", "squint", "angry", "grimace", noShadow=True),
            ],
            "camera": {"move": "pushIn", "lens": 36, "from": [0.0, 1.75, 4.6], "to": [0.0, 1.65, 3.7], "lookFrom": [0.0, 1.55, 0.2], "lookTo": [0.0, 1.55, 0.2]},
        },
        {
            "id": "s17_paper_notch_rips_apart",
            "t0": t17,
            "set": "cutawayLab",
            "lighting": "cinema-cutaway",
            "transitionIn": "flashCut",
            "flashColor": "#ff5247",
            "state": {"mode": "paper_rip"},
            "actors": [
                actor("eng", [0.0, 0.35, -0.55], "pull-rip", "wide", "raised", "o", noShadow=True),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.25, "lensFrom": 32, "lensTo": 38, "from": [0.0, 1.65, 5.2], "to": [0.0, 1.60, 4.3], "lookFrom": [0.0, 1.50, 0.2], "lookTo": [0.0, 1.50, 0.2], "handheld": True, "handheldAmp": 0.04},
        },
        {
            "id": "s18_altitude_10000m_sky",
            "t0": t18,
            "set": "skyFlight",
            "lighting": "cinema-sky",
            "state": {"phase": "cruise"},
            "actors": [],
            "camera": {"move": "pushIn", "lens": 30, "from": [-3.2, 1.4, 4.8], "to": [-1.2, 1.9, 3.0], "lookFrom": [0.0, 1.8, -2.0], "lookTo": [0.4, 1.9, -2.0]},
        },
        {
            "id": "s19_xray_fuselage_breathes",
            "t0": t19,
            "set": "cutawayLab",
            "lighting": "cinema-cutaway",
            "state": {"mode": "xray_pressure"},
            "actors": [],
            "camera": {"move": "pushIn", "lens": 34, "from": [0.0, 1.95, 6.2], "to": [0.0, 1.95, 5.0], "lookFrom": [0.0, 1.95, 0.0], "lookTo": [0.0, 1.95, 0.0]},
        },
        {
            "id": "s20_xray_90deg_stress_hotspot",
            "t0": t20,
            "set": "cutawayLab",
            "lighting": "cinema-cutaway",
            "state": {"mode": "xray_pressure"},
            "actors": [],
            "camera": {"move": "snapZoom", "triggerAt": 0.15, "lensFrom": 38, "lensTo": 52, "from": [0.6, 2.4, 4.4], "to": [0.9, 2.65, 3.1], "lookFrom": [0.85, 2.65, 0.1], "lookTo": [0.90, 2.70, 0.1]},
        },
        {
            "id": "s21_xray_silent_fatigue_crack",
            "t0": t21,
            "set": "cutawayLab",
            "lighting": "chamber-alert",
            "transitionIn": "flashCut",
            "flashColor": "#ff3b30",
            "state": {"mode": "xray_crack"},
            "actors": [],
            "camera": {"move": "pushIn", "lens": 30, "from": [0.0, 2.35, 7.6], "to": [0.25, 2.45, 6.2], "lookFrom": [0.0, 2.30, 0.1], "lookTo": [0.25, 2.35, 0.1], "handheld": True, "handheldAmp": 0.04},
        },
        # ---- ACT 5: OVAL REDESIGN & GOLDEN SUNSET FINALE (0:56-1:03): 3 SHOTS! ----
        {
            "id": "s22_xray_oval_smooth_flow",
            "t0": t22,
            "set": "cutawayLab",
            "lighting": "cinema-cutaway",
            "transitionIn": "flashCut",
            "flashColor": "#52ffda",
            "state": {"mode": "xray_oval"},
            "actors": [],
            "camera": {"move": "revealPullback", "lens": 30, "from": [0.0, 2.25, 6.6], "to": [0.0, 2.25, 7.8], "lookFrom": [0.0, 2.25, 0.0], "lookTo": [0.0, 2.25, 0.0]},
        },
        {
            "id": "s23_hangar_oval_redesign_hero",
            "t0": t23,
            "set": "hangar",
            "lighting": "cinema-sunset",
            "state": {"mode": "oval_redesign"},
            "actors": [
                actor("eng", [0.8, 0, 0.8], "hand-on-hip", "happy", "raised", "smirk", prop="wrench"),
                actor("pilot", [-1.2, 0, 1.0], "point-up", "happy", "flat", "grin-teeth"),
            ],
            "camera": {"move": "pushIn", "lens": 32, "from": [0.4, 2.1, 6.2], "to": [0.2, 2.1, 4.8], "lookFrom": [0.2, 1.9, -1.2], "lookTo": [0.2, 2.0, -1.4]},
        },
        {
            "id": "s24_golden_sunset_finale_jet",
            "t0": t24,
            "set": "skyFlight",
            "lighting": "cinema-sunset",
            "transitionIn": "dissolve",
            "dissolveFrames": 8,
            "state": {"phase": "sunset_oval"},
            "actors": [],
            "camera": {"move": "revealPullback", "lens": 28, "from": [1.8, 2.0, 3.8], "to": [3.8, 2.8, 7.6], "lookFrom": [0.0, 1.8, -2.0], "lookTo": [-0.4, 1.9, -2.2]},
        },
    ]

    # Stitch contiguous shot boundaries cleanly
    shots = []
    for i, s in enumerate(raw_shots):
        t0 = round(float(s["t0"]), 3)
        if i > 0 and t0 <= shots[-1]["t0"] + 0.45:
            t0 = round(shots[-1]["t0"] + 0.8, 3)
        s["t0"] = t0
        shots.append(s)
    for i in range(len(shots)):
        shots[i]["t1"] = round(shots[i + 1]["t0"] if i + 1 < len(shots) else dur, 3)

    captions = group_captions(words, emphasis_keywords=EMPHASIS_WORDS, max_chars=16)

    stamps = [
        {"text": "NỔ TUNG!", "t0": round(t03 + 0.1, 3), "t1": round(t03 + 1.3, 3), "cx": 540, "cy": 380, "rotDeg": -7},
        {"text": "1952", "t0": round(t04, 3), "t1": round(t04 + 1.3, 3), "cx": 540, "cy": 360, "rotDeg": 0},
        {"text": "10.000 MÉT", "t0": round(t18 + 0.1, 3), "t1": round(t18 + 1.4, 3), "cx": 540, "cy": 360, "rotDeg": 0},
        {"text": "TỪ 1954 ĐẾN NAY", "t0": round(t23, 3), "t1": round(t23 + 1.6, 3), "cx": 540, "cy": 370, "rotDeg": -3},
    ]

    def mid(sid):
        for s in shots:
            if s["id"] == sid:
                return round((s["t0"] + s["t1"]) * 0.5, 2)
        return 1.0

    # 12 hand-picked QA frames covering ALL 5 sets, new outfits/hats, volumetric explosion & 3D X-ray cutaway!
    qa_times = [
        mid("s01_hook_wide_hangar"),          # 1. Grand vaulted hangar + 3D Comet + engineer & boss
        mid("s02_hook_ecu_square_window"),    # 2. Extreme close-up square window corner warning
        mid("s05_luxury_cabin_window"),       # 3. Foreground-framed 1952 luxury cabin + clouds outside
        mid("s06_boss_laughs_dismiss"),       # 4. Top-hat suit boss laughing at engineer
        mid("s08_banished_archive"),          # 5. Dim tungsten archive basement
        mid("s09_maiden_flight_sky"),         # 6. Jet soaring above painted 3D cloud ocean
        mid("s11_newspaper_queen_of_skies"),  # 7. Boss holding "NỮ HOÀNG BẦU TRỜI!" newspaper
        round(t14 + 0.65, 2),                 # 8. Mid-air breakup + volumetric fireball/smoke explosion!
        round(t17 + 0.70, 2),                 # 9. Live 3D paper tearing apart at red V-notch
        mid("s21_xray_silent_fatigue_crack"), # 10. X-ray 90° square window red stress cracks!
        mid("s22_xray_oval_smooth_flow"),     # 11. X-ray rounded oval smooth cyan stress flow!
        round(dur - 1.2, 2),                  # 12. Golden sunset backlit oval jetliner finale!
    ]

    film = {
        "slug": "cua-so-may-bay",
        "title": "Tại sao máy bay không còn cửa sổ vuông?",
        "setModule": "./set.js",
        "width": 1080,
        "height": 1920,
        "fps": 30,
        "duration": round(dur, 3),
        "vo": "audio/mix.wav",
        "cast": cast,
        "shots": shots,
        "captions": captions,
        "quizzes": [],
        "stamps": stamps,
        "endIris": {"start": round(dur - 0.65, 3), "end": round(dur, 3), "cx": 540, "cy": 880},
        "qaTimes": qa_times,
    }
    FILM_PATH.write_text(json.dumps(film, ensure_ascii=False, indent=2), encoding="utf-8")
    avg_shot = dur / len(shots)
    print(f"Wrote {FILM_PATH.name}: {len(shots)} shots (avg {avg_shot:.2f}s/shot!), {len(captions)} captions, {len(stamps)} stamps")

    # ---- UPGRADED CINEMA FOLEY + MUSIC MIX (NO GENERIC CLOCK TICKS!) ----
    sfx_events = [
        {"at": 0.10, "sfx": "whoosh", "gain": 0.55},
        {"at": round(t02 + 0.1, 3), "sfx": "glass_crack", "gain": 0.72},
        {"at": round(t03, 3), "sfx": "boom", "gain": 0.88},
        {"at": round(t05, 3), "sfx": "wind_gust", "gain": 0.55},
        {"at": round(t06 + 0.4, 3), "sfx": "crowd_laugh", "gain": 0.78},
        {"at": round(t08, 3), "sfx": "slam", "gain": 0.70},
        {"at": round(t09, 3), "sfx": "jet_roar", "gain": 0.85},
        {"at": round(t11 + 0.1, 3), "sfx": "camera_shutter", "gain": 0.80},
        {"at": round(t11 + 0.55, 3), "sfx": "camera_shutter", "gain": 0.72},
        {"at": round(t12 + 0.2, 3), "sfx": "metal_creak", "gain": 0.82},
        {"at": round(t13, 3), "sfx": "riser", "gain": 0.85},
        {"at": round(t14, 3), "sfx": "explosion", "gain": 1.00},
        {"at": round(t14 + 0.15, 3), "sfx": "glass_crack", "gain": 0.85},
        {"at": round(t16, 3), "sfx": "chime_reveal", "gain": 0.72},
        {"at": round(t17 + 0.30, 3), "sfx": "paper_rip", "gain": 0.96},
        {"at": round(t18, 3), "sfx": "wind_gust", "gain": 0.62},
        {"at": round(t19 + 0.2, 3), "sfx": "metal_creak", "gain": 0.75},
        {"at": round(t20, 3), "sfx": "riser", "gain": 0.72},
        {"at": round(t21 + 0.1, 3), "sfx": "glass_crack", "gain": 0.90},
        {"at": round(t22, 3), "sfx": "chime_reveal", "gain": 0.88},
        {"at": round(t23, 3), "sfx": "glint", "gain": 0.75},
        {"at": round(t24, 3), "sfx": "jet_roar", "gain": 0.68},
        {"at": round(t24 + 0.2, 3), "sfx": "fanfare", "gain": 0.70},
    ]

    sfx_doc = {
        "duration": round(dur, 3),
        "music_style": "cinema",
        "clock_ticks": False,
        "quizzes": [],
        "shot_starts": [s["t0"] for s in shots[1:]],
        "silence_ranges": [
            [round(t15, 3), round(t16, 3)],
        ],
        "lift_ranges": [
            [round(t22, 3), round(dur, 3)],
        ],
        "events": sfx_events,
    }
    SFX_PATH.write_text(json.dumps(sfx_doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {SFX_PATH.name}: {len(sfx_events)} cinema Foley SFX cues, clock_ticks=False")


if __name__ == "__main__":
    main()
