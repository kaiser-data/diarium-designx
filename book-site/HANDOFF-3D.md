# Handoff: make the Diarium book really 3D

DesignX Hackathon, 5 Dec 2026. For whoever builds the next version of website page 1 (a developer or a coding agent). Page 2 is built by a partner and is not part of this.

## Goal

The book on page 1 must feel like a real object, not a flat picture:

- **Real 3D.** A tilted camera, visible board and page-stack thickness, and pages that bend in space as they turn. Today everything is a 2D photo with a 2D curl drawn on top.
- **Better opening and closing.** Today the cover only swings once (CSS `rotateY`), then a photo appears.
- **Better shadows.** Soft light from a warm lamp, the turning page shading the page below, the gutter darker, and a contact shadow under the book.
- **Keep what works.** The blurred room behind the book, the aged look (Martin: "a bit old, less perfection, more harmony"), the content of Mika's week, and the sounds.

Martin's feedback on the current version: "looks already quite good. Still animations should improve opening, closing and shadows. Cool would be if it looks really 3D; now it's 2-dimensional. Page moving, all moves realistically."

## Where things are

All paths are relative to `/Users/marty/claude-projects/hackathons/2026/DesignX-hackathon/`.

| What | Where |
|---|---|
| Current page 1 (2D version, works) | `book-site/src/book.src.html`; build with `python3 -I book-site/build.py` → `book-site/dist/index.html`, which is also copied to `desktop/site/index.html` |
| Live site | https://diarium-61d.pages.dev (Cloudflare Pages project `diarium`). Deploy: `cd desktop && npx -y wrangler pages deploy site --project-name diarium --branch main --commit-dirty=true` |
| Desk app (page "Write today") | `/desk/` on the live site; source in `desktop/src/`, build `python3 -I desktop/build.py` → `desktop/site/desk/index.html`. Leave it alone. |
| Generated textures (Grok Imagine) | `book-assets/step1*/`, `book-assets/step2*/`; the ones in use are copied into `book-site/assets/` |
| How they were made, prompts, iteration rules | `book-assets/steps.json`, `book-assets/process.html`, generator `book-assets/gen.sh` |
| three.js r184 on disk | `/Users/marty/claude-projects/products/github-stars-analyzer/node_modules/three/build/three.module.min.js` and `three.core.min.js` (the module imports the core file) |
| Mac app | `desktop/mac/Diarium.app` loads the live site and has an offline copy in `Contents/Resources/index.html` (refresh it and re-sign with `codesign --force --deep -s -` after a build) |

### Assets for 3D

| File in `book-site/assets/` | Use in 3D |
|---|---|
| `cover.jpg` (aged cover, 864×1152, "Diarium 2026", gold foil) | Top face of the front cover board |
| `leather.jpg` (fine-grain aged green leather, seamless) | Board edges, spine, inside of the covers (tile it; set the repeat by world size so the grain stays about 1–2 mm) |
| `paper.jpg` (aged ivory paper, seamless) | Background of every page canvas texture |
| `edges-v.jpg`, `edges-h.jpg` (stacked page edges) | Side faces of the page stacks |
| `room-blur.jpg` | CSS background behind a transparent canvas (keep it blurred) |
| `spread.jpg` (aged open-book photo) | Not needed in 3D. Optional: a reference for colour and gutter shading |
| Day photos, stickers, `page_turn.mp3`, `book_close.mp3` | Page content and sounds, as today |

## Decisions already made

