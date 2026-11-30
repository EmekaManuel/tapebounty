#!/usr/bin/env bash
# Makes final-demo-compressed.mp4 from final-demo.mp4. CRF: higher is smaller (default 25).
set -euo pipefail
cd "$(dirname "$0")/.."
ffmpeg -y -v error -i final-demo.mp4 -vf fps=30 -c:v libx264 -preset veryslow -crf "${CRF:-25}" -tune animation \
  -pix_fmt yuv420p -profile:v high -c:a aac -b:a 128k -ar 48000 -movflags +faststart -metadata title="TapeBounty" \
  "${OUT:-final-demo-compressed.mp4}"
