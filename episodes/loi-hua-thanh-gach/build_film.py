"""Build film.json and audio/sfx_events.json for 'Lời hứa biến thành gạch'
(Stickman 3D visuals × 6-Act Roblox-Story Narrative, 0 quizzes, ~2m45s Vietnamese)."""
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
    "viên gạch", "thất hứa", "hóa thành sắt", "thị trưởng", "tháp gạch",
    "năm 2019", "tủ lạnh", "xe cút kít", "Minh Lưng Trống", "gạch vàng",
    "mũ len đỏ", "bão lớn", "đứt phựt", "45 độ", "bốn mươi lăm độ",
    "ba mươi giây", "nặng nhất", "hoa hướng dương", "rầm", "mỏ neo",
    "gãy đôi", "ngọn núi gạch", "trả dần",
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
    print(f"Loaded VO timings: {dur:.2f}s, {len(words)} words (Stickman 3D x 6-Act Story — 0 quizzes)")

    # ---- ANCHOR ALL 6 ACTS TO EXACT SPOKEN TIMESTAMPS ----
    # Act 1: World Rule
    t_iron_rule = find_t(words, "Nếu thất hứa", 4.0, 8.5)

    # Act 2: 3-Gag World-Building Montage
    t_mayor_podium = find_t(words, "Sáng khai xuân", t_iron_rule, 13.5)
    t_mayor_crush = find_t(words, "Rầm", t_mayor_podium, 19.5)
    t_dad_2019 = find_t(words, "Bố tôi từng hứa", t_mayor_crush, 24.5)
    t_wheelbarrow = find_t(words, "Còn đứa bạn", t_dad_2019, 33.5)

    # Act 3: Protagonist Flaw ("Minh Lưng Trống") + Grandma Warmth
    t_minh_intro = find_t(words, "Còn tôi", t_wheelbarrow, 39.5)
    t_long_bully = find_t(words, "Cả lớp gọi mỉa", t_minh_intro, 46.0)
    t_long_mock = find_t(words, "Nhẹ hều", t_long_bully, 53.5)
    t_grandma_warm = find_t(words, "Chỉ có bà ngoại", t_long_mock, 58.0)
    t_grandma_brick = find_t(words, "Viên gạch của bà", t_grandma_warm, 65.5)

    # Act 4: Storm Bridge Crisis & Failed Attempts
    t_storm_start = find_t(words, "Chiều thứ Sáu", t_grandma_brick, 71.0)
    t_grandma_bridge = find_t(words, "Giữa cầu", t_storm_start, 79.0)
    t_cable_snap = find_t(words, "dây cáp bên trái", t_grandma_bridge, 84.5)
    t_grandma_cling = find_t(words, "Bà trượt chân", t_cable_snap, 89.0)
    t_workers_fail = find_t(words, "Hai chú thợ xây", t_grandma_cling, 95.0)
    t_long_30s = find_t(words, "Long đứng đầu cầu", t_workers_fail, 100.0)
    t_countdown_30 = find_t(words, "ba mươi giây", t_long_30s, 106.0)

    # Act 5: Chekhov's Gun Twist — Promise Brick Mountain!
    t_minh_realize = find_t(words, "Tôi nhìn ba lô", t_countdown_30, 109.0)
    t_promise_1 = find_t(words, "Tôi bước thẳng", t_minh_realize, 116.0)
    t_brick_slam_1 = find_t(words, "Rầm", t_promise_1, 123.0)
    t_promise_multi = find_t(words, "Gió lại gào lên", t_brick_slam_1, 128.0)
    t_mountain_anchor = find_t(words, "Ngọn núi lời hứa", t_promise_multi, 139.0)
    t_bridge_collapse = find_t(words, "ngay trước lúc cầu", t_mountain_anchor, 146.0)

    # Act 6: Rule-Callback Mic-Drop Ending
    t_town_awe = find_t(words, "Cả thị trấn đứng lặng", t_bridge_collapse, 158.0)
    t_morning_walk = find_t(words, "Sáng hôm sau", t_town_awe, 164.5)
    t_final_line = find_t(words, "Không sao đâu bà", t_morning_walk, dur - 5.5)

    # ---- STICKMAN 3D CAST ----
    cast = {
        "minh": {"color": "#2b7de9", "outfit": "hoodie", "hair": "tuft-brown"},
        "grandma": {"color": "#c94c5b", "outfit": "hoodie", "hair": "side-part-black", "defaultExtras": ["glasses"]},
        "mayor": {"color": "#262b3a", "outfit": "jacket", "hair": "side-part-black", "defaultExtras": ["sunglasses"]},
        "dad": {"color": "#4a7c59", "outfit": "hoodie", "hair": "side-part-black"},
        "long": {"color": "#d99b1e", "outfit": "jacket", "hair": "side-part-black", "defaultExtras": ["sunglasses"]},
        "friend": {"color": "#7c52b8", "outfit": "hoodie", "hair": "tuft-brown"},
        "worker1": {"color": "#e07b28", "outfit": "jacket", "hair": "tuft-brown"},
        "worker2": {"color": "#c96220", "outfit": "jacket", "hair": "side-part-black"},
    }

    raw_shots = [
        # ---- ACT 1: WORLD RULE ----
        {
            "id": "s01_intro_brick_rule",
            "t0": 0.0,
            "set": "townSquare",
            "lighting": "vault-gold",
            "state": {"mode": "intro_rule"},
            "actors": [
                actor("friend", [-1.0, 0, 0.0], "startled-wake", "wide", "raised", "o", ["sweat-drop"]),
                actor("minh", [1.05, 0, 0.4], "point-left", "dot", "raised", "line", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 32, "from": [0.0, 2.5, 8.2], "to": [-0.1, 2.3, 6.8], "lookFrom": [0.0, 1.5, 0.0], "lookTo": [-0.1, 1.45, -0.1]},
        },
        {
            "id": "s02_iron_broken_promise",
            "t0": t_iron_rule,
            "set": "townSquare",
            "lighting": "chamber-cold",
            "state": {"mode": "iron_penalty"},
            "actors": [
                actor("friend", [-1.35, 0, 0.0], "stand", "dot", "flat", "line"),
                actor("dad", [1.55, 0, 0.0], "lean-inspect", "squint", "worried", "grimace", ["sweat-drop"]),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.15, "lensFrom": 34, "lensTo": 44, "from": [1.2, 2.2, 5.2], "to": [1.4, 2.0, 3.8], "lookFrom": [1.55, 1.25, -0.1], "lookTo": [1.55, 1.15, -0.2]},
        },
        # ---- ACT 2: 3-GAG MONTAGE ----
        {
            "id": "s03_mayor_speech",
            "t0": t_mayor_podium,
            "set": "townSquare",
            "lighting": "vault-gold",
            "state": {"mode": "mayor_promise"},
            "actors": [
                actor("mayor", [0.0, 0.55, -0.95], "shout-with-fist-up", "smug", "raised", "grin-teeth"),
                actor("minh", [-2.4, 0, 1.6], "look-up-awe", "dot", "flat", "line"),
                actor("friend", [2.4, 0, 1.6], "look-up-awe", "dot", "flat", "line"),
            ],
            "camera": {"move": "pushIn", "lens": 36, "from": [0.0, 2.4, 5.8], "to": [0.0, 2.5, 4.4], "lookFrom": [0.0, 2.1, -1.0], "lookTo": [0.0, 2.2, -1.0]},
        },
        {
            "id": "s04_mayor_crushed_3m",
            "t0": t_mayor_crush,
            "set": "townSquare",
            "lighting": "canteen-spotlight",
            "transitionIn": "flashCut",
            "flashColor": "#ffe082",
            "state": {"mode": "mayor_crush"},
            "actors": [
                actor("mayor", [0.0, 0.55, -0.95], "startled-wake", "wide", "worried", "grimace", ["sweat-drop", "stress-lines"]),
                actor("minh", [-1.8, 0, 1.8], "stand", "happy", "raised", "grin-teeth"),
            ],
            "camera": {"move": "revealPullback", "lens": 28, "from": [0.0, 2.4, 5.4], "to": [0.4, 3.0, 8.0], "lookFrom": [0.0, 2.4, -1.0], "lookTo": [0.0, 2.6, -1.1], "handheld": True, "handheldAmp": 0.05, "shakeDecay": 0.8},
        },
        {
            "id": "s05_dad_kitchen_2019",
            "t0": t_dad_2019,
            "set": "dadKitchen",
            "lighting": "vault-gold",
            "state": {},
            "actors": [
                actor("dad", [0.0, 0, -0.45], "lean-inspect", "squint", "worried", "grimace", ["sweat-drop", "stress-lines"]),
                actor("minh", [1.75, 0, 1.4], "hand-on-hip", "side", "one-up", "smirk", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 34, "from": [0.5, 2.2, 6.2], "to": [0.2, 2.1, 4.9], "lookFrom": [0.0, 1.55, -0.6], "lookTo": [0.0, 1.65, -0.6]},
        },
        {
            "id": "s06_friend_wheelbarrow",
            "t0": t_wheelbarrow,
            "set": "townSquare",
            "lighting": "vault-gold",
            "state": {"mode": "wheelbarrow"},
            "actors": [
                actor("friend", [-1.5, 0, 0.4], "lean-inspect", "squint", "worried", "grimace", ["sweat-drop"]),
            ],
            "camera": {"move": "trackWith", "lens": 32, "from": [-0.8, 2.1, 7.2], "to": [0.8, 2.1, 7.2], "lookFrom": [-0.3, 1.25, 0.4], "lookTo": [0.5, 1.25, 0.4]},
        },
        # ---- ACT 3: MINH LƯNG TRỐNG & GRANDMA WARMTH ----
        {
            "id": "s07_minh_empty_pack",
            "t0": t_minh_intro,
            "set": "schoolYard",
            "lighting": "chamber-cold",
            "state": {"mode": "minh_bully"},
            "actors": [
                actor("minh", [-0.3, 0, 0.8], "think-chin", "side", "worried", "line"),
                actor("long", [1.5, 0, -0.3], "hand-on-hip", "smug", "one-up", "smirk", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 34, "from": [0.2, 1.9, 6.0], "to": [0.1, 1.8, 4.8], "lookFrom": [0.2, 1.3, 0.4], "lookTo": [0.1, 1.25, 0.5]},
        },
        {
            "id": "s08_long_gold_bully",
            "t0": t_long_bully,
            "set": "schoolYard",
            "lighting": "canteen-spotlight",
            "state": {"mode": "minh_bully"},
            "actors": [
                actor("minh", [-0.82, 0, 0.6], "stand", "side", "worried", "line"),
                actor("long", [0.78, 0, 0.4], "point-left", "smug", "raised", "grin-teeth", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 32, "from": [0.0, 2.2, 6.8], "to": [0.1, 2.1, 5.6], "lookFrom": [0.0, 1.55, 0.5], "lookTo": [0.1, 1.6, 0.4]},
        },
        {
            "id": "s09_long_wind_mock",
            "t0": t_long_mock,
            "set": "schoolYard",
            "lighting": "canteen-spotlight",
            "state": {"mode": "minh_bully"},
            "actors": [
                actor("minh", [-0.85, 0, 0.6], "startled-wake", "wide", "worried", "o", ["sweat-drop"]),
                actor("long", [0.65, 0, 0.5], "shout-with-fist-up", "smug", "raised", "open-shout", flipX=True),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.1, "lensFrom": 34, "lensTo": 42, "from": [0.0, 1.9, 5.6], "to": [0.1, 1.85, 4.4], "lookFrom": [0.0, 1.4, 0.5], "lookTo": [0.1, 1.45, 0.5]},
        },
        {
            "id": "s10_grandma_red_beanie",
            "t0": t_grandma_warm,
            "set": "schoolYard",
            "lighting": "vault-gold",
            "transitionIn": "dissolve",
            "dissolveFrames": 10,
            "state": {"mode": "grandma_warm"},
            "actors": [
                actor("minh", [-0.58, 0, 0.8], "stand", "happy", "flat", "smirk"),
                actor("grandma", [0.62, 0, 0.7], "hand-on-hip", "happy", "raised", "smirk", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 34, "from": [0.0, 1.9, 5.8], "to": [0.0, 1.8, 4.7], "lookFrom": [0.0, 1.3, 0.7], "lookTo": [0.0, 1.35, 0.7]},
        },
        {
            "id": "s11_grandma_warm_brick",
            "t0": t_grandma_brick,
            "set": "schoolYard",
            "lighting": "vault-gold",
            "state": {"mode": "grandma_warm"},
            "actors": [
                actor("minh", [-0.9, 0, 0.8], "stand", "happy", "flat", "grin-teeth"),
                actor("grandma", [0.7, 0, 0.6], "stand", "happy", "flat", "smirk", flipX=True),
            ],
            "camera": {"move": "revealPullback", "lens": 36, "from": [0.6, 1.7, 3.4], "to": [0.2, 2.2, 5.2], "lookFrom": [0.6, 1.2, 0.5], "lookTo": [0.0, 1.2, 0.6]},
        },
        # ---- ACT 4: STORM BRIDGE CRISIS ----
        {
            "id": "s12_storm_bridge_onset",
            "t0": t_storm_start,
            "set": "stormBridge",
            "lighting": "chamber-cold",
            "transitionIn": "flashCut",
            "flashColor": "#cde6ff",
            "state": {"phase": "storm_onset", "bricks": 0},
            "actors": [
                actor("grandma", [0.0, 0, -1.6], "stand", "worried", "worried", "line"),
            ],
            "camera": {"move": "revealPullback", "lens": 28, "from": [0.0, 2.6, 5.2], "to": [1.4, 3.8, 8.6], "lookFrom": [0.0, 1.4, -1.8], "lookTo": [0.0, 1.2, -2.0], "handheld": True, "handheldAmp": 0.04},
        },
        {
            "id": "s13_grandma_waiting_bridge",
            "t0": t_grandma_bridge,
            "set": "stormBridge",
            "lighting": "chamber-alert",
            "state": {"phase": "storm_onset", "bricks": 0},
            "actors": [
                actor("grandma", [0.0, 0, -1.5], "look-up-awe", "wide", "worried", "o", ["sweat-drop"]),
            ],
            "camera": {"move": "pushIn", "lens": 38, "from": [-0.8, 2.2, 3.2], "to": [-0.3, 1.9, 1.8], "lookFrom": [0.0, 1.3, -1.5], "lookTo": [0.0, 1.35, -1.5], "handheld": True, "handheldAmp": 0.04},
        },
        {
            "id": "s14_cable_snap_tilt",
            "t0": t_cable_snap,
            "set": "stormBridge",
            "lighting": "chamber-alert",
            "transitionIn": "flashCut",
            "flashColor": "#ffea85",
            "state": {"phase": "cable_snap", "bricks": 0},
            "actors": [
                actor("grandma", [-1.35, -0.55, -1.5], "startled-wake", "wide", "worried", "open-shout", ["sweat-drop", "stress-lines"]),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.18, "lensFrom": 30, "lensTo": 38, "from": [-1.5, 3.6, 4.8], "to": [-1.2, 2.8, 3.4], "lookFrom": [-1.4, 1.6, -1.4], "lookTo": [-1.3, 0.5, -1.5], "handheld": True, "handheldAmp": 0.07, "shakeDecay": 0.7},
        },
        {
            "id": "s15_grandma_clinging",
            "t0": t_grandma_cling,
            "set": "stormBridge",
            "lighting": "chamber-alert",
            "state": {"phase": "tilted", "bricks": 0},
            "actors": [
                actor("grandma", [-1.55, -0.70, -1.5], "startled-wake", "wide", "worried", "grimace", ["sweat-drop", "stress-lines"]),
            ],
            "camera": {"move": "pushIn", "lens": 40, "from": [-0.4, 2.2, 2.4], "to": [-0.8, 1.6, 1.2], "lookFrom": [-1.5, 0.2, -1.5], "lookTo": [-1.55, 0.1, -1.5], "handheld": True, "handheldAmp": 0.05},
        },
        {
            "id": "s16_workers_blown_back",
            "t0": t_workers_fail,
            "set": "stormBridge",
            "lighting": "chamber-cold",
            "state": {"phase": "workers_blown", "bricks": 0},
            "actors": [
                actor("worker1", [-0.6, -0.1, 1.8], "startled-wake", "wide", "worried", "open-shout", ["sweat-drop"]),
                actor("worker2", [0.8, 0.2, 2.3], "startled-wake", "wide", "worried", "grimace", ["sweat-drop"]),
                actor("grandma", [-1.55, -0.70, -1.5], "startled-wake", "wide", "worried", "o"),
            ],
            "camera": {"move": "revealPullback", "lens": 32, "from": [0.4, 2.4, 5.2], "to": [1.2, 3.0, 7.2], "lookFrom": [0.0, 1.2, 1.2], "lookTo": [0.1, 1.1, 1.0], "handheld": True, "handheldAmp": 0.05},
        },
        {
            "id": "s17_long_panics_30s",
            "t0": t_long_30s,
            "set": "stormBridge",
            "lighting": "chamber-cold",
            "state": {"phase": "tilted", "bricks": 0},
            "actors": [
                actor("long", [1.6, 0.0, 4.6], "startled-wake", "wide", "worried", "open-shout", ["sweat-drop", "stress-lines"], flipX=True),
                actor("minh", [-0.4, 0.0, 4.8], "think-chin", "squint", "angry", "line"),
                actor("grandma", [-1.55, -0.70, -1.5], "startled-wake", "wide", "worried", "grimace"),
            ],
            "camera": {"move": "pushIn", "lens": 38, "from": [0.8, 2.0, 8.2], "to": [1.0, 1.8, 6.8], "lookFrom": [0.8, 1.25, 4.6], "lookTo": [0.5, 1.25, 4.7], "handheld": True, "handheldAmp": 0.04},
        },
        # ---- ACT 5: CHEKHOV'S GUN — PROMISE BRICK MOUNTAIN CLIMAX ----
        {
            "id": "s18_minh_realization",
            "t0": t_minh_realize,
            "set": "stormBridge",
            "lighting": "chamber-macro",
            "state": {"phase": "tilted", "bricks": 0},
            "actors": [
                actor("minh", [0.0, 0.0, 4.4], "inspect-hands", "squint", "angry", "line"),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.2, "lensFrom": 38, "lensTo": 50, "from": [0.2, 1.9, 7.2], "to": [0.0, 1.7, 6.0], "lookFrom": [0.0, 1.35, 4.4], "lookTo": [0.0, 1.4, 4.4]},
        },
        {
            "id": "s19_minh_steps_shouts_promise1",
            "t0": t_promise_1,
            "set": "stormBridge",
            "lighting": "chamber-alert",
            "state": {"phase": "tilted", "bricks": 0},
            "actors": [
                actor("minh", [0.0, 0.0, 2.2], "shout-with-fist-up", "wide", "angry", "open-shout"),
                actor("grandma", [-1.55, -0.70, -1.5], "look-up-awe", "wide", "worried", "o"),
            ],
            "camera": {"move": "pushIn", "lens": 36, "from": [0.8, 2.1, 5.8], "to": [0.4, 1.85, 4.3], "lookFrom": [0.0, 1.3, 2.0], "lookTo": [0.0, 1.4, 2.1], "handheld": True, "handheldAmp": 0.04},
        },
        {
            "id": "s20_brick_slam_1_anchor",
            "t0": t_brick_slam_1,
            "set": "stormBridge",
            "lighting": "vault-gold",
            "transitionIn": "flashCut",
            "flashColor": "#ffd95c",
            "state": {"phase": "brick_slam_1", "bricks": 2},
            "actors": [
                actor("minh", [0.0, 0.0, 1.8], "shout-with-fist-up", "squint", "angry", "grimace", ["stress-lines"]),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.1, "lensFrom": 32, "lensTo": 42, "from": [0.7, 2.3, 5.4], "to": [0.4, 1.9, 4.0], "lookFrom": [0.0, 1.3, 1.6], "lookTo": [0.0, 1.2, 1.6], "handheld": True, "handheldAmp": 0.07, "shakeDecay": 0.75},
        },
        {
            "id": "s21_promise_barrage_mountain",
            "t0": t_promise_multi,
            "set": "stormBridge",
            "lighting": "vault-gold",
            "transitionIn": "flashCut",
            "flashColor": "#ffdf75",
            "state": {"phase": "brick_slam_multi", "bricks": 8},
            "actors": [
                actor("minh", [-0.4, -0.15, 0.4], "shout-with-fist-up", "squint", "angry", "open-shout", ["sweat-drop"]),
                actor("grandma", [-1.55, -0.70, -1.5], "look-up-awe", "wide", "raised", "o"),
            ],
            "camera": {"move": "revealPullback", "lens": 30, "from": [0.8, 2.2, 3.8], "to": [1.6, 3.2, 5.8], "lookFrom": [-0.4, 1.7, 0.2], "lookTo": [-0.5, 2.0, 0.0], "handheld": True, "handheldAmp": 0.06},
        },
        {
            "id": "s22_anchor_pull_grandma",
            "t0": t_mountain_anchor,
            "set": "stormBridge",
            "lighting": "vault-gold",
            "state": {"phase": "tilted", "bricks": 8},
            "actors": [
                actor("minh", [-0.75, -0.30, -0.6], "lean-inspect", "squint", "angry", "grimace", ["sweat-drop"]),
                actor("grandma", [-1.35, -0.45, -1.2], "stand", "wide", "worried", "o", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 34, "from": [1.4, 2.6, 2.6], "to": [0.8, 2.2, 1.5], "lookFrom": [-0.95, 1.3, -0.8], "lookTo": [-1.0, 1.4, -0.9], "handheld": True, "handheldAmp": 0.04},
        },
        {
            "id": "s23_bridge_collapses_behind",
            "t0": t_bridge_collapse,
            "set": "stormBridge",
            "lighting": "chamber-cold",
            "transitionIn": "flashCut",
            "flashColor": "#ffffff",
            "state": {"phase": "rescue_collapse", "bricks": 8},
            "actors": [
                actor("minh", [-0.95, 0.0, 4.9], "stand", "squint", "worried", "grimace", ["sweat-drop"]),
                actor("grandma", [0.95, 0.0, 5.0], "stand", "happy", "raised", "o", flipX=True),
            ],
            "camera": {"move": "revealPullback", "lens": 28, "from": [0.0, 3.4, 9.2], "to": [0.4, 4.6, 11.4], "lookFrom": [0.0, 1.0, 1.0], "lookTo": [0.0, 0.2, -1.2], "handheld": True, "handheldAmp": 0.06, "shakeDecay": 0.8},
        },
        # ---- ACT 6: MIC-DROP CALLBACK ENDING ----
        {
            "id": "s24_town_silent_awe",
            "t0": t_town_awe,
            "set": "stormBridge",
            "lighting": "canteen-spotlight",
            "state": {"phase": "storm_crowd_awe", "bricks": 8},
            "actors": [
                actor("minh", [0.0, 0.0, 5.2], "stand", "dot", "flat", "smirk"),
                actor("grandma", [1.0, 0.0, 5.2], "stand", "happy", "flat", "smirk", flipX=True),
                actor("long", [-2.2, 0.0, 5.6], "look-up-awe", "wide", "raised", "o"),
                actor("worker1", [2.6, 0.0, 5.6], "look-up-awe", "wide", "raised", "o", flipX=True),
            ],
            "camera": {"move": "revealPullback", "lens": 32, "from": [0.0, 2.0, 8.2], "to": [0.0, 2.8, 10.2], "lookFrom": [0.0, 1.8, 5.2], "lookTo": [0.0, 2.1, 5.2]},
        },
        {
            "id": "s25_morning_sunrise_walk",
            "t0": t_morning_walk,
            "set": "schoolYard",
            "lighting": "vault-gold",
            "transitionIn": "dissolve",
            "dissolveFrames": 14,
            "state": {"mode": "morning_finale"},
            "actors": [
                actor("minh", [-0.65, 0, 1.0], "stand", "happy", "flat", "smirk"),
                actor("grandma", [0.75, 0, 0.9], "stand", "happy", "raised", "smirk", flipX=True),
                actor("long", [-3.4, 0, -2.0], "stand", "dot", "flat", "line"),
                actor("friend", [3.4, 0, -2.0], "stand", "happy", "flat", "smirk"),
            ],
            "camera": {"move": "pushIn", "lens": 36, "from": [0.0, 2.3, 6.2], "to": [0.0, 2.0, 4.6], "lookFrom": [0.0, 1.65, 0.9], "lookTo": [0.0, 1.6, 0.9]},
        },
        {
            "id": "s26_finale_callback_smile",
            "t0": t_final_line,
            "set": "schoolYard",
            "lighting": "vault-gold",
            "state": {"mode": "morning_finale"},
            "actors": [
                actor("minh", [-0.65, 0, 1.0], "hand-on-hip", "happy", "raised", "grin-teeth"),
                actor("grandma", [0.75, 0, 0.9], "stand", "happy", "raised", "smirk", flipX=True),
            ],
            "camera": {"move": "revealPullback", "lens": 34, "from": [0.0, 1.9, 4.4], "to": [0.0, 3.0, 7.6], "lookFrom": [0.0, 1.55, 0.9], "lookTo": [0.0, 1.9, 0.8]},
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

    # Punchy visual stamps (0 quizzes — pure cinematic storytelling!)
    stamps = [
        {"text": "THẤT HỨA = SẮT!", "t0": round(t_iron_rule + 0.4, 3), "t1": round(t_iron_rule + 1.9, 3), "cx": 540, "cy": 380, "rotDeg": -6},
        {"text": "THÁP GẠCH 3M!", "t0": round(t_mayor_crush + 0.15, 3), "t1": round(t_mayor_crush + 1.6, 3), "cx": 540, "cy": 370, "rotDeg": 7},
        {"text": "MINH LƯNG TRỐNG", "t0": round(t_long_bully + 0.5, 3), "t1": round(t_long_bully + 2.0, 3), "cx": 540, "cy": 380, "rotDeg": -5},
        {"text": "CÒN 30 GIÂY!", "t0": round(t_countdown_30 - 0.1, 3), "t1": round(t_countdown_30 + 1.5, 3), "cx": 540, "cy": 360, "rotDeg": -8},
        {"text": "MỎ NEO LỜI HỨA!", "t0": round(t_mountain_anchor + 0.15, 3), "t1": round(t_mountain_anchor + 1.7, 3), "cx": 540, "cy": 370, "rotDeg": 5},
    ]

    def mid(sid):
        for s in shots:
            if s["id"] == sid:
                return round((s["t0"] + s["t1"]) * 0.5, 2)
        return 1.0

    # 12 hand-picked QA frames covering ALL 4 sets + every signature beat (1 compact 4x3 contact sheet!)
    qa_times = [
        mid("s01_intro_brick_rule"),        # 1. Town Square brick falling into backpack
        mid("s04_mayor_crushed_3m"),        # 2. Mayor crushed flat by 3m brick tower
        mid("s05_dad_kitchen_2019"),        # 3. Dad wedged in kitchen doorway with 2019 block
        mid("s06_friend_wheelbarrow"),      # 4. Friend pushing wheelbarrow of bricks
        mid("s08_long_gold_bully"),         # 5. Minh empty pack vs Long's gold brick tower
        mid("s10_grandma_red_beanie"),      # 6. Grandma warm golden scene + red beanie
        mid("s14_cable_snap_tilt"),         # 7. Storm bridge cable snap & 45° tilt
        mid("s16_workers_blown_back"),      # 8. Workers blown back by storm gust
        mid("s20_brick_slam_1_anchor"),     # 9. First giant promise brick slam + golden cracks
        mid("s21_promise_barrage_mountain"),# 10. Towering mountain of promise bricks in storm
        round(t_bridge_collapse + 1.4, 2),  # 11. Bridge breaking in half behind Minh & Grandma
        round(dur - 2.0, 2),                # 12. Golden sunrise finale walk
    ]

    film = {
        "slug": "loi-hua-thanh-gach",
        "title": "Lời hứa biến thành gạch",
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
        {"at": 0.95, "sfx": "slam", "gain": 0.82},
        {"at": round(t_iron_rule + 0.3, 3), "sfx": "metal", "gain": 0.85},
        {"at": round(t_mayor_crush, 3), "sfx": "slam", "gain": 0.95},
        {"at": round(t_mayor_crush + 0.12, 3), "sfx": "boom", "gain": 0.82},
        {"at": round(t_dad_2019 + 0.4, 3), "sfx": "metal", "gain": 0.65},
        {"at": round(t_wheelbarrow + 0.2, 3), "sfx": "whoosh", "gain": 0.55},
        {"at": round(t_long_bully + 0.3, 3), "sfx": "glint", "gain": 0.68},
        {"at": round(t_grandma_warm + 0.2, 3), "sfx": "glint", "gain": 0.62},
        {"at": round(t_storm_start, 3), "sfx": "boom", "gain": 0.88},
        {"at": round(t_cable_snap, 3), "sfx": "metal", "gain": 0.95},
        {"at": round(t_cable_snap + 0.15, 3), "sfx": "boom", "gain": 0.92},
        {"at": round(t_workers_fail + 0.8, 3), "sfx": "whoosh", "gain": 0.80},
        {"at": round(t_countdown_30 - 0.1, 3), "sfx": "tick_low", "gain": 0.88},
        {"at": round(t_countdown_30 + 0.5, 3), "sfx": "tick_low", "gain": 0.92},
        {"at": round(t_brick_slam_1, 3), "sfx": "slam", "gain": 1.00},
        {"at": round(t_brick_slam_1 + 0.1, 3), "sfx": "boom", "gain": 0.95},
        {"at": round(t_promise_multi + 1.2, 3), "sfx": "slam", "gain": 0.85},
        {"at": round(t_promise_multi + 2.4, 3), "sfx": "slam", "gain": 0.88},
        {"at": round(t_promise_multi + 3.6, 3), "sfx": "slam", "gain": 0.92},
        {"at": round(t_mountain_anchor, 3), "sfx": "glint", "gain": 0.85},
        {"at": round(t_bridge_collapse + 0.8, 3), "sfx": "boom", "gain": 0.96},
        {"at": round(t_morning_walk, 3), "sfx": "glint", "gain": 0.72},
        {"at": round(t_final_line, 3), "sfx": "fanfare", "gain": 0.70},
    ]

    sfx_doc = {
        "duration": round(dur, 3),
        "music_style": "curious",
        "quizzes": [],
        "shot_starts": [s["t0"] for s in shots[1:]],
        "silence_ranges": [
            [round(t_minh_realize, 3), round(t_promise_1 + 0.4, 3)],
            [round(t_final_line - 0.5, 3), round(t_final_line + 0.3, 3)],
        ],
        "lift_ranges": [
            [round(t_brick_slam_1, 3), round(t_town_awe, 3)],
            [round(t_morning_walk, 3), round(dur, 3)],
        ],
        "events": sfx_events,
    }
    SFX_PATH.write_text(json.dumps(sfx_doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {SFX_PATH.name}: {len(sfx_events)} SFX cues, 0 quizzes")


if __name__ == "__main__":
    main()
