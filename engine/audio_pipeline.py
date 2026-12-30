import argparse
import json
import platform
import re
import shutil
import subprocess
import sys
import wave
from pathlib import Path
import numpy as np

AUDIO_EXTS = {".m4a", ".mp3", ".wav", ".flac", ".ogg", ".aac", ".opus", ".wma", ".webm", ".mp4"}
SR = 48000


def natural_key(p: Path):
    return [int(c) if c.isdigit() else c.lower() for c in re.split(r"(\d+)", p.name)]


def find_voice_files(input_dir: Path):
    files = []
    for p in input_dir.iterdir():
        if p.is_file() and p.suffix.lower() in AUDIO_EXTS:
            if p.stem.lower().startswith("bgm"):
                continue
            files.append(p)
    return sorted(files, key=natural_key)


def find_bgm_file(input_dir: Path, explicit: str | None = None):
    if explicit:
        ep = Path(explicit)
        if ep.exists():
            return ep
        rel = input_dir / explicit
        if rel.exists():
            return rel
    for p in input_dir.iterdir():
        if p.is_file() and p.suffix.lower() in AUDIO_EXTS and p.stem.lower().startswith("bgm"):
            return p
    return None


def probe_duration(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(path),
    ], text=True).strip()
    return float(out)


def decode_mono_float32(audio_path: Path, sr: int = 16000) -> np.ndarray:
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(audio_path),
        "-ac", "1", "-ar", str(sr), "-f", "f32le", "pipe:1",
    ])
    return np.frombuffer(raw, dtype=np.float32)


def concat_voice_chunks(voice_files: list[Path], out_wav: Path, chunk_gap: float = 0.15, chapter_gap: float = 0.75):
    chunks_meta = []
    if len(voice_files) == 1:
        subprocess.run([
            "ffmpeg", "-y", "-v", "warning",
            "-i", str(voice_files[0]),
            "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
            str(out_wav),
        ], check=True)
        dur = probe_duration(out_wav)
        chunks_meta.append({"file": voice_files[0].name, "start": 0.0, "end": round(dur, 3)})
        return dur, chunks_meta

    # Sample-accurate multi-chunk concatenation with musical breathing room before chapter-named chunks
    inputs = []
    filter_parts = []
    offset = 0.0
    for i, vf in enumerate(voice_files):
        d = probe_duration(vf)
        inputs.extend(["-i", str(vf)])
        chunks_meta.append({"file": vf.name, "start": round(offset, 3), "end": round(offset + d, 3)})
        gap = 0.0
        if i < len(voice_files) - 1:
            next_name = voice_files[i + 1].name.lower()
            is_ch = ("chapter" in next_name) or ("_ch" in next_name) or ("ch_" in next_name)
            gap = chapter_gap if is_ch else chunk_gap
        if gap > 0:
            pad_samples = int(round(gap * SR))
            filter_parts.append(f"[{i}:a]aresample={SR},aformat=channel_layouts=stereo,apad=pad_len={pad_samples}[a{i}]")
            offset += d + gap
        else:
            filter_parts.append(f"[{i}:a]aresample={SR},aformat=channel_layouts=stereo[a{i}]")
            offset += d

    concat_in = "".join(f"[a{i}]" for i in range(len(voice_files)))
    fc = ";".join(filter_parts) + f";{concat_in}concat=n={len(voice_files)}:v=0:a=1[out]"
    subprocess.run([
        "ffmpeg", "-y", "-v", "warning",
        *inputs,
        "-filter_complex", fc,
        "-map", "[out]",
        "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
        str(out_wav),
    ], check=True)
    return probe_duration(out_wav), chunks_meta


def parse_srt_time(ts: str) -> float:
    ts = ts.strip().replace(",", ".")
    parts = ts.split(":")
    if len(parts) == 3:
        h, m, s = parts
        return int(h) * 3600 + int(m) * 60 + float(s)
    if len(parts) == 2:
        m, s = parts
        return int(m) * 60 + float(s)
    return float(parts[0])


def parse_timed_subtitles(path: Path):
    text = path.read_text(encoding="utf-8", errors="replace")
    blocks = re.split(r"\r?\n\r?\n+", text.strip())
    segments = []
    words = []
    idx = 0
    for blk in blocks:
        lines = [l.strip() for l in blk.splitlines() if l.strip()]
        time_line = next((l for l in lines if "-->" in l), None)
        if not time_line:
            continue
        t_start, t_end = [parse_srt_time(x.split()[0]) for x in time_line.split("-->")]
        content_lines = [l for l in lines if "-->" not in l and not l.isdigit() and not l.startswith("WEBVTT")]
        seg_text = " ".join(content_lines).strip()
        if not seg_text:
            continue
        idx += 1
        tokens = seg_text.split()
        dur = max(0.05, t_end - t_start)
        seg_words = []
        for wi, tok in enumerate(tokens):
            ws = round(t_start + (wi / len(tokens)) * dur, 3)
            we = round(t_start + ((wi + 1) / len(tokens)) * dur, 3)
            wd = {"word": tok, "start": ws, "end": we, "prob": 1.0}
            seg_words.append(wd)
            words.append(wd)
        segments.append({
            "id": idx, "start": round(t_start, 3), "end": round(t_end, 3),
            "text": seg_text, "words": seg_words,
        })
    return segments, words


def format_srt_time(seconds: float) -> str:
    ms = int(round(max(0.0, seconds) * 1000))
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


MLX_WHISPER_REPOS = {
    "tiny": "mlx-community/whisper-tiny-mlx",
    "base": "mlx-community/whisper-base-mlx",
    "small": "mlx-community/whisper-small-mlx",
    "medium": "mlx-community/whisper-medium-mlx",
    "large-v3": "mlx-community/whisper-large-v3-mlx",
    "large-v3-turbo": "mlx-community/whisper-large-v3-turbo",
    "turbo": "mlx-community/whisper-large-v3-turbo",
}


def _has_mlx_whisper() -> bool:
    if sys.platform != "darwin" or platform.machine() != "arm64":
        return False
    import importlib.util
    return importlib.util.find_spec("mlx_whisper") is not None


