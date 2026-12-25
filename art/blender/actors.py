"""The people: MPFB (MakeHuman, CC0) bodies, posed, dressed in cloth-simulated coats, exported as morph targets.
blender -b --python actors.py -- stranger|writer|desk|standing|barkeep [preview]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import importlib, addon_utils

args = sys.argv[sys.argv.index("--") + 1:]
who = args[0]
s = reset()
addon_utils.enable("bl_ext.user_default.mpfb")
HS = importlib.import_module("bl_ext.user_default.mpfb.services.humanservice").HumanService
TS_ = importlib.import_module("bl_ext.user_default.mpfb.services.targetservice").TargetService
MH = os.environ["BOTTLE_MH"]

SPEC = {
    "stranger": dict(sit=True, coat=True, hat=True, age=0.62, muscle=0.5, weight=0.42),
    "writer": dict(sit=True, coat=True, hat=True, age=0.62, muscle=0.5, weight=0.42),
    "desk": dict(sit=True, coat=True, hat=True, age=0.62, muscle=0.5, weight=0.42),
    "standing": dict(sit=False, coat=True, hat=True, age=0.62, muscle=0.5, weight=0.42),
    "monster": dict(sit=False, coat=True, hat=True, age=0.8, muscle=0.35, weight=0.0),
    "barkeep": dict(sit=False, coat=False, hat=False, age=0.8, muscle=0.5, weight=0.62),
}[who]

macro = TS_.get_default_macro_info_dict()
macro.update(gender=1.0, age=SPEC["age"], muscle=SPEC["muscle"], weight=SPEC["weight"], height=0.55, proportions=0.6)
macro["race"] = dict(asian=0.0, caucasian=1.0, african=0.0)
body = HS.create_human(mask_helpers=False, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=True, scale=0.1, macro_detail_dict=macro)
rig = HS.add_builtin_rig(body, "default")
clothes = []
for f in (["clothes/male_elegantsuit01/male_elegantsuit01.mhclo"] if who != "barkeep" else ["clothes/male_worksuit01/male_worksuit01.mhclo"]) + ["clothes/shoes02/shoes02.mhclo"] + ([] if SPEC["hat"] else ["hair/short04/short04.mhclo"]):
    clothes.append(HS.add_mhclo_asset(f"{MH}/{f}", body, "Hair" if "hair" in f else "Clothes", subdiv_levels=0, material_type="MAKESKIN"))


def bake_shape(ob):
    """Freeze MPFB's macro shape keys into the mesh."""
    if ob.data.shape_keys:
        ob.shape_key_add(name="mix", from_mix=True)
        co = [k.co.copy() for k in ob.data.shape_keys.key_blocks["mix"].data]
        ob.shape_key_clear()
        for v, c in zip(ob.data.vertices, co):
            v.co = c


bake_shape(body)
for ob in [body] + clothes:
    for md in list(ob.modifiers):
        if md.type != "ARMATURE":
            ob.modifiers.remove(md)


def drop(ob, keep):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep(v, bm)], context="VERTS")
    bm.to_mesh(ob.data)
    bm.free()


gi = {g.name: g.index for g in body.vertex_groups}
bodyset = {v.index for v in body.data.vertices if any(g.group == gi["body"] and g.weight > 0.5 for g in v.groups)}
drop(body, lambda v, bm: v.index in bodyset)

# ---------- pose ----------
pb = rig.pose.bones


def upd():
    bpy.context.view_layer.update()


def aim(name, d, amount=1.0):
    b = pb[name]
    cur = (b.matrix.to_3x3() @ Vector((0, 1, 0))).normalized()
    q = cur.rotation_difference(Vector(d).normalized())
    if amount < 1:
        q = type(q)().slerp(q, amount)
    m = q.to_matrix().to_4x4() @ b.matrix.to_3x3().to_4x4()
    m.translation = b.matrix.translation
    b.matrix = m
    upd()


def twist(name, axis, deg):
    b = pb[name]
    m = Matrix.Rotation(math.radians(deg), 4, axis) @ b.matrix.to_3x3().to_4x4()
    m.translation = b.matrix.translation
    b.matrix = m
    upd()


