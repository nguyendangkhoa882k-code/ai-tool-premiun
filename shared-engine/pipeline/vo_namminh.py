"""
Reusable Microsoft Edge TTS (vi-VN-NamMinhNeural) chunked VO generator + shared caption helpers.
Reads <episode_dir>/script_vo.json -> outputs <episode_dir>/audio/vo.wav & word_timings.json.
Every 2-sentence chunk is cached in audio/_cache/ so retries or edits never re-fetch unchanged text.
"""
import asyncio, hashlib, json, os, re, subprocess, sys
import edge_tts

DEFAULT_VOICE = "vi-VN-NamMinhNeural"
DEFAULT_RATE = "+6%"
MAX_ATEMPO = 1.08

def ffprobe_dur(path):
    res = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", path],
        capture_output=True, text=True, check=True
    )
    return float(res.stdout.strip())

def norm_word(w):
    return re.sub(r"[^\wÀ-ỹ]", "", w.lower())

def find_phrase_t0(words, part_idx, phrase, start_after=0.0):
    """Locate exact start timestamp of a Vietnamese phrase inside a part."""
    target = [norm_word(x) for x in phrase.split() if norm_word(x)]
    pwords = [w for w in words if w["part"] == part_idx and w["t0"] >= start_after - 0.05]
    n = len(target)
    for i in range(len(pwords) - n + 1):
        if all(norm_word(pwords[i + k]["w"]) == target[k] for k in range(n)):
            return pwords[i]["t0"]
    for w in pwords:
        if norm_word(w["w"]) == target[0]:
            return w["t0"]
    raise RuntimeError(f"Phrase not found in part {part_idx}: {phrase}")

def group_captions(words, emphasis_keywords=None, max_chars=15):
    """Group WordBoundary tokens into crisp 1-3 word mobile-readable captions."""
    emph_list = [k.lower() for k in (emphasis_keywords or [])]
    captions = []
    i, n = 0, len(words)
    while i < n:
        chunk = [words[i]]
        j = i + 1
        while j < n and len(chunk) < 3:
            if words[j]["part"] != chunk[-1]["part"]:
                break
            if words[j]["t0"] - chunk[-1]["t1"] > 0.26:
                break
            cand = " ".join(x["w"] for x in chunk) + " " + words[j]["w"]
            if len(cand) > max_chars:
                break
            chunk.append(words[j])
            j += 1
        text = " ".join(x["w"] for x in chunk)
        t0, t1 = chunk[0]["t0"], chunk[-1]["t1"]
        if j < n and words[j]["part"] == chunk[-1]["part"]:
            gap = words[j]["t0"] - t1
            t1 = round(words[j]["t0"], 3) if 0 < gap < 0.22 else round(t1 + 0.12, 3)
        else:
            t1 = round(t1 + 0.15, 3)
        cap = {"w": text, "t0": round(t0, 3), "t1": round(t1, 3)}
        low = text.lower()
        if any(k in low for k in emph_list):
            cap["emphasis"] = True
        captions.append(cap)
        i = j
    return captions

async def _fetch_chunk(tag, text, voice, rate, cache_dir):
    h = hashlib.sha1(f"{voice}|{rate}|{text}".encode("utf-8")).hexdigest()[:10]
    wav_p = os.path.join(cache_dir, f"{tag}_{h}.wav")
    meta_p = os.path.join(cache_dir, f"{tag}_{h}.json")
    if os.path.exists(wav_p) and os.path.exists(meta_p) and os.path.getsize(wav_p) > 2000:
        with open(meta_p, "r", encoding="utf-8") as mf:
            c = json.load(mf)
        return wav_p, c["dur"], c["words"]

    mp3_p = os.path.join(cache_dir, f"{tag}_{h}.mp3")
    last_err = None
    for attempt in range(25):
        try:
            comm = edge_tts.Communicate(
                text, voice, rate=rate, boundary="WordBoundary",
                connect_timeout=15, receive_timeout=30
            )
            words, audio_bytes = [], 0
            with open(mp3_p, "wb") as f:
                async for ch in comm.stream():
                    if ch["type"] == "audio":
                        f.write(ch["data"])
                        audio_bytes += len(ch["data"])
                    elif ch["type"] == "WordBoundary":
                        t0 = ch["offset"] / 1e7
                        dur = ch["duration"] / 1e7
                        words.append({"w": ch["text"], "t0": round(t0, 3), "t1": round(t0 + dur, 3)})
            if audio_bytes == 0:
                raise RuntimeError("Empty audio bytes")
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", mp3_p, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", wav_p],
                check=True
            )
            os.remove(mp3_p)
            dur = ffprobe_dur(wav_p)
            with open(meta_p, "w", encoding="utf-8") as mf:
                json.dump({"dur": round(dur, 3), "words": words}, mf, ensure_ascii=False)
            print(f"  [{tag}] OK attempt {attempt+1} ({dur:.2f}s, {len(words)}w)", flush=True)
            return wav_p, dur, words
        except Exception as e:
            last_err = e
            wait_s = 2.0 + min(6.0, attempt * 0.8)
            print(f"  [{tag}] retry {attempt+1}/25 in {wait_s:.1f}s ({type(e).__name__})", flush=True)
            await asyncio.sleep(wait_s)
    raise RuntimeError(f"TTS failed {tag}: {last_err}")

