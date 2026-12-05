#!/usr/bin/env python3
"""Build site/desk/index.html (the site root is the book, from book-site/build.py): one self-contained page (fonts, photos, sounds, credits inlined).
Run: python3 -I desktop/build.py"""
import base64, json, pathlib, re, sys
HERE = pathlib.Path(__file__).resolve().parent
MIME = {".woff2": "font/woff2", ".jpg": "image/jpeg", ".png": "image/png", ".mp3": "audio/mpeg"}
uri = lambda p: f"data:{MIME[p.suffix]};base64,{base64.b64encode(p.read_bytes()).decode()}"
def main():
    src = (HERE / "src" / "app.src.html").read_text()
    src = src.replace("{{CREDITS}}", json.dumps(json.loads((HERE / "assets" / "credits.json").read_text()), ensure_ascii=False))
    roots = {"FONT": None, "IMG": HERE / "assets" / "img", "SND": HERE / "assets" / "snd"}
    def sub(m):
        kind, ref = m.groups()
        path = pathlib.Path(ref) if roots[kind] is None else roots[kind] / ref
        if not path.exists(): sys.exit(f"missing asset: {path}")
        return uri(path)
    out = re.sub(r"\{\{(FONT|IMG|SND):([^}]+)\}\}", sub, src)
    if "{{" in out: sys.exit("unresolved placeholder")
    dst = HERE / "site" / "desk" / "index.html"; dst.parent.mkdir(parents=True, exist_ok=True)  # the book (book-site) is the site root; dst.write_text(out)
    print(f"{dst}  {dst.stat().st_size/1e6:.2f} MB")
main()
