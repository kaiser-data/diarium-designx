#!/usr/bin/env python3
"""Render prompts.json into a self-contained page with copy buttons: prompts/diarium-prompts.html"""
import base64, html, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
FONTS = pathlib.Path.home() / ".claude/skills/martin-uix/assets/fonts"
font = lambda f: "data:font/woff2;base64," + base64.b64encode((FONTS / f).read_bytes()).decode()
data = json.loads((HERE / "prompts.json").read_text())
ASPECT = {"1024x1024": "square 1:1", "1536x1024": "landscape 3:2", "1024x1536": "portrait 2:3"}
full = lambda it: f"{it['prompt']}\n\nStyle: {data['style']}\n\nFormat: {ASPECT[it['size']]}."

groups_html = []
for g in data["groups"]:
    cards = []
    for it in g["items"]:
        cards.append(f"""<article class="p" id="{it['id']}">
  <div class="ph"><b>{html.escape(it['id'])}</b><span>{ASPECT[it['size']]}</span></div>
  <p>{html.escape(it['prompt'])}</p>
  <button class="cp" data-text="{html.escape(full(it), quote=True)}">Copy prompt</button>
</article>""")
    all_text = "\n\n---\n\n".join(full(it) for it in g["items"])
    groups_html.append(f"""<section class="g" id="g-{g['id']}">
  <div class="gh"><h2>{html.escape(g['title'])}</h2><button class="cp ghost" data-text="{html.escape(all_text, quote=True)}">Copy all {len(g['items'])}</button></div>
  <p class="note">{html.escape(g['note'])}</p>
  <div class="grid">{''.join(cards)}</div>
</section>""")

nav = "".join(f'<a href="#g-{g["id"]}">{html.escape(g["title"])}</a>' for g in data["groups"])
count = sum(len(g["items"]) for g in data["groups"])
cmd_openai = "export OPENAI_API_KEY=...\npython3 -I prompts/generate.py --provider openai"
cmd_xai = "export XAI_API_KEY=...\npython3 -I prompts/generate.py --provider xai --only stickers,days"

page = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Diarium image prompts</title>
<style>
/* VOICE: a designer's prompt book, calm and practical
   IDEA: index cards clipped to a board, one per image
   PICTURE: the style swatch strip, then the cards themselves
   COLOUR and TYPE: warm black, cream paper, bottle green, honey yellow; Fraunces titles, Special Elite labels
   LAYOUT: one column of sections, card grid inside, sticky section links on wide screens */
