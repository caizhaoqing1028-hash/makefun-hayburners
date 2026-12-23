"""Hayburners: the chassis, its reel, rack and bales, the eight coachworks and the eight scarecrow heads.
blender -b --factory-startup -P art/karts.py -- <absolute path to game/assets/karts.glb>
The kart faces -Y here, which is +Z in the game."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Vector
from kart_shells import shells
from shed import *

clear()
pi = math.pi


def drum(x, half, y, z, r, a0, a1, material, thick=0.03, steps=12):
    """Part of a drum skin lying across the kart."""
    bm = bmesh.new()
    rows = []
    for k in range(steps + 1):
        a = a0 + (a1 - a0) * k / steps
        rows.append([bm.verts.new((x + sx * half, y + math.cos(a) * r, z + math.sin(a) * r)) for sx in (-1, -0.5, 0, 0.5, 1)])
    for a, b in zip(rows, rows[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    mesh = bpy.data.meshes.new("drum")
    bm.to_mesh(mesh)
    bm.free()
    ob = bpy.data.objects.new("drum", mesh)
    bpy.context.collection.objects.link(ob)
    mesh.materials.append(mat(material))
    mod = ob.modifiers.new("solid", "SOLIDIFY")
    mod.thickness = thick
    mod.offset = 1
    bake_mods(ob)
    shade(ob)
    return ob


def body():
    p = []
    # Tub: a tin boat with a turned-up nose. The coachwork is bolted over it.
    p.append(box((0.74, 1.34, 0.2), (0, 0.04, 0.3), "paint", 0.05, 3))
    p.append(box((0.42, 0.5, 0.16), (0, -0.5, 0.38), "paint", 0.05, 3))
    for s in (-1, 1):
        # lamps on short stalks, clear of any bonnet
        p.append(tube([(s * 0.24, -0.6, 0.36), (s * 0.36, -0.72, 0.42), (s * 0.38, -0.78, 0.5)], 0.022, "steel", steps=8))
        p.append(lathe([(0, 0), (0.05, 0.0), (0.09, 0.05), (0.098, 0.12), (0.104, 0.125), (0.104, 0.15), (0.09, 0.15), (0.085, 0.12), (0, 0.12)], (s * 0.38, -0.72, 0.54), "brass", 22, "Y", (0, 0, pi)))
        p.append(ball(0.082, (s * 0.38, -0.845, 0.54), "lamp", (1, 0.45, 1), 2))
        # axle stubs and front arms
        p.append(tube([(s * 0.28, -0.46, 0.28), (s * 0.56, -0.5, 0.27)], 0.035, "steel"))
        p.append(tube([(s * 0.28, 0.52, 0.33), (s * 0.6, 0.54, 0.33)], 0.045, "steel"))
        # reel arms
        p.append(tube([(s * 0.26, -0.62, 0.34), (s * 0.5, -0.86, 0.4), (s * 0.79, -1.0, 0.36)], 0.034, "steel"))
        # burner chimneys: bell-mouthed brass pipes at the back
        p.append(tube([(s * 0.3, 0.3, 0.4), (s * 0.39, 0.55, 0.5), (s * 0.4, 0.82, 0.56), (s * 0.41, 1.02, 0.62)], 0.06, "brass", steps=16, radii=[0.05, 0.06, 0.066, 0.075]))
        p.append(lathe([(0.075, 0), (0.09, 0.05), (0.125, 0.09), (0.118, 0.1), (0.08, 0.05), (0.066, -0.02)], (s * 0.41, 1.0, 0.614), "brass", 20, "Y", (0.2, 0, 0)))
    # seat
    p.append(box((0.46, 0.12, 0.5), (0, 0.42, 0.62), "leather", 0.05, 3, rot=(-0.18, 0, 0)))
    p.append(box((0.46, 0.42, 0.1), (0, 0.2, 0.44), "leather", 0.04, 3))
    # engine: a little finned cylinder beside the seat back, and a rope pulley
    p.append(cyl(0.12, 0.2, (0, 0.62, 0.5), "steel"))
    for k in range(4):
        p.append(cyl(0.15, 0.018, (0, 0.62, 0.44 + k * 0.045), "steel", bevel=0.004))
    # rack: slatted wooden bed over the back axle with two iron uprights
    for k in range(5):
        p.append(box((0.98, 0.1, 0.03), (0, 0.58 + k * 0.125, 0.7), "wood", 0.008, 1))
    for s in (-1, 1):
        p.append(box((0.05, 0.62, 0.05), (s * 0.4, 0.83, 0.66), "wood", 0.01, 1))
        p.append(tube([(s * 0.47, 1.09, 0.66), (s * 0.48, 1.12, 0.86), (s * 0.44, 1.12, 0.96), (0, 1.12, 0.985)], 0.018, "steel", steps=8))
    p.append(box((0.5, 0.05, 0.14), (0, 1.02, 0.42), "paint", 0.02, 2))
    # reel hood: a painted quarter drum over the blades
    p.append(drum(0, 0.78, -1.06, 0.29, 0.31, 0.15, 1.95, "paint"))
    p.append(drum(0, 0.1, -1.06, 0.29, 0.317, 0.15, 1.95, "trim"))
    for s in (-1, 1):
        p.append(cyl(0.335, 0.045, (s * 0.8, -1.06, 0.29), "trim", axis="X", steps=32))
        p.append(cyl(0.09, 0.09, (s * 0.82, -1.06, 0.29), "brass", axis="X", steps=20))
    return join(p, "body")


def reel():
    p = [cyl(0.035, 1.52, (0, 0, 0), "steel", axis="X")]
    for k in range(3):
        p.append(cyl(0.15, 0.02, ((k - 1) * 0.7, 0, 0), "steel", axis="X"))
    for b in range(6):
        bm = bmesh.new()
        rows = []
        for i in range(15):
            t = i / 14
            a = b * pi / 3 + t * 1.25
            x = -0.74 + 1.48 * t
            rows.append([bm.verts.new((x, math.cos(a + o) * r, math.sin(a + o) * r)) for r, o in ((0.15, 0), (0.262, 0.12))])
        for a, c in zip(rows, rows[1:]):
            bm.faces.new((a[0], a[1], c[1], c[0]))
        mesh = bpy.data.meshes.new("blade")
        bm.to_mesh(mesh)
        bm.free()
        ob = bpy.data.objects.new("blade", mesh)
        bpy.context.collection.objects.link(ob)
        mesh.materials.append(mat("steel"))
        mod = ob.modifiers.new("solid", "SOLIDIFY")
        mod.thickness = 0.02
        bake_mods(ob)
        shade(ob)
        p.append(ob)
    return join(p, "reel")


def wheel(name, r, w):
    p = [lathe([(r * 0.62, -w * 0.4), (r * 0.8, -w * 0.5), (r * 0.94, -w * 0.46), (r, -w * 0.3), (r, w * 0.3), (r * 0.94, w * 0.46), (r * 0.8, w * 0.5), (r * 0.62, w * 0.4)], (0, 0, 0), "rubber", 36, "X")]
    knobs = 16
    for k in range(knobs):
        a = 2 * pi * k / knobs
        for s in (-1, 1):
            aa = a + (pi / knobs if s > 0 else 0)
            p.append(box((w * 0.42, r * 0.17, 0.035), (s * w * 0.23, math.cos(aa) * r, math.sin(aa) * r), "rubber", 0.008, 1, rot=(aa - pi / 2, 0, 0)))
    p.append(lathe([(0, -w * 0.3), (r * 0.6, -w * 0.3), (r * 0.64, -w * 0.38), (r * 0.64, w * 0.38), (r * 0.6, w * 0.3), (0, w * 0.3)], (0, 0, 0), "trim", 28, "X"))
    for s in (-1, 1):
        p.append(lathe([(0, 0.05), (r * 0.16, 0.045), (r * 0.22, 0)], (s * w * 0.31, 0, 0), "brass", 16, "X" if s > 0 else "X", (0, 0, 0 if s > 0 else pi)))
        for k in range(5):
            a = 2 * pi * k / 5
            p.append(cyl(r * 0.05, 0.03, (s * w * 0.31, math.cos(a) * r * 0.42, math.sin(a) * r * 0.42), "steel", axis="X", steps=8, bevel=0.004))
    return join(p, name)


def steering():
    p = [tube([(math.cos(a) * 0.17, math.sin(a) * 0.17, 0) for a in (2 * pi * k / 12 for k in range(12))], 0.02, "leather", closed=True, sub=3, steps=10)]
    for k in range(3):
        a = 2 * pi * k / 3 + pi / 2
        p.append(tube([(0, 0, -0.01), (math.cos(a) * 0.16, math.sin(a) * 0.16, 0)], 0.013, "steel", steps=6, sub=2))
    p.append(cyl(0.04, 0.04, (0, 0, 0), "brass", steps=16))
    p.append(cyl(0.02, 0.34, (0, 0, -0.18), "steel", steps=10))
    return join(p, "steering")


def bale():
    p = [box((0.46, 0.3, 0.26), (0, 0, 0.13), "straw", 0.035, 2)]
    for s in (-0.12, 0.12):
        p.append(box((0.028, 0.312, 0.272), (s, 0, 0.13), "twine", 0.006, 1))
    for k, (x, y, z, w) in enumerate([(0.23, 0.05, 0.2, (1, 0.2, 0.4)), (-0.23, -0.04, 0.1, (-1, 0, 0.3)), (0.08, 0.15, 0.24, (0.2, 1, 0.7)), (-0.1, -0.15, 0.2, (-0.2, -1, 0.6)), (0, 0, 0.26, (0.1, 0.1, 1))]):
        p.append(straw((x, y, z), w, 12, 0.1, 0.7, seed=k + 4, thick=0.006))
    return join(p, "bale")


def torso():
    p = []
    p.append(lathe([(0, 0), (0.17, 0.0), (0.215, 0.07), (0.21, 0.2), (0.225, 0.32), (0.2, 0.42), (0.12, 0.47), (0.0, 0.48)], (0, 0.16, 0.48), "cloth", 24))
    # crossed braces and a rope belt
    p.append(tube([(math.cos(a) * 0.222, 0.16 + math.sin(a) * 0.222, 0.565) for a in (2 * pi * k / 10 for k in range(10))], 0.016, "twine", closed=True, sub=3, steps=6))
    for s in (-1, 1):
        # stuffed arms to the wheel, straw bursting out of the cuffs
        p.append(tube([(s * 0.19, 0.16, 0.86), (s * 0.34, 0.05, 0.74), (s * 0.29, -0.12, 0.7), (s * 0.17, -0.2, 0.755)], 0.07, "cloth", steps=14, radii=[0.075, 0.078, 0.068, 0.058]))
        p.append(tube([(s * 0.185, -0.185, 0.75), (s * 0.165, -0.215, 0.76)], 0.05, "straw", steps=12, radii=[0.05, 0.04]))
        p.append(straw((s * 0.18, -0.2, 0.755), (-s * 0.2, -0.7, 0.4), 16, 0.12, 0.7, seed=8 + s, thick=0.007))
        # legs
        p.append(tube([(s * 0.1, 0.12, 0.5), (s * 0.17, -0.16, 0.57), (s * 0.15, -0.38, 0.46)], 0.075, "denim", steps=14, radii=[0.085, 0.08, 0.065]))
        p.append(box((0.04, 0.05, 0.36), (s * 0.1, 0.345, 0.76), "leather", 0.01, 1, rot=(-0.1, 0, 0)))
        p.append(box((0.04, 0.03, 0.34), (s * 0.1, -0.045, 0.76), "leather", 0.01, 1, rot=(0.12, 0, 0)))
    p.append(straw((0, 0.16, 0.95), (0, 0, 1), 46, 0.13, 0.95, seed=2, thick=0.009))
    p.append(lathe([(0.13, 0.0), (0.155, 0.03), (0.13, 0.06)], (0, 0.16, 0.93), "scarf", 20))
    p.append(sheet([(0.03, 0.29, 0.95), (0.13, 0.34, 0.93), (0.17, 0.62, 0.86), (0.02, 0.6, 0.88)], "scarf"))
    p.append(sheet([(-0.03, 0.3, 0.95), (-0.12, 0.33, 0.94), (-0.1, 0.56, 0.95), (0.0, 0.54, 0.98)], "scarf"))
    return join(p, "torso")


def face(y, z, w=0.09, size=0.035, smile=True, tilt=0.0):
    """Button eyes with a glint in them and a stitched smile on the front (-Y)."""
    p = []
    for s in (-1, 1):
        p.append(cyl(size, 0.02, (s * w, y, z), "button", axis="Y", steps=16, bevel=0.006))
        p.append(ball(size * 0.3, (s * w + size * 0.32, y - 0.011, z + size * 0.36), "petal", (1, 0.4, 1), 1))
    if smile:
        pts = [(math.sin(a) * 0.115, y + 0.036 * abs(math.sin(a)) ** 3 - 0.004, z - 0.03 - math.cos(a) * 0.09) for a in (-1.4, -1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05, 1.4)]
        p.append(tube(pts, 0.011, "button", steps=6))
        for q in pts[1:-1:3]:
            p.append(box((0.01, 0.014, 0.034), q, "button", 0.002, 1))
    return p


def hat(z, r=0.37, band="barnred", back=0.0, push=0.12):
    """A straw hat, pushed back off the forehead so the face shows from above, with a crow's feather in the band."""
    at, rot = (0, back, z), (-push, 0.05, 0)
    p = [lathe([(0.0, 0.2), (0.08, 0.215), (0.15, 0.222), (0.186, 0.195), (0.2, 0.1), (0.209, 0.022), (0.226, 0.014), (r * 0.82, 0.006), (r * 0.985, 0.05), (r, 0.032), (r * 0.82, -0.014), (0.208, -0.004)], at, "straw", 34, rot=rot),
         lathe([(0.206, 0.02), (0.219, 0.03), (0.212, 0.09), (0.199, 0.092)], at, band, 34, rot=rot)]
    turn = Matrix.Translation(Vector(at)) @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
    for k in range(13):
        a = k * 2.4 + 0.3
        out = Vector((math.cos(a), math.sin(a), 0.12))
        p.append(straw(turn @ (Vector((out.x, out.y, 0)) * r * 0.97 + Vector((0, 0, 0.035))), turn.to_3x3() @ out, 3, 0.085, 0.5, seed=60 + k, thick=0.006))
    # the feather: a quill and two rows of barbs, leaning back
    quill = [Vector((0.2, 0.05, 0.05)), Vector((0.225, 0.1, 0.2)), Vector((0.225, 0.19, 0.34)), Vector((0.2, 0.3, 0.43))]
    p.append(tube([turn @ q for q in quill], 0.007, "cream", 5, sub=4))
    for side in (-1, 1):
        for a, b, wide in ((0, 1, 0.03), (1, 2, 0.05), (2, 3, 0.036)):
            q, w = quill[a], quill[b]
            off = Vector((0.45 * side, 0.75 * side, -0.35 * side)) * wide
            p.append(sheet([turn @ q, turn @ (q + off * (1 if a else 0.5)), turn @ (w + off * (0.15 if b == 3 else 1)), turn @ w], "crow", 0.008, 0.002))
    return p


