#!/usr/bin/env python3
"""Inline fonts, images and sounds into one self-contained journal.html.

Placeholders in src/journal.src.html:
  {{FONT:/abs/path.woff2}}  {{IMG:name.jpg}}  {{SND:name.mp3}}
Run: python3 -I build.py   (from anywhere)
"""
import base64, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
MIME = {".woff2": "font/woff2", ".jpg": "image/jpeg", ".png": "image/png", ".mp3": "audio/mpeg"}


def data_uri(path: pathlib.Path) -> str:
    return f"data:{MIME[path.suffix]};base64,{base64.b64encode(path.read_bytes()).decode()}"


def main() -> int:
    src = (HERE / "src" / "journal.src.html").read_text()
    roots = {"FONT": None, "IMG": HERE / "assets" / "img", "SND": HERE / "assets" / "snd"}

    def sub(m: re.Match) -> str:
        kind, ref = m.group(1), m.group(2)
        path = pathlib.Path(ref) if roots[kind] is None else roots[kind] / ref
        if not path.exists():
            sys.exit(f"missing asset: {path}")
        return data_uri(path)

    out = re.sub(r"\{\{(FONT|IMG|SND):([^}]+)\}\}", sub, src)
    dst = HERE / "journal.html"
    dst.write_text(out)
    print(f"{dst}  {dst.stat().st_size / 1e6:.2f} MB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
