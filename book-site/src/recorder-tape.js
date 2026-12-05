// Diarium tape logic for the Type Recorder (page 2). Plain script, runs after the recorder's own scripts.
// Each cassette is a diary: ▶Ⅱ plays its spoken summary (ElevenLabs, three voices) over a sound bed of the place.
// REC records your own voice onto the tape in the deck; DELETE (open the guard first) erases it again.
(() => {
  const TAPES = [
    { id: "italy", title: "Italy by train" }, { id: "lisboa", title: "Lisboa" }, { id: "iceland", title: "Iceland" },
    { id: "berlin", title: "First year in Berlin" }, { id: "mine", title: "My tape" },
  ];
  const VOICES = { story: "Storyteller", radio: "Night radio", mika: "Mika's voice note" };
  const $ = (s) => document.querySelector(s);
  const REC = window.REC, audio = new Audio(), bed = new Audio(), sfx = (n) => { const a = new Audio(`audio/${n}.mp3`); a.volume = 0.5; a.play().catch(() => {}); };
  audio.preload = "auto"; bed.loop = true; bed.volume = 0.2;
  let voice = "story", cur = -1, recorder = null, chunks = [], recStart = 0;
  const mine = {}; // recordings per tape index (object URLs)
  const srcOf = (i) => mine[i] || (TAPES[i].id === "mine" ? null : `audio/${TAPES[i].id}-${voice}.mp3`);
  const caption = $("#tape-now"), say = (t) => { caption.textContent = t; REC.status(t); };
  function describe() {
    if (cur < 0) return say("Pick a diary, then insert it.");
    const t = TAPES[cur];
    say(mine[cur] ? `${t.title} · your recording` : t.id === "mine" ? "My tape · blank, press REC to record" : `${t.title} · ${VOICES[voice]}`);
  }
  function load(keepTime = true) {
    audio.pause(); bed.pause();
    const s = srcOf(cur); if (!s) { REC.end = 0; REC.elapsed = 0; describe(); return; }
    const t = keepTime ? REC.elapsed : 0;
    audio.src = s; audio.onloadedmetadata = () => { REC.end = isFinite(audio.duration) ? audio.duration : REC.end; REC.elapsed = Math.min(t, REC.end); };
    if (!mine[cur] && TAPES[cur].id !== "mine") bed.src = `audio/${TAPES[cur].id}-bed.mp3`; else bed.removeAttribute("src");
    describe();
  }
  function stopPlay(mode = "pause") { audio.pause(); bed.pause(); REC.setMode(mode); }
  async function startRecord() {
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { say("No microphone access. Allow the microphone to record onto the tape."); return; }
    stopPlay(null); chunks = []; recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (mine[cur]) URL.revokeObjectURL(mine[cur]);
      mine[cur] = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType || "audio/webm" }));
      const len = (performance.now() - recStart) / 1000; REC.setMode(null); REC.elapsed = 0; load(false); REC.end = len;
      say(`${TAPES[cur].title} · your recording (${Math.round(len)} s) · press ▶Ⅱ to listen`); recorder = null;
    };
    REC.setMode("record"); REC.elapsed = 0; REC.end = 0; recStart = performance.now(); recorder.start(250);
    say("● Recording… press REC again to stop.");
  }
  window.TAPE = {
    time: () => audio.currentTime,
    inserted(i) { cur = i; sfx("click"); load(true); },
    ejected() { if (recorder) recorder.stop(); stopPlay(null); sfx("eject"); cur = -1; describe(); },
    key(action) { // return true when the tape logic handled the key
      if (cur < 0) return false;
      if (action === "record") { if (recorder) recorder.stop(); else startRecord(); return true; }
      if (recorder) return true; // keys are blocked while recording
      if (action === "pause") {
        if (!srcOf(cur)) { say("Blank tape. Press REC to record your own."); return true; }
        if (REC.mode === "play") { stopPlay("pause"); describe(); return true; }
        if (REC.elapsed >= REC.end - 0.05) REC.elapsed = 0;
        audio.currentTime = REC.elapsed; audio.play().then(() => { if (bed.src) bed.play().catch(() => {}); }).catch(() => say("Press ▶Ⅱ again to start the sound."));
        REC.setMode("play"); describe(); return true;
      }
      if (action === "back" || action === "forward") { audio.pause(); bed.pause(); return false; } // the deck winds the tape itself
      if (action === "delete") {
        if (mine[cur]) { URL.revokeObjectURL(mine[cur]); delete mine[cur]; }
        stopPlay(null); setTimeout(() => load(false), 0); return false;
      }
      return false;
    },
  };
  audio.onended = () => { bed.pause(); REC.setMode(null); REC.elapsed = REC.end; describe(); };
  document.querySelectorAll("#tape-voices button").forEach((b) => b.addEventListener("click", () => {
    voice = b.dataset.voice; document.querySelectorAll("#tape-voices button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    if (cur >= 0 && !mine[cur]) { const playing = REC.mode === "play"; stopPlay(null); REC.elapsed = 0; load(false); if (playing) setTimeout(() => window.TAPE.key("pause"), 150); }
  }));
  if (REC.current && REC.current() >= 0) window.TAPE.inserted(REC.current()); else describe();
})();
