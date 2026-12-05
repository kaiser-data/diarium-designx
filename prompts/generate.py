#!/usr/bin/env python3
"""Loop through prompts.json, generate every image and download it.

  export OPENAI_API_KEY=...        # for --provider openai (ChatGPT's image model)
  export XAI_API_KEY=...           # for --provider xai   (Grok's image model)

  python3 -I prompts/generate.py --provider openai            # everything
  python3 -I prompts/generate.py --provider xai --only stickers,days
  python3 -I prompts/generate.py --provider openai --dry-run  # list what would run

Images land in prompts/out/<provider>/<id>.png. Existing files are skipped, so a
stopped run can simply be started again. Each prompt gets the shared style line.
"""
import argparse, base64, json, os, pathlib, sys, time, urllib.error, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
PROVIDERS = {
    "openai": {"url": "https://api.openai.com/v1/images/generations", "env": "OPENAI_API_KEY", "model": "gpt-image-2"},
    "xai": {"url": "https://api.x.ai/v1/images/generations", "env": "XAI_API_KEY", "model": "grok-2-image"},
}


def request(cfg, key, model, prompt, size):
    body = {"model": model, "prompt": prompt, "n": 1}
    if cfg is PROVIDERS["openai"]:
        body["size"] = size  # 1024x1024, 1536x1024 or 1024x1536
    else:
        body["response_format"] = "b64_json"  # Grok picks its own size
    req = urllib.request.Request(cfg["url"], data=json.dumps(body).encode(), method="POST",
                                 headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        item = json.load(r)["data"][0]
    if item.get("b64_json"):
        return base64.b64decode(item["b64_json"])
    with urllib.request.urlopen(item["url"], timeout=120) as r:
        return r.read()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--provider", choices=PROVIDERS, required=True)
    ap.add_argument("--model", help="override the model id")
    ap.add_argument("--only", help="comma-separated group or prompt ids")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    cfg = PROVIDERS[a.provider]
    data = json.loads((HERE / "prompts.json").read_text())
    only = set(filter(None, (a.only or "").split(",")))
    jobs = [(g, it) for g in data["groups"] for it in g["items"] if not only or g["id"] in only or it["id"] in only]
    out = HERE / "out" / a.provider
    out.mkdir(parents=True, exist_ok=True)

    if a.dry_run:
        for g, it in jobs:
            print(f"{g['id']:9} {it['id']:16} {it['size']}")
        print(f"{len(jobs)} images -> {out}")
        return 0

    key = os.environ.get(cfg["env"])
    if not key:
        sys.exit(f"Set {cfg['env']} first, e.g.  export {cfg['env']}=...")

    done = failed = 0
    for i, (g, it) in enumerate(jobs, 1):
        dst = out / f"{it['id']}.png"
        if dst.exists():
            print(f"[{i}/{len(jobs)}] skip {it['id']} (exists)")
            continue
        prompt = f"{it['prompt']}\n\nStyle: {data['style']}"
        for attempt in range(3):
            try:
                dst.write_bytes(request(cfg, key, a.model or cfg["model"], prompt, it["size"]))
                print(f"[{i}/{len(jobs)}] saved {dst.relative_to(HERE.parent)}")
                done += 1
                break
            except urllib.error.HTTPError as e:
                msg = e.read().decode(errors="replace")[:300]
                if e.code == 429 and attempt < 2:
                    print(f"  rate limited, waiting 20 s…"); time.sleep(20); continue
                print(f"[{i}/{len(jobs)}] FAILED {it['id']}: HTTP {e.code} {msg}"); failed += 1; break
            except Exception as e:  # network hiccup: retry
                if attempt < 2:
                    time.sleep(5); continue
                print(f"[{i}/{len(jobs)}] FAILED {it['id']}: {e}"); failed += 1
    print(f"done: {done} new, {failed} failed -> {out}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
