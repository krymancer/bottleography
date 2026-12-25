"""Bellwether, 1683: the three places he talks about, twice each. What he says (a) and what she wrote (b).
blender -b --python visions.py -- fire|lock|river a|b|z [width] [samples]
z writes nearness for the parallax: red is version a, green version b (as two passes, merged by encode.py)."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import noise as mn

args = sys.argv[sys.argv.index("--") + 1:]
scene, ver = args[0], args[1]
W = int(args[2]) if len(args) > 2 else 1152
SPP = int(args[3]) if len(args) > 3 else 192
DEPTH = ver.startswith("z")
if DEPTH:
    ver = ver[1]
A, B = ver == "a", ver == "b"
s = reset(samples=SPP)
s.cycles.max_bounces = 5
s.cycles.volume_bounces = 0
s.cycles.sample_clamp_indirect = 3
s.cycles.use_adaptive_sampling = True
AIR = []

snow = pbr("snow", "snow_02", tint=(0.92, 0.95, 1.0))
stoneM = pbr("stoneM", "mossy_stone_wall", tint=(0.62, 0.62, 0.62, 0.5))
wattle = pbr("wattle", "worn_plaster_wall", tint=(0.62, 0.55, 0.45, 0.6))
beam = pbr("beam", "medieval_wood", tint=(0.42, 0.34, 0.28))
plank = pbr("plank", "dark_wooden_planks", tint=(0.75, 0.62, 0.5))
thatch = pbr("thatch", "thatch_roof_angled", tint=(0.55, 0.48, 0.38))
slate = pbr("slate", "roof_slates_02", tint=(0.42, 0.42, 0.46, 0.4))
iron = pbr("iron", color=(0.02, 0.02, 0.022), rough=0.4, metal=0.6)
bark = pbr("bark", color=(0.03, 0.026, 0.024), rough=0.95)
skin = pbr("skin", color=(0.42, 0.26, 0.19), rough=0.6)


def glow(name, c, k):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs[0].default_value, e.inputs[1].default_value = (*c, 1), k
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(e.outputs[0], o.inputs[0])
    return m


def cloth(c):
    return pbr("cloth", color=c, rough=0.95)


def sky(low, high, k=1.0):
    nt = s.world.node_tree
    bg = nt.nodes["Background"]
    tc, sep, ramp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeSeparateXYZ"), nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs[2], ramp.inputs[0])
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (*low, 1), (*high, 1)
    ramp.color_ramp.elements[1].position = 0.45
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = k


def air(density, color=(1, 1, 1), size=(90, 30, 90), at=(0, 12, -20), anis=0.35):
    if DEPTH:
        return
    m = bpy.data.materials.new("air")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    v = nt.nodes.new("ShaderNodeVolumeScatter")
    v.inputs["Color"].default_value = (*color, 1)
    v.inputs["Density"].default_value = density
    v.inputs["Anisotropy"].default_value = anis
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(v.outputs[0], o.inputs["Volume"])
    box(*size, at, m, None, bevel=0)


def flames(x, y, z, w, h, d, k=26.0, seed=0.0):
    """A fire as light only: a stretched noise, eaten away toward the top and the sides."""
    if DEPTH:
        return
    m = bpy.data.materials.new("fire")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N = nt.nodes.new

    def math_(op, a, b=0.0, c=None):
        n = N("ShaderNodeMath")
        n.operation = op
        for i, v in enumerate((a, b, c)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]
    tc, sep = N("ShaderNodeTexCoord"), N("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    gx, gy, gz = sep.outputs
    mp = N("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (w * 0.9, d * 0.9, h * 0.42)
    mp.inputs["Location"].default_value = (seed, seed * 2, -seed)
    nt.links.new(tc.outputs["Generated"], mp.inputs[0])
    no = N("ShaderNodeTexNoise")
    no.inputs["Scale"].default_value, no.inputs["Detail"].default_value, no.inputs["Distortion"].default_value = 1.5, 5, 0.9
    nt.links.new(mp.outputs[0], no.inputs["Vector"])
    side = lambda g: math_("POWER", math_("ABSOLUTE", math_("SUBTRACT", math_("MULTIPLY", g, 2.0), 1.0)), 2.4)
    v = math_("SUBTRACT", math_("MULTIPLY", no.outputs[0], 2.1), math_("MULTIPLY", gz, 1.05))
    v = math_("SUBTRACT", v, math_("MULTIPLY", math_("MAXIMUM", side(gx), side(gy)), 0.9))
    v = math_("MAXIMUM", math_("SUBTRACT", v, 0.36), 0.0)
    ramp = N("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    e[0].color, e[1].color = (1.0, 0.10, 0.008, 1), (1.0, 0.62, 0.20, 1)
    e[1].position = 0.55
    nt.links.new(v, ramp.inputs[0])
    em = N("ShaderNodeEmission")
    nt.links.new(ramp.outputs[0], em.inputs[0])
    nt.links.new(math_("MULTIPLY", math_("POWER", v, 1.7), k), em.inputs[1])
    o = N("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], o.inputs["Volume"])
    box(w, h, d, (x, y + h / 2, z), m, None, bevel=0)
    light("POINT", (x, y + h * 0.45, z + d * 0.4), 260 * w * h * 0.13, (1.0, 0.33, 0.07), 0.9)


def smoke(x, y, z, r, h, density=0.5, color=(0.02, 0.018, 0.018), lean=0.0, seed=0.0):
    if DEPTH:
        return
    m = bpy.data.materials.new("smoke")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N = nt.nodes.new
    tc, no, sub, mul = N("ShaderNodeTexCoord"), N("ShaderNodeTexNoise"), N("ShaderNodeMath"), N("ShaderNodeMath")
    no.inputs["Scale"].default_value, no.inputs["Detail"].default_value, no.inputs["Distortion"].default_value = 0.9, 5, 0.6
    mp = N("ShaderNodeMapping")
    mp.inputs["Location"].default_value = (seed, 0, seed)
    nt.links.new(tc.outputs["Object"], mp.inputs[0])
    nt.links.new(mp.outputs[0], no.inputs["Vector"])
    sub.operation, mul.operation = "SUBTRACT", "MULTIPLY"
    sub.use_clamp = True
    nt.links.new(no.outputs[0], sub.inputs[0])
    sub.inputs[1].default_value = 0.44
    nt.links.new(sub.outputs[0], mul.inputs[0])
    mul.inputs[1].default_value = density * 12
    v = N("ShaderNodeVolumePrincipled")
    v.inputs["Color"].default_value = (*color, 1)
    nt.links.new(mul.outputs[0], v.inputs["Density"])
    o = N("ShaderNodeOutputMaterial")
    nt.links.new(v.outputs[0], o.inputs["Volume"])
    ob = cyl(r * 0.4, r, h, (x, y + h / 2, z), m, 14)
    ob.rotation_euler = Euler((0, lean, 0))


def scatter(n, area, r, m, seed=1):
    """Snow in the air, or embers: one mesh of small tetrahedra."""
    rr = random.Random(seed)
    me = bpy.data.meshes.new("flakes")
    vs, fs = [], []
    (x0, x1), (y0, y1), (z0, z1) = area
    for _ in range(n):
        c = P(rr.uniform(x0, x1), rr.uniform(y0, y1), rr.uniform(z0, z1))
        q = r * rr.uniform(0.5, 1.5)
        k = len(vs)
        vs += [c + Vector(v) * q for v in ((1, 1, 1), (-1, -1, 1), (-1, 1, -1), (1, -1, -1))]
        fs += [(k, k + 1, k + 2), (k, k + 3, k + 1), (k, k + 2, k + 3), (k + 1, k + 3, k + 2)]
    me.from_pydata(vs, [], fs)
    ob = link(bpy.data.objects.new("flakes", me))
    me.materials.append(m)
    AIR.append(ob)


def ground(size, step, height, m=snow, at=(0, 0), uv=3.0):
    """height(x, z) in game coordinates."""
    n = int(size / step)
    vs = [P(at[0] + (i / n - 0.5) * size, 0, at[1] + (j / n - 0.5) * size) for j in range(n + 1) for i in range(n + 1)]
    for v in vs:
        v.z = height(v.x, -v.y)
    fs = [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(n) for i in range(n)]
    me = bpy.data.meshes.new("ground")
    me.from_pydata(vs, [], fs)
    return finish(link(bpy.data.objects.new("ground", me)), m, uv, smooth=True)


def bumps(x, z, k=0.10):
    return k * mn.noise((x * 0.35, z * 0.35, 0.3)) + k * 0.4 * mn.noise((x * 1.3, z * 1.3, 4.0))


def prints(path, stride=0.36, gap=0.11):
    """Boot prints along a polyline: [(x, z, dx, dz)]."""
    out, side, carry = [], 1, 0.0
    for (x0, z0), (x1, z1) in zip(path, path[1:]):
        L = math.hypot(x1 - x0, z1 - z0)
        dx, dz = (x1 - x0) / L, (z1 - z0) / L
        t = carry
        while t < L:
            out.append((x0 + dx * t - dz * gap * side, z0 + dz * t + dx * gap * side, dx, dz))
            side = -side
            t += stride
        carry = t - L
    return out


def pressed(steps, x, z, depth=0.11):
    h = 0.0
    for px, pz, dx, dz in steps:
        ax, az = x - px, z - pz
        if abs(ax) > 0.4 or abs(az) > 0.4:
            continue
        u, v = (ax * dx + az * dz) / 0.15, (-ax * dz + az * dx) / 0.062
        r = u * u + v * v
        h -= depth * math.exp(-r ** 2)
        h += 0.03 * math.exp(-((r ** 0.5 - 1.55) ** 2) * 6)
    return h


def prism(w, d, y0, rise, x, z, m, over=0.35, thick=0.22, ry=0.0, uv=1.6, name="roof"):
    """A gabled roof, ridge along z."""
    hw, hd = w / 2 + over, d / 2 + over
    drop_ = rise * over / (w / 2)
    a = [(-hw, -drop_), (0, rise), (hw, -drop_), (hw, -drop_ - thick), (0, rise - thick), (-hw, -drop_ - thick)]
    vs = [Vector((px, -k * hd, py)) for k in (1, -1) for px, py in a]
    fs = [(0, 1, 7, 6), (1, 2, 8, 7), (2, 3, 9, 8), (3, 4, 10, 9), (4, 5, 11, 10), (5, 0, 6, 11), (0, 5, 4, 1), (1, 4, 3, 2), (6, 7, 10, 11), (7, 8, 9, 10)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    ob = link(bpy.data.objects.new(name, me))
    ob.location = P(x, y0, z)
    ob.rotation_euler = Euler((0, 0, ry))
    return finish(ob, m, uv)


def softened(ob, amt, cuts=3, seed=0.0):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=cuts, use_grid_fill=True)
    for v in bm.verts:
        v.co += Vector(mn.noise_vector(v.co * 0.9 + Vector((seed, seed, 0)))) * amt
    bm.to_mesh(ob.data)
    bm.free()
    for p in ob.data.polygons:
        p.use_smooth = True


def house(x, z, w, d, h, rise, ry=0.0, lit=0, barn=False, seed=0.0, burnt=False, roof=thatch):
    R = Matrix.Rotation(ry, 4, "Y")

    def at(lx, ly, lz):
        v = R @ Vector((lx, ly, lz))
        return (x + v.x, v.y, z + v.z)
    box(w, h, d, at(0, h / 2, 0), plank if barn else wattle, 1.8, ry=ry, rot=barn)
    # gable ends
    for k in (1, -1):
        me = bpy.data.meshes.new("gable")
        me.from_pydata([Vector((-w / 2, -k * d / 2, 0)), Vector((w / 2, -k * d / 2, 0)), Vector((0, -k * d / 2, rise))], [], [(0, 1, 2)])
        g = link(bpy.data.objects.new("gable", me))
        g.location, g.rotation_euler = P(x, h, z), Euler((0, 0, ry))
        finish(g, plank if barn else wattle, 1.8, rot=barn)
    f = d / 2 + 0.03
    for lx in (-w / 2, w / 2, 0) if not barn else (-w / 2, w / 2):
        box(0.17, h, 0.14, at(lx, h / 2, f), beam, 1.0, ry=ry)
    box(w + 0.2, 0.17, 0.14, at(0, h, f), beam, 1.0, ry=ry, rot=True)
    if not barn:
        for k in (-1, 1):
            box(0.12, w * 0.52, 0.08, at(k * w * 0.25, h * 0.55, f), beam, 1.0, ry=ry, rz=k * 0.75)
    softened(prism(w, d, h, rise, x, z, roof if not burnt else beam, ry=ry), 0.05, seed=seed)
    if not burnt:
        softened(prism(w * 0.98, d * 0.98, h + 0.20, rise * 1.01, x, z, snow, ry=ry, thick=0.2, over=0.30), 0.09, seed=seed + 5)
    warm = glow("warm", (1.0, 0.45, 0.13), 5.0 if not burnt else 22.0)
    for i in range(lit):
        lx = (i - (lit - 1) / 2) * w * 0.5
        box(0.42, 0.5, 0.03, at(lx, h * 0.6, f + 0.02), warm, None, ry=ry, bevel=0)
        for q in (-0.23, 0, 0.23):
            box(0.05, 0.56, 0.05, at(lx + q, h * 0.6, f + 0.05), beam, 1.0, ry=ry)
        box(0.5, 0.05, 0.05, at(lx, h * 0.6, f + 0.05), beam, 1.0, ry=ry)
    return at


def villager(x, z, h=1.6, ry=0.0, c=(0.05, 0.045, 0.04), bow=0.14, y=0.0, shawl=None):
    k = h / 1.62
    m, m2 = cloth(c), cloth(shawl or tuple(v * 1.7 for v in c))
    top = P(x, y, z)
    parts = [
        lathe([(0.30, 0.0), (0.27, 0.35), (0.20, 0.85), (0.185, 1.0), (0.215, 1.22), (0.17, 1.38), (0.05, 1.44)], (0, 0, 0), m, 14, scale=k),
        lathe([(0.29, 0.92), (0.265, 1.10), (0.215, 1.30), (0.10, 1.43)], (0, 0, 0), m2, 14, scale=k),
        lathe([(0.105, 1.36), (0.145, 1.46), (0.135, 1.58), (0.07, 1.665), (0.0, 1.68)], (0, 0, 0), m2, 12, scale=k),
    ]
    for o in parts:
        for v in o.data.vertices:
            v.co.x *= 1.12
            b = max(0.0, v.co.z / k - 0.8) * bow * k
            v.co.y -= b * (1 + v.co.z * 0.3)
            n = mn.noise(v.co * 5 + Vector((x * 3, z, 0)))
            v.co += Vector((n, n, 0)) * 0.018
        o.location, o.rotation_euler = top, Euler((0, 0, ry))


def man(x, z, ry, y=0.0, rx=0.0):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{OUT}/standing.glb")
    new = [o for o in bpy.data.objects if o not in before]
    e = link(bpy.data.objects.new("man", None))
    for o in new:
        if o.type == "MESH" and o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks:
                kb.value = 0
        if o.parent is None:
            o.parent = e
    e.location, e.rotation_euler = P(x, y, z), Euler((rx, 0, ry))
    return e


def tree(x, z, h, seed, y=0.0):
    rr = random.Random(seed)
    cu = bpy.data.curves.new("tree", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", 1.0, 1

    def limb(p, d, L, r, depth):
        n = 5
        sp = cu.splines.new("POLY")
        sp.points.add(n)
        q = p.copy()
        for i in range(n + 1):
            sp.points[i].co, sp.points[i].radius = (*q, 1), r * (1 - 0.55 * i / n)
            if i and depth < 5 and rr.random() < (0.85 if depth else 0.6 if i > 1 else 0):
                nd = (d + Vector((rr.gauss(0, 0.6), rr.gauss(0, 0.6), rr.uniform(-0.05, 0.4)))).normalized()
                limb(q.copy(), nd, L * rr.uniform(0.5, 0.72), r * (1 - 0.55 * i / n) * 0.62, depth + 1)
            d = (d + Vector((rr.gauss(0, 0.13), rr.gauss(0, 0.13), rr.gauss(0.03, 0.07)))).normalized()
            q += d * L / n
    limb(P(x, y - 0.1, z), Vector((0, 0, 1)), h * 0.5, h * 0.026, 0)
    ob = link(bpy.data.objects.new("tree", cu))
    cu.materials.append(bark)


def fence(p0, p1, n, h=0.9):
    rr = random.Random(n)
    for i in range(n + 1):
        t = i / n
        box(0.09, h * rr.uniform(0.8, 1.1), 0.09, (p0[0] + (p1[0] - p0[0]) * t, h / 2, p0[1] + (p1[1] - p0[1]) * t), beam, 0.6, rz=rr.uniform(-0.1, 0.1))
    ang = math.atan2(-(p1[1] - p0[1]), p1[0] - p0[0])
    L = math.dist(p0, p1)
    for y in (0.4, 0.72):
        box(L, 0.07, 0.05, ((p0[0] + p1[0]) / 2, y, (p0[1] + p1[1]) / 2), beam, 0.8, ry=ang, rot=True)
        box(L, 0.05, 0.07, ((p0[0] + p1[0]) / 2, y + 0.055, (p0[1] + p1[1]) / 2), snow, 0.8, ry=ang)


def chimney_smoke(x, y, z, seed):
    smoke(x, y, z, 0.9, 6.0, 0.10, (0.55, 0.58, 0.66), 0.25, seed)


# ————————————————————————————————————————————————————————————————
if scene == "fire":
    CAM = camera((0.5, 1.45, 7.2), (-0.35, 2.35, -8), 40)
    steps = prints([(0.35, 7.0), (0.1, 3.0), (-0.3, -1.0), (-1.2, -7.0)]) if A else prints([(-0.1, 7.0), (-0.15, 2.6)])
    trod = prints([(2.2, 6.0), (0.9, 0.0), (0.2, -6.5)], 0.42) + prints([(-2.6, 5.0), (-1.0, 0.5), (-0.6, -6.5)], 0.4)
    ground(60, 0.5, lambda x, z: bumps(x, z, 0.35) - 0.12 - (0.6 if abs(x) < 8.5 and -10.5 < z < 7.5 else 0), at=(0, -14))
    ground(18, 0.05, lambda x, z: bumps(x, z, 0.16) - 0.10 * math.exp(-(x / 1.7) ** 2) + pressed(steps + trod, x, z) + max(0, abs(x) - 3) ** 1.5 * 0.05, at=(0, -1.5), uv=2.4)
    # the grain house stands across the end of the lane
    g = house(-0.6, -13.0, 7.4, 6.0, 3.1, 3.9, 0.0, barn=True, seed=2, burnt=B)
    if B:  # what is left of the front: boards with the fire standing behind them
        rb = random.Random(4)
        box(7.2, 3.1, 0.02, (-0.6, 1.55, -9.965), glow("behind", (1.0, 0.30, 0.05), 9), None, bevel=0)
        me = bpy.data.meshes.new("behind")
        me.from_pydata([P(-4.2, 3.1, -9.96), P(3.0, 3.1, -9.96), P(-0.6, 6.85, -9.96)], [], [(0, 1, 2)])
        link(bpy.data.objects.new("behind", me)).data.materials.append(glow("behind2", (1.0, 0.36, 0.07), 14))
        for i in range(27):
            x = -4.25 + i * 0.281
            top = 3.1 + 3.9 * (1 - min(1, abs(x + 0.6) / 3.7)) - rb.uniform(0.0, 1.3) * (0.3 if i % 4 else 1)
            box(0.281 - rb.choice([0.008, 0.012, 0.03, 0.07]), top, 0.07, (x, top / 2, -9.90), plank, 1.2, rot=True, rz=rb.uniform(-0.012, 0.012))
    box(2.3, 2.5, 0.1, (-0.6, 1.25, -9.86), beam, 1.1)
    box(0.08, 2.5, 0.16, (-0.6, 1.25, -9.84), iron, 1)
    box(2.6, 0.2, 0.24, (-0.6, 2.6, -9.82), beam, 1.0, rot=True)
    H = [(-5.7, -5.2, 4.4, 5.0, 2.3, 2.5, 0.62), (5.6, -6.2, 4.6, 5.2, 2.4, 2.6, -0.58), (-6.0, 2.0, 4.2, 5.0, 2.2, 2.4, 1.25), (6.1, 1.0, 4.4, 5.0, 2.3, 2.5, -1.2), (-9.5, -15, 5, 6, 2.4, 2.7, 0.4), (9.2, -16, 5, 6, 2.4, 2.8, -0.4)]
    for i, (x, z, w, d, h, r, ry) in enumerate(H):
        house(x, z, w, d, h, r, ry, lit=2 if A and i in (0, 1, 3) else 1 if B and i < 4 else 0, seed=i * 3.1)
        box(0.7, 1.8, 0.7, (x * 1.06, h + r + 0.1, z - 1.2), stoneM, 1.0)
    fence((-4.6, 5.8), (-2.9, -1.2), 7)
    fence((3.3, 6.0), (3.0, -1.6), 7)
    for i, (x, z, h) in enumerate([(-9, -9, 9), (8.6, -11, 10), (3.9, -21, 12), (-5.5, -22, 12), (11.5, -5, 9)]):
        tree(x, z, h, 40 + i)
    if A:
        sky((0.62, 0.40, 0.33), (0.10, 0.16, 0.30), 1.5)
        light("SUN", (0, 10, 0), 0.9, (0.60, 0.70, 1.0), 0.5, target=(0.9, 0, -1.6))
        light("AREA", (-0.6, 3.2, -9.2), 160, (1, 0.5, 0.18), 1.4, target=(-0.6, 0, -7))
        rr = random.Random(5)
        for i in range(15):
            x = -0.3 + i * 0.13 + rr.uniform(-0.22, 0.22) + 0.02 * i * i * 0.35
            z = -9.0 + i * 0.5
            c = rr.choice([(0.020, 0.018, 0.018), (0.030, 0.020, 0.014), (0.016, 0.019, 0.023), (0.040, 0.030, 0.020)])
            villager(x, z, rr.choice([1.6, 1.66, 1.52, 1.7, 1.12]), math.pi + rr.uniform(-0.35, 0.35), c, rr.uniform(0.08, 0.22), y=-0.08)
        for i, (x, z, w, d, h, r, ry) in enumerate(H[:2] + H[4:]):
            chimney_smoke(x * 1.06, h + r + 0.9, z - 1.2, i * 7.0)
        air(0.012, (0.75, 0.82, 1.0))
        scatter(5200, ((-9, 9), (0, 9), (-10, 5.2)), 0.007, snow)
    else:
        sky((0.030, 0.007, 0.004), (0.003, 0.004, 0.008), 0.9)
        flames(-0.6, 2.6, -13.0, 8.2, 9.5, 5.4, 34, 1.3)
        for i, (x, z, w, d, h, r, ry) in enumerate(H):
            flames(x, h + 0.5, z, w * 1.0, 5.4, d * 0.9, 24, 3.7 + i * 2.1)
        light("AREA", (-0.6, 3.6, -8.6), 420, (1, 0.36, 0.08), 6, target=(0, 0.4, 3))
        smoke(-1.5, 9.5, -17, 9, 16, 0.20, (0.05, 0.03, 0.025), 0.2, 3)
        air(0.0045, (1, 0.8, 0.7))
        # him: a hat, a coat, and the lamp that did it
        man(-0.15, 2.35, math.pi + 0.10, y=-0.12)
        lan = model("Lantern_01")
        place(lan, (0.33, 0.27, 2.26), 0.4, center=True, height=0.42)
        light("POINT", (0.33, 0.47, 2.26), 16, (1, 0.62, 0.26), 0.04)
        box(0.05, 0.11, 0.05, (0.33, 0.44, 2.26), glow("wick", (1, 0.7, 0.35), 60), None, bevel=0)
        scatter(2600, ((-9, 9), (0.2, 11), (-13, 4.6)), 0.0075, glow("ember", (1, 0.30, 0.05), 26), 3)


if scene == "lock":
    CAM = camera((1.9, 1.25, 9.6), (-0.35, 3.25, 0), 46)
    steps = prints([(2.5, 9.0), (1.75, 5.2)]) + prints([(0.3, 1.0), (1.6, 4.8)]) if B else prints([(-3.4, 8.0), (-2.7, 3.0), (-2.5, 1.5)]) + prints([(3.6, 7.6), (1.2, 3.0), (0.2, 1.3)])
    ground(70, 0.6, lambda x, z: bumps(x, z, 0.4) - 0.1 - (0.7 if abs(x) < 9 and -7.5 < z < 9.8 else 0), at=(0, -16))
    ground(21, 0.05, lambda x, z: bumps(x, z, 0.18) + pressed(steps, x, z) + 0.22 * math.exp(-max(0, z - 0.3) * 1.3) * (1 if abs(x) > 1.0 else 0.25), at=(0, 2), uv=2.4)
    # the chapel: a stone gable, a door, a bell
    w, h, rise = 6.4, 3.7, 3.6
    box(w, h, 11, (0, h / 2 - 0.1, -5.5), stoneM, 2.2)
    me = bpy.data.meshes.new("gable")
    me.from_pydata([Vector((-w / 2, 0, 0)), Vector((w / 2, 0, 0)), Vector((0, 0, rise))], [], [(0, 1, 2)])
    gb = link(bpy.data.objects.new("gable", me))
    gb.location = P(0, h - 0.1, 0)
    finish(gb, stoneM, 2.2)
    softened(prism(w, 11, h - 0.1, rise, 0, -5.5, slate, over=0.32), 0.02, 4)
    softened(prism(w * 0.99, 11, h + 0.12, rise * 1.0, 0, -5.5, snow, over=0.30, thick=0.2), 0.07, 5, 3.0)
    for k in (-1, 1):
        box(0.55, 3.0, 0.75, (k * 3.05, 1.4, 0.18), stoneM, 1.5, bevel=0.03)
        box(0.60, 0.16, 0.80, (k * 3.05, 2.98, 0.18), snow, 1.5, bevel=0.06)
    box(1.25, 2.0, 1.25, (0, h + rise + 0.5, -0.75), stoneM, 1.6)
    prism(1.3, 1.3, h + rise + 1.5, 1.0, 0, -0.75, slate, over=0.18, thick=0.1)
    softened(prism(1.28, 1.3, h + rise + 1.62, 1.0, 0, -0.75, snow, over=0.16, thick=0.1), 0.03, 3)
    box(0.6, 0.9, 0.05, (0, h + rise + 0.7, -0.11), pbr("dk", color=(0.004, 0.004, 0.005)), None)
    cr = box(0.09, 0.9, 0.09, (0, h + rise + 3.0, -0.75), iron, 1)
    box(0.5, 0.09, 0.09, (0, h + rise + 3.12, -0.75), iron, 1)
    # the way in: arch, planks, straps
    for k in (-1, 1):
        box(0.26, 2.35, 0.34, (k * 0.86, 1.1, 0.10), stoneM, 0.9, bevel=0.03)
    for i in range(11):
        a = math.pi * (i + 0.5) / 11
        box(0.30, 0.29, 0.34, (math.cos(a) * 0.90, 2.27 + math.sin(a) * 0.90, 0.10), stoneM, 0.9, bevel=0.025, rz=a)
    lightM = glow("inside", (1.0, 0.42, 0.10), 16 if B else 0.0)
    arch = [(-0.735, 0.0)] + [(-0.735 * math.cos(math.pi * i / 16), 2.26 + 0.735 * math.sin(math.pi * i / 16)) for i in range(17)] + [(0.735, 0.0)]
    me = bpy.data.meshes.new("arch")
    me.from_pydata([P(x, y, 0.03) for x, y in arch], [], [tuple(range(len(arch)))])
    link(bpy.data.objects.new("arch", me)).data.materials.append(lightM if B else pbr("dk2", color=(0.006, 0.005, 0.005)))
    # the planks stop short of the frame: that gap is where the light comes from
    n = 7
    for i in range(n):
        x = -0.70 + 1.4 * (i + 0.5) / n
        top = 2.24 + math.sqrt(max(0.0, 0.70 ** 2 - x ** 2)) * 0.98
        box(1.4 / n - (0.016 if i in (1, 4) else 0.004), top, 0.07, (x, top / 2 + 0.035, 0.08), plank, 0.9, bevel=0.006)
    for y in (0.55, 1.95):
        box(1.2, 0.09, 0.03, (-0.06, y, 0.13), iron, 1, bevel=0.01)
    box(0.13, 0.20, 0.03, (0.52, 1.18, 0.13), iron, 1, bevel=0.01)
    for k in (-1, 1):
        box(0.42, 1.15, 0.03, (k * 1.95, 2.0, 0.005), glow("win", (1, 0.42, 0.12), 7) if B else pbr("gl", color=(0.02, 0.025, 0.03), rough=0.1), None, bevel=0)
        for q in (-0.1, 0.1):
            box(0.03, 1.2, 0.05, (k * 1.95 + q, 2.0, 0.03), iron, 1)
        for yy in (1.7, 2.0, 2.3):
            box(0.46, 0.03, 0.05, (k * 1.95, yy, 0.03), iron, 1)
        box(0.6, 0.13, 0.26, (k * 1.95, 1.38, 0.08), stoneM, 0.9, bevel=0.02)
        box(0.58, 0.07, 0.24, (k * 1.95, 1.475, 0.08), snow, 0.9, bevel=0.03)
    # graves
    rr = random.Random(8)
    for x, z in ((3.9, 3.4), (4.8, 1.7), (-4.3, 3.6), (-5.2, 1.4), (5.6, 4.4), (-3.6, 5.6), (-6.3, 3.5)):
        t = rr.uniform(-0.12, 0.12)
        box(0.52, 0.95, 0.12, (x, 0.42, z), stoneM, 0.8, bevel=0.05, rz=t, ry=rr.uniform(-0.3, 0.3))
        box(0.54, 0.07, 0.15, (x + t * 0.45, 0.93, z), snow, 0.8, bevel=0.03, rz=t)
    for i, (x, z, hh) in enumerate([(-7.5, -3, 10), (7.8, -5, 11), (10, 1, 8), (-11, -12, 12), (5.5, -17, 12)]):
        tree(x, z, hh, 60 + i)
    if A:
        sky((0.80, 0.78, 0.80), (0.30, 0.42, 0.62), 0.8)
        light("SUN", (0, 10, 0), 4.2, (1.0, 0.80, 0.58), 0.02, target=(3.0, 6.4, -4.2))
        foot, tip = (-2.75, 0.0, 1.75), (-2.45, 5.3, 0.42)
        for k in (-0.2, 0.2):
            tube([(foot[0] + k, foot[1], foot[2]), (tip[0] + k * 0.85, tip[1], tip[2])], 0.036, beam)
        for i in range(1, 15):
            t = i / 15
            c = [f + (q - f) * t for f, q in zip(foot, tip)]
            tube([(c[0] - 0.22, c[1], c[2]), (c[0] + 0.22, c[1], c[2])], 0.021, beam)
        # Mara, on the eave: skirt, apron, boots over the edge, a hammer
        ex, ey, ez = -1.72, 5.40, 0.42
        wool, apron, hair = cloth((0.075, 0.030, 0.022)), cloth((0.55, 0.50, 0.42)), cloth((0.045, 0.016, 0.008))
        o = lathe([(0.02, 0.0), (0.20, 0.02), (0.19, 0.16), (0.125, 0.30), (0.165, 0.48), (0.13, 0.56), (0.045, 0.60), (0.045, 0.66)], (ex, ey, ez), wool, 14)
        o.rotation_euler = Euler((0.12, 0, 0))
        lathe([(0.0, 0.0), (0.075, 0.03), (0.098, 0.11), (0.085, 0.20), (0.0, 0.235)], (ex, ey + 0.63, ez + 0.05), skin, 12)
        lathe([(0.118, 0.04), (0.125, 0.12), (0.10, 0.215), (0.0, 0.25)], (ex, ey + 0.635, ez + 0.015), hair, 12)
        tube([(ex, ey + 0.72, ez - 0.07), (ex + 0.03, ey + 0.55, ez - 0.13), (ex + 0.01, ey + 0.36, ez - 0.14)], 0.032, hair)
        for k in (-1, 1):
            hip, knee, foot = (ex + k * 0.09, ey + 0.08, ez + 0.05), (ex + k * 0.10, ey + 0.10, ez + 0.44), (ex + k * 0.10 + 0.04 * k, ey - 0.34, ez + 0.50 + (0.16 if k > 0 else 0))
            tube([hip, knee], 0.105, wool)
            tube([knee, tuple(a + (b - a) * 0.45 for a, b in zip(knee, foot))], 0.10, wool)
            tube([knee, foot], 0.045, cloth((0.05, 0.04, 0.035)))
            box(0.10, 0.20, 0.12, (foot[0], foot[1] + 0.02, foot[2]), pbr("boot", color=(0.02, 0.012, 0.008), rough=0.4), None, bevel=0.03)
            box(0.09, 0.075, 0.24, (foot[0], foot[1] - 0.085, foot[2] + 0.06), pbr("boot", color=(0.02, 0.012, 0.008), rough=0.4), None, bevel=0.03)
        # one hand on the slates, the other with the hammer across her knees
        tube([(ex + 0.15, ey + 0.52, ez), (ex + 0.27, ey + 0.28, ez - 0.03), (ex + 0.33, ey + 0.02, ez + 0.04)], 0.042, wool)
        tube([(ex - 0.15, ey + 0.52, ez), (ex - 0.23, ey + 0.30, ez + 0.10), (ex - 0.06, ey + 0.20, ez + 0.30)], 0.042, wool)
        tube([(ex - 0.12, ey + 0.21, ez + 0.32), (ex + 0.20, ey + 0.23, ez + 0.36)], 0.013, beam)
        box(0.05, 0.06, 0.16, (ex + 0.20, ey + 0.23, ez + 0.36), iron, None)
        air(0.007, (0.8, 0.88, 1.0))
        scatter(1500, ((-7, 7), (0, 9), (-1, 6.6)), 0.007, snow)
    else:
        sky((0.020, 0.030, 0.055), (0.004, 0.008, 0.020), 0.8)
        light("SUN", (0, 10, 0), 0.7, (0.42, 0.60, 1.0), 0.02, target=(-5, 4.0, -4.6))
        light("AREA", (0, 1.3, 0.3), 26, (1, 0.42, 0.12), 1.0, target=(0, 0.4, 3))
        light("AREA", (0, 0.10, 0.22), 14, (1, 0.45, 0.14), 1.2, target=(0, 0.0, 1.5), size_y=0.05)
        man(1.72, 5.0, math.pi + 0.30, y=0.0)
        # the key, held a little away from the coat so the light finds it
        kx, ky, kz = 1.25, 0.80, 4.95
        brass = pbr("key", color=(0.55, 0.36, 0.14), rough=0.28, metal=1.0)
        k = 1.5
        tube([(kx + 0.045 * k * math.cos(t * math.pi / 8), ky + k * (0.05 + 0.05 * math.sin(t * math.pi / 8)), kz) for t in range(17)], 0.0095 * k, brass)
        tube([(kx, ky, kz), (kx, ky - 0.21 * k, kz)], 0.0095 * k, brass)
        for yy in (0.155, 0.195):
            box(0.055 * k, 0.02 * k, 0.012 * k, (kx - 0.028 * k, ky - yy * k, kz), brass, None, bevel=0.002)
        air(0.020, (0.85, 0.9, 1.0), size=(40, 16, 30), at=(0, 7.5, 0))
        scatter(2400, ((-7, 7), (0, 9), (0.6, 6.6)), 0.007, snow)

if scene == "river":
    CAM = camera((0.7, 2.15, 7.6), (0.0, 0.42, -4), 35)
    out = [(-1.9, 1.7), (-1.2, 2.45), (0.0, 3.1), (1.3, 3.5), (3.4, 3.9)] if A else [(-0.5, 8), (-0.4, 7.9)]
    steps = prints(out, 0.40, 0.12)
    shore = lambda x: 1.5 + 0.5 * mn.noise((x * 0.35, 0, 2.0)) + 0.16 * mn.noise((x * 1.4, 1, 0))
    far = lambda x: -13.5 + 1.2 * mn.noise((x * 0.16, 3, 0))

    def bank(x, z):
        e = z - shore(x)
        return -0.5 + 0.62 * (1 / (1 + math.exp(-e * 7))) + max(0, e) * 0.05 + (bumps(x, z, 0.14) + pressed(steps, x, z, 0.13)) * min(1, max(0, e * 2.2))

    def bank2(x, z):
        e = far(x) - z
        return -0.6 + 0.8 * (1 / (1 + math.exp(-e * 2.4))) + min(4.5, max(0, e) * 0.13) + bumps(x, z, 0.5) * min(1, max(0, e))
    ground(18, 0.045, bank, at=(0, 8.2), uv=2.2)
    ground(80, 0.7, bank2, at=(0, -50), uv=3)
    # black water, barely moving
    wm = pbr("water", color=(0.002, 0.004, 0.006), rough=0.035)
    nt = wm.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    no, bp, mp, tc = (nt.nodes.new("ShaderNode" + k) for k in ("TexNoise", "Bump", "Mapping", "TexCoord"))
    mp.inputs["Scale"].default_value = (0.35, 1.5, 1)
    no.inputs["Scale"].default_value, no.inputs["Detail"].default_value = 1.6, 3
    bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = 0.22, 0.16
    nt.links.new(tc.outputs["Object"], mp.inputs[0])
    nt.links.new(mp.outputs[0], no.inputs["Vector"])
    nt.links.new(no.outputs[0], bp.inputs["Height"])
    nt.links.new(bp.outputs[0], b.inputs["Normal"])
    box(70, 0.02, 60, (0, -0.12, -12), wm, None, bevel=0)
    # ice along the edge and plates further out
    rr = random.Random(21)
    ice = pbr("ice", "snow_02", tint=(0.42, 0.52, 0.62), rough=0.35)
    for i in range(46):
        x = rr.uniform(-9, 9)
        z = shore(x) - rr.uniform(0.1, 0.9) if i < 26 else rr.uniform(-10, 0)
        if abs(x) < 1.9 and -4.5 < z < 2.2:
            continue
        r = rr.uniform(0.18, 0.75) * (1.5 if i > 25 else 1)
        me = bpy.data.meshes.new("ice")
        k = rr.randint(5, 8)
        ring = [(r * rr.uniform(0.7, 1.1) * math.cos(6.283 * j / k), r * rr.uniform(0.55, 0.9) * math.sin(6.283 * j / k)) for j in range(k)]
        me.from_pydata([Vector((a, c, 0)) for a, c in ring] + [Vector((a, c, 0.045)) for a, c in ring], [], [tuple(range(k, 2 * k))] + [(j, (j + 1) % k, k + (j + 1) % k, k + j) for j in range(k)])
        o = link(bpy.data.objects.new("ice", me))
        o.location = P(x, -0.105, z)
        finish(o, ice, 1.4)
    # reeds, a mooring post, trees on the far bank
    for i in range(110):
        x = rr.choice([-1, 1]) * rr.uniform(2.6, 7.5)
        z = shore(x) + rr.uniform(-0.6, 0.7)
        hh, l = rr.uniform(0.5, 1.25), rr.uniform(-0.25, 0.25)
        tube([(x, -0.15, z), (x + l * 0.3, hh * 0.6, z), (x + l, hh, z + l * 0.3)], 0.007, cloth((0.10, 0.075, 0.045)), res=0)
    for x, z, hh in ((-2.5, 1.5, 1.5), (-3.3, 0.3, 1.2), (-2.9, -1.2, 1.35)):
        cyl(0.09, 0.075, hh + 0.6, (x, hh / 2 - 0.3, z), bark, 10)
        cyl(0.095, 0.05, 0.07, (x, hh + 0.02, z), snow, 10)
    for i in range(26):
        x = -26 + i * 2.1 + rr.uniform(-0.8, 0.8)
        z = far(x) - rr.uniform(1.0, 9)
        tree(x, z, rr.uniform(5, 9.5), 100 + i, y=0.2 + (far(x) - z) * 0.12)
    tree(-5.6, 4.6, 7.5, 7)
    tree(6.3, 3.0, 8.5, 12)
    if A:
        sky((0.20, 0.25, 0.34), (0.012, 0.022, 0.05), 0.5)
        moon = cyl(2.0, 2.0, 0.02, (5.5, 8.3, -62), glow("moon", (0.75, 0.86, 1.0), 14), 40, axis="z")
        light("SUN", (0, 10, 0), 1.6, (0.55, 0.70, 1.0), 0.02, target=(-1.6, 7.6, 8)).visible_glossy = False
        air(0.024, (0.7, 0.82, 1.0), size=(80, 9, 70), at=(0, 4.2, -18))
        scatter(2000, ((-7, 7), (0, 6), (-9, 4.6)), 0.0065, snow)
    else:
        # the village is still burning behind the trees
        sky((0.42, 0.075, 0.016), (0.004, 0.006, 0.014), 0.42)
        light("AREA", (0.6, 5.5, -34), 15000, (1, 0.28, 0.06), 12, target=(0, 1.2, 0)).visible_glossy = False
        light("SUN", (0, 10, 0), 0.16, (0.45, 0.62, 1.0), 0.02, target=(-3, 5.0, 8))
        light("AREA", (-2.6, 2.6, 4.0), 60, (0.5, 0.66, 1.0), 1.5, target=(0.0, 0.9, -1.0))
        X, Z = 0.0, 0.05
        man(X, Z, 0.10, y=-1.02, rx=-0.05)
        coat, red = cloth((0.012, 0.012, 0.014)), cloth((0.62, 0.014, 0.010))
        # the child: a red coat with one sleeve, held high out of the water
        Y = 0.17
        c = lathe([(0.0, -0.30), (0.145, -0.29), (0.135, -0.10), (0.115, 0.08), (0.135, 0.20), (0.07, 0.27), (0.0, 0.28)], (X + 0.02, Y + 0.09, Z + 0.32), red, 14)
        c.rotation_euler = Euler((0, 1.02, 0.1))
        lathe([(0.0, -0.10), (0.07, -0.07), (0.092, 0.01), (0.075, 0.09), (0.0, 0.12)], (X + 0.30, Y + 0.30, Z + 0.31), cloth((0.09, 0.05, 0.03)), 12)
        lathe([(0.0, -0.07), (0.055, -0.05), (0.07, 0.01), (0.05, 0.07), (0.0, 0.085)], (X + 0.30, Y + 0.285, Z + 0.35), skin, 12)
        tube([(X + 0.18, Y + 0.20, Z + 0.42), (X + 0.10, Y + 0.02, Z + 0.50), (X + 0.13, Y - 0.17, Z + 0.50)], 0.047, red)
        tube([(X + 0.13, Y - 0.17, Z + 0.50), (X + 0.135, Y - 0.24, Z + 0.50)], 0.026, skin)
        for q in (0, 0.10):
            tube([(X - 0.20, Y - 0.04 + q * 0.4, Z + 0.32 + q), (X - 0.36, Y - 0.05 + q * 0.3, Z + 0.36 + q), (X - 0.41, Y - 0.27, Z + 0.35 + q)], 0.040, cloth((0.10, 0.09, 0.08)))
        tube([(X - 0.24, Y + 0.24, Z + 0.03), (X - 0.34, Y - 0.02, Z + 0.10), (X - 0.22, Y - 0.10, Z + 0.40), (X - 0.02, Y - 0.10, Z + 0.47)], 0.066, coat)
        tube([(X + 0.24, Y + 0.24, Z + 0.03), (X + 0.40, Y + 0.04, Z + 0.12), (X + 0.36, Y + 0.06, Z + 0.38), (X + 0.20, Y + 0.10, Z + 0.44)], 0.064, coat)
        air(0.012, (1.0, 0.82, 0.75), size=(80, 9, 70), at=(0, 4.2, -18))
        scatter(420, ((-10, 10), (0.6, 9), (-16, 1)), 0.009, glow("ember", (1, 0.30, 0.05), 20), 3)

# ————————————————————————————————————————————————————————————————
H_ = round(W * 9 / 16)
if DEPTH:
    for o in AIR:
        o.hide_render = True
    m = bpy.data.materials.new("near")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    cd, dv, e, o = (nt.nodes.new("ShaderNode" + k) for k in ("CameraData", "Math", "Emission", "OutputMaterial"))
    dv.operation = "DIVIDE"
    dv.inputs[0].default_value = {"fire": 3.6, "lock": 4.4, "river": 3.6}[scene]
    nt.links.new(cd.outputs["View Z Depth"], dv.inputs[1])
    nt.links.new(dv.outputs[0], e.inputs[0])
    nt.links.new(e.outputs[0], o.inputs[0])
    bpy.context.view_layer.material_override = m
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 0
    s.view_settings.view_transform = "Raw"
    s.cycles.use_denoising = False
    preview(f"{OUT}/vision_{scene}_z{ver}.png", W // 2, H_ // 2, 24)
else:
    s.view_settings.look = "AgX - Medium High Contrast"
    preview(f"{OUT}/vision_{scene}_{ver}.png", W, H_, SPP)
print("SEEN", scene, args[1], flush=True)
