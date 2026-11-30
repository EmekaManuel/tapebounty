#!/usr/bin/env bash
# Renders in resumable segments with GPU compositing, then joins them with a separately rendered soundtrack.
# SCALE=2 renders 4K. Delete studio/out to start over (do this after any edit).
set -euo pipefail
cd "$(dirname "$0")/../studio"
S=${SCALE:-1}; O=out/x$S; mkdir -p "$O"
[ -d out/bundle ] || npx remotion bundle src/index.ts --out-dir out/bundle --log=error
N=$(npx remotion compositions out/bundle | grep -oE "[0-9]+ +\([0-9.]+ sec" | grep -oE "^[0-9]+")
[ -f out/audio.wav ] || npx remotion render out/bundle Film out/audio.wav --codec=wav --gl=angle --concurrency=${J:-4} --timeout=120000 --log=error
: > "$O/list.txt"
for ((a = 0, i = 0; a < N; a += 600, i++)); do
  b=$((a + 599 < N - 1 ? a + 599 : N - 1)); f=$(printf 'seg%03d.mp4' $i)
  [ -f "$O/$f" ] || { npx remotion render out/bundle Film "$O/tmp.mp4" --frames=$a-$b --muted --gl=angle --concurrency=${J:-4} --crf=${CRF:-16} --scale=$S --timeout=120000 --log=error && mv "$O/tmp.mp4" "$O/$f"; echo "$f $(date +%T)"; }
  echo "file '$f'" >> "$O/list.txt"
done
ffmpeg -y -v error -f concat -safe 0 -i "$O/list.txt" -i out/audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k ../assets/render.mp4
echo done
