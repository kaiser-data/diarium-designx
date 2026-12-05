#!/bin/bash
# usage: gen.sh <out-dir> <name> <prompt> [reference image ...]
# Generates one image with Grok Imagine through the grok CLI and saves it as <out-dir>/<name>.jpg
out="$1"; name="$2"; prompt="$3"; shift 3
refs=""; for r in "$@"; do refs="$refs Use the image file $r as the visual reference for the material (edit or condition on it)."; done
cd "$out" && grok -p "Use your image generation tool (not code) to generate ONE image.$refs Prompt: $prompt
Save the result in the current directory as $name.jpg (convert if needed). Print only the saved path." > "$name.log" 2>&1
ls -la "$out/$name".* 2>/dev/null | head -2
