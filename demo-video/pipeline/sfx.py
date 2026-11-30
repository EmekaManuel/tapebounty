"""Synthesizes every sound effect from scratch (no samples, no licences)."""
import math, pathlib, random, struct, wave
OUT = pathlib.Path(__file__).resolve().parents[1] / "assets/audio"; OUT.mkdir(parents=True, exist_ok=True)
SR = 44100; random.seed(7)
def save(name, dur, f):
    x = [f(i / SR) for i in range(int(dur * SR))]
    n = len(x); fade = int(.008 * SR)
    for i in range(min(fade, n)): x[n - 1 - i] *= i / fade
    m = max(map(abs, x)) or 1
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(v / m * 24000)) for v in x))
s = lambda f, t: math.sin(2 * math.pi * f * t)
noise = lambda: random.uniform(-1, 1)
save("click", .06, lambda t: s(1900, t) * math.exp(-t * 190) + .4 * noise() * math.exp(-t * 420))
save("tick", .05, lambda t: s(1150, t) * math.exp(-t * 150))
save("key", .04, lambda t: .7 * noise() * math.exp(-t * 260) + .4 * s(420, t) * math.exp(-t * 160))
save("thud", .9, lambda t: s(52 + 40 * math.exp(-t * 26), t) * math.exp(-t * 5) + .12 * noise() * math.exp(-t * 70))
save("chime", 1.6, lambda t: sum(a * s(f, t) * math.exp(-t * d) for f, a, d in ((698.46, 1, 3), (880, .7, 3.4), (1046.5, .5, 4), (2093, .12, 7))) * min(1, t * 220))
save("error", .35, lambda t: (s(196, t) + .5 * s(185, t)) * math.exp(-t * 11) * min(1, t * 200))
lp = [0.0]
def whoosh(t):
    e = math.sin(math.pi * min(1, t / .7)) ** 2
    c = .01 + .12 * e
    lp[0] += c * (noise() - lp[0])
    return lp[0] * e
save("whoosh", .7, whoosh)
