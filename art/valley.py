"""Hayburners: what stands in the valley and what the items look like.
blender -b --factory-startup -P art/valley.py -- <absolute path to game/assets/valley.glb>
Front is -Y here, +Z in the game."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from shed import *

clear()
pi = math.pi
rnd = random.Random(12)


def blades(x0, x1, r0, r1, count, twist, material="steel", rows=13):
    out = []
    for b in range(count):
        bm = bmesh.new()
        line = []
        for i in range(rows):
            t = i / (rows - 1)
            a = b * 2 * pi / count + t * twist
            line.append([bm.verts.new((x0 + (x1 - x0) * t, math.cos(a + o) * r, math.sin(a + o) * r)) for r, o in ((r0, 0), (r1, 0.12))])
        for a, c in zip(line, line[1:]):
            bm.faces.new((a[0], a[1], c[1], c[0]))
        mesh = bpy.data.meshes.new("blade")
        bm.to_mesh(mesh)
        bm.free()
        ob = bpy.data.objects.new("blade", mesh)
        bpy.context.collection.objects.link(ob)
        mesh.materials.append(mat(material))
        mod = ob.modifiers.new("solid", "SOLIDIFY")
        mod.thickness = 0.04
        bake_mods(ob)
        shade(ob)
        out.append(ob)
    return out


def gantry():
    """Start and finish: two hay-stacked towers and a beam with three lanterns under it."""
    p = []
    for s in (-1, 1):
        for dx, dy in ((-0.55, -0.55), (0.55, -0.55), (-0.55, 0.55), (0.55, 0.55)):
            p.append(box((0.2, 0.2, 6.6), (s * 10.2 + dx, dy, 3.3), "post", 0.03, 1))
        for z in (1.9, 3.7, 5.5):
            for d in (-0.55, 0.55):
                p.append(box((1.25, 0.09, 0.2), (s * 10.2, d, z), "post", 0.02, 1))
                p.append(box((0.09, 1.25, 0.2), (s * 10.2 + d, 0, z), "post", 0.02, 1))
            p.append(box((1.8, 0.07, 0.13), (s * 10.2, -0.6, z - 0.95), "post", 0.01, 1, rot=(0, 0.95 * s, 0)))
        for k, (x, y, z) in enumerate([(-0.6, -1.3, 0), (0.6, -1.35, 0), (0, -1.3, 0.62), (1.6, -0.6, 0), (-1.6, 0.4, 0), (1.55, 0.5, 0), (1.6, 0, 0.62)]):
            p.append(box((1.15, 0.72, 0.62), (s * 10.2 + x * s, y, z + 0.31), "straw", 0.06, 2, rot=(0, 0, rnd.uniform(-0.12, 0.12))))
            for o in (-0.3, 0.3):
                p.append(box((0.05, 0.735, 0.635), (s * 10.2 + x * s + o, y, z + 0.31), "twine", 0.01, 1))
        p.append(lathe([(0, 1.5), (0.1, 1.42), (1.15, 0.0), (1.1, -0.06), (0, 0.05)], (s * 10.2, 0, 6.6), "roofred", 4, rot=(0, 0, pi / 4), smooth=10))
        p.append(cyl(0.04, 1.6, (s * 10.2, 0, 8.6), "post"))
    p.append(box((19.4, 0.34, 0.4), (0, 0, 6.55), "post", 0.04, 2))
    p.append(box((19.4, 0.34, 0.3), (0, 0, 5.05), "post", 0.04, 2))
    # A chequered board, painted cream and red
    n = 26
    for i in range(n):
        for j in range(2):
            p.append(box((18.2 / n, 0.12, 0.56), ((i + 0.5) * 18.2 / n - 9.1, 0, 5.5 + j * 0.56), "cream" if (i + j) % 2 else "hood", 0.0, 1))
    return join(p, "gantry")


def startlamp():
    p = [cyl(0.36, 0.1, (0, 0, 0.36), "brass", steps=24), cyl(0.36, 0.1, (0, 0, -0.36), "brass", steps=24), cyl(0.05, 0.5, (0, 0, 0.6), "steel")]
    for k in range(6):
        a = k * pi / 3
        p.append(cyl(0.02, 0.7, (math.cos(a) * 0.33, math.sin(a) * 0.33, 0), "brass", steps=8))
    p.append(cyl(0.27, 0.62, (0, 0, 0), "startglow", steps=20))
    return join(p, "startlamp")


def windmill():
    p = [lathe([(2.6, 0), (2.5, 0.6), (1.55, 7.6), (1.6, 7.7), (1.75, 7.75), (1.7, 7.95), (0, 7.95)], (0, 0, 0), "limewash", 12, smooth=20)]
    p.append(lathe([(1.7, 7.9), (1.72, 8.3), (1.35, 9.2), (0.7, 9.75), (0, 9.9)], (0, 0, 0), "roofred", 12, smooth=20))
    p.append(lathe([(2.72, 0), (2.72, 0.5), (2.5, 0.62)], (0, 0, 0), "stone", 12, smooth=20))
    p.append(box((1.1, 0.3, 1.9), (0, -2.42, 0.95), "roofred", 0.05, 2))
    for z, y in ((3.6, -2.12), (5.7, -1.83)):
        p.append(box((0.62, 0.2, 0.8), (0, y, z), "windowpane", 0.03, 1))
        p.append(box((0.8, 0.12, 0.12), (0, y - 0.06, z - 0.46), "post", 0.02, 1))
    p.append(cyl(0.22, 1.2, (0, -2.0, 8.6), "post", axis="Y"))
    tower = join(p, "windmill")
    q = [cyl(0.34, 0.4, (0, 0, 0), "brass", axis="Y")]
    for k in range(4):
        a = k * pi / 2 + 0.2
        c, s = math.cos(a), math.sin(a)
        bar = box((6.2, 0.14, 0.18), (3.1, 0, 0), "post", 0.02, 1)
        parts = [bar]
        for m in range(9):
            parts.append(box((0.07, 0.07, 1.25), (1.4 + m * 0.58, -0.02, 0.62), "post", 0.01, 1))
        parts.append(box((4.8, 0.05, 0.07), (3.75, -0.02, 1.22), "post", 0.01, 1))
        parts.append(box((4.7, 0.025, 1.1), (3.75, 0.03, 0.62), "sailcloth", 0.0, 1))
        for o in parts:
            o.data.transform(Matrix.Rotation(-a, 4, "Y"))
        q += parts
    sails = join(q, "windmill_sails")
    return tower, sails


def barn():
    p = [box((9, 13, 4.6), (0, 0, 2.3), "barnred", 0.04, 1)]
    prof = [(-4.75, 4.4), (-3.6, 6.7), (0, 8.1), (3.6, 6.7), (4.75, 4.4)]
    bm = bmesh.new()
    a = [bm.verts.new((x, -6.5, z)) for x, z in prof]
    b = [bm.verts.new((x, 6.5, z)) for x, z in prof]
    bm.faces.new(a)
    bm.faces.new(list(reversed(b)))
    bm.faces.new((a[0], b[0], b[4], a[4]))
    for k in range(4):
        bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    from shed import _finish
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    p.append(_finish(bm, "gable", "barnred", smooth=5))
    for (x0, z0), (x1, z1) in zip(prof, prof[1:]):
        L = math.hypot(x1 - x0, z1 - z0) + 0.25
        p.append(box((L, 13.9, 0.16), ((x0 + x1) / 2, 0, (z0 + z1) / 2 + 0.1), "slate", 0.02, 1, rot=(0, -math.atan2(z1 - z0, x1 - x0), 0)))
    for y in (-6.56, 6.56):
        for x in (-1.45, 1.45):
            p.append(box((2.7, 0.1, 3.6), (x, y, 1.85), "cream", 0.02, 1))
            p.append(box((2.4, 0.13, 3.3), (x, y, 1.85), "barnred", 0.01, 1))
            for d in (0.93, -0.93):
                p.append(box((4.0, 0.15, 0.2), (x, y, 1.85), "cream", 0.01, 1, rot=(0, d, 0)))
        p.append(box((1.5, 0.12, 1.5), (0, y, 5.8), "cream", 0.02, 1))
        p.append(box((1.2, 0.14, 1.2), (0, y, 5.8), "windowpane", 0.01, 1))
    for s in (-1, 1):
        for k in range(4):
            p.append(box((0.1, 1.1, 1.0), (s * 4.53, -4.5 + k * 3, 2.7), "cream", 0.02, 1))
            p.append(box((0.13, 0.85, 0.75), (s * 4.53, -4.5 + k * 3, 2.7), "windowpane", 0.01, 1))
    for x in (-4.5, 4.5):
        for y in (-6.5, 6.5):
            p.append(box((0.3, 0.3, 4.6), (x, y, 2.3), "cream", 0.03, 1))
    return join(p, "barn")


def silo():
    p = [lathe([(2.0, 0), (2.0, 9.4), (1.9, 9.6), (1.5, 10.6), (0.8, 11.2), (0, 11.4)], (0, 0, 0), "tin", 24, smooth=35)]
    for k in range(9):
        p.append(lathe([(1.99, -0.07), (2.06, 0), (1.99, 0.07)], (0, 0, 0.6 + k), "tin", 24))
    return join(p, "silo")


def cottage():
    p = [box((7, 5, 3), (0, 0, 1.5), "limewash", 0.05, 1)]
    bm = bmesh.new()
    a = [bm.verts.new((x, y, z)) for x, y, z in ((-3.5, -2.5, 3), (-3.5, 2.5, 3), (-3.5, 0, 5.4))]
    b = [bm.verts.new((x, y, z)) for x, y, z in ((3.5, -2.5, 3), (3.5, 2.5, 3), (3.5, 0, 5.4))]
    bm.faces.new(a)
    bm.faces.new(b)
    bm.faces.new((a[0], b[0], b[2], a[2]))
    bm.faces.new((a[1], a[2], b[2], b[1]))
    bm.faces.new((a[0], a[1], b[1], b[0]))
    from shed import _finish
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    p.append(_finish(bm, "gable", "limewash", smooth=5))
    for s in (-1, 1):
        L = math.hypot(2.5, 2.4) + 0.5
        p.append(box((7.8, L, 0.3), (0, s * 1.42, 4.12), "thatch", 0.1, 2, rot=(-s * math.atan2(2.4, 2.5), 0, 0)))
    p.append(box((7.9, 0.6, 0.35), (0, 0, 5.4), "thatch", 0.12, 2))
    p.append(box((0.9, 0.9, 2.4), (2.4, 0.4, 5.6), "stone", 0.05, 1))
    p.append(box((1.0, 0.16, 2.0), (0, -2.52, 1.0), "roofred", 0.04, 1))
    for x in (-2.1, 2.1):
        p.append(box((1.2, 0.14, 1.1), (x, -2.5, 1.7), "cream", 0.03, 1))
        p.append(box((0.95, 0.18, 0.85), (x, -2.5, 1.7), "windowpane", 0.01, 1))
    return join(p, "cottage")


def hayrick():
    p = [lathe([(0, 0), (1.5, 0), (1.75, 0.8), (1.7, 1.6), (1.2, 2.6), (0.45, 3.4), (0, 3.7)], (0, 0, 0), "straw", 20)]
    for k in range(16):
        a = k * 0.4
        p.append(straw((math.cos(a) * 1.65, math.sin(a) * 1.65, 0.3 + 0.13 * k), (math.cos(a), math.sin(a), 0.2), 14, 0.4, 0.7, seed=k, thick=0.012))
    p.append(cyl(0.05, 1.0, (0, 0, 3.9), "post"))
    return join(p, "hayrick")


def roundbale():
    """The roller: lies across the kart, turns about X."""
    r = 1.0
    p = [lathe([(0, -0.62), (0.3, -0.64), (0.8, -0.66), (0.96, -0.6), (r, -0.5), (r, 0.5), (0.96, 0.6), (0.8, 0.66), (0.3, 0.64), (0, 0.62)], (0, 0, 0), "straw", 40, "X")]
    for s in (-1, 1):
        pts = []
        for k in range(34):
            a = k * 0.55
            q = 0.08 + k * 0.026
            pts.append((s * 0.655, math.cos(a) * q, math.sin(a) * q))
        p.append(tube(pts, 0.022, "twine", steps=6, sub=2))
    for x in (-0.36, 0, 0.36):
        p.append(lathe([(r - 0.005, x - 0.03), (r + 0.022, x), (r - 0.005, x + 0.03)], (0, 0, 0), "netting", 40, "X"))
    for k in range(20):
        a = k * 0.62
        p.append(straw((rnd.uniform(-0.55, 0.55), math.cos(a) * 0.98, math.sin(a) * 0.98), (0.1, math.cos(a + 0.9), math.sin(a + 0.9)), 10, 0.22, 0.6, seed=k + 60, thick=0.01))
    return join(p, "roller")


def bramble():
    """A thicket of thorny arcs, dark leaves and berries, about 2.3 m across."""
    p = []
    for k in range(17):
        a = k * 2.4
        r0 = 0.25 + 0.75 * rnd.random()
        r1 = 0.5 + 1.75 * rnd.random()
        b = a + rnd.uniform(0.8, 2.2)
        h = rnd.uniform(1.1, 2.1)
        pts = [(math.cos(a) * r0, math.sin(a) * r0, -0.1), (math.cos(a) * (r0 + 0.4), math.sin(a) * (r0 + 0.4), h * 0.75), (math.cos((a + b) / 2) * (r0 + r1) / 2, math.sin((a + b) / 2) * (r0 + r1) / 2, h), (math.cos(b) * r1, math.sin(b) * r1, h * 0.55), (math.cos(b) * (r1 + 0.35), math.sin(b) * (r1 + 0.35), 0.0)]
        p.append(tube(pts, 0.06, "vine", steps=7, radii=[0.1, 0.085, 0.07, 0.05, 0.03], sub=5))
        for q in range(9):
            t = 0.15 + q * 0.085
            i = min(3, int(t * 4))
            f = t * 4 - i
            c = [pts[i][m] + (pts[i + 1][m] - pts[i][m]) * f for m in range(3)]
            w = (rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(0, 1))
            p.append(lathe([(0.034, 0), (0, 0.19)], c, "thorn", 5, rot=(rnd.uniform(-1.4, 1.4), rnd.uniform(-1.4, 1.4), 0), smooth=10))
            if q % 2 == 0:
                u = 0.2 + rnd.random() * 0.12
                g = rnd.uniform(0, 6.28)
                p.append(sheet([c, (c[0] + math.cos(g + 0.5) * u, c[1] + math.sin(g + 0.5) * u, c[2] + 0.08), (c[0] + math.cos(g) * u * 1.7, c[1] + math.sin(g) * u * 1.7, c[2] - 0.02), (c[0] + math.cos(g - 0.5) * u, c[1] + math.sin(g - 0.5) * u, c[2] + 0.08)], "brambleleaf", 0.012))
            if q % 3 == 1:
                p.append(ball(0.075, (c[0] + w[0] * 0.08, c[1] + w[1] * 0.08, c[2] - 0.07), "berry", sub=2))
    return join(p, "bramble")


def seed():
    """A ripe blackberry caught in its own thorny runner."""
    p = [ball(0.17, (0, 0, 0), "berry", (1, 1, 1.2), 2)]
    for k in range(38):
        z = 1 - 2 * (k + 0.5) / 38
        a = k * 2.39996
        r = math.sqrt(1 - z * z)
        p.append(ball(0.062, (math.cos(a) * r * 0.19, math.sin(a) * r * 0.19, z * 0.235), "berry", sub=2))
    for k in range(6):
        a = k * pi / 3
        out = lambda far, high, side=0.0: (math.cos(a) * far - math.sin(a) * side, math.sin(a) * far + math.cos(a) * side, high)
        p.append(sheet([out(0.02, 0.27), out(0.12, 0.28, -0.05), out(0.25, 0.2), out(0.12, 0.28, 0.05)], "leaf", 0.012))
    p.append(tube([(0, 0, 0.24), (0.02, 0, 0.33), (0.07, 0, 0.4)], 0.024, "leaf", steps=7, sub=3))
    ring = lambda t: Vector((math.cos(t) * (0.385 + 0.03 * math.sin(3 * t)), math.sin(t) * (0.385 + 0.03 * math.sin(3 * t)), 0.13 * math.sin(2 * t + 0.6)))
    p.append(tube([ring(k * pi / 6) for k in range(12)], 0.036, "vine", steps=8, closed=True, sub=4))
    for k in range(16):
        t = k * pi / 8 + 0.1
        at = ring(t)
        way = Vector((math.cos(t + 0.35), math.sin(t + 0.35), 0.75 * (1 if k % 2 else -1))).normalized()
        thorn = lathe([(0.03, 0.02), (0, 0.15)], (0, 0, 0), "thorn", 6, smooth=10)
        thorn.data.transform(Matrix.Translation(at) @ way.to_track_quat("Z", "Y").to_matrix().to_4x4())
        p.append(thorn)
    for t in (0.7, 2.9, 5.0):
        c = ring(t)
        w = Vector((math.cos(t), math.sin(t), 0.25))
        q = Vector((-math.sin(t), math.cos(t), 0.1))
        p.append(sheet([c, c + w * 0.1 + q * 0.075, c + w * 0.27, c + w * 0.1 - q * 0.075], "brambleleaf", 0.014))
    return join(p, "seed")


def bee():
    p = [ball(0.13, (0, 0.03, 0), "beeyellow", (0.9, 1.35, 0.9), 2)]
    for y in (-0.03, 0.08):
        p.append(lathe([(0.112, -0.022), (0.124, 0), (0.112, 0.022)], (0, y, 0), "button", 16, "Y"))
    p.append(ball(0.085, (0, -0.17, 0.02), "button", sub=2))
    for s in (-1, 1):
        p.append(ball(0.12, (s * 0.13, 0.03, 0.12), "wing", (1.0, 0.6, 0.12), 2, rot=(0, -s * 0.5, s * 0.3)))
    return join(p, "bee")


def jar():
    p = [lathe([(0, 0), (0.24, 0), (0.27, 0.04), (0.27, 0.42), (0.2, 0.5), (0.2, 0.55)], (0, 0, -0.3), "jarglass", 24), lathe([(0, 0.62), (0.23, 0.62), (0.235, 0.52), (0.2, 0.52)], (0, 0, -0.3), "hazard", 24)]
    p.append(lathe([(0, 0.02), (0.24, 0.02), (0.25, 0.24), (0, 0.24)], (0, 0, -0.3), "honey", 24))
    return join(p, "jar")


def cloud():
    p = []
    for x, y, z, r in ((0, 0, 0, 1.25), (-1.35, 0.1, -0.15, 0.95), (1.4, -0.1, -0.1, 1.0), (-0.6, -0.75, -0.2, 0.85), (0.75, 0.8, -0.2, 0.9), (0.5, -0.7, 0.35, 0.8), (-0.6, 0.6, 0.4, 0.85), (2.2, 0.1, -0.35, 0.6), (-2.15, 0, -0.35, 0.6)):
        p.append(ball(r, (x, y, z), "raincloud", (1, 1, 0.8), 3))
    return join(p, "cloud")


def hoop():
    """What a pickup hangs in: a withy ring on a stake."""
    r = 0.78
    p = [tube([(math.cos(a) * r, 0, 1.25 + math.sin(a) * r) for a in (2 * pi * k / 20 for k in range(20))], 0.062, "ribbon", steps=10, closed=True, sub=3)]
    for k in range(20):
        a = 2 * pi * k / 20
        p.append(tube([(math.cos(a + o) * (r + 0.066 * math.cos(o * 34)), 0.066 * math.sin(o * 34), 1.25 + math.sin(a + o) * (r + 0.066 * math.cos(o * 34))) for o in (-0.07, -0.035, 0, 0.035, 0.07)], 0.014, "cream", steps=5, sub=2))
    p.append(cyl(0.05, 0.52, (0, 0, 0.22), "post"))
    for s in (-1, 1):
        p.append(sheet([(0, 0.06, 0.47), (s * 0.24, 0.09, 0.6), (s * 0.3, 0.09, 0.46)], "ribbon"))
        p.append(sheet([(0, 0.07, 0.47), (s * 0.06, 0.1, 0.16), (s * 0.17, 0.1, 0.2)], "ribbon"))
    return join(p, "hoop")


def sheep():
    p = []
    for k in range(34):
        z = 1 - 2 * (k + 0.5) / 34
        a = k * 2.4
        r = math.sqrt(1 - z * z)
        p.append(ball(0.2, (math.cos(a) * r * 0.36, math.sin(a) * r * 0.58, 0.72 + z * 0.33), "wool", sub=2, wobble=0.06, seed=k))
    p.append(ball(0.42, (0, 0, 0.72), "wool", (0.95, 1.4, 0.85), 3))
    for s in (-1, 1):
        for y in (-0.36, 0.36):
            p.append(cyl(0.06, 0.5, (s * 0.2, y, 0.24), "sheepface", steps=10, radius2=0.07))
        p.append(ball(0.1, (s * 0.2, -0.78, 0.99), "sheepface", (1.4, 0.5, 0.6), 2, rot=(0, s * 0.4, 0)))
        p.append(ball(0.035, (s * 0.085, -0.98, 0.98), "cream", sub=2))
        p.append(ball(0.018, (s * 0.092, -1.01, 0.98), "button", sub=1))
    p.append(ball(0.17, (0, -0.84, 0.92), "sheepface", (0.85, 1.25, 1.05), 3))
    for k in range(6):
        p.append(ball(0.09, (math.cos(k) * 0.08, -0.72 + math.sin(k) * 0.07, 1.1), "wool", sub=2))
    return join(p, "sheep")


def combine():
    p = []
    p.append(box((2.7, 4.4, 1.5), (0, 0.5, 1.95), "hood", 0.18, 3))
    p.append(box((2.5, 2.4, 1.0), (0, 1.2, 3.1), "hood", 0.16, 3, taper=(0.92, 0.92)))
    p.append(box((2.76, 3.2, 0.24), (0, 0.6, 1.9), "cream", 0.03, 1))
    p.append(box((1.6, 1.3, 1.5), (0, -1.05, 3.35), "windowpane", 0.08, 2))
    p.append(box((1.85, 1.6, 0.16), (0, -1.05, 4.18), "cream", 0.06, 2))
    for x in (-0.78, 0.78):
        for y in (-1.68, -0.42):
            p.append(box((0.1, 0.1, 1.5), (x, y, 3.35), "hood", 0.02, 1))
    for s in (-1, 1):
        for r, w, x, y in ((1.05, 0.7, 1.5, -0.9), (0.62, 0.45, 1.25, 2.1)):
            p.append(lathe([(0, -w / 2), (r * 0.6, -w / 2), (r * 0.62, -w * 0.4), (r * 0.72, -w * 0.52), (r * 0.93, -w * 0.48), (r, -w * 0.3), (r, w * 0.3), (r * 0.93, w * 0.48), (r * 0.72, w * 0.52), (r * 0.62, w * 0.4), (r * 0.6, w / 2), (0, w / 2)], (s * x, y, r), "rubber", 32, "X"))
            p.append(lathe([(0, -w * 0.52), (r * 0.6, -w * 0.52), (r * 0.6, w * 0.52), (0, w * 0.52)], (s * x, y, r), "cream", 24, "X"))
            for k in range(18):
                a = k * 2 * pi / 18
                p.append(box((w * 0.9, r * 0.12, 0.08), (s * x, y + math.cos(a) * r, r + math.sin(a) * r), "rubber", 0.01, 1, rot=(a - pi / 2, 0, 0.35 * s)))
        p.append(cyl(0.16, 0.2, (s * 0.9, -1.72, 2.3), "lamp", axis="Y"))
        # crop dividers
        p.append(box((0.12, 1.5, 0.9), (s * 3.0, -3.2, 0.6), "hood", 0.05, 2, taper=(1, 0.6)))
    p.append(cyl(0.13, 1.3, (0.8, 1.6, 4.1), "steel"))
    p.append(tube([(1.3, 0.9, 3.0), (1.9, 0.6, 3.9), (3.1, 0.4, 4.2), (3.7, 0.4, 3.9)], 0.2, "cream", steps=14))
    p.append(box((6.0, 0.9, 0.75), (0, -2.75, 0.62), "hood", 0.08, 2))
    p.append(box((6.0, 0.5, 0.1), (0, -3.4, 0.2), "steel", 0.02, 1))
    p.append(box((1.3, 1.4, 0.8), (0, -1.9, 1.1), "hood", 0.06, 2, rot=(0.35, 0, 0)))
    body = join(p, "combine")
    q = [cyl(0.07, 5.7, (0, 0, 0), "steel", axis="X")]
    for k in range(6):
        a = k * pi / 3
        q.append(box((5.7, 0.05, 0.16), (0, math.cos(a) * 0.72, math.sin(a) * 0.72), "hazard", 0.01, 1, rot=(a, 0, 0)))
        for x in (-2.75, -0.92, 0.92, 2.75):
            q.append(box((0.05, 0.05, 0.74), (x, math.cos(a) * 0.36, math.sin(a) * 0.36), "steel", 0.01, 1, rot=(a - pi / 2, 0, 0)))
        for m in range(19):
            q.append(box((0.025, 0.025, 0.2), (-2.7 + m * 0.3, math.cos(a) * 0.76, math.sin(a) * 0.76 - 0.08), "steel", 0.0, 1))
    return body, join(q, "combine_reel")


def crowbird():
    p = [ball(0.16, (0, 0, 0.24), "crow", (0.85, 1.35, 0.9), 2, rot=(0.35, 0, 0)), ball(0.1, (0, -0.17, 0.42), "crow", sub=2)]
    p.append(lathe([(0.045, 0), (0.02, 0.1), (0, 0.17)], (0, -0.24, 0.41), "beak", 8, rot=(pi / 2 + 0.15, 0, 0)))
    p.append(sheet([(-0.06, 0.16, 0.24), (0.06, 0.16, 0.24), (0.09, 0.42, 0.13), (-0.09, 0.42, 0.13)], "crow", 0.02))
    for s in (-1, 1):
        p.append(ball(0.13, (s * 0.11, 0.05, 0.25), "crow", (0.35, 1.5, 0.75), 2, rot=(0.45, 0, 0)))
        p.append(ball(0.018, (s * 0.055, -0.245, 0.45), "cream", sub=1))
        p.append(cyl(0.012, 0.14, (s * 0.05, 0.0, 0.07), "beak", steps=6))
    return join(p, "crowbird")


def arrowboard():
    p = []
    for x in (-0.85, 0.85):
        p.append(box((0.13, 0.13, 1.9), (x, 0.08, 0.95), "post", 0.02, 1))
    p.append(box((2.5, 0.09, 0.95), (0, 0, 1.45), "cream", 0.03, 1))
    for k in range(3):
        x = -0.75 + k * 0.68
        bm = bmesh.new()
        pts = [(x - 0.16, 1.08), (x + 0.12, 1.08), (x + 0.42, 1.45), (x + 0.12, 1.82), (x - 0.16, 1.82), (x + 0.14, 1.45)]
        vs = [bm.verts.new((a, -0.055, b)) for a, b in pts]
        bm.faces.new((vs[0], vs[1], vs[2], vs[5]))
        bm.faces.new((vs[5], vs[2], vs[3], vs[4]))
        from shed import _finish
        ob = _finish(bm, "chev", "hood")
        mod = ob.modifiers.new("solid", "SOLIDIFY")
        mod.thickness = 0.02
        bake_mods(ob)
        p.append(ob)
    return join(p, "arrowboard")


def trunk():
    p = [tube([(0, 0, -0.3), (0.05, 0.03, 1.2), (-0.05, 0.05, 2.6), (0.03, 0, 4.0)], 0.2, "bark", steps=9, radii=[0.38, 0.25, 0.2, 0.1])]
    for k in range(5):
        a = k * 1.35
        p.append(tube([(0, 0, 2.0 + k * 0.25), (math.cos(a) * 0.6, math.sin(a) * 0.6, 2.8 + k * 0.25), (math.cos(a) * 1.2, math.sin(a) * 1.2, 3.3 + k * 0.25)], 0.08, "bark", steps=6, radii=[0.11, 0.08, 0.04]))
    return join(p, "trunk")


def sprinkler():
    p = []
    for k in range(3):
        a = k * 2 * pi / 3
        p.append(tube([(0, 0, 1.5), (math.cos(a) * 0.65, math.sin(a) * 0.65, 0)], 0.05, "brass", steps=8, sub=2))
    p.append(cyl(0.2, 0.36, (0, 0, 1.55), "brass"))
    p.append(cyl(0.3, 0.06, (0, 0, 1.76), "steel"))
    base = join(p, "sprinkler")
    q = [cyl(0.16, 0.24, (0, 0, 0), "brass"), tube([(0, 0, 0.05), (0, -0.4, 0.2), (0, -0.95, 0.5)], 0.08, "brass", steps=12, radii=[0.12, 0.09, 0.06])]
    return base, join(q, "sprinkler_head")


def lanternpost():
    p = [tube([(0, 0, -0.2), (0, 0, 2.6), (0.12, 0, 3.15), (0.6, 0, 3.35), (0.95, 0, 3.2)], 0.07, "post", steps=8)]
    p.append(cyl(0.02, 0.3, (0.95, 0, 3.05), "steel", steps=6))
    p.append(lathe([(0.02, 0.5), (0.3, 0.32), (0.28, 0.3)], (0.95, 0, 2.5), "roofred", 8, smooth=10))
    p.append(cyl(0.2, 0.42, (0.95, 0, 2.6), "lanternglow", steps=14))
    p.append(cyl(0.25, 0.05, (0.95, 0, 2.36), "post", steps=12))
    return join(p, "lanternpost")


def reedlily():
    p = [lathe([(0, 0), (0.5, 0.02), (0.55, 0.06)], (0, 0, 0), "lilypad", 18)]
    for ring, (n, r, t, h) in enumerate(((8, 0.32, 0.5, 0.16), (6, 0.2, 0.9, 0.22))):
        for k in range(n):
            a = 2 * pi * k / n + ring * 0.4
            p.append(ball(0.13, (math.cos(a) * r * 0.6, math.sin(a) * r * 0.6, h), "lilypetal", (1.5, 0.55, 0.22), 1, rot=(0, -t, a)))
    p.append(ball(0.07, (0, 0, 0.2), "lanternglow", sub=2))
    return join(p, "lily")


made = [gantry(), startlamp(), *windmill(), barn(), silo(), cottage(), hayrick(), roundbale(), bramble(), seed(), bee(), jar(), cloud(), hoop(), sheep(), *combine(), crowbird(), arrowboard(), trunk(), *sprinkler(), lanternpost(), reedlily()]
REACH = {"gantry": 1.6, "windmill": 2.0, "windmill_sails": 0.5, "barn": 2.5, "cottage": 1.6, "silo": 1.0, "combine": 1.2, "hayrick": 1.0, "bramble": 0.7}
for ob in made:
    soot([ob], reach=REACH.get(ob.name, 0.3), rays=26, floor=0.0 if ob.name in ("gantry", "windmill", "barn", "cottage", "silo", "combine", "hayrick", "sheep", "bramble") else None)
export(sys.argv[sys.argv.index("--") + 1])
print("faces", {o.name: len(o.data.polygons) for o in made})
