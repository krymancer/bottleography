"""The biographer's study. Three hundred and eleven books in the same hand."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

mode = sys.argv[-1]
s = reset()
floorM = pbr("floor", "wood_floor_worn", tint=(0.40, 0.29, 0.23, 0.7), rough_mul=0.7)
wallM = pbr("wallpaper", "decrepit_wallpaper", tint=(0.42, 0.34, 0.26, 0.5))
wood = pbr("wood", "wood_cabinet_worn_long", tint=(0.42, 0.28, 0.21), rough_mul=0.7)
top = pbr("desktop", "rosewood_veneer1", tint=(0.40, 0.25, 0.2), rough_mul=0.6)
panel = pbr("panel", "dark_paneled_wood", tint=(1.0, 0.72, 0.56), rough_mul=0.8)
leather = pbr("leather", "brown_leather", tint=(0.20, 0.26, 0.20, 0.1), rough_mul=0.9)
beam = pbr("beam", "medieval_wood", tint=(0.42, 0.33, 0.27))
ceil = pbr("ceiling", "worn_plaster_wall", tint=(0.32, 0.29, 0.25, 0.4))
rug = pbr("rug", "denim_fabric", tint=(0.40, 0.09, 0.07, 0.0), rough=0.95)
brass = pbr("brass", color=(0.62, 0.42, 0.16), rough=0.28, metal=1.0)
paper = pbr("paper", color=(0.52, 0.45, 0.33), rough=0.9)
green = pbr("shade", color=(0.02, 0.10, 0.05), rough=0.15, emit=(0.10, 0.55, 0.22), emit_strength=0.10)
drape = pbr("drape", "denim_fabric", tint=(0.34, 0.10, 0.09, 0.0))
X0, X1, Z0, Z1, H = -2.4, 3.1, -2.1, 3.2, 3.0
static = []
add = static.append


def quad(pts, m, uv):
    me = bpy.data.meshes.new("quad")
    me.from_pydata([P(*p) for p in pts], [], [(0, 1, 2, 3)])
    add(finish(link(bpy.data.objects.new("quad", me)), m, uv))


quad([(X0, 0, Z1), (X1, 0, Z1), (X1, 0, Z0), (X0, 0, Z0)], floorM, 2.4)
quad([(X0, H, Z0), (X1, H, Z0), (X1, H, Z1), (X0, H, Z1)], ceil, 2.4)
quad([(X0, 0, Z0), (X1, 0, Z0), (X1, H, Z0), (X0, H, Z0)], wallM, 2.4)
quad([(X1, 0, Z0), (X1, 0, Z1), (X1, H, Z1), (X1, H, Z0)], wallM, 2.4)
quad([(X1, 0, Z1), (X0, 0, Z1), (X0, H, Z1), (X1, H, Z1)], wallM, 2.4)
wz, ww, y0, y1 = -0.35, 1.15, 0.95, 2.45
quad([(X0, 0, Z1), (X0, 0, wz + ww / 2), (X0, H, wz + ww / 2), (X0, H, Z1)], wallM, 2.4)
quad([(X0, 0, wz - ww / 2), (X0, 0, Z0), (X0, H, Z0), (X0, H, wz - ww / 2)], wallM, 2.4)
quad([(X0, 0, wz + ww / 2), (X0, 0, wz - ww / 2), (X0, y0, wz - ww / 2), (X0, y0, wz + ww / 2)], wallM, 2.4)
quad([(X0, y1, wz + ww / 2), (X0, y1, wz - ww / 2), (X0, H, wz - ww / 2), (X0, H, wz + ww / 2)], wallM, 2.4)
for z in (wz - ww / 2, wz + ww / 2):
    add(box(0.3, y1 - y0 + 0.2, 0.1, (X0 - 0.05, (y0 + y1) / 2, z), wood, 0.8, bevel=0.01))
add(box(0.42, 0.07, ww + 0.24, (X0 - 0.02, y0 - 0.02, wz), wood, 0.8, rot=True))
add(box(0.3, 0.1, ww + 0.2, (X0 - 0.05, y1 + 0.04, wz), wood, 0.8, rot=True))
for z in (wz,):
    add(box(0.05, y1 - y0, 0.04, (X0 - 0.1, (y0 + y1) / 2, z), wood, 0.8))
for y in (1.45, 1.95):
    add(box(0.05, 0.04, ww, (X0 - 0.1, y, wz), wood, 0.8))
# heavy curtains
for sgn in (-1, 1):
    pts = []
    me = bpy.data.meshes.new("drape")
    n = 26
    vs, fs = [], []
    for i in range(n + 1):
        t = i / n
        z = wz + sgn * (ww / 2 - 0.10 + t * 0.44)
        for y, amp in ((2.72, 0.5), (1.6, 0.8), (0.12, 1.15)):
            vs.append(P(X0 + 0.12 + 0.045 * amp * math.sin(t * 25 + y), y, z + sgn * (0.04 if y < 1 else 0)))
    for i in range(n):
        for j in range(2):
            a = i * 3 + j
            fs.append((a, a + 3, a + 4, a + 1))
    me.from_pydata(vs, [], fs)
    add(finish(link(bpy.data.objects.new("drape", me)), drape, 0.5, smooth=True))
add(cyl(0.018, 0.018, 2.0, (X0 + 0.12, 2.74, wz), brass, 10, axis="z"))
for x in (-1.0, 0.7, 2.4):
    add(box(0.16, 0.18, Z1 - Z0, (x, H - 0.09, (Z0 + Z1) / 2), beam, 1.2, bevel=0.01))
add(box(X1 - X0, 0.14, 0.05, ((X0 + X1) / 2, 0.07, Z0 + 0.02), wood, 0.8, rot=True))

# ---- the wall of lives ----
SP = [pbr(f"spine{i}", "brown_leather", tint=t, rough_mul=0.85, size=512) for i, t in enumerate([(0.34, 0.11, 0.09, 0.1), (0.13, 0.19, 0.14, 0.1), (0.26, 0.17, 0.10, 0.3), (0.11, 0.12, 0.17, 0.1), (0.09, 0.075, 0.07, 0.1)])]
gold = pbr("gilt", color=(0.50, 0.33, 0.10), rough=0.35, metal=0.9)
SX0, SX1 = -2.05, 2.75
rows = [0.52, 0.93, 1.34, 1.75, 2.16, 2.55]
for x in (SX0, -0.45, 1.15, SX1):
    add(box(0.06, 2.75, 0.32, (x, 1.42, Z0 + 0.17), wood, 0.8))
add(box(SX1 - SX0 + 0.16, 0.12, 0.38, ((SX0 + SX1) / 2, 2.84, Z0 + 0.19), wood, 0.8, rot=True, bevel=0.02))
add(box(SX1 - SX0, 0.42, 0.34, ((SX0 + SX1) / 2, 0.21, Z0 + 0.17), panel, 0.8))
for y in rows:
    add(box(SX1 - SX0, 0.03, 0.3, ((SX0 + SX1) / 2, y - 0.045, Z0 + 0.17), wood, 0.8, rot=True))
count = 0
for y in reversed(rows):
    x = SX0 + 0.05
    lean = 0
    while x < SX1 - 0.07 and count < 311:
        if min(abs(x + 0.02 - q) for q in (SX0, -0.45, 1.15, SX1)) < 0.055:
            x += 0.05
            continue
        if rnd.random() < 0.035:
            x += rnd.uniform(0.04, 0.15)
            continue
        w, h, d = rnd.uniform(0.026, 0.056), rnd.uniform(0.235, 0.325), rnd.uniform(0.17, 0.215)
        if y == rows[-1]:
            h = min(h, 0.24)
        m = rnd.choice(SP)
        rz = rnd.choice([0, 0, 0, 0, 0.06, -0.05])
        add(box(w, h, d, (x + w / 2, y - 0.03 + h / 2, Z0 + 0.06 + d / 2), m, 0.3, bevel=0.004, rz=rz))
        for yy in (0.2, 0.78):
            if rnd.random() < 0.6:
                add(box(w * 0.98, 0.006, 0.002, (x + w / 2, y - 0.03 + h * yy, Z0 + 0.0615 + d), gold, 1, bevel=0, rz=rz))
        x += w + 0.003 + abs(rz) * 0.2
        count += 1
print("BOOKS", count)

# ---- the desk ----
T = 0.77
add(box(1.75, 0.05, 0.92, (0, T - 0.025, -0.75), top, 1.4, rot=True, bevel=0.012))
add(box(1.35, 0.004, 0.62, (0, T + 0.001, -0.72), leather, 0.6, bevel=0))
for x in (-0.62, 0.62):
    add(box(0.42, 0.68, 0.8, (x, 0.36, -0.77), wood, 0.8, bevel=0.008))
    for i, y in enumerate((0.16, 0.38, 0.59)):
        add(box(0.36, 0.19, 0.02, (x, y, -0.365), wood, 0.5, rot=True, bevel=0.006))
        add(cyl(0.011, 0.011, 0.09, (x, y, -0.345), brass, 8, axis="x"))
add(box(0.84, 0.1, 0.72, (0, 0.67, -0.77), wood, 0.8, rot=True))
chair = model("painted_wooden_chair_02", tint=(0.17, 0.11, 0.085, 0.15), ratio=0.6)
add(place(chair, (0.02, 0, 0.16), math.pi + 0.12, center=True, height=0.95))
# lamp: brass stalk, green glass
L = (-0.62, T, -0.98)
add(lathe([(0, 0), (0.095, 0), (0.098, 0.012), (0.05, 0.028), (0.016, 0.04), (0.012, 0.36), (0.02, 0.38), (0, 0.39)], L, brass, 24))
shade = lathe([(0.05, 0.085), (0.06, 0.085), (0.15, 0.0), (0.147, 0.0), (0.056, 0.078), (0.05, 0.085)], (L[0] + 0.03, T + 0.375, L[2] + 0.05), green, 28)
shade.rotation_euler = Euler((-0.18, 0.12, 0))
add(shade)
# paper drifts, books pulled and not put back
for i in range(9):
    add(box(0.21, 0.0016, 0.297, (0.66 + rnd.uniform(-0.03, 0.03), T + 0.003 + i * 0.0018, -1.0 + rnd.uniform(-0.02, 0.02)), paper, 1, bevel=0, ry=rnd.uniform(-0.25, 0.25)))
add(box(0.21, 0.0012, 0.297, (-0.62, T + 0.004, -0.48), paper, 1, bevel=0, ry=0.4))


def stack(x, y, z, n):
    for i in range(n):
        h = rnd.uniform(0.028, 0.05)
        add(box(rnd.uniform(0.17, 0.21), h, rnd.uniform(0.24, 0.29), (x, y + h / 2, z), rnd.choice(SP), 0.3, bevel=0.005, ry=rnd.uniform(-0.4, 0.4)))
        add(box(0.165, h * 0.72, 0.246, (x + 0.006, y + h / 2, z), paper, 0.3, bevel=0, ry=0))
        y += h
    return y


yy = stack(0.42, T, -1.06, 2)
stack(1.35, 0, -1.45, 9)
stack(1.62, 0, -1.2, 5)
stack(-1.55, 0, -1.5, 7)
stack(-1.3, 0, 0.6, 4)
add(place(model("round_spectacles", ratio=0.5), (-0.36, T + 0.022, -0.44), 0.7, center=True))
add(lathe([(0, 0), (0.03, 0), (0.034, 0.03), (0.02, 0.045), (0.02, 0.055), (0, 0.055)], (0.2, T, -1.05), pbr("ink", color=(0.01, 0.01, 0.02), rough=0.1), 16))
add(place(model("marble_bust_01", tint=(0.5, 0.47, 0.42), ratio=0.4), (2.0, 0.93, -0.2), -1.1, center=True, height=0.5))
add(box(0.42, 0.92, 0.42, (2.0, 0.46, -0.2), panel, 0.8))
add(place(model("vintage_grandfather_clock_01", size=1024, tint=(0.4, 0.28, 0.22), ratio=0.4), (X1 - 0.28, 0, 1.2), -math.pi / 2, center=True, height=2.1))
add(place(model("fancy_picture_frame_01", tint=(0.42, 0.34, 0.26)), (X1 - 0.03, 1.8, -0.9), -math.pi / 2, 1.4))
add(place(model("vintage_suitcase", tint=(0.4, 0.33, 0.28), ratio=0.3), (-1.9, 0, 1.4), 1.3, 0.8, center=True))
add(box(2.6, 0.012, 1.9, (0.2, 0.006, 0.35), rug, 0.9, bevel=0))

warm, cold = (1, 0.62, 0.32), (0.32, 0.5, 1.0)
G = {"desk": [], "win": [], "shelf": []}
G["desk"].append(light("SPOT", (-0.57, 1.11, -0.90), 60, warm, 0.03, (0.05, T, -0.60), math.radians(116), 0.5))
G["win"].append(light("AREA", (X0 - 0.5, 2.3, wz), 60, cold, 1.0, (0.2, 0.6, wz + 0.3), size_y=1.3))
G["shelf"].append(light("POINT", (0.35, 2.5, -0.9), 42, warm, 0.25))

if mode == "preview":
    for i, c in enumerate([((0.95, 1.62, 0.62), (0.06, 0.80, -0.72), 33), ((1.95, 1.75, 1.7), (-0.1, 1.02, -0.75), 36), ((1.0, 1.35, 1.1), (0.1, 2.05, -1.9), 42)]):
        camera(*c)
        preview(f"{OUT}/study{i}.jpg")
else:
    room = join(static, "study")
    lightmap_uv(room)
    print("TRIS", sum(len(p.vertices) - 2 for p in room.data.polygons))
    if mode == "export":
        export([room], f"{OUT}/study.glb")
    else:
        bake_groups(room, G, "study", 2048, 256, only_indirect=("desk",))