async def generate_episode_vo(episode_dir):
    spec_path = os.path.join(episode_dir, "script_vo.json")
    with open(spec_path, "r", encoding="utf-8") as f:
        spec = json.load(f)

    voice = spec.get("voice", DEFAULT_VOICE)
    rate = spec.get("rate", DEFAULT_RATE)
    pause_sec = float(spec.get("pause_sec", 5.0))
    max_duration = spec.get("max_duration", None)
    parts = spec["parts"]

    audio_dir = os.path.join(episode_dir, "audio")
    cache_dir = os.path.join(audio_dir, "_cache")
    os.makedirs(cache_dir, exist_ok=True)

    part_results = []
    for p_idx, item in enumerate(parts):
        chunks = item if isinstance(item, list) else [item]
        sub_wavs, merged_words, t_off = [], [], 0.0
        for c_idx, txt in enumerate(chunks):
            wp, dur, words = await _fetch_chunk(f"p{p_idx}_c{c_idx}", txt, voice, rate, cache_dir)
            for w in words:
                merged_words.append({"w": w["w"], "t0": round(t_off + w["t0"], 3), "t1": round(t_off + w["t1"], 3)})
            sub_wavs.append(wp)
            t_off += dur

        part_wav = os.path.join(cache_dir, f"part_{p_idx}.wav")
        lt = os.path.join(cache_dir, f"part_{p_idx}.txt")
        with open(lt, "w", encoding="utf-8") as lf:
            for p in sub_wavs:
                lf.write(f"file '{os.path.abspath(p).replace(os.sep, '/')}'\n")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lt, "-c:a", "pcm_s16le", part_wav], check=True)
        part_results.append((part_wav, ffprobe_dur(part_wav), merged_words))

    n_pauses = max(0, len(parts) - 1) if pause_sec > 0 else 0
    raw_spoken = sum(d for _, d, _ in part_results)
    raw_total = raw_spoken + n_pauses * pause_sec
    tempo = 1.0
    max_tempo = float(spec.get("max_tempo", MAX_ATEMPO))
    if max_duration and raw_total > float(max_duration):
        target_spoken = max(10.0, float(max_duration) - n_pauses * pause_sec)
        raw_tempo = raw_spoken / target_spoken
        tempo = min(raw_tempo, max_tempo)
        if raw_tempo > max_tempo:
            print(f"[warn] Script ({raw_total:.1f}s) exceeds max_duration ({max_duration}s); capping atempo at {max_tempo:.2f}x (needed {raw_tempo:.2f}x) to keep voice natural!", flush=True)
        else:
            print(f"Applying gentle tempo={tempo:.4f} ({raw_total:.1f}s -> {max_duration}s)", flush=True)

    sil_wav = os.path.join(cache_dir, f"silence_{pause_sec}.wav")
    if n_pauses > 0:
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", str(pause_sec), "-c:a", "pcm_s16le", sil_wav],
            check=True
        )

    all_words, quizzes, part_meta, concat_inputs = [], [], [], []
    cur_t = 0.0
    for i, (wp, dur, words) in enumerate(part_results):
        use_wp, use_dur = wp, dur
        if abs(tempo - 1.0) > 0.01:
            use_wp = os.path.join(cache_dir, f"part_{i}_tempo.wav")
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", wp, "-af", f"atempo={tempo:.5f},aresample=48000", "-ac", "1", "-c:a", "pcm_s16le", use_wp],
                check=True
            )
            use_dur = ffprobe_dur(use_wp)
        scale = use_dur / max(dur, 0.001)
        part_meta.append({"part": i, "t0": round(cur_t, 3), "t1": round(cur_t + use_dur, 3), "dur": round(use_dur, 3)})
        for w in words:
            all_words.append({"w": w["w"], "t0": round(cur_t + w["t0"] * scale, 3), "t1": round(cur_t + w["t1"] * scale, 3), "part": i})
        concat_inputs.append(use_wp)
        cur_t += use_dur
        if i < len(parts) - 1 and pause_sec > 0:
            quizzes.append({"id": f"quiz{i+1}", "t0": round(cur_t, 3), "t1": round(cur_t + pause_sec, 3)})
            concat_inputs.append(sil_wav)
            cur_t += pause_sec

    list_txt = os.path.join(cache_dir, "concat_all.txt")
    with open(list_txt, "w", encoding="utf-8") as lf:
        for p in concat_inputs:
            lf.write(f"file '{os.path.abspath(p).replace(os.sep, '/')}'\n")

    vo_wav = os.path.join(audio_dir, "vo.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list_txt, "-c:a", "pcm_s16le", vo_wav], check=True)

    total_dur = ffprobe_dur(vo_wav)
    out_json = os.path.join(audio_dir, "word_timings.json")
    with open(out_json, "w", encoding="utf-8") as jf:
        json.dump({
            "voice": voice, "rate": rate, "tempo": round(tempo, 4),
            "total_duration": round(total_dur, 3),
            "parts": part_meta, "quizzes": quizzes, "words": all_words,
        }, jf, ensure_ascii=False, indent=2)
    print(f"VO Ready ({voice}): {total_dur:.2f}s | {len(all_words)} words -> {vo_wav}", flush=True)

if __name__ == "__main__":
    asyncio.run(generate_episode_vo(sys.argv[1]))
