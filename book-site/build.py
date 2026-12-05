#!/usr/bin/env python3
"""Build the Diarium book site: self-contained pages (fonts, images, sounds, three.js inlined).
  dist/index.html            Italy by train (the first diary, site root)
  dist/b/<id>/index.html     every other diary in src/books/
  dist/shelf/index.html      the bookshelf with all diaries
Each diary is src/books/<id>.js: its look, its content and its images ("assets").
--2d: build only the earlier 2D page (src/book.src.html) as dist/index.html.
Everything is then copied into desktop/site/ (the live site); desktop/site/desk/ is left alone.
Run: python3 -I book-site/build.py [--2d]"""
import base64, json, os, pathlib, re, shutil, subprocess, sys
HERE = pathlib.Path(__file__).resolve().parent
NODE_MODULES = pathlib.Path("/Users/marty/claude-projects/products/github-stars-analyzer/node_modules")  # three r184 + esbuild
MIME = {".woff2": "font/woff2", ".jpg": "image/jpeg", ".png": "image/png", ".mp3": "audio/mpeg", ".webp": "image/webp"}
DIST, SITE = HERE / "dist", HERE.parent / "desktop" / "site"
FIRST = "italy"
uri = lambda p: f"data:{MIME[p.suffix]};base64,{base64.b64encode(p.read_bytes()).decode()}"

def inline_assets(html):
    def sub(m):
        kind, ref = m.groups()
        p = pathlib.Path(ref) if kind == "FONT" else HERE / "assets" / ref
        if not p.exists(): sys.exit(f"missing asset: {p}")
        return uri(p)
    return re.sub(r"\{\{(FONT|IMG|SND):([^}]+)\}\}", sub, html)

def bundle(entry):
    out = HERE / "build" / f"{entry}.bundle.js"; out.parent.mkdir(exist_ok=True)
    subprocess.run([str(NODE_MODULES / ".bin" / "esbuild"), str(HERE / "src" / f"{entry}.js"), "--bundle", "--minify", "--format=iife",
                    "--target=es2020", "--legal-comments=none", "--log-level=warning", f"--outfile={out}"],
                   check=True, env=dict(os.environ, NODE_PATH=str(NODE_MODULES)))
    js = out.read_text()
    if "</script" in js.lower(): sys.exit(f"{entry} bundle contains </script")
    return js

def finish(html, js_token, js, extra):
    """Inline images/fonts, then the scripts (after the placeholder check, since scripts may contain '{{')."""
    html = inline_assets(html)
    for k, v in extra.items(): html = html.replace(k, v)
    if html.count(js_token) != 1: sys.exit(f"{js_token} missing")
    head, tail = html.split(js_token)
    for t in (head, tail):
        left = re.findall(r"\{\{[A-Z_]+[:}]", t)
        if left: sys.exit(f"unresolved placeholder {left[0]}")
    return head + js + tail

def book_assets(src):
    m = re.search(r"assets:\s*(\{[^}]*\})", src)
    return json.loads(m.group(1)) if m else {}

def write(rel, html):
    dst = DIST / rel; dst.parent.mkdir(parents=True, exist_ok=True); dst.write_text(html)
    print(f"{rel:28s} {dst.stat().st_size/1e6:.2f} MB")

if "--2d" in sys.argv:
    write("index.html", inline_assets((HERE / "src" / "book.src.html").read_text()))
else:
    books = {p.stem: p.read_text() for p in sorted((HERE / "src" / "books").glob("*.js"))}
    viewer_js, shelf_js = bundle("book3d"), bundle("shelf")
    template = (HERE / "src" / "book3d.src.html").read_text()
    for bid, src in books.items():
        rel, root = ("index.html", "") if bid == FIRST else (f"b/{bid}/index.html", "../../")
        imgs = "".join(f'<img data-k="{k}" src="{{{{IMG:{f}}}}}" alt="">' for k, f in book_assets(src).items())
        html = template.replace("{{BOOK_ASSETS}}", imgs).replace("{{ROOT}}", root)
        write(rel, finish(html, "{{JS:book3d.bundle.js}}", viewer_js, {"{{BOOK_JS}}": src}))
    shelf = (HERE / "src" / "shelf.src.html").read_text().replace("{{ROOT}}", "../")
    write("shelf/index.html", finish(shelf, "{{JS:shelf.bundle.js}}", shelf_js, {"{{BOOKS_JS}}": "\n".join(books.values())}))

# copy into the live site folder, keeping desk/ (built separately) untouched
for p in DIST.rglob("*.html"):
    dst = SITE / p.relative_to(DIST); dst.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(p, dst)
print(f"copied to {SITE}")