def palm(sd):
    """(along the fingers, index-to-little across, out of the palm)"""
    h = pb[f"wrist.{sd}"].matrix.to_3x3()
    along = (h @ Vector((0, 1, 0))).normalized()
    across = (pb[f"finger5-1.{sd}"].head - pb[f"finger2-1.{sd}"].head).normalized()
    return along, across, across.cross(along).normalized() * (1 if sd == "L" else -1)


def palm_to(sd, d):
    """Roll the forearm so the palm looks along d."""
    along, _, n = palm(sd)
    d = Vector(d)
    d = (d - along * d.dot(along)).normalized()
    a = math.degrees(math.atan2(n.cross(d).dot(along), n.dot(d)))
    twist(f"lowerarm02.{sd}", along, a * 0.5)
    twist(f"wrist.{sd}", along, a * 0.5)


def curl(sd, amounts):
    sgn = 1 if sd == "L" else -1
    for f in range(2, 6):
        for k in range(1, 4):
            _, across, _ = palm(sd)
            twist(f"finger{f}-{k}.{sd}", across, sgn * amounts[f - 2] * (0.8 + 0.25 * k))


def legs_sit(spread=0.16, fwd=0.05):
    for sd, k in (("L", 1), ("R", -1)):
        aim(f"upperleg01.{sd}", (k * spread, -1, -0.06))
        aim(f"upperleg02.{sd}", (k * spread, -1, -0.10))
        aim(f"lowerleg01.{sd}", (k * 0.03, -fwd, -1))
        aim(f"lowerleg02.{sd}", (k * 0.03, -fwd, -1))
        aim(f"foot.{sd}", (k * 0.2, -1, -0.42))


def spine(dirs):
    for b, d in zip(("spine05", "spine04", "spine03", "spine02", "spine01", "neck01", "neck02", "neck03", "head"), dirs):
        aim(b, d)


def arm(sd, up, low, hand):
    k = 1 if sd == "L" else -1
    f = lambda v: (v[0] * k, v[1], v[2])
    aim(f"upperarm01.{sd}", f(up))
    aim(f"upperarm02.{sd}", f(up))
    aim(f"lowerarm01.{sd}", f(low))
    aim(f"lowerarm02.{sd}", f(low))
    aim(f"wrist.{sd}", f(hand))


