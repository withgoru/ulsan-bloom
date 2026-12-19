"""A fictional coastal works for the aerial sequence. Dimensions in metres,
Y up. Only the movie asset is loaded by the game, never this geometry.
"""

from collections import defaultdict
from math import cos, hypot, pi, sin, tau
from random import Random

rng = Random(1962)
pick = rng.choice
rand = rng.uniform
unit = rng.random
instances = defaultdict(list)
lamps, vapour = [], []

# Colour values describe reflectance. Lamps use linear RGB and their own flux.
steel = (0.31, 0.35, 0.39)
silver = (0.69, 0.71, 0.72)
alloy = (0.5, 0.52, 0.54)
charcoal = (0.102, 0.128, 0.16)
paint = (0.77, 0.75, 0.70)
brick = (0.48, 0.077, 0.04)
canary = (0.88, 0.46, 0.047)
concrete = (0.34, 0.34, 0.33)
gold = (1.0, 0.585, 0.205)
sodium = (1.0, 0.188, 0.029)
white = (1.0, 0.823, 0.535)
blue = (0.471, 0.741, 1.0)
mint = (0.16, 1.0, 0.582)
red = (1.0, 0.013, 0.004)
light = (0.83, 0.94, 1)
ground = (0.065, 0.084, 0.11)


def tone(col, f):
    return tuple(k * f for k in col)


def box(x, y, z, w, h, d, col=steel, mode=0, speed=0):
    instances["box"].append((x, y, z, w, 0, 0, 0, h, 0, 0, 0, d, *col, mode, speed))


def vertical(x, z, low, high, r, col=alloy, smooth=12, mode=0):
    instances[smooth].append((x, (low + high) / 2, z, r, 0, 0, 0, high - low, 0, 0, 0, r, *col, mode, 0))


def dome(x, y, z, a, b, c, col=alloy, mode=0):
    instances["sphere"].append((x, y, z, a, 0, 0, 0, b, 0, 0, 0, c, *col, mode, 0))


def beam(a, b, r, col=steel, sides="box", mode=0):
    # Two normalised directions perpendicular to the segment.
    x, y, z = a
    dx, dy, dz = b[0] - x, b[1] - y, b[2] - z
    w = hypot(dx, dz)
    n = hypot(w, dy)
    if n == 0:
        return
    u, v = (dz / w, -dx / w) if w else (1, 0)
    instances[sides].append(
        (
            x + dx * 0.5,
            y + dy * 0.5,
            z + dz * 0.5,
            u * r,
            0,
            v * r,
            dx,
            dy,
            dz,
            -v * dy * r / n,
            -w * r / n,
            u * dy * r / n,
            *col,
            mode,
            0,
        )
    )


def tube(a, b, r, col=alloy, sides=10):
    beam(a, b, r, col, sides)


def route(points, r, col=silver, bend=1.35):
    # Quarter turns in pipe runs use tangent arcs instead of kinked joints.
    start = points[0]
    for a, b, c in zip(points, points[1:], points[2:]):
        da, dc = [tuple(j - i for i, j in zip(b, p)) for p in (a, c)]
        turn = min(bend, hypot(*da) * 0.48, hypot(*dc) * 0.48)
        x = tone(da, turn / hypot(*da))
        y = tone(dc, turn / hypot(*dc))
        for i in range(8):
            u = i * pi / 14
            end = tuple(k + m * (1 - sin(u)) + n * (1 - cos(u)) for k, m, n in zip(b, x, y))
            tube(start, end, r, col, 16)
            start = end
    tube(start, points[-1], r, col, 16)


def lamp(x, y, z, col=white, flux=1, size=0.28, pulse=0, speed=0):
    lamps.append((x, y, z, *col, flux, size, pulse, speed))


def stack(x, z, h, r, stripe=True, plume=False):
    vertical(x, z, 0, h, r, paint, 24, 1)
    if stripe:
        for i in range(3):
            top = h - i * h * 0.175
            vertical(x, z, top - h * 0.087, top, r + 0.03, brick, 24)
    for f in [0.385, 0.71, 0.94, 0.997]:
        y = h * f
        vertical(x, z, y - 0.22, y, r + 0.31, charcoal, 24)
        if f != 0.997:
            vertical(x, z, y, y + 0.75, r + 0.26, steel, 24, 4)
    box(x + 0.34, h * 0.5, z + r, 0.25, h, 0.22, charcoal)
    for f in [0, 2.3, 4.4]:
        lamp(
            x + cos(f) * r,
            h + 0.18,
            z + sin(f) * r,
            red,
            0.75,
            0.4,
            h * 0.017 + 1.1 + abs(x * 0.097 + z * 0.153),
        )
    if plume:
        vapour.append((x, h, z, r * (1.34 if x == 32 else (0.87 + 0.31 * (x % 5) / 5))))


