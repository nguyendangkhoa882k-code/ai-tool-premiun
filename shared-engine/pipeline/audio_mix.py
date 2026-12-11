"""
Reusable procedural SFX + Thriller/Curious underscore mixer -> single -14 LUFS audio/mix.wav.
Reads <episode_dir>/audio/sfx_events.json + <episode_dir>/audio/vo.wav.
"""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, filtfilt

SR = 48000

def env_ad(n, attack_s, decay_pow=2.5):
    a_n = max(1, int(attack_s * SR))
    env = np.ones(n, dtype=np.float64)
    if a_n < n:
        env[:a_n] = np.linspace(0, 1, a_n)
        env[a_n:] = np.linspace(1, 0, n - a_n) ** decay_pow
    return env

def add_clip(buf, start_s, sig, gain=1.0):
    i0 = int(start_s * SR)
    i1 = min(len(buf), i0 + len(sig))
    if i0 < len(buf) and i1 > i0:
        buf[i0:i1] += sig[:i1 - i0] * gain

def synth_sfx(kind, rng):
    if kind == "boom":
        n = int(SR * 1.10); t = np.linspace(0, 1.10, n, endpoint=False)
        ph = 2 * np.pi * np.cumsum(34 + 84 * np.exp(-t * 6.5)) / SR
        return (np.sin(ph) * 0.85 + np.sin(ph * 2) * 0.18 * np.exp(-t * 8)) * env_ad(n, 0.008, 2.3)
    if kind == "whoosh":
        n = int(SR * 0.22); noise = rng.standard_normal(n)
        b, a = butter(3, [220 / (SR / 2), 1650 / (SR / 2)], btype='band')
        f = filtfilt(b, a, noise)
        return f / (np.max(np.abs(f)) + 1e-9) * (np.sin(np.pi * np.linspace(0, 1, n)) ** 1.35)
    if kind in ("tick", "tick_low"):
        n = int(SR * 0.055); t = np.linspace(0, 0.055, n, endpoint=False)
        f = 2400.0 if kind == "tick" else 1850.0
        s = (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.62 * t)) * np.exp(-t * 78)
        return s / (np.max(np.abs(s)) + 1e-9)
    if kind in ("quiz_beep", "quiz_beep_urgent"):
        n = int(SR * 0.14); t = np.linspace(0, 0.14, n, endpoint=False)
        f = 1320.0 if kind == "quiz_beep_urgent" else 880.0
        return (np.sin(2 * np.pi * f * t) * 0.78 + np.sin(2 * np.pi * f * 2 * t) * 0.22) * env_ad(n, 0.005, 3.0)
    if kind == "buzzer":
        n = int(SR * 0.55); t = np.linspace(0, 0.55, n, endpoint=False)
        return np.tanh(3.2 * (np.sin(2 * np.pi * 115 * t) + 0.65 * np.sin(2 * np.pi * 121 * t) + 0.4 * np.sin(2 * np.pi * 232 * t))) * env_ad(n, 0.008, 1.8) * 0.8
    if kind == "slam":
        n = int(SR * 0.65); t = np.linspace(0, 0.65, n, endpoint=False)
        sub = np.sin(2 * np.pi * np.cumsum(140 * np.exp(-t * 11) + 38) / SR) * np.exp(-t * 6)
        metal = (np.sin(2 * np.pi * 420 * t) + 0.5 * np.sin(2 * np.pi * 760 * t)) * np.exp(-t * 14) * 0.45
        s = sub * 0.95 + metal + rng.standard_normal(n) * np.exp(-t * 28) * 0.65
        return s / (np.max(np.abs(s)) + 1e-9)
    if kind == "intercom":
        n = int(SR * 0.40); t = np.linspace(0, 0.40, n, endpoint=False)
        b, a = butter(3, [900 / (SR / 2), 4200 / (SR / 2)], btype='band')
        st = filtfilt(b, a, rng.standard_normal(n)) * env_ad(n, 0.01, 2.8)
        s = st / (np.max(np.abs(st)) + 1e-9) * 0.55 + np.sin(2 * np.pi * 1120 * t) * (t < 0.14) * np.exp(-t * 14) * 0.65
        return s / (np.max(np.abs(s)) + 1e-9)
    if kind == "metal":
        n = int(SR * 0.28); t = np.linspace(0, 0.28, n, endpoint=False)
        s = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (12 + i * 4)) for i, f in enumerate([310, 560, 880, 1420])) * 0.45 + rng.standard_normal(n) * np.exp(-t * 45) * 0.55
        return s / (np.max(np.abs(s)) + 1e-9)
    if kind == "glint":
        n = int(SR * 1.05); t = np.linspace(0, 1.05, n, endpoint=False)
        return (np.sin(2 * np.pi * 1174.66 * t) * 0.45 + np.sin(2 * np.pi * 1567.98 * t) * 0.35 * np.exp(-t * 2.2) + np.sin(2 * np.pi * 2349.32 * t) * 0.22 * np.exp(-t * 4.2)) * env_ad(n, 0.015, 2.0)
    if kind == "scratch":
        n = int(SR * 0.28); t = np.linspace(0, 0.28, n, endpoint=False)
        return np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(1600 * np.exp(-t * 14) + 180) / SR)) * env_ad(n, 0.006, 2.2) * 0.75
    if kind == "fanfare":
        n = int(SR * 3.2); t = np.linspace(0, 3.2, n, endpoint=False)
        s = sum(np.sin(2 * np.pi * f * t) / (1 + i * 0.25) for i, f in enumerate([293.66, 369.99, 440.0, 554.37, 659.25, 880.0]))
        s *= env_ad(n, 0.14, 1.45)
        return s / (np.max(np.abs(s)) + 1e-9) * 0.78
    if kind == "pop":
        n = int(SR * 0.14); t = np.linspace(0, 0.14, n, endpoint=False)
        ph = 2 * np.pi * np.cumsum(520 * (1 + 0.45 * np.exp(-t * 28))) / SR
        return (np.sin(ph) * 0.75 + np.sin(ph * 2) * 0.25) * env_ad(n, 0.004, 3.2)
    return synth_sfx("whoosh", rng)

