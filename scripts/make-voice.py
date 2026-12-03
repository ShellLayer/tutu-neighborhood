"""Render the game's Mandarin cues with Qwen3-TTS CustomVoice and audio.cpp."""
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODEL = "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice"
REVISION = "0c0e3051f131929182e2c023b9537f8b1c68adfe"
WEIGHTS = {
    "model.safetensors": "38b1d5971bdbd982b561cccec982669a53b0537c3cf5e9bd4778ed07bb2f5137",
    "speech_tokenizer/model.safetensors": "836b7b357f5ea43e889936a3709af68dfe3751881acefe4ecf0dbd30ba571258",
}
VOICE = "serena"
BASE_STYLE = ("Speak conversational Mandarin to one preschooler sitting next to you. "
              "Warm, soft and playful, with a small smile and natural pauses. "
              "Medium pace, no announcer voice.")
STORY_STYLE = BASE_STYLE + " Tell a picture-book story with gentle curiosity. Give the sound effects a little rhythm."
STORY = {"comicStart","comicChoice","comicUmbrella","comicCoat","comicEnd"}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def cli_path(path):
    path = Path(path).resolve()
    return str(path.relative_to(ROOT) if path.is_relative_to(ROOT) else path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cli", default=os.getenv("QWEN_TTS_CLI") or shutil.which("audiocpp_cli"))
    parser.add_argument("--model", default=os.getenv("QWEN_TTS_MODEL"))
    parser.add_argument("--ffmpeg", default=os.getenv("FFMPEG") or shutil.which("ffmpeg"))
    parser.add_argument("--only", nargs="+", help="Cue IDs to rebuild")
    parser.add_argument("--threads", type=int, default=8)
    parser.add_argument("--jobs", type=int, choices=(1,2), default=1)
    parser.add_argument("--seed", type=int, help="Override the recorded seed for these cues")
    args = parser.parse_args()
    if not (args.cli and args.model and args.ffmpeg):
        parser.error("Supply the audio.cpp CLI, Qwen3-TTS model directory and FFmpeg with --cli, --model and --ffmpeg.")
    for name, expected in WEIGHTS.items():
        weight = Path(args.model,name)
        if not weight.is_file():
            parser.error(f"Missing {name} in the model directory.")
        signature = hashlib.sha256()
        with weight.open("rb") as file:
            for block in iter(lambda: file.read(8*1024*1024), b""):
                signature.update(block)
        if signature.hexdigest()!=expected:
            parser.error(f"{name} does not match {MODEL} at revision {REVISION}.")
    words = json.loads((ROOT/"src"/"words.json").read_text("utf-8"))
    selected = list(dict.fromkeys(args.only or words))
    if any(cue not in words for cue in selected):
        parser.error("Unknown cue ID")
    voices = ROOT/"public"/"voice"
    voices.mkdir(exist_ok=True)
    catalog_path = voices/"catalog.json"
    catalog = json.loads(catalog_path.read_text("utf-8")) if catalog_path.exists() else {
        "model": MODEL, "revision": REVISION, "speaker": VOICE, "language": "Chinese", "clips": {}
    }
    if (catalog["model"],catalog["revision"],catalog["speaker"]) != (MODEL,REVISION,VOICE):
        parser.error("Rebuild the complete voice catalog before changing the model or speaker.")
    work = ROOT/"output"/"narration"
    work.mkdir(parents=True, exist_ok=True)
    by_voice_settings = {}
    for cue in selected:
        style = STORY_STYLE if cue in STORY else BASE_STYLE
        seed = args.seed if args.seed is not None else catalog["clips"].get(cue,{}).get("seed",48)
        by_voice_settings.setdefault((style,seed),[]).append(cue)
    groups = []
    for (style,seed), cues in by_voice_settings.items():
        for i in range(min(args.jobs,len(cues))):
            groups.append((style,seed,cues[i::args.jobs]))

    with tempfile.TemporaryDirectory(dir=work) as temp:
        staging = Path(temp)

        def render(group):
            index, (style, seed, cues) = group
            texts = staging/f"text-{index}"
            wavs = staging/f"wav-{index}"
            texts.mkdir()
            wavs.mkdir()
            for cue in cues:
                (texts/(cue+".txt")).write_text(words[cue],encoding="utf-8")
            subprocess.run([
                args.cli, "--task","tts", "--family","qwen3_tts", "--model",cli_path(args.model),
                "--backend","cpu", "--threads",str(args.threads), "--load-option","qwen3_tts.weight_type=q8_0",
                "--language","Chinese", "--voice-id",VOICE, "--instruct",style, "--seed",str(seed),
                "--max-tokens","160", "--batch-text-dir",cli_path(texts), "--out-dir",cli_path(wavs),
            ], cwd=ROOT, check=True)
            entries = {}
            for cue in cues:
                wav = wavs/(cue+".wav")
                with wave.open(str(wav)) as audio:
                    duration = audio.getnframes()/audio.getframerate()
                    if audio.getframerate()!=24000 or audio.getnchannels()!=1 or not .35<duration<12.7:
                        raise ValueError(f"Unexpected audio for {cue}: {duration:.2f} seconds")
                mp3 = staging/(cue+".mp3")
                subprocess.run([
                    args.ffmpeg, "-v","error", "-y", "-i",str(wav), "-map_metadata","-1",
                    "-af","highpass=f=55,loudnorm=I=-18:TP=-2:LRA=9", "-ar","24000", "-ac","1",
                    "-codec:a","libmp3lame", "-b:a","64k", str(mp3),
                ], check=True)
                entries[cue] = {"textSha256":digest(words[cue].encode()), "audioSha256":digest(mp3.read_bytes()),
                                "seconds":round(duration,2), "seed":seed}
            return entries

        with ThreadPoolExecutor(max_workers=args.jobs) as workers:
            for entries in workers.map(render,enumerate(groups)):
                catalog["clips"].update(entries)
        for cue in selected:
            (staging/(cue+".mp3")).replace(voices/(cue+".mp3"))
        catalog["clips"] = dict(sorted(catalog["clips"].items()))
        new_catalog=staging/"catalog.json"
        new_catalog.write_bytes((json.dumps(catalog,ensure_ascii=False,indent=2)+"\n").encode("utf-8"))
        new_catalog.replace(catalog_path)
    print(f"Generated {len(selected)} Mandarin cues using {MODEL} ({VOICE}).")


if __name__ == "__main__":
    main()
