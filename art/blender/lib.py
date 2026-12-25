"""Shared helpers for the Bottleography scenes. Run with Blender 5.x.

Coordinates in the scene scripts are the game's (three.js, Y up). P() turns them into Blender's.
PH points at a folder of CC0 Poly Haven downloads (see README.md in this folder).
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix, Euler

PH = os.environ["BOTTLE_PH"]
OUT = os.environ["BOTTLE_OUT"]
rnd = random.Random(1683)


def P(x, y, z):
    return Vector((x, -z, y))


def reset(samples=256, gpu=True):
    bpy.ops.wm.read_homefile(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "GPU" if gpu else "CPU"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    s.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background") or w.node_tree.nodes.new("ShaderNodeBackground")
    bg.inputs[0].default_value = (0, 0, 0, 1)
    return s


# ---------- materials ----------
_img = {}


def image(path, data=False, size=None):
    key = (path, size)
    if key not in _img:
        im = bpy.data.images.load(path)
        if size and im.size[0] > size:
            im.scale(size, size)
        if data:
            im.colorspace_settings.name = "Non-Color"
        im.pack()
        _img[key] = im
    return _img[key]


def pbr(name, tex=None, color=(1, 1, 1), rough=None, metal=0.0, tint=None, size=1024, normal=1.0, emit=None, emit_strength=1.0, rough_mul=None):
    """A glTF-exportable Principled material. tint multiplies the diffuse map (baked into the image)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Metallic"].default_value = metal
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = 0.8 if rough is None else rough
    if tex:
        def node(kind, data):
            p = f"{PH}/tex/{tex}_{kind}.jpg"
            if not os.path.exists(p):
                return None
            n = nt.nodes.new("ShaderNodeTexImage")
            n.image = image(p, data, size if kind == "d" else min(size, 1024))
            return n
        d = node("d", False)
        if tint:
            d.image = tinted(d.image, tint, name)
        nt.links.new(d.outputs[0], b.inputs["Base Color"])
        r = node("r", True)
        if r and rough is None:
            if rough_mul:
                r.image = tinted(r.image, (rough_mul,) * 3, name + "_r")
                r.image.colorspace_settings.name = "Non-Color"
            sep = nt.nodes.new("ShaderNodeSeparateColor")
            nt.links.new(r.outputs[0], sep.inputs[0])
            nt.links.new(sep.outputs[1], b.inputs["Roughness"])
        n = node("n", True)
        if n:
            nm = nt.nodes.new("ShaderNodeNormalMap")
            nm.inputs["Strength"].default_value = normal
            nt.links.new(n.outputs[0], nm.inputs["Color"])
            nt.links.new(nm.outputs[0], b.inputs["Normal"])
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_strength
    return m


def tinted(im, tint, name):
    import numpy as np
    px = np.empty(im.size[0] * im.size[1] * 4, dtype=np.float32)
    im.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    if len(tint) == 4:  # last value: how much of the original saturation to keep
        l = px[:, :3] @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
        px[:, :3] = l[:, None] * (1 - tint[3]) + px[:, :3] * tint[3]
    px[:, :3] = np.clip(px[:, :3] * np.array(tint[:3], dtype=np.float32), 0, 1)
    out = bpy.data.images.new(name + "_t", im.size[0], im.size[1])
    out.colorspace_settings.name = im.colorspace_settings.name
    out.pixels.foreach_set(px.ravel())
    out.update()
    out.pack()
    return out


# ---------- geometry ----------
def link(ob, parent=None):
    bpy.context.scene.collection.objects.link(ob)
    if parent:
        ob.parent = parent
    return ob


def box_uv(ob, scale=1.0, rot=False, layer="UVMap"):
    """World-scale box projection, one texture repeat per `scale` metres."""
    me = ob.data
    uv = me.uv_layers.get(layer) or me.uv_layers.new(name=layer)
    mw = ob.matrix_world
    nm = mw.to_3x3()
    for poly in me.polygons:
        n = nm @ poly.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for li in poly.loop_indices:
            c = mw @ me.vertices[me.loops[li].vertex_index].co
            u, v = [(c.y, c.z), (c.x, c.z), (c.x, c.y)][ax]
            if rot:
                u, v = v, u
            uv.data[li].uv = (u / scale, v / scale)


def finish(ob, mat, uv=None, rot=False, bevel=0.0, smooth=False):
    if mat:
        ob.data.materials.append(mat)
    bpy.context.view_layer.update()
    if bevel:
        md = ob.modifiers.new("b", "BEVEL")
        md.width = bevel
        md.segments = 2
        md.limit_method = "ANGLE"
        apply(ob)
    if uv:
        box_uv(ob, uv, rot)
    if smooth:
        for p in ob.data.polygons:
            p.use_smooth = True
    return ob


