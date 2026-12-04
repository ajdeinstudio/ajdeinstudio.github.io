"""Generate web-sized assets without changing or removing the original photographs."""
from pathlib import Path
import re
from PIL import Image, ImageOps, ImageCms
from io import BytesIO

ROOT = Path(".")
IMAGE_ROOT = ROOT / "images"
variants = {}
# Existing thumbnails retain their original settings; add responsive and
# high-quality screen versions only once. Originals are never overwritten.
for source in sorted(IMAGE_ROOT.rglob("*")):
    if not source.is_file() or source.suffix.lower() not in (".jpg", ".jpeg"):
        continue
    thumb = source.with_name(source.stem + "-thumb.webp")
    small = source.with_name(source.stem + "-small.webp")
    screen = source.with_name(source.stem + "-screen.webp")
    jobs = [(thumb, 1400, 80), (small, 720, 82), (screen, 2560, 88)]
    missing = [(target, edge, quality) for target, edge, quality in jobs
               if not target.exists() or target.stat().st_size == 0
               or target.stat().st_mtime < source.stat().st_mtime and target.stat().st_size == 0]
    if missing:
        with Image.open(source) as opened:
            image = ImageOps.exif_transpose(opened)
            # Honour embedded colour profiles; export browser-friendly sRGB.
            profile = image.info.get("icc_profile")
            if profile:
                try:
                    image = ImageCms.profileToProfile(
                        image, ImageCms.ImageCmsProfile(BytesIO(profile)),
                        ImageCms.createProfile("sRGB"), outputMode="RGB")
                except (OSError, ValueError, ImageCms.PyCMSError):
                    image = image.convert("RGB")
            elif image.mode != "RGB":
                image = image.convert("RGB")
            for target, edge, quality in missing:
                resized = image.copy()
                resized.thumbnail((edge, edge), Image.Resampling.LANCZOS)
                resized.save(target, "WEBP", quality=quality, method=5)
    with Image.open(thumb) as im:
        thumb_width = im.width
    with Image.open(small) as im:
        small_width = im.width
    variants[thumb.as_posix()] = {
        "thumb": thumb.as_posix(), "small": small.as_posix(),
        "screen": screen.as_posix(), "original": source.as_posix(),
        "thumb_width": thumb_width, "small_width": small_width,
    }
    variants[source.as_posix()] = variants[thumb.as_posix()]

# Limit edits to actual image tags. Never perform global filename replacements
# that could alter scripts, full-resolution links or other attributes.
for page_name in ("index.html", "product-work.html"):
    page = ROOT / page_name
    if not page.exists():
        continue
    html = page.read_text(encoding="utf-8")
    def update_img(match):
        tag = match.group(0)
        src = re.search(r'\bsrc=["\x27]([^"\x27]+)["\x27]', tag)
        if not src or src.group(1) not in variants:
            return tag
        entry = variants[src.group(1)]
        hero = "hero-highlight-image" in tag
        tag = tag[:src.start(1)] + entry["thumb"] + tag[src.end(1):]
        tag = re.sub(r'\s(?:data-full|data-screen|srcset|sizes)=["\x27][^"\x27]*["\x27]', "", tag)
        attrs = ' data-full="' + entry["original"] + '"'
        if not hero:
            attrs += ' data-screen="' + entry["screen"] + '"'
        if not hero or "hero-highlight-front" in tag:
            if entry["small_width"] < entry["thumb_width"]:
                if hero:
                    sizes = "(max-width: 700px) 68vw, 32vw"
                else:
                    sizes = "(max-width: 700px) 82vw, 34vw" if page_name == "product-work.html" else "(max-width: 700px) 31vw, 16vw"
                attrs += (' srcset="' + entry["small"] + ' ' + str(entry["small_width"]) + 'w, '
                          + entry["thumb"] + ' ' + str(entry["thumb_width"]) + 'w" sizes="' + sizes + '"')
        return tag[:-1] + attrs + ">"
    html = re.sub(r'<img\b[^>]*>', update_img, html, flags=re.I)
    page.write_text(html, encoding="utf-8")

print(f"Prepared {len(variants)//2} portfolio photographs (originals preserved).")
