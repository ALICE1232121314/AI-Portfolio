import argparse
import json
import os
import re
import shutil
import subprocess
import tempfile
import time
import wave


SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
FALLBACK_ROOT = os.path.join(os.path.dirname(SCRIPT_DIR), "resources")

LUXURY_MASTER_AF = (
    "highpass=f=82,"
    "equalizer=f=135:width_type=o:width=1.0:g=1.2,"
    "equalizer=f=305:width_type=o:width=1.2:g=-2.4,"
    "equalizer=f=3600:width_type=o:width=1.4:g=1.8,"
    "treble=g=1.4:f=8500,"
    "acompressor=threshold=-17dB:ratio=2.2:attack=12:release=130:makeup=1.5,"
    "loudnorm=I=-16:TP=-1.5:LRA=10"
)

VOICE_ALIASES = {"A": "V1", "B": "V2", "C": "V4"}


def find_profiles_path() -> str:
    candidates = [
        os.path.join(SCRIPT_DIR, "voice_profiles_v2.json"),
        os.path.join(os.path.dirname(SCRIPT_DIR), "resources", "voice_profiles.json"),
        os.path.join(FALLBACK_ROOT, "voice_profiles_v2.json"),
        os.path.join(SCRIPT_DIR, "voice_profiles.json"),
    ]
    for c in candidates:
        if os.path.exists(c):
            return c
    raise FileNotFoundError("Cannot locate voice_profiles.json")


def split_chunks(text: str, max_chars: int = 95) -> list[tuple[str, float]]:
    """Split long Chinese script cleanly at paragraph/sentence boundaries with pause durations."""
    paragraphs = [p.strip() for p in re.split(r"\r?\n+", text.strip()) if p.strip()]
    chunks: list[tuple[str, float]] = []
    for p_idx, para in enumerate(paragraphs):
        parts = re.split(r"([。！？!?…]+)", para)
        sentences = []
        buf = ""
        for part in parts:
            if not part:
                continue
            buf += part
            if re.fullmatch(r"[。！？!?…]+", part):
                sentences.append(buf.strip())
                buf = ""
        if buf.strip():
            sentences.append(buf.strip())

        cur = ""
        for sent in sentences:
            if cur and len(cur) + len(sent) > max_chars:
                chunks.append((cur, 0.28))
                cur = sent
            else:
                cur = (cur + sent) if cur else sent
        if cur:
            pause = 0.45 if p_idx < len(paragraphs) - 1 else 0.12
            chunks.append((cur, pause))
    return chunks


def normalize_chunk_to_24k(src_audio: str, dst_wav: str) -> float:
    subprocess.run(
        ["ffmpeg", "-y", "-i", src_audio, "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", dst_wav],
        capture_output=True, text=True, check=True,
    )
    dur = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", dst_wav],
        text=True,
    ).strip()
    return float(dur)


def run_voxcpm_chunk(ref_wav: str, ref_text: str, chunk_text: str, ctrl: str, cfg: float, dst_path: str):
    from gradio_client import Client, handle_file
    last_err = None
    for attempt in range(1, 4):
        try:
            client = Client("https://openbmb-voxcpm-demo.hf.space")
            res = client.predict(
                text_input=chunk_text,
                control_instruction=ctrl,
                reference_wav_path_input=handle_file(ref_wav),
                use_prompt_text=True,
                prompt_text_input=ref_text,
                cfg_value_input=cfg,
                do_normalize=True,
                denoise=False,
                api_name="/generate",
            )
            audio_p = res[0] if isinstance(res, (list, tuple)) else res
            if not audio_p or not os.path.exists(audio_p):
                raise RuntimeError("VoxCPM returned empty audio path")
            shutil.copy2(audio_p, dst_path)
            return
        except Exception as e:
            last_err = e
            time.sleep(2.5 * attempt)
    raise RuntimeError(f"VoxCPM failed after 3 attempts: {last_err}")