def resolve_whisper_device(requested: str = "auto") -> tuple[str, str, str]:
    """Cross-platform Whisper accelerator detection:
    NVIDIA CUDA (faster-whisper float16) -> Apple Silicon Metal GPU (mlx-whisper float16) -> CPU (faster-whisper int8).
    Returns (backend, device, compute_type).
    """
    req = (requested or "auto").lower()
    if req == "cuda":
        return "faster-whisper", "cuda", "float16"
    if req in ("mlx", "mps"):
        if _has_mlx_whisper():
            return "mlx-whisper", "mlx", "float16"
        print(
            "[whisper] mlx-whisper not installed (pip install -r requirements.txt on Apple Silicon); "
            "using faster-whisper on cpu (int8).",
            flush=True,
        )
        return "faster-whisper", "cpu", "int8"
    if req == "cpu":
        return "faster-whisper", "cpu", "int8"

    # Auto mode: 1) NVIDIA CUDA (Windows/Linux), 2) Apple Silicon MLX Metal GPU (macOS arm64), 3) CPU int8 everywhere
    try:
        import ctranslate2
        if ctranslate2.get_cuda_device_count() > 0:
            return "faster-whisper", "cuda", "float16"
    except Exception:
        pass

    if _has_mlx_whisper():
        return "mlx-whisper", "mlx", "float16"

    return "faster-whisper", "cpu", "int8"


def _load_whisper_model(model_size: str, device: str, compute_type: str):
    from faster_whisper import WhisperModel
    try:
        return WhisperModel(model_size, device=device, compute_type=compute_type, local_files_only=True)
    except Exception:
        return WhisperModel(model_size, device=device, compute_type=compute_type)


def _active_audio_ratio(s_arr: np.ndarray, t0: float, t1: float) -> float:
    i0 = max(0, int(t0 * 16000))
    i1 = min(len(s_arr), int(t1 * 16000))
    if i1 - i0 < 1600:
        return 0.0
    sl = s_arr[i0:i1]
    hop = 533  # ~30fps
    frames = [float(np.sqrt(np.mean(sl[k:k + hop] ** 2))) for k in range(0, len(sl) - hop + 1, hop)]
    if not frames:
        return 0.0
    peak_ref = max(float(np.sqrt(np.mean(s_arr ** 2))) * 3.0, 0.05)
    return sum(1 for v in frames if (v / peak_ref) >= 0.08) / len(frames)


def _heal_active_gaps(samples: np.ndarray, segments: list[dict], words: list[dict], total_sec: float, retry_fn):
    """Self-heal any >=5.0s silent Whisper drop or >=3.5s stretched-word anomaly where vocal RMS is clearly active."""
    gaps = []
    cursor = 0.0
    for s in segments:
        if s["start"] - cursor >= 5.0 and _active_audio_ratio(samples, cursor, s["start"]) >= 0.25:
            gaps.append((cursor, s["start"]))
        seg_words = s.get("words") or []
        for wi, wd in enumerate(seg_words):
            w_span = float(wd["end"]) - float(wd["start"])
            if w_span >= 3.5:
                g0 = round(float(wd["start"]) + 0.45, 3)
                g1 = round(float(s["end"]), 3) if wi >= len(seg_words) - 2 else round(float(wd["end"]), 3)
                if g1 - g0 >= 3.0 and _active_audio_ratio(samples, g0, g1) >= 0.22:
                    wd["end"] = g0
                    if wi >= len(seg_words) - 2:
                        s["words"] = seg_words[:wi + 1]
                        s["end"] = g0
                        s["text"] = " ".join(w["word"] for w in s["words"]).strip()
                    gaps.append((g0, g1))
                    break
        cursor = max(cursor, s["end"])
    if total_sec - cursor >= 5.0 and _active_audio_ratio(samples, cursor, total_sec) >= 0.25:
        gaps.append((cursor, total_sec))

    if not gaps:
        return

    # Sort and merge overlapping/adjacent gap windows so Whisper never retries the same clip twice!
    gaps.sort(key=lambda g: g[0])
    merged_gaps = []
    for g0, g1 in gaps:
        if merged_gaps and g0 <= merged_gaps[-1][1] + 0.15:
            merged_gaps[-1] = (merged_gaps[-1][0], max(merged_gaps[-1][1], g1))
        else:
            merged_gaps.append((g0, g1))
    gaps = merged_gaps

    recovered = 0
    for g0, g1 in gaps:
        pad0 = max(0.0, g0 - 0.15)
        pad1 = min(total_sec, g1 + 0.15)
        clip = samples[int(pad0 * 16000):int(pad1 * 16000)]
        if len(clip) < 8000:
            continue
        print(f"[whisper] Auto-retrying active-audio gap [{g0:.2f}s -> {g1:.2f}s]...", flush=True)
        for rseg in retry_fn(clip):
            rs = round(pad0 + float(rseg["start"]), 3)
            re_ = round(pad0 + float(rseg["end"]), 3)
            rtxt = str(rseg["text"]).strip()
            if not rtxt or re_ <= g0 + 0.05 or rs >= g1 - 0.05:
                continue
            r_words = []
            for rw in (rseg.get("words") or []):
                w_txt = str(rw.get("word", "")).strip()
                rwd = {
                    "word": w_txt,
                    "start": round(pad0 + float(rw["start"]), 3),
                    "end": round(pad0 + float(rw["end"]), 3),
                    "prob": round(float(rw.get("prob", 1.0)), 3),
                }
                if rwd["word"] and rwd["end"] > g0 and rwd["start"] < g1:
                    r_words.append(rwd)
                    words.append(rwd)
            segments.append({
                "id": 0,
                "start": max(round(g0, 3), rs),
                "end": min(round(g1, 3), re_),
                "text": rtxt,
                "words": r_words,
            })
            recovered += 1
    if recovered or gaps:
        segments.sort(key=lambda s: s["start"])
        # De-duplicate heavily overlapping segments created by gap recovery (keep cleaner/longer text)
        deduped = []
        for s in segments:
            if deduped:
                prev = deduped[-1]
                ov = min(float(prev["end"]), float(s["end"])) - max(float(prev["start"]), float(s["start"]))
                shorter = max(0.05, min(float(prev["end"]) - float(prev["start"]), float(s["end"]) - float(s["start"])))
                if ov > 0.45 * shorter:
                    p_bad = prev["text"].count("\ufffd")
                    s_bad = s["text"].count("\ufffd")
                    p_len = len(prev["text"].split())
                    s_len = len(s["text"].split())
                    if (s_bad < p_bad) or (s_bad == p_bad and s_len > p_len):
                        deduped[-1] = s
                    continue
            deduped.append(s)
        dropped_ov = len(segments) - len(deduped)
        segments[:] = deduped
        for i_s, s in enumerate(segments, start=1):
            s["id"] = i_s
        # Rebuild top-level words directly from segments so trimmed stretched words never leave ghost duplicates
        words[:] = [w for s in segments for w in (s.get("words") or [])]
        words.sort(key=lambda w: w["start"])
        if recovered:
            extra = f" (deduped {dropped_ov} overlapping)" if dropped_ov else ""
            print(f"[whisper] Recovered {recovered} dropped segment(s) across {len(gaps)} gap(s){extra}.", flush=True)