def apply(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = me
    return ob


def box(w, h, d, at, mat, uv=1.0, rot=False, bevel=0.004, ry=0.0, name="box", rx=0.0, rz=0.0):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.location = P(*at)
    ob.rotation_euler = Euler((rx, -rz, ry))
    return finish(ob, mat, uv, rot, bevel)


def cyl(r0, r1, h, at, mat, seg=24, caps=True, name="cyl", uv=0.5, axis="y", smooth=True):
    """r0 bottom, r1 top."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, segments=seg, radius1=r0, radius2=r1, depth=h)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.location = P(*at)
    if axis == "x":
        ob.rotation_euler = Euler((0, math.pi / 2, 0))
    if axis == "z":
        ob.rotation_euler = Euler((math.pi / 2, 0, 0))
    finish(ob, mat, uv)
    if smooth:
        for p in ob.data.polygons:
            p.use_smooth = len(p.vertices) == 4
    return ob


def lathe(profile, at, mat, seg=20, name="lathe", uv=0.3, scale=1.0):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for r, y in profile:
        rings.append([bm.verts.new((r * math.cos(a) * scale, r * math.sin(a) * scale, y * scale)) for a in [2 * math.pi * i / seg for i in range(seg)]] if r > 1e-5 else [bm.verts.new((0, 0, y * scale))])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1:
                continue
            if len(a) == 1:
                bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1:
                bm.faces.new((a[i], a[j], b[0]))
            else:
                bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.location = P(*at)
    return finish(ob, mat, uv, smooth=True)


def tube(points, r, mat, name="tube", res=3):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = res
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for p, q in zip(sp.points, points):
        p.co = (*P(*q), 1)
    ob = link(bpy.data.objects.new(name, cu))
    return to_mesh(ob, mat)


def to_mesh(ob, mat=None):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    mw = ob.matrix_world.copy()
    name = ob.name
    bpy.data.objects.remove(ob)
    n = link(bpy.data.objects.new(name, me))
    n.matrix_world = mw
    if mat:
        me.materials.clear()
        me.materials.append(mat)
        for p in me.polygons:
            p.material_index = 0
    if not me.uv_layers:
        box_uv(n, 0.5)
    return n


_models = {}


def model(name, size=512, tint=None, pick=None, rough=None, ratio=None):
    """Import a Poly Haven glTF once; returns a joined template object at the origin (hidden)."""
    key = (name, pick, tint)
    if key in _models:
        return _models[key]
    before = set(bpy.data.objects)
    mats = set(bpy.data.materials)
    bpy.ops.import_scene.gltf(filepath=f"{PH}/models/{name}/{name}.gltf")
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    meshes = [o for o in new if o.type == "MESH" and (pick is None or pick in o.name)]
    for o in meshes:
        o.data = o.data.copy()
        o.data.transform(o.matrix_world)
        o.parent = None
        o.matrix_world = Matrix()
    me = bpy.data.meshes.new(name)
    ob = bpy.data.objects.new(name, me)
    bm = bmesh.new()
    for o in meshes:
        base = len(me.materials)
        for m in o.data.materials:
            me.materials.append(m)
        n0 = len(bm.faces)
        bm.from_mesh(o.data)
        bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]:
            f.material_index += base
    bm.to_mesh(me)
    bm.free()
    for o in new:
        bpy.data.objects.remove(o)
    done = {}
    for m in set(bpy.data.materials) - mats:
        if not m.use_nodes:
            continue
        for n in m.node_tree.nodes:
            if n.type == "TEX_IMAGE" and n.image:
                if n.image.size[0] > size:
                    n.image.scale(size, size)
                if tint and any(l.to_socket.name == "Base Color" for o in n.outputs for l in o.links):
                    if n.image not in done:
                        done[n.image] = tinted(n.image, tint, m.name)
                    n.image = done[n.image]
                n.image.pack()
            if n.type == "BSDF_PRINCIPLED" and rough is not None:
                for l in list(n.inputs["Roughness"].links):
                    m.node_tree.links.remove(l)
                n.inputs["Roughness"].default_value = rough
    if ratio:
        link(ob)
        md = ob.modifiers.new("d", "DECIMATE")
        md.ratio = ratio
        apply(ob)
        bpy.context.scene.collection.objects.unlink(ob)
    _models[key] = ob
    return ob


def bounds(ob):
    vs = [v.co for v in ob.data.vertices]
    return Vector([min(v[i] for v in vs) for i in range(3)]), Vector([max(v[i] for v in vs) for i in range(3)])


def place(tpl, at, ry=0.0, scale=1.0, rx=0.0, rz=0.0, height=None, name=None, center=False):
    """An instance of a template at game coordinates. height rescales it to that many metres tall."""
    lo, hi = bounds(tpl)
    if height:
        scale = height / (hi.z - lo.z)
    ob = link(bpy.data.objects.new(name or tpl.name, tpl.data.copy()))
    off = Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)) if center else Vector()
    ob.data.transform(Matrix.Translation(off))
    ob.matrix_world = Matrix.Translation(P(*at)) @ Euler((rx, -rz, ry)).to_matrix().to_4x4() @ Matrix.Scale(scale, 4)
    return ob


def light(kind, at, energy, color, size=0.1, target=None, spot=None, blend=0.5, size_y=None):
    l = bpy.data.lights.new(kind, kind)
    l.energy = energy
    l.color = color
    if kind == "AREA":
        l.size = size
        if size_y:
            l.shape = "RECTANGLE"
            l.size_y = size_y
    else:
        l.shadow_soft_size = size
    if spot:
        l.spot_size = spot
        l.spot_blend = blend
    ob = link(bpy.data.objects.new(kind, l))
    ob.location = P(*at)
    if target:
        ob.rotation_euler = (P(*target) - P(*at)).to_track_quat("-Z", "Y").to_euler()
    return ob


# ---------- baking and export ----------
def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
        while len(o.data.uv_layers) > 1:
            o.data.uv_layers.remove(o.data.uv_layers[-1])
        if not o.data.uv_layers:
            box_uv(o, 0.5)
        o.data.uv_layers[0].name = "UVMap"
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = ob.data.name = name
    # merge identical materials so the game gets one draw call per surface
    seen, remap = {}, {}
    for i, m in enumerate(ob.data.materials):
        remap[i] = seen.setdefault(m, len(seen))
    idx = [remap[p.material_index] for p in ob.data.polygons]
    ob.data.materials.clear()
    for m in seen:
        ob.data.materials.append(m)
    ob.data.polygons.foreach_set("material_index", idx)
    return ob


def lightmap_uv(ob, angle=66, margin=0.0015):
    me = ob.data
    lm = me.uv_layers.new(name="Lightmap")
    me.uv_layers.active = lm
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin, area_weight=0.0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")


def bake_groups(ob, groups, name, res=2048, samples=384, only_indirect=(), weight=None):
    """groups: {key: [light and emitter objects]}. Writes one linear EXR per group."""
    s = bpy.context.scene
    s.cycles.samples = samples
    s.cycles.sample_clamp_indirect = 4
    metal = []
    img = bpy.data.images.new("bake", res, res, float_buffer=True, alpha=False)
    for m in ob.data.materials:
        nt = m.node_tree
        for n in nt.nodes:
            if n.type == "BSDF_PRINCIPLED":
                # Metals bake as dark diffuse, otherwise they come out black.
                for l in list(n.inputs["Metallic"].links):
                    metal.append((m, l.from_socket, l.to_socket))
                    nt.links.remove(l)
                metal.append((m, n.inputs["Metallic"].default_value, n.inputs["Metallic"]))
                n.inputs["Metallic"].default_value = 0
        t = nt.nodes.new("ShaderNodeTexImage")
        t.name = "BAKE"
        t.image = img
        u = nt.nodes.new("ShaderNodeUVMap")
        u.name = "BAKEUV"
        u.uv_map = "Lightmap"
        nt.links.new(u.outputs[0], t.inputs[0])
        nt.nodes.active = t
    # the base textures must keep reading UVMap while Lightmap is the bake target
    ob.data.uv_layers["UVMap"].active_render = True
    ob.data.uv_layers.active = ob.data.uv_layers["Lightmap"]
    everything = [o for g in groups.values() for o in g]
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    for key, objs in groups.items():
        for o in everything:
            o.hide_render = o not in objs
        pf = {"INDIRECT"} if key in only_indirect else {"DIRECT", "INDIRECT"}
        bpy.ops.object.bake(type="DIFFUSE", pass_filter=pf, margin=6, use_clear=True)
        img.filepath_raw = f"{OUT}/lm_{name}_{key}.exr"
        img.file_format = "OPEN_EXR"
        img.save()
        print("BAKED", name, key, flush=True)
    for o in everything:
        o.hide_render = False
    for m in ob.data.materials:
        for k in ("BAKE", "BAKEUV"):
            m.node_tree.nodes.remove(m.node_tree.nodes[k])
    for m, src, dst in metal:
        if isinstance(src, float):
            dst.default_value = src
        else:
            m.node_tree.links.new(src, dst)


def export(objs, path, morph=False):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.hide_set(False)
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_image_format="WEBP", export_image_quality=80,
        export_yup=True, export_apply=not morph, export_animations=False, export_morph=morph, export_morph_normal=morph,
        export_cameras=False, export_lights=False, export_extras=True, export_tangents=False)
    print("EXPORTED", path, os.path.getsize(path) // 1024, "KB", flush=True)


def camera(pos, look, fov):
    """fov is three.js vertical degrees."""
    c = bpy.data.cameras.new("cam")
    c.sensor_fit = "VERTICAL"
    c.angle = math.radians(fov)
    c.clip_end = 400
    ob = link(bpy.data.objects.new("cam", c))
    ob.location = P(*pos)
    ob.rotation_euler = (P(*look) - P(*pos)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = ob
    return ob


def preview(path, w=960, h=540, samples=64):
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.cycles.samples = samples
    s.render.image_settings.file_format = "JPEG" if path.endswith("jpg") else "PNG"
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
