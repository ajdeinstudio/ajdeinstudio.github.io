from pathlib import Path
import re
from PIL import Image, ImageOps

ROOT = Path(".")
IMAGE_ROOT = ROOT / "images"
MAX_EDGE = 1400
QUALITY = 80

# Generate lightweight WebP display copies while keeping every original JPG intact.
for source in IMAGE_ROOT.rglob("*"):
    if source.suffix.lower() != ".jpg":
        continue
    target = source.with_name(source.stem + "-thumb.webp")
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened)
        if image.mode not in ("RGB", "RGBA"):
            image = image.convert("RGB")
        image.thumbnail((MAX_EDGE, MAX_EDGE), Image.Resampling.LANCZOS)
        image.save(target, "WEBP", quality=QUALITY, method=6)

# Point page images and rotating hero highlights at WebP copies.
# Store the original JPG path on each image so the lightbox can load it on demand.
for page_name in ("index.html", "product-work.html"):
    page = ROOT / page_name
    if not page.exists():
        continue
    html = page.read_text(encoding="utf-8")
    for source in IMAGE_ROOT.rglob("*"):
        if source.suffix.lower() != ".jpg":
            continue
        original = source.as_posix()
        thumbnail = source.with_name(source.stem + "-thumb.webp").as_posix()
        html = html.replace(original, thumbnail)

    # Add original-image references to actual img src attributes only.
    def add_full_resolution(match):
        prefix, thumbnail, quote = match.groups()
        original = thumbnail[:-len("-thumb.webp")] + ".JPG"
        return f'{prefix}{thumbnail}{quote} data-full="{original}"'

    html = re.sub(
        r'(src=["\'])(images/[^"\']+-thumb\.webp)(["\'])',
        add_full_resolution,
        html,
    )
    html = html.replace(
        "photo.currentSrc || photo.src",
        "photo.dataset.full || photo.currentSrc || photo.src",
    )
    page.write_text(html, encoding="utf-8")
