"""Generates the score with ElevenLabs Music. Cached: delete assets/audio/music.mp3 to regenerate. Never prints the key."""
import json, pathlib, sys, urllib.error, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "demo-video/assets/audio/music.mp3"
OUT.parent.mkdir(parents=True, exist_ok=True)
if OUT.exists(): sys.exit("cached")
key = next(l.split("=", 1)[1].strip().strip("\"'") for l in (ROOT / ".env").read_text().splitlines() if l.startswith("ELEVENLABS_API_KEY"))
prompt = ("Instrumental underscore for a premium technology product film. 100 BPM, D minor to F major. Restrained and precise: "
          "warm felt piano motif, soft analog pulse, muted marimba ticks, deep sub bass. First 25 seconds sparse and suspenseful, "
          "then a clean confident build with light electronic percussion, a fuller hopeful section from 90 seconds, resolving on one "
          "sustained warm chord. Leaves space for narration. No vocals, no EDM drop, no cymbal crashes.")
req = urllib.request.Request("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", json.dumps({"prompt": prompt, "music_length_ms": 164000, "force_instrumental": True}).encode(), {"xi-api-key": key, "content-type": "application/json"})
try:
    OUT.write_bytes(urllib.request.urlopen(req, timeout=280).read())
except urllib.error.HTTPError as e:
    sys.exit(f"HTTP {e.code} {e.read()[:400]}")
print("ok", OUT.stat().st_size)
