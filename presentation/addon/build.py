#!/usr/bin/env python3
"""Build the 3-slide design add-on into one self-contained HTML file.

python3 -I presentation/addon/build.py  ->  presentation/addon/diarium-design-addon.html
Inlines {{MENUBAR_CSS}} (the site's shared bar styles), {{IMG:x}} from img/ and {{FONT:path}}.
"""
import base64, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
MIME = {".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2"}

def uri(p):
    return f"data:{MIME[p.suffix]};base64,{base64.b64encode(p.read_bytes()).decode()}"

html = (HERE / "addon.src.html").read_text()
html = html.replace("{{MENUBAR_CSS}}", (ROOT / "book-site" / "src" / "menubar.css").read_text())

def sub(m):
    kind, ref = m.groups()
    p = pathlib.Path(ref) if kind == "FONT" else HERE / "img" / ref
    if not p.exists(): sys.exit(f"missing: {p}")
    return uri(p)

html = re.sub(r"\{\{(FONT|IMG):([^}]+)\}\}", sub, html)
left = re.findall(r"\{\{[A-Z_]+[:}]", html)
if left: sys.exit(f"unresolved placeholder {left[0]}")
out = HERE / "diarium-design-addon.html"
out.write_text(html)
print(f"{out}  {out.stat().st_size / 1e6:.2f} MB")
