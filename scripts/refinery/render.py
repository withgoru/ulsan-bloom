"""Offline renderer. See README for the optional movie production environment."""

import argparse
import subprocess
from math import cos, pi, radians, sin, tan, tau
from pathlib import Path
from time import monotonic

import district
import lighting as fx
import moderngl as gl
import numpy as np
from scipy.ndimage import gaussian_filter

SECONDS = 20
FPS = 30
WATER = -1.37


def vec(p):
    return np.ascontiguousarray(p, dtype="f4")


def path(t):
    """Three flights: over the road, past a riser, then up from the water."""
    if t < 6.5:
        k = t / 6.5
        return (-97 + 61 * k, 87 - 10 * k, 351 - 91 * k), (-21 + 22 * k, 39 - 4 * k, -59), 34
    if t < 13.5:
        k = (t - 6.5) / 7
        return (-35 + 65 * k, 14 + 11 * k, 83 - 2 * sin(k * pi)), (-5 + 10 * k, 22 + 2 * k, -4), 39
    k = (t - 13.5) / 6.5
    k = k * (1.21 - 0.21 * k)  # Ease off the climb at the wide shot.
    return (321 + 137 * k, 31 + 95 * k, 114 - 39 * k), (10 - 17 * k, 20 - 9 * k, -55 - 26 * k), 38


def primitive(key):
    verts, idx = [], []

    def quad(a, b, c, d, normal):
        start = len(verts)
        for v in [a, b, c, d]:
            verts.append((*v, *normal))
        idx.extend(start + i for i in [0, 1, 2, 0, 2, 3])

    if key == "box":
        for axis in range(3):
            for s in [-1, 1]:
                n = np.eye(3)[axis] * s
                u = np.eye(3)[(axis + 1) % 3]
                v = np.cross(n, u)
                quad((n - u - v) * 0.5, (n + u - v) * 0.5, (n + u + v) * 0.5, (n - u + v) * 0.5, n)
    elif key == "sphere":
        for j in range(11):
            b = pi * (j / 10 - 0.5)
            for i in range(21):
                a = i * tau / 20
                p = (cos(b) * cos(a), sin(b), cos(b) * sin(a))
                verts.append(p + p)
                if j < 10 and i < 20:
                    idx.extend(j * 21 + i + n for n in [0, 21, 22, 0, 22, 1])
    else:
        for j in range(key + 1):
            x, z = cos(j * tau / key), sin(j * tau / key)
            verts.extend([(x, -0.5, z, x, 0, z), (x, 0.5, z, x, 0, z)])
            if j < key:
                idx.extend(j * 2 + i for i in [0, 1, 2, 2, 1, 3])
        for k in [-1, 1]:
            start = len(verts)
            for j in range(key):
                verts.append((cos(j * tau / key), k * 0.5, sin(j * tau / key), 0, k, 0))
            for j in range(1, key - 1):
                idx.extend([start, start + j, start + j + 1] if k < 0 else [start, start + j + 1, start + j])
    return vec(verts), np.array(idx, dtype="u4")


def length1(v):
    return v / np.linalg.norm(v)


def view(eye, target, fov, ratio):
    look = length1(vec(target) - eye)
    right = length1(np.cross(look, [0, 1, 0]))
    up = np.cross(right, look)
    m = np.eye(4)
    m[:3, :3] = [right, up, -look]
    m[:3, 3] = -m[:3, :3] @ eye
    f = 1 / tan(radians(fov) / 2)
    near, far = 0.32, 3100.0
    clip = vec(
        [
            [f / ratio, 0, 0, 0],
            [0, f, 0, 0],
            [0, 0, (far + near) / (near - far), 2 * far * near / (near - far)],
            [0, 0, -1, 0],
        ]
    )
    return clip @ m, right, up


# Baked irradiance from the static work lights, sampled on both sides of
# each surface. Moving vehicle lights and aviation lights are drawn separately.
def bake(ctx, lamps):
    start = vec([-412, -12, -448])
    size = vec([646, 143, 760])
    dim = np.array([302, 68, 355])
    p = np.zeros((*dim[::-1], 3), dtype="f4")
    dots = vec(lamps)
    xyz = (dots[:, :3] - start) * dim / size - 0.5
    mask = (xyz >= 1).all(axis=1) & (xyz < dim - 2).all(axis=1) & (dots[:, 9] == 0)
    xyz = xyz[mask]
    t = dots[mask, 3:6] * dots[mask, 6:7]
    ip = xyz.astype(int)
    frac = xyz - ip
    for corner in np.ndindex(2, 2, 2):
        weight = np.prod(np.where(corner, frac, 1 - frac), axis=1)
        np.add.at(p, tuple((ip + corner).T[::-1]), weight[:, None] * t)
    result = np.zeros_like(p)
    for radius, gain in [(1.04, 19.4), (2.65, 27.5), (6.1, 12.5)]:
        result += gain * gaussian_filter(p, (radius, radius, radius, 0), truncate=2.45)
    tex = ctx.texture3d(tuple(int(d) for d in dim), 3, result.astype("f2"), dtype="f2")
    tex.repeat_x = tex.repeat_y = tex.repeat_z = False
    return tex, start, size