def rails(x, z, y, w, d, detail):
    for side in [-1, 1]:
        for i in [0.55, 1]:
            box(x, y + i, z + d * side / 2, w, 0.048, 0.047, canary)
            box(x + w * side / 2, y + i, z, 0.048, i * 0.012 + 0.037, d, canary)
        for i in range(detail + 1):
            box(x + w * (i / detail - 0.5), y + 0.5, z + d * side / 2, 0.048, 1, 0.049, canary)
        for i in range(1, 4):
            box(x + w * side / 2, y + 0.5, z + d * (i / 4 - 0.5), 0.05, 1, 0.05, canary)


def vessel(x, z, h, r, low=0, close=False, col=silver):
    vertical(x, z, low, low + h, r, col, 24, 1)
    dome(x, low + h, z, r, 0.47 * r, r, col)
    vertical(x, z, low, low + h * 0.1, r + 0.12, charcoal)
    for i in range(1, 6):
        k = low + h * i / 5.25
        vertical(x, z, k - 0.09, k + 0.02, r + 0.13, steel, 24)
    if close:
        tube((x + r + 0.27, low, z), (x + r + 0.27, low + h + 1.2, z), 0.14)
        box(x - 0.18, low + h / 2, z + r + 0.063, 0.22, h, 0.18, steel)
        for j in range(2, int(h), 2):
            box(x, low + j, z + r + 0.14, 1.32, 0.08, 0.08, charcoal)


def column(x, z, h, r, colour, near=False):
    vessel(x, z, h, r, close=near)
    # Platforms are perforated rather than solid cylinders.
    n = int(h / 6.5)
    for i in range(n):
        y = (i + 1) * h / n
        lift = 1.06 if near else 0.68
        vertical(x, z, y - 0.22, y, r + lift, steel, 24)
        vertical(x, z, y, y + 0.92, r + lift - 0.035, canary, 24, 4)
        if i % 2 == 0 or near:
            yaw = (i * 2.72 + z) * 0.8
            lamp(
                x + (r + 0.74) * cos(yaw), y - 0.54, z + (r + 0.74) * sin(yaw), colour, rand(0.45, 1.15), 0.21
            )
    if near:
        # Access cage and external risers
        for k in [-1, 1]:
            box(x + k * 0.195, h * 0.5, z + r + 1.0, 0.06, h + 0.7, 0.065, steel)
        for i in range(1, int(h * 2.8) + 1):
            box(x, i / 2.8, z + r + 1.0, 0.46, 0.046, 0.065, charcoal)
        for i in range(3):
            x1 = x + r + 1.25 + i * 0.55
            y = h * (0.63 + 0.14 * i)
            route([(x, y, z), (x1, y, z), (x1, 1.2 + i, z), (x + 6, 1.2 + i, z)], 0.215, alloy)
    if h > 41:
        lamp(x, h + 1, z, red, 0.76, 0.29, h * 0.139)


def stairs(x, y, z, width, rise, direction):
    for k in [-0.54, 0.54]:
        a, b = (x - direction * width * 0.5, y, z + k), (x + direction * width * 0.5, y + rise, z + k)
        beam(a, b, 0.16, charcoal)
        beam((a[0], y + 0.91, z + k), (b[0], y + rise + 0.91, z + k), 0.065, canary)
    for k in range(17):
        x1 = x + direction * width * (k / 16 - 0.5)
        box(x1, y + k / 16 * rise, z, width / 16, 0.085, 1.17, alloy)
        if k % 4 == 0:
            box(x1, y + k / 16 * rise + 0.48, z + 0.54, 0.058, 0.96, 0.058, canary)