def run_whisper(samples: np.ndarray, model_size: str, language: str | None, initial_prompt: str | None, requested_device: str = "auto"):
    total_sec = len(samples) / 16000.0
    backend, device, compute_type = resolve_whisper_device(requested_device)
    print(f"[whisper] Loading '{model_size}' via {backend} on {device} ({compute_type}) for {total_sec:.1f}s audio...", flush=True)

    lang = None if not language or language == "auto" else language

    def _run_mlx():
        import mlx_whisper
        repo = MLX_WHISPER_REPOS.get(model_size, model_size)
        mlx_kw = {
            "path_or_hf_repo": repo,
            "word_timestamps": True,
            "condition_on_previous_text": False,
            "no_speech_threshold": 0.72,
        }
        if lang:
            mlx_kw["language"] = lang
        if initial_prompt:
            mlx_kw["initial_prompt"] = initial_prompt

        res = mlx_whisper.transcribe(samples, **mlx_kw)
        det_lang = res.get("language") or lang or "en"
        segments = []
        words = []
        for idx, seg in enumerate(res.get("segments") or [], start=1):
            seg_words = []
            for w in (seg.get("words") or []):
                wt = str(w.get("word", "")).strip()
                if not wt:
                    continue
                wd = {
                    "word": wt,
                    "start": round(float(w.get("start", seg.get("start", 0.0))), 3),
                    "end": round(float(w.get("end", seg.get("end", 0.0))), 3),
                    "prob": round(float(w.get("probability", w.get("prob", 1.0))), 3),
                }
                seg_words.append(wd)
                words.append(wd)
            segments.append({
                "id": idx,
                "start": round(float(seg.get("start", 0.0)), 3),
                "end": round(float(seg.get("end", 0.0)), 3),
                "text": str(seg.get("text", "")).strip(),
                "words": seg_words,
            })

        def _retry_mlx(clip: np.ndarray):
            r_kw = {**mlx_kw, "no_speech_threshold": 0.95}
            if not lang and det_lang:
                r_kw["language"] = det_lang
            r_res = mlx_whisper.transcribe(clip, **r_kw)
            out = []
            for rseg in (r_res.get("segments") or []):
                out.append({
                    "start": rseg.get("start", 0.0),
                    "end": rseg.get("end", 0.0),
                    "text": rseg.get("text", ""),
                    "words": [
                        {
                            "word": rw.get("word", ""),
                            "start": rw.get("start", rseg.get("start", 0.0)),
                            "end": rw.get("end", rseg.get("end", 0.0)),
                            "prob": rw.get("probability", rw.get("prob", 1.0)),
                        }
                        for rw in (rseg.get("words") or [])
                    ],
                })
            return out

        _heal_active_gaps(samples, segments, words, total_sec, _retry_mlx)
        print(f"[whisper] Complete on mlx (Apple Silicon Metal GPU | {repo}): {len(segments)} segments, {len(words)} words.", flush=True)
        return segments, words, det_lang, 1.0

    def _run_faster(dev: str, ctype: str):
        kwargs = {
            "word_timestamps": True,
            "vad_filter": False,
            "condition_on_previous_text": False,
            "no_speech_threshold": 0.72,
        }
        if lang:
            kwargs["language"] = lang
        if initial_prompt:
            kwargs["initial_prompt"] = initial_prompt

        model = _load_whisper_model(model_size, dev, ctype)
        segments_gen, info = model.transcribe(samples, **kwargs)
        # Guard against --lang auto misclassifying spoken Hindi/Hinglish as low-confidence Urdu script ('ur')
        if not lang and info.language == "ur" and info.language_probability < 0.85:
            print(
                f"[whisper] Auto-detected low-confidence 'ur' (p={info.language_probability:.2f}); "
                "re-routing to 'hi' for Devanagari script (pass --lang ur explicitly for Urdu).",
                flush=True,
            )
            kwargs["language"] = "hi"
            segments_gen, info = model.transcribe(samples, **kwargs)
        print(f"[whisper] Device={dev} | lang={info.language} (p={info.language_probability:.2f}); streaming segments...", flush=True)
        segments = []
        words = []
        last_log_t = -30.0
        for idx, seg in enumerate(segments_gen, start=1):
            seg_words = []
            if seg.words:
                for w in seg.words:
                    wd = {
                        "word": w.word.strip(),
                        "start": round(w.start, 3),
                        "end": round(w.end, 3),
                        "prob": round(w.probability, 3),
                    }
                    if wd["word"]:
                        seg_words.append(wd)
                        words.append(wd)
            segments.append({
                "id": idx,
                "start": round(seg.start, 3),
                "end": round(seg.end, 3),
                "text": seg.text.strip(),
                "words": seg_words,
            })
            if seg.end - last_log_t >= 25.0:
                print(f"[whisper] progress {seg.end:6.1f}s / {total_sec:.1f}s ({idx} segments, {len(words)} words)", flush=True)
                last_log_t = seg.end

        def _retry_faster(clip: np.ndarray):
            retry_kw = {**kwargs, "no_speech_threshold": 0.95}
            if not lang and info.language:
                retry_kw["language"] = info.language
            r_gen, _ = model.transcribe(clip, **retry_kw)
            out = []
            for rseg in r_gen:
                out.append({
                    "start": rseg.start,
                    "end": rseg.end,
                    "text": rseg.text,
                    "words": [
                        {"word": rw.word, "start": rw.start, "end": rw.end, "prob": rw.probability}
                        for rw in (rseg.words or [])
                    ],
                })
            return out

        _heal_active_gaps(samples, segments, words, total_sec, _retry_faster)
        print(f"[whisper] Complete on {dev}: {len(segments)} segments, {len(words)} words.", flush=True)
        return segments, words, info.language, round(info.language_probability, 3)

    try:
        if backend == "mlx-whisper":
            return _run_mlx()
        return _run_faster(device, compute_type)
    except Exception as exc:
        if device != "cpu":
            print(f"[whisper] {backend} ({device}) failed ({exc}); falling back cleanly to faster-whisper cpu (int8)...", flush=True)
            return _run_faster("cpu", "int8")
        raise


