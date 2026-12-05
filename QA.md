# Diarium · Questions and answers

Answers for the jury and anyone who asks. Live demo: https://diarium-61d.pages.dev · Code: https://github.com/kaiser-data/diarium-designx

---

## Keywords
voice diary · speak, don't type · weekly book · 3D book · real page physics · handwritten scrapbook · taped photos, tickets, stickers, stamps · bookshelf of memories · tape recorder · audio summary · ElevenLabs voices · record your own · slow tech · keepsake, not feed · one self-contained page

## Key principles
1. **One minute a day.** Writing must take less effort than scrolling, so you speak and the page writes itself.
2. **A keepsake, not a feed.** The result is an object you'd want to keep: a book, a shelf, a cassette. Not a timeline.
3. **Feels physical.** Paper ages, pages bend, light falls from a lamp, tape is see-through, cassettes click. Every interaction copies something real.
4. **Personal, not perfect.** Handwriting that wobbles, crossed-out words, crooked photos, stains. "A bit old, less perfection, more harmony."
5. **The book takes care of itself.** You bring the moments; Diarium lays them out, binds them and reads them back to you.
6. **Calm and simple to use.** No heading and no menus. The brand is the book in the middle; one bar at the bottom holds everything.
7. **Motion is computed, not faked.** Page turns and the cover are calculated live, so they stay smooth at any speed.
8. **Honest and private.** A fictional persona for the demo, the sources named, and API keys kept on the server.

---

## What is Diarium?

Diarium is a diary you speak instead of type. At the end of a week it becomes a real-looking book: handwritten, with photos taped in, tickets, stickers and stamps. Every week or trip becomes its own book on a bookshelf. A tape recorder reads each book back to you as a short audio story, or lets you record your own voice onto the tape.

## What can you see in the demo?

| Page | What it does |
|---|---|
| **Write today** (`/desk/`) | You talk and your words appear on the page live (speech to text). |
| **The book** (`/`) | A 3D diary you open, page through by click or drag, and close. |
| **The bookshelf** (`/shelf/`) | Four of Mika's diaries. Each has its own binding, colour and thickness. Click one to open it. |
| **The tape recorder** (`/recorder/`) | Each cassette is a diary: ▶Ⅱ plays a spoken summary with background sounds, REC records your voice. |

Mika is a fictional persona with sample weeks, so the demo has real content to show.

---

## What was used?

| Area | Tool | What for |
|---|---|---|
| Building the app | **Claude Code** (Claude, Anthropic) | Writing the code, the 3D book, the pages, the build and the deploy, with the team directing every step |
| Images | **Grok Imagine** (xAI, through the grok CLI) | Cover, leather, paper, page edges, the room, the photos of people, stickers, icons |
| Voices | **ElevenLabs Text to Speech, model eleven_v3** | The spoken summaries in three voices |
| Sounds | **ElevenLabs Sound Effects** | Background sounds for each place, tape clicks |
| Speech to text | **ElevenLabs Scribe**, realtime | Writing while you speak on the "Write today" page |
| 3D | **three.js** (r184) | The book, the page turns, the light and the shelf |
| Tape recorder | Design by our team member (Type Recorder, three.js) | Page 2; we connected its cassettes to the diaries |
| Place photos | **Wikimedia Commons** | Milano, Lake Como, Dolomites, Cinque Terre, train |
| Passport stamps | Our own stamp collection (SVG/PNG) | Milano, Berlin, Lisboa, Reykjavík |
| Fonts | Caveat (handwriting), Fraunces (titles), Special Elite (printed tickets) | Embedded in the pages |
| Hosting | **Cloudflare Pages** + one Pages Function | The live site and the speech-to-text token |
| Moodboard | Figma, Rebrand Gallery | Early research and visual directions |

---

## How does it work?

### The 3D book
- **Real geometry, not a photo.** The book is built in three.js from boards, a curved spine, two page stacks and paper sheets. A warm "desk lamp" light casts soft shadows, and the turning page shades the page below it.
- **Page turns are computed, not animated from images.** Each sheet is a grid of points. Every frame, its shape is worked out along its width so the paper bends but never stretches. The bottom corner leads, the free edge lags and then flops over, the paper sags a little under its own weight, and it settles flat. You can also drag a page by its corner.
- **The stacks change as you read.** The left stack grows and the right stack shrinks, and pages curve down into the spine.
- **Opening and closing are staged.** The cover lifts, swings over and bounces once. Closing first flips the read pages back, then shuts the cover with a thump.

