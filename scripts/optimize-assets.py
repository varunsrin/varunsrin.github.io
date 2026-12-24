"""Refresh checked-in font subsets and lossless WebP copies. The Bun build needs neither tool."""
from pathlib import Path
import re
import subprocess
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parents[1]
fonts = root / "public/fonts"

# Keep the everyday alphabet, punctuation and accented characters used in the essays.
# style.css falls back to the full fonts for less common Latin characters.
for style in ("Regular", "Italic"):
    suffix = "-italic" if style == "Italic" else ""
    font = TTFont(fonts / f"source-serif-4-text{suffix}.woff2", recalcTimestamp=False)
    if style == "Italic":
        instantiateVariableFont(font, {"wght": 400}, inplace=True)
    options = subset.Options()
    options.layout_features += ["tnum"]
    options.name_IDs += [13, 14]
    sub = subset.Subsetter(options)
    sub.populate(unicodes=[*range(32, 127), *map(ord, " ©·ãçö–—‘’“”•…−")])
    sub.subset(font)
    # The original font's name is reserved under the OFL.
    names = {1: "Reading Serif", 2: style, 3: f"ReadingSerif-{style}", 4: f"Reading Serif {style}",
             6: f"ReadingSerif-{style}", 16: "Reading Serif", 17: style, 25: "ReadingSerif"}
    for record in font["name"].names:
        if record.nameID in names:
            record.string = names[record.nameID].encode(record.getEncoding())
    font.save(fonts / f"reading-v1{suffix}.woff2")

for post in (root / "content/essays").glob("*.md"):
    for path in re.findall(r"!\[[^\]]*\]\((/assets/[^)]+\.png)\)", post.read_text()):
        png = root / "public" / path[1:]
        webp = png.with_suffix(".webp")
        subprocess.run(["cwebp", "-quiet", "-lossless", "-z", "9", png, "-o", webp], check=True)
        if webp.stat().st_size >= png.stat().st_size:
            webp.unlink()
