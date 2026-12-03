"""Generate the small pictures used on destination and room buttons (requires Pillow)."""

from pathlib import Path
from PIL import Image

rooms = Path(__file__).resolve().parents[1] / "public" / "rooms"
previews = rooms / "previews"
previews.mkdir(exist_ok=True)

for source in sorted(rooms.glob("*-[0-9]*.webp")):
    with Image.open(source) as picture:
        picture.thumbnail((400, 300), Image.Resampling.LANCZOS)
        picture.save(previews / source.name, "WEBP", quality=73, method=6)
