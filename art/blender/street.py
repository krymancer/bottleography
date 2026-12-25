"""Wharf Street in the rain, the Last Light at the end of it."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import neon

mode = sys.argv[-1]
s = reset()
cobble = pbr("cobble", "cobblestone_floor_08", tint=(0.42, 0.42, 0.46, 0.4), rough_mul=0.62)
pave = pbr("pave", "cobblestone_floor_04", tint=(0.36, 0.36, 0.4, 0.4), rough_mul=0.7)
brickA = pbr("brickA", "dark_brick_wall", tint=(0.62, 0.50, 0.46, 0.7), rough_mul=0.75)
brickB = pbr("brickB", "worn_brick_wall", tint=(0.34, 0.27, 0.25, 0.6), rough_mul=0.8)
plaster = pbr("plaster", "worn_plaster_wall", tint=(0.30, 0.30, 0.28, 0.4))
wood = pbr("shopwood", "wood_cabinet_worn_long", tint=(0.22, 0.16, 0.14), rough_mul=0.5)
panel = pbr("shoppanel", "dark_paneled_wood", tint=(0.7, 0.5, 0.42), rough_mul=0.6)
slate = pbr("slate", "roof_slates_02", tint=(0.3, 0.3, 0.34, 0.3), rough_mul=0.6)
stone = pbr("stone", "worn_plaster_wall", tint=(0.42, 0.41, 0.39, 0.3))
iron = pbr("iron", color=(0.02, 0.022, 0.025), rough=0.35, metal=0.4)
dark = pbr("darkglass", color=(0.006, 0.008, 0.012), rough=0.06)
amber = pbr("amber", color=(0.1, 0.05, 0.02), emit=(1, 0.5, 0.18), emit_strength=1.6)
amberDim = pbr("amberdim", color=(0.1, 0.05, 0.02), emit=(1, 0.45, 0.16), emit_strength=0.5)
curtain = pbr("curtain", color=(0.12, 0.05, 0.035), rough=0.95)
static = []
add = static.append


def quad(pts, m, uv, name="quad"):
    me = bpy.data.meshes.new(name)
    me.from_pydata([P(*p) for p in pts], [], [(0, 1, 2, 3)])
    add(finish(link(bpy.data.objects.new(name, me)), m, uv))


# ---- ground: a cambered carriageway, kerbs, flagged pavements ----
quad([(-2.0, 0, 18), (2.0, 0, 18), (2.0, 0, 1.6), (-2.0, 0, 1.6)], cobble, 2.4)
quad([(-9, 0, 1.6), (9, 0, 1.6), (9, 0, 0.9), (-9, 0, 0.9)], cobble, 2.4)
quad([(2.0, 0, 3.6), (9, 0, 3.6), (9, 0, 1.6), (2.0, 0, 1.6)], cobble, 2.4)
quad([(-9, 0, 3.6), (-2.0, 0, 3.6), (-2.0, 0, 1.6), (-9, 0, 1.6)], cobble, 2.4)
add(box(18, 0.12, 1.1, (0, 0.04, 0.4), pave, 1.6, bevel=0.02))
for sx in (-1, 1):
    add(box(1.4, 0.12, 14.4, (sx * 2.7, 0.04, 10.8), pave, 1.6, bevel=0.02))
    for i in range(20):
        add(box(0.16, 0.14, 0.7, (sx * 2.05, 0.045, 3.95 + i * 0.72), stone, 0.8, bevel=0.015))
for i in range(25):
    add(box(0.7, 0.14, 0.16, (-8.6 + i * 0.72, 0.045, 0.98), stone, 0.8, bevel=0.015))


def window(x, y, z, face, w=0.8, h=1.3, lit=None):
    """face: 'z' looks toward +z, 'l' a left-hand wall looking +x, 'r' the opposite."""
    def b(ww, hh, dd, ox, oy, oz, m, uv=0.9):
        if face == "z":
            add(box(ww, hh, dd, (x + ox, y + oy, z + oz), m, uv))
        else:
            k = 1 if face == "l" else -1
            add(box(dd, hh, ww, (x + oz * k, y + oy, z + ox), m, uv))
    b(w, h, 0.02, 0, 0, 0.012, lit or dark)
    b(w + 0.3, 0.16, 0.12, 0, h / 2 + 0.08, 0.05, stone)
    b(w + 0.24, 0.09, 0.2, 0, -h / 2 - 0.04, 0.08, stone)
    for o in (-w / 2, w / 2):
        b(0.07, h, 0.08, o, 0, 0.04, wood)
    b(0.035, h, 0.04, 0, 0, 0.03, wood)
    b(w, 0.05, 0.05, 0, 0.02, 0.035, wood)
    if lit:
        b(w * 0.26, h, 0.02, -w * 0.36, 0, 0.026, curtain)
        b(w * 0.26, h, 0.02, w * 0.36, 0, 0.026, curtain)


def terrace(side, z0, z1, h, m, lit=()):
    k = -1 if side == "l" else 1
    x = k * 3.35
    if side == "l":
        quad([(x, 0, z1), (x, 0, z0), (x, h, z0), (x, h, z1)], m, 2.6)
    else:
        quad([(x, 0, z0), (x, 0, z1), (x, h, z1), (x, h, z0)], m, 2.6)
    quad([(x - (0 if k > 0 else 6), 0, z0), (x + (6 if k > 0 else 0), 0, z0), (x + (6 if k > 0 else 0), h, z0), (x - (0 if k > 0 else 6), h, z0)][::-1], m, 2.6)
    add(box(0.34, 0.22, z1 - z0 + 0.1, (x, h, (z0 + z1) / 2), stone, 1.0, bevel=0.03))
    add(box(0.14, 0.16, z1 - z0, (x - k * 0.05, 2.95, (z0 + z1) / 2), stone, 1.0, bevel=0.02))
    add(box(0.10, 0.5, z1 - z0, (x - k * 0.04, 0.25, (z0 + z1) / 2), stone, 1.0, bevel=0.01))
    n = int((z1 - z0) / 1.55)
    for r in range(int((h - 3.0) / 1.9)):
        for i in range(n):
            window(x, 4.0 + r * 1.9, z0 + (i + 0.5) * (z1 - z0) / n, side, lit=lit and {q[:2]: q[2] for q in lit}.get((r, i)))
    for i in range(n):  # ground floor: shutters and doors
        z = z0 + (i + 0.5) * (z1 - z0) / n
        if (i + (k > 0)) % 3 == 1:
            add(box(0.07, 2.2, 0.95, (x - k * 0.03, 1.15, z), panel, 0.9))
            add(box(0.2, 0.16, 1.25, (x - k * 0.06, 2.34, z), stone, 0.9, bevel=0.02))
            add(box(0.5, 0.14, 1.1, (x - k * 0.28, 0.14, z), stone, 0.9, bevel=0.02))
        else:
            window(x, 1.65, z, side, 0.9, 1.4)
    for z in (z0 + 0.25, z1 - 0.3):
        add(cyl(0.05, 0.05, h, (x - k * 0.09, h / 2, z), iron, 10))


terrace("l", 3.7, 9.2, 7.4, brickB, lit=((1, 1, amberDim),))
terrace("l", 9.25, 18, 9.2, brickA)
terrace("r", 3.7, 10.4, 8.8, brickA, lit=((0, 3, amber),))
terrace("r", 10.45, 18, 6.9, brickB)

# ---- the Last Light ----
W = 7.6
quad([(-W / 2, 3.25, 0), (W / 2, 3.25, 0), (W / 2, 6.6, 0), (-W / 2, 6.6, 0)], brickA, 2.6)
for sx, a, b, hh in ((-1, W / 2, 9, 5.2), (1, W / 2, 9, 7.8)):
    m = plaster if sx < 0 else brickB
    x0, x1 = (sx * b, sx * a) if sx < 0 else (sx * a, sx * b)
    quad([(x0, 0, 0.02), (x1, 0, 0.02), (x1, hh, 0.02), (x0, hh, 0.02)], m, 2.6)
    for i in range(3):
        window(sx * (a + 0.9 + i * 1.7), 4.0, 0.03, "z")
        window(sx * (a + 0.9 + i * 1.7), 1.6, 0.03, "z", 0.9, 1.4)
# slate roof with chimneys
quad([(-W / 2 - 0.2, 6.5, 0.35), (W / 2 + 0.2, 6.5, 0.35), (W / 2 + 0.2, 8.7, -2.4), (-W / 2 - 0.2, 8.7, -2.4)], slate, 2.0)
add(box(W + 0.4, 0.14, 0.18, (0, 6.5, 0.36), iron, 1))
for x in (-2.7, 2.3):
    add(box(0.9, 2.2, 0.6, (x, 8.6, -1.9), brickB, 1.6))
    for o in (-0.24, 0.0, 0.24):
        add(cyl(0.09, 0.075, 0.42, (x + o, 9.9, -1.9), stone, 10))
for x in (-2.55, -0.85, 0.85, 2.55):
    window(x, 4.75, 0.01, "z", 0.95, 1.5, lit=amberDim if x == 0.85 else None)
# shopfront
add(box(W, 0.55, 0.34, (0, 3.02, 0.10), wood, 1.2, rot=True, bevel=0.03))
add(box(W + 0.2, 0.10, 0.52, (0, 3.33, 0.16), wood, 1.2, rot=True, bevel=0.03))
DX = 1.05
cols = [-W / 2 + 0.12, -0.02 + 0.32, DX + 0.68, W / 2 - 0.12]
for x in cols:
    add(box(0.24, 2.75, 0.24, (x, 1.42, 0.08), wood, 0.8, bevel=0.02))
    add(box(0.32, 0.24, 0.32, (x, 0.2, 0.08), wood, 0.8, bevel=0.02))
for a, b in ((cols[0], cols[1]), (cols[2], cols[3])):
    cx, ww = (a + b) / 2, b - a - 0.24
    add(box(ww, 0.75, 0.12, (cx, 0.47, 0.04), panel, 0.95))
    add(box(ww, 0.08, 0.24, (cx, 0.88, 0.08), wood, 0.9, rot=True))
    n = 5 if ww > 2.5 else 3
    for i in range(1, n):
        add(box(0.045, 1.84, 0.06, (a + 0.12 + ww * i / n, 1.82, 0.03), wood, 0.9))
    for y in (1.52, 2.14):
        add(box(ww, 0.045, 0.06, (cx, y, 0.03), wood, 0.9, rot=True))
    quad([(a, 0.9, -0.01), (b, 0.9, -0.01), (b, 2.76, -0.01), (a, 2.76, -0.01)], pbr("shopglass", color=(0.14, 0.06, 0.02), rough=0.12, emit=(1, 0.42, 0.14), emit_strength=0.12), 1.0, "shopglass")
    quad([(a, 0.9, 0.0), (b, 0.9, 0.0), (b, 1.42, 0.0), (a, 1.42, 0.0)], curtain, 1.0)
# door
for x in (DX - 0.5, DX + 0.5):
    add(box(0.1, 2.5, 0.16, (x, 1.32, 0.05), wood, 0.8))
add(box(0.9, 1.05, 0.06, (DX, 0.62, 0.0), panel, 0.8))
add(box(0.9, 0.12, 0.06, (DX, 2.30, 0.0), wood, 0.8))
for x in (DX - 0.39, DX + 0.39):
    add(box(0.12, 1.2, 0.06, (x, 1.7, 0.0), wood, 0.8))
quad([(DX - 0.35, 1.12, 0.0), (DX + 0.35, 1.12, 0.0), (DX + 0.35, 2.26, 0.0), (DX - 0.35, 2.26, 0.0)], pbr("doorglass", color=(0.14, 0.06, 0.02), rough=0.12, emit=(1, 0.42, 0.14), emit_strength=0.16), 1.0, "doorglass")
add(box(1.1, 0.12, 0.5, (DX, 0.12, 0.35), stone, 0.9, bevel=0.02))
add(cyl(0.02, 0.02, 0.3, (DX + 0.33, 1.05, 0.06), pbr("brass", color=(0.6, 0.4, 0.15), rough=0.3, metal=1.0), 8))

# ---- the sign: half burnt out ----
on, off = neon.sign("THE LAST LIGHT", (0.0, 3.62, 0.30), 0.52, dead="10000000011111", r=0.017)
neonM = pbr("neon", color=(0.1, 0, 0), emit=(1, 0.10, 0.05), emit_strength=16)
deadM = pbr("neondead", color=(0.10, 0.045, 0.04), rough=0.15)
for o in on + off:
    o.data.materials.clear()
    o.data.materials.append(neonM if o in on else deadM)
add(box(5.9, 0.05, 0.05, (0, 3.56, 0.24), iron, 1))
add(box(5.9, 0.05, 0.05, (0, 4.2, 0.24), iron, 1))
for x in (-2.8, -1.4, 0, 1.4, 2.8):
    add(box(0.04, 0.72, 0.04, (x, 3.88, 0.22), iron, 1))
    add(box(0.04, 0.04, 0.26, (x, 4.2, 0.1), iron, 1))

# ---- street furniture ----
lamp = model("street_lamp_01", tint=(0.5, 0.5, 0.5), ratio=0.35)
LAMPS = [(-2.3, 7.4), (2.32, 13.6)]
for x, z in LAMPS:
    add(place(lamp, (x, 0.08, z), 0.3, center=True, height=4.0))
bars = model("wooden_barrels_01", tint=(0.32, 0.26, 0.22), ratio=0.10)
can = model("metal_trash_can", tint=(0.35, 0.33, 0.33), ratio=0.3)
add(place(can, (-2.75, 0.1, 5.1), 0.4, 0.9, center=True))
crate = model("wooden_crate_01", tint=(0.34, 0.28, 0.24))
for p, r, h in (((2.75, 0.1, 5.6), 0.3, 0.42), ((2.8, 0.52, 5.55), -0.2, 0.38), ((2.65, 0.1, 6.35), -0.1, 0.42), ((-3.2, 0.1, 0.55), 0.1, 0.42)):
    add(place(crate, p, r, center=True, height=h))
# wires across the street
for z, y in ((8.2, 6.4), (11.8, 6.9), (5.2, 5.9)):
    add(tube([(-3.35 + 6.7 * i / 14, y - 0.55 * math.sin(math.pi * i / 14), z + 0.4 * i / 14) for i in range(15)], 0.012, iron, res=1))
# masts beyond the roofs
for x, h in ((-6.5, 12.5), (-4.9, 10.5), (6.0, 13)):
    add(cyl(0.12, 0.05, h, (x, h / 2, -9), iron, 6))
    for y in (0.55, 0.75):
        add(cyl(0.04, 0.04, 3.2, (x, h * y, -9), iron, 6, axis="x"))

# ---- lights ----
gas, cold, red, inn = (1, 0.60, 0.28), (0.30, 0.45, 0.85), (1, 0.09, 0.04), (1, 0.48, 0.18)
G = {"lamps": [], "neon": list(on), "win": [], "moon": []}
for x, z in LAMPS:
    G["lamps"].append(light("POINT", (x, 3.62, z), 130, gas, 0.12))
G["neon"].append(light("AREA", (-0.6, 3.9, 0.45), 120, red, 3.6, (-0.6, 1.5, 5), size_y=0.5))
G["win"].append(light("AREA", (-1.6, 1.8, 0.12), 46, inn, 3.2, (-1.6, 0.6, 4), size_y=1.7))
G["win"].append(light("AREA", (2.75, 1.8, 0.12), 24, inn, 1.6, (2.75, 0.6, 4), size_y=1.7))
G["win"].append(light("AREA", (DX, 1.7, 0.1), 14, inn, 0.7, (DX, 0.4, 3), size_y=1.1))
G["win"].append(light("POINT", (2.9, 4.0, 9.2), 10, inn, 0.2))
G["moon"].append(light("AREA", (2, 16, 8), 3200, cold, 14, (0, 0, 5)))
bpy.context.view_layer.update()

if mode == "preview":
    for i, c in enumerate([((0.9, 0.95, 12.2), (-0.1, 2.05, 0), 34), ((1.7, 1.35, 5.6), (-0.1, 1.9, 0), 38)]):
        camera(*c)
        preview(f"{OUT}/street{i}.jpg")
else:
    room = join(static, "street")
    lightmap_uv(room)
    print("TRIS", sum(len(p.vertices) - 2 for p in room.data.polygons))
    if mode == "export":
        export([room, join(on, "neon"), join(off, "neondead")], f"{OUT}/street.glb")
    else:
        bake_groups(room, G, "street", 2048, 256)
