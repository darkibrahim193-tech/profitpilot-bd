"""Build one self-contained HTML preview from dist-preview.

The JavaScript must stay a module script: the Vite bundle contains
import.meta, which is a syntax error in a classic script and produces a
blank page.
"""

from pathlib import Path
import base64
import re

root = Path(__file__).resolve().parent.parent
preview = root / "dist-preview"
html = (preview / "index.html").read_text()
js = next((preview / "assets").glob("*.js")).read_text()
css = next((preview / "assets").glob("*.css")).read_text()

# Inline the Latin Inter subset and remove other subset @font-face rules.
# The single-file preview therefore has no missing WOFF2 references, while
# system fonts remain the fallback if the embedded font cannot be used.
latin_font = next((preview / "assets").glob("inter-latin-wght-normal-*.woff2"), None)
if latin_font:
    encoded = base64.b64encode(latin_font.read_bytes()).decode("ascii")
    css = re.sub(
        r"url\(\./inter-latin-wght-normal-[^)]+\.woff2\)",
        f"url(data:font/woff2;base64,{encoded})",
        css,
    )
css = re.sub(
    r"@font-face\{[^}]*url\(\./inter-(?!latin-wght)[^}]+\}",
    "",
    css,
)

for pattern in [
    r'<script type="module"[^>]*></script>',
    r'<link rel="stylesheet"[^>]*>',
    r'<link rel="manifest"[^>]*>',
    r'<link rel="icon"[^>]*>',
]:
    html = re.sub(pattern, "", html)

html = html.replace("</head>", f"<style>{css}</style></head>")
html = html.replace("</body>", f'<script type="module">{js}</script></body>')

output = root.parent / "your_files" / "PROFITPILOT-BD-live-preview.html"
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(html)
print(f"{output} ({output.stat().st_size} bytes)")
