"""Hayburners: what stands on Cinder Moor. Standing stones, crags, a broken round tower, wind-bent
pines, the old viaduct the road runs under and the first scarecrow of all.
blender -b --factory-startup -P art/moor.py -- <absolute path to game/assets/moor.glb>
Front is -Y here, +Z in the game."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
from mathutils import Vector, noise
from shed import *
from shed import _finish

clear()
pi = math.pi


def lichen(ob, seed, share=0.0):
    """The faces that look at the sky have grown a yellow-green skin."""
    ob.data.materials.append(mat("lichen"))
    for p in ob.data.polygons:
        if p.normal.z > 0.62 and noise.noise(p.center * 1.1 + Vector((seed, 0, 0))) > share:
            p.material_index = 1
    return ob


def rock(size, at, seed, cuts=13, sub=2, rot=(0, 0, 0), level=(0.6, 0.86), mossy=True):
    """A ball with flat faces struck off it."""
    r = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    planes = [(Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-0.6, 0.9))).normalized(), r.uniform(*level)) for _ in range(cuts)]
    for v in bm.verts:
        for n, d in planes:
            over = v.co.dot(n) - d
            if over > 0:
                v.co -= n * over
        v.co += noise.noise_vector(v.co * 2.1 + Vector((seed * 3.7, 0, 0))) * 0.05
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    ob = _finish(bm, "rock", "granite", smooth=27)
    if mossy:
        lichen(ob, seed)
    return place(ob, at, rot)


def menhir(name, tall, wide, thick, seed, tilt):
    r = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=5, use_grid_fill=True)
    slant = r.uniform(0.25, 0.6)
    for v in bm.verts:
        up = v.co.z + 0.5
        narrow = 1 - 0.32 * up ** 1.6
        x = v.co.x * wide * narrow
        y = v.co.y * thick * narrow
        z = up * tall + (v.co.x * slant * wide if up > 0.5 else 0) * (up - 0.5) * 2
        n = noise.noise_vector(Vector((x * 1.1, y * 1.1, z * 0.7)) + Vector((seed * 5.1, 0, 0)))
        v.co = Vector((x + n.x * 0.22, y + n.y * 0.17, z + n.z * 0.12))
    ob = _finish(bm, name, "granite", 0.05, 1, smooth=24)
    lichen(ob, seed, 0.05)
    place(ob, (0, 0, -0.5), (tilt, tilt * 0.6, 0))
    feet = [rock((0.42, 0.36, 0.3), (math.cos(a) * wide * 0.75, math.sin(a) * thick * 1.1, 0.02), seed * 11 + k, 9, 1) for k, a in enumerate((0.4, 2.1, 3.9, 5.2))]
    return join([ob] + feet, name)


def crag():
    parts = []
    for k, (x, y, z, sx, sy, sz) in enumerate([(0, 0, 0.7, 2.5, 1.9, 1.75), (-2.3, 0.4, 0.3, 1.7, 1.5, 1.2), (2.2, -0.5, 0.25, 1.6, 1.3, 1.05), (0.7, 1.7, 0.4, 1.9, 1.3, 1.3), (-0.9, -1.6, 0.05, 1.2, 1.0, 0.75), (3.5, 0.8, 0.0, 0.9, 0.8, 0.6), (-3.8, -0.5, 0.0, 0.8, 0.9, 0.55), (0.4, 0.3, 2.35, 1.3, 1.1, 0.8)]):
        parts.append(rock((sx, sy, sz), (x, y, z), 20 + k, 14, 3 if k == 0 else 2, rot=(0, 0, k * 1.3)))
    return join(parts, "crag")


def broch():
    """A round tower of big blocks, open to the sky on the side the weather comes from."""
    r = random.Random(4)
    parts = []
    courses, around = 19, 24
    for c in range(courses):
        z = 0.3 + c * 0.56
        out = 4.7 - 0.95 * (c / courses) ** 0.8
        for k in range(around):
            a = 2 * pi * (k + (c % 2) * 0.5) / around
            left = 5.4 + 4.6 * math.cos(a - 0.9) + 1.3 * noise.noise(Vector((math.cos(a) * 2, math.sin(a) * 2, 3)))
            if z > left:
                continue
            if abs(math.atan2(math.sin(a + pi / 2), math.cos(a + pi / 2))) < 0.27 and z < 2.6:
                continue
            if 5.6 < z < 6.7 and k % 8 == 3:
                continue
            wide = 2 * pi * out / around
            parts.append(box((wide * r.uniform(0.93, 1.0), 0.95, 0.54), (math.cos(a) * out, math.sin(a) * out, z), "granite", 0.07, 1, rot=(r.uniform(-0.03, 0.03), 0, a + pi / 2 + r.uniform(-0.04, 0.04))))
    parts.append(box((2.7, 1.15, 0.6), (0, -4.62, 2.85), "granite", 0.08, 1))
    for k in range(9):
        a = 3.4 + k * 0.33
        parts.append(rock((0.6, 0.5, 0.4), (math.cos(a) * (5.8 + r.random() * 1.6), math.sin(a) * (5.8 + r.random() * 1.6), 0.1), 60 + k, 9, 1))
    return join(parts, "broch")


def viaduct():
    """The road goes under the middle arch. One end has fallen down."""
    r = random.Random(9)
    parts = []
    deck, deep = 13.4, 3.6
    arches = [(0, 9.9, 1.0), (-18.6, 6.4, 3.4), (18.6, 6.4, 3.4), (-33.4, 5.8, 4.0), (33.4, 5.8, 4.0)]

    def open_at(x, z, extra=0.0):
        for cx, rad, spring in arches:
            if abs(x - cx) < rad + extra and (z < spring or math.hypot(x - cx, z - spring) < rad + extra):
                return True
        return False

    def top(x):
        if x > 25:
            return deck - (x - 25) * 0.85 - 1.6 * noise.noise(Vector((x * 0.7, 2, 0)))
        return deck

    high = 0.86
    for c in range(-7, 16):
        z = c * high + 0.4
        x = -41 + (c % 2) * 0.8
        while x < 38:
            long = r.uniform(1.35, 1.95)
            mid = x + long / 2
            if not open_at(mid, z, 0.55) and z + high / 2 < top(mid) + 0.2:
                parts.append(box((long * 0.985, deep + r.uniform(-0.1, 0.1), high * 0.98), (mid, 0, z), "granite", 0.05, 1))
            x += long
    for cx, rad, spring in arches:
        n = max(13, int(pi * rad / 1.15))
        for k in range(n):
            a = pi * (k + 0.5) / n
            x, z = cx + math.cos(a) * (rad + 0.5), spring + math.sin(a) * (rad + 0.5)
            if z > top(x) + 0.6:
                continue
            parts.append(box((1.02, deep + 0.36, pi * rad / n * 1.06), (x, 0, z), "limewash" if k == n // 2 else "granite", 0.06, 1, rot=(0, -a, 0)))
    for s in (-1, 1):
        parts.append(box((66, 0.5, 0.34), (-8, s * (deep / 2 + 0.05), deck + 0.05), "granite", 0.05, 1))
        x = -41.0
        while x < 24:
            long = r.uniform(1.2, 1.7)
            if r.random() > 0.12:
                parts.append(box((long * 0.97, 0.42, 0.95), (x + long / 2, s * (deep / 2 - 0.1), deck + 0.66), "granite", 0.06, 1))
            x += long
    parts.append(box((66, deep, 0.2), (-8, 0, deck - 0.02), "lichen", 0, 1))
    return join(parts, "viaduct")


def pine(name, seed, lean):
    r = random.Random(seed)
    trunk = [(0, 0, -0.4), (0.12 * lean, 0, 1.6), (0.5 * lean, 0.1, 3.4), (1.2 * lean, 0, 5.2), (2.0 * lean, -0.1, 6.8)]
    parts = [tube(trunk, 0.2, "pinebark", 9, radii=[0.34, 0.26, 0.22, 0.17, 0.09], sub=4)]
    for k, (h, way, far) in enumerate([(3.9, 1, 1.5), (4.6, -1, 1.2), (5.3, 1, 1.7), (6.0, -1, 0.9)]):
        t = (h + 0.4) / 7.2
        at = Vector((1.9 * lean * t * t + 0.1, 0, h))
        tip = at + Vector((way * far + 0.5 * lean, r.uniform(-0.9, 0.9), 0.75))
        parts.append(tube([at, (at + tip) / 2 + Vector((0, 0, -0.12)), tip], 0.07, "pinebark", 6, radii=[0.1, 0.07, 0.04], sub=3))
        parts.append(ball(1, tip + Vector((0, 0, 0.18)), "needles", (1.25 + r.random() * 0.4, 1.05 + r.random() * 0.4, 0.42), 2, wobble=0.34, seed=seed + k))
        parts.append(ball(1, tip + Vector((0.5, 0.3, 0.5)), "needles", (0.85, 0.8, 0.34), 2, wobble=0.34, seed=seed + k + 9))
    crown = Vector(trunk[-1])
    parts.append(ball(1, crown + Vector((0.1, 0, 0.25)), "needles", (1.5, 1.35, 0.55), 2, wobble=0.3, seed=seed + 20))
    parts.append(ball(1, crown + Vector((0.55 * lean, 0.2, 0.75)), "needles", (1.0, 0.95, 0.42), 2, wobble=0.3, seed=seed + 21))
    return join(parts, name)


def cloth(rings, material, folds=9, deep=0.09, jag=1.5, seed=1, steps=52, along="Z"):
    """Old cloth hung round something: rings of (place, across, thick), folds that deepen towards the
    last ring, and a last ring torn to rags."""
    bm = bmesh.new()
    rows = []
    n = len(rings) - 1
    for i, (h, wide, thick) in enumerate(rings):
        t = i / n
        row = []
        for k in range(steps):
            a = 2 * pi * k / steps
            fold = 1 + deep * t * math.sin(a * folds + seed + 2.2 * noise.noise(Vector((math.cos(a), math.sin(a), h * 0.13 + seed))))
            x, y = math.cos(a) * wide * fold, math.sin(a) * thick * fold
            rag = jag * (0.5 + 0.9 * noise.noise(Vector((math.cos(a) * 3.1, math.sin(a) * 3.1, seed * 7.3)))) + (0.55 * jag if k % 4 < 2 else 0) if i == n else 0
            row.append(bm.verts.new((x, y, h - rag) if along == "Z" else ((abs(h) + rag * 0.5) * (1 if h > 0 else -1), y, x)))
        rows.append(row)
    for one, two in zip(rows, rows[1:]):
        for k in range(steps):
            bm.faces.new((one[k], one[(k + 1) % steps], two[(k + 1) % steps], two[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _finish(bm, "cloth", material)
    mod = ob.modifiers.new("solid", "SOLIDIFY")
    mod.thickness = 0.12
    mod.offset = 0
    bake_mods(ob)
    shade(ob, 50)
    return ob


def giant():
    """The first scarecrow, tall as a tower, put up before anybody raced here. He holds the lamp."""
    r = random.Random(12)
    p = [tube([(0, 0, -1.2), (0.25, 0, 6), (-0.1, 0.1, 13), (0, 0, 19)], 0.6, "pinebark", 12, radii=[0.95, 0.72, 0.6, 0.5], sub=5)]
    p.append(tube([(-9.6, 0.1, 17.5), (-4.5, 0, 16.7), (0, 0, 16.6), (4.5, 0, 16.4), (9.3, 0.1, 15.5)], 0.36, "pinebark", 10, radii=[0.24, 0.36, 0.42, 0.36, 0.24], sub=5))
    # the coat, open from the belt down, over a stuffing of straw
    p.append(cloth([(17.9, 0.9, 0.8), (17.4, 2.5, 1.5), (16.2, 3.0, 1.85), (13.8, 2.55, 1.75), (11.6, 2.3, 1.65), (9.4, 2.9, 2.1), (7.2, 3.6, 2.6), (5.6, 4.1, 2.95)], "denim", folds=8, jag=1.9, seed=3))
    p.append(tube([(2.42 * math.cos(a), 1.78 * math.sin(a), 11.7 + 0.12 * math.sin(a * 3)) for a in (2 * pi * k / 14 for k in range(14))], 0.2, "twine", 8, closed=True, sub=3))
    p.append(tube([(0.5, -1.75, 11.6), (0.8, -2.2, 10.4), (0.7, -2.5, 9.1)], 0.13, "twine", 7, sub=4))
    for s in (-1, 1):
        lift = 0.1 if s < 0 else -0.09
        sleeve = cloth([(s * 1.6, 1.35, 1.2), (s * 3.4, 1.3, 1.15), (s * 5.4, 1.45, 1.05), (s * 7.2, 1.75, 1.0)], "denim", folds=6, deep=0.1, jag=1.1, seed=5 + s, steps=36, along="X")
        p.append(place(sleeve, (0, 0, 16.35), (0, s * lift * 0 + lift, 0)))
        hand = Vector((s * 8.5, 0, 17.2 if s < 0 else 15.7))
        for k in range(7):
            a = (k - 3) * 0.34
            p.append(straw(hand, (s * math.cos(a), r.uniform(-0.3, 0.3), math.sin(a) - 0.12), 26, 2.3, 0.2, seed=40 + k + s, thick=0.075))
        p.append(tube([hand + Vector((-s * 0.5, 0.45 * math.cos(a), 0.45 * math.sin(a))) for a in (2 * pi * k / 8 for k in range(8))], 0.13, "twine", 6, closed=True, sub=2))
    # straw that has worked its way out at the hem and the collar
    for k in range(18):
        a = 2 * pi * k / 18
        p.append(straw((3.3 * math.cos(a), 2.3 * math.sin(a), 6.2), (0.25 * math.cos(a), 0.25 * math.sin(a), -1), 12, 2.6, 0.22, seed=70 + k, thick=0.08))
    for k in range(12):
        a = 2 * pi * k / 12
        p.append(straw((1.2 * math.cos(a), 1.0 * math.sin(a), 17.7), (math.cos(a), math.sin(a), 0.1), 12, 1.5, 0.35, seed=90 + k, thick=0.07))
    for at, wide, tall, turn, what in [((-1.35, -1.95, 14.6), 1.35, 1.5, 0.15, "sack"), ((1.7, -2.42, 8.6), 1.7, 1.6, -0.2, "barnred"), ((-1.5, -2.5, 8.1), 1.3, 1.9, 0.12, "sack"), ((1.2, -1.95, 13.6), 1.0, 1.0, 0.4, "limewash")]:
        p.append(box((wide, 0.16, tall), at, what, 0.05, 1, rot=(0.1 if at[2] > 10 else -0.2, turn, 0.24 * (1 if at[0] > 0 else -1))))
    # a sack for a head, two lamps behind the eyes, a stitched mouth
    p.append(ball(2.05, (0, -0.1, 20.0), "sack", (1.02, 0.96, 1.1), 3, wobble=0.03, seed=4))
    p.append(tube([(1.05 * math.cos(a), 0.95 * math.sin(a) - 0.05, 18.05) for a in (2 * pi * k / 10 for k in range(10))], 0.2, "twine", 7, closed=True, sub=3))
    for s in (-1, 1):
        p.append(ball(0.5, (s * 0.8, -1.86, 20.35), "windowlit", (1, 0.42, 1.12), 2, rot=(0, 0, s * 0.36)))
        p.append(tube([(s * 0.35, -2.06, 21.05), (s * 0.85, -1.98, 21.2), (s * 1.35, -1.66, 20.95)], 0.1, "button", 6, sub=3))
    p.append(tube([(-1.05, -1.72, 19.35), (-0.5, -2.0, 19.02), (0.1, -2.1, 18.98), (0.65, -1.98, 19.12), (1.15, -1.62, 19.5)], 0.09, "button", 6, sub=4))
    for k in range(6):
        x = -0.8 + k * 0.34
        p.append(box((0.1, 0.12, 0.52), (x, -2.08 + 0.32 * x * x, 19.02 + 0.3 * (x - 0.05) ** 2), "button", 0.02, 1, rot=(0, 0.2 * (k % 2 * 2 - 1), 0)))
    # the hat, broad as a barn door
    tilt = (0.1, 0.12, 0)
    p.append(lathe([(0, 2.75), (1.0, 2.7), (1.75, 2.25), (1.98, 0.9), (2.12, 0.25), (3.2, 0.1), (4.5, -0.32), (4.62, -0.42), (4.4, -0.44), (3.1, -0.1), (1.9, 0.0), (0, 0.05)], (0, 0, 21.15), "thatch", 34, rot=tilt, smooth=35))
    p.append(lathe([(2.04, 0.98), (2.16, 0.94), (2.24, 0.34), (2.1, 0.3)], (0, 0, 21.15), "barnred", 30, rot=tilt))
    for k in range(20):
        a = 2 * pi * (k + r.random() * 0.6) / 20
        p.append(straw((4.4 * math.cos(a), 4.4 * math.sin(a), 20.75 - 0.5 * math.cos(a)), (math.cos(a), math.sin(a), -0.25), 6, 1.0, 0.4, seed=120 + k, thick=0.06))
    # the lamp in his hand
    p.append(tube([(9.1, 0, 15.4), (9.15, 0, 13.6), (9.1, 0, 12.0)], 0.07, "twine", 6, sub=3))
    p.append(lathe([(0, 1.2), (0.25, 1.1), (1.0, 0.72), (1.02, 0.6), (0, 0.6)], (9.1, 0, 10.9), "post", 12))
    p.append(lathe([(0, -0.75), (0.72, -0.72), (0.86, 0), (0.72, 0.6), (0, 0.62)], (9.1, 0, 10.9), "lanternglow", 14))
    p.append(lathe([(0, -0.72), (0.86, -0.72), (0.86, -0.95), (0, -0.95)], (9.1, 0, 10.9), "post", 12))
    for k in range(6):
        a = 2 * pi * k / 6
        p.append(cyl(0.06, 1.5, (9.1 + 0.86 * math.cos(a), 0.86 * math.sin(a), 10.85), "post", steps=6))
    # ropes to the ground and stones heaped round his foot
    for x, y in ((-10.5, -5.5), (10.5, -5.5), (-9, 7.5), (9, 7.5)):
        top = Vector((math.copysign(4.6, x), 0, 16.6))
        p.append(tube([top, (top + Vector((x, y, 0))) / 2 + Vector((0, 0, -0.7)), (x, y, -0.4)], 0.075, "twine", 6, sub=4))
        p.append(rock((0.8, 0.7, 0.6), (x, y, 0), int(200 + x + y), 9, 1))
    for k in range(15):
        a = k * 2.4
        far = 0.9 + 0.17 * k
        p.append(rock((1.0 + 0.4 * r.random(), 0.9 + 0.3 * r.random(), 0.75), (far * math.cos(a), far * math.sin(a), 1.7 - 0.11 * k), 220 + k, 11, 2))
    return join(p, "giant")


made = [menhir("menhir_tall", 4.6, 1.35, 0.8, 1, 0.05), menhir("menhir_broad", 3.4, 1.9, 0.75, 2, -0.07), menhir("menhir_low", 2.5, 1.2, 0.85, 5, 0.11), crag(), broch(), viaduct(), pine("pine", 3, 1.0), pine("pine_bent", 8, 1.7), giant()]
REACH = {"giant": 2.2, "viaduct": 1.7, "broch": 1.2, "crag": 1.0}
for ob in made:
    soot([ob], reach=REACH.get(ob.name, 0.8), rays=14 if ob.name in ("viaduct", "broch", "giant") else 22, floor=None if ob.name == "viaduct" else 0.0)
export(sys.argv[sys.argv.index("--") + 1])
print("faces", {o.name: len(o.data.polygons) for o in made})
