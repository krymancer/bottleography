"""Neon lettering: every letter is a few strokes of bent glass tube."""
from lib import *

A = math.pi


def arc(cx, cy, rx, ry, a0, a1, n=10):
    return [(cx + rx * math.cos(a0 + (a1 - a0) * i / n), cy + ry * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


G = {
    "T": (0.62, [[(0, 1), (0.62, 1)], [(0.31, 1), (0.31, 0)]]),
    "H": (0.62, [[(0, 0), (0, 1)], [(0.62, 0), (0.62, 1)], [(0, 0.52), (0.62, 0.52)]]),
    "E": (0.52, [[(0.52, 1), (0, 1), (0, 0), (0.52, 0)], [(0, 0.52), (0.42, 0.52)]]),
    "L": (0.5, [[(0, 1), (0, 0), (0.5, 0)]]),
    "A": (0.68, [[(0, 0), (0.34, 1), (0.68, 0)], [(0.13, 0.36), (0.55, 0.36)]]),
    "S": (0.52, [arc(0.26, 0.75, 0.25, 0.25, 0.25, A * 1.5) + arc(0.26, 0.25, 0.26, 0.25, A * 0.5, -A + 0.25)]),
    "I": (0.0, [[(0, 0), (0, 1)]]),
    "G": (0.66, [arc(0.34, 0.5, 0.34, 0.5, 0.75, A * 2 - 0.5, 16) + [(0.66, 0.44), (0.38, 0.44)]]),
}


def sign(text, at, h, dead="", r=0.011):
    """dead: indices (as characters in a string of 0/1) of letters that no longer light."""
    x, on, off = 0.0, [], []
    gap = 0.26
    width = sum((0.45 if c == " " else G[c][0] + gap) for c in text) - gap
    for i, c in enumerate(text):
        if c == " ":
            x += 0.45
            continue
        w, strokes = G[c]
        for st in strokes:
            pts = [(at[0] + (x + px - width / 2) * h, at[1] + py * h, at[2]) for px, py in st]
            o = tube(pts, r, None, "tube")
            (off if i < len(dead) and dead[i] == "1" else on).append(o)
        x += w + gap
    return on, off