def pose(kind):
    for b in pb:
        b.matrix_basis = Matrix()
    upd()
    if who in ("stranger", "writer", "desk"):
        legs_sit()
        if who == "stranger":
            spine([(0, 0.18, 1), (0, 0.06, 1), (0, -0.06, 1), (0, -0.16, 1), (0, -0.2, 1), (0, -0.35, 1), (0, -0.35, 1), (0, -0.25, 1), (0, -0.05, 1)])
        else:
            spine([(0, 0.08, 1), (0, -0.05, 1), (0, -0.18, 1), (0, -0.3, 1), (0, -0.32, 1), (0, -0.42, 1), (0, -0.42, 1), (0, -0.3, 1), (0, -0.06, 1)])
        if who == "stranger":
            arm("L", (0.42, -0.42, -0.82), (-0.62, -0.88, 0.02), (-0.7, -0.75, -0.06))
            palm_to("L", (0, 0.1, -1))
            curl("L", (12, 14, 17, 20))
            if kind == "rest":
                arm("R", (0.42, -0.45, -0.80), (-0.34, -0.93, 0.18), (-0.4, -0.9, -0.05))
                palm_to("R", (0.5, 0.1, -1))
                curl("R", (8, 11, 30, 36))
            else:
                arm("R", (0.5, -0.72, -0.5), (-0.62, 0.02, 0.86), (-0.75, 0.32, 0.62))
                palm_to("R", (0.2, 1, 0))
                curl("R", (6, 9, 34, 40))
        elif who == "writer":
            arm("L", (0.40, -0.45, -0.80), (-0.55, -0.92, 0.0), (-0.55, -0.85, -0.05))
            arm("R", (0.40, -0.40, -0.82), (-0.45, -0.95, 0.02), (-0.4, -0.95, -0.08))
            palm_to("L", (0, 0.1, -1))
            palm_to("R", (0.7, 0, -1))
            curl("L", (9, 11, 13, 16))
            curl("R", (30, 36, 40, 44))
        else:
            for sd in "LR":
                arm(sd, (0.26, -0.5, -0.8), (-0.18, -0.95, 0.22), (-0.12, -0.98, 0.0))
                palm_to(sd, (0, 0.05, -1))
                curl(sd, (20, 21, 22, 24))
    elif who == "standing":
        aim("upperleg01.L", (0.06, -0.10, -1)); aim("upperleg02.L", (0.06, -0.12, -1)); aim("lowerleg01.L", (0.02, 0.06, -1)); aim("lowerleg02.L", (0.02, 0.06, -1))
        aim("upperleg01.R", (-0.06, 0.10, -1)); aim("upperleg02.R", (-0.06, 0.12, -1)); aim("lowerleg01.R", (-0.02, 0.24, -1)); aim("lowerleg02.R", (-0.02, 0.24, -1))
        spine([(0, 0.02, 1), (0, -0.03, 1), (0, -0.1, 1), (0, -0.16, 1), (0, -0.2, 1), (0, -0.35, 1), (0, -0.35, 1), (0, -0.25, 1), (0, -0.1, 1)])
        arm("L", (0.16, 0.05, -1), (0.02, -0.16, -1), (0.0, -0.15, -1))
        arm("R", (0.16, -0.05, -1), (0.02, -0.25, -1), (0.0, -0.2, -1))
        curl("L", (24, 26, 28, 30)); curl("R", (24, 26, 28, 30))
    elif who == "monster":
        # The same man, the same coat. Everything that reaches has kept growing.
        long = {"upperarm01": 1.25, "upperarm02": 1.3, "lowerarm01": 1.35, "lowerarm02": 1.4, "neck01": 1.5, "neck02": 1.5, "neck03": 1.4, "spine03": 1.15, "spine02": 1.15,
                "upperleg01": 1.1, "upperleg02": 1.12, "lowerleg01": 1.12, "lowerleg02": 1.12}
        for b in rig.data.bones:
            b.inherit_scale = "NONE"
        for n, k in long.items():
            for t in (".L", ".R", ""):
                if n + t in pb:
                    pb[n + t].scale = (0.9, k, 0.9)
        for sd in "LR":
            for f in range(1, 6):
                for k in range(1, 4):
                    pb[f"finger{f}-{k}.{sd}"].scale = (0.8, 1.9 if f > 1 else 1.4, 0.8)
        upd()
        aim("upperleg01.L", (0.10, -0.16, -1)); aim("upperleg02.L", (0.08, -0.16, -1)); aim("lowerleg01.L", (0.02, 0.2, -1)); aim("lowerleg02.L", (0.02, 0.2, -1))
        aim("upperleg01.R", (-0.10, 0.04, -1)); aim("upperleg02.R", (-0.08, 0.04, -1)); aim("lowerleg01.R", (-0.02, 0.3, -1)); aim("lowerleg02.R", (-0.02, 0.3, -1))
        spine([(0, 0.0, 1), (0, -0.12, 1), (0.02, -0.34, 1), (0.03, -0.55, 1), (0.03, -0.62, 1), (0.05, -1.1, 1), (0.08, -1.2, 1), (0.16, -0.7, 1), (0.42, -0.12, 1)])
        arm("L", (0.30, -0.18, -1), (0.06, -0.42, -1), (0.02, -0.2, -1))
        palm_to("L", (-0.6, 0.8, 0))
        curl("L", (9, 12, 14, 18))
        if kind == "rest":
            arm("R", (0.34, -0.10, -1), (0.08, -0.34, -1), (0.0, -0.2, -1))
            palm_to("R", (0.6, 0.8, 0))
            curl("R", (8, 11, 14, 17))
        else:
            arm("R", (0.40, -0.95, -0.42), (-0.10, -1, 0.20), (-0.1, -1, 0.05))
            palm_to("R", (0.1, 0, -1))
            curl("R", (5, 7, 9, 12))
    else:  # barkeep, polishing a glass
        spine([(0, 0.02, 1), (0, -0.02, 1), (0, -0.08, 1), (0, -0.14, 1), (0, -0.16, 1), (0, -0.4, 1), (0, -0.4, 1), (0, -0.3, 1), (0, -0.12, 1)])
        d = 0.0 if kind == "rest" else 0.16
        arm("L", (0.34, -0.28, -0.9), (-0.66, -0.8, 0.30), (-0.8, -0.55, 0.2))
        arm("R", (0.34, -0.22 - d, -0.9), (-0.72 + d, -0.7, 0.36 + d), (-0.85, -0.5, 0.1))
        palm_to("L", (-0.3, 0.6, 0.6)); palm_to("R", (0.7, 0.7, -0.2))
        curl("L", (34, 36, 38, 40)); curl("R", (30, 34, 36, 38))