def main():
    parser = argparse.ArgumentParser(
        description="Chinese narration from an authorized recording (V1-V6)."
    )
    parser.add_argument("--voice", default="V1", help="Preset V1..V6 (or legacy A/B/C)")
    parser.add_argument("--engine", choices=["auto", "voxcpm", "qwen_cloud", "local"], default="local")
    parser.add_argument("--ref", default=None, help="Optional custom reference WAV overriding --voice")
    parser.add_argument("--ref-text", default=None, help="Transcript of custom reference WAV")
    parser.add_argument("--text", default=None, help="Chinese text to synthesize")
    parser.add_argument("--text-file", default=None, help="UTF-8 text file to synthesize")
    parser.add_argument("--out", required=True, help="Output WAV path")
    parser.add_argument("--cfg", type=float, default=None, help="Override VoxCPM cfg_value (default from profile)")
    parser.add_argument("--max-chars", type=int, default=95, help="Max Chinese chars per chunk (default 95)")
    parser.add_argument("--no-master", action="store_true", help="Skip luxury broadcast mastering chain")
    parser.add_argument("--dry-run", action="store_true", help="Preview settings and chunks without opening audio or running inference")
    parser.add_argument("--allow-upload", action="store_true", help="Allow sending the reference audio and text to remote demo endpoints")
    args = parser.parse_args()
    if not args.dry_run and args.engine != "local" and not args.allow_upload:
        parser.error("Remote engines send reference audio and text to third parties. Use --allow-upload only with permission.")
    if args.max_chars < 1:
        parser.error("--max-chars must be positive")

    if not args.text and not args.text_file:
        parser.error("Provide --text or --text-file")

    script_text = args.text
    if args.text_file:
        with open(args.text_file, "r", encoding="utf-8") as f:
            script_text = f.read()

    profiles_path = find_profiles_path()
    profiles_dir = os.path.dirname(profiles_path)
    with open(profiles_path, "r", encoding="utf-8") as f:
        profiles = json.load(f)

    voice_key = VOICE_ALIASES.get(args.voice.upper(), args.voice.upper())
    if voice_key not in profiles:
        parser.error(f"Unknown voice '{args.voice}'. Available: {list(profiles.keys())}")

    prof = profiles[voice_key]
    ref_wav = os.path.abspath(args.ref) if args.ref else os.path.join(profiles_dir, prof["ref_wav"])
    ref_text = args.ref_text or prof["ref_text"]
    ctrl = prof.get("ctrl", "")
    cfg = args.cfg if args.cfg is not None else float(prof.get("cfg", 2.0))
    chunks = split_chunks(script_text, max_chars=args.max_chars)
    if not chunks:
        parser.error("Empty script")
    out_abs = os.path.abspath(args.out)

    if args.dry_run:
        print(f"[DRY-RUN] voice={voice_key} ({prof['name_zh']}) | engine={args.engine} | cfg={cfg}")
        print(f"[DRY-RUN] ref_wav={ref_wav}")
        print(f"[DRY-RUN] out={out_abs} | master={not args.no_master} | chunks={len(chunks)}")
        for idx, (c, pause) in enumerate(chunks, 1):
            print(f"  chunk {idx} (pause={pause}s): {c}")
        return

    if not os.path.isfile(ref_wav) or not ref_text.strip():
        parser.error("Supply an authorized WAV and matching transcript with --ref and --ref-text")
    if os.path.realpath(ref_wav) == os.path.realpath(out_abs) or os.path.exists(out_abs):
        parser.error("Choose an unused output path")
    if not out_abs.lower().endswith(".wav"):
        parser.error("Output must be a WAV file")
    os.makedirs(os.path.dirname(out_abs), exist_ok=True)
    import numpy as np
    import soundfile as sf

    local_state = {"model": None, "prompt": None}

    def run_local_chunk(chunk_text: str, dst_wav: str):
        import torch
        from qwen_tts import Qwen3TTSModel
        if local_state["model"] is None:
            torch.set_num_threads(max(4, (os.cpu_count() or 8) - 2))
            local_state["model"] = Qwen3TTSModel.from_pretrained(
                "Qwen/Qwen3-TTS-12Hz-0.6B-Base",
                device_map="cpu",
                dtype=torch.float32,
            )
            ref_data, ref_sr = sf.read(ref_wav, dtype="float32")
            if ref_data.ndim > 1:
                ref_data = ref_data.mean(axis=-1)
            local_state["prompt"] = local_state["model"].create_voice_clone_prompt(
                ref_audio=(ref_data, int(ref_sr)),
                ref_text=ref_text,
                x_vector_only_mode=False,
            )
        wavs, sr = local_state["model"].generate_voice_clone(
            text=chunk_text,
            language="Chinese",
            voice_clone_prompt=local_state["prompt"],
            temperature=0.72,
            repetition_penalty=1.05,
            max_new_tokens=1024,
        )
        wav = np.asarray(wavs[0], dtype=np.float32)
        peak = float(np.max(np.abs(wav)))
        if peak > 1e-6:
            wav = wav / peak * 0.90
        pcm = np.clip(wav * 32767.0, -32768, 32767).astype(np.int16)
        with wave.open(dst_wav, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(int(sr))
            wf.writeframes(pcm.tobytes())

    t0 = time.time()
    tmp_dir = tempfile.mkdtemp(prefix="custom_voice_")
    try:
        pieces = []
        for idx, (chunk_text, pause_s) in enumerate(chunks, 1):
            c_raw = os.path.join(tmp_dir, f"c{idx}_raw.audio")
            c_24k = os.path.join(tmp_dir, f"c{idx}_24k.wav")
            used = None

            if args.engine in ("auto", "voxcpm"):
                try:
                    run_voxcpm_chunk(ref_wav, ref_text, chunk_text, ctrl, cfg, c_raw)
                    used = "voxcpm"
                except Exception as e:
                    print(f"[WARN] VoxCPM chunk {idx} failed ({e}); trying fallback...", flush=True)
                    if args.engine == "voxcpm":
                        raise

            if used is None and args.engine in ("auto", "qwen_cloud"):
                try:
                    from gradio_client import Client, handle_file
                    qclient = Client("https://qwen-qwen3-tts.hf.space")
                    res_audio, msg = qclient.predict(
                        ref_audio=handle_file(ref_wav),
                        ref_text=ref_text,
                        target_text=chunk_text,
                        language="Chinese",
                        use_xvector_only=False,
                        model_size="1.7B",
                        api_name="/generate_voice_clone",
                    )
                    shutil.copy2(res_audio, c_raw)
                    used = "qwen-cloud-1.7B"
                except Exception as e:
                    print(f"[WARN] Qwen cloud chunk {idx} failed ({e}); falling back to local...", flush=True)
                    if args.engine == "qwen_cloud":
                        raise

            if used is None:
                run_local_chunk(chunk_text, c_raw)
                used = "local-0.6B"

            dur = normalize_chunk_to_24k(c_raw, c_24k)
            data, sr = sf.read(c_24k, dtype="float32")
            pieces.append(data)
            if pause_s > 0 and idx < len(chunks):
                pieces.append(np.zeros(int(24000 * pause_s), dtype=np.float32))
            print(f"[CHUNK {idx}/{len(chunks)}] ({used}) {dur:.2f}s | {chunk_text[:28]}...", flush=True)

        full_wav = np.concatenate(pieces) if len(pieces) > 1 else pieces[0]
        pcm = np.clip(full_wav * 32767.0, -32768, 32767).astype(np.int16)
        stitched_wav = os.path.join(tmp_dir, "stitched.wav")
        with wave.open(stitched_wav, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(24000)
            wf.writeframes(pcm.tobytes())

        if args.no_master:
            shutil.copy2(stitched_wav, out_abs)
        else:
            subprocess.run(
                [
                    "ffmpeg", "-y", "-i", stitched_wav,
                    "-af", LUXURY_MASTER_AF,
                    "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le",
                    out_abs,
                ],
                capture_output=True, text=True, check=True,
            )
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)

    print(f"[DONE] {out_abs} | dur={len(full_wav)/24000:.2f}s | elapsed={time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
