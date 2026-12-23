"""Small modelling kit for Hayburners: rounded solids, turned shapes, tubes, box-mapped UVs and
sooted corners (ambient light stored as vertex colour). Blender 5, run headless."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name):
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
    return m


def _finish(bm, name, material, bevel=0.0, segments=2, smooth=40):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    mesh.materials.append(mat(material))
    if bevel > 0:
        mod = ob.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = segments
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(35)
        bake_mods(ob)
    shade(ob, smooth)
    return ob


def bake_mods(ob):
    deps = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(ob.evaluated_get(deps))
    ob.modifiers.clear()
    ob.data = mesh


def shade(ob, angle=40):
    mesh = ob.data
    for p in mesh.polygons:
        p.use_smooth = True
    bm = bmesh.new()
    bm.from_mesh(mesh)
    limit = math.radians(angle)
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < limit
    bm.to_mesh(mesh)
    bm.free()


def box(size, at, material, bevel=0.02, segments=2, taper=None, rot=(0, 0, 0)):
    """taper: (sx, sy) scale of the top face."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        s = (taper if taper and v.co.z > 0 else (1, 1))
        v.co = Vector((v.co.x * size[0] * s[0], v.co.y * size[1] * s[1], v.co.z * size[2]))
    ob = _finish(bm, "box", material, bevel, segments)
    place(ob, at, rot)
    return ob


