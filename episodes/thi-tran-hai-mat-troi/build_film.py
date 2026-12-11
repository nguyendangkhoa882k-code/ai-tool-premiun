"""Build film.json and audio/sfx_events.json for 'Thị trấn Hai Mặt Trời' (Rick's Clips Stickman 3D — Pure Survival/Thriller Narrative, NO Quizzes)."""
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
    "hai mặt trời", "hai cái bóng", "bóng đen", "bóng xanh", "không giờ",
    "vùng trắng", "biến mất", "12 tiếng", "chợ bóng tối", "sơn phản quang",
    "bóng sơn", "nằm im", "còi báo động", "thị trưởng", "ba cái bóng",
    "đèn lồng", "hút bóng", "mặt trời xanh", "nhân tạo", "cầu dao",
    "cạch", "phụt tắt", "một cái bóng", "vỡ tan", "bừng sáng", "gian dối",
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
    print(f"Loaded VO timings: {dur:.2f}s, {len(words)} words (Pure Narrative — 0 quizzes)")

    # ---- ANCHOR ALL 5 ACTS TO EXACT SPOKEN TIMESTAMPS ----
    # Act 1: Twin Sun Plaza & Missing Shadow
    t_two_shadows = find_t(words, "dưới chân mỗi cư dân", 2.0, 5.0)
    t_cruel_law = find_t(words, "đạo luật tàn khốc", t_two_shadows, 10.5)
    t_white_zone = find_t(words, "Vùng Trắng", t_cruel_law, 18.0)
    t_minh_shock = find_t(words, "Sáng nay", t_white_zone, 23.0)
    t_shadow_gone = find_t(words, "bóng xanh lam đã biến mất", t_minh_shock, 28.0)
    t_clock_12h = find_t(words, "còn đúng 12 tiếng", t_shadow_gone, 32.5)

    # Act 2: Shadow Alley & Fake Painted Shadow
    t_alley_enter = find_t(words, "Chợ Bóng Tối", t_clock_12h, 39.0)
    t_smuggler = find_t(words, "gã buôn lậu", t_alley_enter, 43.0)
    t_buy_spray = find_t(words, "phun một hình người", t_smuggler, 47.0)
    t_spotlight_hit = find_t(words, "ánh đèn pha của lính tuần tra", t_buy_spray, 54.0)
    t_fake_frozen = find_t(words, "bóng sơn màu xanh vẫn nằm im", t_spotlight_hit, 60.0)
    t_alley_chase = find_t(words, "Hai tên lính tuần tra lao tới", t_fake_frozen, 66.0)

    # Act 3: Town Hall 3-Shadow Reveal & Secret Lantern
    t_hall_peek = find_t(words, "hành lang Tòa Thị Chính", t_alley_chase, 72.0)
    t_mayor_sight = find_t(words, "ông Thị Trưởng quyền lực", t_hall_peek, 76.0)
    t_three_shadows = find_t(words, "có tới ba cái bóng", t_mayor_sight, 81.5)
    t_stolen_tuft = find_t(words, "dáng tóc quen thuộc", t_three_shadows, 88.0)
    t_lantern_secret = find_t(words, "đèn lồng thủy tinh", t_stolen_tuft, 94.0)
    t_mayor_order = find_t(words, "chính ông ta ra lệnh", t_lantern_secret, 102.0)

    # Act 4: Sun Power Tower & Artificial Blue Sun
    t_minh_think = find_t(words, "Minh siết chặt tay", t_mayor_order, 108.5)
    t_climb_tower = find_t(words, "leo ngược lên đỉnh Tháp Điện", t_minh_think, 117.0)
    t_arti_sun = find_t(words, "Mặt Trời Xanh trên bầu trời thực chất", t_climb_tower, 122.0)
    t_wire_timer = find_t(words, "công tắc hẹn giờ", t_arti_sun, 128.5)

    # Act 5: Midnight 00:00 Blackout Climax & Restored Shadows
    t_2359_plaza = max(t_wire_timer + 4.0, find_t(words, "Cả thị trấn đứng chật kín", t_wire_timer, 138.0) - 1.5)
    t_countdown_321 = find_t(words, "Ba", t_2359_plaza + 3.0, 142.0)
    t_breaker_snap = find_t(words, "Cạch", t_countdown_321, t_countdown_321 + 1.8)
    t_blackout_crowd = find_t(words, "Dưới ánh sáng đơn độc", t_breaker_snap, 148.5)
    t_mayor_exposed = find_t(words, "Duy nhất trên bục cao", t_blackout_crowd, 154.0)
    t_lantern_shatter = find_t(words, "vỡ tan tành", t_mayor_exposed, 159.5)
    t_spirits_soar = find_t(words, "hàng chục luồng sáng xanh", t_lantern_shatter, 163.0)
    t_mayor_arrest = find_t(words, "Đội Tuần Tra lập tức xoay", t_spirits_soar, 166.5)
    t_final_quote = find_t(words, "bóng tối chưa bao giờ nói dối", t_mayor_arrest, dur - 5.5)

    # ---- STICKMAN 3D CAST ----
    cast = {
        "minh": {"color": "#2680eb", "outfit": "hoodie", "hair": "tuft-brown"},
        "mayor": {"color": "#232836", "outfit": "jacket", "hair": "side-part-black", "defaultExtras": ["sunglasses"]},
        "smuggler": {"color": "#9e3a38", "outfit": "jacket", "hair": "side-part-black", "defaultExtras": ["sunglasses"]},
        "patrol1": {"color": "#2d4b75", "outfit": "jacket", "hair": "side-part-black"},
        "patrol2": {"color": "#2d4b75", "outfit": "jacket", "hair": "side-part-black"},
        "cit1": {"color": "#e0912c", "outfit": "hoodie", "hair": "tuft-brown"},
        "cit2": {"color": "#2d9c7c", "outfit": "hoodie", "hair": "side-part-black"},
        "cit3": {"color": "#7b52b8", "outfit": "jacket", "hair": "tuft-brown"},
    }

    raw_shots = [
        # ---- ACT 1: TWIN SUN PLAZA ----
        {
            "id": "s01_twin_suns_sky",
            "t0": 0.0,
            "set": "twinSunPlaza",
            "lighting": "chamber-cold",
            "state": {"minhHasCyan": True},
            "actors": [
                actor("minh", [0, 0, 1.2], "look-up-awe", "dot", "raised", "line"),
                actor("cit1", [-2.8, 0, -1.5], "stand", "dot", "flat", "smirk"),
                actor("cit2", [2.6, 0, -1.8], "hand-on-hip", "dot", "flat", "line"),
            ],
            "camera": {"move": "revealPullback", "lens": 30, "from": [0.0, 3.2, 6.2], "to": [0.0, 3.8, 10.2], "lookFrom": [0.0, 9.2, -32.0], "lookTo": [0.0, 5.2, -16.0]},
        },
        {
            "id": "s02_dual_shadows_floor",
            "t0": t_two_shadows,
            "set": "twinSunPlaza",
            "lighting": "chamber-cold",
            "state": {"minhHasCyan": True},
            "actors": [
                actor("minh", [0.0, 0, 1.0], "stand", "dot", "flat", "smirk"),
                actor("cit1", [-2.6, 0, -0.8], "stand", "dot", "flat", "line"),
                actor("cit2", [2.6, 0, -0.8], "stand", "dot", "flat", "line"),
            ],
            "camera": {"move": "pushIn", "lens": 34, "from": [0.0, 4.4, 7.2], "to": [0.0, 3.8, 5.6], "lookFrom": [0.0, 0.55, 0.4], "lookTo": [0.0, 0.45, 0.2]},
        },
        {
            "id": "s03_cruel_law_patrol",
            "t0": t_cruel_law,
            "set": "twinSunPlaza",
            "lighting": "chamber-cold",
            "state": {"minhHasCyan": True, "showSweep": True},
            "actors": [
                actor("patrol1", [1.6, 0, -1.5], "point-left", "squint", "angry", "line", flipX=True),
                actor("cit1", [-1.6, 0, -1.2], "startled-wake", "wide", "worried", "o", ["sweat-drop"]),
            ],
            "camera": {"move": "pushIn", "lens": 38, "from": [-0.5, 2.2, 5.8], "to": [0.4, 2.0, 4.4], "lookFrom": [0.0, 1.2, -1.2], "lookTo": [0.2, 1.2, -1.4]},
        },
        {
            "id": "s04_white_zone_wall",
            "t0": t_white_zone,
            "set": "twinSunPlaza",
            "lighting": "chamber-cold",
            "state": {"minhHasCyan": True},
            "actors": [
                actor("patrol1", [5.2, 0, -2.5], "point-up", "squint", "angry", "line"),
            ],
            "camera": {"move": "pushIn", "lens": 34, "from": [2.2, 2.4, 5.2], "to": [4.0, 2.6, 2.6], "lookFrom": [8.4, 2.8, -4.0], "lookTo": [9.4, 3.0, -4.2]},
        },
        {
            "id": "s05_minh_shadow_fades",
            "t0": t_minh_shock,
            "set": "twinSunPlaza",
            "lighting": "chamber-alert",
            "state": {"minhHasCyan": "fading"},
            "actors": [
                actor("minh", [0.0, 0, 1.2], "lean-inspect", "wide", "worried", "o", ["sweat-drop"]),
            ],
            "camera": {"move": "pushIn", "lens": 38, "from": [0.4, 3.2, 5.5], "to": [0.2, 2.6, 4.2], "lookFrom": [0.1, 0.75, 0.9], "lookTo": [0.2, 0.65, 0.8]},
        },
        {
            "id": "s06_missing_shadow_shock",
            "t0": t_shadow_gone,
            "set": "twinSunPlaza",
            "lighting": "chamber-alert",
            "state": {"minhHasCyan": False},
            "actors": [
                actor("minh", [0.0, 0, 1.2], "startled-wake", "wide", "worried", "open-shout", ["sweat-drop", "stress-lines"]),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.25, "lensFrom": 36, "lensTo": 48, "from": [-0.5, 2.2, 4.6], "to": [-0.1, 1.8, 3.2], "lookFrom": [0.0, 1.25, 1.2], "lookTo": [0.0, 1.4, 1.2], "handheld": True, "handheldAmp": 0.03},
        },
        {
            "id": "s07_clock_12_hours",
            "t0": t_clock_12h,
            "set": "twinSunPlaza",
            "lighting": "chamber-alert",
            "state": {"minhHasCyan": False},
            "actors": [
                actor("minh", [0.0, 0, -2.5], "look-up-awe", "wide", "worried", "grimace", ["sweat-drop"]),
            ],
            "camera": {"move": "pushIn", "lens": 36, "from": [0.8, 2.8, 3.6], "to": [0.2, 4.2, -1.8], "lookFrom": [0.0, 6.2, -12.5], "lookTo": [0.0, 8.0, -13.0]},
        },

        # ---- ACT 2: SHADOW ALLEY & FAKE PAINTED SHADOW ----
        {
            "id": "s08_shadow_alley_enter",
            "t0": t_alley_enter,
            "set": "shadowAlley",
            "lighting": "canteen-spotlight",
            "transitionIn": "dissolve",
            "state": {"mode": "market"},
            "actors": [
                actor("minh", [-0.95, 0, 0.1], "think-chin", "side", "worried", "line"),
                actor("smuggler", [0.95, 0, -0.6], "hand-on-hip", "smug", "one-up", "smirk", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 32, "from": [0.0, 2.5, 6.8], "to": [0.0, 2.1, 5.2], "lookFrom": [0.0, 2.2, -3.0], "lookTo": [0.0, 1.6, -1.6]},
        },
        {
            "id": "s09_smuggler_spray",
            "t0": t_smuggler,
            "set": "shadowAlley",
            "lighting": "canteen-spotlight",
            "state": {"mode": "market"},
            "actors": [
                actor("minh", [-1.2, 0, -0.4], "lean-inspect", "dot", "raised", "o"),
                actor("smuggler", [1.1, 0, -0.9], "point-left", "smug", "one-up", "grin-teeth", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 42, "from": [0.6, 1.75, 3.6], "to": [0.4, 1.65, 2.6], "lookFrom": [0.35, 1.25, -1.3], "lookTo": [0.35, 1.20, -1.4]},
        },
        {
            "id": "s10_paint_fake_shadow",
            "t0": t_buy_spray,
            "set": "shadowAlley",
            "lighting": "chamber-macro",
            "state": {"mode": "market", "showPaintedOnGround": True},
            "actors": [
                actor("minh", [-0.6, 0, 0.2], "lean-inspect", "dot", "worried", "grimace"),
                actor("smuggler", [1.6, 0, -1.2], "hand-on-hip", "smug", "flat", "smirk", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 38, "from": [-0.2, 3.4, 4.6], "to": [-0.3, 2.8, 3.5], "lookFrom": [-0.4, 0.65, 0.0], "lookTo": [-0.4, 0.55, 0.0]},
        },
        {
            "id": "s11_spotlight_caught",
            "t0": t_spotlight_hit,
            "set": "shadowAlley",
            "lighting": "chamber-alert",
            "transitionIn": "flashCut",
            "flashColor": "#fff2c2",
            "state": {"mode": "caught"},
            "actors": [
                actor("minh", [-1.1, 0, 0.8], "startled-wake", "wide", "worried", "o", ["sweat-drop"]),
                actor("patrol1", [-3.2, 0, 1.4], "point-up", "squint", "angry", "open-shout"),
            ],
            "camera": {"move": "pushIn", "lens": 34, "from": [0.2, 3.2, 6.4], "to": [0.4, 2.8, 5.2], "lookFrom": [-0.2, 0.9, 0.8], "lookTo": [0.2, 0.8, 0.8], "handheld": True, "handheldAmp": 0.03},
        },
        {
            "id": "s12_fake_shadow_frozen",
            "t0": t_fake_frozen,
            "set": "shadowAlley",
            "lighting": "chamber-alert",
            "state": {"mode": "caught"},
            "actors": [
                actor("minh", [0.9, 0, 0.8], "startled-wake", "wide", "worried", "open-shout", ["sweat-drop", "stress-lines"]),
                actor("patrol1", [-2.2, 0, 1.1], "shout-with-fist-up", "squint", "angry", "open-shout"),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.2, "lensFrom": 30, "lensTo": 36, "from": [-0.2, 3.8, 7.6], "to": [-0.1, 3.4, 6.4], "lookFrom": [-0.1, 0.85, 0.7], "lookTo": [0.0, 0.75, 0.7], "handheld": True, "handheldAmp": 0.035},
        },
        {
            "id": "s13_alley_chase",
            "t0": t_alley_chase,
            "set": "shadowAlley",
            "lighting": "chamber-alert",
            "state": {"mode": "chase"},
            "actors": [
                actor("minh", [0.0, 0, 1.5], "startled-wake", "wide", "worried", "grimace", ["sweat-drop"]),
                actor("patrol1", [-2.2, 0, 2.8], "shout-with-fist-up", "squint", "angry", "open-shout"),
                actor("patrol2", [-3.2, 0, 3.4], "point-up", "squint", "angry", "open-shout"),
            ],
            "camera": {"move": "pushIn", "lens": 32, "from": [0.4, 2.1, 6.2], "to": [0.8, 1.9, 3.2], "lookFrom": [0.0, 1.2, -0.5], "lookTo": [0.8, 1.2, -3.5], "handheld": True, "handheldAmp": 0.05},
        },

        # ---- ACT 3: TOWN HALL 3-SHADOW REVEAL & SHADOW LANTERN ----
        {
            "id": "s14_town_hall_peek",
            "t0": t_hall_peek,
            "set": "townHall",
            "lighting": "chamber-cold",
            "transitionIn": "dissolve",
            "state": {},
            "actors": [
                actor("minh", [-1.95, 0, 1.75], "lean-inspect", "side", "worried", "line"),
                actor("mayor", [0.4, 0, -2.0], "hand-on-hip", "smug", "one-up", "smirk"),
            ],
            "camera": {"move": "pushIn", "lens": 36, "from": [-2.2, 2.0, 5.6], "to": [-1.4, 1.9, 4.4], "lookFrom": [-0.5, 1.4, -0.8], "lookTo": [0.2, 1.35, -1.8]},
        },
        {
            "id": "s15_mayor_sunbeams",
            "t0": t_mayor_sight,
            "set": "townHall",
            "lighting": "chamber-cold",
            "state": {},
            "actors": [
                actor("minh", [-2.0, 0, 1.8], "lean-inspect", "wide", "raised", "o"),
                actor("mayor", [0.4, 0, -2.0], "hand-on-hip", "smug", "one-up", "grin-teeth"),
            ],
            "camera": {"move": "pushIn", "lens": 40, "from": [0.8, 2.3, 3.2], "to": [0.5, 2.1, 2.1], "lookFrom": [0.4, 1.35, -2.0], "lookTo": [0.4, 1.25, -2.0]},
        },
        {
            "id": "s16_three_shadows_reveal",
            "t0": t_three_shadows,
            "set": "townHall",
            "lighting": "chamber-alert",
            "transitionIn": "flashCut",
            "flashColor": "#8aefff",
            "state": {},
            "actors": [
                actor("mayor", [0.4, 0, -1.8], "stand", "smug", "one-up", "smirk"),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.2, "lensFrom": 34, "lensTo": 42, "from": [0.5, 4.6, 3.4], "to": [0.4, 3.9, 2.2], "lookFrom": [0.4, 0.35, -2.2], "lookTo": [0.4, 0.25, -2.3], "handheld": True, "handheldAmp": 0.03},
        },
        {
            "id": "s17_stolen_shadow_tuft",
            "t0": t_stolen_tuft,
            "set": "townHall",
            "lighting": "chamber-alert",
            "state": {},
            "actors": [
                actor("minh", [-1.95, 0, 1.75], "startled-wake", "wide", "worried", "o", ["sweat-drop", "stress-lines"]),
                actor("mayor", [0.4, 0, -1.8], "hand-on-hip", "smug", "flat", "smirk"),
            ],
            "camera": {"move": "pushIn", "lens": 44, "from": [-1.2, 2.1, 4.6], "to": [-1.5, 1.85, 3.7], "lookFrom": [-1.9, 1.45, 1.75], "lookTo": [-1.95, 1.5, 1.75]},
        },
        {
            "id": "s18_shadow_lantern_closeup",
            "t0": t_lantern_secret,
            "set": "townHall",
            "lighting": "chamber-macro",
            "state": {},
            "actors": [
                actor("mayor", [0.4, 0, -2.4], "point-left", "smug", "one-up", "grin-teeth", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 46, "from": [1.8, 2.35, 1.8], "to": [2.05, 1.95, 0.55], "lookFrom": [1.85, 1.65, -2.0], "lookTo": [2.10, 1.72, -2.0]},
        },
        {
            "id": "s19_mayor_orders_patrol",
            "t0": t_mayor_order,
            "set": "townHall",
            "lighting": "chamber-alert",
            "state": {},
            "actors": [
                actor("mayor", [-0.4, 0, -1.8], "point-up", "smug", "angry", "open-shout"),
                actor("patrol1", [1.4, 0, -1.2], "stand", "squint", "angry", "line", flipX=True),
            ],
            "camera": {"move": "pushIn", "lens": 40, "from": [-0.2, 1.85, 2.8], "to": [-0.3, 1.75, 1.9], "lookFrom": [0.2, 1.35, -1.6], "lookTo": [0.0, 1.4, -1.7]},
        },

        # ---- ACT 4: SUN POWER TOWER & ARTIFICIAL BLUE SUN ----
        {
            "id": "s20_minh_plan_think",
            "t0": t_minh_think,
            "set": "shadowAlley",
            "lighting": "canteen-spotlight",
            "transitionIn": "dissolve",
            "state": {"mode": "market"},
            "actors": [
                actor("minh", [0.0, 0, 0.4], "think-chin", "squint", "angry", "line"),
            ],
            "camera": {"move": "pushIn", "lens": 46, "from": [0.6, 1.75, 3.8], "to": [0.1, 1.65, 2.8], "lookFrom": [0.0, 1.4, 0.4], "lookTo": [0.0, 1.45, 0.4]},
        },
        {
            "id": "s21_climb_sun_tower",
            "t0": t_climb_tower,
            "set": "sunTower",
            "lighting": "chamber-cold",
            "transitionIn": "dissolve",
            "state": {"flipped": False},
            "actors": [
                actor("minh", [-0.8, 0, -0.8], "look-up-awe", "wide", "raised", "o"),
            ],
            "camera": {"move": "revealPullback", "lens": 30, "from": [-0.4, 1.8, 3.8], "to": [0.0, 2.8, 6.2], "lookFrom": [0.0, 4.5, -6.5], "lookTo": [0.0, 5.8, -8.5]},
        },
        {
            "id": "s22_artificial_blue_sun",
            "t0": t_arti_sun,
            "set": "sunTower",
            "lighting": "chamber-macro",
            "state": {"flipped": False},
            "actors": [
                actor("minh", [-1.2, 0, -0.6], "look-up-awe", "wide", "raised", "o"),
            ],
            "camera": {"move": "pushIn", "lens": 34, "from": [0.4, 3.6, 3.6], "to": [0.0, 4.6, 1.2], "lookFrom": [0.0, 7.0, -9.2], "lookTo": [0.0, 7.5, -9.2], "arcDeg": 10},
        },
        {
            "id": "s23_wire_timer_breaker",
            "t0": t_wire_timer,
            "set": "sunTower",
            "lighting": "chamber-macro",
            "state": {"flipped": False},
            "actors": [
                actor("minh", [-0.55, 0, -0.75], "lean-inspect", "squint", "angry", "smirk", prop="pencil"),
            ],
            "camera": {"move": "pushIn", "lens": 34, "from": [0.25, 2.0, 5.2], "to": [0.30, 1.9, 4.2], "lookFrom": [0.30, 1.55, -1.2], "lookTo": [0.35, 1.60, -1.3]},
        },

        # ---- ACT 5: MIDNIGHT 00:00 BLACKOUT CLIMAX & RESTORED SHADOWS ----
        {
            "id": "s24_2359_plaza_trial",
            "t0": t_2359_plaza,
            "set": "midnightClimax",
            "lighting": "chamber-cold",
            "transitionIn": "dissolve",
            "state": {"phase": "before_blackout"},
            "actors": [
                actor("mayor", [-2.2, 0.95, -2.5], "point-left", "smug", "one-up", "grin-teeth", flipX=True),
                actor("minh", [2.2, 0, 0.4], "stand", "dot", "flat", "smirk"),
                actor("patrol1", [3.6, 0, 0.1], "point-left", "squint", "angry", "line", flipX=True),
                actor("patrol2", [0.9, 0, 0.9], "stand", "squint", "flat", "line"),
                actor("cit1", [-3.6, 0, 2.2], "stand", "wide", "worried", "o"),
                actor("cit2", [-1.6, 0, 2.6], "stand", "dot", "worried", "line"),
                actor("cit3", [0.2, 0, 3.2], "stand", "wide", "worried", "o"),
            ],
            "camera": {"move": "pushIn", "lens": 30, "from": [0.4, 4.2, 10.6], "to": [0.0, 3.6, 8.2], "lookFrom": [0.0, 2.4, -2.5], "lookTo": [-0.2, 2.2, -2.0]},
        },
        {
            "id": "s25_countdown_321",
            "t0": t_countdown_321,
            "set": "midnightClimax",
            "lighting": "chamber-alert",
            "state": {"phase": "before_blackout"},
            "actors": [
                actor("mayor", [-2.2, 0.95, -2.5], "shout-with-fist-up", "smug", "angry", "grin-teeth"),
                actor("minh", [2.2, 0, 0.4], "stand", "smug", "one-up", "smirk"),
            ],
            "camera": {"move": "pushIn", "lens": 46, "from": [1.8, 1.85, 3.6], "to": [2.1, 1.7, 2.6], "lookFrom": [2.2, 1.45, 0.4], "lookTo": [2.2, 1.50, 0.4]},
        },
        {
            "id": "s26_breaker_snap_0000",
            "t0": t_breaker_snap,
            "set": "sunTower",
            "lighting": "chamber-alert",
            "transitionIn": "flashCut",
            "flashColor": "#ffffff",
            "state": {"flipped": True},
            "actors": [],
            "camera": {"move": "snapZoom", "triggerAt": 0.05, "lensFrom": 28, "lensTo": 32, "from": [0.6, 2.1, 4.8], "to": [0.4, 2.7, 5.6], "lookFrom": [0.7, 2.1, -2.5], "lookTo": [0.3, 4.1, -5.5], "handheld": True, "handheldAmp": 0.055, "shakeDecay": 1.2},
        },
        {
            "id": "s27_blackout_crowd_1shadow",
            "t0": t_blackout_crowd,
            "set": "midnightClimax",
            "lighting": "canteen-spotlight",
            "transitionIn": "flashCut",
            "flashColor": "#101828",
            "state": {"phase": "blackout_reveal"},
            "actors": [
                actor("mayor", [-2.2, 0.95, -2.5], "startled-wake", "wide", "worried", "o", ["sweat-drop"]),
                actor("minh", [2.2, 0, 0.4], "point-left", "smug", "one-up", "smirk", flipX=True),
                actor("cit1", [-3.4, 0, 2.0], "lean-inspect", "wide", "raised", "o"),
                actor("cit2", [-1.2, 0, 2.4], "lean-inspect", "wide", "raised", "o"),
                actor("cit3", [0.8, 0, 2.6], "startled-wake", "wide", "raised", "o"),
                actor("patrol1", [3.4, 0, 0.4], "look-up-awe", "wide", "raised", "o"),
            ],
            "camera": {"move": "pushIn", "lens": 32, "from": [0.0, 5.2, 9.2], "to": [-0.5, 4.6, 7.2], "lookFrom": [-0.6, 0.8, 1.2], "lookTo": [-0.8, 0.7, 0.8]},
        },
        {
            "id": "s28_mayor_exposed_2shadows",
            "t0": t_mayor_exposed,
            "set": "midnightClimax",
            "lighting": "chamber-alert",
            "state": {"phase": "blackout_reveal"},
            "actors": [
                actor("mayor", [-2.2, 0.95, -2.5], "startled-wake", "wide", "worried", "open-shout", ["sweat-drop", "stress-lines"]),
                actor("cit1", [-3.8, 0, 1.2], "point-up", "wide", "angry", "open-shout"),
                actor("cit2", [-0.6, 0, 1.2], "point-left", "wide", "angry", "open-shout", flipX=True),
            ],
            "camera": {"move": "snapZoom", "triggerAt": 0.2, "lensFrom": 34, "lensTo": 44, "from": [-1.8, 4.4, 3.2], "to": [-2.0, 3.8, 1.8], "lookFrom": [-2.2, 1.25, -2.4], "lookTo": [-2.2, 1.15, -2.5], "handheld": True, "handheldAmp": 0.035},
        },
        {
            "id": "s29_lantern_shatter_return",
            "t0": t_lantern_shatter,
            "set": "midnightClimax",
            "lighting": "vault-gold",
            "transitionIn": "flashCut",
            "flashColor": "#8cf0ff",
            "state": {"phase": "lantern_shatter"},
            "actors": [
                actor("mayor", [-2.2, 0.95, -2.5], "startled-wake", "wide", "worried", "grimace", ["sweat-drop"]),
                actor("minh", [2.2, 0, 0.4], "look-up-awe", "happy", "raised", "grin-teeth"),
                actor("patrol1", [3.6, 0, 0.2], "look-up-awe", "wide", "raised", "o"),
            ],
            "camera": {"move": "revealPullback", "lens": 32, "from": [-0.5, 2.8, 5.2], "to": [0.4, 3.6, 7.6], "lookFrom": [-0.5, 1.8, -1.2], "lookTo": [0.8, 1.5, -0.4], "handheld": True, "handheldAmp": 0.04, "shakeDecay": 0.8},
        },
        {
            "id": "s30_spirits_free_whitezone",
            "t0": t_spirits_soar,
            "set": "midnightClimax",
            "lighting": "vault-gold",
            "state": {"phase": "lantern_shatter"},
            "actors": [
                actor("minh", [2.2, 0, 0.4], "look-up-awe", "happy", "raised", "smirk"),
                actor("cit1", [-2.8, 0, 2.0], "look-up-awe", "happy", "raised", "o"),
                actor("cit2", [-0.6, 0, 2.4], "look-up-awe", "happy", "raised", "o"),
            ],
            "camera": {"move": "pushIn", "lens": 32, "from": [0.4, 2.8, 7.6], "to": [1.8, 3.6, 6.6], "lookFrom": [4.5, 3.8, -1.5], "lookTo": [6.2, 4.4, -2.2]},
        },
        {
            "id": "s31_mayor_locked_spotlights",
            "t0": t_mayor_arrest,
            "set": "midnightClimax",
            "lighting": "canteen-spotlight",
            "state": {"phase": "finale"},
            "actors": [
                actor("mayor", [-2.2, 0.95, -2.5], "startled-wake", "wide", "worried", "grimace", ["sweat-drop", "stress-lines"]),
                actor("patrol1", [-0.2, 0, -1.6], "point-left", "squint", "angry", "open-shout", flipX=True),
                actor("patrol2", [-4.0, 0, -1.6], "point-up", "squint", "angry", "open-shout"),
            ],
            "camera": {"move": "pushIn", "lens": 38, "from": [-2.2, 2.4, 3.2], "to": [-2.2, 2.2, 2.0], "lookFrom": [-2.2, 1.9, -2.5], "lookTo": [-2.2, 2.0, -2.5]},
        },
        {
            "id": "s32_finale_minh_twin_shadows",
            "t0": t_final_quote,
            "set": "midnightClimax",
            "lighting": "vault-gold",
            "state": {"phase": "finale"},
            "actors": [
                actor("minh", [0.0, 0, 0.8], "hand-on-hip", "happy", "flat", "smirk"),
                actor("cit1", [-3.0, 0, -1.8], "stand", "happy", "flat", "smirk"),
                actor("cit2", [3.0, 0, -1.8], "stand", "happy", "flat", "smirk"),
            ],
            "camera": {"move": "revealPullback", "lens": 34, "from": [0.0, 2.2, 4.2], "to": [0.0, 3.6, 7.2], "lookFrom": [0.0, 1.35, 0.6], "lookTo": [0.0, 1.0, 0.4]},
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

    # Pure story-enhancing thriller stamps (ZERO quiz HUDs!)
    stamps = [
        {"text": "CÒN 12 TIẾNG", "t0": round(t_clock_12h + 0.1, 3), "t1": round(t_clock_12h + 1.6, 3), "cx": 540, "cy": 380, "rotDeg": -6},
        {"text": "BÓNG GIẢ!", "t0": round(t_fake_frozen + 0.15, 3), "t1": round(t_fake_frozen + 1.6, 3), "cx": 540, "cy": 380, "rotDeg": 8},
        {"text": "3 CÁI BÓNG?!", "t0": round(t_three_shadows + 0.1, 3), "t1": round(t_three_shadows + 1.7, 3), "cx": 540, "cy": 370, "rotDeg": -7},
        {"text": "00:00", "t0": round(t_breaker_snap, 3), "t1": round(t_breaker_snap + 1.4, 3), "cx": 540, "cy": 360, "rotDeg": 0},
        {"text": "LỘ NGUYÊN HÌNH!", "t0": round(t_mayor_exposed + 0.4, 3), "t1": round(t_mayor_exposed + 2.0, 3), "cx": 540, "cy": 380, "rotDeg": -6},
    ]

    def mid(sid):
        for s in shots:
            if s["id"] == sid:
                return round((s["t0"] + s["t1"]) * 0.5, 2)
        return 1.0

    # 16 hand-picked QA frames covering ALL 5 sets + every signature visual beat!
    qa_times = [
        mid("s01_twin_suns_sky"),          # 1. Twin Suns in sky + plaza
        mid("s02_dual_shadows_floor"),     # 2. Black + Cyan dual shadows on floor
        mid("s04_white_zone_wall"),        # 3. White Zone mist barrier
        mid("s06_missing_shadow_shock"),   # 4. Minh missing cyan shadow shock
        mid("s08_shadow_alley_enter"),     # 5. Shadow Market alley
        mid("s12_fake_shadow_frozen"),     # 6. Frozen painted shadow + BÓNG GIẢ!
        mid("s14_town_hall_peek"),         # 7. Town Hall marble pillar peek
        mid("s16_three_shadows_reveal"),   # 8. Mayor's 3 SHADOWS on marble!
        mid("s18_shadow_lantern_closeup"), # 9. Glowing Glass Shadow Lantern
        mid("s22_artificial_blue_sun"),    # 10. Caged Artificial Blue Sun up close
        mid("s23_wire_timer_breaker"),     # 11. Minh wiring 00:00 breaker switch
        mid("s24_2359_plaza_trial"),       # 12. 23:59 Midnight Plaza trial
        round(t_breaker_snap + 0.5, 2),    # 13. 00:00 Breaker snap & dark Blue Sun
        mid("s28_mayor_exposed_2shadows"), # 14. Mayor exposed with 2 shadows!
        round(t_lantern_shatter + 0.9, 2), # 15. Shattered lantern & soaring blue spirits
        round(dur - 1.5, 2),               # 16. Finale Minh twin shadows restored
    ]

    film = {
        "slug": "thi-tran-hai-mat-troi",
        "title": "Thị trấn Hai Mặt Trời — Kẻ đánh cắp cái bóng thứ hai",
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

    # ---- THRILLER PROCEDURAL SFX & UNDERSCORE MIX ----
    sfx_events = [
        {"at": 0.15, "sfx": "whoosh", "gain": 0.55},
        {"at": round(t_cruel_law, 3), "sfx": "boom", "gain": 0.72},
        {"at": round(t_shadow_gone, 3), "sfx": "boom", "gain": 0.88},
        {"at": round(t_clock_12h, 3), "sfx": "metal", "gain": 0.80},
        {"at": round(t_alley_enter, 3), "sfx": "whoosh", "gain": 0.60},
        {"at": round(t_spotlight_hit, 3), "sfx": "slam", "gain": 0.82},
        {"at": round(t_fake_frozen, 3), "sfx": "buzzer", "gain": 0.85},
        {"at": round(t_fake_frozen + 0.5, 3), "sfx": "quiz_beep_urgent", "gain": 0.72},
        {"at": round(t_alley_chase, 3), "sfx": "whoosh", "gain": 0.78},
        {"at": round(t_three_shadows, 3), "sfx": "boom", "gain": 0.96},
        {"at": round(t_lantern_secret, 3), "sfx": "glint", "gain": 0.75},
        {"at": round(t_arti_sun, 3), "sfx": "boom", "gain": 0.88},
        {"at": round(t_wire_timer + 0.3, 3), "sfx": "metal", "gain": 0.70},
        {"at": round(t_countdown_321, 3), "sfx": "tick_low", "gain": 0.85},
        {"at": round(t_countdown_321 + 0.6, 3), "sfx": "tick_low", "gain": 0.90},
        {"at": round(t_countdown_321 + 1.2, 3), "sfx": "tick_low", "gain": 0.95},
        # 00:00 BREAKER SNAP & BLUE SUN BLACKOUT!
        {"at": round(t_breaker_snap, 3), "sfx": "slam", "gain": 1.00},
        {"at": round(t_breaker_snap + 0.1, 3), "sfx": "boom", "gain": 0.95},
        {"at": round(t_mayor_exposed, 3), "sfx": "boom", "gain": 0.92},
        {"at": round(t_lantern_shatter, 3), "sfx": "metal", "gain": 0.95},
        {"at": round(t_lantern_shatter + 0.2, 3), "sfx": "glint", "gain": 0.90},
        {"at": round(t_spirits_soar, 3), "sfx": "glint", "gain": 0.88},
        {"at": round(t_mayor_arrest, 3), "sfx": "slam", "gain": 0.80},
        {"at": round(t_final_quote, 3), "sfx": "fanfare", "gain": 0.75},
    ]

    sfx_doc = {
        "duration": round(dur, 3),
        "music_style": "thriller",
        "quizzes": [],
        "shot_starts": [s["t0"] for s in shots[1:]],
        "silence_ranges": [
            [round(t_countdown_321 + 0.2, 3), round(t_breaker_snap + 0.6, 3)],
            [round(t_final_quote - 0.5, 3), round(t_final_quote + 0.4, 3)],
        ],
        "lift_ranges": [
            [round(t_lantern_shatter, 3), round(dur, 3)],
        ],
        "events": sfx_events,
    }
    SFX_PATH.write_text(json.dumps(sfx_doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {SFX_PATH.name}: {len(sfx_events)} thriller SFX cues, 0 quizzes")


if __name__ == "__main__":
    main()
