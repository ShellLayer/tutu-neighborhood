"""Render the three original instrumental records for the home turntable."""
import argparse
from array import array
from math import exp, pi, sin
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import wave

RATE = 22050
DEST = Path(__file__).resolve().parents[1] / "public" / "music"
# Each pair is one bar of melody (MIDI notes) and its accompanying bass.
SCORES = {
    "morning": (.40, [
        ([72, 76, 79, 76], 48), ([74, 77, 81, 0], 50),
        ([79, 76, 74, 72], 53), ([71, 74, 79, 0], 55),
        ([76, 79, 84, 81], 48), ([77, 74, 77, 79], 50),
        ([81, 79, 74, 71], 55), ([72, 0, 0, 0], 48)]),
    "rain": (.37, [
        ([76, 0, 83, 79], 52), ([74, 81, 0, 78], 50),
        ([71, 78, 74, 0], 47), ([76, 79, 0, 83], 52),
        ([79, 86, 83, 0], 55), ([81, 0, 78, 74], 50),
        ([78, 74, 71, 0], 47), ([76, 0, 0, 0], 52)]),
    "night": (.64, [
        ([69, 72, 76], 45), ([74, 0, 72], 50),
        ([67, 71, 74], 43), ([72, 0, 0], 48),
        ([69, 72, 77], 41), ([76, 74, 72], 50),
        ([71, 67, 0], 43), ([72, 0, 0], 48)]),
}


def find_ffmpeg(explicit):
    if explicit:
        return explicit
    found = shutil.which("ffmpeg")
    if found:
        return found
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def render(name, beat, bars, ffmpeg):
    score_length = 2 * sum(len(melody) for melody, _ in bars) * beat
    samples = [0.0] * int((score_length + 1.5) * RATE)

    def tone(at, pitch, length, volume, bass=False):
        if not pitch:
            return
        start = round(at * RATE)
        count = min(round(length * RATE), len(samples) - start)
        freq = 2 * pi * 440 * 2 ** ((pitch - 69) / 12)
        for i in range(count):
            t = i / RATE
            angle = t * freq
            if bass or name == "night":
                partials = sin(angle) + .16 * sin(angle * 2)
            elif name == "rain":
                partials = sin(angle) + .27 * sin(angle * 2.98) * exp(-8*t)
            else:
                partials = sin(angle) + .24 * sin(angle * 2) + .10 * sin(angle * 3)
            attack = min(1.0, t / (.065 if bass else .018))
            tail = min(1.0, (count - i) / (RATE * .14))
            envelope = attack * tail * exp(-t * (1.8 if bass else 3))
            samples[start+i] += partials * envelope * volume

    cursor = 0
    for bar, (melody, bass) in enumerate(bars * 2):
        start = cursor * beat
        tone(start, bass, 2.1 * beat, .14, True)
        tone(start + beat, bass+7, 1.6 * beat, .095, True)
        if bar >= len(bars):
            tone(start + 1.5 * beat, bass+12, 1.2 * beat, .066)
        for pitch in melody:
            tone(cursor*beat, pitch, beat*2.2, .38)
            cursor += 1
    pcm = array("h", (round(30000 * x) for x in samples))
    if sys.byteorder != "little":
        pcm.byteswap()
    with tempfile.TemporaryDirectory() as tmp:
        wav_path = Path(tmp) / f"{name}.wav"
        with wave.open(str(wav_path), "wb") as out:
            out.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
            out.writeframes(pcm.tobytes())
        mp3_path = DEST / f"{name}.mp3"
        subprocess.run(
            [ffmpeg, "-y", "-hide_banner", "-loglevel", "error", "-i", str(wav_path), "-c:a", "libmp3lame", "-q:a", "2", str(mp3_path)],
            check=True,
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Render home turntable MP3 records.")
    parser.add_argument("--ffmpeg", help="Path to ffmpeg executable")
    args = parser.parse_args()
    ffmpeg = find_ffmpeg(args.ffmpeg)
    if not ffmpeg:
        raise SystemExit("ffmpeg not found. Pass --ffmpeg /path/to/ffmpeg or install imageio-ffmpeg.")
    DEST.mkdir(parents=True, exist_ok=True)
    for record, (beat, bars) in SCORES.items():
        render(record, beat, bars, ffmpeg)
