"""Generates narration with word timings from ElevenLabs. Cached per line and text: unchanged lines cost nothing.
Reads ELEVENLABS_API_KEY from the repo's .env. Never prints it."""
import base64, hashlib, json, os, pathlib, sys, urllib.error, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "demo-video/assets/voice"
OUT.mkdir(parents=True, exist_ok=True)
VOICE = os.environ.get("VOICE", "JBFqnCBsd6RMkjVDRZzb")  # George, a stock ElevenLabs voice
key = next(l.split("=", 1)[1].strip().strip("\"'") for l in (ROOT / ".env").read_text().splitlines() if l.startswith("ELEVENLABS_API_KEY"))
lines = json.loads((ROOT / "demo-video/pipeline/narration.json").read_text())
for i, l in enumerate(lines):
    tag = hashlib.sha256((VOICE + l["text"]).encode()).hexdigest()[:12]
    meta = OUT / f"{l['id']}.json"
    if meta.exists() and json.loads(meta.read_text()).get("tag") == tag:
        continue
    body = {
        "text": l["text"], "model_id": "eleven_multilingual_v2",
        "voice_settings": {"stability": 0.5, "similarity_boost": 0.8, "style": 0.12, "use_speaker_boost": True, "speed": 1.03},
        "previous_text": lines[i - 1]["text"] if i else None, "next_text": lines[i + 1]["text"] if i + 1 < len(lines) else None,
    }
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128",
                                 json.dumps(body).encode(), {"xi-api-key": key, "content-type": "application/json"})
    try:
        d = json.load(urllib.request.urlopen(req, timeout=90))
    except urllib.error.HTTPError as e:
        sys.exit(f"{l['id']}: HTTP {e.code} {e.read()[:300]}")
    (OUT / f"{l['id']}.mp3").write_bytes(base64.b64decode(d["audio_base64"]))
    a = d["alignment"]
    words, cur, start = [], "", 0.0
    for c, s, e in zip(a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]):
        if c == " ":
            if cur: words.append([cur, start, end])
            cur = ""
        else:
            if not cur: start = s
            cur += c
            end = e
    if cur: words.append([cur, start, end])
    meta.write_text(json.dumps({"tag": tag, "text": l["text"], "end": a["character_end_times_seconds"][-1], "words": words}))
total = 0
for l in lines:
    end = json.loads((OUT / f"{l['id']}.json").read_text())["end"]
    total += end
    print(f"{l['id']:9s} {end:5.2f}s")
print(f"speech {total:.1f}s")
