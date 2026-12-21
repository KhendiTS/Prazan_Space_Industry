#!/usr/bin/env bash
# Génère docs/tutoriel.html: une page autonome (images intégrées) à partager sans le dépôt.
# Usage: bash docs/build-tutoriel-html.sh   (nécessite pandoc et python3 avec Pillow)
set -euo pipefail
export LC_ALL=C.UTF-8
cd "$(dirname "$0")"
tmp="$(mktemp -d)"
mkdir -p "$tmp/images"
python3 - "$tmp" <<'PY'
import sys, glob, os
from PIL import Image
tmp = sys.argv[1]
for f in glob.glob("images/*.png"):
    Image.open(f).convert("RGB").save(os.path.join(tmp, "images", os.path.basename(f)[:-4] + ".webp"), quality=84, method=6)
PY
sed -E 's#\((images/[^)]+)\.png\)#(\1.webp)#g' TUTORIEL.md > "$tmp/TUTORIEL.md"
cat > "$tmp/style.css" <<'CSS'
:root { color-scheme: light dark; }
body { font: 17px/1.6 system-ui, "Segoe UI", sans-serif; max-width: 980px; margin: 0 auto; padding: 2rem 1.2rem 4rem; color: #1b2230; background: #f5f7fb; }
h1, h2, h3 { color: #0d2a4a; line-height: 1.25; }
h1 { border-bottom: 3px solid #ffb020; padding-bottom: .3rem; margin-top: 3rem; }
h2 { margin-top: 2.6rem; border-bottom: 1px solid #c9d3e3; padding-bottom: .2rem; }
img { max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 4px 18px #0006; margin: .8rem 0; display: block; }
blockquote { margin: 1rem 0; padding: .6rem 1rem; background: #fff6e0; border-left: 5px solid #ffb020; border-radius: 4px; }
table { border-collapse: collapse; width: 100%; margin: 1rem 0; font-size: .95rem; background: #fff; }
th, td { border: 1px solid #c9d3e3; padding: .45rem .6rem; text-align: left; vertical-align: top; }
th { background: #e6edf8; }
code { background: #e6edf8; padding: 0 .3em; border-radius: 3px; }
ol li, ul li { margin: .25rem 0; }
a { color: #0b61c4; }
nav#TOC { background: #fff; border: 1px solid #c9d3e3; border-radius: 8px; padding: .6rem 1.2rem; }
@media (prefers-color-scheme: dark) {
  body { color: #dbe4f3; background: #0c1220; }
  h1, h2, h3 { color: #9cc7ff; } h2 { border-color: #2b3a55; }
  blockquote { background: #2a2312; } th { background: #1b2740; } table, nav#TOC { background: #111a2e; }
  th, td, nav#TOC { border-color: #2b3a55; } code { background: #1b2740; } a { color: #7db6ff; }
}
@media print { body { background: #fff; color: #000; max-width: none; } img { box-shadow: none; border: 1px solid #aaa; break-inside: avoid; } h1 { break-before: page; } }
CSS
pandoc "$tmp/TUTORIEL.md" --resource-path="$tmp" -f gfm -t html5 --standalone --embed-resources \
  --metadata pagetitle="Prazan Space Industry: tutoriel illustré" --metadata lang=fr \
  -c "$tmp/style.css" -o tutoriel.html
rm -rf "$tmp"
echo "docs/tutoriel.html: $(du -h tutoriel.html | cut -f1)"