### The pages
- **Everything on a page is drawn in code** onto aged-paper textures: handwriting with slightly uneven lines and crossed-out words, taped photos, printed tickets and receipts, stickers, stamps and doodles.
- **Every diary is one small file** (`book-site/src/books/*.js`). It describes the cover, the thickness (photo-heavy books are fatter), each day's text and where each photo, ticket or sticker sits on the page. Adding a diary means adding one file.
- **Covers and spines are drawn in code** too: leather, cloth or kraft paper in the diary's colour, gold foil, an elastic band, a handwritten label.

### The bookshelf
- The same diaries stand on a 3D wooden shelf at their real thickness. Hover a diary and it slides out; click and it comes off the shelf, turns its cover to you and opens in the book viewer.

### The tape recorder
- **Every cassette is a diary.** Pressing ▶Ⅱ plays that diary's spoken summary over a looping sound bed of the place: train and cicadas, Lisbon tram, Icelandic wind, Berlin balcony.
- **Three voices:** Story (a warm storyteller), Radio (a late-night radio host), and Mika (a voice note to a friend).
- **REC records your voice** in the browser onto the tape in the deck. DELETE, behind its guard, erases it again.

### Write today
- The browser streams your microphone to ElevenLabs realtime speech to text. A small Cloudflare function hands out short-lived tokens, so the API key never reaches the browser.

---

## How were the images and sounds generated?

### Images, in passes (process notes in `book-assets/steps.json`)
1. **Materials first:** flat, seamless textures for leather, paper, page edges and the room, each in its own prompt. These set the feeling of everything after.
2. **Make it older:** feedback was "a bit old, less perfection, more harmony", so a second pass added age and wear.
3. **The book:** the cover, generated with the material textures as references.
4. **People:** selfies and group photos of the fictional Mika and friends, all from one fixed description so she looks the same in every photo.
5. **Stickers:** three sticker sheets generated on solid green, then cut into 27 separate stickers by our own script (`book-assets/cut_stickers.py`).
6. **Icons:** a hand-drawn book and microphone in fountain-pen style, turned into cream ink on a transparent background.

What we learned: one image per prompt, references passed by role, and always state what must not change. Images are never used as animation frames, because generated frames flicker. All motion is computed live.

### Audio (`book-assets/gen_tape_audio.py`)
1. **Scripts:** we wrote 12 short scripts from the diary contents, one per diary and voice. ElevenLabs v3 tags such as [laughs], [whispers] or [softly] steer the delivery.
2. **Voices:** ElevenLabs eleven_v3 turns each script into a 27–41 second narration in a stock voice.
3. **Sounds:** ElevenLabs Sound Effects made a 20-second looping bed for each place, plus a tape click and an eject sound.
4. **Check:** we transcribed a narration back with ElevenLabs speech to text to confirm the words match and the tags aren't read aloud.

---

## How is it built and shipped?
- `python3 book-site/build.py` builds every page: each diary, the shelf and the recorder. Each page is one self-contained HTML file with fonts, images, three.js and code inside. Only the recorder's audio files sit next to it.
- The recorder starts from our team member's original file. The build adds the diary cassettes, English labels and the play and record logic, so their design stays untouched.
- Deploy: one command to Cloudflare Pages.

---

## Honest notes
- **Mika and her friends are fictional.** Their photos are generated; the place photos are real (Wikimedia Commons).
- **The summaries are pre-generated.** The narrations were made once with ElevenLabs. Generating them live from a user's own diary is the next step; the Cloudflare function is already in place for it.
- **Recordings aren't saved.** They stay in the browser and are gone after a reload.
- **Best on a laptop or desktop.** It works on phones, but the 3D book is tuned for desktop.

## What's next?
- **Real days:** your own photos and places filling the week automatically.
- **Live audio:** your week's audio summary generated live, in your choice of voice.
- **Print:** the book as a real printed copy at the end of the year.
