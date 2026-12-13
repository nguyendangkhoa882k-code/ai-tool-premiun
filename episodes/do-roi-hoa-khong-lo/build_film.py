"""Build film.json and audio/sfx_events.json for 'Đồ Rơi Hóa Khổng Lồ'
(Stickman 3D visuals × 6-Act Fictional Town Story, 0 quizzes, ~2m45s Vietnamese)."""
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
    "gấp mười lần", "không thu nhỏ", "năm trăm nghìn", "sân bóng",
    "hạt tiêu", "bóng bowling", "tủ lạnh", "cục tẩy", "đường hầm",
    "Nam Tay Keo", "găng cao su", "ông nội", "hộp thiếc", "gối bông",
    "tháp đồng hồ", "hai mươi giây", "cứu hỏa", "kẹt cứng", "Đừng thả",
    "mười giây", "giật phăng", "thả tay", "rộng ba mét", "bình an",
    "giường công cộng", "ngủ trưa",
]


def find_t(words, phrase, after=0.0, fallback=None):
    try:
        return float(find_phrase_t0(words, 0, phrase, start_after=after))
    except Exception as e:
        if fallback is not None:
            print(f"  [warn] phrase not matched: '{phrase}' after {after:.1f}s ({e}) -> fallback {fallback:.2f}s")
            return fallback
        raise


def actor(aid, pos, pose="stand", eyes="dot", brows="flat", mouth="line", extras=None, flipX=False, prop=None, scale=1.0):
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
    return a


