# Handoff

> Generated: 2026-12-05 17:55 CET
> Project: DesignX Hackathon · Diarium (`/Users/marty/claude-projects/hackathons/2026/DesignX-hackathon`)
> Session summary: the website became a real 3D diary (three.js), then a bookshelf with four diaries, handwritten scrapbook pages, and a page 2 tape recorder with ElevenLabs voices; it is deployed, zipped for submission and pushed to GitHub.

## Goal

Ship the DesignX hackathon submission: a design-led web demo of **Diarium**. It's a diary you speak, which becomes a real-looking book every week. The live demo, the upload zip, the 3-minute design pitch and the Q&A must all stay in sync. The team partner owns page 2 (the tape recorder design) and will update it and commit it himself.

## Current State

**Working (verified with Playwright screenshots and tests, deployed):**
- Live: https://diarium-61d.pages.dev
  - `/`: Italy 3D book
  - `/b/lisboa/`, `/b/iceland/`, `/b/berlin/`: the other diaries
  - `/shelf/`: the bookshelf
  - `/recorder/`: page 2
  - `/desk/`: the older "write today" app with live ElevenLabs speech to text
  - Last deploy 17:40, `c189c5c8`.
- **3D book:** open, close (riffles back first), page turns computed every frame (no stretch, corner leads, sag, flop, settle), drag to turn, stacks follow the reading position. About 60 fps idle on an M2.
- **Pages:** handwritten Caveat in blue ink, taped photos, tickets and receipts drawn in code, 27 WebP stickers, passport stamps, doodles.
- **Bookshelf:** hover pulls a diary out, click takes it out and opens its page.
- **Recorder:**
  - each cassette is a diary; ▶Ⅱ plays a pre-generated ElevenLabs summary over a place sound bed
  - three voices: Story, Radio, Mika
  - REC records from the mic (MediaRecorder, in memory only); DELETE erases
- **UI:** no heading anywhere; one bottom bar per page; the brand is the book cover in the middle.
- **Submission:**
  - zip: `Diarium-DesignX-2026.zip` (17 MB, site + README + PITCH + QA, git-ignored)
  - pitch: `PITCH.md` (design focus, 370 words)
  - Q&A: `QA.md` (keywords, principles, tools, how it works, generation process)
- **GitHub:** https://github.com/kaiser-data/diarium-designx (public), last commit `dd83187`. Everything is tracked except the zips and `.env`.

**Open / not done:**
- **Partner's improved recorder:** the user said the partner improved it, but no new file exists yet. The only version is `page2-design/Type Recorder/Type-Recorder.html` (16:55).
- **Partner access:** the partner has no GitHub write access yet. His username is needed (`gh api -X PUT repos/kaiser-data/diarium-designx/collaborators/<user>`, confirm with the user first).
- **Mac app** `desktop/mac/Diarium.app` still bundles an old offline copy.
- **Phones:** work, but the open book is small there (desktop-first was decided).

## Files in Play

| File | Why It Matters |
|------|---------------|
| `book-site/build.py` | Builds every page into `book-site/dist/` and copies to `desktop/site/` (keeps `desk/`). Also patches the partner's recorder (`build_recorder()`). |
| `book-site/src/book3d.js` | The 3D book viewer for any diary: geometry, page physics, canvas page drawing, controls. |
| `book-site/src/book3d.src.html` | Viewer template: bottom bar (pages, ×, bookshelf, microphone), placeholders `{{BOOK_ASSETS}}`, `{{BOOK_JS}}`, `{{ROOT}}`. |
| `book-site/src/books/{italy,lisboa,iceland,berlin}.js` | One file per diary: cover style, `bulge` (thickness), `assets`, title and end pages, `days` with item layouts (x/w in % of page width, y in % of height). |
| `book-site/src/covers.js` | Draws bindings, covers and spines (leather, cloth, kraft, elastic band). Shared by the viewer and the shelf. |
| `book-site/src/shelf.js`, `shelf.src.html` | The bookshelf page. |
| `book-site/src/recorder-tape.js`, `recorder-ui.html` | Diarium logic and UI added onto the partner's recorder. |
| `page2-design/Type Recorder/Type-Recorder.html` | Partner's original design, kept unchanged. `page2-design/README.md` explains how he updates it. |
| `book-assets/gen.sh`, `cut_stickers.py`, `gen_tape_audio.py` | Image generation (grok CLI), sticker cutting, ElevenLabs audio generation (reads the key from `.env`). |
| `book-site/HANDOFF-3D.md` | The 3D brief plus the "Built" section explaining how to add a diary. |
| `PITCH.md`, `QA.md` | Submission texts. |

