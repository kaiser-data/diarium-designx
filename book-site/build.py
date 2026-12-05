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
    html = html.replace("{{MENUBAR_CSS}}", (HERE / "src" / "menubar.css").read_text())  # shared menu bars (leather / metal)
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

# page 2: the partner's Type Recorder, patched so its cassettes are the diaries (ElevenLabs summaries + your own recordings)
RECORDER_SRC = HERE.parent / "page2-design" / "Type Recorder" / "Type-Recorder.html"
def build_recorder():
    if not RECORDER_SRC.exists(): print("recorder: design not found, skipped"); return
    s = RECORDER_SRC.read_text()
    def rep(a, b, count=1):
        nonlocal s
        if s.count(a) != count: sys.exit(f"recorder patch failed ({s.count(a)}x): {a[:70]}")
        s = s.replace(a, b)
    rep('<html lang="cs">', '<html lang="en">'); rep("<title>Type Recorder</title>", "<title>Diarium · Tape recorder</title>")
    a = s.index("const library=["); b = s.index("];", a) + 2
    s = s[:a] + """const library=[
    ['Italy by train','Jun 2026',0x2e4a37,'#2e4a37'],
    ['Lisboa','Mar 2026',0xb4573b,'#a84e33'],
    ['Iceland','Sep 2025',0x26344f,'#26344f'],
    ['First year in Berlin','2025',0xc7a24f,'#9a7a2a'],
    ['My tape','record here',0xd9d2bf,'#6b6250']
  ];""" + s[b:]
    for cz, en in [("Interaktivní kazetový rekordér", "Tape recorder with Mika's diaries"), ("Otevřít krytku mazání", "Open the delete guard"), ("Přetočit vpřed", "Fast forward"),
                   ("Přetočit zpět", "Rewind"), ("Spustit demo nahrávání", "Record"), ("Vymazat záznam", "Delete recording"), ("Zasunout kazetu", "Insert cassette"),
                   ("Vysunout kazetu", "Eject cassette"), ('aria-label="Pozastavit"', 'aria-label="Play or pause"'),
                   ("Předchozí kazeta", "Previous cassette"), ("Další kazeta", "Next cassette"), ("Demo ovládání", "Tape recorder"),
                   ("Demo záznam vymazán", "Recording erased"), ("Kazeta je vložená", "Cassette inserted"), ("Kazeta je vysunutá", "Cassette ejected"),
                   ("Krytka mazání otevřená", "Delete guard open"), ("Nejdřív zasuň kazetu", "Insert a cassette first"), ("Probíhá demo nahrávání", "Recording"),
                   ("Přetáčení vpřed", "Fast forward"), ("Přetáčení zpět", "Rewinding"), ("'Pozastaveno'", "'Paused'"), ("'Vložit · '", "'Insert · '"),
                   ("Tažením nakloníš rekordér. Klepnutím na sklo vysuneš kazetu.", "Click the glass lid to change the cassette."),
                   ("Vyber kazetu přejetím nebo klepnutím na náhled. Klepnutím na velkou kazetu ji vložíš.", "Swipe or click to pick a diary, click the big cassette to insert it."),
                   ("'cs-CZ'", "'de-DE'")]:
        if cz in s: s = s.replace(cz, en)
    # ▶Ⅱ plays: the tape logic gets the keys first, the deck shows a play state
    rep("const action=key.dataset.action;\n  setMode(action);", "const action=key.dataset.action;\n  if(window.TAPE&&window.TAPE.key(action))return;\n  setMode(action);")
    rep("case 'record':elapsed+=seconds;end=Math.max(end,elapsed);break;", "case 'play':elapsed=window.TAPE?window.TAPE.time():elapsed+seconds;break;\n    case 'record':elapsed+=seconds;end=Math.max(end,elapsed);break;")
    rep("scene.addEventListener('click',event=>{if(suppressClick && event.detail){event.stopImmediatePropagation();suppressClick=false}},true);",
        "scene.addEventListener('click',event=>{if(suppressClick && event.detail){event.stopImmediatePropagation();suppressClick=false}},true);\n"
        "window.REC={setMode,get mode(){return mode},get elapsed(){return elapsed},set elapsed(v){elapsed=v;renderTime()},get end(){return end},set end(v){end=v},status:t=>{status.textContent=t},current:()=>ejected?-1:0};")
    rep("['DELETE','◀◀','▶▶','Ⅱ','REC']", "['DELETE','◀◀','▶▶','▶Ⅱ','REC']")
    rep("({record:'●',pause:'Ⅱ',back:'◀◀',forward:'▶▶'})", "({record:'●',pause:'Ⅱ',play:'▶',back:'◀◀',forward:'▶▶'})")
    rep("const pressed=key.action===mode||key.action===held;", "const pressed=key.action===mode||(mode==='play'&&key.action==='pause')||key.action===held;")
    rep("suppressClick=false;toggleTape();clickSound(true);updateGallery();", "suppressClick=false;toggleTape();clickSound(true);updateGallery();\n    if(window.TAPE)ejected?window.TAPE.ejected(chosen):window.TAPE.inserted(chosen);")
    rep("  function activate(action){", "  window.REC.current=()=>ejected?-1:chosen;\n  function activate(action){")
    ui = (HERE / "src" / "recorder-ui.html").read_text()
    js = (HERE / "src" / "recorder-tape.js").read_text()
    rep("</html>", ui + "\n<script>\n" + js + "\n</script>\n</html>")
    s = inline_assets(s)
    write("recorder/index.html", s)
    adir = DIST / "recorder" / "audio"; adir.mkdir(parents=True, exist_ok=True)
    for f in (HERE / "assets" / "tape").glob("*.mp3"): shutil.copyfile(f, adir / f.name)

if "--2d" not in sys.argv: build_recorder()

# copy into the live site folder, keeping desk/ (built separately) untouched
for p in list(DIST.rglob("*.html")) + list(DIST.rglob("*.mp3")):
    dst = SITE / p.relative_to(DIST); dst.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(p, dst)
print(f"copied to {SITE}")