def main():
    if not TIMINGS_PATH.exists():
        raise SystemExit(f"Missing {TIMINGS_PATH}. Run vo_namminh.py first.")
    data = json.loads(TIMINGS_PATH.read_text(encoding="utf-8"))
    words = data["words"]
    dur = float(data["total_duration"])
    print(f"Loaded VO timings: {dur:.2f}s, {len(words)} words (Stickman 3D x Đồ Rơi Hóa Khổng Lồ)")

    # ---- ANCHOR ALL 6 ACTS TO EXACT SPOKEN TIMESTAMPS ----
    # Act 1: World Rule
    t_drop_twice = find_t(words, "Rơi thêm lần nữa", 3.5, 5.8)

    # Act 2: 3-Gag Montage
    t_mayor_drop = find_t(words, "Hôm khai xuân", t_drop_twice, 10.5)
    t_mayor_giant = find_t(words, "Nó phình thành", t_mayor_drop, 15.8)
    t_dad_pepper = find_t(words, "Sáng Chủ nhật", t_mayor_giant, 21.5)
    t_eraser_tunnel = find_t(words, "Còn ở trường tôi", t_dad_pepper, 30.5)

    # Act 3: Protagonist Flaw ("Nam Tay Keo") + Grandpa's Tin Box
    t_nam_intro = find_t(words, "Còn tôi", t_eraser_tunnel, 40.0)
    t_quan_mock = find_t(words, "Thằng Quân", t_nam_intro, 48.0)
    t_grandpa_warm = find_t(words, "Chỉ có ông nội", t_quan_mock, 56.0)
    t_tiny_pillow = find_t(words, "Trong hộp có chiếc gối", t_grandpa_warm, 64.0)

    # Act 4: Storm Clock Tower Crisis & Failed Rescues
    t_storm_start = find_t(words, "Chiều thứ Bảy", t_tiny_pillow, 72.5)
    t_beam_cling = find_t(words, "Khung gỗ sập xuống", t_storm_start, 80.0)
    t_countdown_20 = find_t(words, "hai mươi giây", t_beam_cling, 86.0)
    t_truck_blocked = find_t(words, "Xe thang cứu hỏa", t_countdown_20, 88.0)
    t_mattress_panic = find_t(words, "Hai thanh niên", t_truck_blocked, 94.0)
    t_countdown_10 = find_t(words, "Thanh xà nứt toác", t_mattress_panic, 105.0)

    # Act 5: Chekhov's Gun — Drop Tiny Pillow Twice (×10 → ×100)!
    t_rip_gloves = find_t(words, "Tôi sờ vội vào túi áo", t_countdown_10, 108.5)
    t_drop1_boom = find_t(words, "Chiếc gối tí hon", t_rip_gloves, 120.0)
    t_run_drop2 = find_t(words, "Tôi ôm chặt lấy nó", t_drop1_boom, 126.0)
    t_drop2_mega = find_t(words, "Rầm", t_run_drop2, 134.0)
    t_grandpa_fall = find_t(words, "Đúng giây cuối cùng", t_drop2_mega, 143.0)

    # Act 6: Rule-Callback Mic-Drop Ending
    t_crowd_cheer = find_t(words, "Cả quảng trường vỡ òa", t_grandpa_fall, 151.0)
    t_public_bed = find_t(words, "Chỉ có một rắc rối nhỏ", t_crowd_cheer, dur - 11.0)

    # ---- STICKMAN 3D CAST ----
    cast = {
        "nam": {"color": "#2b7de9", "outfit": "hoodie", "hair": "tuft-brown"},
        "grandpa": {"color": "#c97a38", "outfit": "engineer", "hat": "engineer-cap", "defaultExtras": ["glasses"]},
        "mayor": {"color": "#262c3d", "outfit": "suit-tie", "hat": "top-hat"},
        "dad": {"color": "#457d58", "outfit": "jacket", "hair": "side-part-black", "defaultExtras": ["glasses"]},
        "quan": {"color": "#d63b47", "outfit": "jacket", "hair": "side-part-black", "defaultExtras": ["sunglasses"]},
        "tung": {"color": "#7b52b8", "outfit": "hoodie", "hair": "tuft-brown"},
        "helper1": {"color": "#e07b28", "outfit": "engineer", "hat": "hard-hat"},
        "helper2": {"color": "#3d8299", "outfit": "jacket", "hair": "side-part-black"},
    }

    raw_shots = [
        # ---- ACT 1: WORLD RULE (LOLLIPOP ×10 → ×100) ----
        {
            "id": "s01_intro_lollipop",
            "t0": 0.0,
            "set": "townSquare",
            "lighting": "cinema-sky",
            "state": {"mode": "intro_lollipop"},
            "actors": [
                actor("tung", [-1.35, 0, 0.45], "panic-brace", "wide", "raised", "o", ["sweat-drop"]),
                actor("nam", [1.35, 0, 0.55], "look-up-awe", "wide", "raised", "o", flipX=True),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.85, "lensFrom": 34, "lensTo": 27, "from": [0.0, 2.1, 6.4], "to": [0.1, 2.9, 8.8], "lookFrom": [-0.2, 1.5, -0.2], "lookTo": [-0.15, 2.35, -0.6], "handheld": True, "handheldAmp": 0.05, "shakeDecay": 0.7},
        },
        {
            "id": "s02_drop_twice_rule",
            "t0": t_drop_twice,
            "set": "townSquare",
            "lighting": "vault-gold",
            "transitionIn": "flashCut",
            "flashColor": "#ffe082",
            "state": {"mode": "intro_rule_2"},
            "actors": [
                actor("tung", [-1.65, 0, 1.1], "panic-brace", "wide", "worried", "open-shout", ["stress-lines"]),
                actor("nam", [1.65, 0, 1.1], "point-up", "wide", "raised", "o", flipX=True),
            ],
            "camera": {"move": "revealPullback", "lens": 26, "from": [0.0, 2.4, 7.6], "to": [0.2, 3.6, 10.6], "lookFrom": [-0.1, 2.5, -0.3], "lookTo": [0.0, 3.2, -1.0]},
        },
        # ---- ACT 2: 3-GAG MONTAGE ----
        {
            "id": "s03_mayor_drop_500k",
            "t0": t_mayor_drop,
            "set": "townSquare",
            "lighting": "cinema-sky",
            "state": {"mode": "mayor_drop"},
            "actors": [
                actor("mayor", [0.0, 0.55, -1.1], "shrug-dismiss", "smug", "one-up", "grin-teeth"),
                actor("nam", [-1.9, 0, 1.6], "look-up-awe", "dot", "raised", "line"),
                actor("tung", [1.9, 0, 1.6], "look-up-awe", "dot", "raised", "line", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 34, "from": [0.0, 2.4, 6.2], "to": [0.1, 2.2, 4.7], "lookFrom": [0.0, 1.9, -1.0], "lookTo": [0.1, 1.95, -1.0]},
        },
        {
            "id": "s04_mayor_giant_bill",
            "t0": t_mayor_giant,
            "set": "townSquare",
            "lighting": "canteen-spotlight",
            "transitionIn": "flashCut",
            "flashColor": "#b8f2ff",
            "state": {"mode": "mayor_giant_bill"},
            "actors": [
                actor("mayor", [0.0, 0.55, -1.1], "panic-brace", "wide", "worried", "o", ["sweat-drop"]),
                actor("nam", [-1.65, 0, 1.7], "laugh", "happy", "raised", "grin-teeth"),
                actor("tung", [1.65, 0, 1.7], "laugh", "happy", "raised", "grin-teeth", flipX=True),
            ],
            "camera": {"move": "revealPullback", "lens": 26, "from": [0.0, 2.2, 5.2], "to": [0.3, 3.4, 9.2], "lookFrom": [0.0, 2.6, -2.5], "lookTo": [0.0, 3.8, -5.0], "handheld": True, "handheldAmp": 0.04, "shakeDecay": 0.75},
        },
        {
            "id": "s05_dad_pepper_bowling",
            "t0": t_dad_pepper,
            "set": "dadKitchen",
            "lighting": "vault-gold",
            "state": {},
            "actors": [
                actor("dad", [-1.2, 0, -0.35], "panic-brace", "squint", "worried", "grimace", ["sweat-drop", "stress-lines"]),
                actor("nam", [0.15, 0, 1.35], "startled-wake", "squint", "worried", "grimace", ["sweat-drop"], flipX=True),
            ],
            "camera": {"move": "revealPullback", "lens": 29, "from": [-0.2, 2.2, 5.0], "to": [0.25, 2.45, 6.8], "lookFrom": [0.05, 1.55, -0.8], "lookTo": [0.35, 1.65, -0.9], "handheld": True, "handheldAmp": 0.05, "shakeDecay": 0.8},
        },
        {
            "id": "s06_eraser_tunnel",
            "t0": t_eraser_tunnel,
            "set": "schoolAndWorkshop",
            "lighting": "cinema-sky",
            "state": {"mode": "eraser_tunnel"},
            "actors": [
                actor("tung", [0.0, 0, -0.6], "walk", "side", "worried", "grimace", ["sweat-drop"]),
                actor("nam", [1.3, 0, 1.35], "point-left", "dot", "raised", "line", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 28, "from": [0.3, 2.4, 8.2], "to": [0.2, 2.15, 6.5], "lookFrom": [0.15, 1.75, -1.0], "lookTo": [0.15, 1.7, -0.8]},
        },
        # ---- ACT 3: NAM TAY KEO + GRANDPA'S TIN BOX ----
        {
            "id": "s07_nam_sticky_gloves",
            "t0": t_nam_intro,
            "set": "schoolAndWorkshop",
            "lighting": "chamber-cold",
            "state": {"mode": "nam_bully"},
            "actors": [
                actor("nam", [-0.68, 0, 0.85], "inspect-hands", "side", "worried", "line", ["sweat-drop"]),
                actor("quan", [0.95, 0, 0.45], "hand-on-hip", "smug", "one-up", "smirk", flipX=True, prop="pencil"),
            ],
            "camera": {"move": "pushIn", "lens": 32, "from": [0.0, 1.9, 6.6], "to": [-0.05, 1.8, 5.5], "lookFrom": [0.0, 1.25, 0.65], "lookTo": [-0.05, 1.2, 0.7]},
        },
        {
            "id": "s08_quan_mocks_nam",
            "t0": t_quan_mock,
            "set": "schoolAndWorkshop",
            "lighting": "canteen-spotlight",
            "state": {"mode": "nam_bully"},
            "actors": [
                actor("nam", [-0.78, 0, 0.8], "stand", "side", "worried", "grimace"),
                actor("quan", [0.78, 0, 0.65], "laugh", "smug", "raised", "grin-teeth", flipX=True, prop="pencil"),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.25, "lensFrom": 30, "lensTo": 34, "from": [0.0, 1.9, 6.8], "to": [0.0, 1.85, 5.8], "lookFrom": [0.0, 1.25, 0.7], "lookTo": [0.0, 1.25, 0.7]},
        },
        {
            "id": "s09_grandpa_workshop",
            "t0": t_grandpa_warm,
            "set": "schoolAndWorkshop",
            "lighting": "vault-gold",
            "transitionIn": "dissolve",
            "dissolveFrames": 10,
            "state": {"mode": "grandpa_workshop"},
            "actors": [
                actor("nam", [-1.05, 0, 0.8], "stand", "happy", "flat", "smirk"),
                actor("grandpa", [1.05, 0, 0.65], "hand-on-hip", "happy", "raised", "grin-teeth", flipX=True, prop="wrench"),
            ],
            "camera": {"move": "pushIn", "lens": 34, "from": [0.0, 2.0, 5.8], "to": [0.0, 1.85, 4.5], "lookFrom": [0.0, 1.35, 0.2], "lookTo": [0.0, 1.35, 0.1]},
        },
        {
            "id": "s10_tiny_pillow_closeup",
            "t0": t_tiny_pillow,
            "set": "schoolAndWorkshop",
            "lighting": "vault-gold",
            "state": {"mode": "tiny_pillow_close"},
            "actors": [
                actor("nam", [-1.25, 0, 0.45], "lean-inspect", "happy", "raised", "smirk"),
                actor("grandpa", [1.25, 0, 0.35], "point-left", "happy", "flat", "smirk", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 42, "from": [0.0, 2.1, 3.6], "to": [0.0, 1.75, 2.15], "lookFrom": [0.0, 1.3, -0.25], "lookTo": [0.0, 1.32, -0.28]},
        },
        # ---- ACT 4: CLOCK TOWER STORM CRISIS & FAILED RESCUES ----
        {
            "id": "s11_storm_clock_tower",
            "t0": t_storm_start,
            "set": "clockTowerStorm",
            "lighting": "chamber-cold",
            "transitionIn": "flashCut",
            "flashColor": "#cde6ff",
            "state": {"mode": "tower_crisis"},
            "actors": [
                actor("grandpa", [0.0, 6.20, -1.65], "panic-brace", "wide", "worried", "open-shout", ["sweat-drop"]),
            ],
            "camera": {"move": "revealPullback", "lens": 28, "from": [0.0, 6.9, 4.8], "to": [1.0, 5.9, 9.8], "lookFrom": [0.0, 6.8, -2.5], "lookTo": [0.0, 6.4, -2.8], "handheld": True, "handheldAmp": 0.05},
        },
        {
            "id": "s12_grandpa_clinging_20s",
            "t0": t_beam_cling,
            "set": "clockTowerStorm",
            "lighting": "chamber-alert",
            "state": {"mode": "beam_crack"},
            "actors": [
                actor("grandpa", [0.0, 6.18, -1.55], "panic-brace", "wide", "worried", "grimace", ["sweat-drop", "stress-lines"]),
            ],
            "camera": {"move": "pushIn", "lens": 36, "from": [-0.7, 7.0, 3.8], "to": [-0.35, 6.75, 2.5], "lookFrom": [0.0, 6.75, -1.6], "lookTo": [0.0, 6.7, -1.7], "handheld": True, "handheldAmp": 0.05},
        },
        {
            "id": "s13_firetruck_blocked",
            "t0": t_truck_blocked,
            "set": "clockTowerStorm",
            "lighting": "chamber-alert",
            "transitionIn": "flashCut",
            "flashColor": "#ff6b6b",
            "state": {"mode": "truck_blocked"},
            "actors": [
                actor("helper1", [0.35, 0, 2.25], "shout-with-fist-up", "wide", "angry", "open-shout", ["sweat-drop"], flipX=True),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.15, "lensFrom": 24, "lensTo": 27, "from": [0.1, 2.9, 10.6], "to": [0.05, 2.65, 9.0], "lookFrom": [0.0, 1.9, 0.2], "lookTo": [0.0, 1.95, 0.1], "handheld": True, "handheldAmp": 0.04},
        },
        {
            "id": "s14_mattress_panic",
            "t0": t_mattress_panic,
            "set": "clockTowerStorm",
            "lighting": "chamber-cold",
            "state": {"mode": "mattress_panic"},
            "actors": [
                actor("helper1", [-1.1, 0, 1.35], "panic-brace", "wide", "worried", "o", ["sweat-drop"]),
                actor("helper2", [0.0, 0, 1.35], "panic-brace", "wide", "worried", "grimace", ["sweat-drop"], flipX=True),
                actor("quan", [1.15, 0, 1.75], "shout-with-fist-up", "wide", "worried", "open-shout", ["stress-lines"], flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 28, "from": [0.1, 2.15, 8.4], "to": [0.1, 2.0, 7.1], "lookFrom": [0.05, 1.35, 1.45], "lookTo": [0.05, 1.35, 1.55], "handheld": True, "handheldAmp": 0.04},
        },
        {
            "id": "s15_beam_cracks_10s",
            "t0": t_countdown_10,
            "set": "clockTowerStorm",
            "lighting": "chamber-alert",
            "state": {"mode": "beam_crack"},
            "actors": [
                actor("grandpa", [0.0, 6.14, -1.55], "panic-brace", "wide", "worried", "open-shout", ["stress-lines"]),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.1, "lensFrom": 34, "lensTo": 44, "from": [0.5, 6.9, 3.4], "to": [0.2, 6.7, 2.2], "lookFrom": [0.0, 6.7, -1.6], "lookTo": [0.0, 6.7, -1.6], "handheld": True, "handheldAmp": 0.06},
        },
        # ---- ACT 5: CHEKHOV'S GUN — RIP GLOVES & DROP TINY PILLOW ×10 → ×100! ----
        {
            "id": "s16_rip_gloves_drop1",
            "t0": t_rip_gloves,
            "set": "clockTowerStorm",
            "lighting": "chamber-macro",
            "state": {"mode": "rip_gloves"},
            "actors": [
                actor("nam", [0.0, 0, 3.0], "pull-rip", "squint", "angry", "grimace"),
            ],
            "camera": {"move": "pushIn", "lens": 36, "from": [0.15, 1.85, 6.8], "to": [0.0, 1.65, 5.5], "lookFrom": [0.0, 1.15, 2.8], "lookTo": [0.0, 1.05, 2.8]},
        },
        {
            "id": "s17_drop1_real_pillow",
            "t0": t_drop1_boom,
            "set": "clockTowerStorm",
            "lighting": "vault-gold",
            "transitionIn": "flashCut",
            "flashColor": "#fff2b2",
            "state": {"mode": "drop1_pillow"},
            "actors": [
                actor("nam", [0.0, 0, 3.1], "crouch-inspect", "wide", "raised", "grin-teeth"),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.1, "lensFrom": 34, "lensTo": 40, "from": [0.4, 1.9, 6.2], "to": [0.2, 1.6, 4.9], "lookFrom": [0.0, 0.9, 2.7], "lookTo": [0.0, 0.8, 2.6]},
        },
        {
            "id": "s18_run_under_tower_drop2",
            "t0": t_run_drop2,
            "set": "clockTowerStorm",
            "lighting": "chamber-alert",
            "state": {"mode": "run_and_drop2"},
            "actors": [
                actor("nam", [0.0, 0, 2.2], "run", "squint", "angry", "open-shout"),
                actor("grandpa", [0.0, 6.18, -1.55], "panic-brace", "wide", "worried", "o"),
            ],
            "camera": {"move": "trackWith", "lens": 30, "from": [2.2, 2.4, 5.2], "to": [1.8, 2.2, 2.4], "lookFrom": [0.0, 1.4, 1.5], "lookTo": [0.0, 1.4, -0.5], "handheld": True, "handheldAmp": 0.05},
        },
        {
            "id": "s19_drop2_mega_pillow_boom",
            "t0": t_drop2_mega,
            "set": "clockTowerStorm",
            "lighting": "cinema-sunset",
            "transitionIn": "flashCut",
            "flashColor": "#ffffff",
            "state": {"mode": "drop2_mega"},
            "actors": [
                actor("nam", [-1.45, 0, 2.1], "shout-with-fist-up", "wide", "raised", "grin-teeth"),
                actor("quan", [1.45, 0, 2.2], "look-up-awe", "wide", "raised", "o", flipX=True),
            ],
            "camera": {"move": "revealPullback", "lens": 25, "from": [0.0, 2.4, 6.8], "to": [0.1, 3.5, 10.6], "lookFrom": [0.0, 1.4, -0.4], "lookTo": [0.0, 1.75, -0.6], "handheld": True, "handheldAmp": 0.06, "shakeDecay": 0.75},
        },
        {
            "id": "s20_grandpa_lands_softly",
            "t0": t_grandpa_fall,
            "set": "clockTowerStorm",
            "lighting": "vault-gold",
            "state": {"mode": "grandpa_saved"},
            "actors": [
                actor("grandpa", [0.0, 5.4, -0.85], "happy" if False else "stand", "happy", "raised", "grin-teeth"),
                actor("nam", [-2.3, 0, 1.1], "shout-with-fist-up", "happy", "raised", "grin-teeth"),
            ],
            "camera": {"move": "revealPullback", "lens": 28, "from": [0.0, 4.6, 7.0], "to": [0.0, 2.8, 7.6], "lookFrom": [0.0, 3.6, -0.85], "lookTo": [0.0, 1.6, -0.85], "handheld": True, "handheldAmp": 0.04},
        },
        # ---- ACT 6: WARM CHEER + PUBLIC BED CALLBACK FINALE ----
        {
            "id": "s21_crowd_cheers_grandpa_hug",
            "t0": t_crowd_cheer,
            "set": "clockTowerStorm",
            "lighting": "cinema-sunset",
            "transitionIn": "dissolve",
            "dissolveFrames": 10,
            "state": {"mode": "crowd_cheer"},
            "actors": [
                actor("nam", [-0.65, 0, 1.6], "hand-on-hip", "happy", "raised", "grin-teeth"),
                actor("grandpa", [0.65, 0, 1.55], "laugh", "happy", "raised", "grin-teeth", flipX=True),
                actor("quan", [2.15, 0, 1.85], "look-up-awe", "wide", "raised", "o", flipX=True),
                actor("helper1", [-2.15, 0, 1.9], "shout-with-fist-up", "happy", "raised", "grin-teeth"),
            ],
            "camera": {"move": "pushIn", "lens": 32, "from": [0.0, 2.2, 7.4], "to": [0.0, 2.0, 5.8], "lookFrom": [0.0, 1.45, 1.2], "lookTo": [0.0, 1.45, 1.2]},
        },
        {
            "id": "s22_finale_mayor_public_bed",
            "t0": t_public_bed,
            "set": "townSquare",
            "lighting": "cinema-sunset",
            "transitionIn": "dissolve",
            "dissolveFrames": 12,
            "state": {"mode": "finale_bed"},
            "actors": [
                actor("mayor", [0.0, 1.4, -0.35], "sit", "sleep", "flat", "o"),
                actor("nam", [-1.5, 0, 2.1], "laugh", "happy", "raised", "grin-teeth"),
                actor("grandpa", [1.5, 0, 2.1], "hand-on-hip", "happy", "raised", "smirk", flipX=True),
            ],
            "camera": {"move": "revealPullback", "lens": 28, "from": [0.0, 2.3, 6.4], "to": [0.0, 3.2, 9.6], "lookFrom": [0.0, 2.0, -0.4], "lookTo": [0.0, 2.3, -0.6]},
        },
    ]

    # Stitch contiguous shot boundaries cleanly
    shots = []
    for i, s in enumerate(raw_shots):
        t0 = round(float(s["t0"]), 3)
        if i > 0 and t0 <= shots[-1]["t0"] + 0.45:
            t0 = round(shots[-1]["t0"] + 1.0, 3)
        s["t0"] = t0
        shots.append(s)
    for i in range(len(shots)):
        shots[i]["t1"] = round(shots[i + 1]["t0"] if i + 1 < len(shots) else dur, 3)

    captions = group_captions(words, emphasis_keywords=EMPHASIS_WORDS, max_chars=17)

    # Punchy on-screen stamps (0 quizzes — pure cinematic storytelling!)
    stamps = [
        {"text": "RƠI = TO ×10!", "t0": 1.0, "t1": 2.6, "cx": 540, "cy": 370, "rotDeg": -6},
        {"text": "500K = SÂN BÓNG!", "t0": round(t_mayor_giant + 0.2, 3), "t1": round(t_mayor_giant + 1.8, 3), "cx": 540, "cy": 370, "rotDeg": 6},
        {"text": "NAM TAY KEO", "t0": round(t_quan_mock + 0.4, 3), "t1": round(t_quan_mock + 2.0, 3), "cx": 540, "cy": 380, "rotDeg": -5},
        {"text": "CÒN 20 GIÂY!", "t0": round(t_countdown_20 - 0.1, 3), "t1": round(t_countdown_20 + 1.5, 3), "cx": 540, "cy": 360, "rotDeg": -8},
        {"text": "CÒN 10 GIÂY!", "t0": round(t_countdown_10 + 0.5, 3), "t1": round(t_countdown_10 + 2.0, 3), "cx": 540, "cy": 360, "rotDeg": 8},
        {"text": "GỐI ×100 = NỆM 3M!", "t0": round(t_drop2_mega + 0.25, 3), "t1": round(t_drop2_mega + 1.9, 3), "cx": 540, "cy": 360, "rotDeg": -5},
    ]

    def mid(sid):
        for s in shots:
            if s["id"] == sid:
                return round((s["t0"] + s["t1"]) * 0.5, 2)
        return 1.0

    # 12 hand-picked QA tiles covering ALL 4 sets + every signature visual beat!
    qa_times = [
        round(min(2.2, mid("s01_intro_lollipop")), 2),  # 1. Giant lollipop ×10 in Town Square
        mid("s04_mayor_giant_bill"),                    # 2. Giant 500k bill draped over Town Hall
        mid("s05_dad_pepper_bowling"),                  # 3. Peppercorn bowling ball smashing fridge
        mid("s06_eraser_tunnel"),                       # 4. Giant eraser hallway tunnel
        mid("s08_quan_mocks_nam"),                      # 5. Nam wearing sticky yellow gloves vs Quan
        mid("s10_tiny_pillow_closeup"),                 # 6. Grandpa's warm workshop + tin box tiny pillow
        mid("s12_grandpa_clinging_20s"),                # 7. Grandpa clinging to 4th-story clock tower beam
        mid("s13_firetruck_blocked"),                   # 8. Firetruck blocked by giant eraser
        mid("s14_mattress_panic"),                      # 9. Helpers frozen holding normal mattress
        mid("s16_rip_gloves_drop1"),                    # 10. Nam ripping off sticky gloves
        mid("s19_drop2_mega_pillow_boom"),              # 11. Mega 3m pillow cushion expansion BOOM
        round(dur - 2.2, 2),                            # 12. Mayor snoring on Public Bed finale
    ]

    film = {
        "slug": "do-roi-hoa-khong-lo",
        "title": "Đồ Rơi Hóa Khổng Lồ",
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
        "endIris": {"start": round(dur - 0.85, 3), "end": round(dur, 3), "cx": 540, "cy": 880},
        "qaTimes": qa_times,
    }
    FILM_PATH.write_text(json.dumps(film, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {FILM_PATH.name}: {len(shots)} shots, {len(captions)} captions, {len(stamps)} stamps, {len(qa_times)} QA picks")

    # ---- DYNAMIC SFX & UNDERSCORE MIX ----
    sfx_events = [
        {"at": 0.85, "sfx": "slam", "gain": 0.92},
        {"at": 0.95, "sfx": "boom", "gain": 0.78},
        {"at": round(t_drop_twice + 0.1, 3), "sfx": "boom", "gain": 0.82},
        {"at": round(t_mayor_giant, 3), "sfx": "whoosh", "gain": 0.85},
        {"at": round(t_mayor_giant + 0.35, 3), "sfx": "crowd_laugh", "gain": 0.72},
        {"at": round(t_dad_pepper + 0.65, 3), "sfx": "slam", "gain": 0.88},
        {"at": round(t_dad_pepper + 1.35, 3), "sfx": "glass_crack", "gain": 0.82},
        {"at": round(t_eraser_tunnel + 0.2, 3), "sfx": "pop", "gain": 0.68},
        {"at": round(t_quan_mock + 0.3, 3), "sfx": "crowd_laugh", "gain": 0.65},
        {"at": round(t_grandpa_warm + 0.15, 3), "sfx": "chime_reveal", "gain": 0.68},
        {"at": round(t_tiny_pillow + 0.2, 3), "sfx": "glint", "gain": 0.62},
        {"at": round(t_storm_start, 3), "sfx": "wind_gust", "gain": 0.88},
        {"at": round(t_storm_start + 0.25, 3), "sfx": "boom", "gain": 0.85},
        {"at": round(t_beam_cling, 3), "sfx": "metal_creak", "gain": 0.90},
        {"at": round(t_countdown_20 - 0.1, 3), "sfx": "tick_low", "gain": 0.88},
        {"at": round(t_truck_blocked + 0.1, 3), "sfx": "slam", "gain": 0.82},
        {"at": round(t_countdown_10, 3), "sfx": "metal_creak", "gain": 0.95},
        {"at": round(t_countdown_10 + 0.4, 3), "sfx": "riser", "gain": 0.85},
        {"at": round(t_rip_gloves + 0.5, 3), "sfx": "paper_rip", "gain": 0.82},
        {"at": round(t_drop1_boom, 3), "sfx": "pop", "gain": 0.92},
        {"at": round(t_drop2_mega, 3), "sfx": "slam", "gain": 1.00},
        {"at": round(t_drop2_mega + 0.1, 3), "sfx": "boom", "gain": 0.95},
        {"at": round(t_grandpa_fall + 0.1, 3), "sfx": "metal_creak", "gain": 0.85},
        {"at": round(t_grandpa_fall + 0.82, 3), "sfx": "whoosh", "gain": 0.82},
        {"at": round(t_grandpa_fall + 0.95, 3), "sfx": "chime_reveal", "gain": 0.88},
        {"at": round(t_crowd_cheer, 3), "sfx": "fanfare", "gain": 0.72},
        {"at": round(t_public_bed + 0.3, 3), "sfx": "crowd_laugh", "gain": 0.65},
    ]

    sfx_doc = {
        "duration": round(dur, 3),
        "music_style": "cinema",
        "clock_ticks": False,
        "quizzes": [],
        "shot_starts": [s["t0"] for s in shots[1:]],
        "silence_ranges": [
            [round(t_rip_gloves, 3), round(t_drop1_boom - 0.3, 3)],
            [round(t_public_bed - 0.4, 3), round(t_public_bed + 0.2, 3)],
        ],
        "lift_ranges": [
            [round(t_drop2_mega, 3), round(t_crowd_cheer + 4.0, 3)],
        ],
        "events": sfx_events,
    }
    SFX_PATH.write_text(json.dumps(sfx_doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {SFX_PATH.name}: {len(sfx_events)} SFX cues, music_style=cinema, 0 quizzes")


if __name__ == "__main__":
    main()