## What Has Been Tried (and Why It Failed)

### `file://` links to folders
- **What:** links like `shelf/` and `desk/`.
- **Why it failed:** on `file://` a folder link shows a directory listing. Every link now points to `.../index.html`.

### Drawing materials and covers at module load
- **What:** reading leather and paper pixels and drawing cover text as soon as the script runs.
- **Why it failed:** images aren't decoded and fonts aren't loaded yet. `materialCanvas(..., redraw=true)` and a redraw of covers and spines run after `img.decode()` and `document.fonts.load()`.

### Screenshotting animations in real time
- **What:** Playwright screenshots during a page turn.
- **Why it failed:** each screenshot takes about 200 ms, so the turn is over. Freeze `performance.now` and `requestAnimationFrame` with an init script, then step the clock (`scratchpad/strip2.py` pattern).

### Cutting stickers on a white background
- **What:** removing white around generated stickers.
- **Why it failed:** it removes the stickers' white borders too. Generate on solid green #00B140 and chroma-key with `cut_stickers.py`.

### Swimsuit selfie prompt
- **What:** a Vernazza selfie prompt mentioning a swimsuit.
- **Why it failed:** Grok produced no image. A white linen shirt worked.

### Stickers as PNG
- **What:** sticker cutouts saved as PNG.
- **Why it failed:** they added 3 MB. WebP is 375 KB for 27 stickers (`build.py` MIME supports `.webp`).

### Image sequences for motion
- **What:** generated frames for animation.
- **Why it was ruled out:** generated frames flicker. All motion is computed live.

## Current Best Theory

The product is feature-complete for the demo. The remaining work is integration and polish:
1. take in the partner's new recorder through the patch-based build (no hand edits to his file)
2. keep the live site, zip, GitHub, pitch and Q&A in sync after every change

## Next Steps

1. **Partner's new recorder:** when it arrives, put it at `page2-design/Type Recorder/Type-Recorder.html` and run `python3 -I book-site/build.py`.
   - If you see `recorder patch failed (Nx): <snippet>`, update that `rep(...)` call in `build_recorder()` to the new code. The hooks are `const library=[`, the key click handler, `advance()`, `exchange()`, the captions array, the display symbol map and `window.REC`.
2. **Test the recorder:** run `cd desktop/site && python3 -m http.server 8765`, then `python3 -I /private/tmp/claude-501/s/660292392200/scratchpad/rectest.py`. Expect 8 steps and "no errors". The scratchpad may be cleared; the test opens `/recorder/`, clicks `.part.pause`, `.part.record` and `.part.lid` via JS and reads `REC.mode/elapsed/end` and `#tape-now`.
3. **Deploy:** `cd desktop && npx -y wrangler pages deploy site --project-name diarium --branch main --commit-dirty=true`, then curl-check `/`, `/shelf/`, `/recorder/` and `/recorder/audio/italy-story.mp3`.
4. **Rebuild the zip:** copy `desktop/site`, `README.txt`, `PITCH.md` and `QA.md` into a `Diarium/` folder and zip it as `Diarium-DesignX-2026.zip` (excluding `.DS_Store`).
5. **Commit and push** with the attribution line (see below).
6. **Optional, ask first:**
   - refresh the Mac app (copy `desktop/site/index.html` into `Contents/Resources/`, then `codesign --force --deep -s -`)
   - add the partner as a collaborator
   - generate the summaries live from the Cloudflare function

