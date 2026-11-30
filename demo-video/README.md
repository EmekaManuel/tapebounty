# TapeBounty demo film

`final-demo.mp4` is the finished film (1080p60, 2:42). `final-demo-4k.mp4` is the 4K master, kept locally and not
committed: `SCALE=2 CRF=21 ./pipeline/render.sh`. `final-demo.srt` has captions. See `storyboard.md` and `voiceover-script.md`.

`final-demo-compressed.mp4` (1080p30, about 19 MB) is for uploads and messages: `./pipeline/compress.sh`.

## Rebuild

Needs Node 24+, ffmpeg, Python 3, Foundry, and `ELEVENLABS_API_KEY` in the repo's `.env` (only to change narration or
music). The agent scene also needs the `claude` command.

```bash
./scripts/dev-fork.sh                         # 1. fresh fork, leave running
cd web && npm run dev                         # 2. the app, leave running
cd demo-video
node pipeline/capture.mjs                     # 3. film everything (or name scenes: home post solve ...)
python3 pipeline/voice.py                     # 4. narration; unchanged lines are cached and free
python3 pipeline/music.py                     #    score; delete assets/audio/music.mp3 to regenerate
python3 pipeline/sfx.py                       #    sound effects, synthesized from scratch
cd studio && npm install && npm run studio    # 5. edit live
cd .. && rm -rf studio/out && ./pipeline/render.sh && ./pipeline/master.sh   # 6. render, normalize loudness
python3 pipeline/srt.py                       # 7. captions
```

## Edit

- Words: `pipeline/narration.json`. Scenes re-time themselves to the new recording.
- Pauses: `PLAN` in `studio/src/timing.ts`. Visuals: `studio/src/scenes.tsx`. Camera and footage: `studio/src/kit.tsx`.
- Review frames without rendering: `node pipeline/stills.mjs /tmp/out step=3`.
- The film was shot before the November 30 security review. The flows look the same, but refilm before submitting. After
  a mainnet deployment, refilm against it and change the on-screen "local fork" notes in `scenes.tsx` and `kit.tsx`.

Raw footage (`assets/footage/*/*.jpg`, about 230 MB) is kept locally and not committed; `capture.mjs` recreates it.

## Rights

Sound effects are synthesized by `sfx.py`. Narration and music were generated with ElevenLabs on a paid Starter plan:
check that plan's current terms cover your use before publishing. Fonts (Geist, Instrument Serif) are under the SIL
Open Font License. Remotion is free for individuals and small teams; larger companies need a licence.