@font-face{{font-family:Fraunces;src:url({font('fraunces-var.woff2')}) format("woff2");font-weight:100 900}}
@font-face{{font-family:"Special Elite";src:url({font('special-elite-400.woff2')}) format("woff2")}}
@font-face{{font-family:"Public Sans";src:url({font('public-sans-400.woff2')}) format("woff2");font-weight:400}}
@font-face{{font-family:"Public Sans";src:url({font('public-sans-600.woff2')}) format("woff2");font-weight:600}}
:root{{color-scheme:dark;--bg:#14110f;--bg2:#1d1916;--line:#2f2924;--ink:#efe4cc;--mute:#a39886;--paper:#e7dabf;--pen:#2b2118;--green:#2e4a37;--honey:#f1d667;--ok:#8fbf7a}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Public Sans",system-ui,sans-serif;overflow-x:clip}}
::selection{{background:var(--honey);color:var(--pen)}}
:focus-visible{{outline:2px solid var(--honey);outline-offset:3px}}
header{{padding:clamp(28px,5vw,64px) max(5vw,16px) 24px;max-width:1240px;margin:0 auto}}
h1{{font-family:Fraunces,serif;font-weight:560;font-size:clamp(34px,5vw,52px);line-height:1.05;letter-spacing:-.02em;margin:0;text-wrap:balance}}
.lede{{color:var(--mute);max-width:64ch;margin:14px 0 0}}
.style{{margin-top:26px;display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:center;padding:18px;border-radius:12px;background:var(--bg2)}}
.sw{{display:flex}}.sw i{{width:34px;height:52px;display:block}}
.sw i:first-child{{border-radius:6px 0 0 6px}}.sw i:last-child{{border-radius:0 6px 6px 0}}
.style p{{margin:0;font-size:14.5px;color:var(--mute)}}
.style b{{color:var(--ink);font-weight:600}}
nav{{position:sticky;top:0;z-index:5;background:rgba(20,17,15,.94);border-bottom:1px solid var(--line)}}
nav .in{{max-width:1240px;margin:0 auto;padding:10px max(5vw,16px);display:flex;gap:6px;overflow-x:auto}}
nav a{{flex:none;color:var(--mute);text-decoration:none;font-size:14px;padding:6px 12px;border-radius:16px}}
nav a:hover{{background:var(--bg2);color:var(--ink)}}
main{{max-width:1240px;margin:0 auto;padding:0 max(5vw,16px) 64px}}
.g{{padding-top:40px}}
.gh{{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}}
h2{{font-family:Fraunces,serif;font-weight:560;font-size:28px;margin:0;letter-spacing:-.01em}}
.note{{color:var(--mute);margin:6px 0 16px}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:16px}}
.p{{background:var(--paper);color:var(--pen);border-radius:4px;padding:16px 18px 18px;display:flex;flex-direction:column;gap:10px;box-shadow:0 10px 20px -10px rgba(0,0,0,.7);position:relative}}
.p::before{{content:"";position:absolute;left:50%;top:-10px;width:12px;height:30px;margin-left:-6px;border-radius:3px;background:linear-gradient(90deg,#c9a26c,#e2c493 45%,#b48b57);box-shadow:1px 2px 3px rgba(0,0,0,.4)}}
.ph{{display:flex;justify-content:space-between;gap:10px;font-family:"Special Elite",monospace;font-size:13px;color:#5a4a3b}}
.ph b{{font-weight:400;color:var(--pen)}}
.p p{{margin:0;font-size:15px;line-height:1.5;flex:1}}
.cp{{align-self:flex-start;height:44px;padding:0 18px;border:0;border-radius:22px;background:var(--pen);color:var(--paper);font:600 14px "Public Sans",sans-serif;cursor:pointer}}
.cp:hover{{background:#000}}
.cp.ghost{{background:var(--bg2);color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}}
.cp.done{{background:var(--ok);color:var(--pen)}}
.loop{{margin-top:48px;padding:24px;border-radius:12px;background:var(--green)}}
.loop h2{{font-size:26px}}
.loop p{{margin:8px 0 14px;max-width:70ch}}
pre{{margin:0 0 12px;padding:14px 16px;border-radius:8px;background:rgba(0,0,0,.35);overflow-x:auto;font:14px/1.5 "Special Elite",monospace}}
.row{{display:flex;gap:10px;flex-wrap:wrap}}
footer{{max-width:1240px;margin:0 auto;padding:0 max(5vw,16px) 48px;color:var(--mute);font-size:13px}}
@media(max-width:600px){{.style{{grid-template-columns:1fr}}}}
@media(prefers-reduced-motion:reduce){{*{{transition:none!important}}}}
</style></head><body>
<header>
  <h1>Diarium image prompts</h1>
  <p class="lede">{count} prompts for ChatGPT and Grok, in six groups. Each Copy button copies the prompt with the shared style line and its format, so every image matches the app: leather, paper, tape and clothespins.</p>
  <div class="style"><div class="sw" aria-hidden="true"><i style="background:#14110f"></i><i style="background:#2e4a37"></i><i style="background:#e7dabf"></i><i style="background:#c9a45c"></i><i style="background:#f1d667"></i></div>
  <p><b>Shared style.</b> {html.escape(data['style'])}</p></div>
</header>
<nav aria-label="Groups"><div class="in">{nav}<a href="#loop">Generate all</a></div></nav>
<main>
{''.join(groups_html)}
<section class="loop" id="loop">
  <h2>Generate all of them in one go</h2>
  <p>The script <b>prompts/generate.py</b> loops through every prompt, calls the image API and saves each picture as prompts/out/&lt;provider&gt;/&lt;id&gt;.png. It skips images that already exist, so you can stop and restart it. Use your own API key; it stays in your terminal.</p>
  <pre>{html.escape(cmd_openai)}</pre>
  <div class="row"><button class="cp ghost" data-text="{html.escape(cmd_openai, quote=True)}">Copy ChatGPT command</button><button class="cp ghost" data-text="{html.escape(cmd_xai, quote=True)}">Copy Grok command</button></div>
</section>
</main>
<footer>Diarium · DesignX Hackathon 2026. Prompts avoid real people's faces and brand names on purpose.</footer>
<script>{{
document.addEventListener("click",async e=>{{const b=e.target.closest(".cp");if(!b)return;const t=b.dataset.text;const label=b.textContent;
  try{{await navigator.clipboard.writeText(t);b.textContent="Copied";}}catch(err){{b.textContent="Select and copy by hand";}}
  b.classList.add("done");setTimeout(()=>{{b.textContent=label;b.classList.remove("done");}},1500);}});
}}</script>
</body></html>"""
dst = HERE / "diarium-prompts.html"
dst.write_text(page)
print(dst, f"{dst.stat().st_size/1e3:.0f} KB", count, "prompts")