## Key Constraints

- **User preferences:**
  - Short replies with plain words. Show results with screenshots.
  - Local HTML first. Only publish or deploy when asked; deploy is now standing practice for this project.
- **Design:** decided by the user.
  - No heading on any page. The brand is the book in the middle. One bottom bar holds everything.
  - Hand-drawn generated icons (book = bookshelf, microphone = recorder). Close is an ×.
  - No sound toggle ("people can mute themselves").
  - All writing in the book is handwritten. Printed objects (tickets, receipts) may use Special Elite.
  - Pages full: photos, tickets, stickers, receipts, washi tape.
  - "A bit old, less perfection, more harmony."
  - The pitch must be design-focused.
- **Content:**
  - Mika and friends are fictional and generated. Place photos come from Wikimedia Commons.
  - No real business names on receipts (made-up names are used).
  - The trading card is original; no Pokémon or other IP.
- **Technical:**
  - Each page is one self-contained HTML file, except the recorder audio in `recorder/audio/`.
  - three.js r184 and esbuild come from `/Users/marty/claude-projects/products/github-stars-analyzer/node_modules`, via `NODE_PATH`.
- **Secrets and voices:**
  - Never print `.env`; read the key with regex `sk_[A-Za-z0-9]+`.
  - Don't use the "Martin" professional ElevenLabs voice (the user's clone) without asking.
- **Git:**
  - The repo is public. Commit and push only when the user asks; they asked repeatedly this session.
  - End commits with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Session note:** claude-mem paused saving near the usage limit, so this session's late work may be missing from memory. Trust this file and git log.

## Memory Pointers

- Searches worth re-running: `diarium 3D book three.js`, `diarium tape recorder elevenlabs`, `diarium bookshelf`.
- Git history is the reliable record: `git log --oneline` (from `91a77b8` to `dd83187`).

---

# Project briefing (earlier, still valid where not superseded above)

# Handoff: building "Journal"

DesignX Hackathon, 5 Dec 2026. This file is for whoever builds the app (a developer or a coding agent). It says what to build, where the design lives, and which decisions are already made.

## The product in one line

A diary that looks and feels like a real book: every year is a leather book, every day a page with a photo, a short list and one line of memory. You speak and it types itself. Every page gets a 6–10 second clip from that day's own media, firsts earn stickers, and each month and year come back as shareable Stories.

Destination (draft, from the pitch): we want young creatives (18–28) to feel seen and a bit proud of their ordinary days, and end up sharing their week as a Story every Sunday.

## Where the design lives

