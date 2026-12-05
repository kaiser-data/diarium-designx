#!/usr/bin/env python3
"""Generate the tape recorder audio with ElevenLabs: a spoken summary of every diary in three voices,
and a sound bed for every diary. Writes book-site/assets/tape/<book>-<voice>.mp3 and <book>-bed.mp3.
Key: ELEVENLABS key in DesignX-hackathon/.env (never printed). Skips files that already exist.
Run: python3 -I book-assets/gen_tape_audio.py [--force]"""
import json, pathlib, re, sys, urllib.request, urllib.error
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "book-site" / "assets" / "tape"; OUT.mkdir(parents=True, exist_ok=True)
KEY = re.search(r"sk_[A-Za-z0-9]+", (ROOT / ".env").read_text()).group(0)
FORCE = "--force" in sys.argv

VOICES = {  # premade ElevenLabs voices
    "story": ("JBFqnCBsd6RMkjVDRZzb", "George, warm storyteller"),
    "radio": ("nPczCjzI2devNBz1zQrb", "Brian, late-night radio"),
    "mika":  ("cgSgspJ2msm6clMCkdW9", "Jessica, as Mika's voice note"),
}
# v3 audio tags in [brackets] steer the delivery
SCRIPTS = {
 "italy": {
  "story": "[warmly] This is the story of one week in June. Mika took the train from Milano, with ten minutes to spare and a coffee drunk standing up. [pause] A ferry across a lake so green it looked fake. Jazz on the shore, dancing barefoot on the stones. [softly] Then the Dolomites at six in the morning, the peaks coming out of the fog one by one, and a stranger's half of an apple strudel. [pause] A first swim off the rocks in Vernazza. Freezing, then perfect. And seven hours on the train home, finally writing it all down. [warmly] Not bad, for a week with almost no time.",
  "radio": "[low, smooth] Good evening, night owls. You're tuned to Diarium FM, and tonight's tape is called Italy by train. [chuckles] Our girl Mika: Milano in ten minutes flat. Lake Como, jazz by the water, [whispers] barefoot dancing. [normal] The Dolomites at dawn, nine hours of sleep in a mountain hut, and a trading card bought with her very last chocolate. [laughs] Worth it, she says. Cinque Terre, focaccia, a first swim off the rocks. Stay with us. [pause] This one's for everyone who needed a week like that.",
  "mika": "[excited] Okay okay, voice note, because I can't type this fast. Italy was [laughs] so good. Ten minutes in Milano, I'm not even joking. Then Jo and I on the ferry, the water was this crazy green, and at night we danced at a jazz thing on the lake. [sighs] The Dolomites. I didn't talk for two hours, I just couldn't. A man gave me half his strudel! [laughs] And I swam off the rocks in Vernazza, it was freezing. [softly] I'm on the train home now. I already miss it.",
 },
 "lisboa": {
  "story": "[warmly] Three days in March, in a city of hills and yellow trams. Mika landed at nine and was on tram twenty-eight by ten, squeaking around every corner. [pause] Lost in Alfama, on purpose. Six custard tarts between two friends, and no regrets. [softly] At night, fado in a tiny bar with ten tables and candles. The singer cried. Mika cried. [pause] One last sunset from the viewpoint, the whole city turning orange. [warmly] Too short. Again in autumn.",
  "radio": "[low, smooth] Diarium FM, late edition. On the deck tonight: Lisboa, March twenty twenty-six. [chuckles] Three days, one squeaky tram, six pastéis de nata. [whispers] Then a little fado bar where everybody cried, [normal] even the waiter, though he'd never admit it. Corner shop wine at sunset, a flight home at twenty-two forty. [pause] Short tape. Sweet tape. Turn it over and dream of October.",
  "mika": "[excited] Lisbon! Okay, quick one. The tram squeaks like it hates you, I love it. Jo got us lost on purpose, [laughs] obviously. We ate six custard tarts. Six! [softly] And then this fado bar, ten tables, candles, and the singer cried and I cried. [sighs] Sunset on the last night with four euro wine. Way too short. We're coming back in October, I've decided.",
 },
 "iceland": {
  "story": "[warmly] Six days, one road, all the way around an island. Rain sideways on the first night, still light at eleven. [pause] A waterfall you could walk behind, and three friends soaked in ten seconds. Hours of moss and lava, and more sheep than people. [softly] Then at one in the morning, on a black beach: the northern lights, green and moving, like someone breathing. Nobody spoke for half an hour. [pause] A warm river in the rain at midnight. [warmly] The best bath of her life.",
  "radio": "[low, smooth] You're listening to Diarium FM. This tape: Iceland, the ring road. [chuckles] Three friends, one tiny rental car, a playlist of exactly four songs, on repeat. [laughs] A waterfall, a puffin, eleven gas station hot dogs. [whispers] And at one fourteen in the morning, minus two degrees, the lights came out. [pause] [normal] Some tapes you play loud. This one, you play quiet.",
  "mika": "[excited] Iceland voice note, I'm still shaking. We walked behind a waterfall and Lena screamed the whole time [laughs] and then wanted to go again. So many sheep. I stopped counting. [whispers] And last night Kári woke us up at one, and there they were. The lights. [softly] I can't even describe it. My photo is blurry and I don't care. [sighs] Hot river tomorrow. Love you, bye.",
 },
 "berlin": {
  "story": "[warmly] A whole year in one notebook. It begins in January with a set of keys: fourth floor, no lift, one wonky window, and a candle because there was no lamp yet. [pause] In April, tomatoes on the balcony. In May, a film camera from the flea market for fifteen euros. It worked. [softly] In July, kites on an old airport, lying on the runway watching clouds. A lopsided birthday cake, eleven people and four chairs. [pause] And in December, the first snow. [warmly] One year, and the city is home.",
  "radio": "[low, smooth] Diarium FM, from a kitchen in Neukölln. Tonight: First year in Berlin. [chuckles] Twelve months, one balcony jungle, three whole tomatoes. A flea market camera, twenty-nine blurry photos out of thirty-six. [laughs] A birthday where the neighbours came to complain and stayed. [whispers] Snow on the windowsill, Glühwein, too sweet, perfect. [normal] Welcome home, Mika. This one's yours.",
  "mika": "[excited] Okay, one year in Berlin today, can you believe it? I remember sitting on the floor with a candle in January [laughs] because I had no lamp. Now I have a jungle on the balcony. Three tomatoes! [softly] The camera from the flea market actually works. My birthday, eleven people in my tiny kitchen, the neighbours stayed. [sighs] It snowed today. I think this is home now. Who knew.",
 },
}
BEDS = {  # ElevenLabs sound effects, looped quietly under the voice
 "italy":   "Inside an old Italian regional train rolling steadily on tracks, soft rhythmic clatter, distant summer cicadas through an open window, calm, continuous ambience",
 "lisboa":  "Lisbon street ambience: an old tram creaking and ringing its bell in the distance, seagulls, soft chatter in a café, a faint guitar far away, continuous",
 "iceland": "Wind blowing over open Icelandic land, a distant waterfall roaring softly, an occasional sheep bleating far away, cold and spacious, continuous ambience",
 "berlin":  "Berlin apartment balcony ambience: distant city traffic, birds chirping, a U-Bahn train passing far below, a neighbour's window open, continuous",
 "click":   "A single chunky cassette deck play button being pressed, mechanical clunk, then the tape motor starting with a soft whirr",
 "eject":   "A cassette deck eject button pressed, the door springs open with a plastic clack",
}

def post(url, body, out):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"xi-api-key": KEY, "Content-Type": "application/json", "Accept": "audio/mpeg"})
    try:
        with urllib.request.urlopen(req, timeout=180) as r: out.write_bytes(r.read())
        print(f"ok   {out.name}  {out.stat().st_size//1024} KB")
    except urllib.error.HTTPError as e:
        print(f"FAIL {out.name}: {e.code} {e.read()[:300]!r}")

for book, lines in SCRIPTS.items():
    for v, text in lines.items():
        out = OUT / f"{book}-{v}.mp3"
        if out.exists() and not FORCE: continue
        post(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICES[v][0]}?output_format=mp3_44100_64",
             {"text": text, "model_id": "eleven_v3"}, out)
for name, prompt in BEDS.items():
    out = OUT / (f"{name}-bed.mp3" if name in SCRIPTS else f"{name}.mp3")
    if out.exists() and not FORCE: continue
    body = {"text": prompt, "duration_seconds": 20 if name in SCRIPTS else 2.5, "prompt_influence": 0.5}
    if name in SCRIPTS: body["loop"] = True
    post("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_64", body, out)
(OUT / "voices.json").write_text(json.dumps({k: v[1] for k, v in VOICES.items()}, indent=1))
