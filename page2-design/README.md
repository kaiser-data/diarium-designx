# Page 2 · Type Recorder

This folder holds the original tape recorder design. The live page is built from it: https://diarium-61d.pages.dev/recorder/

## To update the design
1. Replace `Type Recorder/Type-Recorder.html` with your new version. Keep the file name. New images go in `Type Recorder/generated_images/`.
2. Build: `python3 -I book-site/build.py`
   The build takes your file unchanged and adds the Diarium parts on top:
   - the cassettes become the four diaries plus "My tape"
   - English labels
   - ▶Ⅱ plays the diary's ElevenLabs summary, REC records from the microphone
   - the voice picker and the book icon at the bottom
   The Diarium additions live in `book-site/src/recorder-tape.js` and `book-site/src/recorder-ui.html`.
3. If the build stops with `recorder patch failed: …`, a piece of code it hooks into has changed. The message names the line; adjust it in `build_recorder()` in `book-site/build.py`.
4. Check locally: `cd desktop/site && python3 -m http.server 8765`, then open http://localhost:8765/recorder/
5. Commit and push:
   ```
   git add page2-design book-site desktop/site
   git commit -m "Recorder: <what changed>"
   git push
   ```
6. Deploy (needs Cloudflare access): `cd desktop && npx wrangler pages deploy site --project-name diarium --branch main`

## What the build hooks into
`const library=[…]` (the cassettes), the key click handler (`const action=key.dataset.action; setMode(action);`), the `advance()` switch, `exchange()` (insert and eject), the button captions and the display symbols. If you keep these, every update just works.