def frame(x, z, bays, floors, col, near=False):
    """Open process structure with diagonal braces, landings and switchbacks."""
    h = 5.65
    w, d = bays * 6, 11
    for i in range(bays + 1):
        for k in [-1, 1]:
            box(x + i * 6 - w / 2, floors * h * 0.5, z + k * d / 2, 0.34, h * floors + 0.27, 0.33, steel)
    for j in range(floors):
        y = (j + 1) * h
        for k in [-1, 1]:
            box(x, y, z + k * d / 2, w + 0.6, 0.426, 0.36, charcoal)
            for i in range(bays):
                xx = x + i * 6 - w / 2
                if i == 0 or i == bays - 1 or j % 2 == 0:
                    beam((xx, y - h, z + k * d / 2), (xx + 6, y, z + k * d / 2), 0.18, steel)
                    if near or i == 0:
                        beam((xx + 6, y - h, z + k * d / 2), (xx, y, z + k * d / 2), 0.16, charcoal)
            beam((x + k * w / 2, y - h, z - d / 2), (x + k * w / 2, y, z + d / 2), 0.22, steel)
            beam((x + k * w / 2, y, z - d / 2), (x + k * w / 2, y - h, z + d / 2), 0.22, steel)
        box(x, y + 0.11, z, w + 0.66, 0.16, d + 0.95, steel)
        if near:
            rails(x, z, y + 0.2, w + 0.55, d + 0.88, bays * 3)
            stairs(x - w * 0.5 + 3, y - h + 0.28, z + d * 0.5 + 1, 5.48, h, 1 if j % 2 else -1)
            for i in range(bays * 2 + 1):
                box(x - w / 2 + i * 3, y - 0.16, z, 0.19, 0.23, d + 1.47, alloy)
            for k in [0, 1]:
                tube(
                    (x - w / 2 - 3, y - 0.55 - k * 0.36, z + 3.04),
                    (x + w / 2 + 3, y - 0.55 - k * 0.36, z + 3.04),
                    0.15,
                    silver,
                )
        for i in range(bays):
            xx = x + i * 6 - w / 2 + 3
            if unit() < 0.44:
                beam((xx - 2.1, y - 2.5, z + 2), (xx + 2.1, y - 2.5, z + 2), rand(0.55, 1.22), alloy, 12)
            else:
                vertical(xx, z + rand(-0.8, 1.3), y - h, y, rand(0.66, 1.45), alloy)
            if unit() < 0.83:
                lamp(
                    xx - 1.76,
                    y - 0.58,
                    z + d * 0.5 + rand(-1.82, 0.72),
                    pick([col, col, col, white]),
                    rand(0.6, 1.45),
                    0.215,
                )
            if unit() < 0.62:
                lamp(xx + 1.2, y - 0.48, z - d * 0.45, col, 0.63, 0.165)
            if near:
                for off in [-2.24, -1.73]:
                    vertical(xx + off, z + 3, y - h, y, 0.13, silver, 8)
                if unit() < 0.7:
                    tube((xx, y - 2.29, z), (xx, y - 2.29, z + 4.3), 0.235, paint)
        lamp(x + w * 0.5 + 0.25, y - 0.75, z + 0.8, col, rand(0.28, 0.86), 0.165)
    for i in range(bays):
        xx = x + i * 6 - w / 2 + 3
        if unit() < 0.56:
            vessel(xx, z, rand(2, 8), rand(0.76, 1.63), floors * h)
        if near:
            r = 0.32 if i % 2 else 0.175
            route([(xx + 2, 1, z + 6.0), (xx + 2, h * floors + 2, z + 6.0), (xx + 2, h * floors + 2, z)], r)
            for j in range(floors):
                yy = j * h + 1.68
                vertical(xx + 2, z + 6, yy, yy + 0.13, r + 0.135, steel, 16)