def lathe(profile, at, material, steps=32, axis="Z", rot=(0, 0, 0), smooth=50):
    """profile: list of (radius, height)."""
    bm = bmesh.new()
    rings = []
    for r, h in profile:
        if r < 1e-5:
            rings.append([bm.verts.new((0, 0, h))])
        else:
            rings.append([bm.verts.new((math.cos(a) * r, math.sin(a) * r, h)) for a in (2 * math.pi * k / steps for k in range(steps))])
    for a, b in zip(rings, rings[1:]):
        for k in range(steps):
            n = (k + 1) % steps
            if len(a) == 1 and len(b) == 1:
                continue
            if len(a) == 1:
                bm.faces.new((a[0], b[n], b[k])) if False else bm.faces.new((a[0], b[k], b[n]))
            elif len(b) == 1:
                bm.faces.new((a[k], a[n], b[0]))
            else:
                bm.faces.new((a[k], a[n], b[n], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _finish(bm, "lathe", material, smooth=smooth)
    turn = {"Z": Matrix(), "X": Matrix.Rotation(math.pi / 2, 4, "Y"), "Y": Matrix.Rotation(-math.pi / 2, 4, "X")}[axis]
    ob.data.transform(turn)
    place(ob, at, rot)
    return ob


def cyl(radius, length, at, material, axis="Z", steps=28, bevel=0.012, rot=(0, 0, 0), radius2=None):
    r2 = radius if radius2 is None else radius2
    h = length / 2
    b = min(bevel, radius * 0.45, h * 0.45)
    return lathe([(0, -h), (radius - b, -h), (radius, -h + b), (r2, h - b), (r2 - b, h), (0, h)], at, material, steps, axis, rot)


def ball(radius, at, material, scale=(1, 1, 1), sub=3, rot=(0, 0, 0), wobble=0.0, seed=1):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=radius)
    rnd = random.Random(seed)
    for v in bm.verts:
        k = 1 + (rnd.random() - 0.5) * wobble
        v.co = Vector((v.co.x * scale[0] * k, v.co.y * scale[1] * k, v.co.z * scale[2] * k))
    ob = _finish(bm, "ball", material, smooth=180)
    place(ob, at, rot)
    return ob


def tube(points, radius, material, steps=10, closed=False, radii=None, sub=6):
    """A round bar through the points, smoothed with a Catmull-Rom curve."""
    pts = [Vector(p) for p in points]
    path, rads = [], []
    n = len(pts)
    spans = n if closed else n - 1
    rr = radii or [radius] * n
    for i in range(spans):
        g = lambda k: pts[k % n] if closed else pts[max(0, min(n - 1, k))]
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for s in range(sub):
            t = s / sub
            path.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
            rads.append(rr[i % n] + (rr[(i + 1) % n] - rr[i % n]) * t)
    if not closed:
        path.append(pts[-1])
        rads.append(rr[-1])
    bm = bmesh.new()
    rings = []
    normal = Vector((0.137, 0.31, 0.94))
    m = len(path)
    for i, p in enumerate(path):
        ahead = (path[(i + 1) % m] if closed or i < m - 1 else p) - (path[i - 1] if closed or i > 0 else p)
        ahead.normalize()
        side = ahead.cross(normal).normalized()
        normal = side.cross(ahead).normalized()
        rings.append([bm.verts.new(p + (side * math.cos(a) + normal * math.sin(a)) * rads[i]) for a in (2 * math.pi * k / steps for k in range(steps))])
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
    for a, b in pairs:
        for k in range(steps):
            bm.faces.new((a[k], a[(k + 1) % steps], b[(k + 1) % steps], b[k]))
    if not closed:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(bm, "tube", material, smooth=60)


def sheet(corners, material, thick=0.012, bevel=0.004):
    """A flat plate through the given corners."""
    bm = bmesh.new()
    vs = [bm.verts.new(c) for c in corners]
    bm.faces.new(vs)
    ob = _finish(bm, "sheet", material)
    mod = ob.modifiers.new("solid", "SOLIDIFY")
    mod.thickness = thick
    mod.offset = 0
    bake_mods(ob)
    shade(ob)
    return ob


def place(ob, at, rot=(0, 0, 0)):
    m = Matrix.Translation(Vector(at)) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
    ob.data.transform(m)
    return ob


def straw(at, way, count, length, spread, seed=1, thick=0.008):
    """A tuft of straw pointing along `way`."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    way = Vector(way).normalized()
    for _ in range(count):
        d = (way + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * spread).normalized()
        base = Vector(at) + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * 0.03
        side = d.cross(Vector((0.3, 0.2, 0.9))).normalized() * thick
        up = d.cross(side).normalized() * thick
        tip = base + d * length * rnd.uniform(0.6, 1.15)
        a, b, c = (bm.verts.new(base + s) for s in (side, -side * 0.5 + up, -side * 0.5 - up))
        t = bm.verts.new(tip)
        bm.faces.new((a, b, t))
        bm.faces.new((b, c, t))
        bm.faces.new((c, a, t))
    return _finish(bm, "straw", "straw", smooth=10)


def join(obs, name, origin=(0, 0, 0)):
    obs = [o for o in obs if o is not None]
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    ob.data.name = name
    ob.data.transform(Matrix.Translation(-Vector(origin)))
    ob.location = origin
    box_uv(ob)
    return ob


def box_uv(ob, scale=1.0):
    mesh = ob.data
    uv = mesh.uv_layers.active or mesh.uv_layers.new(name="UVMap")
    for p in mesh.polygons:
        n = p.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            c = mesh.vertices[mesh.loops[li].vertex_index].co
            u, v = ((c.y, c.z), (c.x, c.z), (c.x, c.y))[ax]
            uv.data[li].uv = (u * scale, v * scale)


def soot(targets, blockers=None, reach=0.5, rays=40, floor=None, power=1.0, low=0.25):
    """Stores how open each corner is to the sky as vertex colour, so joints and undersides go dark."""
    blockers = blockers or targets
    verts, polys = [], []
    for ob in blockers:
        off = len(verts)
        m = ob.matrix_world
        bpy.context.view_layer.update()
        m = ob.matrix_world
        verts += [m @ v.co for v in ob.data.vertices]
        polys += [[off + i for i in p.vertices] for p in ob.data.polygons]
    if floor is not None:
        off = len(verts)
        verts += [Vector((x, y, floor)) for x, y in ((-9, -9), (9, -9), (9, 9), (-9, 9))]
        polys.append([off, off + 1, off + 2, off + 3])
    tree = BVHTree.FromPolygons(verts, polys)
    rnd = random.Random(3)
    dirs = []
    for i in range(rays):
        z = 1 - 2 * (i + 0.5) / rays
        a = i * 2.39996 + rnd.random() * 0.1
        r = math.sqrt(1 - z * z)
        dirs.append(Vector((math.cos(a) * r, math.sin(a) * r, z)))
    for ob in targets:
        mesh = ob.data
        m = ob.matrix_world
        layer = mesh.color_attributes.get("Col") or mesh.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
        mesh.color_attributes.active_color = layer
        mesh.color_attributes.render_color_index = list(mesh.color_attributes).index(layer)
        cache = {}
        for p in mesh.polygons:
            for li in p.loop_indices:
                vi = mesh.loops[li].vertex_index
                n = mesh.corner_normals[li].vector
                key = (vi, round(n.x, 1), round(n.y, 1), round(n.z, 1))
                if key not in cache:
                    o = m @ mesh.vertices[vi].co + (m.to_3x3() @ n) * 0.004
                    openness = total = 0.0
                    nn = m.to_3x3() @ n
                    for d in dirs:
                        w = d.dot(nn)
                        if w <= 0.05:
                            continue
                        total += w
                        hit = tree.ray_cast(o, d, reach)
                        openness += w * (1.0 if hit[0] is None else (hit[3] / reach) ** 0.7 * 0.8)
                    cache[key] = low + (1 - low) * (openness / total if total else 1) ** power
                c = cache[key]
                layer.data[li].color = (c, c, c, 1)


def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_yup=True, export_apply=True, export_materials="EXPORT", export_vertex_color="ACTIVE", export_animations=False, export_normals=True, export_texcoords=True)
