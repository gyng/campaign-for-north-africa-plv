"""Bakes the two crossed swords of a fight, shaded from a height map. Run it by hand when they should change:
    python tools/fight.py
The fire behind them is a shader: web/src/ui/fire.ts."""
import numpy as np
from PIL import Image

OUT = "web/src/assets/"
rng = np.random.default_rng(7)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def sword(size, lean):
    """One sword with its point up, leaning by so many radians. Light comes from the upper left, as on the counters."""
    s = size * 4
    yy, xx = np.mgrid[0:s, 0:s] / s - 0.5
    c, n = np.cos(lean), np.sin(lean)
    across, along = xx * c + yy * n, -(-xx * n + yy * c)
    a = np.abs(across)
    high, mask, kind = np.zeros((s, s)), np.zeros((s, s), bool), np.zeros((s, s), int)

    def part(inside, height, what):
        nonlocal high, mask
        high = np.where(inside, height, high)
        kind[inside] = what
        mask |= inside

    # Grip, with wire wound round it.
    wide = 0.021 + 0.004 * np.cos((along + 0.37) * 40)
    part((a < wide) & (along > -0.44) & (along < -0.25), np.sqrt(np.clip(wide**2 - across**2, 0, 1)) + 0.0035 * np.sin((along + across * 0.5) * 330), 3)
    # The blade: two bevels, a groove down the middle, and a point.
    wide = np.interp(along, [-0.25, 0.36, 0.47], [0.036, 0.027, 0.0])
    groove = 0.010 * step(0.012, 0.003, a) * step(0.25, 0.12, along)
    part((a < wide) & (along > -0.25), (wide - a) * 0.75 - groove, 1)
    # The guard curves towards the point, with round ends.
    bow = along + 0.245 - 1.1 * across**2 * 1.6
    thick = 0.0165 + 0.012 * step(0.11, 0.145, a)
    part((np.abs(bow) < thick) & (a < 0.155), np.sqrt(np.clip(thick**2 - bow**2, 0, 1)), 2)
    knob = np.hypot(across, along + 0.462)
    part(knob < 0.036, np.sqrt(np.clip(0.036**2 - knob**2, 0, 1)), 2)

    gy, gx = np.gradient(high, 1 / s)
    normal = np.stack([-gx, -gy, np.ones_like(gx) * 0.8], -1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    light = np.array([-0.45, -0.65, 0.62])
    light /= np.linalg.norm(light)
    lit = np.clip(normal @ light, 0, 1)
    shine = np.clip(2 * lit * normal[..., 2] - light[2], 0, 1)
    # Steel shows the sky above and the fire below.
    sky = step(-0.55, 0.75, -normal[..., 1] - 0.4 * normal[..., 0])[..., None]
    scratch = (rng.random((s, 1)) * 0.10 + rng.random((s, s)) * 0.05 - 0.07)[..., None]
    steel = np.array([92, 74, 66]) * (1 - sky) + np.array([216, 226, 236]) * sky
    steel = steel * (0.45 + 0.75 * lit[..., None] + scratch) + 255 * (shine**14)[..., None]
    steel += np.array([150, 62, 14]) * (np.clip(normal[..., 1], 0, 1) ** 1.5)[..., None]
    brass = np.array([186, 134, 52]) * (0.25 + 1.0 * lit[..., None]) + np.array([255, 226, 160]) * (shine**10)[..., None]
    grip = np.array([84, 48, 30]) * (0.3 + 1.05 * lit[..., None]) + np.array([200, 170, 130]) * 0.5 * (shine**8)[..., None]
    rgb = np.select([kind[..., None] == k for k in (1, 2, 3)], [steel, brass, grip], 0.0)
    img = np.concatenate([np.clip(rgb, 0, 255) * mask[..., None], mask[..., None] * 255.0], -1)
    small = img.reshape(size, 4, size, 4, 4).mean((1, 3))
    alpha = small[..., 3:] / 255
    small[..., :3] = np.where(alpha > 0, small[..., :3] / np.maximum(alpha, 1e-3), 0)
    # A thin dark edge, so that steel stands out from flames.
    solid = small[..., 3]
    edge = solid.copy()
    for _ in range(2):
        q = np.pad(edge, 1)
        edge = np.max([edge, q[1:-1, :-2], q[1:-1, 2:], q[:-2, 1:-1], q[2:, 1:-1]], 0)
    out = np.zeros_like(small)
    out[..., 3] = np.maximum(solid, edge * 0.8)
    mix = np.where(out[..., 3:] > 0, small[..., 3:] / np.maximum(out[..., 3:], 1), 0)
    out[..., :3] = small[..., :3] * mix + np.array([22, 13, 8]) * (1 - mix)
    return out.astype(np.uint8)


def swords(size=168):
    pair = np.concatenate([sword(size, 0.80), sword(size, -0.80)], 1)
    Image.fromarray(pair).save(OUT + "swords.webp", quality=88, method=6)
    both = Image.new("RGBA", (size, size), (60, 40, 25, 255))
    for k in (0, 1):
        one = Image.fromarray(pair[:, k * size : (k + 1) * size])
        both.alpha_composite(one)
    both.resize((size * 3, size * 3)).save(".shots/swords.png")


if __name__ == "__main__":
    swords()