| What | Where |
|---|---|
| **The design (source of truth)** | Her Figma file: https://www.figma.com/design/VRREK69gNOw1SfE6jSQL4P (page 1; boards `4:6` green version = base, `4:3` black version = month spread and page-flip carousel). Read-only for us. |
| Pitch deck v2 (10 slides) | https://www.figma.com/design/BGt4Hfes8lKMZgiRQJySSk, page **Pitch**, row at y=8000 (start slide `21:2`, flow "Journal · pitch") |
| Motion reference (14.5 s) | Same file, frame `17:2` "Journal feel · one day"; video with sound: `presentation/journal-feel.mp4` |
| Cropped screens from her design | `presentation/her/crops/` (g_p1 home, g_p2 cover, g_p3–p5 day pages, g_spread, g_tabs, g_moments, g_stickers, b_month, b_carousel, …) |
| Hero objects (generated) | Pitch page and Page 1 of our file: bookshelf, typewriter, tape recorder, cassette, old map with pins, sticker album |
| Sound effects (ElevenLabs) | `presentation/sounds/` (record_button, cassette_insert, page_turn, typewriter, typewriter_ding, sticker, map_pin, book_close) |
| **Clickable web prototype** | `prototype/journal.html` (self-contained, 2.3 MB; source `prototype/src/journal.src.html`, rebuild with `python3 -I prototype/build.py`). All 8 demo steps, scripted or live-mic typing, sounds, Story PNG export. |
| **Desktop app "Diarium" (current lead)** | Live: https://diarium-61d.pages.dev (Cloudflare Pages project `diarium`; ElevenLabs key is the Pages secret `ELEVENLABS_API_KEY`; token function `desktop/functions/api/scribe-token.js`). Source `desktop/src/` (part html + app.v2.js + app.room.js, assembled into app.src.html), build `python3 -I desktop/build.py`, deploy `cd desktop && npx wrangler pages deploy site --project-name diarium --branch main`. Mac app `desktop/mac/Diarium.app` (Swift WKWebView, loads the live URL, bundled offline copy). Use case: Mika's week in Italy (Milan, Lake Como, Dolomites, Cinque Terre), quick capture on the road, Sunday writing, home recap. Photos: Wikimedia Commons, credits in `desktop/assets/credits.json`. |
| **Website (3D diaries, shelf, recorder)** | Superseded: see the Handoff section at the top of this file. The old 2D page is still buildable with `python3 -I book-site/build.py --2d`. |
| **Next: real 3D book (three.js)** | `book-site/HANDOFF-3D.md`: goal, assets, decisions, build plan, acceptance checks |
| Book image passes | `book-assets/` (step1, step1b, step2, step2b, step3), prompts in `book-assets/steps.json`, generator `book-assets/gen.sh` (grok CLI), page `book-assets/process.html` (build_process.py) |
| Image prompts | `prompts/prompts.json`, page `prompts/diarium-prompts.html` (artifact https://claude.ai/artifact/82TiBD54Nrd6pEbLqPV9gw), loop `prompts/generate.py` |
| Copy sheet (submission texts) | `copy-sheet.html` (source `src/copy-sheet.src.html`) |
| Earlier exploration (not the lock) | Same file, Page 1 (Rounds 1–3) and the first Pitch deck at y=0 |

All paths are relative to `/Users/marty/claude-projects/hackathons/2026/DesignX-hackathon/`.

## Screens (MVP, in order of the demo)

1. **Home / Shelf.** "Journal" title, filter chips (Highlights, People, Trips, Goals), the year books on a shelf (2026 glowing, 2025, 2024), tab bar: Home, Calendar, **Mic** (centre, glowing), Stats, Profile. Her screen g_p1.
2. **Book cover.** The open year: leather cover with stickers, coloured tab dividers on the side (star = highlights, heart = people, plane = trips, chart = goals). Her g_p2.
3. **Day page.** Torn paper page: date + weather/place top right, 1–3 taped photos, a short checklist, one handwritten line, a mood sticker. The page tint shows the mood (warm paper = good, pink/violet = hard day). Her g_p3–g_p5. Swipe left/right = page turn (her carousel b_carousel).
4. **Recording.** Tap the mic: Dynamic Island live activity (cassette icon, red dot, level meter, timer). While speaking, words appear live (grey = guess, cream = final) and the page **types itself** letter by letter in a typewriter face, like Listny (`/Users/marty/claude-projects/products/listny`). Best line becomes the page headline.
5. **Episode.** A small film frame on the page ("E106 · 0:08", play button). Tap to play the day's 6–10 s clip.
6. **Map.** Old paper map with pins per place; a pin opens the place's pages and (later) a 360° scene.
7. **Sticker album.** Collected firsts (first 10K, first trip to Rome, new team); empty outlined slots for the ones still to come.
8. **Key Moments.** Dated list (her g_moments).
9. **Month spread → Story.** Calendar with photo thumbnails + highlights list (her b_month); "Share April to your Story" exports a 9:16 image or video.

## Rules that are already decided

- **Progress without guilt.** Collect, never streak. A missed day is an empty page, no broken-streak messages, no points, no leaderboards. Firsts earn stickers; the current year's book glows brighter with each kept day.
- **Short text.** Pages hold one line of memory and a short list, not essays.
- **Episodes use only her own media.** The video model adds motion (push-in, parallax, light) to real photos; it never invents people or places. Her voice note is the soundtrack.
- **Sound is part of the feel.** Page turn, typewriter keys and bell, record clunk, sticker press, map pin, book close (files above). Keep them short and optional (respect silent mode).
- **Design debt to fix while building:** her mockups were AI-rendered. Use real photos, real handwriting fonts and one consistent sticker set; tone down burnt/torn edges so it reads as made by a person.

## Suggested tech (decide early)

- **iOS native, SwiftUI.** The Dynamic Island live activity needs ActivityKit, so native iOS is the straight path. Page curl: `UIPageViewController` with `.pageCurl`, or a custom Metal/SwiftUI shader.
- **Live typing:** on-device `SpeechAnalyzer` / `SFSpeechRecognizer` for streaming partial results; or ElevenLabs realtime STT (`scribe_v3_live`) as Listny does. Render partial text grey, final text cream, and animate final text char by char (~40 ms per char).
- **Storage:** local-first (SwiftData), photos referenced from the library, voice notes as m4a. Sync later.
- **Episodes:** server job on Modal with Wan 2.2 image-to-video (see the `modal-video-production` skill); input = the day's photos + voice note, output = 6–10 s MP4. For the hackathon demo, the clip can be a pre-rendered MP4 (`presentation/journal-feel.mp4` style) instead of live generation.
- **Story export:** render the month spread or the episode to a 1080×1920 image/video and hand it to the iOS share sheet / Instagram Stories URL scheme.
- **Fonts:** her screens use a rounded system sans for UI plus a marker handwriting; Caveat (Google Fonts) is a free stand-in for the handwriting, Space Mono for typed lines, Fraunces for big titles (as in the deck).

## Data model (first cut)

```
Year      { id, year, coverColor, stickers[] }
Page      { id, yearId, date, place?, weather?, moodTint, headline, lines[] (short), checklist[], photos[], voiceNotes[], episodeUrl?, stickers[] }
VoiceNote { id, pageId, audioUrl, transcript, durationS, bestLine }
Place     { id, name, lat, lng, pageIds[] }
Sticker   { id, kind (first-10k, first-trip, …), earnedAt, pageId }
Recap     { id, kind (month|year), period, storyImageUrl?, storyVideoUrl? }
```

## Hackathon demo scope vs later

Demo (one happy path, can be partly faked): Home → open 2026 → day page → tap mic → Island + live typing → sticker lands → page turn → map pin → shelf glows → month spread → share. Pre-made data for the persona "Mika, 22" (fictional; swap in the team's own photos).

Later: real video generation per day, 360° scenes, friends/people view, sync, Android.

## Open questions

- Her name for the credit on slide 1 (currently "App design by [Name]" on slide `21:2`, replace it).
- App name decided: **Diarium**.
- ~~iOS-only or web prototype?~~ Decided 5 Dec: web prototype for the demo (`prototype/journal.html`); native SwiftUI stays the target for the real app.
- Live typing provider: on-device (free, private) vs ElevenLabs realtime (better quality, costs).

## Spend so far / budgets

- Figma AI: 12 image generations (4 photos, sticker sheet, stamp sheet, 6 objects) used on the Starter plan; Martin asked to spend no more. Weave not linked (100 credits/month).
- ElevenLabs: 8 sound effects. Key lives in Martin's other projects' `.env`; do not commit it.
- Modal: not used yet; first test clip still needs Martin's OK.
