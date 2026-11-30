#!/usr/bin/env bash
# Loudness-normalizes the render to -16 LUFS / -1.5 dBTP (two-pass) and writes final-demo.mp4.
set -euo pipefail
cd "$(dirname "$0")/.."
M=$(ffmpeg -hide_banner -i assets/render.mp4 -af loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$M" | python3 -c "import sys,json;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -y -v error -i assets/render.mp4 -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart \
  -af "loudnorm=I=-16:TP=-1.5:LRA=9:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" \
  -metadata title="TapeBounty" final-demo.mp4
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate,sample_rate -of default=nw=1 final-demo.mp4
