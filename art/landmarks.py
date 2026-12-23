"""Hayburners: the big things over and beside the road, and the crops that stand in the fields.
blender -b --factory-startup -P art/landmarks.py -- <absolute path to game/assets/landmarks.glb>
Front is -Y here, +Z in the game."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from shed import *
from shed import _finish

clear()
pi = math.pi
rnd = random.Random(31)


def flat(points, material, name="flat", thick=0.0):
    """One face through any number of points."""
    bm = bmesh.new()
    bm.faces.new([bm.verts.new(p) for p in points])
    ob = _finish(bm, name, material, smooth=5)
    if thick:
        mod = ob.modifiers.new("solid", "SOLIDIFY")
        mod.thickness = thick
        bake_mods(ob)
    return ob


def plank(a, b, wide, thick, material):
    """A board between two points in the XZ plane of the kart road, `wide` along Y."""
    dx, dz = b[0] - a[0], b[2] - a[2]
    long = math.hypot(dx, dz)
    return box((long, wide, thick), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), material, 0.0, 1, rot=(0, -math.atan2(dz, dx), 0))


def bigbarn():
    """The road runs straight through it. Loose boards let the sun in as stripes."""
    p = []
    long, half = 22.0, 10.2

    def roof(x):
        x = abs(x)
        return 12.0 - (x / 8.2) * 2.8 if x < 8.2 else 9.2 - (x - 8.2) / 2.7 * 3.2

    n = int(long / 0.53)
    for s in (-1, 1):
        for k in range(n):
            y = -long / 2 + (k + 0.5) * long / n
            if (k + (s > 0) * 5) % 11 == 4:
                continue
            p.append(box((0.07, 0.42, roof(half) - 0.05 + rnd.uniform(-0.06, 0.06)), (s * half, y, roof(half) / 2), "barnred", 0, 1))
        for z in (0.7, 3.4, 6.1):
            p.append(box((0.16, long, 0.24), (s * (half - 0.12), 0, z), "post", 0, 1))
    m = 40
    for y in (-long / 2, long / 2):
        for k in range(m):
            x = -half + (k + 0.5) * 2 * half / m
            low = 6.3 - max(0, abs(x) - 6.0) * 1.0 if abs(x) < 8.7 else 0.0
            top = roof(x) - 0.05
            p.append(box((0.45, 0.08, top - low), (x, y, (top + low) / 2), "barnred", 0, 1))
        face = y + (-0.1 if y < 0 else 0.1)
        for a, b in (((-8.75, 0), (-8.75, 3.6)), ((-8.75, 3.6), (-6.0, 6.3)), ((-6.0, 6.3), (6.0, 6.3)), ((6.0, 6.3), (8.75, 3.6)), ((8.75, 3.6), (8.75, 0))):
            p.append(plank((a[0], face, a[1]), (b[0], face, b[1]), 0.16, 0.5, "cream"))
        for a, b in (((-10.9, 6.0), (-8.2, 9.25)), ((-8.2, 9.25), (0, 12.1)), ((0, 12.1), (8.2, 9.25)), ((8.2, 9.25), (10.9, 6.0))):
            p.append(plank((a[0], face, a[1]), (b[0], face, b[1]), 0.2, 0.42, "cream"))
        # Loft door with its hoist
        p.append(box((2.5, 0.18, 2.3), (0, face, 8.6), "cream", 0.03, 1))
        p.append(box((2.1, 0.2, 1.95), (0, face, 8.6), "windowpane", 0.02, 1))
        p.append(box((1.0, 0.22, 0.62), (0.2, face, 7.95), "straw", 0.06, 2))
        p.append(box((0.24, 1.6, 0.24), (0, y * 1.05, 10.6), "post", 0.02, 1))
        for x in (-4.6, 4.6):
            p.append(box((1.2, 0.16, 1.2), (x, face, 7.7), "cream", 0.03, 1))
            p.append(box((0.92, 0.19, 0.92), (x, face, 7.7), "windowpane", 0.02, 1))
    # Roof boards run the length of the barn, and some have gone.
    for s in (-1, 1):
        for (x0, z0), (x1, z1), rows in (((10.9, 6.0), (8.2, 9.2), 8), ((8.2, 9.2), (0, 12.05), 17)):
            for r in range(rows):
                a, b = (r + 0.03) / rows, (r + 0.97) / rows
                for seg in range(4):
                    if rnd.random() < 0.085:
                        continue
                    y0 = -11.8 + seg * 5.9
                    q = plank((s * (x0 + (x1 - x0) * a), y0 + 2.95, z0 + (z1 - z0) * a), (s * (x0 + (x1 - x0) * b), y0 + 2.95, z0 + (z1 - z0) * b), 5.86, 0.07, "slate")
                    p.append(q)
    for k in range(7):
        y = -long / 2 + 0.6 + k * (long - 1.2) / 6
        for s in (-1, 1):
            p.append(box((0.34, 0.34, 6.3), (s * 9.85, y, 3.15), "post", 0, 1))
            p.append(plank((s * 9.7, y, 4.7), (s * 7.6, y, 6.4), 0.2, 0.24, "post"))
            p.append(plank((s * 8.2, y, 6.4), (s * 8.1, y, 9.1), 0.22, 0.26, "post"))
            p.append(plank((s * 8.2, y, 9.05), (0, y, 11.85), 0.2, 0.26, "post"))
        p.append(box((19.8, 0.3, 0.36), (0, y, 6.5), "post", 0, 1))
    for s in (-1, 1):
        p.append(box((3.4, long - 0.6, 0.09), (s * 8.1, 0, 6.74), "post", 0, 1))
        for k in range(16):
            y = -9.8 + k * 1.28
            p.append(box((0.8, 1.16, 0.56), (s * 7.0, y, 7.08), "straw", 0.05, 1, rot=(0, 0, rnd.uniform(-0.1, 0.1))))
            if k % 3:
                p.append(box((0.8, 1.16, 0.56), (s * 7.5, y + 0.3, 7.65), "straw", 0.05, 1, rot=(0, 0, rnd.uniform(-0.2, 0.2))))
    for k in range(3):
        y = -7 + k * 7
        for x in (-3.4, 3.4):
            p.append(cyl(0.025, 0.9, (x, y, 6.0), "steel", steps=6))
            p.append(lathe([(0.03, 0.34), (0.36, 0.16), (0.34, 0.12)], (x, y, 5.4), "roofred", 10, smooth=20))
            p.append(cyl(0.2, 0.4, (x, y, 5.32), "lanternglow", steps=12))
    # Cupola and a crow for a weather vane
    p.append(box((1.9, 1.9, 1.5), (0, 0, 12.5), "cream", 0.04, 1))
    for s in (-1, 1):
        p.append(box((1.1, 1.94, 0.8), (0, 0, 12.6), "windowpane", 0.02, 1))
    p.append(lathe([(1.6, 0), (1.5, 0.1), (0, 1.25)], (0, 0, 13.2), "slate", 4, rot=(0, 0, pi / 4), smooth=10))
    p.append(cyl(0.04, 1.6, (0, 0, 15.0), "steel", steps=8))
    p.append(ball(0.3, (0, 0, 15.8), "crow", (0.5, 1.5, 0.8), 2))
    p.append(ball(0.16, (0, -0.42, 16.0), "crow", sub=2))
    p.append(lathe([(0.06, 0), (0, 0.26)], (0, -0.52, 16.0), "beak", 6, rot=(pi / 2, 0, 0)))
    return join(p, "bigbarn")


def elevator():
    """A grain gallery that crosses the road from the head house to the silos."""
    p = []
    p.append(box((6.4, 6.4, 17), (-15.4, 0, 8.5), "tin", 0.06, 1))
    for k in range(13):
        p.append(box((6.46, 6.46, 0.08), (-15.4, 0, 1.2 + k * 1.28), "steel", 0, 1))
    p.append(box((4.6, 4.6, 4.4), (-15.4, 0, 19.0), "tin", 0.06, 1))
    for s in (-1, 1):
        p.append(plank((-15.4, 0, 23.0), (-15.4 + s * 3.0, 0, 21.0), 5.4, 0.16, "roofred"))
    p.append(flat([(-17.7, -2.3, 21.2), (-13.1, -2.3, 21.2), (-15.4, -2.3, 22.9)], "tin"))
    p.append(flat([(-17.7, 2.3, 21.2), (-15.4, 2.3, 22.9), (-13.1, 2.3, 21.2)], "tin"))
    for z in (18.2, 20.0):
        for y in (-2.34, 2.34):
            p.append(box((1.0, 0.1, 1.0), (-15.4, y, z), "windowpane", 0.02, 1))
    p.append(box((4.4, 0.16, 4.4), (-15.4, -3.25, 13.4), "cream", 0.02, 1))
    # An ear of wheat painted on the board
    for k in range(5):
        for s in (-1, 1):
            p.append(ball(0.36, (-15.4 + s * 0.44, -3.36, 12.6 + k * 0.56), "hazard", (0.55, 0.12, 1.1), 2, rot=(0, s * 0.6, 0)))
    p.append(ball(0.36, (-15.4, -3.36, 15.5), "hazard", (0.5, 0.12, 1.2), 2))
    p.append(box((0.12, 0.08, 3.2), (-15.4, -3.36, 13.0), "hazard", 0, 1))
    for y in (-4.4, 4.4):
        x = 15.6
        p.append(lathe([(4.1, 0), (4.1, 13), (4.0, 13.3), (1.2, 16.0), (0.7, 16.3), (0, 16.4)], (x, y, 0), "tin", 36, smooth=35))
        for k in range(12):
            p.append(lathe([(4.09, -0.09), (4.19, 0), (4.09, 0.09)], (x, y, 1 + k * 1.05), "tin", 36))
        p.append(lathe([(4.22, -0.7), (4.24, 0.7), (4.09, 0.7)], (x, y, 10.6), "hood", 36))
    # Gallery
    for z in (9.4, 12.2):
        for y in (-1.45, 1.45):
            p.append(box((27.5, 0.22, 0.3), (0, y, z), "hood", 0, 1))
    for k in range(17):
        x = -13.2 + k * 1.65
        for y in (-1.45, 1.45):
            p.append(plank((x, y, 9.4), (x + 1.65 if k % 2 else x - 1.65, y, 12.2), 0.14, 0.16, "hood"))
    p.append(box((27, 2.6, 0.14), (0, 0, 9.5), "post", 0, 1))
    p.append(box((27, 1.5, 0.9), (0, 0, 10.1), "tin", 0.02, 1))
    p.append(lathe([(0.0, -13.4), (1.9, -13.4), (1.9, 13.4), (0.0, 13.4)], (0, 0, 11.6), "tin", 24, axis="X", smooth=30))
    p.append(tube([(9.0, 0, 9.6), (9.0, -0.6, 8.2), (9.0, -1.4, 7.4)], 0.34, "hazard", steps=12, sub=3))
    # Bunting-coloured height boards over the road
    for x in (-5.5, 0, 5.5):
        p.append(box((3.4, 0.14, 1.3), (x, -1.66, 10.8), "cream", 0.03, 1))
    for x, s in ((-5.5, -1), (0, 0), (5.5, 1)):
        for k in range(3):
            c = x + (k - 1) * 0.95
            p.append(flat([(c - 0.36, -1.75, 10.35), (c, -1.75, 11.25), (c + 0.36, -1.75, 10.35)], "hood", thick=0.02))
    return join(p, "elevator")


def watertower():
    p = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.append(tube([(sx * 2.7, sy * 2.7, 0), (sx * 1.9, sy * 1.9, 10.2)], 0.16, "steel", steps=8, sub=1))
    for z in (2.6, 5.2, 7.8):
        w = 2.7 - z * 0.078
        for a, b in (((-w, -w), (w, -w)), ((w, -w), (w, w)), ((w, w), (-w, w)), ((-w, w), (-w, -w))):
            p.append(tube([(a[0], a[1], z), (b[0], b[1], z)], 0.06, "steel", steps=6, sub=1))
            p.append(tube([(a[0], a[1], z), (b[0] * 0.93, b[1] * 0.93, z + 2.6)], 0.04, "steel", steps=5, sub=1))
    p.append(lathe([(0, 10.0), (2.9, 10.0), (3.0, 10.3), (3.0, 14.4), (3.3, 14.45), (3.3, 14.6), (0.3, 16.6), (0, 16.7)], (0, 0, 0), "cream", 32, smooth=30))
    p.append(lathe([(3.02, 11.4), (3.05, 11.45), (3.05, 12.9), (3.02, 12.95)], (0, 0, 0), "hood", 32))
    p.append(cyl(0.3, 10, (0, 0, 5), "tin", steps=12))
    return join(p, "watertower")


def balepile():
    p = []
    for row, n in enumerate((4, 3, 2)):
        for k in range(n):
            x = (k - (n - 1) / 2) * 1.86 + rnd.uniform(-0.03, 0.03)
            z = 0.93 + row * 1.6
            p.append(lathe([(0, -0.72), (0.86, -0.74), (0.93, -0.64), (0.93, 0.64), (0.86, 0.74), (0, 0.72)], (x, rnd.uniform(-0.1, 0.1), z), "straw", 22, "Y"))
            pts = [(x + math.cos(a * 0.6) * (0.08 + a * 0.032), -0.76, z + math.sin(a * 0.6) * (0.08 + a * 0.032)) for a in range(24)]
            p.append(tube(pts, 0.018, "twine", steps=4, sub=2))
    return join(p, "balepile")


def squarestack():
    p = []
    for z, rows in enumerate((((-1.25, 0), (0, 0), (1.25, 0), (-0.6, 0.75), (0.65, 0.75)), ((-0.65, 0.1), (0.6, 0.05), (0, 0.7)), ((0, 0.15),))):
        for x, y in rows:
            p.append(box((1.16, 0.74, 0.62), (x + rnd.uniform(-0.05, 0.05), y, 0.31 + z * 0.62), "straw", 0.06, 2, rot=(0, 0, rnd.uniform(-0.14, 0.14))))
            for o in (-0.3, 0.3):
                p.append(box((0.05, 0.75, 0.635), (x + o, y, 0.31 + z * 0.62), "twine", 0, 1))
    return join(p, "squarestack")


def sunflower():
    p = [tube([(0, 0, 0), (0.03, 0.02, 0.9), (0, -0.03, 1.62), (0, -0.12, 1.72)], 0.03, "leaf", steps=5, sub=2)]
    for k, z in enumerate((0.45, 0.75, 1.05, 1.3)):
        a = k * 2.2 + 0.4
        c, s = math.cos(a), math.sin(a)
        p.append(flat([(c * 0.03, s * 0.03, z), (c * 0.2 - s * 0.1, s * 0.2 + c * 0.1, z + 0.06), (c * 0.42, s * 0.42, z - 0.06), (c * 0.2 + s * 0.1, s * 0.2 - c * 0.1, z + 0.06)], "leaf"))
    ring = []
    for k in range(28):
        a = k * pi / 14
        r = 0.34 if k % 2 else 0.22
        ring.append((math.cos(a) * r, -0.17 - (0.02 if k % 2 else 0), 1.76 + math.sin(a) * r))
    p.append(flat(ring, "sunpetal"))
    p.append(lathe([(0.165, 0), (0.16, 0.05), (0.09, 0.075), (0, 0.08)], (0, -0.165, 1.76), "seedhead", 12, rot=(pi / 2, 0, 0)))
    return join(p, "sunflower")


def lavender():
    p = [ball(0.3, (0, 0, 0.12), "lavenderleaf", (1, 1, 0.7), 1)]
    for k in range(9):
        a = k * 2.4
        r = 0.1 + 0.022 * k
        x, y = math.cos(a) * r, math.sin(a) * r
        ob = lathe([(0.035, 0), (0.062, 0.12), (0.03, 0.34), (0, 0.4)], (0, 0, 0), "lavender", 5, smooth=60)
        p.append(place(ob, (x, y, 0.28), (math.sin(a) * -0.35, math.cos(a) * 0.35, 0)))
    return join(p, "lavender")


def cattails():
    p = []
    for k in range(9):
        a = k * 2.4
        h = rnd.uniform(1.1, 1.9)
        x, y = math.cos(a) * 0.05 * k, math.sin(a) * 0.05 * k
        ox, oy = math.cos(a + 0.7) * 0.35, math.sin(a + 0.7) * 0.35
        p.append(flat([(x - 0.04, y, -0.2), (x + 0.04, y, -0.2), (x + ox * 0.4 + 0.03, y + oy * 0.4, h * 0.6)], "reedleaf"))
        p.append(flat([(x - 0.04, y, -0.2), (x + ox * 0.4 + 0.03, y + oy * 0.4, h * 0.6), (x + ox, y + oy, h), (x + ox * 0.4 - 0.03, y + oy * 0.4, h * 0.6)], "reedleaf"))
    for k in range(3):
        a = k * 2.1 + 0.4
        x, y = math.cos(a) * 0.18, math.sin(a) * 0.18
        z = 1.5 + k * 0.18
        p.append(cyl(0.012, z, (x, y, z / 2), "reedleaf", steps=4, bevel=0.0))
        p.append(lathe([(0, 0), (0.045, 0.02), (0.045, 0.26), (0, 0.29), (0.008, 0.3), (0, 0.42)], (x, y, z - 0.05), "cattail", 7))
    return join(p, "cattails")


def patchpumpkin():
    p = []
    for k in range(9):
        a = 2 * pi * k / 9
        p.append(ball(0.2, (math.cos(a) * 0.16, math.sin(a) * 0.16, 0.21), "pumpkin", (0.75, 0.75, 1), 1))
    p.append(tube([(0, 0, 0.36), (0.02, 0, 0.5), (0.09, 0.02, 0.56)], 0.035, "leaf", steps=5, sub=2))
    for k in range(3):
        a = k * 2.1
        p.append(flat([(0, 0, 0.05), (math.cos(a + 0.4) * 0.4, math.sin(a + 0.4) * 0.4, 0.18), (math.cos(a) * 0.62, math.sin(a) * 0.62, 0.08), (math.cos(a - 0.4) * 0.4, math.sin(a - 0.4) * 0.4, 0.18)], "leaf"))
    return join(p, "patchpumpkin")


def window(x, y, z, w, h, lit=True, out=-1):
    p = [box((w + 0.24, 0.14, h + 0.24), (x, y, z), "post", 0.02, 1), box((w, 0.18, h), (x, y, z), "windowlit" if lit else "windowpane", 0.01, 1)]
    p.append(box((0.06, 0.22, h), (x, y, z), "post", 0, 1))
    p.append(box((w, 0.22, 0.06), (x, y, z), "post", 0, 1))
    return p


def gableroof(w, long, z, rise, material, over=0.6, thick=0.3):
    p = []
    slope = math.hypot(w / 2 + over, rise * (1 + 2 * over / w))
    for s in (-1, 1):
        p.append(box((slope, long + over * 2, thick), (s * (w / 4 + over / 2 - 0.02), 0, z + rise / 2 - over * rise / w + thick * 0.4), material, 0.07, 2, rot=(0, s * math.atan2(rise, w / 2), 0)))
    return p


def watermill():
    p = [box((7.6, 6.4, 2.8), (0, 0, 1.0), "stone", 0.12, 2)]
    for k in range(26):
        a = rnd.choice((-1, 1))
        p.append(box((rnd.uniform(0.5, 1.0), 0.12, rnd.uniform(0.3, 0.5)), (rnd.uniform(-3.4, 3.4), a * 3.2, rnd.uniform(0.2, 2.1)), "stonelight", 0.04, 1))
    p.append(box((7.2, 6.0, 3.4), (0, 0, 4.1), "limewash", 0.05, 1))
    p.append(flat([(-3.6, -3.0, 5.8), (3.6, -3.0, 5.8), (0, -3.0, 9.4)], "limewash", thick=0.1))
    p.append(flat([(-3.6, 3.0, 5.8), (0, 3.0, 9.4), (3.6, 3.0, 5.8)], "limewash", thick=0.1))
    for y in (-3.05, 3.05):
        for x in (-3.6, -1.2, 1.2, 3.6):
            p.append(box((0.26, 0.14, 3.4), (x, y, 4.1), "post", 0, 1))
        for z in (2.5, 5.75):
            p.append(box((7.4, 0.16, 0.26), (0, y, z), "post", 0, 1))
        for s in (-1, 1):
            p.append(plank((s * 3.5, y, 2.6), (s * 1.3, y, 5.6), 0.14, 0.22, "post"))
            p.append(plank((s * 3.5, y, 5.9), (0, y, 9.3), 0.16, 0.24, "post"))
        p += window(0, y, 4.2, 1.5, 1.3)
        p += window(0, y, 7.1, 1.0, 1.0)
        p += window(-2.4, y, 4.3, 0.8, 1.0)
        p += window(2.4, y, 4.3, 0.8, 1.0)
    p += gableroof(7.2, 6.0, 5.8, 3.6, "thatch", 0.8, 0.45)
    p.append(box((1.1, 1.1, 3.2), (-1.9, 1.2, 9.2), "stone", 0.06, 1))
    p.append(cyl(0.2, 2.6, (4.6, 0, 2.3), "post", axis="X", steps=12))
    for x in (5.9,):
        for y in (-1.2, 1.2):
            p.append(box((0.3, 0.3, 3.4), (x, y, 0.7), "post", 0, 1, rot=(y * 0.2, 0, 0)))
    # Millrace: a wooden trough that feeds the wheel
    p.append(box((1.5, 7.5, 0.16), (4.9, 4.4, 5.6), "post", 0, 1))
    for x in (4.2, 5.6):
        p.append(box((0.14, 7.5, 0.6), (x, 4.4, 5.85), "post", 0, 1))
    for y in (3, 7.6):
        p.append(box((0.24, 0.24, 6), (4.9, y, 2.6), "post", 0, 1))
    house = join(p, "watermill")
    q = [cyl(0.3, 1.5, (0, 0, 0), "post", axis="X", steps=12)]
    for x in (-0.62, 0.62):
        for r in (3.0, 2.2):
            q.append(tube([(x, math.cos(a) * r, math.sin(a) * r) for a in (2 * pi * k / 24 for k in range(24))], 0.1, "post", steps=6, closed=True, sub=1))
        for k in range(6):
            a = k * pi / 6
            q.append(box((0.12, 6.0, 0.18), (x, 0, 0), "post", 0, 1, rot=(a, 0, 0)))
    for k in range(16):
        a = 2 * pi * k / 16
        q.append(box((1.3, 0.8, 0.07), (0, math.cos(a) * 2.65, math.sin(a) * 2.65), "post", 0, 1, rot=(a, 0, 0)))
    return house, join(q, "watermill_wheel")


def stilthouse():
    p = []
    for x in (-2.2, 2.2):
        for y in (-1.8, 1.8):
            p.append(cyl(0.16, 5.0, (x, y, 0.3), "post", steps=10))
    p.append(box((6.4, 5.6, 0.2), (0, 0, 2.7), "post", 0.02, 1))
    p.append(box((4.2, 3.4, 2.6), (0, 0.4, 4.05), "wood", 0.04, 1))
    p.append(flat([(-2.1, -1.3, 5.35), (2.1, -1.3, 5.35), (0, -1.3, 7.2)], "wood", thick=0.08))
    p.append(flat([(-2.1, 2.1, 5.35), (0, 2.1, 7.2), (2.1, 2.1, 5.35)], "wood", thick=0.08))
    p += [place(o, (0, 0.4, 0)) for o in gableroof(4.2, 3.4, 5.35, 1.85, "thatch", 0.6, 0.34)]
    p += window(-1.1, -1.3, 4.2, 0.9, 0.9)
    p += window(0, 2.12, 4.2, 1.3, 0.9)
    p.append(box((1.0, 0.16, 1.9), (0.9, -1.32, 3.75), "hood", 0.03, 1))
    for x in (-3.1, 3.1):
        p.append(box((0.1, 5.4, 0.1), (x, 0, 3.6), "post", 0, 1))
        for y in (-2.6, 0, 2.6):
            p.append(box((0.12, 0.12, 0.95), (x, y, 3.2), "post", 0, 1))
    p.append(box((6.2, 0.1, 0.1), (0, 2.7, 3.6), "post", 0, 1))
    for k in range(9):
        p.append(box((0.9, 0.12, 0.09), (0.9, -3.0 - k * 0.09, 2.5 - k * 0.33), "post", 0, 1))
    for x in (-2.6, 2.6):
        p.append(cyl(0.18, 0.36, (x, -2.6, 4.2), "lanternglow", steps=12))
        p.append(lathe([(0.03, 0.3), (0.3, 0.12), (0.28, 0.08)], (x, -2.6, 4.32), "roofred", 8, smooth=20))
        p.append(box((0.1, 0.1, 2.2), (x * 1.04, -2.7, 3.8), "post", 0, 1))
    return join(p, "stilthouse")


def willow():
    p = [tube([(0, 0, -0.4), (0.25, 0.1, 1.6), (-0.1, 0.2, 3.4), (0.1, 0, 5.2)], 0.4, "bark", steps=9, radii=[0.75, 0.48, 0.42, 0.2])]
    for k in range(6):
        a = k * 1.05
        p.append(tube([(0, 0.1, 3.2 + (k % 3) * 0.5), (math.cos(a) * 1.4, math.sin(a) * 1.4, 5.4), (math.cos(a) * 2.8, math.sin(a) * 2.8, 5.9)], 0.13, "bark", steps=6, radii=[0.24, 0.14, 0.06], sub=3))
    for k in range(9):
        a = k * 2.4
        r = 0 if k == 0 else 1.7
        p.append(ball(1.5, (math.cos(a) * r, math.sin(a) * r, 6.4 - (k % 3) * 0.3), "willowleaf", (1.15, 1.15, 0.72), 2, wobble=0.12, seed=k))
    for k in range(110):
        a = k * 2.399
        r = 1.2 + 2.3 * math.sqrt((k + 0.5) / 110)
        top = 6.3 - (r / 3.5) ** 2 * 1.4
        long = rnd.uniform(2.2, 4.4)
        c, s = math.cos(a), math.sin(a)
        rows = []
        for i in range(5):
            t = i / 4
            q = r + 0.7 * math.sin(t * 1.4)
            w = 0.17 * (1 - t * 0.75)
            rows.append(((c * q - s * w, s * q + c * w, top - long * t), (c * q + s * w, s * q - c * w, top - long * t)))
        bm = bmesh.new()
        vs = [[bm.verts.new(v) for v in row] for row in rows]
        for u, v in zip(vs, vs[1:]):
            bm.faces.new((u[0], u[1], v[1], v[0]))
        p.append(_finish(bm, "strand", "willowleaf", smooth=80))
    return join(p, "willow")


def rowboat():
    bm = bmesh.new()
    rows = []
    for i in range(9):
        t = i / 8
        y = -1.7 + 3.4 * t
        w = 0.68 * math.sin(pi * min(1, 0.12 + t * 0.8)) ** 0.7
        low = 0.02 + 0.24 * (2 * abs(t - 0.52)) ** 3
        rows.append([bm.verts.new(v) for v in ((-w, y, 0.55 + 0.16 * (2 * t - 1) ** 2), (-w * 0.72, y, low + 0.1), (0, y, low), (w * 0.72, y, low + 0.1), (w, y, 0.55 + 0.16 * (2 * t - 1) ** 2))])
    for a, b in zip(rows, rows[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    hull = _finish(bm, "hull", "hood", smooth=50)
    mod = hull.modifiers.new("solid", "SOLIDIFY")
    mod.thickness = 0.06
    bake_mods(hull)
    p = [hull]
    for y in (-0.8, 0.1, 0.95):
        p.append(box((1.15, 0.26, 0.05), (0, y, 0.42), "wood", 0.01, 1))
    for s in (-1, 1):
        p.append(tube([(s * 0.3, 0.8, 0.62), (s * 0.95, 0.0, 0.66), (s * 1.6, -0.7, 0.1)], 0.03, "wood", steps=5, sub=2))
    p.append(cyl(0.12, 0.26, (0, -1.5, 0.92), "lanternglow", steps=10))
    p.append(box((0.05, 0.05, 0.5), (0, -1.62, 0.8), "post", 0, 1))
    return join(p, "rowboat")


def grandstand():
    """Benches for the crows, under a striped awning."""
    p = []
    for k in range(4):
        p.append(box((13, 0.9, 0.12), (0, k * 1.0, 0.7 + k * 0.72), "wood", 0.01, 1))
        p.append(box((13, 0.1, 0.6), (0, k * 1.0 + 0.46, 0.4 + k * 0.72), "cream" if k % 2 else "hood", 0, 1))
        for x in (-6.2, -2.1, 2.1, 6.2):
            p.append(box((0.16, 0.16, 0.7 + k * 0.72), (x, k * 1.0, 0.35 + k * 0.36), "post", 0, 1))
    for x in (-6.5, -2.2, 2.2, 6.5):
        p.append(box((0.14, 0.14, 5.0), (x, -0.5, 2.5), "post", 0, 1))
        p.append(box((0.14, 0.14, 6.0), (x, 3.7, 3.0), "post", 0, 1))
    n = 14
    for k in range(n):
        x = -7 + (k + 0.5) * 14 / n
        m = "cream" if k % 2 else "hood"
        p.append(box((1.0, 5.4, 0.06), (x, 1.4, 5.55), m, 0, 1, rot=(0.19, 0, 0)))
        p.append(lathe([(0, 0.02), (0.5, 0.02), (0.5, -0.02), (0, -0.02)], (x, -1.28, 4.98), m, 14, rot=(pi / 2 - 0.1, 0, 0)))
    for x in (-7, 7):
        p.append(cyl(0.05, 1.4, (x * 0.94, -0.5, 5.7), "post", steps=8))
        p.append(flat([(x * 0.94, -0.5, 6.4), (x * 0.94, -0.5, 5.9), (x * 0.94 + 0.95, -0.5, 6.15)], "hazard", thick=0.01))
    return join(p, "grandstand")


def tractor():
    p = [box((0.9, 1.9, 0.75), (0, -0.75, 1.2), "tractorpaint", 0.12, 3), box((0.62, 0.08, 0.6), (0, -1.72, 1.18), "steel", 0.02, 1)]
    for k in range(7):
        p.append(box((0.03, 0.1, 0.56), (-0.24 + k * 0.08, -1.75, 1.18), "button", 0, 1))
    p.append(box((1.0, 1.0, 0.4), (0, 0.7, 0.95), "tractorpaint", 0.08, 2))
    p.append(cyl(0.07, 1.0, (0.22, -0.9, 2.0), "steel", steps=12))
    p.append(box((0.62, 0.5, 0.1), (0, 0.72, 1.42), "leather", 0.04, 2))
    p.append(box((0.62, 0.1, 0.46), (0, 1.0, 1.66), "leather", 0.04, 2))
    p.append(tube([(0, -0.05, 1.5), (0, 0.22, 1.72)], 0.03, "steel", steps=6, sub=1))
    p.append(lathe([(0.23, -0.02), (0.26, 0), (0.23, 0.02)], (0, 0.24, 1.74), "button", 20, rot=(0.7, 0, 0)))
    for s in (-1, 1):
        for r, w, x, y in ((0.95, 0.42, 0.86, 0.75), (0.48, 0.24, 0.62, -1.25)):
            p.append(lathe([(0, -w / 2), (r * 0.58, -w / 2), (r * 0.6, -w * 0.4), (r * 0.74, -w * 0.52), (r * 0.94, -w * 0.46), (r, -w * 0.28), (r, w * 0.28), (r * 0.94, w * 0.46), (r * 0.74, w * 0.52), (r * 0.6, w * 0.4), (r * 0.58, w / 2), (0, w / 2)], (s * x, y, r), "rubber", 26, "X"))
            p.append(lathe([(0, -w * 0.53), (r * 0.58, -w * 0.5), (r * 0.58, w * 0.5), (0, w * 0.53)], (s * x, y, r), "hazard", 20, "X"))
            for k in range(16):
                a = k * 2 * pi / 16
                p.append(box((w * 0.9, r * 0.13, 0.06), (s * x, y + math.cos(a) * r, r + math.sin(a) * r), "rubber", 0, 1, rot=(a - pi / 2, 0, 0.4 * s)))
        p.append(box((0.44, 1.5, 0.07), (s * 0.86, 0.75, 1.98), "tractorpaint", 0.03, 2))
        p.append(cyl(0.13, 0.12, (s * 0.36, -1.76, 1.62), "lamp", axis="Y", steps=14))
    return join(p, "tractor")


def duck():
    p = [ball(0.2, (0, 0, 0.12), "cream", (0.85, 1.45, 0.75), 2), ball(0.12, (0, -0.24, 0.36), "duckhead", (0.95, 1.05, 1), 2)]
    p.append(tube([(0, -0.18, 0.18), (0, -0.23, 0.3)], 0.07, "duckhead", steps=8, sub=1))
    p.append(ball(0.06, (0, -0.37, 0.34), "beak", (1.1, 1.4, 0.4), 1))
    p.append(lathe([(0.08, 0), (0, 0.2)], (0, 0.24, 0.16), "cream", 6, rot=(-1.0, 0, 0)))
    return join(p, "duck")


def scarepost():
    """A plain field scarecrow, arms out, for the crops."""
    p = [cyl(0.05, 2.6, (0, 0, 1.2), "post", steps=8), cyl(0.045, 1.9, (0, 0, 1.75), "post", axis="X", steps=8)]
    p.append(box((0.55, 0.3, 0.8), (0, 0, 1.5), "denim", 0.1, 2, taper=(0.9, 0.9)))
    for s in (-1, 1):
        p.append(box((0.62, 0.24, 0.26), (s * 0.5, 0, 1.75), "denim", 0.08, 2))
        p.append(straw((s * 0.86, 0, 1.75), (s, 0, -0.15), 12, 0.3, 0.45, seed=5 + s, thick=0.012))
    p.append(ball(0.22, (0, 0, 2.15), "sack", (1, 0.95, 1.1), 2))
    p.append(lathe([(0.46, 0), (0.24, 0.05), (0.2, 0.3), (0, 0.33)], (0, 0, 2.3), "straw", 14))
    p.append(straw((0, 0, 1.12), (0, 0, -1), 14, 0.3, 0.4, seed=9, thick=0.012))
    return join(p, "scarepost")


def feather(root, way, long, wide, material, curl=0.5, seed=1):
    """A long feather of painted board, bent over at the tip."""
    way = Vector(way).normalized()
    side = way.cross(Vector((1, 0, 0)))
    side = Vector((1, 0, 0)) if side.length < 0.1 else Vector((1, 0, 0))
    down = way.cross(side).normalized()
    bm = bmesh.new()
    rows = []
    for k in range(9):
        t = k / 8
        mid = Vector(root) + way * long * t + down * curl * long * t * t
        half = wide * (0.32 + 1.5 * t * (1 - t) + 0.34 * t) * (0.25 if k == 8 else 1)
        rows.append([bm.verts.new(mid - side * half - down * 0.12 * half), bm.verts.new(mid + down * 0.1 * wide), bm.verts.new(mid + side * half - down * 0.12 * half)])
    for a, b in zip(rows, rows[1:]):
        for k in range(2):
            bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    ob = _finish(bm, "feather", material)
    mod = ob.modifiers.new("solid", "SOLIDIFY")
    mod.thickness = 0.12
    mod.offset = 0
    bake_mods(ob)
    shade(ob, 40)
    return ob


def harvestcock():
    """The harvest cock: the last sheaves of every summer bound into a bird as high as a house."""
    r = random.Random(17)
    p = [box((9.4, 7.0, 0.5), (0, 0.6, 0.3), "wood", 0.06, 1), box((8.0, 5.6, 0.5), (0, 0.6, 0.8), "wood", 0.06, 1)]
    for s in (-1, 1):
        p.append(tube([(s * 1.25, 0.5, 0.9), (s * 1.3, 0.3, 2.6), (s * 1.2, 0.6, 4.6)], 0.3, "hazard", 10, radii=[0.3, 0.26, 0.42], sub=4))
        for a in (-0.7, 0, 0.7, 3.14):
            tip = (s * 1.25 + 1.35 * math.sin(a), 0.5 - 1.35 * math.cos(a), 1.12)
            p.append(tube([(s * 1.25, 0.5, 1.5), (s * 1.25 + 0.7 * math.sin(a), 0.5 - 0.7 * math.cos(a), 1.5), tip], 0.16, "hazard", 7, radii=[0.2, 0.16, 0.07], sub=3))
    # breast, back and neck, wound round with cord
    p.append(ball(1, (0, 0.5, 7.0), "thatch", (3.0, 3.9, 3.1), 4, wobble=0.03, seed=2))
    p.append(ball(1, (0, -1.5, 8.2), "thatch", (2.45, 2.5, 2.7), 3, wobble=0.03, seed=3))
    p.append(tube([(0, -1.6, 8.8), (0, -2.4, 11.0), (0, -2.5, 13.0), (0, -2.75, 14.6)], 1.6, "thatch", 18, radii=[2.25, 1.75, 1.35, 1.2], sub=5))
    p.append(ball(1, (0, -2.95, 15.0), "thatch", (1.35, 1.6, 1.4), 3, wobble=0.02, seed=5))
    for y, z, wide, tall, lean in ((-2.32, 10.7, 1.92, 1.92, 0.28), (-2.5, 12.6, 1.5, 1.5, 0.05), (0.9, 7.1, 3.12, 3.18, 1.5)):
        p.append(tube([(wide * math.cos(a), y + tall * math.sin(a) * math.cos(lean), z + tall * math.sin(a) * math.sin(lean)) for a in (2 * pi * k / 16 for k in range(16))], 0.13, "barnred", 7, closed=True, sub=3))
    for k in range(44):
        a = k * 2.4
        z = 10.2 + 0.055 * k
        p.append(straw((1.9 * math.cos(a), -2.2 + 1.8 * math.sin(a), z), (math.cos(a) * 0.5, math.sin(a) * 0.5, -1), 7, 1.7, 0.25, seed=300 + k, thick=0.07))
    # comb, beak, wattles, eyes
    for k, (y, z, high) in enumerate([(-3.9, 16.1, 1.15), (-3.35, 16.5, 1.75), (-2.65, 16.55, 2.0), (-1.95, 16.3, 1.6)]):
        p.append(ball(1, (0, y, z + high * 0.32), "hood", (0.28, 0.52, high * 0.72), 2, rot=(-0.25 + 0.2 * k, 0, 0)))
    p.append(lathe([(0.62, 0), (0.42, 0.7), (0.0, 1.75)], (0, -4.25, 15.0), "hazard", 12, rot=(pi / 2 + 0.22, 0, 0)))
    for s in (-1, 1):
        p.append(ball(1, (s * 0.34, -4.15, 13.75), "hood", (0.34, 0.4, 0.95), 2))
        p.append(ball(0.42, (s * 1.12, -3.5, 15.45), "cream", (0.55, 1, 1), 2))
        p.append(ball(0.24, (s * 1.32, -3.6, 15.47), "button", (0.6, 1, 1), 2))
        # wings of overlapping boards
        for row in range(3):
            for k in range(5 - row):
                at = (s * (2.75 + 0.12 * row), -0.9 + k * 0.95 + row * 0.35, 8.5 - row * 1.0)
                p.append(box((0.18, 1.12, 2.1), at, ("straw", "hazard", "barnred")[row], 0.09, 1, rot=(0.62 + 0.05 * k, s * 0.16, 0), taper=(1, 0.8)))
    # the tail, an armful of long feathers
    colours = ["duckhead", "canpaint", "duckhead", "tractorpaint", "barnred", "duckhead", "hazard", "canpaint", "duckhead"]
    for k, colour in enumerate(colours):
        lean = (k - 4) / 4
        p.append(feather((lean * 0.9, 3.4, 8.3), (lean * 0.62, 0.85 - 0.25 * abs(lean), 1.0 + 0.25 * (1 - abs(lean))), 8.6 - 1.7 * abs(lean) + r.random() * 0.5, 0.95, colour, 0.42, k))
    return join(p, "harvestcock")


def strawheron():
    """The straw heron of the fen. He stands in the water at dusk and carries the first lamp."""
    r = random.Random(23)
    p = []
    for s, knee in ((-1, -0.25), (1, 0.55)):
        p.append(tube([(s * 0.75, 0.5, -0.6), (s * 0.72, 0.4 + knee, 3.6), (s * 0.6, 0.7, 7.0)], 0.2, "hazard", 9, radii=[0.17, 0.24, 0.34], sub=5))
        p.append(ball(0.34, (s * 0.72, 0.42 + knee, 3.6), "hazard", sub=2))
    p.append(ball(1, (0, 0.9, 8.2), "thatch", (1.75, 3.5, 1.85), 4, rot=(0.3, 0, 0), wobble=0.03, seed=2))
    p.append(tube([(0, -1.0, 8.6), (0, -3.1, 10.3), (0, -2.9, 12.4), (0, -1.9, 14.0), (0, -2.5, 15.5)], 0.8, "thatch", 14, radii=[1.65, 1.0, 0.74, 0.64, 0.66], sub=6))
    p.append(ball(1, (0, -2.9, 15.8), "thatch", (0.72, 1.25, 0.74), 3, seed=4))
    for y, z, wide, lean in ((-3.1, 10.6, 1.0, 1.2), (-2.65, 12.9, 0.78, 0.3)):
        p.append(tube([(wide * math.cos(a), y + wide * math.sin(a) * math.sin(lean), z + wide * math.sin(a) * math.cos(lean) * 0.4) for a in (2 * pi * k / 12 for k in range(12))], 0.1, "denim", 7, closed=True, sub=3))
    p.append(lathe([(0.34, 0), (0.26, 1.2), (0.0, 4.0)], (0, -3.95, 15.75), "hazard", 10, rot=(pi / 2 + 0.05, 0, 0)))
    for s in (-1, 1):
        p.append(ball(0.21, (s * 0.6, -3.3, 16.0), "windowlit", (0.6, 1, 1), 2))
        for row, colour in enumerate(("slate", "denim", "cream")):
            for k in range(5 - row):
                p.append(box((0.16, 1.15, 2.2), (s * (1.66 + 0.1 * row - 0.05 * k), -0.6 + k * 0.95 + row * 0.5, 8.9 - row * 0.85 - k * 0.2), colour, 0.08, 1, rot=(0.95, s * 0.12, 0), taper=(1, 0.75)))
        p.append(feather((s * 0.12, -2.2, 16.2), (s * 0.1, 1.0, 0.12), 3.6, 0.2, "slate", 0.3, 3))
    for k in range(5):
        p.append(feather(((k - 2) * 0.35, 3.6, 7.6), ((k - 2) * 0.16, 1.0, -0.42), 3.4 - 0.4 * abs(k - 2), 0.55, "slate" if k % 2 else "denim", 0.2, k))
    for k in range(16):
        a = (k / 15 - 0.5) * 2.6
        p.append(straw((1.1 * math.sin(a), -2.3 - 0.5 * math.cos(a), 9.6 - 0.02 * k), (0.4 * math.sin(a), -0.35, -1), 8, 2.1, 0.22, seed=400 + k, thick=0.06))
    # the lamp hangs from his bill
    p.append(tube([(0, -7.3, 15.6), (0, -7.35, 14.7), (0, -7.3, 13.9)], 0.05, "twine", 6, sub=3))
    p.append(lathe([(0, 1.35), (0.5, 1.3), (1.05, 0.75), (1.25, 0), (1.05, -0.75), (0.5, -1.3), (0, -1.35)], (0, -7.3, 12.5), "lanternglow", 20))
    for z, wide in ((1.3, 0.55), (-1.3, 0.55)):
        p.append(cyl(wide, 0.24, (0, -7.3, 12.5 + z), "post", steps=16))
    for z in (-0.8, -0.27, 0.27, 0.8):
        wide = 1.27 * math.sqrt(max(0.1, 1 - (z / 1.5) ** 2))
        p.append(tube([(wide * math.cos(a), -7.3 + wide * math.sin(a), 12.5 + z) for a in (2 * pi * k / 14 for k in range(14))], 0.045, "hazard", 5, closed=True, sub=2))
    return join(p, "strawheron")


def strawhare():
    """The straw hare of the meadow, sitting up with a daisy as tall as himself. One ear never stands."""
    p = [box((9.0, 8.6, 0.5), (0, 0.2, 0.3), "wood", 0.06, 1), box((7.6, 7.2, 0.5), (0, 0.2, 0.8), "wood", 0.06, 1)]
    p.append(ball(1, (0, 0.8, 5.0), "thatch", (2.75, 3.0, 4.4), 4, rot=(0.12, 0, 0), wobble=0.03, seed=2))
    p.append(ball(1, (0, -0.6, 7.3), "straw", (2.1, 2.0, 2.9), 3, wobble=0.03, seed=3))
    p.append(ball(1, (0, 3.9, 2.5), "cream", (1.25, 1.2, 1.2), 3, wobble=0.09, seed=8))
    for s in (-1, 1):
        p.append(ball(1, (s * 2.15, 1.0, 3.1), "thatch", (1.55, 2.9, 2.35), 3, wobble=0.03, seed=4 + s))
        p.append(ball(1, (s * 2.0, -2.5, 1.65), "straw", (0.85, 2.3, 0.65), 3, seed=6 + s))
        p.append(ball(0.2, (s * 1.02, -3.02, 12.55), "button", (0.6, 0.8, 1.15), 2))
        p.append(ball(0.36, (s * 0.98, -2.9, 12.5), "cream", (0.6, 0.75, 1.25), 2))
        p.append(ball(0.42, (s * 1.12, -2.85, 11.55), "blush", (0.7, 0.5, 0.8), 2))
        for k in range(3):
            p.append(straw((s * 0.6, -3.75, 11.15 + 0.16 * k), (s, -0.25, -0.12 + 0.2 * k), 3, 1.9, 0.12, seed=500 + k + 9 * s, thick=0.045))
    # head, muzzle, two teeth, ears
    p.append(ball(1, (0, -1.35, 11.9), "thatch", (1.65, 2.05, 1.7), 4, wobble=0.02, seed=5))
    p.append(ball(1, (0, -3.0, 11.3), "cream", (0.95, 0.95, 0.72), 3))
    p.append(ball(0.3, (0, -3.9, 11.72), "hood", (1.2, 0.8, 0.8), 2))
    p.append(box((0.52, 0.14, 0.62), (0, -3.72, 10.6), "cream", 0.05, 1))
    p.append(tube([(0.7, -0.9, 13.2), (0.95, -0.7, 15.4), (1.15, -0.6, 17.6), (1.2, -0.7, 19.4)], 0.6, "thatch", 14, radii=[0.5, 0.82, 0.74, 0.1], sub=6))
    p.append(tube([(0.74, -1.35, 13.6), (0.97, -1.28, 15.4), (1.15, -1.16, 17.4), (1.18, -0.98, 18.5)], 0.4, "blush", 10, radii=[0.12, 0.44, 0.38, 0.05], sub=5))
    p.append(tube([(-0.7, -0.9, 13.2), (-1.05, -0.8, 15.3), (-1.7, -0.95, 17.0), (-3.0, -1.35, 17.1), (-3.9, -1.75, 15.6)], 0.6, "thatch", 14, radii=[0.5, 0.8, 0.7, 0.68, 0.12], sub=6))
    # cord at neck and waist, tufts at the breast
    for y, z, wide, deep in ((-0.95, 10.2, 1.72, 1.72), (0.75, 4.6, 2.84, 3.12)):
        p.append(tube([(wide * math.cos(a), y + deep * math.sin(a), z) for a in (2 * pi * k / 18 for k in range(18))], 0.15, "barnred", 7, closed=True, sub=3))
    for k in range(34):
        a = -pi / 2 + (k / 33 - 0.5) * 4.6
        p.append(straw((1.6 * math.cos(a), -0.9 + 1.6 * math.sin(a), 10.0), (math.cos(a) * 0.55, math.sin(a) * 0.55, -1), 6, 1.5, 0.25, seed=540 + k, thick=0.06))
    # both arms round the stalk of the daisy
    p.append(tube([(3.0, -3.7, 0.9), (2.7, -3.75, 5.0), (2.7, -3.8, 8.4), (3.5, -3.9, 11.4), (5.0, -4.0, 14.2)], 0.2, "duckhead", 9, radii=[0.26, 0.22, 0.2, 0.19, 0.18], sub=5))
    p.append(tube([(1.75, -1.0, 8.7), (2.75, -2.4, 7.6), (2.7, -3.75, 7.8)], 0.6, "thatch", 12, radii=[0.85, 0.62, 0.55], sub=5))
    p.append(tube([(-1.75, -1.0, 8.6), (-1.5, -3.1, 7.0), (0.6, -4.0, 6.5), (2.5, -4.1, 6.7)], 0.6, "thatch", 12, radii=[0.85, 0.66, 0.56, 0.5], sub=5))
    for k in range(13):
        a = 2 * pi * k / 13
        p.append(ball(1, (5.0 + 1.95 * math.cos(a), -4.15, 14.5 + 1.95 * math.sin(a)), "cream", (1.15, 0.14, 0.46), 2, rot=(0, -a, 0)))
    p.append(ball(1, (5.0, -4.3, 14.5), "hazard", (1.0, 0.5, 1.0), 3))
    for s in (-1, 1):
        p.append(ball(1, (2.8 + s * 1.0, -3.75, 3.4 + 0.8 * s), "duckhead", (1.15, 0.12, 0.4), 2, rot=(0, -s * 0.6, 0)))
    return join(p, "strawhare")


made = [bigbarn(), elevator(), watertower(), balepile(), squarestack(), sunflower(), lavender(), cattails(), patchpumpkin(), *watermill(), stilthouse(), willow(), rowboat(), grandstand(), tractor(), duck(), scarepost(), harvestcock(), strawheron(), strawhare()]
REACH = {"harvestcock": 1.8, "strawhare": 1.8, "strawheron": 1.4, "bigbarn": 2.6, "elevator": 2.0, "watertower": 1.0, "watermill": 1.6, "stilthouse": 1.2, "willow": 1.4, "grandstand": 1.2, "tractor": 0.5, "watermill_wheel": 0.5, "balepile": 0.7, "squarestack": 0.6}
AIRY = {"watermill_wheel", "duck"}
for ob in made:
    soot([ob], reach=REACH.get(ob.name, 0.25), rays=16 if ob.name in ("bigbarn", "elevator", "willow", "harvestcock", "strawheron", "strawhare") else 24, floor=None if ob.name in AIRY else 0.0)
export(sys.argv[sys.argv.index("--") + 1])
print("faces", {o.name: len(o.data.polygons) for o in made})
