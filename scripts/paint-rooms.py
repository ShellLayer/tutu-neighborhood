"""Repaint the 57 photographic room renders in the storybook watercolour
style. Geometry, furniture positions and dimensions stay untouched, so the
activity hot-spots in src/indoors.ts keep working.

Run from the repository root: python scripts/paint-rooms.py
Originals are copied to output/audit/rooms-original/ before the first run.
"""
import shutil
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOMS = Path("public/rooms")
PREVIEWS = ROOMS / "previews"
BACKUP = Path("output/audit/rooms-original")
PLACES = {
    "home", "school", "grand", "mall", "market", "supermarket", "hospital",
    "restaurant", "plaza", "bisha", "ersha", "kidspark", "stadium", "woods",
    "botanic", "ocean", "museum", "theater", "gallery",
}


def paper(height, width, strength=0.05, seed=11):
    rng = np.random.default_rng(seed)
    small = rng.normal(0, 1, (max(2, height // 8), max(2, width // 8))).astype(np.float32)
    noise = cv2.resize(small, (width, height), interpolation=cv2.INTER_CUBIC)
    noise = cv2.GaussianBlur(noise, (0, 0), 1.0)
    noise = (noise - noise.min()) / (noise.max() - noise.min() + 1e-6)
    return (1 - strength + noise * 2 * strength).astype(np.float32)


def paint(image):
    height, width = image.shape[:2]
    flattened = cv2.pyrMeanShiftFiltering(image, 10, 24)
    quantized = Image.fromarray(cv2.cvtColor(flattened, cv2.COLOR_BGR2RGB))
    quantized = quantized.quantize(colors=64, method=Image.Quantize.MEDIANCUT).convert("RGB")
    quantized = cv2.cvtColor(np.array(quantized), cv2.COLOR_RGB2BGR)
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 45, 110)
    edges = cv2.GaussianBlur(edges, (3, 3), 0).astype(np.float32) / 255
    edge_layer = 1 - edges * 0.14
    painted = (quantized.astype(np.float32) * edge_layer[..., None]).astype(np.uint8)
    hsv = cv2.cvtColor(painted, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 1] = np.clip(hsv[..., 1] * 1.04, 0, 255)
    painted = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32)
    blue, green, red = cv2.split(painted)
    blue *= 1.02
    green *= 1.005
    red *= 0.985
    painted = np.clip(cv2.merge([blue, green, red]) * paper(height, width)[..., None], 0, 255)
    return painted.astype(np.uint8)


def main():
    BACKUP.mkdir(parents=True, exist_ok=True)
    for source in sorted(ROOMS.glob("*.webp")):
        # Only repaint room renders. tutu*.webp are transparent character
        # sprites and must keep their alpha channel.
        if source.stem.split("-")[0] not in PLACES:
            continue
        backup = BACKUP / source.name
        if not backup.exists():
            shutil.copy2(source, backup)
        original = source.stat().st_size
        image = cv2.imread(str(source), cv2.IMREAD_COLOR)
        painted = paint(image)
        cv2.imwrite(str(source), painted, [cv2.IMWRITE_WEBP_QUALITY, 92])
        preview = cv2.resize(painted, (400, 222), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(PREVIEWS / source.name), preview, [cv2.IMWRITE_WEBP_QUALITY, 88])
        print(f"{source.name}: {original // 1024} KB -> {source.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