- **One self-contained HTML file, no external requests** (Martin's rule). Inline three.js. Either bundle it with esbuild into one IIFE, or inline both build files as `data:` modules behind an import map. Keep the `{{FONT:}}`, `{{IMG:}}` and `{{SND:}}` placeholders and `build.py`.
- **Animate in code, not with image sequences.** Generated frames don't stay consistent and flicker. The live geometry is smooth at any speed.
- **The spine stays solid and visible in the middle when the book is open** (Martin: "middle of the book cover always visible and solid").
- **Fonts:** Caveat for handwriting on paper, Special Elite for typed lines and labels, Fraunces for the few titles. Same as today.
- **Content:** 18 pages: owner page, "Week 24" title, two pages per day for Mon–Sun, then "Back home" and "Write today →" (links to `desk/`). The data is the `DAYS` array in `book.src.html`; reuse it.
- **"Page 2 →"** in the header points to `desk/` until the partner's page exists.

## Suggested build

### Scene

- Book lies on the XZ plane (Y up). The spine runs along Z at `x = 0`. The right page is `x ∈ [0, W]`, the left page `x ∈ [−W, 0]`, and `z ∈ [−H/2, H/2]`. Use the page ratio of the current photo, about `W = 0.72·H`.
- Camera: perspective, about 35° FOV, looking down at about 50–60° from horizontal, so you see the board edges and stack thickness. Add a slight parallax on pointer move (a few degrees, eased) to make the book read as an object. Turn it off under `prefers-reduced-motion`.
- Renderer: `alpha: true` over the CSS room, `ACESFilmicToneMapping`, sRGB output, `shadowMap` with PCFSoft.
- Light: a warm directional "lamp" from the upper left (casts shadows, 2048 map, small `radius`/blur), a hemisphere light (warm top, dark bottom) and a little ambient. A `ShadowMaterial` plane under the book at about 0.35 opacity, plus a soft radial contact-shadow texture directly under the book.

### Book parts

- **Back board and front board:** boxes (thickness about 1.5% of H), 3–4% larger than the pages on three sides. Top of the front board is `cover.jpg`, the other faces are `leather.jpg`, and the inside face is leather with an endpaper (`paper.jpg`) inset.
- **Spine:** a curved strip (a half cylinder or a bent plane) joining the boards. When the book is open, it shows as the solid leather strip under the gutter.
- **Page stacks:** two boxes whose heights follow the reading position: `left = T·f`, `right = T·(1−f)`, where `f` = sheets turned ÷ sheets. Top faces are paper; the outer side faces use `edges-v.jpg` / `edges-h.jpg`. Animate the heights while a page turns.
- **Top pages:** planes lying on each stack, with the same gutter curve as the turning sheet. They dip toward the spine over the inner 8–10% of the width, so the gutter reads as a fold.

### Turning sheet (the core of "realistic")

- One sheet = a `PlaneGeometry(W, H, 48, 8)` that is re-shaped every frame. Draw it twice with the same geometry: front (`FrontSide`, the right page's canvas texture) and back (`BackSide`, the next left page). Mirror the back texture's U, or draw that canvas flipped.
- Shape it by integrating along the width so the paper never stretches. For a vertex at distance `s` from the spine and depth `z`:
  - angle `a(s, z) = θ(t) − curl(t)·(s/W)^1.6 + twist(t)·(z/H)·(s/W)`
  - position `p(s) = ∫₀ˢ (cos a, sin a) ds` → `x = px`, `y = stackTop + py`, keep `z`
  - `θ` goes from 0 (flat right) to π (flat left). Use `curl(t) = c·sin(π·t)` with `c` about 0.6–0.9 rad, and `twist` about 0.25, so the bottom corner leads like a thumb lifting it. Let `twist` follow the drag direction.
- Call `computeVertexNormals()` after each shape update, so the lamp shades the bend.
- Turn the sheet's `castShadow` on, so it shades the page underneath.
- **Timing:** about 900 ms with ease-in-out. Add a short settle at the end (a 1–2° overshoot that relaxes) and swap the static top pages when the sheet lands.
- **Dragging:** map the horizontal pointer position to `θ`, the drag speed to `curl`, and the vertical pointer position to `twist`. On release, finish forward past π/2, otherwise fall back. Keep the current controls: click the right half or press → for next, the left half or ← for previous, Esc to close.

### Opening and closing

- **Closed:** the camera is a bit closer and higher, the book is shifted so the closed cover is centred, and the cover lies on the right stack.
- **Open (about 1.4 s):**
  - the cover lifts slightly first (an anticipation of about 3°)
  - it rotates around the spine to π
  - it settles with a tiny bounce as it lands on the table side
  - meanwhile the camera dollies back and re-centres on the spread, and the shadow follows the cover
  - play `book_close.mp3` at a lower rate as the cover lands
- **Close:** if not on the first spread, riffle the sheets back first (all remaining sheets turning with about 70 ms stagger, slightly faster each), then close the cover with a small thump (`book_close.mp3`). The camera returns to the closed framing.
- **Air:** optional, a tiny lift of the free page corners as the cover passes over them.

### Page content as canvas textures

- One canvas per page side, about 1024 px wide at the page ratio, with `anisotropy` set to the renderer's maximum. Draw:
  - `paper.jpg` as the background, slightly varied per page (offset and rotate the texture, a different faint foxing spot) for "less perfection"
  - a gutter shade along the spine edge
  - then the content, as in the current page:
    - date in Caveat, kind label in Special Elite
    - the taped polaroid photo with a tape strip
    - typed text in Special Elite, wrapped
    - the highlighted line in Caveat over a yellow marker stroke
    - the sticker
    - the page number
- Wait for the fonts (`document.fonts.load(...)`) before drawing. Draw pages lazily: the current spread ±1.

## Acceptance checks

1. Opening, every page turn, dragging and closing run at 60 fps on a MacBook (check the Performance panel) and look physically plausible: no stretching, no popping when pages swap, and no z-fighting between the sheet and the stacks.
2. The turning sheet visibly bends and its corner leads. The page underneath gets its shadow.
3. Stack heights change with the reading position. The spine is solid and visible when open.
4. The whole page is one HTML file, makes no network requests, and is under about 6 MB. `node --check` passes on the extracted script.
5. It works at 1440×900 and 1180×740 and degrades on a phone (a simpler camera is fine).
6. Keyboard: → ← Esc. With `prefers-reduced-motion`, turns cross-fade instead of bending.
7. Screenshot-check closed, mid-open, open, mid-turn and mid-close before calling it done (Playwright works here: `python3` with `playwright`, Chromium installed).

## Optional asset passes (if a part still looks flat)

Use `book-assets/gen.sh` (the grok CLI, Grok Imagine) and follow the rules in `book-assets/steps.json`: one job per image, pass references by role, name the scale, say what must not change.

- A spine strip texture (bottle-green leather with two raised bands and gold "Diarium 2026" running vertically), straight-on, flat light, 1:6.
- An endpaper (aged ivory with a faint green marbling border), seamless.
- A normal or roughness feel for the leather: ask for the same leather "lit from a low angle to show relief", then convert it to a bump map in code.

## Answered by Martin (5 Dec 2026)

- **Surface:** no desk. The book floats over the blurred room and is grounded only by its shadows (lamp shadow + contact shadow).
- **Close:** riffle the remaining sheets back first, then shut the cover with a thump.
- **Phone:** desktop only (1440×900, 1180×740). Phones get a basic fallback that works but is not tuned.

## Built (5 Dec 2026): the bookshelf and four diaries

- `src/book3d.js` is the viewer for any diary. A diary is one file in `src/books/<id>.js`: its look (`cover`: image, leather, cloth or kraft, colour, foil, optional elastic band), its thickness (`bulge`: photo-stuffed books swell), its pages (`days`, with photos, tickets, stamps, notes and doodles placed in % of the page), and its images (`assets`).
- `src/covers.js` draws bindings, covers and spines on canvases; the viewer and the shelf share it.
- `src/shelf.js` + `src/shelf.src.html`: the bookshelf page. Hover a diary to pull it out a little, click to take it out and open it.
- `build.py` writes `dist/index.html` (Italy), `dist/b/<id>/index.html` (Lisboa, Iceland, Berlin) and `dist/shelf/index.html`, then copies them into `desktop/site/` without touching `desk/`.
- To add a diary: copy a file in `src/books/`, change look and content, add its images to `assets/`, add its id to `ORDER` and `URL_OF` and to the `row` in `shelf.js`, rebuild.
- Photos of people are generated (Grok Imagine, prompts in `book-assets/step4`, `step5` logs); place photos are Wikimedia Commons; stamps are from `stickers/DIARIUM_Passport_Stamp_Collection`.
