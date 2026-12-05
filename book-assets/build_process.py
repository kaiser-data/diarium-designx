#!/usr/bin/env python3
"""Render steps.json + the step images into one self-contained page: book-assets/process.html"""
import base64, html, io, json, pathlib
from PIL import Image
HERE = pathlib.Path(__file__).resolve().parent
FONTS = pathlib.Path.home() / ".claude/skills/martin-uix/assets/fonts"
font = lambda f: "data:font/woff2;base64," + base64.b64encode((FONTS / f).read_bytes()).decode()
def img(rel, w=900):
    im = Image.open(HERE / rel).convert("RGB"); im.thumbnail((w, w))
    b = io.BytesIO(); im.save(b, "JPEG", quality=80, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
e = lambda s: html.escape(s, quote=True)
D = json.loads((HERE / "steps.json").read_text())
VERD = {"keep": ("Kept", "k"), "replaced": ("Replaced in the next pass", "r"), "rejected": ("Rejected", "x")}
secs = []
for st in D["steps"]:
    cards = []
    for it in st["items"]:
        v, cls = VERD[it["verdict"]]
        ref = f'<p class="ref">Reference: {e(it["ref"])}</p>' if it.get("ref") else ""
        cards.append(f'''<article class="card {cls}"><figure><img src="{img(it["img"])}" alt="{e(it["name"])}" loading="lazy"></figure>
<div class="body"><div class="head"><h3>{e(it["name"])}</h3><span class="v">{v}</span></div><p class="note">{e(it["note"])}</p>{ref}
<details><summary>Prompt</summary><p class="prompt">{e(it["prompt"])}</p></details>
<button class="cp" data-text="{e(it["prompt"])}">Copy prompt</button></div></article>''')
    secs.append(f'<section class="step" id="{st["id"]}"><h2>{e(st["title"])}</h2><p class="why">{e(st["why"])}</p><div class="grid">{"".join(cards)}</div></section>')
web = "".join(f'<figure class="shot"><img src="{img("step3/"+f, 1400)}" alt="{e(c)}" loading="lazy"><figcaption>{e(c)}</figcaption></figure>' for f, c in [
    ("closed-web.jpg", "Closed: the aged cover, page edges, the room out of focus."),
    ("open-web.jpg", "Open: the aged spread photo, with the spine solid in the middle."),
    ("curl-web.jpg", "Turning: a live page curl. The lifted back uses the aged paper texture."),
    ("day-web.jpg", "A day: handwriting, typed lines and the taped photo on the photographed paper.")])
rules = "".join(f"<li><b>{e(a)}.</b> {e(b)}</li>" for a, b in D["rules"])
srcs = "".join(f'<li><a href="{e(u)}">{e(t)}</a></li>' for t, u in D["sources"])
nav = "".join(f'<a href="#{s["id"]}">{e(s["title"].split(" · ")[0])}</a>' for s in D["steps"]) + '<a href="#step3">Step 3</a><a href="#iterate">How to iterate</a>'
cli = '''./book-assets/gen.sh book-assets/step1 paper "Seamless tileable texture of OLD cream writing paper ..."
./book-assets/gen.sh book-assets/step2 cover "Edit of reference 1 ... keep EXACTLY ..." book-assets/step2/cover.jpg book-assets/step1b/leather-aged-v2.jpg'''
page = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Diarium book, step by step</title>
<style>
/* VOICE: a maker's notebook: what we asked for, what came back, what we kept
   IDEA: contact sheets from a photo shoot, one strip per pass
   PICTURE: the generated images themselves, large
   COLOUR and TYPE: warm dark like the room, cream cards; Fraunces titles, Special Elite labels
   LAYOUT: one column of passes, image cards in a grid, the website at the end */
@font-face{{font-family:Fraunces;src:url({font("fraunces-var.woff2")}) format("woff2");font-weight:100 900}}
@font-face{{font-family:"Special Elite";src:url({font("special-elite-400.woff2")}) format("woff2")}}
@font-face{{font-family:"Public Sans";src:url({font("public-sans-400.woff2")}) format("woff2");font-weight:400}}
@font-face{{font-family:"Public Sans";src:url({font("public-sans-600.woff2")}) format("woff2");font-weight:600}}
:root{{color-scheme:dark;--bg:#1a130d;--bg2:#241a12;--line:#3a2c20;--ink:#f1e6cf;--mute:#b9a98d;--paper:#efe3c8;--pen:#2b2118;--honey:#f1d667;--ok:#9ccb86;--no:#f19b84}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Public Sans",system-ui,sans-serif;overflow-x:clip}}
::selection{{background:var(--honey);color:var(--pen)}}
:focus-visible{{outline:2px solid var(--honey);outline-offset:3px}}
a{{color:var(--ink);text-underline-offset:3px}}
header,main,footer{{max-width:1240px;margin:0 auto;padding:0 max(5vw,16px)}}
header{{padding-top:clamp(28px,5vw,64px)}}
h1{{font-family:Fraunces,serif;font-weight:560;font-size:clamp(34px,5vw,52px);line-height:1.05;letter-spacing:-.02em;margin:0;text-wrap:balance}}
.lede{{color:var(--mute);max-width:68ch;margin:14px 0 0;font-size:17px}}
nav{{position:sticky;top:0;z-index:5;background:rgba(26,19,13,.95);border-bottom:1px solid var(--line);margin-top:26px}}
nav .in{{max-width:1240px;margin:0 auto;padding:10px max(5vw,16px);display:flex;gap:6px;overflow-x:auto}}
nav a{{flex:none;text-decoration:none;color:var(--mute);font-size:14px;padding:6px 12px;border-radius:16px}}
nav a:hover{{background:var(--bg2);color:var(--ink)}}
.step{{padding-top:44px}}
h2{{font-family:Fraunces,serif;font-weight:560;font-size:30px;margin:0;letter-spacing:-.01em}}
.why{{color:var(--mute);max-width:70ch;margin:6px 0 18px}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:18px}}
.card{{background:var(--bg2);border-radius:10px;overflow:hidden;display:flex;flex-direction:column}}
.card figure{{margin:0;background:#120d09;aspect-ratio:4/3;display:grid;place-items:center}}
.card figure img{{width:100%;height:100%;object-fit:contain}}
.card.x figure img{{opacity:.75}}
.body{{padding:14px 16px 16px;display:flex;flex-direction:column;gap:8px;flex:1}}
.head{{display:flex;justify-content:space-between;align-items:baseline;gap:10px}}
.card h3{{margin:0;font-family:Fraunces,serif;font-weight:560;font-size:20px}}
.v{{font-family:"Special Elite",monospace;font-size:12px;white-space:nowrap}}
.k .v{{color:var(--ok)}}.r .v{{color:var(--honey)}}.x .v{{color:var(--no)}}
.note{{margin:0;font-size:15px}}
.ref{{margin:0;font-family:"Special Elite",monospace;font-size:12px;color:var(--mute)}}
details summary{{cursor:pointer;color:var(--mute);font-size:14px}}
.prompt{{margin:8px 0 0;padding:10px 12px;background:var(--paper);color:var(--pen);border-radius:4px;font:13.5px/1.5 "Special Elite",monospace}}
.cp{{align-self:flex-start;margin-top:auto;height:44px;padding:0 18px;border:0;border-radius:22px;background:var(--paper);color:var(--pen);font:600 14px "Public Sans",sans-serif;cursor:pointer}}
.cp:hover{{background:#fff}}.cp.done{{background:var(--ok)}}
.shots{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}}
.shot{{margin:0}}.shot img{{width:100%;border-radius:8px;display:block}}
.shot figcaption{{color:var(--mute);font-size:14px;margin-top:6px}}
.rules{{padding-left:20px;max-width:80ch}}.rules li{{margin:0 0 10px}}
.two{{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;align-items:start}}
pre{{margin:0;padding:14px 16px;border-radius:8px;background:var(--bg2);overflow-x:auto;font:13px/1.55 "Special Elite",monospace;white-space:pre}}
.srcs{{padding-left:20px;font-size:14.5px}}.srcs li{{margin-bottom:6px}}
footer{{padding:40px max(5vw,16px) 56px;color:var(--mute);font-size:13px}}
@media(max-width:760px){{.shots,.two{{grid-template-columns:1fr}}}}
</style></head><body>
<header><h1>The Diarium book, step by step</h1><p class="lede">{e(D["intro"])} Every image here was generated with Grok Imagine through the grok CLI; each card shows the exact prompt and what we kept.</p></header>
<nav aria-label="Steps"><div class="in">{nav}</div></nav>
<main>
{"".join(secs)}
<section class="step" id="step3"><h2>Step 3 · On the page</h2><p class="why">The website puts the approved images together: the aged cover, the aged spread as the open book, the aged paper on the turning sheet, and the room blurred behind. Text and photos sit on the photographed paper.</p><div class="shots">{web}</div></section>
<section class="step" id="iterate"><h2>How to iterate</h2><p class="why">What worked in these passes, checked against current prompting guides.</p>
<div class="two"><ol class="rules">{rules}</ol>
<div><h3 style="font-family:Fraunces,serif;font-weight:560;font-size:20px;margin:0 0 8px">Run a pass yourself</h3>
<p style="color:var(--mute);margin:0 0 10px">From the command line (Grok Imagine). Add reference images after the prompt:</p><pre>{e(cli)}</pre>
<p style="color:var(--mute);margin:14px 0 10px">In ChatGPT or Grok in the browser: attach the reference images first, say which is which (“reference 1 is the paper”), paste the prompt, then judge the result on the page, not alone.</p>
<h3 style="font-family:Fraunces,serif;font-weight:560;font-size:20px;margin:18px 0 8px">Sources</h3><ul class="srcs">{srcs}</ul></div></div></section>
</main>
<footer>Diarium · DesignX Hackathon 2026. Room, textures, cover and spread: generated. Day photos on the pages: Wikimedia Commons (credits in the app).</footer>
<script>{{document.addEventListener("click",async e=>{{const b=e.target.closest(".cp");if(!b)return;const l=b.textContent;try{{await navigator.clipboard.writeText(b.dataset.text);b.textContent="Copied";}}catch(x){{b.textContent="Select and copy by hand";}}b.classList.add("done");setTimeout(()=>{{b.textContent=l;b.classList.remove("done");}},1500);}});}}</script>
</body></html>'''
dst = HERE / "process.html"; dst.write_text(page); print(dst, f"{dst.stat().st_size/1e6:.2f} MB")