def heads():
    out = []
    # Burl: a stuffed sack under a straw hat
    p = [lathe([(0, -0.02), (0.07, -0.02), (0.075, 0.03), (0.17, 0.09), (0.195, 0.2), (0.175, 0.31), (0.1, 0.37), (0, 0.38)], (0, 0, 0), "sack", 26)]
    p += hat(0.3, back=0.025, push=0.34) + face(-0.187, 0.215, 0.085, 0.045)
    p += [ball(0.04, (s * 0.137, -0.135, 0.15), "blush", (1, 0.4, 0.85), 2) for s in (-1, 1)]
    p.append(tube([(math.cos(a) * 0.078, math.sin(a) * 0.078, 0.02) for a in (2 * pi * k / 8 for k in range(8))], 0.014, "twine", closed=True, sub=3, steps=6))
    for k in range(9):
        a = 0.35 + k * 0.31
        p.append(straw((math.cos(a) * 0.17, math.sin(a) * 0.17, 0.3), (math.cos(a), math.sin(a), -0.7), 9, 0.15, 0.4, seed=k, thick=0.007))
    out.append(join(p, "head_sack"))
    # Potts: a clay pot with a small garden in it
    p = [lathe([(0, 0), (0.13, 0), (0.185, 0.25), (0.215, 0.25), (0.225, 0.27), (0.225, 0.34), (0.205, 0.345), (0.19, 0.3), (0, 0.3)], (0, 0, 0), "clay", 30)]
    p += face(-0.158, 0.17, 0.075, 0.032)
    for k in range(7):
        a = k * 0.9
        r = 0.1 if k else 0
        top = (math.cos(a) * r * 1.7, math.sin(a) * r * 1.7, 0.5 + 0.06 * (k % 3))
        p.append(tube([(math.cos(a) * r * 0.6, math.sin(a) * r * 0.6, 0.29), top], 0.009, "leaf", steps=6, sub=3))
        for q in range(7):
            b = q * 2 * pi / 7
            p.append(ball(0.036, (top[0] + math.cos(b) * 0.05, top[1] + math.sin(b) * 0.05, top[2]), "petal", (1, 1, 0.4), 1))
        p.append(ball(0.03, (top[0], top[1], top[2] + 0.012), "yolk", (1, 1, 0.7), 2))
    for k in range(12):
        a = k * 0.55
        p.append(sheet([(math.cos(a) * 0.05, math.sin(a) * 0.05, 0.3), (math.cos(a + 0.25) * 0.15, math.sin(a + 0.25) * 0.15, 0.4), (math.cos(a) * 0.24, math.sin(a) * 0.24, 0.39), (math.cos(a - 0.25) * 0.15, math.sin(a - 0.25) * 0.15, 0.4)], "leaf", 0.008))
    out.append(join(p, "head_flowerpot"))
    # Gourdon: a pumpkin
    bm = bmesh.new()
    rows = []
    for i in range(17):
        t = pi * i / 16
        row = []
        for k in range(60):
            a = 2 * pi * k / 60
            rib = 1 + 0.085 * abs(math.sin(a * 5)) - 0.05
            r = 0.25 * math.sin(t) ** 0.85 * rib
            z = -math.cos(t) * 0.18 * (1 - 0.25 * math.exp(-((r / 0.1) ** 2)))
            row.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z + 0.18)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for k in range(60):
            bm.faces.new((a[k], a[(k + 1) % 60], b[(k + 1) % 60], b[k]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0004)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("gourd")
    bm.to_mesh(mesh)
    bm.free()
    ob = bpy.data.objects.new("gourd", mesh)
    bpy.context.collection.objects.link(ob)
    mesh.materials.append(mat("pumpkin"))
    shade(ob, 180)
    p = [ob]
    p.append(tube([(0, 0, 0.31), (0.01, 0.01, 0.38), (0.06, 0.03, 0.43)], 0.035, "leaf", steps=8, radii=[0.05, 0.032, 0.036]))
    p.append(sheet([(0.02, 0.02, 0.35), (0.14, 0.09, 0.37), (0.21, 0.02, 0.33), (0.13, -0.06, 0.37)], "leaf"))
    p += face(-0.243, 0.215, 0.09, 0.036)
    out.append(join(p, "head_pumpkin"))
    # Pail: an upturned tin bucket
    p = [lathe([(0.0, 0.36), (0.14, 0.36), (0.15, 0.35), (0.2, 0.05), (0.215, 0.05), (0.22, 0.035), (0.215, 0.02), (0.195, 0.02), (0.14, 0.33)], (0, 0, 0), "tin", 34)]
    for z, r in ((0.12, 0.1905), (0.28, 0.164)):
        p.append(lathe([(r, -0.012), (r + 0.009, 0), (r, 0.012)], (0, 0, z), "tin", 34))
    p.append(tube([(-0.205, 0, 0.09), (-0.24, 0.06, 0.2), (-0.17, 0.15, 0.36), (0, 0.19, 0.42), (0.17, 0.15, 0.36), (0.24, 0.06, 0.2), (0.205, 0, 0.09)], 0.011, "steel", steps=8))
    p += face(-0.187, 0.2, 0.08, 0.034)
    p.append(lathe([(0.183, -0.02), (0.186, 0.0), (0.178, 0.035)], (0, 0, 0.17), "trim", 34))
    out.append(join(p, "head_bucket"))
    # Nip: a turnip with its leaves on
    p = [lathe([(0, -0.03), (0.03, 0), (0.1, 0.04), (0.18, 0.1), (0.21, 0.18)], (0, 0, 0), "turnip", 30), lathe([(0.21, 0.18), (0.205, 0.25), (0.15, 0.32), (0.05, 0.35), (0, 0.35)], (0, 0, 0), "turniptop", 30)]
    for k in range(9):
        a = k * 2 * pi / 9
        t = 0.32 + 0.07 * (k % 2)
        c, s = math.cos(a), math.sin(a)
        p.append(tube([(c * 0.02, s * 0.02, 0.33), (c * 0.07, s * 0.07, 0.33 + t * 0.5), (c * 0.17, s * 0.17, 0.33 + t * 0.85)], 0.012, "leaf", steps=6))
        w = 0.055
        p.append(sheet([(c * 0.05, s * 0.05, 0.33 + t * 0.35), (c * 0.1 - s * w, s * 0.1 + c * w, 0.33 + t * 0.68), (c * 0.22, s * 0.22, 0.33 + t * 0.92), (c * 0.1 + s * w, s * 0.1 - c * w, 0.33 + t * 0.68)], "leaf", 0.008))
    p += face(-0.198, 0.2, 0.08, 0.034)
    out.append(join(p, "head_turnip"))
    # Skep: a coiled straw beehive
    prof = [(0, 0)]
    for k in range(8):
        r = 0.205 * math.sqrt(max(0.02, 1 - (k / 8.3) ** 2.4))
        for a in (-0.9, -0.3, 0.3, 0.9):
            prof.append((r + 0.016 * math.cos(a), 0.022 + k * 0.045 + 0.022 * math.sin(a)))
    prof += [(0.03, 0.385), (0, 0.39)]
    p = [lathe(prof, (0, 0, 0), "straw", 34, smooth=35)]
    p.append(cyl(0.045, 0.03, (0, -0.215, 0.07), "button", axis="Y", steps=16))
    p += face(-0.215, 0.22, 0.08, 0.034, smile=False)
    p.append(tube([(0, 0, 0.38), (0, 0, 0.44)], 0.02, "twine", steps=8))
    for k in range(5):
        a = k * 1.3
        p.append(ball(0.022, (math.cos(a) * 0.27, math.sin(a) * 0.27, 0.22 + 0.05 * k), "yolk", (1.4, 1, 1), 1))
    out.append(join(p, "head_beehive"))
    # Rosie: a watering can, spout for a nose
    p = [lathe([(0, 0), (0.165, 0), (0.17, 0.01), (0.17, 0.24), (0.15, 0.29), (0.09, 0.32), (0.085, 0.33), (0.07, 0.31), (0, 0.3)], (0, 0, 0), "canpaint", 32)]
    for z in (0.03, 0.2):
        p.append(lathe([(0.169, -0.012), (0.18, 0), (0.169, 0.012)], (0, 0, z), "canpaint", 32))
    p.append(tube([(0, -0.15, 0.06), (0, -0.25, 0.14), (0, -0.34, 0.3)], 0.03, "canpaint", steps=12, radii=[0.045, 0.032, 0.024]))
    p.append(cyl(0.024, 0.07, (0, -0.365, 0.345), "brass", axis="Z", radius2=0.07, rot=(0.55, 0, 0), steps=20))
    p.append(tube([(0, 0.05, 0.31), (0, 0.13, 0.4), (0, 0.25, 0.33), (0, 0.25, 0.17), (0, 0.165, 0.08)], 0.017, "canpaint", steps=10))
    for s in (-1, 1):
        p += [cyl(0.034, 0.02, (s * 0.085, -0.148, 0.19), "button", axis="Y", steps=16, bevel=0.006, rot=(0, 0, s * 0.45))]
    out.append(join(p, "head_wateringcan"))
    # Cobb: an ear of corn with the husk pulled back
    p = [lathe([(0, 0), (0.1, 0.0), (0.145, 0.08), (0.15, 0.2), (0.125, 0.34), (0.07, 0.45), (0, 0.48)], (0, 0, 0), "corn", 24)]
    for row in range(13):
        z = 0.045 + row * 0.033
        r = [0.128, 0.141, 0.15, 0.154, 0.156, 0.155, 0.151, 0.144, 0.135, 0.123, 0.108, 0.09, 0.07][row]
        for k in range(16):
            a = 2 * pi * (k + 0.5 * (row % 2)) / 16
            p.append(ball(0.0215, (math.cos(a) * r, math.sin(a) * r, z), "corn", (1, 1, 0.8), 1))
    for k in range(6):
        a = k * 2 * pi / 6 + 0.5
        c, s = math.cos(a), math.sin(a)
        w = 0.075
        p.append(sheet([(c * 0.09, s * 0.09, -0.02), (c * 0.19 - s * w, s * 0.19 + c * w, 0.1), (c * 0.34, s * 0.34, 0.24 + 0.05 * (k % 2)), (c * 0.19 + s * w, s * 0.19 - c * w, 0.1)], "leaf", 0.012))
    p.append(straw((0, 0, 0.46), (0, 0.2, 1), 26, 0.16, 0.5, seed=5, thick=0.006))
    p += face(-0.17, 0.25, 0.065, 0.034)
    out.append(join(p, "head_corncob"))
    return out


def arm():
    """One fold-out arm of the wide deck; the game mirrors it."""
    p = [cyl(0.03, 1.7, (0.85, 0, 0), "steel", axis="X")]
    for b in range(5):
        bm = bmesh.new()
        rows = []
        for i in range(13):
            t = i / 12
            a = b * 2 * pi / 5 + t * 1.4
            rows.append([bm.verts.new((0.06 + 1.6 * t, math.cos(a + o) * r, math.sin(a + o) * r)) for r, o in ((0.1, 0), (0.25, 0.12))])
        for a, c in zip(rows, rows[1:]):
            bm.faces.new((a[0], a[1], c[1], c[0]))
        mesh = bpy.data.meshes.new("blade")
        bm.to_mesh(mesh)
        bm.free()
        ob = bpy.data.objects.new("blade", mesh)
        bpy.context.collection.objects.link(ob)
        mesh.materials.append(mat("steel"))
        mod = ob.modifiers.new("solid", "SOLIDIFY")
        mod.thickness = 0.02
        bake_mods(ob)
        shade(ob)
        p.append(ob)
    p.append(cyl(0.29, 0.05, (1.7, 0, 0), "hazard", axis="X", steps=28))
    return join(p, "deckarm")


b = body()
t = torso()
soot([b, t], [b, t], reach=0.55, floor=0.0, power=1.1)
for shell in shells():
    soot([shell], [shell, b, t], reach=0.45, rays=30, floor=0.0, power=1.1)
r = reel()
soot([r], reach=0.2)
wf = wheel("wheel_front", 0.27, 0.2)
wr = wheel("wheel_rear", 0.345, 0.3)
soot([wf, wr], reach=0.12)
st = steering()
soot([st], reach=0.1)
ba = bale()
soot([ba], reach=0.12)
for h in heads():
    soot([h], reach=0.3, rays=32)
a = arm()
soot([a], reach=0.2)
export(sys.argv[sys.argv.index("--") + 1])
print("faces", sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH"))