def make_underscore(dur, style="thriller", silence_ranges=None, lift_ranges=None):
    N = int(SR * dur)
    buf = np.zeros(N, dtype=np.float64)
    silence_ranges = silence_ranges or []
    lift_ranges = lift_ranges or []

    if style == "curious":
        cycle = [
            [261.63, 392.00, 329.63, 392.00, 293.66, 440.00, 349.23, 440.00],
            [220.00, 329.63, 261.63, 329.63, 196.00, 293.66, 246.94, 293.66],
        ]
        drone_hz = 130.81
    else:
        cycle = [
            [146.83, 220.00, 261.63, 293.66, 349.23, 293.66, 220.00, 174.61],
            [146.83, 220.00, 261.63, 293.66, 349.23, 293.66, 220.00, 174.61],
            [116.54, 174.61, 220.00, 233.08, 293.66, 233.08, 174.61, 146.83],
            [110.00, 164.81, 220.00, 277.18, 329.63, 277.18, 220.00, 164.81],
        ]
        drone_hz = 73.42

    t_cur, step = 0.0, 0
    while t_cur < dur - 0.4:
        in_sil = any(a <= t_cur < b for a, b in silence_ranges)
        if not in_sil:
            bar = cycle[(step // 8) % len(cycle)]
            freq = bar[step % 8] * (2.0 if any(a <= t_cur < b for a, b in lift_ranges) else 1.0)
            n = int(SR * 0.34); t = np.linspace(0, 0.34, n, endpoint=False)
            pluck = (np.sin(2 * np.pi * freq * t) * 0.72 + np.sin(2 * np.pi * freq * 2 * t) * 0.22 * np.exp(-t * 12) + np.sin(2 * np.pi * freq * 0.5 * t) * 0.15) * env_ad(n, 0.006, 3.4)
            add_clip(buf, t_cur, pluck, 0.22 if step % 8 == 0 else 0.16)
        t_cur += 0.25
        step += 1

    t_all = np.linspace(0, dur, N, endpoint=False)
    drone = np.sin(2 * np.pi * drone_hz * t_all) * 0.20
    mask = np.ones(N, dtype=np.float64)
    for a, b in silence_ranges:
        mask[max(0, int(a * SR)):min(N, int(b * SR))] = 0.06
    buf += drone * mask * np.minimum(1.0, t_all / 0.8) * np.minimum(1.0, (dur - t_all) / 0.5)
    buf /= (np.max(np.abs(buf)) + 1e-9)
    return buf * 0.46

def mix_episode_audio(episode_dir):
    audio_dir = os.path.join(episode_dir, "audio")
    cache_dir = os.path.join(audio_dir, "_cache")
    os.makedirs(cache_dir, exist_ok=True)

    spec_p = os.path.join(audio_dir, "sfx_events.json")
    with open(spec_p, "r", encoding="utf-8") as f:
        spec = json.load(f)

    dur = float(spec["duration"])
    N = int(SR * dur)
    rng = np.random.default_rng(int(spec.get("seed", 2026)))
    sfx = np.zeros(N, dtype=np.float64)

    # Optional automatic background clock ticks
    if spec.get("clock_ticks", True):
        loud_ranges = spec.get("loud_tick_ranges", [])
        for sec in range(1, int(dur) - 1):
            loud = any(a <= sec < b for a, b in loud_ranges)
            add_clip(sfx, float(sec), synth_sfx("tick" if sec % 2 == 0 else "tick_low", rng), 0.36 if loud else 0.14)

    # Automatic 5-second interactive quiz countdown beeps
    for q in spec.get("quizzes", []):
        qt0, qt1 = q[0], q[1]
        for s in range(int(round(qt1 - qt0))):
            urgent = s >= int(round(qt1 - qt0)) - 2
            add_clip(sfx, qt0 + s, synth_sfx("quiz_beep_urgent" if urgent else "quiz_beep", rng), 0.52 if urgent else 0.38)
        add_clip(sfx, qt1 - 0.04, synth_sfx("whoosh", rng), 0.45)

    # Subtle cut whooshes on shot starts
    for st in spec.get("shot_starts", [])[1:]:
        add_clip(sfx, max(0.0, st - 0.04), synth_sfx("whoosh", rng), 0.22)

    # Explicit story SFX events: [{"at": 12.4, "sfx": "slam", "gain": 0.9}, ...]
    for ev in spec.get("events", []):
        add_clip(sfx, float(ev["at"]), synth_sfx(ev["sfx"], rng), float(ev.get("gain", 0.65)))

    sfx = np.clip(sfx, -0.95, 0.95)
    sfx_wav = os.path.join(cache_dir, "sfx.wav")
    mus_wav = os.path.join(cache_dir, "music.wav")
    vo_wav = os.path.join(audio_dir, "vo.wav")
    mix_wav = os.path.join(audio_dir, "mix.wav")

    wavfile.write(sfx_wav, SR, (sfx * 32767).astype(np.int16))
    mus = make_underscore(dur, spec.get("music_style", "thriller"), spec.get("silence_ranges"), spec.get("lift_ranges"))
    wavfile.write(mus_wav, SR, (mus * 32767).astype(np.int16))

    fc = (
        f"[0:a]aresample=48000,apad=whole_dur={dur},atrim=0:{dur},asplit=2[vo_main][vo_sc];"
        "[2:a]volume=0.25[mus_low];"
        "[mus_low][vo_sc]sidechaincompress=threshold=0.035:ratio=3.8:attack=20:release=240:makeup=1[mus_duck];"
        "[1:a]volume=0.44[sfx_bal];"
        "[vo_main][sfx_bal][mus_duck]amix=inputs=3:duration=first:normalize=0,"
        f"loudnorm=I=-14:TP=-1.5:LRA=9,atrim=0:{dur},afade=t=out:st={max(0, dur - 0.22)}:d=0.22[out]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", vo_wav, "-i", sfx_wav, "-i", mus_wav,
        "-filter_complex", fc, "-map", "[out]",
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", mix_wav
    ], check=True)
    print(f"Audio Mix Ready ({dur:.2f}s, -14 LUFS): {mix_wav}", flush=True)

if __name__ == "__main__":
    mix_episode_audio(sys.argv[1])
