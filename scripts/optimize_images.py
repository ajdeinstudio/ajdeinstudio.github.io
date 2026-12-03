from pathlib import Path
import re
from PIL import Image, ImageOps

ROOT = Path(".")
IMAGE_ROOT = ROOT / "images"
MAX_EDGE = 1400
QUALITY = 80
originals = {}
for source in sorted(IMAGE_ROOT.rglob("*")):
    if not source.is_file() or source.suffix.lower() != ".jpg":
        continue
    target = source.with_name(source.stem + "-thumb.webp")
    originals[target.as_posix()] = source.as_posix()
    if not target.exists() or target.stat().st_size == 0:
        with Image.open(source) as opened:
            image = ImageOps.exif_transpose(opened)
            if image.mode not in ("RGB", "RGBA"):
                image = image.convert("RGB")
            image.thumbnail((MAX_EDGE, MAX_EDGE), Image.Resampling.LANCZOS)
            image.save(target, "WEBP", quality=QUALITY, method=6)

# Replace original paths in display references, then restore exactly one
# data-full attribute per image using the actual case-sensitive filename.
for page_name in ("index.html", "product-work.html"):
    page = ROOT / page_name
    if not page.exists():
        continue
    html = page.read_text(encoding="utf-8")
    for thumbnail, original in originals.items():
        html = html.replace(original, thumbnail)

    def repair_img(match):
        tag = match.group(0)
        src = re.search(r'\bsrc=["\']([^"\']+)["\']', tag)
        if not src or src.group(1) not in originals:
            return tag
        tag = re.sub(r'\sdata-full=["\'][^"\']*["\']', "", tag)
        return tag[:-1] + ' data-full="' + originals[src.group(1)] + '">'

    html = re.sub(r'<img\b[^>]*>', repair_img, html, flags=re.I)
    html = re.sub(r'(?:photo\.dataset\.full \|\| ){2,}', 'photo.dataset.full || ', html)
    page.write_text(html, encoding="utf-8")