def rack(x, z, length, level=5.6, depth=3.65, along_z=False, near=False):
    """Shared pipe corridors and expansion loops."""

    def p(u, y, v):
        return (x + v, y, z + u) if along_z else (x + u, y, z + v)

    def bar(a, b, r, col=steel):
        beam(p(*a), p(*b), r, col)

    n = int(length / 9.5)
    for j in range(n + 1):
        u = length * (j / n - 0.5)
        for s in [-1, 1]:
            v = s * depth * 0.5
            bar((u, 0.1, v), (u, level, v), 0.225)
            if j < n:
                bar((u, level - 1.4, v), (u + length / n, level, v), 0.109)
        bar((u, level - 0.26, -depth * 0.62), (u, level - 0.26, depth * 0.62), 0.28)
        if j % 2 == 0:
            lamp(*p(u, level - 0.68, depth * 0.54), pick([white, white, gold]), 0.52, 0.16)
    for i in range(5 if near else 3):
        v = depth * (i / (4 if near else 2) - 0.5)
        r = [0.38, 0.215, 0.25, 0.31, 0.235][i]
        y = level + r
        if near:
            pts = [p(-length * 0.5, y, v)]
            for u in [-31, 4.3, 36]:
                if abs(u) < length * 0.45:
                    pts.extend([p(u, y, v), p(u, y + 3.2, v), p(u + 5.6, y + 3.2, v), p(u + 5.6, y, v)])
            route(pts + [p(length * 0.5, y, v)], r, silver if i % 2 == 0 else alloy, 1.2)
            for u in range(int(-length * 0.49), int(length * 0.5), 8):
                tube(p(u, y, v), p(u + 0.175, y, v), r + 0.083, steel)
        else:
            tube(p(-length * 0.5, y, v), p(length * 0.5, y, v), r, silver, 8)


def tank(x, z, r):
    h = r * rand(1.15, 1.72)
    vertical(x, z, 0, h, r, paint, 48, 1)
    dome(x, h, z, r, r * 0.132, r, alloy)
    for k in [0.08, 0.73, 0.96]:
        vertical(x, z, h * k, h * k + 0.108, r + 0.07, steel, 48)
    vertical(x, z, h, h + 0.9, r, canary, 48, 4)
    # Stair climbing around the shell.
    for i in range(38):
        f, g = i / 38, (i + 1) / 38
        for r1, h1, sz in [(r + 0.38, 0, 0.56), (r + 0.66, 0.99, 0.084)]:
            beam(
                (x + r1 * sin(3 * f), h * f + h1, z + r1 * cos(3 * f)),
                (x + r1 * sin(3 * g), h * g + h1, z + r1 * cos(3 * g)),
                sz,
                steel,
            )
    box(x, h + 0.39, z, 1, 0.44, r * 2, charcoal)
    for i in range(3):
        vertical(x, z, 1 + i * 3.91, 1.27 + i * 3.91, r + 0.04, steel, 48)
    for a in [0.75, 3.9]:
        lamp(x + (r + 0.24) * cos(a), h + 0.62, z + (r + 0.24) * sin(a), pick([white, white, blue]), 1.175)
    lamp(x + 1, 3, z + r + 1.1, white, 0.81)
    lamp(x + r + 0.96, 3.7, z + 1.74, gold, 1.61)
    lamp(x + r - 0.37, h - 1.58, z - 4, light, 1.24)


def depot(x, z, w, h, d, col):
    box(x, h / 2, z, w, h, d, pick([concrete, alloy, steel]), 2)
    # Corrugated steel roofs and translucent clerestories.
    box(x, h + 0.15, z, w + 0.77, 0.31, d + 0.85, col, 2)
    if d > 11:
        for j in [-1, 1]:
            box(x, h + 0.44, z + j * d * 0.225, w * 0.83, 0.26, 0.83, alloy)
    for i in range(int(w * 0.23)):
        x1 = x - w / 2 + 2 + i * 4.2
        box(
            x1,
            h * 0.72,
            z + d * 0.5,
            2.83,
            0.97,
            0.1,
            tone(pick([white, gold, blue]), rand(0.21, 0.96)) if unit() < 0.45 else charcoal,
            3 if unit() < 0.5 else 0,
        )
        if i % 4 == 0:
            box(x1, 2.1, z + d * 0.5, 3.1, 4.2, 0.27, charcoal)
            lamp(x1, h * 0.69, z + d * 0.5 + 0.69, pick([white, blue, light]), 0.85, 0.25)
    for i in range(round(d * 0.09)):
        box(x + w * 0.5, h * 0.52, z - d * 0.5 + 3 + i * 10, 0.32, h * 0.86, 4.33, steel)
    lamp(x + w * 0.5 + 0.68, h - 0.92, z - 1, pick([light, white, blue]), 1.35, 0.34)


