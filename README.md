<div align="center">

# 📔 Diarium

### Your week, bound.

**A diary you speak instead of type. Every week becomes a real-looking 3D book:**
**handwritten pages, taped photos, tickets and stickers, on a shelf, read back to you on tape.**

[![🏆 Best Design · XDESIGN Hackathon](https://img.shields.io/badge/🏆_XDESIGN_Hackathon-Best_Design-c9a26a?style=for-the-badge)](https://luma.com/0fef433p)
[![Live demo](https://img.shields.io/badge/Live_demo-diarium--61d.pages.dev-2e4a37?style=for-the-badge)](https://diarium-61d.pages.dev)
[![Try the shelf](https://img.shields.io/badge/Try-the_bookshelf-57311a?style=for-the-badge)](https://diarium-61d.pages.dev/shelf/)

![three.js — 3D book, page physics, shelf](https://img.shields.io/badge/three.js-3D_book_·_page_physics_·_shelf-000000?logo=threedotjs)
![ElevenLabs — v3 voices, sound effects, Scribe](https://img.shields.io/badge/ElevenLabs-v3_voices_·_sound_effects_·_Scribe-111111)
![Cloudflare — Pages + one Function](https://img.shields.io/badge/Cloudflare-Pages_·_one_Function-F38020?logo=cloudflare&logoColor=white)

🏆 **Best Design** at the **XDESIGN Hackathon**, CODE University of Applied Sciences, Berlin, 5 December 2026, from the top 9 who pitched. Built in one day.

[Walkthrough video (0:30)](docs/media/walkthrough.mp4) · [Design add-on slides](presentation/addon/diarium-design-addon.html) · [3-minute pitch](PITCH.md) · [Q&A](QA.md)

</div>

> **Try it in 30 seconds.** Open **https://diarium-61d.pages.dev** on a laptop.
> **Click the green book** to open it, turn pages with **›** or the arrow keys (or drag a corner), close it with **×**.
> Press the **shelf icon** to see all four diaries, click one to open it.
> Press the **tape icon**, then **▶Ⅱ** on the deck: the diary is read back to you. Switch voice with **Story · Radio · Mika**.
> To change the cassette, **click the glass lid**, pick another diary with **‹ ›** and click it to insert.
> Everything is a demo: Mika is a fictional persona, and **REC** recordings stay in your browser only.

<div align="center">

![Walkthrough in four handwritten steps: 1 pick a diary from the shelf, 2 open it and turn the pages, 3 change the cassette on the recorder from Italy to Iceland, 4 press play and the week is read back](docs/img/walkthrough.gif)

</div>

## The idea

Memories on a phone feel cheap. A photo in a feed has no weight, no edges, nothing that ages, and writing a diary takes more effort than scrolling. **Diarium turns one minute of talking a day into an object you would keep**: a book for every week or trip, standing on a shelf, with a cassette that tells it back to you.

| Without Diarium | With Diarium |
|---|---|
| Photos scattered in a camera roll and a feed | One book per week, laid out with photos, tickets and stickers |
| Writing a diary means typing | You speak; the page writes itself |
| A timeline you scroll past | A shelf you read from across the room: thicker books held fuller weeks |
| Silent memories | Your week read back on tape, with the sound of the place underneath |

## How to use it

| | Where | What you do |
|---|---|---|
| ![Closed green leather diary on a desk under a lamp](docs/img/cover.jpg) | **The book** · `/` | Click the cover. It lifts, swings over and lands. Turn with **‹ ›**, the arrow keys or by **dragging a page corner**. **×** closes it (the read pages flip back first). |
| ![Open diary: Tre Cime photos taped in, a pressed edelweiss, a rifugio receipt and handwriting](docs/img/book.jpg) | **The pages** | Handwriting, taped photos, train tickets, receipts, stickers and stamps, all drawn in code on aged paper. |
| ![Wooden bookshelf with the Italy, Lisboa, Iceland and Berlin diaries among other books](docs/img/shelf.jpg) | **The shelf** · `/shelf/` | Hover a diary to pull it out, click to open it. Each has its own binding (leather, cloth, canvas, kraft) and a thickness that follows its photos. |
| ![Tape recorder with the Italy cassette and the metal bar: Story, Radio, Mika](docs/img/recorder.jpg) | **The recorder** · `/recorder/` | Each cassette is a diary. **▶Ⅱ** plays its summary over a place sound bed. **REC** records your own voice onto the tape, **DELETE** erases it. |

One bar at the bottom holds every control, and it shows only what makes sense right now: page keys appear once a book is open. **Leather on the books and shelf, metal on the recorder**: same construction, two materials.

## How it works

1. **The book is real geometry.** three.js builds boards, a curved spine, two page stacks and paper sheets under a warm lamp light.
2. **Page turns are computed every frame**, not animated from images. Each sheet bends along its width without stretching: the corner leads, the free edge flops over, the paper sags and settles. The stacks grow and shrink as you read.
3. **Every diary is one small file** (`book-site/src/books/*.js`): cover, thickness, and each day's text with where each photo, ticket and sticker sits, e.g. *"Wed, Jun 10 · Tre Cime di Lavaredo · 2405 m. my legs!!"*. Adding a diary means adding one file.
4. **The recorder** is our teammate's three.js Type Recorder, connected to the diaries by a patch step in the build, so the original design file stays untouched.
5. **Voices** were generated once with ElevenLabs v3, three per diary:

| Voice | Sounds like | Example |
|---|---|---|
| Story | A warm storyteller | Italy by train, told as a short tale |
| Radio | A late-night radio host | The week as a radio feature |
| Mika | A voice note to a friend | Mika telling it herself |

<div align="center">

![The Iceland diary open at Sep 4: navy canvas binding, a soaked group photo at Seljalandsfoss, a parking ticket and waterfall stickers](docs/img/iceland.jpg)

</div>

## Design principles

- **Materials first.** Leather, paper, page edges and the room were generated before any layout, and set the palette, the type and the controls.
- **Type with roles.** Caveat for anything handwritten, Fraunces for titles and foil, Special Elite for printed things like tickets.
- **Personal, not perfect.** Wobbly lines, crossed-out words, crooked photos: "a bit old, less perfection, more harmony".
- **Restraint.** No heading, no menus. The brand is the book in the middle.

## Stack

| Layer | Tech | Why |
|---|---|---|
| 3D | three.js r184 | Real geometry and light, so pages bend and cast shadows instead of playing a canned animation |
| Pages | Canvas 2D drawn onto textures | Handwriting, tape and receipts stay crisp and editable as data |
| Images | Grok Imagine (grok CLI) | Materials, cover, room, stickers and the fictional people; place photos from Wikimedia Commons |
| Voice and sound | ElevenLabs eleven_v3, Sound Effects, Scribe | Three narrator voices, place sound beds, live speech to text on `/desk/` |
| Build | Python + esbuild | Each page is one self-contained HTML file, so it opens offline and deploys as static files |
| Hosting | Cloudflare Pages + one Function | Fast static hosting; the Function hands out short-lived speech-to-text tokens so the API key never reaches the browser |
| Code | Claude Code | Written with the team directing every step |

## Repo layout

```
book-site/
  src/              viewer, shelf and recorder sources; books/*.js = one file per diary
  src/menubar.css   the shared leather / metal bottom bar
  assets/           textures, photos, stickers, icons, tape audio
  build.py          builds every page into dist/ and desktop/site/
desktop/
  site/             the deployable site (what diarium-61d.pages.dev serves)
  functions/        Cloudflare Pages Function for the speech-to-text token
page2-design/       our teammate's Type Recorder and menu bar designs (originals)
book-assets/        image and audio generation scripts and prompts
presentation/       pitch media; addon/ = the 3-slide design add-on
docs/               README images and the walkthrough video
PITCH.md · QA.md    the 3-minute pitch and the jury Q&A
```

## Run it locally

```bash
# just look at it: serve the built site
cd desktop/site && python3 -m http.server 8765
# open http://localhost:8765/index.html

# rebuild after changing book-site/src
# needs three (r184) and esbuild; build.py reads them from NODE_MODULES (set at its top)
python3 -I book-site/build.py
```

The book, the shelf and the recorder work fully offline from `localhost`, which is also the safest way to demo on a slow venue connection. Live speech to text on `/desk/` needs the Cloudflare Function and its `ELEVENLABS_API_KEY` secret, so it only works on the deployed site.

## Deploy

```bash
cd desktop
npx wrangler pages deploy site --project-name diarium --branch main
```

## Honest notes

- **Mika and her friends are fictional**; their photos are generated. Place photos are real (Wikimedia Commons).
- **The narrations are pre-generated**, not made live from your own diary yet.
- **REC recordings are not saved**; they are gone after a reload.
- **Best on a laptop.** It works on phones, but the 3D book is tuned for desktop.

## What's next

Your own photos and places filling the week automatically · live audio summaries in your choice of voice · a printed copy of the year

---

Built by the Diarium team at the XDESIGN Hackathon 2026: concept and Journal design, the Type Recorder and the menu bars by our designers; build, 3D book and deploy with Claude Code. Design notes: [HANDOFF.md](HANDOFF.md), [book-site/HANDOFF-3D.md](book-site/HANDOFF-3D.md). API keys live in `.env` (git-ignored) and in Cloudflare secrets; never commit them.
