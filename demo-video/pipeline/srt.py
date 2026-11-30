"""Writes captions (final-demo.srt) from the narration's word timestamps."""
import json, pathlib, re
R = pathlib.Path(__file__).resolve().parents[1]
plan = re.findall(r"\['(\w+)', ([\d.]+), ([\d.]+)\]", (R / "studio/src/timing.ts").read_text())
ts = lambda s: f"{int(s//3600):02}:{int(s//60%60):02}:{int(s%60):02},{int(s*1000%1000):03}"
t, out = 0.0, []
for id, pre, post in plan:
    v = json.loads((R / f"assets/voice/{id}.json").read_text()); at = t + float(pre); cur = []
    for w in v["words"]:
        cur.append(w)
        n = len(" ".join(x[0] for x in cur))
        if w[0][-1] in ".?!:" or (n > 34 and w[0][-1] == ",") or n > 58:
            out.append((at + cur[0][1], at + cur[-1][2], " ".join(x[0] for x in cur))); cur = []
    if cur: out.append((at + cur[0][1], at + cur[-1][2], " ".join(x[0] for x in cur)))
    t = at + v["end"] + float(post)
(R / "final-demo.srt").write_text("\n".join(f"{i}\n{ts(a)} --> {ts(b+.15)}\n{s}\n" for i, (a, b, s) in enumerate(out, 1)))
print(len(out), "captions,", round(t, 1), "s")
