"""One coachwork for each scarecrow, bolted to the same chassis: bonnet, side pods, mudguards and tail.
From behind the mudguards and the tail are what a chaser sees, so those differ the most."""
import math

import bmesh
import bpy
from mathutils import Vector
from shed import _finish, bake_mods, ball, box, cyl, join, lathe, mat, shade, sheet, straw, tube

pi = math.pi
REAR = (0.7, 0.54, 0.345)  # x of a back wheel (mirrored), y and z of the axle


def curve(points, n):
    """n + 1 points along a Catmull-Rom curve."""
    pts = [Vector(p) for p in points]
    out = []
    for i in range(n + 1):
        t = i / n * (len(pts) - 1)
        k = min(int(t), len(pts) - 2)
        t -= k
        a, b, c, d = pts[max(0, k - 1)], pts[k], pts[k + 1], pts[min(len(pts) - 1, k + 2)]
        out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out


def leaf(points, width, material, fold=0.3, steps=14, up=(0, 0, 1), thick=0.016, blunt=0.75, rib=None):
    """A blade with a folded middle rib, widest a little before half way."""
    path = curve(points, steps)
    bm = bmesh.new()
    rows = []
    for i, c in enumerate(path):
        t = i / steps
        ahead = (path[min(steps, i + 1)] - path[max(0, i - 1)]).normalized()
        side = ahead.cross(Vector(up)).normalized()
        lift = side.cross(ahead).normalized()
        w = width * max(0.02, math.sin(pi * (0.06 + 0.94 * t) ** 0.85)) ** blunt
        rows.append([bm.verts.new(c + side * w * s + lift * abs(s) * w * fold) for s in (-1, -0.5, 0, 0.5, 1)])
    for a, b in zip(rows, rows[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    mesh = bpy.data.meshes.new("leaf")
    bm.to_mesh(mesh)
    bm.free()
    ob = bpy.data.objects.new("leaf", mesh)
    bpy.context.collection.objects.link(ob)
    mesh.materials.append(mat(material))
    mod = ob.modifiers.new("solid", "SOLIDIFY")
    mod.thickness = thick
    mod.offset = 0
    bake_mods(ob)
    shade(ob, 50)
    out = [ob]
    if rib:
        out.append(tube([c + Vector((0, 0, 0.004)) for c in path[::3]], 0.012, rib, steps=6, sub=3))
    return out


def arch(hand, section, material, a0=-0.25, a1=3.0, radius=None, thick=0.03, steps=20, at=REAR):
    """A mudguard: a cross-section of (outwards, radius) swept round the back axle."""
    x, y, z = at
    bm = bmesh.new()
    rows = []
    for k in range(steps + 1):
        a = a0 + (a1 - a0) * k / steps
        f = radius(a) if radius else 1
        rows.append([bm.verts.new((hand * (x + dx), y + math.cos(a) * r * f, z + math.sin(a) * r * f)) for dx, r in section])
    for a, b in zip(rows, rows[1:]):
        for k in range(len(section) - 1):
            bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("arch")
    bm.to_mesh(mesh)
    bm.free()
    ob = bpy.data.objects.new("arch", mesh)
    bpy.context.collection.objects.link(ob)
    mesh.materials.append(mat(material))
    mod = ob.modifiers.new("solid", "SOLIDIFY")
    mod.thickness = thick
    mod.offset = 0
    bake_mods(ob)
    shade(ob, 45)
    return ob


def gourd(at, size, material, ribs=10, deep=0.1, rot=(0, 0, 0), dent=0.2, around=60, up=14):
    """A ribbed fruit lying in a box of the given half sizes."""
    bm = bmesh.new()
    rows = []
    for i in range(up + 1):
        t = pi * i / up
        row = []
        for k in range(around):
            a = 2 * pi * k / around
            r = abs(math.sin(t)) ** 0.85 * (1 - deep + deep * abs(math.sin(a * ribs / 2)) ** 0.6)
            z = -math.cos(t) * (1 - dent * math.exp(-((r / 0.4) ** 2)))
            row.append(bm.verts.new((math.cos(a) * r * size[0], math.sin(a) * r * size[1], z * size[2])))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for k in range(around):
            bm.faces.new((a[k], a[(k + 1) % around], b[(k + 1) % around], b[k]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0004)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _finish(bm, "gourd", material, smooth=180)
    from shed import place
    place(ob, at, rot)
    return ob


def daisy(at, size=0.05, lean=(0, 0), stem=0.2):
    top = (at[0] + lean[0], at[1] + lean[1], at[2] + stem)
    p = [tube([at, ((at[0] + top[0]) / 2, (at[1] + top[1]) / 2 + 0.01, at[2] + stem * 0.6), top], 0.009, "leaf", steps=6, sub=3)]
    for q in range(7):
        b = q * 2 * pi / 7
        p.append(ball(size * 0.72, (top[0] + math.cos(b) * size, top[1] + math.sin(b) * size * 0.8, top[2] + math.sin(b) * size * 0.5), "petal", (1, 1, 0.45), 1))
    p.append(ball(size * 0.6, (top[0], top[1] + 0.004, top[2] + 0.014), "yolk", (1, 1, 0.75), 2))
    return p


def taillamps(x=0.6, y=1.02, z=0.6, r=0.05):
    out = []
    for s in (-1, 1):
        out.append(cyl(r * 1.25, 0.06, (s * x, y, z), "brass", axis="Y", steps=18))
        out.append(ball(r, (s * x, y + 0.03, z), "taillamp", (1, 0.6, 1), 2))
    return out


def tractor():
    """Burl: a proud little tractor, long bonnet, slotted radiator, planked tail."""
    p = [box((0.52, 0.66, 0.27), (0, -0.5, 0.48), "paint", 0.1, 4, taper=(0.8, 0.96))]
    p.append(box((0.2, 0.62, 0.02), (0, -0.5, 0.618), "trim", 0.008, 1))
    p.append(box((0.44, 0.05, 0.25), (0, -0.84, 0.47), "trim", 0.03, 3))
    for k in range(6):
        p.append(box((0.026, 0.03, 0.18), (-0.15 + k * 0.06, -0.87, 0.47), "steel", 0.006, 1))
    p.append(cyl(0.035, 0.07, (0, -0.74, 0.65), "brass", steps=16))
    p.append(ball(0.045, (0, -0.74, 0.7), "brass", sub=2))
    for s in (-1, 1):
        for k in range(3):
            p.append(box((0.012, 0.13, 0.026), (s * 0.262, -0.62 + k * 0.17, 0.5), "steel", 0.004, 1, rot=(0.35, 0, 0)))
        p.append(box((0.24, 0.78, 0.25), (s * 0.5, 0.05, 0.37), "paint", 0.08, 4))
        p.append(box((0.03, 0.56, 0.06), (s * 0.615, 0.05, 0.39), "trim", 0.012, 2))
        p.append(arch(s, [(-0.2, 0.4), (-0.19, 0.43), (-0.1, 0.445), (0, 0.45), (0.1, 0.445), (0.2, 0.43), (0.225, 0.39)], "paint"))
        p.append(arch(s, [(-0.04, 0.462), (0.04, 0.462)], "trim", thick=0.02))
        p.append(arch(s, [(0.205, 0.405), (0.235, 0.425), (0.24, 0.395)], "trim", thick=0.018))
    p.append(box((1.02, 0.05, 0.27), (0, 1.125, 0.79), "paint", 0.022, 3))
    p.append(box((0.94, 0.056, 0.032), (0, 1.127, 0.89), "trim", 0.006, 1))
    p.append(box((0.94, 0.056, 0.032), (0, 1.127, 0.69), "trim", 0.006, 1))
    p.append(cyl(0.115, 0.062, (0, 1.128, 0.79), "trim", axis="Y", steps=28))
    p.append(cyl(0.077, 0.07, (0, 1.128, 0.79), "paint", axis="Y", steps=24))
    p.append(tube([(-0.38, 1.16, 0.655), (0, 1.2, 0.64), (0.38, 1.16, 0.655)], 0.018, "steel", steps=8))
    return p + taillamps()


def flowerbox():
    """Potts: nested clay pots for a nose, pot rims over the wheels and a window box in bloom behind."""
    prof = [(0, 0), (0.17, 0), (0.2, 0.17), (0.235, 0.17), (0.24, 0.185), (0.24, 0.245), (0.225, 0.255), (0.2, 0.22), (0, 0.22)]
    p = []
    for k, m in enumerate(("paint", "trim", "paint")):
        p.append(lathe(prof, (0, -0.86 + k * 0.215, 0.47), m, 30, "Y"))
    p.append(cyl(0.05, 0.04, (0, -0.87, 0.47), "button", axis="Y", steps=18))
    for s in (-1, 1):
        p.append(lathe([(0, 0), (0.1, 0), (0.125, 0.46), (0.155, 0.46), (0.155, 0.56), (0.13, 0.56), (0.12, 0.5), (0, 0.5)], (s * 0.51, -0.22, 0.38), "paint", 24, "Y"))
        p.append(lathe([(0.156, 0.47), (0.162, 0.48), (0.162, 0.54), (0.156, 0.55)], (s * 0.51, -0.22, 0.38), "trim", 24, "Y"))
        p.append(arch(s, [(-0.2, 0.385), (0.06, 0.43)], "paint", thick=0.034))
        p.append(arch(s, [(0.05, 0.43), (0.06, 0.47), (0.19, 0.485), (0.215, 0.475), (0.215, 0.43)], "trim", thick=0.026))
    # the window box
    p.append(box((1.06, 0.2, 0.18), (0, 1.17, 0.77), "trim", 0.025, 3, taper=(1.05, 1.15)))
    p.append(box((1.16, 0.27, 0.05), (0, 1.17, 0.865), "paint", 0.018, 2))
    p.append(box((1.0, 0.18, 0.03), (0, 1.17, 0.888), "leather", 0.01, 1))
    for k in range(3):
        p.append(cyl(0.05, 0.03, ((k - 1) * 0.34, 1.285, 0.77), "paint", axis="Y", steps=18))
    for k in range(7):
        x = -0.45 + k * 0.15
        p += daisy((x, 1.16 + 0.03 * (k % 2), 0.9), 0.046 + 0.008 * (k % 3), (0.03 * (k - 3) * 0.5, 0.05), 0.11 + 0.05 * ((k * 2) % 3) / 2)
    for k in range(13):
        x = -0.49 + k * 0.082
        w = (k % 3 - 1) * 0.05
        p += leaf([(x, 1.18, 0.89), (x + w, 1.24, 0.97), (x + w * 1.8, 1.33, 0.9 - 0.05 * (k % 2))], 0.045, "leaf", steps=5, thick=0.008)
    return p + taillamps(0.62, 1.0, 0.56)


def gourds():
    """Gourdon: a heavy patch of pumpkins with a vine round the back."""
    p = [gourd((0, -0.5, 0.45), (0.33, 0.4, 0.22), "paint", 12, 0.13)]
    p.append(tube([(0, -0.5, 0.63), (0.01, -0.53, 0.7), (0.05, -0.6, 0.73)], 0.035, "leaf", steps=8, radii=[0.05, 0.03, 0.034]))
    rib = lambda a: 0.94 + 0.09 * abs(math.sin(a * 3.4)) ** 0.6
    for s in (-1, 1):
        p.append(gourd((s * 0.51, 0.05, 0.38), (0.16, 0.4, 0.17), "trim", 10, 0.13, (pi / 2, 0, 0)))
        p.append(arch(s, [(-0.23, 0.36), (-0.22, 0.42), (-0.15, 0.475), (-0.05, 0.505), (0.07, 0.505), (0.17, 0.475), (0.24, 0.42), (0.255, 0.35)], "paint", -0.3, 3.1, rib, 0.034, 44))
        p.append(tube([(s * 0.7, 0.4, 0.83), (s * 0.71, 0.34, 0.92), (s * 0.66, 0.3, 0.96)], 0.03, "leaf", steps=8, radii=[0.042, 0.028, 0.03]))
        p += leaf([(s * 0.68, 0.42, 0.86), (s * 0.78, 0.56, 0.93), (s * 0.86, 0.74, 0.87)], 0.1, "leaf", 0.2, 8)
    # a fat ribbed bumper and the vine over it
    p.append(gourd((0, 1.09, 0.78), (0.18, 0.12, 0.54), "trim", 10, 0.16, (0, pi / 2, 0), 0.05, 60, 26))
    p.append(tube([(-0.52, 1.08, 0.82), (-0.3, 1.2, 0.93), (-0.08, 1.16, 1.0), (0.14, 1.22, 0.93), (0.34, 1.17, 1.0), (0.54, 1.06, 0.84)], 0.022, "leaf", steps=8))
    for s, x, z in ((-1, -0.3, 0.95), (1, 0.14, 0.95), (1, 0.42, 0.95)):
        p += leaf([(x, 1.18, z), (x + s * 0.06, 1.25, z + 0.07), (x + s * 0.17, 1.28, z + 0.02)], 0.075, "leaf", 0.2, 7)
    p.append(tube([(-0.08, 1.17, 0.99), (-0.05, 1.24, 1.05), (-0.09, 1.26, 1.09), (-0.13, 1.23, 1.06), (-0.09, 1.2, 1.03)], 0.009, "leaf", steps=6))
    return p + taillamps(0.62, 1.03, 0.55)


def churns():
    """Pail: milk churns, hoops and a big round lid at the back."""
    churn = [(0, 0), (0.12, 0), (0.135, 0.02), (0.135, 0.06), (0.115, 0.08), (0.115, 0.13), (0.215, 0.24), (0.225, 0.27), (0.225, 0.62), (0.205, 0.66), (0, 0.66)]
    p = [lathe(churn, (0, -0.9, 0.46), "paint", 32, "Y")]
    for y in (0.3, 0.56):
        p.append(lathe([(0.224, -0.02), (0.236, 0), (0.224, 0.02)], (0, -0.9 + y, 0.46), "trim", 32, "Y"))
    p.append(cyl(0.1, 0.03, (0, -0.915, 0.46), "trim", axis="Y", steps=24))
    small = [(r * 0.62, h * 0.95) for r, h in churn]
    for s in (-1, 1):
        p.append(lathe(small, (s * 0.51, -0.3, 0.38), "paint", 24, "Y"))
        p.append(lathe([(0.139, -0.03), (0.147, -0.02), (0.147, 0.02), (0.139, 0.03)], (s * 0.51, 0.13, 0.38), "trim", 24, "Y"))
        p.append(arch(s, [(-0.21, 0.4), (-0.2, 0.43), (0.2, 0.43), (0.215, 0.4)], "paint", -0.25, 3.05))
        for dx in (-0.13, 0.0, 0.13):
            p.append(arch(s, [(dx - 0.028, 0.436), (dx, 0.458), (dx + 0.028, 0.436)], "trim" if dx == 0 else "paint", -0.25, 3.05, thick=0.02))
        # a carrying handle on each side
        p.append(tube([(s * 0.9, 0.4, 0.66), (s * 0.97, 0.42, 0.72), (s * 0.97, 0.66, 0.72), (s * 0.9, 0.68, 0.66)], 0.017, "steel", steps=8))
    p.append(box((0.98, 0.05, 0.08), (0, 1.1, 0.72), "trim", 0.02, 2))
    p.append(lathe([(0, 0.075), (0.15, 0.07), (0.17, 0.05), (0.18, 0.02), (0.25, 0.02), (0.275, 0.0), (0.275, -0.03), (0, -0.03)], (0, 1.13, 0.83), "paint", 36, "Y"))
    p.append(lathe([(0.2, 0.024), (0.208, 0.034), (0.24, 0.034), (0.248, 0.02)], (0, 1.13, 0.83), "trim", 36, "Y"))
    p.append(tube([(-0.1, 1.2, 0.83), (-0.08, 1.26, 0.83), (0.08, 1.26, 0.83), (0.1, 1.2, 0.83)], 0.018, "steel", steps=8))
    return p + taillamps(0.62, 1.0, 0.56)


def turnip():
    """Nip: a turnip nose with its root in the air and big round leaves for mudguards."""
    p = [lathe([(0, 0.0), (0.02, 0.0), (0.05, 0.05), (0.12, 0.13), (0.21, 0.23), (0.25, 0.34), (0.25, 0.4)], (0, -0.92, 0.47), "turnip", 30, "Y")]
    p.append(lathe([(0.25, 0.4), (0.24, 0.52), (0.19, 0.64), (0.1, 0.7), (0, 0.7)], (0, -0.92, 0.47), "paint", 30, "Y"))
    p.append(tube([(0, -0.88, 0.47), (0, -0.98, 0.5), (0, -1.0, 0.6), (0.02, -0.96, 0.7)], 0.02, "turnip", steps=8, radii=[0.05, 0.034, 0.018, 0.007]))
    for s in (-1, 1):
        p.append(ball(0.19, (s * 0.5, -0.02, 0.38), "paint", (0.72, 1.7, 0.85), 3))
        p.append(lathe([(0.128, -0.02), (0.142, 0), (0.128, 0.02)], (s * 0.5, -0.02, 0.38), "trim", 24, "Y"))
        # three leaves over each wheel, tips up and back
        p += leaf([(s * 0.64, 0.06, 0.52), (s * 0.69, 0.32, 0.8), (s * 0.74, 0.7, 0.92), (s * 0.86, 0.94, 1.3)], 0.23, "trim", 0.22, 14, rib="turnip")
        p += leaf([(s * 0.8, 0.06, 0.46), (s * 0.9, 0.3, 0.7), (s * 0.96, 0.66, 0.78), (s * 1.18, 0.9, 0.98)], 0.18, "trim", 0.25, 12, rib="turnip")
        p += leaf([(s * 0.54, 0.3, 0.6), (s * 0.56, 0.56, 0.86), (s * 0.57, 0.82, 1.02), (s * 0.6, 0.98, 1.36)], 0.14, "trim", 0.28, 12, rib="turnip")
        # the bow at the back
        p += leaf([(s * 0.1, 1.15, 0.8), (s * 0.24, 1.2, 0.87), (s * 0.4, 1.2, 0.86), (s * 0.54, 1.13, 0.8)], 0.12, "trim", 0.2, 10, up=(0, 1, 0.25), rib="turnip")
    p.append(lathe([(0, -0.12), (0.12, -0.1), (0.175, -0.02), (0.17, 0.05)], (0, 1.13, 0.8), "paint", 28, "Y"))
    p.append(lathe([(0.17, 0.05), (0.13, 0.12), (0.06, 0.18), (0.02, 0.24), (0.008, 0.32), (0, 0.33)], (0, 1.13, 0.8), "turnip", 28, "Y"))
    return p + taillamps(0.6, 1.02, 0.55)


def bees():
    """Skep: a coiled hive in front and two striped bees over the back wheels."""
    prof = [(0, 0)]
    coils = 9
    for k in range(coils):
        r = 0.25 * math.sqrt(max(0.03, 1 - ((coils - 1 - k) / (coils - 0.4)) ** 2.6))
        for a in (-0.9, -0.3, 0.3, 0.9):
            prof.append((r + 0.018 * math.cos(a), 0.03 + k * 0.072 + 0.036 * math.sin(a)))
    prof.append((0, 0.03 + coils * 0.072))
    p = [lathe(prof, (0, -0.88, 0.47), "straw", 34, "Y", smooth=35)]
    p.append(cyl(0.062, 0.04, (0, -0.86, 0.47), "button", axis="Y", steps=20))
    for s in (-1, 1):
        for k in range(4):
            p.append(lathe([(0.0, -0.092), (0.1, -0.09), (0.142, -0.05), (0.15, 0), (0.142, 0.05), (0.1, 0.09), (0, 0.092)], (s * 0.5, -0.26 + k * 0.175, 0.38), "paint" if k % 2 == 0 else "trim", 24, "Y"))
        # the abdomen: rings that swell and close to a sting
        rings = [0.14, 0.215, 0.25, 0.262, 0.25, 0.215, 0.15]
        y = 0.1
        for k, r in enumerate(rings):
            a = rings[k - 1] if k else 0.06
            b = rings[k + 1] if k + 1 < len(rings) else 0.05
            m = "paint" if k % 2 == 0 else "trim"
            p.append(lathe([((a + r) / 2 * 0.94, 0), (r, 0.05), (r, 0.09), ((r + b) / 2 * 0.94, 0.14)], (s * 0.71, y, 0.64), m, 26, "Y"))
            y += 0.14
        p.append(lathe([(0.1, 0), (0.05, 0.03), (0.018, 0.1), (0, 0.17)], (s * 0.71, y - 0.01, 0.64), "button", 16, "Y"))
        for q, (dx, long) in enumerate(((0.13, 0.5), (0.24, 0.34))):
            p += leaf([(s * 0.71, 0.4, 0.86), (s * (0.72 + dx * 0.6), 0.52 + long * 0.3, 1.02 - q * 0.05), (s * (0.74 + dx), 0.48 + long, 1.12 - q * 0.12)], 0.11, "wing", 0.1, 8, thick=0.01, blunt=0.5)
    # honeycomb across the tail
    for row, (z, xs) in enumerate(((0.87, (-0.375, -0.125, 0.125, 0.375)), (0.655, (-0.25, 0, 0.25)))):
        for x in xs:
            p.append(cyl(0.138, 0.06, (x, 1.12, z), "trim", axis="Y", steps=6, bevel=0.012))
            p.append(cyl(0.1, 0.075, (x, 1.125, z), "honey", axis="Y", steps=6, bevel=0.012))
    return p + taillamps(0.5, 1.13, 0.62, 0.042)


def wateringcan():
    """Rosie: a can with its spout for a nose, brass roses and a tall curved handle at the back."""
    p = [lathe([(0, 0), (0.1, 0.0), (0.2, 0.05), (0.235, 0.12), (0.24, 0.6), (0.22, 0.63), (0, 0.63)], (0, -0.84, 0.47), "paint", 34, "Y")]
    for y in (0.16, 0.54):
        p.append(lathe([(0.238, -0.02), (0.254, 0), (0.238, 0.02)], (0, -0.84 + y, 0.47), "trim", 34, "Y"))
    p.append(tube([(0, -0.78, 0.52), (0, -0.92, 0.6), (0, -1.0, 0.76)], 0.045, "paint", steps=14, radii=[0.08, 0.052, 0.04]))
    p.append(lathe([(0.03, 0), (0.05, 0.03), (0.12, 0.08), (0.125, 0.1), (0.1, 0.125), (0, 0.135)], (0, -1.0, 0.75), "brass", 26, "Z", (0.45, 0, 0)))
    for s in (-1, 1):
        drop = lambda q: [(0.0, 0.0), (0.1 * q, 0.02), (0.2 * q, 0.1), (0.24 * q, 0.24), (0.24 * q, 0.44), (0.2 * q, 0.68), (0.12 * q, 0.9), (0.035 * q, 1.08), (0, 1.13)]
        p.append(lathe([(r * 0.66, h * 0.72) for r, h in drop(1)], (s * 0.5, -0.36, 0.38), "paint", 24, "Y"))
        p.append(lathe(drop(1.08), (s * 0.71, 0.07, 0.62), "paint", 30, "Y"))
        p.append(tube([(s * 0.71, 0.1, 0.72), (s * 0.71, 0.26, 0.865), (s * 0.71, 0.5, 0.882), (s * 0.71, 0.78, 0.83), (s * 0.71, 1.0, 0.73)], 0.03, "trim", steps=10, radii=[0.012, 0.032, 0.036, 0.03, 0.012]))
    # the handle: a hoop from one side of the rack to the other
    p.append(tube([(-0.54, 0.95, 0.66), (-0.6, 1.02, 0.95), (-0.47, 1.05, 1.27), (0, 1.07, 1.42), (0.47, 1.05, 1.27), (0.6, 1.02, 0.95), (0.54, 0.95, 0.66)], 0.036, "paint", steps=14))
    p.append(tube([(-0.2, 1.066, 1.395), (0, 1.07, 1.42), (0.2, 1.066, 1.395)], 0.05, "trim", steps=14))
    p.append(lathe([(0, 0.05), (0.2, 0.05), (0.22, 0.035), (0.225, 0), (0, 0)], (0, 1.09, 0.8), "paint", 32, "Y"))
    p.append(box((0.98, 0.045, 0.2), (0, 1.1, 0.79), "paint", 0.08, 4))
    p.append(box((0.9, 0.05, 0.035), (0, 1.103, 0.79), "trim", 0.012, 2))
    # a brass rose in the middle, with holes
    p.append(cyl(0.13, 0.05, (0, 1.14, 0.8), "brass", axis="Y", steps=28))
    for k in range(7):
        a = k * pi / 3
        r = 0.075 if k < 6 else 0
        p.append(cyl(0.015, 0.02, (math.cos(a) * r, 1.166, 0.8 + math.sin(a) * r), "button", axis="Y", steps=10, bevel=0.003))
    return p + taillamps(0.62, 1.05, 0.52)


def husks():
    """Cobb: a cob for a nose and husk leaves pulled back like fins."""
    p = [lathe([(0, 0), (0.07, 0.01), (0.15, 0.12), (0.2, 0.28), (0.215, 0.46), (0.2, 0.62), (0, 0.66)], (0, -0.92, 0.47), "corn", 26, "Y")]
    for row in range(14):
        t = row / 13
        y = -0.88 + t * 0.6
        r = 0.09 + 0.135 * math.sin(min(1, t * 1.25) * pi / 2) - 0.012 * max(0, t - 0.8) * 5
        n = 9 if row < 2 else 15
        for k in range(n):
            a = 2 * pi * (k + 0.5 * (row % 2)) / n
            if math.sin(a) < -0.55:
                continue
            p.append(ball(0.034, (math.cos(a) * r, y, 0.47 + math.sin(a) * r), "corn", (1, 0.72, 1), 1))
    for s in (-1, 1):
        p += leaf([(s * 0.08, -0.62, 0.56), (s * 0.26, -0.42, 0.68), (s * 0.4, -0.1, 0.72), (s * 0.52, 0.2, 0.7)], 0.12, "trim", 0.25, 12, up=(s * 0.7, 0, 1))
        p += leaf([(s * 0.18, -0.74, 0.4), (s * 0.44, -0.44, 0.46), (s * 0.56, -0.02, 0.45), (s * 0.6, 0.4, 0.42)], 0.17, "paint", 0.2, 12, up=(s * 0.9, 0, 0.6))
        p += leaf([(s * 0.3, -0.5, 0.34), (s * 0.52, -0.2, 0.32), (s * 0.6, 0.1, 0.32), (s * 0.62, 0.42, 0.34)], 0.12, "trim", 0.2, 10, up=(s, 0, 0.3))
        # the fins: three sharp husks over the wheel, sweeping out behind
        p += leaf([(s * 0.66, 0.0, 0.52), (s * 0.7, 0.3, 0.84), (s * 0.74, 0.78, 0.96), (s * 0.92, 1.12, 1.46)], 0.2, "paint", 0.22, 16, blunt=0.85)
        p += leaf([(s * 0.84, 0.06, 0.46), (s * 0.92, 0.36, 0.72), (s * 0.97, 0.8, 0.76), (s * 1.2, 1.12, 1.08)], 0.15, "trim", 0.24, 14, blunt=0.85)
        p += leaf([(s * 0.52, 0.2, 0.6), (s * 0.56, 0.5, 0.88), (s * 0.57, 0.86, 1.04), (s * 0.62, 1.1, 1.5)], 0.12, "trim", 0.26, 14, blunt=0.85)
    # kernels across the tail, between two husks
    for row in range(3):
        for k in range(11):
            x = (k - 5) * 0.084 + (0.042 if row % 2 else 0) - 0.02
            p.append(ball(0.047, (x, 1.12, 0.7 + row * 0.082), "corn", (1, 0.75, 0.95), 1))
    p.append(box((1.0, 0.05, 0.3), (0, 1.09, 0.78), "paint", 0.03, 2))
    for s in (-1, 1):
        p += leaf([(s * 0.04, 1.14, 0.63), (s * 0.24, 1.18, 0.62), (s * 0.44, 1.18, 0.68), (s * 0.62, 1.16, 0.82)], 0.075, "trim", 0.2, 10, up=(0, 1, 0.1))
    return p + taillamps(0.6, 1.02, 0.54)


SHELLS = {"sack": tractor, "flowerpot": flowerbox, "pumpkin": gourds, "bucket": churns, "turnip": turnip, "beehive": bees, "wateringcan": wateringcan, "corncob": husks}


def shells():
    return [join(make(), f"shell_{name}") for name, make in SHELLS.items()]
