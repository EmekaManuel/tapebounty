import json, subprocess, sys
picks = [p.split(":") for p in sys.argv[2:]]
args = []
for s, l in picks:
    d = json.load(open(f"{s}/scene.json")); t = d["labels"][l]
    args += ["-i", f"{s}/" + [x["f"] for x in d["frames"] if x["t"] <= t + 0.001][-1]]
n = len(picks)
fc = "".join(f"[{i}]scale=800:-1[v{i}];" for i in range(n)) + "".join(f"[v{i}]" for i in range(n)) + f"xstack=inputs={n}:layout=" + "|".join(f"{800 if i%2 else 0}_{i//2*450}" for i in range(n))
subprocess.run(["ffmpeg", "-y", "-v", "error", *args, "-filter_complex", fc, "-frames:v", "1", sys.argv[1]])
