"""Assemble the static museum from its tracked artwork and latest pages."""
import base64
import hashlib
from io import BytesIO
from pathlib import Path
import re
import shutil
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "dist"
ASSETS = OUT / "assets"
SOURCE = ROOT / "RAYAN_site_payload.zip"
STARS = ROOT / ".site-assets/stars-v71.zip.b64"

# Publish only site files. Never extract an archive member as an arbitrary path.
if OUT.exists():
    shutil.rmtree(OUT)
shutil.copytree(ROOT / "assets", ASSETS)
for page in ROOT.glob("*.html"):
    shutil.copy2(page, OUT / page.name)


def unpack_images(archive, destination, pattern):
    with ZipFile(archive) as z:
        for entry in z.infolist():
            name = entry.filename[2:] if entry.filename.startswith("./") else entry.filename
            if not re.fullmatch(pattern, name):
                continue
            path = destination / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(z.read(entry))


unpack_images(SOURCE, OUT, r"assets/images/(?:curated/)?[\w.-]+\.webp")
unpack_images(BytesIO(base64.b64decode(STARS.read_bytes())),
              ASSETS / "images/curated", r"star[\w-]+\.webp")

# Validate actual references, including the archive, check-in and CSS backgrounds.
# Fingerprint URLs so a previous missing response cannot mask a restored work.
versions = {}
image_re = re.compile(r"(?<![\w/])(?:assets/)?images/[\w/-]+\.webp(?:\?v=[\w.-]+)?")
asset_re = re.compile(r"assets/[\w.-]+\.(?:css|js)(?:\?v=[\w.-]+)?")

def versioned(match):
    url = match.group().split("?")[0]
    path = (OUT if url.startswith("assets/") else ASSETS) / url
    if path not in versions:
        data = path.read_bytes()
        if path.suffix == ".webp" and (data[:4] != b"RIFF" or data[8:12] != b"WEBP"):
            raise ValueError(f"Invalid artwork: {path.name}")
        versions[path] = hashlib.sha256(data).hexdigest()[:12]
    return f"{url}?v={versions[path]}"


for path in [*ASSETS.glob("*.css"), ASSETS / "app.js", *OUT.glob("*.html")]:
    html = image_re.sub(versioned, path.read_text(encoding="utf-8"))
    if path.suffix == ".html":
        html = asset_re.sub(versioned, html)
    path.write_text(html, encoding="utf-8")

print("Verified", sum(p.suffix == ".webp" for p in versions), "referenced artwork files")
