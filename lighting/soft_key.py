"""Generate NEBULAB Soft Key 01, a warm 6K equirectangular studio light.

Run with Python 3 and NumPy. No photos, textures or Blender scene are inputs.
    python3 soft_key.py
    python3 soft_key.py --output my_light.hdr --azimuth -35 --elevation 15

Azimuth increases to the right of the panorama. Elevation is above the horizon.
The output is scene-linear RGB in Radiance RGBE format, with black outside
the fixture. The light also works in Blender's World > Environment Texture.
"""
# Copyright (c) 2026 Anthem Zhou (NEBULAB)
# SPDX-License-Identifier: MIT

import argparse
import math
from pathlib import Path
import re

import numpy as np


def fixture(x, y):
    """Analytic diffusion layers on the tangent plane, in angular degrees."""
    def ellipse(cx, cy, rx, ry, tilt):
        a = math.radians(tilt)
        c, s = math.cos(a), math.sin(a)
        u, v = x - cx, y - cy
        return np.hypot((c*u+s*v)/rx, (c*v-s*u)/ry)

    def fade(r, low, high):
        f = np.clip((r-low)/(high-low), 0, 1)
        return 1 - f*f*(3-2*f)

    bulb = ellipse(-0.20, -0.13, 1.47, 1.82, -9)
    lens = ellipse(-0.08, -0.06, 3.86, 4.02, 8)
    shell = ellipse(0.34, 0.12, 16.8, 15.8, -12)
    core = 224 * np.exp(-0.5 * bulb**3.55)
    beam = 67 * np.exp(-0.5 * lens**3.95)
    diffuser = 9.3 * np.exp(-0.5 * (shell/0.368)**2)
    rim = 2.35 * np.exp(-0.5 * ((shell-0.84)/0.079)**2)
    bounce = (diffuser + rim + 0.72) * fade(shell, 0.89, 1.025)
    return (core[..., None]*[1.022, 1.01, 0.968] +
            beam[..., None]*[1.045, 1.01, 0.945] +
            bounce[..., None]*[1.048, 0.995, 0.957])


def panorama(width, azimuth, elevation):
    """Project a circular aperture to lat-long. Normalize total radiant energy."""
    height = width // 2
    deg = 360 / width
    lat = 90 - (np.arange(height) + 0.5)*deg
    lon = (np.arange(width) + 0.5)*deg - 180
    # Compute only the patch covering the lamp. Longitude wraps at the seam.
    rows = np.flatnonzero(abs(lat-elevation) < 20)
    delta = (lon-azimuth+180) % 360 - 180
    arc = 20 / math.cos(math.radians(abs(elevation)+20))
    cols = np.flatnonzero(abs(delta) < arc)
    p = np.deg2rad(lat[rows, None])
    t = np.deg2rad(delta[None, cols])
    a = math.radians(elevation)
    x = np.cos(p)*np.sin(t)
    y = math.cos(a)*np.sin(p) - math.sin(a)*np.cos(p)*np.cos(t)
    z = math.sin(a)*np.sin(p) + math.cos(a)*np.cos(p)*np.cos(t)
    r = np.hypot(x, y)
    scale = np.rad2deg(np.arctan2(r, z)) / np.maximum(1e-12, r)
    rgb = fixture(x*scale, y*scale)
    integral = (rgb * np.cos(p)[..., None]).sum((0, 1)) * math.radians(deg)**2
    rgb *= np.array([3.051, 2.953, 2.809]) / integral
    # Quantize with one shared exponent per pixel.
    peak = rgb.max(axis=2)
    _, exp = np.frexp(peak)
    rgbe = np.zeros((*peak.shape, 4), dtype=np.uint8)
    rgbe[:, :, :3] = np.floor(np.ldexp(rgb, (8-exp)[..., None])).astype(np.uint8)
    rgbe[:, :, 3] = np.where(peak > 1e-7, exp+128, 0)
    rgbe[peak <= 1e-7] = 0
    return rows, cols, rgbe


RUN = re.compile(rb'(.)\1{3,}', re.DOTALL)


def encode(data):
    """Radiance scanline channel with literal and repeated-byte packets."""
    out = bytearray()
    pos = 0

    def literal(end):
        for i in range(pos, end, 128):
            packet = data[i:min(i+128, end)]
            out.append(len(packet))
            out.extend(packet)

    for match in RUN.finditer(data):
        literal(match.start())
        for i in range(match.start(), match.end(), 127):
            out.extend((128+min(127, match.end()-i), data[i]))
        pos = match.end()
    literal(len(data))
    return out


def generate(path, width=6000, azimuth=1.5, elevation=21.05):
    if not (256 <= width <= 16384 and width % 2 == 0 and abs(elevation) <= 60):
        raise ValueError("Use an even width from 256 to 16384 and elevation within ±60°")
    rows, cols, rgbe = panorama(width, azimuth, elevation)
    marker = bytes((2, 2, width >> 8, width & 255))
    black = encode(bytes(width))*4
    with Path(path).open("wb") as file:
        file.write(b"#?RADIANCE\n# NEBULAB Soft Key 01\n"
                   b"# Copyright (c) 2026 Anthem Zhou (NEBULAB)\n"
                   b"# SPDX-License-Identifier: MIT\n"
                   b"# https://anthemzhou.github.io/nebulab/LICENSE-MIT.txt\n"
                   b"FORMAT=32-bit_rle_rgbe\n\n")
        file.write(f"-Y {width//2} +X {width}\n".encode("ascii"))
        line = np.zeros((width, 4), dtype=np.uint8)
        for j in range(width//2):
            file.write(marker)
            if rows[0] <= j <= rows[-1]:
                line[cols] = rgbe[j-rows[0]]
                for channel in line.T:
                    file.write(encode(channel.tobytes()))
            else:
                file.write(black)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", dest="path", default="NEBULAB-Soft-Key-01.hdr")
    parser.add_argument("--width", type=int, default=6000)
    parser.add_argument("--azimuth", type=float, default=1.5)
    parser.add_argument("--elevation", type=float, default=21.05)
    generate(**vars(parser.parse_args()))