class Renderer:
    def __init__(self, w, h, samples):
        ctx = self.ctx = gl.create_standalone_context(backend="egl", require=330)
        self.w, self.h = w, h
        layers, lamps, vents = district.assemble()

        def pair(v, f):
            s = ctx.program(vertex_shader=v, fragment_shader=f)
            for name, unit in [("noiseTex", 6), ("irradiance", 5), ("reflection", 4)]:
                if name in s:
                    s[name].value = unit
            return s

        def screen(src):
            program = pair(fx.screen, src)
            return program, ctx.vertex_array(program, [])

        self.sky = screen(fx.sky)
        self.reflect = screen(fx.water)
        self.blur = screen(fx.blur)
        self.final = screen(fx.finish)
        self.opaque = pair(fx.opaque_vert, fx.opaque_frag)
        self.glow = pair(fx.lights_vert, fx.lights_frag)
        self.steam = pair(fx.steam_vert, fx.steam_frag)
        self.lightmap, start, size = bake(ctx, lamps)
        self.opaque["fieldStart"].value = tuple(start)
        self.opaque["fieldSize"].value = tuple(size)
        field = np.random.default_rng(42).uniform(0, 1, (256, 256))
        self.noise = ctx.texture((256, 256), 1, vec(field), dtype="f4")
        self.noise.build_mipmaps()
        self.noise.filter = (gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR)
        self.groups = []
        for key, batch in layers.items():
            verts, idx = primitive(key)
            shape = ctx.vertex_array(
                self.opaque,
                [
                    (ctx.buffer(verts), "3f 3f", "pos", "norm"),
                    (
                        ctx.buffer(vec(batch)),
                        "3f 3f 3f 3f 3f 1f 1f /i",
                        "origin",
                        "ex",
                        "ey",
                        "ez",
                        "tint",
                        "kind",
                        "speed",
                    ),
                ],
                ctx.buffer(idx),
            )
            self.groups.append((shape, len(batch)))
        self.dots = ctx.vertex_array(
            self.glow,
            [
                (
                    ctx.buffer(vec(lamps)),
                    "3f 3f 1f 1f 1f 1f",
                    "origin",
                    "tint",
                    "flux",
                    "diameter",
                    "pulse",
                    "speed",
                )
            ],
        )
        plumes = vec([(*v, (j + i * 0.13) / 19 % 1) for i, v in enumerate(vents) for j in range(19)])
        self.clouds = ctx.vertex_array(
            self.steam,
            [
                (ctx.buffer(vec([(-1, -1), (1, -1), (-1, 1), (1, 1)])), "2f", "pos"),
                (ctx.buffer(plumes), "3f 1f 1f /i", "origin", "radius", "seed"),
            ],
        )
        self.count = len(plumes)

        def buffer(w, h, depth=False, dtype="f2"):
            tex = ctx.texture((w, h), 4, dtype=dtype)
            tex.repeat_x = tex.repeat_y = False
            depth = ctx.depth_renderbuffer((w, h)) if depth else None
            return ctx.framebuffer([tex], depth)

        self.frame = buffer(w, h, True)
        self.mirror = buffer(w // 2, h // 2, True)
        self.target = self.frame
        if samples > 1:
            self.target = ctx.framebuffer(
                [ctx.renderbuffer((w, h), 4, dtype="f2", samples=samples)],
                ctx.depth_renderbuffer((w, h), samples=samples),
            )
        self.filters = [(buffer(w // r, h // r), buffer(w // r, h // r)) for r in [2, 6, 18]]
        self.film = buffer(w, h, False, "f1")

    def draw(self, dest, t, reflected=False):
        eye, target, fov = path(t)
        eye = vec(eye)
        m, right, up = view(eye, target, fov, self.w / self.h)
        if reflected:
            flip = np.eye(4)
            flip[1, 1] = -1.0
            flip[1, 3] = 2 * WATER
            m = m @ flip
            eye[1] = 2 * WATER - eye[1]
        for program in [self.opaque, self.glow, self.steam, self.sky[0], self.reflect[0]]:
            if "clock" in program:
                program["clock"].value = t
            if "eye" in program:
                program["eye"].value = tuple(eye)
            if "vp" in program:
                program["vp"].write(vec(m.T))
            if "inverseVP" in program:
                program["inverseVP"].write(vec(np.linalg.inv(m).T))
        ctx = self.ctx
        dest.use()
        dest.depth_mask = True
        dest.clear()
        ctx.disable(gl.BLEND | gl.DEPTH_TEST | gl.CULL_FACE)
        self.sky[1].render(vertices=3)
        ctx.enable(gl.DEPTH_TEST | gl.CULL_FACE)
        ctx.front_face = "cw" if reflected else "ccw"
        for shape, n in self.groups:
            shape.render(instances=n)
        ctx.disable(gl.CULL_FACE)
        if not reflected and (t < 6.5 or t >= 13.5):
            self.mirror.color_attachments[0].use(4)
            self.reflect[1].render(vertices=3)
        dest.depth_mask = False
        ctx.enable(gl.PROGRAM_POINT_SIZE | gl.BLEND)
        ctx.blend_func = gl.ONE, gl.ONE
        self.glow["focal"].value = dest.height * 0.5 / tan(radians(fov) * 0.5)
        self.dots.render(gl.POINTS)
        if not reflected:
            ctx.blend_func = gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA
            self.steam["up"].value = tuple(up)
            self.steam["right"].value = tuple(right)
            self.clouds.render(gl.TRIANGLE_STRIP, instances=self.count)
        ctx.disable(gl.BLEND | gl.DEPTH_TEST)
        dest.depth_mask = True

    def render(self, t):
        self.lightmap.use(5)
        self.noise.use(6)
        if t < 6.5 or t >= 13.5:
            self.draw(self.mirror, t, True)
        self.draw(self.target, t)
        if self.frame != self.target:
            self.ctx.copy_framebuffer(self.frame, self.target)
        p, vao = self.blur
        src = self.frame
        for k, (a, b) in enumerate(self.filters):
            for j, dst in enumerate((a, b)):
                dst.use()
                src.color_attachments[0].use(0)
                p["first"].value = k == j == 0
                p["offset"].value = (1 / dst.width, 0) if j == 0 else (0, 1 / dst.height)
                vao.render(vertices=3)
                src = dst
        self.film.use()
        for i, (key, fbo) in enumerate(
            zip(["frame", "nearGlow", "softGlow", "hazeGlow"], [self.frame] + [b for a, b in self.filters])
        ):
            fbo.color_attachments[0].use(i)
            self.final[0][key].value = i
        self.final[1].render(vertices=3)
        return self.film.read(components=3, alignment=1)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("--width", type=int, default=1920)
    parser.add_argument("--samples", type=int, default=4)
    parser.add_argument(
        "--frames", type=float, nargs="+", help="Seconds. Writes a PNG for each requested frame."
    )
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    w = args.width
    h = w * 9 // 16
    r = Renderer(w, h, args.samples)
    raw = [
        "ffmpeg",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{w}x{h}",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-vf",
        "vflip",
    ]
    if args.frames:
        for t in args.frames:
            now = monotonic()
            pixels = r.render(t)
            subprocess.run([*raw, "-frames:v", "1", str(args.out / f"{t:g}.png")], input=pixels, check=True)
            print(f"{t:g}s {monotonic() - now:.2f}s", flush=True)
        return
    # A lossless RGB master lets us compare delivery encodings without
    # re-rendering the entire flight. The encoding step uses BT.709.
    enc = subprocess.Popen(
        [
            *raw,
            "-c:v",
            "libx264rgb",
            "-preset",
            "ultrafast",
            "-crf",
            "0",
            "-threads",
            "2",
            str(args.out / "flight.mkv"),
        ],
        stdin=subprocess.PIPE,
    )
    now = monotonic()
    for i in range(SECONDS * FPS):
        enc.stdin.write(r.render(i / FPS))
        if i % FPS == 0:
            print(f"{i // FPS}s / {SECONDS}s, elapsed {monotonic() - now:.1f}s", flush=True)
    enc.stdin.close()
    if enc.wait():
        raise RuntimeError("ffmpeg error")


if __name__ == "__main__":
    main()
