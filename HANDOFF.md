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
| **Website page 1: the book** | Live root https://diarium-61d.pages.dev (desk app moved to /desk/; page 2 comes from the partner, linked as "Page 2 →", currently pointing to desk/). Source `book-site/src/book.src.html`, assets `book-site/assets/` (generated with Grok Imagine), build `python3 -I book-site/build.py` (also copies to desktop/site/index.html), deploy as for the desk. |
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