def district():
    # Main structure, looped relief riser and distillation columns.
    frame(-18, 0, 5, 6, white, True)
    frame(6, -1, 3, 4, white, True)
    frame(39, -7, 3, 3, gold, True)
    for x, z, h, r in [
        (-39, 3, 32, 2.12),
        (-29, -9, 47, 1.45),
        (-8, -8, 45, 1.35),
        (21, 1, 36, 2.53),
        (31, -1, 29, 1.53),
        (46, 6, 24, 2.06),
    ]:
        column(x, z, h, r, white, True)
    route([(21, 34, 1), (21, 46, 1), (27, 46, 1), (27, 25, 1), (35, 25, 1)], 1.035, silver, 3)
    for k in range(26, 45, 2):
        vertical(27, 1, k, k + 0.11, 1.12, steel, 24)
    for k in [3.4, 9.4, 15.4, 21.4]:
        tube((-44, k, 7), (15, k, 7), 0.25, alloy)
    for i in range(9):
        x = i * 6 - 35
        r = rand(0.2, 0.53)
        h = pick([9, 13, 19, 25, 32]) if x < 0 else pick([9, 15, 21])
        route([(x, 5.86, 23), (x, 5.86, 10), (x, h, 10), (x, h, 4)], r)
        for j in range(8, h, 5):
            vertical(x, 10, j, j + 0.14, r + 0.11, steel, 16)
        box(x, 3.12, 15, 0.21, 6.24, 0.21)
        lamp(x + 0.42, 6.6, 15, pick([white, gold]), 0.65, 0.26)
    rack(0, 23, 147, 5.54, 4, False, True)
    stack(32, -14, 32, 2.82, False, True)
    stack(48, -17, 32, 1.54, False, True)
    stack(-55, -17, 48, 1.32, True)
    for x, z in [
        (-89, -148),
        (-41, -130),
        (59, -116),
        (90, -80),
        (10, -106),
        (-192, -90),
        (-224, -193),
        (-217, 68),
        (-287, 32),
        (-129, -291),
        (-307, -227),
        (-127, 42),
        (-30, -340),
        (92, -323),
    ]:
        stack(x, z, rand(54, 96), rand(1.4, 2.87), True, unit() < 0.33)
    for i in range(3):
        stack(142 + i * 14, -232, 89, 2.1, True, i == 0)
    # Secondary units. Keep the corridors in front of the main frame open.
    for z in [-373, -304, -231, -155, -89, -43, 10, 75, 129]:
        for x in [-323, -252, -192, -132, -79, -26, 32, 88, 146]:
            if z >= 10 and (-60 < x < 62 or x >= 88) or z > 10 and x > -200:
                continue
            if z == -89 and x == 146:
                continue
            if x <= -64:
                col = pick([sodium, sodium, gold])
            else:
                col = pick([light, mint, mint, white])
            h = rng.randint(2, 6)
            X, Z = x + rand(-7, 7), z + rand(-4, 4)
            if unit() < 0.17:
                depot(X, Z, 34, rand(9, 21), 26, pick([alloy, steel]))
            else:
                frame(X, Z, rng.randint(2, 5), h, col)
                for i in range(3):
                    column(X - 19 + i * 5.85, Z - 14, rand(16, 58), rand(1.02, 1.91), col)
                if unit() > 0.7:
                    stack(X + 15, Z - 11, rand(25, 42), rand(0.9, 1.67), False, True)
            for i in range(5):
                lamp(X + rand(-19, 19), rand(3.45, 8), Z + rand(-19, 18), col, rand(0.63, 1.67), 0.28)
    for x in [-164, -57, 63, 118]:
        rack(x, -154, 394, 5.8, 4, True)
    for z in [-339, -259, -191, -114, -18, 64]:
        rack(-75, z, 480, 5.8)
    for z in [-70, -38, -6, 26, 90, 122]:
        for x in [82, 112, 143]:
            tank(x, z, rand(8.6, 12.1))
    # Prominent white spheres on piers.
    for x in [-93, -74, -55]:
        dome(x, 10, 79, 7.35, 7.35, 7.35, paint)
        vertical(x, 79, 9.73, 10, 7.66, steel, 36)
        vertical(x, 79, 16.76, 17.68, 3.6, canary, 24, 4)
        lamp(x + 2, 17, 83, light, 0.44, 0.18)
        for i in range(8):
            vertical(x + 6.96 * cos(i * tau / 8), 79 + 6.96 * sin(i * tau / 8), 0, 10, 0.32, charcoal)
        lamp(x - 2.4, 3.4, 87, light, 1.32)
    for x in [-9, 8, 25, 42]:
        vessel(x, 81, 11, 7, 0, False, paint)
        lamp(x + 4, 12, 85, light, 1.37)