# ---------- the coat, made in the rest pose ----------
coat = collar = None
if SPEC["coat"]:
    b0 = {n: rig.data.bones[n].head_local.copy() for n in ("spine05", "neck01", "wrist.L", "wrist.R", "lowerleg01.L", "head", "upperarm01.L", "lowerarm01.L")}
    src = body.copy()
    src.data = body.data.copy()
    link(src)
    src.parent = None
    src.modifiers.clear()
    md = src.modifiers.new("d", "DISPLACE")
    md.strength = 0.03
    md.mid_level = 0
    apply(src)
    waist = b0["spine05"].z + 0.10
    hem = 0.34
    me = bpy.data.meshes.new("skirt")
    bm = bmesh.new()
    prev = None
    n = 40
    for i in range(15):
        t = i / 14
        z = waist + 0.16 + (hem - 0.06 - waist - 0.16) * t
        rx, ry = 0.17 + 0.17 * t ** 0.8, 0.135 + 0.145 * t ** 0.9
        ring = [bm.verts.new((rx * math.cos(a) * (1 + 0.05 * t * math.sin(a * 7)), 0.01 + ry * math.sin(a) * (1 + 0.05 * t * math.sin(a * 7)), z)) for a in [2 * math.pi * j / n for j in range(n)]]
        if prev:
            for j in range(n):
                bm.faces.new((prev[j], prev[(j + 1) % n], ring[(j + 1) % n], ring[j]))
        else:
            bm.faces.new(ring)
        prev = ring
    bm.faces.new(prev[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    sk = link(bpy.data.objects.new("skirt", me))
    # cuffs: widen the sleeves
    parts = [src, sk]
    for sd in "LR":
        a, b = rig.data.bones[f"lowerarm01.{sd}"].head_local, rig.data.bones[f"wrist.{sd}"].head_local
        d = b - a
        m2 = bpy.data.meshes.new("cuff")
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=0.062, radius2=0.066, depth=d.length)
        bm.to_mesh(m2)
        bm.free()
        c = link(bpy.data.objects.new("cuff", m2))
        c.matrix_world = Matrix.Translation((a + b) / 2) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
        parts.append(c)
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
        o.data.materials.clear()
    bpy.context.view_layer.objects.active = sk
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    coat = bpy.context.view_layer.objects.active
    coat.name = "coat"
    coat.vertex_groups.clear()
    md = coat.modifiers.new("r", "REMESH")
    md.mode = "VOXEL"
    md.voxel_size = 0.0165
    md = coat.modifiers.new("s", "SMOOTH")
    md.iterations = 6
    md.factor = 0.5
    apply(coat)
    neck = b0["neck01"]

    def keep(v, bm):
        c = v.co
        if c.z < hem or c.z > neck.z + 0.035:
            return False
        for sd in "LR":
            w, e = rig.data.bones[f"wrist.{sd}"].head_local, rig.data.bones[f"lowerarm01.{sd}"].head_local
            if (c - w).dot((w - e).normalized()) > -0.012 and abs(c.x) > 0.3:
                return False
        # open front, below the breastbone
        if c.y < 0 and abs(c.x) < 0.012 + 0.03 * max(0, waist - c.z) and c.z < neck.z - 0.14:
            return False
        if c.y < 0 and abs(c.x) < (c.z - (neck.z - 0.14)) * 0.42 and c.z >= neck.z - 0.14:
            return False
        return True

    drop(coat, keep)
    # turned-up collar
    me = bpy.data.meshes.new("collar")
    bm = bmesh.new()
    cols = 26
    grid = []
    for i in range(cols + 1):
        a = math.radians(-90 + 38 + (360 - 76) * i / cols)
        side = abs(i / cols - 0.5) * 2
        row = []
        for j in range(5):
            t = j / 4
            r = 0.083 + 0.045 * t + 0.02 * side * t
            row.append(bm.verts.new((r * 1.08 * math.cos(a), neck.y - 0.012 + r * math.sin(a) + 0.012 * t, neck.z - 0.005 + t * (0.125 - 0.03 * side ** 3))))
        grid.append(row)
    for a, b in zip(grid, grid[1:]):
        for j in range(4):
            bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
    bm.to_mesh(me)
    bm.free()
    collar = link(bpy.data.objects.new("collar", me))
    for o in (coat, collar):
        md = o.modifiers.new("dt", "DATA_TRANSFER")
        md.object = body
        md.use_vert_data = True
        md.data_types_verts = {"VGROUP_WEIGHTS"}
        md.vert_mapping = "POLYINTERP_NEAREST"
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.ops.object.datalayout_transfer(modifier=md.name)
        bpy.ops.object.modifier_apply(modifier=md.name)
        md = o.modifiers.new("arm", "ARMATURE")
        md.object = rig
    for v in collar.data.vertices:
        for g in list(v.groups):
            collar.vertex_groups[g.group].remove([v.index])
    collar.vertex_groups["spine01"].add(range(len(collar.data.vertices)), 0.6, "REPLACE")
    collar.vertex_groups["neck01"].add(range(len(collar.data.vertices)), 0.4, "REPLACE")

# ---------- animate: settle, then move ----------
kinds = ["rest"] if who in ("writer", "desk", "standing") else ["rest", "move"]
SETTLE, MOVE = 34, 26


def key(frame):
    for b in pb:
        b.rotation_mode = "QUATERNION"
        b.keyframe_insert("rotation_quaternion", frame=frame)
        b.keyframe_insert("location", frame=frame)
        b.keyframe_insert("scale", frame=frame)


upd()
s.frame_start = 1
s.frame_end = SETTLE + MOVE + 8
if coat:
    # drift from the tailor's pose into the chair so the cloth is never thrown
    for b in pb:
        b.matrix_basis = Matrix()
    upd()
    key(1)
    pose("rest")
    key(16)
    key(SETTLE)
else:
    pose("rest")
    key(1)
    key(SETTLE)
if len(kinds) > 1:
    pose("move")
    key(SETTLE + MOVE)
s.frame_set(SETTLE)
dg = bpy.context.evaluated_depsgraph_get()
low = min((o.matrix_world @ v.co).z for o in [c.evaluated_get(dg) for c in clothes] for v in o.data.vertices)
print("FLOOR", low)
# the rig stays put; the floor comes to the shoes, and the frozen meshes are lowered at the end
hip = (rig.matrix_world @ pb["upperleg01.L"].head).z
print("HIP", hip)

if coat:
    pin = coat.vertex_groups.new(name="pin")
    neckz = rig.data.bones["neck01"].head_local.z
    for v in coat.data.vertices:
        c = v.co
        w = 0.0
        if c.z > neckz - 0.10:
            w = min(1, (c.z - (neckz - 0.10)) / 0.06)
        if abs(c.x) > 0.3:
            w = max(w, 0.30)
        elif c.z > neckz - 0.45:
            w = max(w, 0.10)
        if w:
            pin.add([v.index], w, "REPLACE")
    for o, th in ((body, 0.012),):
        md = o.modifiers.new("col", "COLLISION")
        o.collision.thickness_outer = th
        o.collision.cloth_friction = 12
    if SPEC["sit"]:
        seat = box(0.42, 0.05, 0.42, (0, hip - 0.135, 0.02), None, bevel=0)
        seat.modifiers.new("col", "COLLISION")
        seat.collision.thickness_outer = 0.01
        seat.hide_render = True
    ground = box(4, 0.1, 4, (0, low - 0.045, 0), None, bevel=0)
    ground.modifiers.new("col", "COLLISION")
    ground.hide_render = True
    md = coat.modifiers.new("cloth", "CLOTH")
    st = md.settings
    st.quality = 8
    st.mass = 0.45
    st.tension_stiffness = st.compression_stiffness = 22
    st.shear_stiffness = 8
    st.bending_stiffness = 1.4
    st.tension_damping = st.compression_damping = 8
    st.air_damping = 1.5
    st.vertex_group_mass = "pin"
    st.pin_stiffness = 1.0
    st.shrink_min = -0.05
    if who == "monster":
        st.use_dynamic_mesh = True
    md.collision_settings.collision_quality = 4
    md.collision_settings.distance_min = 0.008
    md.point_cache.frame_start = 1
    md.point_cache.frame_end = s.frame_end

# ---------- materials ----------
coatM = pbr("coat", "denim_fabric", tint=(0.20, 0.19, 0.19, 0.12), rough_mul=1.0)
hatM = pbr("hat", "denim_fabric", tint=(0.13, 0.12, 0.12, 0.1))
bandM = pbr("band", color=(0.01, 0.01, 0.01), rough=0.4)
if coat:
    for o, sc in ((coat, 0.5), (collar, 0.5)):
        o.data.materials.clear()
        o.data.materials.append(coatM)
        box_uv(o, sc)
        for p in o.data.polygons:
            p.use_smooth = True


def flat_mat(name, img, tint, rough):
    m = pbr(name, rough=rough)
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = tinted(image(img, False, 1024), tint, name)
    nt.links.new(t.outputs[0], b.inputs["Base Color"])
    if "short" in img:
        nt.links.new(t.outputs[1], b.inputs["Alpha"])
    return m


skin = f"{MH}/skins/" + ("old_caucasian_male/old_lightskinned_male_diffuse.png" if who == "barkeep" else "middleage_caucasian_male/middleage_lightskinned_male_diffuse.png")
body.data.materials.clear()
body.data.materials.append(flat_mat("skin", skin, (0.42, 0.40, 0.40, 0.25) if who == "monster" else (0.86, 0.76, 0.70, 0.75) if who != "barkeep" else (0.9, 0.78, 0.7, 0.9), 0.55))
for p in body.data.polygons:
    p.material_index = 0
    p.use_smooth = True
for o in clothes:
    nm = o.name.split(".")[-1]
    src = {"male_elegantsuit01": ("clothes/male_elegantsuit01/male_elegantsuit01_diffuse.png", (0.30, 0.28, 0.27, 0.2), 0.85),
           "male_worksuit01": ("clothes/male_worksuit01/male_worksuit01_diffuse.png", (0.40, 0.33, 0.28, 0.25), 0.9),
           "shoes02": ("clothes/shoes02/shoes02_diffuse.png", (0.35, 0.3, 0.28, 0.5), 0.4),
           "short04": ("hair/short02/short02_diffuse.png", (0.5, 0.48, 0.46, 0.3), 0.7)}
    k = next(k for k in src if k in o.name)
    if k == "short04":
        m = pbr("hair", color=(0.16, 0.15, 0.14), rough=0.7)
    else:
        m = flat_mat(k, f"{MH}/{src[k][0]}", src[k][1], src[k][2])
    o.data.materials.clear()
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.material_index = 0
        p.use_smooth = True

# ---------- hat ----------
hat = None
if SPEC["hat"]:
    me = bpy.data.meshes.new("hat")
    bm = bmesh.new()
    seg = 40
    prof = [(0.0, 0.118), (0.045, 0.120), (0.082, 0.112), (0.098, 0.085), (0.104, 0.04), (0.108, 0.0), (0.135, -0.004), (0.175, -0.004), (0.215, 0.0), (0.225, 0.004), (0.215, -0.006), (0.170, -0.012), (0.108, -0.010)]
    rings = []
    for r, y in prof:
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            x, yy = r * math.cos(a) * 0.94, r * math.sin(a) * 1.10
            z = y
            if r > 0.11:  # the brim dips at the front and back, curls at the sides
                e = (r - 0.108) / 0.117
                z += e * (0.030 * math.cos(a) ** 2 - 0.040 * max(0, -math.sin(a)) ** 1.5 - 0.012 * max(0, math.sin(a)) ** 2 + 0.006 * math.sin(3 * a + 1))
            elif y > 0.1:  # a crease down the crown, pinched at the front
                z -= 0.030 * math.exp(-(x / 0.03) ** 2) + 0.006 * math.sin(a * 2)
            elif y > 0.03 and math.sin(a) < -0.3:
                x *= 0.90
            ring.append(bm.verts.new((x, yy, z)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((a[i], b[i], b[j], a[j]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    hat = link(bpy.data.objects.new("hat", me))
    me.materials.append(hatM)
    band = [link(bpy.data.objects.new("band", bpy.data.meshes.new("band")))]
    bm = bmesh.new()
    ra = []
    for r, z in ((0.1115, 0.0), (0.108, 0.030)):
        ra.append([bm.verts.new((r * math.cos(a) * 0.94, r * math.sin(a) * 1.10, z)) for a in [2 * math.pi * i / seg for i in range(seg)]])
    for i in range(seg):
        bm.faces.new((ra[0][i], ra[0][(i + 1) % seg], ra[1][(i + 1) % seg], ra[1][i]))
    bm.to_mesh(band[0].data)
    bm.free()
    band[0].data.materials.append(bandM)
    for o in (hat, band[0]):
        box_uv(o, 0.35)
        for p in o.data.polygons:
            p.use_smooth = True

# ---------- run it and freeze frames ----------
def snap(frame):
    dg = bpy.context.evaluated_depsgraph_get()
    out = {}
    for o in [body] + clothes + ([coat, collar] if coat else []):
        e = o.evaluated_get(dg)
        mw = Matrix.Translation((0, 0, -low)) @ e.matrix_world
        out[o] = [mw @ v.co for v in e.data.vertices]
    return out


frames = [SETTLE] + ([SETTLE + int(MOVE * k / 4) for k in (1, 2, 3)] + [SETTLE + MOVE + 4] if len(kinds) > 1 else [])
shots = []
for f in range(1, max(frames) + 1):
    s.frame_set(f)
    if f == frames[0]:
        H = Matrix.Translation((0, 0, -low)) @ rig.matrix_world @ pb["head"].matrix
        head_rest = rig.data.bones["head"].matrix_local
        headM = H @ head_rest.inverted()
        handR = {}
    if f in frames:
        shots.append(snap(f))
        L = Matrix.Translation((0, 0, -low)) @ rig.matrix_world
        handR[f] = [list(L @ pb["finger2-2.R"].tail), list(L @ pb["finger3-2.R"].tail), list(L @ pb["finger2-1.R"].head)]
print("HAND", handR)

final = []
for o in shots[0]:
    me = o.data.copy()
    me.shape_keys and None
    n = link(bpy.data.objects.new("f_" + o.name, me))
    for v, c in zip(me.vertices, shots[0][o]):
        v.co = c
    if len(shots) > 1:
        n.shape_key_add(name="Basis")
        for i, sh in enumerate(shots[1:]):
            k = n.shape_key_add(name=f"m{i + 1}")
            for d, c in zip(k.data, sh[o]):
                d.co = c
    final.append((o, n))
    o.hide_render = True
    o.hide_set(True)

# crown of the head, in the pose, for the hat
skullz = max(v.co.z for v in body.data.vertices)
hb = rig.data.bones["head"].head_local
eyes = rig.data.bones["eye.L"].head_local
if hat:
    base = Matrix.Translation(Vector((0, (hb.y + eyes.y) / 2 + 0.030, eyes.z + 0.050))) @ Matrix.Rotation(math.radians(12), 4, "X") @ Matrix.Scale(1.02, 4)
    for o in (hat, band[0]):
        o.data.transform(headM @ base)

# split the head off so the game can turn it
bodyf = next(n for o, n in final if o is body)
hz = rig.data.bones["neck02"].head_local.z
hidx = {v.index for v in body.data.vertices if v.co.z > hz and abs(v.co.x) < 0.2}
hands = {v.index for v in body.data.vertices if abs(v.co.x) > 0.3 and v.co.z > 0.5}
wr = {sd: (rig.data.bones[f"wrist.{sd}"].head_local, rig.data.bones[f"lowerarm01.{sd}"].head_local) for sd in "LR"}
hands = {i for i in hands if any((body.data.vertices[i].co - w).dot((w - e).normalized()) > -0.06 for w, e in wr.values())}
neckset = {v.index for v in body.data.vertices if hz - 0.12 < v.co.z <= hz + 0.03 and abs(v.co.x) < 0.14}
if who == "barkeep":  # short sleeves
    hands = {v.index for v in body.data.vertices if abs(v.co.x) > 0.2 and v.co.z > 0.7}


def subset(ob, ids, name):
    n = link(bpy.data.objects.new(name, ob.data.copy()))
    bpy.context.view_layer.objects.active = n
    bm = bmesh.new()
    bm.from_mesh(n.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in ids], context="VERTS")
    bm.to_mesh(n.data)
    bm.free()
    return n


headO = subset(bodyf, hidx, "headskin")
handsO = subset(bodyf, hands | neckset, "hands")
if headO.data.shape_keys:
    headO.shape_key_clear()
bpy.data.objects.remove(bodyf)
headparts = [headO] + ([hat, band[0]] if hat else [])
bodyparts = [handsO]
for o, n in final:
    if o is body:
        continue
    if "short04" in o.name:
        if n.data.shape_keys:
            n.shape_key_clear()
        headparts.append(n)
    else:
        bodyparts.append(n)
for group, name in ((headparts, "head"), (bodyparts, "body")):
    bpy.ops.object.select_all(action="DESELECT")
    for o in group:
        while len(o.data.uv_layers) > 1:
            o.data.uv_layers.remove(o.data.uv_layers[-1])
        if not o.data.uv_layers:
            box_uv(o, 0.5)
        o.data.uv_layers[0].name = "UVMap"
        o.select_set(True)
    bpy.context.view_layer.objects.active = group[0]
    bpy.ops.object.join()
    bpy.context.view_layer.objects.active.name = name
    for g in list(bpy.context.view_layer.objects.active.vertex_groups):
        bpy.context.view_layer.objects.active.vertex_groups.remove(g)
headN, bodyN = bpy.data.objects["head"], bpy.data.objects["body"]
if bodyN.data.shape_keys:
    for k in bodyN.data.shape_keys.key_blocks:
        k.value = 0
piv = headM @ hb
headN.data.transform(Matrix.Translation(-piv))
headN.location = piv
bodyN["hand"] = [c for f in frames for c in (Vector(handR[f][0]) + Vector(handR[f][1])) / 2]
bodyN["knuckle"] = [c for f in frames for c in handR[f][2]]
print("VERTS", len(bodyN.data.vertices), len(headN.data.vertices))
export([bodyN, headN], f"{OUT}/{who}.glb", morph=len(shots) > 1)

if "preview" in args:
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.06, 0.08, 1)
    light("AREA", (1.5, 2.6, 1.5), 60, (1, 0.8, 0.6), 0.8, (0, 0.9, 0))
    light("AREA", (-2, 2, -1.5), 60, (0.5, 0.6, 1), 0.8, (0, 0.9, 0))
    t = 1.0 if SPEC["sit"] else 1.4
    camera((1.6, 1.5, 2.2), (0, t * 0.85, 0.1), 38)
    preview(f"{OUT}/{who}_0.jpg", 640, 720, 32)
    if len(shots) > 1:
        for k in bodyN.data.shape_keys.key_blocks:
            k.value = 1 if k.name == "m4" else 0
        preview(f"{OUT}/{who}_1.jpg", 640, 720, 32)
        for k in bodyN.data.shape_keys.key_blocks:
            k.value = 0
    camera((-1.5, 1.7, -2.2), (0, t * 0.85, 0.0), 38)
    preview(f"{OUT}/{who}_2.jpg", 640, 720, 32)