def extract_rms_and_pauses(samples_16k: np.ndarray, words: list[dict], fps: int = 30, target_dur: float | None = None):
    sr = 16000
    hop = int(sr / fps)
    rms = []
    tone_raw = []
    freqs = np.fft.rfftfreq(hop, d=1.0 / sr)
    win = np.hanning(hop).astype(np.float32)
    for i in range(0, len(samples_16k), hop):
        chunk = samples_16k[i:i + hop]
        if len(chunk) == 0:
            break
        rms.append(float(np.sqrt(np.mean(chunk ** 2))))
        if len(chunk) == hop:
            mag = np.abs(np.fft.rfft(chunk * win))
            denom = float(np.sum(mag)) + 1e-9
            centroid_hz = float(np.sum(freqs * mag) / denom)
            # Map voice spectral brightness (300Hz warm low -> 3200Hz bright crisp) to [0..1]
            tone_raw.append(float(np.clip((centroid_hz - 300.0) / 2900.0, 0.0, 1.0)))
        else:
            tone_raw.append(0.5)
    peak = max(rms) if rms else 1.0
    norm = [round(min(1.0, v / (peak + 1e-9)), 4) for v in rms]

    # Pad outro tail cleanly to master_dur so energy settles to 0 and stillness rises during outro silence
    if target_dur and target_dur > 0:
        target_frames = int(round(target_dur * fps))
        while len(norm) < target_frames:
            norm.append(0.0)
            tone_raw.append(0.5)

    # Smooth tone curve slightly (3-frame EMA) so light/motion feels organic, never jittery
    tone_smooth = []
    t_ema = 0.5
    for tv in tone_raw:
        t_ema = t_ema * 0.72 + tv * 0.28
        tone_smooth.append(round(t_ema, 4))

    # Stillness depth curve: rises smoothly 0 -> 1 during quiet vocal pauses, releases swiftly when speech resumes
    stillness = []
    s_val = 0.0
    for rv in norm:
        if rv < 0.075:
            s_val = min(1.0, s_val + 0.065)
        else:
            s_val = max(0.0, s_val - 0.16)
        stillness.append(round(s_val, 4))

    pauses = []
    for i in range(len(words) - 1):
        gap = words[i + 1]["start"] - words[i]["end"]
        if gap >= 0.35:
            pauses.append({
                "start": words[i]["end"],
                "end": words[i + 1]["start"],
                "duration": round(gap, 3),
                "afterWord": words[i]["word"],
            })
    return norm, tone_smooth, stillness, pauses


def detect_embedded_music(raw_wav: Path) -> bool:
    """Detect baked-in stereo music beds by inspecting Side-channel (L-R) energy on a 45s sample."""
    try:
        proc = subprocess.run([
            "ffmpeg", "-v", "error", "-t", "45", "-i", str(raw_wav),
            "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "2", "-ar", "16000", "pipe:1",
        ], capture_output=True, check=True)
        st = np.frombuffer(proc.stdout, dtype=np.float32)
        if len(st) < 16000 * 4:
            return False
        st = st.reshape(-1, 2)
        mid = 0.5 * (st[:, 0] + st[:, 1])
        side = 0.5 * (st[:, 0] - st[:, 1])
        mid_rms = float(np.sqrt(np.mean(mid ** 2))) + 1e-9
        side_rms = float(np.sqrt(np.mean(side ** 2)))
        return side_rms > 0.0015 and (side_rms / mid_rms) > 0.14
    except Exception:
        return False


def two_pass_loudnorm_voice(raw_wav: Path, clean_wav: Path, target_dur: float, embedded_music: bool = False):
    if embedded_music:
        # Voice-priority mastering for recordings that ALREADY contain baked-in stereo music:
        # Pull wide stereo reverb & pads down (slev=0.32), apply gentle spectral vocal de-reverb (afftdn nr=10),
        # carve 280Hz & 650Hz room boxiness, keep 180Hz closeness + 3.1kHz clarity, and gentle 1.8:1 compression
        # so reverb tails are never pumped back up between phrases.
        pre_chain = (
            "stereotools=mlev=1.0:slev=0.32,"
            "highpass=f=90,"
            "lowpass=f=14500,"
            "afftdn=nr=10:nf=-32:tn=1,"
            "equalizer=f=180:t=q:w=1.3:g=1.5,"
            "equalizer=f=280:t=q:w=1.2:g=-3.4,"
            "equalizer=f=650:t=q:w=1.3:g=-1.8,"
            "equalizer=f=3100:t=q:w=1.1:g=3.0,"
            "acompressor=threshold=-20dB:ratio=1.8:attack=12:release=140:makeup=1.1"
        )
    else:
        # Studio vocal cleanup for raw mic recordings: denoises room floor, gently tightens room-reverb tails
        # (short-release expander/gate + 300Hz boxiness dip + 185Hz chest warmth + 3kHz presence).
        pre_chain = (
            "highpass=f=85,"
            "lowpass=f=13800,"
            "afftdn=nr=18:nf=-32:tn=1,"
            "agate=threshold=-38dB:ratio=3.0:attack=8:release=150:range=-14dB,"
            "equalizer=f=185:t=q:w=1.3:g=2.2,"
            "equalizer=f=320:t=q:w=1.4:g=-2.4,"
            "equalizer=f=3100:t=q:w=1.2:g=2.5,"
            "acompressor=threshold=-20dB:ratio=2.6:attack=8:release=110:makeup=2"
        )
    # Pass 1: measure loudness stats
    p1 = subprocess.run([
        "ffmpeg", "-v", "info", "-i", str(raw_wav),
        "-af", f"{pre_chain},loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json",
        "-f", "null", "-",
    ], capture_output=True, text=True)

    m = re.search(r"\{\s*\"input_i\"[\s\S]*?\}", p1.stderr)
    if m:
        stats = json.loads(m.group(0))
        ln = (
            f"loudnorm=I=-14:TP=-1.5:LRA=9:linear=true:"
            f"measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
            f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:"
            f"offset={stats['target_offset']}"
        )
    else:
        ln = "loudnorm=I=-14:TP=-1.5:LRA=9"

    # Explicit atrim + asetpts guarantees exact sample duration (<0.005s sync delta)
    full_chain = (
        f"{pre_chain},{ln},aformat=channel_layouts=stereo,"
        f"apad=whole_dur={target_dur},atrim=0:{target_dur},asetpts=N/SR/TB"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "warning",
        "-i", str(raw_wav),
        "-af", full_chain,
        "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
        str(clean_wav),
    ], check=True)