def highway(z, w, lane=0):
    box(-132, 0.13, z, 644, 0.15, w, ground)
    for k in range(-2, 3):
        offset = z + k * w * 0.225
        if abs(k) == 2:
            box(-132, 0.25, offset, 644, 0.12, 0.4, alloy)
        else:
            for x in range(-450, 182, 9):
                box(x, 0.218, offset, 4, 0.016, 0.106, silver)
    for x in range(-412, 182, 27):
        for s in [-1, 1]:
            offset = z + s * w * 0.478
            vertical(x, offset, 0, 7, 0.095, charcoal, 6)
            beam((x, 7, offset), (x, 7.25, offset - s * 2.2), 0.125)
            lamp(x, 7.18, offset - s * 2.2, pick([sodium, sodium, gold]), 1.36, 0.27)
    for i in range(40):
        s = pick([-1, 1])
        offset = z + s * w * pick([0.115, 0.33])
        speed = s * (10.4 + lane + unit() * 5)
        x = rand(-448, 176)
        box(x, 0.8, offset, 4.28, 1.22, 1.95, pick([alloy, steel, charcoal, brick]), 0, speed)
        box(x, 1.63, offset, 2.69, 0.6, 1.77, charcoal, 0, speed)
        for f in [-1, 1]:
            for k in [-1, 1]:
                lamp(x + f * s * 2.24, 0.95, offset + k * 0.65, white if f > 0 else red, 0.79, 0.25, 0, speed)


def coast():
    box(-1024, -0.6, -358, 2418, 1.2, 2156, (0.19, 0.188, 0.203), 2)
    box(-97, -1, -300, 569, 1.7, 1249, concrete)
    for i in range(-791, 309, 11):
        box(187.7, -0.88, i, 1.4, 1.46, 1.4, charcoal)
    for i in range(-773, 309, 18):
        vertical(180, i, 0, 6, 0.125, charcoal, 8)
        lamp(180, 6, i, pick([gold, white, white]), 1.38, 0.28)
    for x in [-121, -65, 60, 164]:
        box(x, 0.04, -187, 8, 0.075, 981, ground)
        for z in range(-511, 252, 19):
            vertical(x - 3, z, 0, 5, 0.095, charcoal, 6)
            lamp(x - 3, 5, z, pick([gold, sodium]), 0.84)
    for x in [-290, -245, -208, -170, -98, -54, -13, 24, 92, 129]:
        for z in [117, 155, 216, 254]:
            if z < 150 and (x > 61 or x < -160):
                continue
            depot(
                x,
                z,
                rand(24, 36),
                rand(5.9, 14),
                rand(15, 26),
                pick([(0.059, 0.182, 0.363), (0.155, 0.234, 0.346), steel, steel, brick]),
            )
    highway(186, 15.6)
    highway(45, 10.4, 1)
    # Loading piers.
    for z in [-336, -157, 165]:
        box(231, 0.26, z, 95, 0.56, 7.5, steel)
        box(275, 0.38, z, 9, 0.55, 66, concrete)
        rack(231, z, 92, 3.9)
        for i in range(9):
            vertical(189 + i * 11, z, -2, 0, 0.48)
        for i in range(-2, 3):
            vertical(277, z + i * 14, -2, 6.4, 0.25, steel)
            lamp(277, 6.42, z + i * 14, white, 1.48)
        for k in [-1, 0, 1]:
            route(
                [(271, 0.66, z + k * 6), (271, 11, z + k * 6), (275, 11, z + k * 6), (280, 6, z + k * 6)],
                0.4,
                alloy,
            )
    for i in range(480):
        x = rand(-362, 146)
        z = pick([rand(168, 173), rand(195, 201), rand(235, 240), rand(278, 289)])
        h = rand(1.9, 5.8)
        dome(x, 0.6 * h, z, h * 0.644, h * 0.66, h * 0.724, (0.027, 0.091, 0.062))
    # Distant skyline and city lights across the bay.
    for i in range(520):
        x, z = rand(-1194, 930), rand(-1362, -689)
        if i % 2:
            x, z = rand(-1303, -404), rand(-680, 311)
        h = rand(8.32, 34) if unit() < 0.91 else rand(36, 64)
        w = rand(12, 28)
        box(x, h * 0.5, z, w, h, 16, pick([steel, alloy, concrete]), 5)
        for k in range(7):
            lamp(
                x + rand(-22, 22),
                rand(6, 18),
                z + rand(-21, 21),
                pick([white, blue, white, gold, sodium, mint]),
                rand(0.47, 1.98),
                0.58,
            )
        if unit() < 0.21:
            h = rand(30, 78)
            vertical(x, z, 0, h, 1.78, steel, 8)
            lamp(x, h + 0.8, z, red, 0.53, 0.77, 1 + unit() * 4)
    for i in range(390):
        x, z = rand(-519, 161), rand(-634, -393)
        if i % 2:
            x, z = rand(-660, -356), rand(-387, 294)
        h = rand(7, 28)
        if i % 6:
            box(x, h / 2, z, rand(4, 16), h, rand(4, 18), steel, 5)
        else:
            column(x, z, h * 2.2, 1.89, white)
        for k in range(4):
            lamp(
                x + rand(-11, 10),
                rand(3, h),
                z + rand(-21, 19),
                pick([blue, gold, gold, white, mint]),
                rand(0.67, 1.68),
                0.48,
            )


