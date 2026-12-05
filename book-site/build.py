#!/usr/bin/env python3
"""Build book-site/dist/index.html: one self-contained page (fonts, images, sounds, three.js inlined).
Default: the 3D book (src/book3d.src.html + src/book3d.js, bundled with esbuild).
--2d: the earlier 2D page (src/book.src.html).
Swap any file in assets/ (for example a newly generated cover.jpg or paper.jpg) and rebuild.
Run: python3 -I book-site/build.py [--2d]"""
import base64, os, pathlib, re, subprocess, sys
HERE = pathlib.Path(__file__).resolve().parent
# three.js r184 and esbuild already live in another project's node_modules; nothing is downloaded
NODE_MODULES = pathlib.Path("/Users/marty/claude-projects/products/github-stars-analyzer/node_modules")
MIME = {".woff2": "font/woff2", ".jpg": "image/jpeg", ".png": "image/png", ".mp3": "audio/mpeg"}
uri = lambda p: f"data:{MIME[p.suffix]};base64,{base64.b64encode(p.read_bytes()).decode()}"

two_d = "--2d" in sys.argv
src = (HERE / "src" / ("book.src.html" if two_d else "book3d.src.html")).read_text()
def sub(m):
    kind, ref = m.groups()
    p = pathlib.Path(ref) if kind == "FONT" else HERE / "assets" / ref
    if not p.exists(): sys.exit(f"missing asset: {p}")
    return uri(p)
out = re.sub(r"\{\{(FONT|IMG|SND):([^}]+)\}\}", sub, src)

if not two_d:
    bundle = HERE / "build" / "book3d.bundle.js"; bundle.parent.mkdir(exist_ok=True)
    env = dict(os.environ, NODE_PATH=str(NODE_MODULES))
    subprocess.run([str(NODE_MODULES / ".bin" / "esbuild"), str(HERE / "src" / "book3d.js"), "--bundle", "--minify",
                    "--format=iife", "--target=es2020", "--legal-comments=none", f"--outfile={bundle}"], check=True, env=env)
    js = bundle.read_text()
    if "</script" in js.lower(): sys.exit("bundle contains </script")
    token = "{{JS:book3d.bundle.js}}"
    if out.count(token) != 1: sys.exit("JS placeholder missing")
    head, tail = out.split(token)
    if "{{" in head + tail: sys.exit("unresolved placeholder")
    out = head + js + tail
elif "{{" in out: sys.exit("unresolved placeholder")

dst = HERE / "dist" / "index.html"; dst.parent.mkdir(exist_ok=True); dst.write_text(out)
print(f"{dst}  {dst.stat().st_size/1e6:.2f} MB")
site = HERE.parent / "desktop" / "site" / "index.html"   # the live site root
site.write_bytes(dst.read_bytes()); print(f"copied to {site}")
