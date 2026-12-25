"""The Last Light, interior. blender -b --python bar.py -- [preview|bake|export]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

mode = sys.argv[-1]
s = reset()

floorM = pbr("floor", "wood_floor_worn", tint=(0.42, 0.30, 0.24, 0.7), rough_mul=0.62, normal=1.0)
wallM = pbr("wallpaper", "decrepit_wallpaper", tint=(0.36, 0.50, 0.40, 0.55))
panelM = pbr("panel", "dark_paneled_wood", tint=(1.1, 0.8, 0.62), rough_mul=0.8)
woodM = pbr("wood", "wood_cabinet_worn_long", tint=(0.55, 0.36, 0.26), rough_mul=0.7)
topM = pbr("bartop", "rosewood_veneer1", tint=(0.42, 0.26, 0.2), rough_mul=0.55)
beamM = pbr("beam", "medieval_wood", tint=(0.5, 0.38, 0.3), rough_mul=0.9)
ceilM = pbr("ceiling", "dark_wooden_planks", tint=(0.4, 0.33, 0.28))
brassM = pbr("brass", color=(0.62, 0.42, 0.16), rough=0.28, metal=1.0)
ironM = pbr("iron", color=(0.05, 0.05, 0.055), rough=0.5, metal=0.6)
leatherM = pbr("leather", "brown_leather", tint=(0.55, 0.2, 0.16), rough_mul=0.8)
paperM = pbr("paper", color=(0.62, 0.55, 0.42), rough=0.9)
glassM = pbr("glass", color=(0.5, 0.55, 0.5), rough=0.08)
paneM = pbr("pane", color=(0.02, 0.03, 0.05), rough=0.1)
clothM = pbr("cloth", "denim_fabric", tint=(0.2, 0.2, 0.22, 0.1))

X0, X1, Z0, Z1, H = -6.6, 7.0, -4.6, 6.0, 3.5
static = []
add = static.append


def wall(w, h, at, ry, m, uv):
    me = bpy.data.meshes.new("wall")
    me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)])
    ob = link(bpy.data.objects.new("wall", me))
    ob.location = P(*at)
    ob.rotation_euler = Euler((0, 0, ry))
    add(finish(ob, m, uv))


# ---- shell ----
cx, cz, w, d = (X0 + X1) / 2, (Z0 + Z1) / 2, X1 - X0, Z1 - Z0
me = bpy.data.meshes.new("floor")
me.from_pydata([P(X0, 0, Z1), P(X1, 0, Z1), P(X1, 0, Z0), P(X0, 0, Z0)], [], [(0, 1, 2, 3)])
add(finish(link(bpy.data.objects.new("floor", me)), floorM, 2.4))
me = bpy.data.meshes.new("ceil")
me.from_pydata([P(X0, H, Z0), P(X1, H, Z0), P(X1, H, Z1), P(X0, H, Z1)], [], [(0, 1, 2, 3)])
add(finish(link(bpy.data.objects.new("ceil", me)), ceilM, 2.0))
for x in (-5, -2.6, -0.2, 2.2, 4.6):
    add(box(0.2, 0.24, d, (x, H - 0.12, cz), beamM, 1.4, bevel=0.012))
wall(w, H, (cx, H / 2, Z0), 0, wallM, 2.6)
wall(w, H, (cx, H / 2, Z1), math.pi, wallM, 2.6)
wall(d, H, (X1, H / 2, cz), -math.pi / 2, wallM, 2.6)
# left wall, cut around two windows
WIN = [(-1.8, 1.5), (1.5, 1.5)]
WY0, WY1 = 1.0, 2.9
zs = [Z0] + [e for z, ww in WIN for e in (z - ww / 2, z + ww / 2)] + [Z1]
for a, b in zip(zs[0::2], zs[1::2]):
    wall(b - a, H, (X0, H / 2, (a + b) / 2), math.pi / 2, wallM, 2.6)
for z, ww in WIN:
    wall(ww, WY0, (X0, WY0 / 2, z), math.pi / 2, wallM, 2.6)
    wall(ww, H - WY1, (X0, (H + WY1) / 2, z), math.pi / 2, wallM, 2.6)
    for zz in (z - ww / 2, z + ww / 2):
        add(box(0.34, WY1 - WY0 + 0.24, 0.12, (X0 - 0.06, (WY0 + WY1) / 2, zz), woodM, 0.9, bevel=0.01))
    for yy, dd in ((WY0 - 0.03, 0.46), (WY1 + 0.05, 0.34)):
        add(box(dd, 0.09, ww + 0.3, (X0 - 0.02, yy, z), woodM, 0.9, rot=True, bevel=0.01))
    for zz in (z - ww / 6, z + ww / 6):
        add(box(0.05, WY1 - WY0, 0.035, (X0 - 0.1, (WY0 + WY1) / 2, zz), woodM, 0.9))
    for yy in (1.6, 2.25):
        add(box(0.05, 0.035, ww, (X0 - 0.1, yy, z), woodM, 0.9))
# wainscot, rail, skirting, cornice
WH = 1.02
for a, b in ((Z0, zs[1] - 0.06), (zs[1] - 0.06, zs[4] + 0.06), (zs[4] + 0.06, Z1)):
    add(box(0.05, min(WH, WY0 - 0.08), b - a, (X0 + 0.02, min(WH, WY0 - 0.08) / 2, (a + b) / 2), panelM, 1.5))
add(box(w, WH, 0.05, (cx, WH / 2, Z0 + 0.02), panelM, 1.5))
add(box(w, WH, 0.05, (cx, WH / 2, Z1 - 0.02), panelM, 1.5))
add(box(0.05, WH, d, (X1 - 0.02, WH / 2, cz), panelM, 1.5))
for zz in (Z0 + 0.05, Z1 - 0.05):
    add(box(w, 0.06, 0.1, (cx, WH + 0.02, zz), woodM, 0.9, rot=True))
    add(box(w, 0.14, 0.12, (cx, H - 0.07, zz), woodM, 0.9, rot=True, bevel=0.02))
add(box(0.1, 0.06, d, (X1 - 0.05, WH + 0.02, cz), woodM, 0.9))
add(box(0.12, 0.14, d, (X0 + 0.05, H - 0.07, cz), woodM, 0.9, bevel=0.02))

# ---- the door out, on the right-hand wall ----
dz = 3.7
add(box(0.12, 2.34, 0.14, (X1 - 0.04, 1.17, dz - 0.57), woodM, 0.9, bevel=0.012))
add(box(0.12, 2.34, 0.14, (X1 - 0.04, 1.17, dz + 0.57), woodM, 0.9, bevel=0.012))
add(box(0.14, 0.16, 1.4, (X1 - 0.04, 2.38, dz), woodM, 0.9, rot=True, bevel=0.012))
add(box(0.06, 1.0, 1.0, (X1 - 0.06, 0.5, dz), woodM, 0.8))
add(box(0.06, 0.12, 1.0, (X1 - 0.06, 2.22, dz), woodM, 0.8))
for zz in (dz - 0.44, dz, dz + 0.44):
    add(box(0.06, 1.2, 0.12 if zz != dz else 0.04, (X1 - 0.06, 1.6, zz), woodM, 0.8))
add(lathe([(0, 0), (0.03, 0.005), (0.035, 0.03), (0.02, 0.05), (0, 0.055)], (X1 - 0.13, 1.02, dz - 0.4), brassM))

# ---- counter and back bar ----
bx, bw = 2.3, 6.4
add(box(bw, 1.04, 0.62, (bx, 0.52, -2.95), panelM, 1.3))
for i in range(9):
    add(box(0.09, 1.0, 0.06, (bx - bw / 2 + 0.05 + i * (bw - 0.1) / 8, 0.52, -2.62), woodM, 0.7, bevel=0.012))
add(box(bw + 0.2, 0.07, 0.86, (bx, 1.08, -2.93), topM, 1.6, rot=True, bevel=0.02))
add(box(bw, 0.1, 0.1, (bx, 0.05, -2.6), woodM, 0.7, rot=True))
add(cyl(0.022, 0.022, bw - 0.1, (bx, 0.2, -2.42), brassM, 12, axis="x"))
for i in range(5):
    x = bx - bw / 2 + 0.4 + i * (bw - 0.8) / 4
    add(cyl(0.014, 0.014, 0.2, (x, 0.2, -2.52), brassM, 8, axis="z"))
# back cabinet and shelves with a mirror behind
add(box(bw, 0.9, 0.5, (bx, 0.45, Z0 + 0.27), panelM, 1.1))
add(box(bw + 0.1, 0.05, 0.56, (bx, 0.93, Z0 + 0.29), topM, 1.6, rot=True))
mirrorM = pbr("mirror", color=(0.10, 0.12, 0.115), rough=0.12, metal=0.9)
add(box(bw - 0.3, 1.9, 0.02, (bx, 1.95, Z0 + 0.06), mirrorM, 1.0))
SHELF = [1.42, 1.94, 2.46]
for y in SHELF:
    add(box(bw - 0.1, 0.035, 0.26, (bx, y - 0.02, Z0 + 0.19), topM, 1.2, rot=True))
for i in range(4):
    x = bx - bw / 2 + 0.06 + i * (bw - 0.12) / 3
    add(box(0.1, 2.05, 0.3, (x, 1.96, Z0 + 0.19), woodM, 0.8, bevel=0.014))
add(box(bw + 0.24, 0.22, 0.4, (bx, 3.06, Z0 + 0.22), woodM, 0.9, rot=True, bevel=0.03))

SHAPES = [
    [(0, 0), (0.036, 0), (0.038, 0.01), (0.038, 0.17), (0.03, 0.205), (0.014, 0.235), (0.013, 0.29), (0.016, 0.292), (0.016, 0.31), (0, 0.31)],
    [(0, 0), (0.044, 0), (0.046, 0.01), (0.046, 0.13), (0.04, 0.16), (0.016, 0.185), (0.015, 0.23), (0.019, 0.232), (0.019, 0.255), (0, 0.255)],
    [(0, 0), (0.05, 0), (0.054, 0.03), (0.05, 0.1), (0.022, 0.15), (0.014, 0.17), (0.014, 0.25), (0.02, 0.255), (0.02, 0.28), (0, 0.28)],
    [(0, 0), (0.031, 0), (0.032, 0.2), (0.03, 0.225), (0.013, 0.26), (0.012, 0.32), (0.015, 0.322), (0.015, 0.345), (0, 0.345)],
    [(0, 0), (0.04, 0), (0.028, 0.03), (0.052, 0.07), (0.05, 0.13), (0.02, 0.17), (0.015, 0.21), (0.024, 0.22), (0.02, 0.25), (0, 0.26)],
]
BOT = [pbr(f"bottle{i}", color=c, rough=0.08) for i, c in enumerate([(0.012, 0.05, 0.022), (0.10, 0.034, 0.008), (0.16, 0.085, 0.014), (0.02, 0.028, 0.032), (0.07, 0.008, 0.01), (0.14, 0.15, 0.125)])]
LABELS = [pbr("label0", color=(0.42, 0.36, 0.25), rough=0.9), pbr("label1", color=(0.16, 0.03, 0.025), rough=0.9), pbr("label2", color=(0.06, 0.06, 0.055), rough=0.9)]
tpl = []
for sh in SHAPES:
    o = lathe(sh, (0, -50, 0), None, 12)
    tpl.append((o.data, max(r for r, _ in sh[:4])))
    bpy.data.objects.remove(o)


def bottle(x, y, z, sc=1.0):
    k = rnd.randrange(len(SHAPES))
    me, r = tpl[k]
    o = link(bpy.data.objects.new("bottle", me.copy()))
    o.location = P(x, y, z)
    o.scale = (sc, sc, sc * rnd.uniform(0.92, 1.12))
    o.data.materials.append(rnd.choice(BOT))
    for p in o.data.polygons:
        p.use_smooth = True
    add(o)
    if k < 4 and rnd.random() < 0.75:
        l = cyl(r * sc + 0.0012, r * sc + 0.0012, 0.07 * sc, (x, y + 0.085 * sc, z), rnd.choice(LABELS), 12, caps=False)
        add(l)


for row, y in enumerate(SHELF):
    x = bx - bw / 2 + 0.2
    while x < bx + bw / 2 - 0.18:
        if rnd.random() > 0.07 and min(abs(x - (bx - bw / 2 + 0.06 + i * (bw - 0.12) / 3)) for i in range(4)) > 0.11:
            bottle(x, y, Z0 + 0.2 + rnd.uniform(-0.03, 0.05), rnd.uniform(0.95, 1.2))
        x += rnd.uniform(0.095, 0.15)
for x in (0.2, 0.33, 0.52, 3.9, 4.02, 4.6, 4.75, 4.86):
    bottle(x, 0.955, Z0 + 0.3 + rnd.uniform(-0.06, 0.1), 1.05)


def tumbler(x, y, z, sc=1.0, up=True):
    p = [(0, 0.004), (0.034, 0.0), (0.04, 0.095), (0.0365, 0.095), (0.031, 0.012), (0, 0.012)]
    if not up:
        p = [(r, 0.095 - yy) for r, yy in p]
    o = lathe(p, (x, y, z), glassM, 16, "tumbler", scale=sc)
    add(o)
    return o


for i in range(9):
    tumbler(1.05 + (i % 5) * 0.095, 1.115, -3.14 + (i // 5) * 0.095, up=False)
add(place(model("CashRegister_01", tint=(0.32, 0.25, 0.18, 0.25), ratio=0.5), (4.95, 1.115, -3.0), math.pi, height=0.46, center=True))
# three beer pulls
for x in (2.1, 2.24, 2.38):
    add(lathe([(0, 0), (0.035, 0), (0.03, 0.03), (0.014, 0.05), (0.012, 0.16), (0.02, 0.2), (0.022, 0.3), (0.012, 0.34), (0, 0.345)], (x, 1.115, -2.98), brassM if x != 2.24 else topM))
stool = model("bar_chair_round_01", tint=(0.6, 0.42, 0.34), ratio=0.25)
for x, r in ((0.1, 0.3), (1.35, -0.5), (2.7, 0.2), (4.1, 0.9)):
    add(place(stool, (x, 0, -2.0 + rnd.uniform(-0.05, 0.12)), r, center=True))

# ---- tables ----
tableT = model("round_wooden_table_01", size=1024, tint=(0.5, 0.36, 0.3), ratio=0.7)
chairT = model("painted_wooden_chair_02", tint=(0.17, 0.11, 0.085, 0.15), ratio=0.6)
lo, hi = bounds(tableT)
TS = 1.36 / (hi.x - lo.x)
TOP = (hi.z - lo.z) * TS
print("TABLETOP", TOP)


def table(x, z, ry=0.0):
    o = place(tableT, (x, 0, z), ry, TS, center=True)
    o.scale.z = TS * 0.77 / TOP
    add(o)


table(0, 0, 0.4)
for x, z in ((-3.9, -2.2), (-3.6, 3.4), (3.7, 2.3), (0.6, 4.3)):
    table(x, z, rnd.uniform(0, 3))
    for k in range(3 if x < 0 else 2):
        a = rnd.uniform(-0.2, 0.2) + k * 2.1
        c = place(chairT, (x + math.sin(a) * 0.3, 1.23, z + math.cos(a) * 0.3), a, center=True, height=0.93)
        c.matrix_world = Matrix.Translation(P(x + math.sin(a) * 0.3, 0.77 + 0.47, z + math.cos(a) * 0.3)) @ Euler((math.pi + 0.06, 0.05, a)).to_matrix().to_4x4() @ Matrix.Scale(0.95, 4) @ Matrix.Translation((0, 0, -0.45))
        add(c)
# his chair stays; the writer's is a separate piece that moves
add(place(chairT, (0, 0, -0.93), 0.0, center=True, height=0.95, name="his_chair"))
add(place(chairT, (0.02, 0, 0.98), math.pi + 0.08, center=True, height=0.95, name="your_chair"))

# ---- things on walls and floors ----
add(place(model("vintage_grandfather_clock_01", size=1024, tint=(0.4, 0.28, 0.22), ratio=0.4), (-1.75, 0, Z0 + 0.26), 0, center=True, height=2.15))
pic1 = model("fancy_picture_frame_01", tint=(0.5, 0.42, 0.34))
pic2 = model("fancy_picture_frame_02", tint=(0.42, 0.34, 0.26), ratio=0.25)
for t, x, y, sc in ((pic1, -2.9, 1.95, 1.25), (pic2, -4.0, 2.05, 1.0), (pic1, -5.3, 1.9, 1.5)):
    add(place(t, (x, y, Z0 + 0.03), 0, sc, rz=rnd.uniform(-0.03, 0.03)))
add(place(pic2, (X0 + 0.03, 2.0, -0.15), math.pi / 2, 0.8))
add(place(pic1, (X0 + 0.03, 1.9, 3.6), math.pi / 2, 1.4))
add(place(model("dartboard", tint=(0.6, 0.5, 0.42), ratio=0.4), (X0 + 0.05, 1.75, -3.6), math.pi / 2, 1.0))
bar = model("wooden_barrels_01", tint=(0.42, 0.32, 0.26), ratio=0.12) if False else None
crate = model("wooden_crate_01", tint=(0.4, 0.32, 0.26))
add(place(crate, (5.9, 0, -3.9), 0.2, center=True, height=0.42))
add(place(crate, (5.95, 0.42, -3.92), -0.15, center=True, height=0.4))
# coat stand by the window
add(cyl(0.022, 0.028, 1.75, (-6.05, 0.875, 3.0), topM, 10))
add(lathe([(0, 0), (0.2, 0), (0.17, 0.03), (0.04, 0.06), (0, 0.06)], (-6.05, 0, 3.0), topM))
# radiator under the window
for i in range(11):
    add(box(0.12, 0.6, 0.05, (X0 + 0.16, 0.42, -2.35 + i * 0.11), ironM, 1.0, bevel=0.02))

# ---- on the table ----
T = 0.772
add(lathe([(0, 0), (0.07, 0), (0.078, 0.028), (0.068, 0.028), (0.058, 0.01), (0, 0.008)], (-0.26, T, -0.2), ironM, 24, "ashtray"))
for i in range(5):
    a = rnd.uniform(0, 6)
    add(cyl(0.004, 0.004, 0.028, (-0.26 + math.cos(a) * 0.03, T + 0.016, -0.2 + math.sin(a) * 0.03), paperM, 6, axis=rnd.choice("xz")))
tumbler(0.24, T, -0.3)
tumbler(-0.27, T, 0.32)
whisky = pbr("whisky", color=(0.30, 0.11, 0.015), rough=0.05)
add(cyl(0.031, 0.033, 0.035, (0.24, T + 0.03, -0.3), whisky, 16))
add(cyl(0.031, 0.035, 0.05, (-0.27, T + 0.037, 0.32), whisky, 16))
add(place(model("cigarette_pack", tint=(0.45, 0.4, 0.34, 0.6), ratio=0.3), (0.36, T, -0.12), 0.7, center=True))
add(place(model("vintage_lighter", ratio=0.25), (0.30, T, -0.03), -0.4, center=True))

# ---- hanging lamps (geometry); the lamp over the table is separate so it can be clicked and swing ----
lampT = model("hanging_industrial_lamp", size=512, tint=(0.35, 0.4, 0.34), ratio=0.6)
lo, hi = bounds(lampT)
bulbM = pbr("bulb", color=(1, 0.8, 0.5), emit=(1, 0.62, 0.3), emit_strength=6)
PEND = [0.5, 2.3, 4.1]
for x in PEND:
    add(place(lampT, (x, H - 0.22, -2.75), rnd.uniform(0, 3), 0.62))
hang = place(lampT, (0, H, 0), 0.5, 0.86, name="lamp")
LAMP_Y = H + lo.z * 0.86
print("LAMPY", LAMP_Y)
add(cyl(0.004, 0.004, 0.3, (0, H - 0.1, 0), ironM, 6))

# ---- neon over the back bar: glass tubes from single strokes ----
import neon
neon_on, neon_dead = neon.sign("THE LAST LIGHT", (bx, 2.72, Z0 + 0.46), 0.26, dead="")
neonM = pbr("neon", color=(0.1, 0, 0), emit=(1, 0.10, 0.05), emit_strength=14)
for o in neon_on:
    o.data.materials.clear()
    o.data.materials.append(neonM)

# ---- lights, one bake per switch ----
warm, cold, red = (1, 0.56, 0.26), (0.32, 0.5, 1.0), (1, 0.09, 0.04)
G = {"pend": [], "neon": list(neon_on), "win": [], "lamp": []}
for x in PEND:
    G["pend"].append(light("SPOT", (x, 2.42, -2.75), 75, warm, 0.05, (x, 0, -2.75), math.radians(150), 0.7))
    G["pend"].append(light("POINT", (x, 2.40, -2.75), 6, warm, 0.05))
# under-shelf glow so the bottles read as glass
for y in SHELF:
    G["pend"].append(light("AREA", (bx, y + 0.38, Z0 + 0.33), 3.5, (1, 0.5, 0.2), 6.0, (bx, y, Z0 + 0.1), size_y=0.06))
G["neon"].append(light("AREA", (bx, 2.72, Z0 + 0.55), 14, red, 2.6, (bx, 1.9, 2), size_y=0.3))
for z, ww in WIN:
    G["win"].append(light("AREA", (X0 - 0.6, 2.6, z), 150, cold, 1.3, (-3.0, 0.2, z + 0.5), size_y=1.6))
G["win"].append(light("AREA", (X1 - 0.02, 1.62, dz), 14, (1, 0.16, 0.1), 0.8, (3, 0.6, dz - 0.6), size_y=1.1))
G["lamp"].append(light("SPOT", (0, LAMP_Y - 0.03, 0), 260, (1, 0.66, 0.36), 0.05, (0, 0, 0), math.radians(74), 0.35))

if mode == "preview":
    for i, c in enumerate([((5.4, 2.5, 5.0), (0.0, 0.95, -1.2), 46), ((1.7, 1.55, 2.5), (-0.1, 1.05, -0.8), 38), ((-5.2, 1.6, 4.6), (2.5, 1.2, -3), 48)]):
        camera(*c)
        preview(f"{OUT}/bar{i}.jpg")
else:
    room = join(static, "bar")
    lightmap_uv(room)
    print("TRIS", sum(len(p.vertices) - 2 for p in room.data.polygons))
    if mode == "export":
        neon_ob = join(neon_on, "neon")
        export([room, hang, neon_ob], f"{OUT}/bar.glb")
    else:
        bake_groups(room, G, "bar", 2048, 256, only_indirect=("lamp",))