def assemble():
    district()
    coast()
    detail()
    return instances, lamps, vapour


def detail():
    # The scale of the maintenance paths, valve runs and steelwork is most
    # visible on the second flight, a fraction of the distance to the coast.
    for i in range(13):
        x = -36 + i * 4.65
        y1 = rand(3.2, 6.8)
        y2 = rand(10.0, 20.5)
        box(x, 1.28, 17, 2.5, 2.56, 4.2, tone(alloy, rand(0.34, 0.75)))
        box(x, 2.64, 17, 2.85, 0.19, 4.54, steel)
        box(x, 1.17, 19.08, 1.9, 1.37, 0.13, steel)
        tube((x - 1.66, y1, 17), (x + 1.66, y1, 17), 0.625, steel, 16)
        for k in [-1, 1]:
            x1 = x + k * 1.18
            vertical(x1, 17, 0, y1, 0.14, charcoal, 8)
            route(
                [(x1, 2.5, 17), (x1, y1, 17), (x1, y1, 11.6), (x1, y2, 11.6), (x1, y2, 3)],
                0.08 + 0.069 * unit(),
                pick([silver, alloy, steel]),
                0.63,
            )
            box(x1, y1 + 0.135, 18.42, 0.45, 0.06, 0.43, brick)
            tube((x1, y1, 17), (x1, y1, 18.48), 0.058)
            vertical(x1, 11.6, y1 + 0.63, y1 + 1.13, 0.28, charcoal)
        if i % 3:
            lamp(x, y1 * 0.75, 19.6, white, 0.59, 0.155)
    for z in [7.76, 11.19]:
        for i in range(7):
            y = rand(6.2, 20.8)
            tube((-33, y, z), (16, y, z), rand(0.065, 0.15), pick([charcoal, steel, silver]), 8)
    for i in range(4):
        for j in range(6):
            x = -29 + 6 * j
            y = i * 5.65
            for z in [-1, 5.8, 8]:
                box(x + 2.3, y + 2.64, z, 0.089, 5.24, 0.097, steel)
                tube((x - 3, y + 4.2, z), (x + 3, y + 4.2, z), 0.067, steel, 8)
                if z < 0:
                    tube((x - 3, y + 2.3, z), (x + 1.9, y + 2.3, z), 0.71, steel, 16)
                else:
                    beam((x + 1, y + 0.51, z), (x + 2.32, y + 4.2, z), 0.087, steel)
    for x in [-29, -11, 5]:
        for j in range(2):
            y = 29.06 - j * 6 if x < 0 else 16.9 - j * 6
            route(
                [(x, y, 0), (x, y, 8.1), (x + 7, y, 8.1), (x + 7, y - 7, 8.1), (x + 7, y - 7, 4)],
                0.41,
                steel,
                1.02,
            )
            for i in range(2, 7, 2):
                tube((x + i, y, 8.1), (x + i + 0.18, y, 8.1), 0.489, charcoal)
    for k in [-1, 1]:
        x = k * 37
        box(x, 0.75, 22.4, 4.1, 1.5, 6.4, concrete)
        for j in range(5):
            tube((x + k * 1.58, j * 0.44 + 3.41, 22.4), (x + k * 1.58, j * 0.44 + 3.41, -24), 0.173, steel)
    for x in [-57, 56]:
        rack(x, 2, 53, 3.35, 3.74, True)
    # Amber work lights mark the foreground wall and the steam pipe.
    for x in range(-75, 76, 5):
        box(x, 1.22, 32.1, 0.15, 2.44, 0.14, alloy)
        box(x, 0.55, 32.1, 5.2, 1.1, 0.37, concrete)
        for k in [1.17, 1.74, 2.41]:
            box(x, k, 32.1, 5.05, 0.045, 0.055, steel)
        if (x % 20) == 0:
            lamp(x, 1.98, 32.4, sodium, 0.84, 0.164)
    for i in range(3):
        v = 28.9 + i * 0.82
        route(
            [
                (-65, 2, v),
                (-11, 2, v),
                (-11, 4, v),
                (-6, 4, v),
                (-6, 2, v),
                (32, 2, v),
                (32, 4, v),
                (38, 4, v),
                (38, 2, v),
                (56, 2, v),
            ],
            0.31,
            steel,
            0.65,
        )
        for u in range(-63, 56, 13):
            box(u, 1.0, v, 0.34, 1.92, 0.45, concrete)
    # More varied activity on the perimeter of the tank farms.
    for z in [-85, -20, 58, 105, 142]:
        rack(113, z, 112, 3.6, 3.37)
        for x in range(66, 171, 6):
            box(x, 1.57, z + 2.68, 1.4, 3.22, 1.5, concrete)
            for j in [0, 1]:
                x1 = x + j * 0.84
                tube((x1, 3.6, z + 2.68), (x1, 3.6, z + 12), 0.27, steel, 8)
            if x % 4 == 0:
                lamp(x, 2.69, z + 4.2, pick([gold, light]), 0.656, 0.18)
    rack(161, 3, 278, 3.75, 2.73, True)
    rack(67, 3, 303, 6.68, 3, True)
    for z in [-210, -118, -48, 1, 74, 128, 205]:
        depot(172, z, 8.68, rand(3, 6), 19, steel)
        for j in range(6):
            box(176.5, 0.54, z - j - 12, 2.89, 1.1, 0.81, alloy)
    for x in [-162, -132, -90, -66, -41, -25, 22, 48]:
        for z in [92, 134, 167]:
            if z == 92:
                box(x, 1.22, z, 9.2, 2.43, 4.82, pick([charcoal, alloy, steel]))
                lamp(x + 2.4, 3.1, z + 2.4, light, 0.65, 0.16)
            else:
                for i in range(3):
                    vertical(x - i * 3.65, z, 0.0, rand(2.83, 6.5), 1.45, alloy)
                lamp(x - 3, 4.65, z + 2.04, pick([gold, light]), 0.65, 0.215)
    # Additional workshops replace gaps between the city blocks.
    for x in [-186, -146]:
        for z in [66, 98, 131, 160]:
            depot(x, z, 29, rand(6, 14), 16, pick([steel, concrete, brick]))
    for x in range(-315, 146, 12):
        if x % 3 == 0 and unit() < 0.35:
            lamp(x, 4.6, 171.6, gold, 0.86, 0.247)
        if unit() < 0.75:
            box(x, 1.5, 166.8, 5.7, 3, 2.9, pick([alloy, steel, brick]))
    for i in range(13):
        # Small service buildings and cable bridges beyond the first unit.
        x, z = rand(-216, 44), rand(-345, -92)
        rack(x, z, 41, 9, 2.8)
        depot(x - 15, z - 9, 11, 6, 12, steel)
    # Structures along the distant bank, beyond the harbour water.
    box(14, -0.6, -1070, 2490, 1.2, 786, ground)
    for i in range(-120, 760, 17):
        box(i, 4.1, -690, 16, 8.2, 30, steel)
        lamp(i, 8.26, -675, white, rand(0.45, 1.56), 0.54)
