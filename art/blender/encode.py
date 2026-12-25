"""Lightmap EXRs -> denoised 8-bit WebP the game can decode: light = (texel^2.2) * scale. Scales go to lightmaps.json."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import numpy as np

name, res = sys.argv[-2], int(sys.argv[-1])
dst = os.environ["BOTTLE_GAME"]
os.makedirs(dst, exist_ok=True)
meta = f"{dst}/lightmaps.json"
scales = json.load(open(meta)) if os.path.exists(meta) else {}
s = reset(gpu=False)
for f in sorted(os.listdir(OUT)):
    if not (f.startswith(f"lm_{name}_") and f.endswith(".exr")):
        continue
    key = f[3:-4]
    im = bpy.data.images.load(f"{OUT}/{f}")
    w, h = im.size
    a = np.empty(w * h * 4, dtype=np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)[:, :, :3]
    # edge-aware enough for irradiance: a 3x3 median kills fireflies, then a small tent
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode="edge")
    st = np.stack([p[1 + dy:h + 1 + dy, 1 + dx:w + 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1)])
    med = np.median(st, axis=0)
    a = np.where(np.abs(a - med) > med * 0.6 + 1e-4, med, a) * 0.5 + med * 0.5
    top = float(np.percentile(a[a.sum(2) > 0], 99.7)) if a.any() else 1.0
    top = min(top, 3.0)  # a lamp inside its own glass would eat the whole range
    enc = np.clip(a / top, 0, 1) ** (1 / 2.2)
    if res != w:
        k = w // res
        enc = enc.reshape(res, k, res, k, 3).mean((1, 3))
    out = bpy.data.images.new(key, res, res)
    out.colorspace_settings.name = "Non-Color"
    px = np.ones((res, res, 4), dtype=np.float32)
    px[:, :, :3] = enc
    out.pixels.foreach_set(px.ravel())
    out.filepath_raw = f"{OUT}/{key}.png"
    out.file_format = "PNG"
    out.save()
    scales[key] = round(top, 5)
    os.system(f"magick '{OUT}/{key}.png' -quality 90 -define webp:method=6 '{dst}/{key}.webp'")
    print("ENC", key, top, os.path.getsize(f"{dst}/{key}.webp") // 1024, "KB")
json.dump(scales, open(meta, "w"), indent=1, sort_keys=True)