def synthesize_ambient_bed(out_wav: Path, duration: float, mood: str = "contemplative"):
    """Compose a seamless, constant-RAM 4-bar loopable organic felt-pad motif (~17.6s, <15MB RAM even for 12m videos)."""
    rng = np.random.default_rng(1923)

    progressions = {
        "contemplative": [
            [73.42, 146.83, 220.00, 293.66],  # D5/add9
            [65.41, 130.81, 196.00, 293.66],  # Csus2
            [58.27, 116.54, 174.61, 261.63],  # Bbmaj7
            [65.41, 130.81, 196.00, 246.94],  # Cmaj7
        ],
        "warm": [
            [65.41, 130.81, 196.00, 246.94],  # Cmaj7
            [55.00, 110.00, 164.81, 246.94],  # Am9
            [87.31, 130.81, 174.61, 220.00],  # Fmaj7
            [73.42, 146.83, 196.00, 246.94],  # G6/D
        ],
        "curious": [
            [82.41, 164.81, 246.94, 293.66],  # Em7
            [65.41, 130.81, 196.00, 246.94],  # Cmaj7
            [73.42, 146.83, 220.00, 277.18],  # Dmaj7
            [61.74, 123.47, 185.00, 246.94],  # Bm7
        ],
        "cinematic": [
            [55.00, 110.00, 164.81, 220.00],  # Am
            [87.31, 130.81, 174.61, 261.63],  # F
            [65.41, 130.81, 196.00, 261.63],  # C
            [73.42, 110.00, 146.83, 220.00],  # Dm
        ],
        "minimal": [
            [73.42, 146.83, 220.00],
            [73.42, 164.81, 220.00],
        ],
    }
    chords = progressions.get(mood, progressions["contemplative"])
    bar_sec = 4.4
    # Cap synthesis length to one full seamless 4-bar cycle (17.6s) + overlap tail for click-free, stutter-free aloop!
    loop_dur = min(max(duration, bar_sec), bar_sec * len(chords))
    n_period = int(round(loop_dur * SR))
    seam = min(int(0.35 * SR), n_period // 6)
    n = n_period + seam
    t = np.linspace(0.0, n / SR, n, endpoint=False)

    left = np.zeros(n, dtype=np.float32)
    right = np.zeros(n, dtype=np.float32)

    num_bars = max(1, int(np.ceil((n / SR) / bar_sec)))
    for b in range(num_bars):
        chord = chords[b % len(chords)]
        b_start = b * bar_sec
        b_end = min(loop_dur, (b + 1) * bar_sec)
        i0 = max(0, int((b_start - 0.5) * SR))
        i1 = min(n, int((b_end + 0.6) * SR))
        if i1 <= i0:
            continue
        tb = t[i0:i1] - b_start
        win_in = np.clip((tb + 0.5) / 1.2, 0.0, 1.0)
        win_out = np.clip(((b_end - b_start) + 0.6 - tb) / 1.4, 0.0, 1.0)
        win = (win_in * win_in * (3 - 2 * win_in)) * (win_out * win_out * (3 - 2 * win_out))

        for vi, freq in enumerate(chord):
            w = 0.28 / (1.0 + vi * 0.45)
            det = 0.14 + vi * 0.07
            vib = 0.0011 * np.sin(2 * np.pi * (0.13 + vi * 0.03) * t[i0:i1] + b)
            ph_l = 2 * np.pi * (freq - det) * tb + vib * 4.0 + vi * 0.6
            ph_r = 2 * np.pi * (freq + det) * tb - vib * 4.0 + vi * 1.3
            sig_l = 0.78 * np.sin(ph_l) + 0.16 * np.sin(2 * ph_l) + 0.04 * np.sin(3 * ph_l)
            sig_r = 0.78 * np.sin(ph_r) + 0.16 * np.sin(2 * ph_r) + 0.04 * np.sin(3 * ph_r)
            left[i0:i1] += (w * win * sig_l).astype(np.float32)
            right[i0:i1] += (w * win * sig_r).astype(np.float32)

        for ni in range(2):
            note_t = b_start + ni * (bar_sec * 0.48) + float(rng.uniform(-0.04, 0.06))
            if note_t >= loop_dur - 0.5:
                continue
            nf = chord[(ni + 1) % len(chord)] * 2.0
            k0 = max(0, int(note_t * SR))
            k1 = min(n, int((note_t + 3.0) * SR))
            if k1 <= k0:
                continue
            tn = t[k0:k1] - note_t
            atk = np.clip(tn / 0.045, 0.0, 1.0)
            dec = np.exp(-tn * 1.55)
            tone = ((0.82 * np.sin(2 * np.pi * nf * tn) + 0.14 * np.sin(4 * np.pi * nf * tn)) * atk * dec * 0.11).astype(np.float32)
            pan = 0.38 if ni % 2 == 0 else 0.62
            left[k0:k1] += tone * (1.0 - pan) * 1.4
            right[k0:k1] += tone * pan * 1.4

    # Velvet low-pass warmth + subtle analog room air (computed once on short <=17.6s loop!)
    spec_f = np.fft.rfftfreq(n, d=1.0 / SR)
    H = (1.0 / np.sqrt(1.0 + (spec_f / 720.0) ** 4)).astype(np.float32)
    left = np.fft.irfft(np.fft.rfft(left) * H, n=n).astype(np.float32)
    right = np.fft.irfft(np.fft.rfft(right) * H, n=n).astype(np.float32)

    air_H = (1.0 / np.sqrt(1.0 + (spec_f / 320.0) ** 4)).astype(np.float32)
    left += np.fft.irfft(np.fft.rfft(rng.normal(0, 1, n).astype(np.float32)) * air_H, n=n).astype(np.float32) * 0.008
    right += np.fft.irfft(np.fft.rfft(rng.normal(0, 1, n).astype(np.float32)) * air_H, n=n).astype(np.float32) * 0.008

    # Overlap-add tail into head and trim to exact n_period so aloop wraps sample-continuously with zero double-hit
    if seam > 0:
        ramp = np.linspace(0.0, 1.0, seam, dtype=np.float32)
        left[:seam] = left[:seam] * ramp + left[n_period:n_period + seam] * (1.0 - ramp)
        right[:seam] = right[:seam] * ramp + right[n_period:n_period + seam] * (1.0 - ramp)
        left = left[:n_period]
        right = right[:n_period]

    peak = float(max(np.max(np.abs(left)), np.max(np.abs(right)), 1e-6))
    gain = 0.068 / peak
    pcm = np.clip(np.stack([left * gain, right * gain], axis=1) * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def synthesize_tactile_foley(out_wav: Path, duration: float, cut_times: list[float]):
    """Synthesize subtle organic paper-brush & press-register micro-foley at scene cuts (constant tiny memory)."""
    rng = np.random.default_rng(707)
    # Build one reusable 0.18s organic cotton-paper brush impulse
    imp_n = int(0.18 * SR)
    ti = np.linspace(0.0, 0.18, imp_n, endpoint=False)
    noise = rng.normal(0, 1, imp_n).astype(np.float32)
    f = np.fft.rfftfreq(imp_n, d=1.0 / SR)
    bp = np.exp(-((f - 1850.0) / 950.0) ** 2).astype(np.float32)
    brush = np.fft.irfft(np.fft.rfft(noise) * bp, n=imp_n).astype(np.float32)
    env = (np.sin(np.clip(ti / 0.18, 0, 1) * np.pi) ** 1.8) * np.exp(-ti * 10.0)
    # Soft warm low wood-press tick + paper whisper
    tick = 0.18 * np.sin(2 * np.pi * 160.0 * ti) * np.exp(-ti * 45.0)
    imp = (brush * env * 0.55 + tick).astype(np.float32)
    imp = imp / (float(np.max(np.abs(imp))) + 1e-6) * 0.045  # ultra-subtle ~ -27 dBFS

    total_n = int(round(duration * SR))
    # Write directly in chunks or compact float32 mono -> stereo
    out = np.zeros(total_n, dtype=np.float32)
    for ct in cut_times:
        if ct <= 0.05 or ct >= duration - 0.25:
            continue
        k0 = int(round(ct * SR))
        k1 = min(total_n, k0 + imp_n)
        out[k0:k1] += imp[:k1 - k0]

    pcm = np.clip(np.stack([out, out], axis=1) * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def mix_music_ducked(voice_wav: Path, bgm_path: Path, out_wav: Path, duration: float, bgm_gain_db: float = -26.0, foley_wav: Path | None = None):
    inputs = ["-i", str(voice_wav), "-i", str(bgm_path)]
    if foley_wav and foley_wav.exists():
        inputs.extend(["-i", str(foley_wav)])
        mix_tail = "[v_main][bgm_duck][2:a]amix=inputs=3:duration=first:normalize=0,"
    else:
        mix_tail = "[v_main][bgm_duck]amix=inputs=2:duration=first:normalize=0,"

    fc = (
        f"[1:a]aloop=loop=-1:size=2e+09,atrim=0:{duration},asetpts=N/SR/TB,"
        f"aresample={SR},aformat=channel_layouts=stereo,"
        f"equalizer=f=2400:t=q:w=1.2:g=-4.0,"
        f"afade=t=in:st=0:d=0.9,afade=t=out:st={max(0.1, duration - 1.7):.2f}:d=1.7,"
        f"volume={bgm_gain_db}dB[bgm];"
        f"[0:a]asplit=2[v_main][v_sc];"
        f"[bgm][v_sc]sidechaincompress=threshold=0.02:ratio=5.0:attack=25:release=520:makeup=1[bgm_duck];"
        f"{mix_tail}alimiter=limit=0.93:level=false,atrim=0:{duration},asetpts=N/SR/TB"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "warning",
        *inputs,
        "-filter_complex", fc,
        "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
        str(out_wav),
    ], check=True)


def main():
    ap = argparse.ArgumentParser(description="Universal Audio Ingest, Whisper Alignment, and 2-Pass Mastering")
    ap.add_argument("project_dir", help="Path to project directory (e.g. projects/demo-solitude)")
    ap.add_argument("--lang", default="auto", help="Language: en, hi, or auto")
    ap.add_argument("--model", default="small", help="Whisper model size: base, small, medium")
    ap.add_argument("--device", default="auto", choices=["auto", "cuda", "mlx", "mps", "cpu"], help="Whisper accelerator: auto (cuda->mlx->cpu), cuda, mlx/mps (Apple Silicon GPU), or cpu")
    ap.add_argument("--music", default="auto", choices=["auto", "none", "ambient", "file"], help="Music policy: auto uses input/bgm.* else generates custom organic music")
    ap.add_argument("--mood", default="contemplative", choices=["contemplative", "warm", "curious", "cinematic", "minimal"], help="Custom generated music mood when no BGM file is provided")
    ap.add_argument("--bgm", default=None, help="Optional explicit BGM audio file")
    ap.add_argument("--bgm-db", type=float, default=-26.0, help="BGM volume offset in dB (voice-first default -26dB)")
    ap.add_argument("--embedded-music", action="store_true", help="Input voice already contains stereo background music; apply mid-side vocal focus instead of gating")
    ap.add_argument("--outro-tail", type=float, default=1.6, help="Seconds of clean outro tail")
    ap.add_argument("--chunk-gap", type=float, default=0.15, help="Gap between numbered audio chunks")
    ap.add_argument("--chapter-gap", type=float, default=0.75, help="Musical breathing room before chapter-named chunks (e.g. 02_ch2_*.mp3)")
    ap.add_argument("--transcript", default=None, help="Optional transcript (.txt/.srt/.vtt/.json)")
    ap.add_argument("--prompt", default=None, help="Optional Whisper initial prompt for terminology")
    args = ap.parse_args()

    proj = Path(args.project_dir).resolve()
    in_dir = proj / "input"
    build_dir = proj / "build"
    build_dir.mkdir(parents=True, exist_ok=True)

    voice_files = find_voice_files(in_dir)
    if not voice_files:
        print(f"ERROR: No voice audio files found in {in_dir}", file=sys.stderr)
        sys.exit(1)

    raw_voice = build_dir / "voice_concat_raw.wav"
    voice_clean = build_dir / "voice_clean.wav"
    master_wav = build_dir / "master_audio.wav"
    voice_cache_path = build_dir / ".voice_cache.json"

    # Check for user-provided transcript
    transcript_path = Path(args.transcript) if args.transcript else None
    if not transcript_path:
        for cand in ["transcript.json", "transcript.srt", "transcript.vtt", "transcript.txt"]:
            if (in_dir / cand).exists():
                transcript_path = in_dir / cand
                break

    bgm_file = find_bgm_file(in_dir, args.bgm)
    voice_sig = {
        "files": [
            {"name": vf.name, "size": vf.stat().st_size, "mtime": round(vf.stat().st_mtime, 2)}
            for vf in voice_files
        ],
        "chunk_gap": args.chunk_gap,
        "chapter_gap": args.chapter_gap,
        "outro_tail": args.outro_tail,
        "embedded_flag": bool(args.embedded_music),
        "music": args.music,
        "has_bgm": bgm_file is not None,
    }
    cached_meta = None
    if voice_cache_path.exists() and raw_voice.exists() and voice_clean.exists():
        try:
            prev_cache = json.loads(voice_cache_path.read_text(encoding="utf-8"))
            if prev_cache.get("sig") == voice_sig:
                cached_meta = prev_cache
        except Exception:
            cached_meta = None

    if cached_meta is not None:
        voice_dur = float(cached_meta["voice_dur"])
        chunks_meta = cached_meta["chunks_meta"]
        has_embedded_music = bool(cached_meta["has_embedded_music"])
        master_dur = round(voice_dur + max(0.0, args.outro_tail), 3)
        print(f"Reusing cached voice_clean.wav ({voice_dur:.2f}s) -> skipping 2-pass loudnorm.", flush=True)
    else:
        voice_dur, chunks_meta = concat_voice_chunks(voice_files, raw_voice, chunk_gap=args.chunk_gap, chapter_gap=args.chapter_gap)
        master_dur = round(voice_dur + max(0.0, args.outro_tail), 3)

        # Auto-detect baked-in stereo music BEFORE transcription so Whisper hears vocal-focused clean audio!
        has_embedded_music = args.embedded_music
        if not has_embedded_music and args.music == "auto" and bgm_file is None:
            if detect_embedded_music(raw_voice):
                has_embedded_music = True
                print("Detected embedded stereo music in input audio -> enabling mid-side vocal focus & skipping synthetic BGM.", flush=True)

        # Master voice first (2-pass loudnorm + de-reverb / mid-side vocal focus)
        two_pass_loudnorm_voice(raw_voice, voice_clean, target_dur=master_dur, embedded_music=has_embedded_music)
        voice_cache_path.write_text(
            json.dumps({
                "sig": voice_sig,
                "voice_dur": voice_dur,
                "chunks_meta": chunks_meta,
                "has_embedded_music": has_embedded_music,
            }),
            encoding="utf-8",
        )

    # Feed vocal-focused clean audio into Whisper (trimmed to voice_dur) so quiet music-backed speech isn't dropped
    whisper_src = voice_clean if has_embedded_music else raw_voice
    samples_16k = decode_mono_float32(whisper_src, sr=16000)[:int(voice_dur * 16000)]
    detected_lang = args.lang
    lang_prob = 1.0
    transcript_source = "whisper"

    if transcript_path and transcript_path.suffix.lower() == ".json":
        t_data = json.loads(transcript_path.read_text(encoding="utf-8"))
        segments = t_data.get("segments", [])
        words = t_data.get("words", [])
        transcript_source = f"json:{transcript_path.name}"
    elif transcript_path and transcript_path.suffix.lower() in {".srt", ".vtt"}:
        segments, words = parse_timed_subtitles(transcript_path)
        transcript_source = f"subtitles:{transcript_path.name}"
    else:
        prompt_text = args.prompt
        if transcript_path and transcript_path.suffix.lower() == ".txt":
            prompt_text = transcript_path.read_text(encoding="utf-8").strip()[:450]
            transcript_source = f"whisper+prompt:{transcript_path.name}"
        segments, words, detected_lang, lang_prob = run_whisper(
            samples_16k, args.model, args.lang, prompt_text, requested_device=args.device
        )

    rms_30fps, tone_30fps, stillness_30fps, pauses = extract_rms_and_pauses(samples_16k, words, fps=30, target_dur=master_dur)

    # Optional tactile scene-cut micro-foley (if storyboard.json exists and audio.tactileFoley is enabled)
    foley_wav = None
    sb_path = proj / "storyboard.json"
    if sb_path.exists():
        try:
            sb = json.loads(sb_path.read_text(encoding="utf-8"))
            if sb.get("audio", {}).get("tactileFoley", False):
                cut_times = [s["start"] for s in sb.get("scenes", [])[1:] if isinstance(s.get("start"), (int, float))]
                if cut_times:
                    foley_wav = build_dir / "tactile_foley.wav"
                    synthesize_tactile_foley(foley_wav, master_dur, cut_times)
        except Exception:
            foley_wav = None

    music_used = "embedded-music:mid-side-vocal-focus" if has_embedded_music else "none"
    if args.music == "none" or (has_embedded_music and args.music == "auto" and bgm_file is None):
        if foley_wav:
            subprocess.run([
                "ffmpeg", "-y", "-v", "warning",
                "-i", str(voice_clean), "-i", str(foley_wav),
                "-filter_complex", f"[0:a][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.93:level=false,atrim=0:{master_dur},asetpts=N/SR/TB",
                "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
                str(master_wav),
            ], check=True)
        else:
            shutil.copy2(voice_clean, master_wav)
    elif (args.music in ("file", "auto")) and bgm_file is not None:
        mix_music_ducked(voice_clean, bgm_file, master_wav, master_dur, args.bgm_db, foley_wav=foley_wav)
        music_used = f"bgm:{bgm_file.name}"
    else:
        # Default when user provides no BGM file: compose seamless 4-bar organic felt-pad & harmonic music bed
        # Synth is pre-calibrated to voice-first -26 dB; honor explicit --bgm-db overrides relatively!
        amb_wav = build_dir / "custom_bgm.wav"
        synthesize_ambient_bed(amb_wav, master_dur, mood=args.mood)
        rel_db = round(args.bgm_db + 26.0, 2)
        mix_music_ducked(voice_clean, amb_wav, master_wav, master_dur, bgm_gain_db=rel_db, foley_wav=foley_wav)
        music_used = f"custom-procedural:{args.mood}" + ("+foley" if foley_wav else "")

    # Write timeline.json & transcript.srt
    timeline = {
        "project": proj.name,
        "voiceDuration": round(voice_dur, 3),
        "masterDuration": master_dur,
        "chunks": chunks_meta,
        "language": detected_lang,
        "languageProbability": lang_prob,
        "transcriptSource": transcript_source,
        "musicUsed": music_used,
        "segments": segments,
        "words": words,
        "pauses": pauses,
        "rms_30fps": rms_30fps,
        "tone_30fps": tone_30fps,
        "stillness_30fps": stillness_30fps,
    }
    (build_dir / "timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=2), encoding="utf-8")

    srt_lines = [
        f"{seg['id']}\n{format_srt_time(seg['start'])} --> {format_srt_time(seg['end'])}\n{seg['text']}\n"
        for seg in segments
    ]
    (build_dir / "transcript.srt").write_text("\n".join(srt_lines), encoding="utf-8")

    # Emit ultra-compact transcript summary so agents never need to read 10,000+ line timeline.json
    compact_lines = [
        f"PROJECT: {proj.name} | VOICE: {voice_dur:.3f}s | MASTER: {master_dur:.3f}s | LANG: {detected_lang} ({lang_prob})",
        f"MUSIC: {music_used} | SOURCE: {transcript_source} | SEGMENTS: {len(segments)} | WORDS: {len(words)}",
    ]
    if len(chunks_meta) > 1:
        compact_lines.append("CHUNKS: " + ", ".join(f"{c['file']}[{c['start']}..{c['end']}]" for c in chunks_meta))

    # Flag any >=4.0s transcript gap where vocal RMS is still active (catches silent Whisper drops immediately)
    gap_warnings = []
    prev_t = 0.0
    for seg in segments:
        g_start, g_end = prev_t, float(seg["start"])
        if g_end - g_start >= 4.0 and rms_30fps:
            i0 = max(0, int(g_start * 30))
            i1 = min(len(rms_30fps), int(g_end * 30))
            if i1 > i0:
                seg_rms = rms_30fps[i0:i1]
                active_ratio = sum(1 for v in seg_rms if v >= 0.08) / len(seg_rms)
                if active_ratio >= 0.25:
                    gap_warnings.append(f"  WARNING: {g_end - g_start:.1f}s gap [{g_start:.2f} -> {g_end:.2f}] has active audio ({int(active_ratio*100)}% RMS>=0.08) — verify if Whisper missed speech")
        prev_t = max(prev_t, float(seg["end"]))
    if voice_dur - prev_t >= 4.0 and rms_30fps:
        i0, i1 = max(0, int(prev_t * 30)), min(len(rms_30fps), int(voice_dur * 30))
        if i1 > i0 and (sum(1 for v in rms_30fps[i0:i1] if v >= 0.08) / (i1 - i0)) >= 0.25:
            gap_warnings.append(f"  WARNING: {voice_dur - prev_t:.1f}s tail gap [{prev_t:.2f} -> {voice_dur:.2f}] has active audio — verify if Whisper missed speech")
    if gap_warnings:
        compact_lines.append("GAP_ALERTS:")
        compact_lines.extend(gap_warnings)

    quality_alerts = []
    corrupt_segs = [s for s in segments if "\ufffd" in str(s.get("text", ""))]
    if corrupt_segs:
        quality_alerts.append(
            f"  WARNING: {len(corrupt_segs)} segment(s) contain U+FFFD replacement bytes — proofread against source audio before finalizing captions"
        )
    overlap_count = 0
    for i_seg in range(1, len(segments)):
        if float(segments[i_seg]["start"]) < float(segments[i_seg - 1]["end"]) - 0.15:
            overlap_count += 1
    if overlap_count:
        quality_alerts.append(
            f"  WARNING: {overlap_count} overlapping segment boundary(ies) detected — verify timing"
        )
    if quality_alerts:
        compact_lines.append("TRANSCRIPT_QUALITY_ALERTS:")
        compact_lines.extend(quality_alerts)

    major_pauses = [p for p in pauses if p["duration"] >= 0.45]
    if major_pauses:
        compact_lines.append("PAUSES (>=0.45s): " + ", ".join(f"{p['start']:.2f}-{p['end']:.2f}({p['duration']:.2f}s)" for p in major_pauses[:60]))

    compact_lines.append("SEGMENTS:")
    for seg in segments:
        compact_lines.append(f"[{seg['start']:6.2f} -> {seg['end']:6.2f}] {seg['text']}")
    (build_dir / "transcript_compact.txt").write_text("\n".join(compact_lines) + "\n", encoding="utf-8")

    status_tag = "Audio pipeline OK"
    if gap_warnings or quality_alerts:
        status_tag = "Audio pipeline OK (CHECK TRANSCRIPT ALERTS)"
    print(
        f"{status_tag} | chunks={len(chunks_meta)} | voice={voice_dur:.2f}s | master={master_dur:.2f}s "
        f"| words={len(words)} | pauses={len(pauses)} | music={music_used} | source={transcript_source}"
    )


if __name__ == "__main__":
    main()
