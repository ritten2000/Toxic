#!/usr/bin/env python3
"""Sculpts the boy of Waffletown and writes public/models/kid.glb (headless Blender).

    pip install "bpy>=5,<6" "numpy<2" scikit-image "opencv-python-headless<4.12"
    python blender/generate_kid.py --portrait PNG --sides FRONT LEFT RIGHT BACK [--output PATH] [--preview PNG] [--draft]

The portrait is a painted picture of him, 750 by 900, supplied by the owner of the game. It gives the colours of the skin,
the hair and the waffle, and the relief of the locks and the dough; the solids below give the head its shape.

Everything is modelled as smooth solids (signed distances), so skin runs on without a seam from cheek to lip to gum.
From the fine meshes Blender makes light ones and bakes colour, soft shadow and relief into textures.
Space is that of the game: +Y up, +Z out of the face. One unit is a tenth of his face, from chin (-5) to crown (+5).
He exists twice, and only his mouth differs: Smile_* looks over the gate with a waffle in his hands, Gulp_* has the road
running into his mouth (at y = GULP_ROAD). Hand is his left one, for the
game to mirror. Uvula hangs from its origin; Eye turns about its own.
"""
import argparse
import math
import sys
import time
from pathlib import Path

import bpy
import cv2
import numpy as np
from mathutils import Vector
from skimage.measure import marching_cubes

ROOT = Path(__file__).resolve().parent.parent
RNG = np.random.default_rng(47)
EYE = (1.6, 0.12, 1.86)
BALL = 0.92
GULP_ROAD = -4.6


# ------------------------------------------------------------------------------------------------ solids

def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def ell(p, c, r):
    x, y, z = ((p[i] - c[i]) for i in range(3))
    k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2) + 1e-6
    k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2) + 1e-6
    return k0 * (k0 - 1) / k1


def cone(p, a, b, ra, rb):
    """A capsule from a to b that goes from one radius to the other."""
    a, b = np.asarray(a, np.float32), np.asarray(b, np.float32)
    d = b - a
    t = np.clip(sum((p[i] - a[i]) * d[i] for i in range(3)) / float(d @ d), 0, 1)
    return np.sqrt(sum((p[i] - a[i] - d[i] * t) ** 2 for i in range(3))) - (ra + (rb - ra) * t)


def box(p, c, half, r):
    q = [np.abs(p[i] - c[i]) - half[i] + r for i in range(3)]
    return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r


def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bell(x, y, cx, cy, r):
    return np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r))


def ear(m):
    """His ear, and how deep a place lies in its shell. It stands on the side of the head, open to the front."""
    # Along the ear from where it grows, up, and out of the side that listens.
    size = 1.24
    ex, ey, ez = (m[0] - 3.62) / size, (m[1] + 1.15) / size, (m[2] + 0.7) / size
    a, c = 0.75 * ex - 0.66 * ez, 0.66 * ex + 0.75 * ez
    a, b = a - 0.16 * ey, ey
    # The outline: wide above, narrow at the lobe.
    t = np.clip((b + 0.66) / 1.02, 0, 1)
    edge = np.sqrt((a - 0.4 - 0.2 * t) ** 2 + (b + 0.66 - 1.02 * t) ** 2) - (0.33 + 0.31 * t)
    # A thin shell that bends towards the front at its edge.
    bend = 0.1 + 0.16 * step(edge, -0.42, -0.04)
    d = smax(np.abs(c - bend) - 0.055, edge + 0.03, 0.07)
    # The rolled rim runs from above the ear canal over the top and down the back, and fades out in the lobe.
    roll = 0.1 * step(b, -0.72, -0.3) + 0.012
    d = smin(d, np.sqrt((edge + 0.09) ** 2 + (c - 0.3) ** 2) - roll, 0.06)
    # The fold inside it, which splits in two at the top.
    fold = 0.085 * step(b, -0.6, -0.35) * step(b, 0.72, 0.4) * step(a, 0.42, 0.62)
    d = smin(d, np.sqrt((edge + 0.31) ** 2 + (c - 0.2) ** 2) - fold, 0.07)
    # The bowl before the canal, the flap that covers it, and the little knob opposite.
    bowl = ell([a, b, c], (0.36, -0.08, 0.2), (0.27, 0.37, 0.26))
    d = smin(d, ell([a, b, c], (0.3, -0.05, -0.02), (0.5, 0.62, 0.26)), 0.1)
    d = smax(d, -bowl, 0.08)
    d = smin(d, ell([a, b, c], (0.07, -0.16, 0.24), (0.12, 0.2, 0.13)), 0.08)
    d = smin(d, ell([a, b, c], (0.5, -0.47, 0.22), (0.12, 0.1, 0.09)), 0.08)
    # The lobe.
    d = smin(d, ell([a, b, c], (0.38, -0.74, 0.17), (0.26, 0.25, 0.13)), 0.1)
    return d * size, np.maximum(step(bowl, 0.05, -0.12), 0.6 * step(edge, -0.12, -0.2) * step(edge, -0.32, -0.24) * step(b, -0.4, 0))


def skull(p):
    """The head without its features."""
    x, y, z = p
    m = [np.abs(x), y, z]
    d = smin(ell(p, (0, 1.2, -0.9), (3.55, 4.05, 4.2)), ell(p, (0, -1.7, 0.35), (3.3, 3.1, 3.05)), 1.0)
    # The sides run on from the cheeks to the ears, where he is widest, and the jaw goes with them.
    d = smin(d, ell(p, (0, -1.35, -0.35), (3.95, 3.15, 2.5)), 0.7)
    d = smin(d, ell(m, (2.0, -1.45, 1.85), (1.42, 1.2, 1.3)), 0.8)
    # The jaw comes forward, so the lower lip lies under the upper one.
    d = smin(d, ell(p, (0, -3.0, 1.45), (2.35, 1.65, 2.05)), 0.8)
    return smin(d, ell(p, (0, -4.1, 2.3), (1.15, 0.75, 1.0)), 0.8)


def grin(x):
    """How far the mouth is pulled up: at the corners, and on one side more than on the other."""
    t = np.clip(x / 1.6, -1.25, 1.25)
    return 0.05 * t ** 6 - 0.06 * t * t + 0.035 * t


def play(x, y):
    """Where the picture has what he has here: he grins more than his portrait, and lifts one eyebrow."""
    mouth = np.exp(-(np.maximum(np.abs(y + 2.5) - 0.55, 0) / 0.5) ** 2) * step(np.abs(x), 2.9, 1.7)
    brow = 0.2 * step(x, 0.35, 1.2) * step(y, 0.62, 0.95) * step(y, 2.1, 1.6)
    return x * (1 - 0.09 * mouth), y - grin(x) * mouth - brow


def smile(x, y):
    """Distance to the outline of a laughing mouth: a soft arch above, a deep bowl below, and the corners between them."""
    y = y - grin(x)
    q = (x / 1.52) ** 2
    bowl = (np.sqrt(np.abs(x / 1.52) ** 2.05 + (np.maximum(-2.46 - y, 0) / 1.14) ** 2 + 1e-9) - 1) * 1.1
    return smax((y - (-2.22 - 0.28 * q)) * 0.95, bowl, 0.03)


def gulp(x, y):
    """The same mouth as wide as it goes: an arch, straight down to the road and further."""
    ax = np.abs(x)
    up = np.maximum(y + 3.35, 0)
    n = ((ax / 2.62) ** 2.2 + (up / 1.36) ** 2.2 + 1e-9) ** (1 / 2.2)
    return np.where(y > -3.35, (n - 1) * 1.36, ax - 2.62) * 0.85


def head(p, big):
    x, y, z = p
    ax = np.abs(x)
    m = [ax, y, z]
    base = skull(p)
    if big:
        # The jaw drops, and the cheeks make room.
        base = smin(base, ell(p, (0, -4.0, 0.2), (3.75, 3.2, 3.3)), 0.9)
    if not big:
        # The grin pushes his cheeks up into apples.
        base = smin(base, ell(m, (2.02, -1.12, 2.2), (0.98, 0.74, 0.96)), 0.55)
    d = base - 0.09 * PORTRAIT.at(PORTRAIT.browed, *((x, y) if big else play(x, y))) * step(z, 0.8, 1.6)
    # Sockets, then lids that lie over the eyeballs with a fold above them.
    d = smax(d, -ell(m, (1.6, 0.2, 3.42), (1.05, 0.55, 0.75)), 0.6)
    d = smin(d, cone(m, (1.0, 1.15, 2.45), (2.4, 1.05, 1.85), 0.2, 0.18), 0.7)
    bx, by, bz = ax - EYE[0], y - EYE[1], z - EYE[2]
    ball = np.sqrt(bx * bx + by * by + bz * bz)
    q = np.clip((bx / 0.7) ** 2, 0, 1.6)
    open_ = np.maximum(by - 0.39 * (1 - q ** 1.25), (-0.31 if big else -0.235) * (1 - q ** 1.1) - by)
    lid = ball - (BALL + 0.1) + 0.05 * np.exp(-((by - 0.55 * (1 - 0.3 * q)) / 0.055) ** 2) - 0.03 * np.exp(-((by + 0.5) / 0.09) ** 2)
    lid = smax(lid, -np.maximum(open_, -bz), 0.05)
    d = smin(d, lid, 0.24)
    d = smax(d, -(ball - BALL - 0.01), 0.03)
    # Nose.
    d = smin(d, cone(p, (0, 0.1, 2.72), (0, -0.7, 3.38), 0.16, 0.26), 0.7)
    d = smin(d, ell(p, (0, -0.9, 3.56), (0.5, 0.42, 0.46)), 0.34)
    d = smin(d, ell(m, (0.58, -1.12, 3.2), (0.29, 0.26, 0.36)), 0.2)
    d = smax(d, -ell(m, (0.4, -1.4, 3.4), (0.19, 0.09, 0.18)), 0.07)
    # What his ears grow out of.
    d = smin(d, ell(m, (3.42, -1.2, -1.2), (0.55, 0.85, 0.7)), 0.3)
    d = smin(d, ear(m)[0], 0.2)
    if not big:
        # Dimples beside the corners of his mouth.
        for side in (-1, 1):
            d = d + 0.05 * bell(x, y, side * 2.02, -2.42 + grin(side * 1.5), 0.24) * step(z, 1.0, 1.8)
    # The groove under the nose, and soft folds from the nose past the mouth.
    d = d + 0.035 * np.exp(-(x / 0.14) ** 2) * step(y, -2.1, -1.9) * step(y, -1.45, -1.6) * step(z, 2, 3)
    wide = 0.95 + 0.85 * np.maximum(-1.2 - y, 0) ** 0.9
    d = d + 0.06 * np.exp(-((ax - wide) / 0.17) ** 2) * step(y, -2.7, -2.1) * step(y, -1.15, -1.5) * step(z, 1.5, 2.5)
    rim = gulp(x, y) if big else smile(x, y)
    if big:
        ribs = 0.03 * np.sin(z * 11) * step(y, -3, -2.3)
        cave = smax(rim - 0.12 + ribs, -(z + 0.05), 0.4)
        arch = smax(np.where(y > -3.35, (((ax / 2.05) ** 2.2 + (np.maximum(y + 3.35, 0) / 0.98) ** 2.2 + 1e-9) ** (1 / 2.2) - 1) * 0.98, ax - 2.05) * 0.85, -(z + 0.5), 0.2)
        gap = smax(np.where(y > -3.4, (((ax / 0.98) ** 2 + (np.maximum(y + 3.4, 0) / 0.82) ** 2 + 1e-9) ** 0.5 - 1) * 0.82, ax - 0.98) * 0.85, -(z + 1.55), 0.25)
        throat = smin(smin(cave, arch, 0.1), gap, 0.14)
        throat = smax(throat, -ell(m, (1.32, -3.72, -0.42), (0.44, 0.68, 0.38)), 0.14)
    else:
        throat = smax(rim - 0.04, -(z - 0.9), 0.5)
    d = smax(d, -throat, 0.12)
    # Lips lie along the edge of the mouth, wherever the face goes; the upper one has a bow, the lower one is fuller.
    upper = step(y, -3.4, -2.3) if big else step(y, -2.62, -2.42)
    thick = (0.115 + 0.03 * np.exp(-((ax - 0.42) / 0.35) ** 2)) if big else 0.105 - 0.015 * upper - 0.05 * step(ax, 0.8, 1.6)
    bow = 0.06 * np.exp(-(x / 0.2) ** 2) * upper
    lip = np.sqrt((rim - (0.1 if big else 0.07) + bow) ** 2 + (base - 0.03 + (0 if big else 0.03)) ** 2) - thick + 2 * np.maximum(0.6 - z, 0)
    d = smin(d, lip, 0.09)
    if not big:
        # Neck.
        d = smin(d, cone(p, (0, -3.6, -0.6), (0, -6.6, -1.0), 1.75, 1.85), 0.7)
    return d, lip, rim, base


def tongue(p, big):
    x, y, z = p
    if big:
        d = ell(p, (0, -4.95, -0.15), (2.2, 0.95, 1.7))
        d = smin(d, ell([np.abs(x), y, z], (0.85, -4.55, -0.15), (0.85, 0.6, 1.1)), 0.3)
        d = d + 0.12 * np.exp(-(x / 0.13) ** 2) * step(y, -4.7, -4.3)
    else:
        d = ell(p, (0, -3.62, 1.6), (1.12, 0.5, 1.2))
        d = d + 0.07 * np.exp(-(x / 0.1) ** 2) * step(y, -3.4, -3.1)
    return d + 0.007 * np.sin(x * 21 + np.sin(z * 15)) * np.sin(z * 21 + np.sin(x * 14))


def depth(x, y, level, big):
    """How far out of the face the skull lies at `level`, for a point seen from the front."""
    lo, hi = -0.5, 5.0
    for _ in range(16):
        t = (lo + hi) / 2
        q = [np.float32(k) for k in (x, y, t)]
        inside = (head(q, big)[3] if big else skull(q)) < level
        lo, hi = (t, hi) if inside else (lo, t)
    return lo


# ------------------------------------------------------------------------------------------------ portrait

class Portrait:
    """The painted picture, laid over him from the front."""
    SCALE, MID, EYES = 70.3, 385.0, 436.0
    # Middle of the waffle in the picture.
    PLATE = (386.0, 778.0)

    def __init__(self, path):
        im = cv2.imread(str(path))
        self.im = im
        self.h, self.w = im.shape[:2]
        srgb = im[:, :, ::-1].astype(np.float32) / 255
        self.rgb = np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4).astype(np.float32)
        self.light = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
        self.hair_mask()
        self.skin_maps()
        self.hair_maps()
        self.plate_maps()

    def area(self, points):
        return cv2.fillPoly(np.zeros((self.h, self.w), np.uint8), [np.array(points, np.int32)], 255) > 0

    def cut(self, sure, maybe):
        m = np.where(maybe, cv2.GC_PR_BGD, cv2.GC_BGD).astype(np.uint8)
        m[sure] = cv2.GC_FGD
        a, b = np.zeros((1, 65)), np.zeros((1, 65))
        cv2.grabCut(self.im, m, None, a, b, 6, cv2.GC_INIT_WITH_MASK)
        m = cv2.morphologyEx(((m == 1) | (m == 3)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        _, label, stats, _ = cv2.connectedComponentsWithStats(m)
        m = (label == 1 + stats[1:, 4].argmax()).astype(np.uint8)
        n, label, stats, _ = cv2.connectedComponentsWithStats(1 - m)
        for i in range(1, n):
            if stats[i, 4] < 600:
                m[label == i] = 1
        return m > 0

    @staticmethod
    def away(mask):
        """Distance in units to the nearest place outside the mask."""
        return cv2.distanceTransform(np.pad(mask, 1).astype(np.uint8), cv2.DIST_L2, 5)[1:-1, 1:-1] / Portrait.SCALE

    @staticmethod
    def spread(image, known, sizes=(2, 5, 12, 30, 80, 200)):
        """Lets the known part run on into the rest, ever more softly."""
        k = known.astype(np.float32)
        out, left = image * (k[..., None] if image.ndim == 3 else k), 1 - k
        for sigma in sizes:
            w = cv2.GaussianBlur(k, (0, 0), sigma)
            c = cv2.GaussianBlur(image * (k[..., None] if image.ndim == 3 else k), (0, 0), sigma)
            t = np.minimum(left, np.clip(w * 4, 0, 1) * left)
            fill = c / np.maximum(w, 1e-6)[..., None] if image.ndim == 3 else c / np.maximum(w, 1e-6)
            out += fill * (t[..., None] if image.ndim == 3 else t)
            left = left - t
        return out

    def hair_mask(self):
        sure = self.area([(130, 430), (100, 370), (100, 290), (130, 200), (190, 130), (270, 85), (380, 60), (480, 80), (570, 140), (630, 220), (660, 320), (655, 400), (630, 420), (605, 330), (560, 290), (520, 240), (440, 220), (400, 270), (330, 290), (300, 230), (250, 200), (200, 250), (175, 320), (150, 350)])
        maybe = self.area([(120, 520), (40, 420), (35, 370), (50, 260), (100, 150), (160, 80), (240, 20), (320, 15), (420, 25), (560, 70), (650, 110), (660, 190), (715, 250), (720, 340), (715, 390), (680, 450), (620, 500), (600, 360), (590, 372), (540, 345), (520, 316), (470, 303), (440, 293), (404, 300), (400, 330), (375, 352), (330, 362), (295, 345), (262, 292), (242, 262), (190, 330), (160, 400), (145, 500)])
        # The pale edge of the hair on the left is hair as well.
        sure |= self.area([(100, 300), (92, 260), (108, 200), (145, 145), (200, 110), (240, 100), (200, 220)])
        self.hair = self.cut(sure, maybe)

    def skin_maps(self):
        # Without his ears: those have a shape of their own.
        skin = self.area([(160, 440), (156, 540), (158, 650), (166, 657), (268, 654), (330, 684), (360, 697), (432, 697), (482, 658), (588, 654), (598, 602), (604, 540), (602, 440), (600, 300), (240, 240), (150, 440)])
        near = cv2.dilate(self.hair.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
        skin = cv2.erode((skin & ~near).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        eyes = self.area([(233, 440), (250, 424), (272, 419), (296, 425), (314, 440), (300, 453), (272, 457), (250, 453)]) | self.area([(453, 438), (470, 423), (496, 417), (520, 423), (538, 438), (520, 452), (496, 455), (470, 451)])
        gape = self.area([(285, 622), (330, 609), (386, 606), (440, 609), (490, 622), (470, 660), (440, 685), (386, 692), (335, 685), (302, 660)])
        lips = self.area([(262, 628), (300, 590), (360, 578), (386, 582), (415, 578), (470, 590), (512, 628), (512, 720), (262, 720)])
        self.smile = self.spread(self.rgb, skin & ~eyes & ~gape) * 1.28
        self.plain = self.spread(self.rgb, skin & ~eyes & ~lips) * 1.28
        # The picture has a yellow light on one cheek and a red one on the other; the sun in the game does that itself.
        for skin in (self.smile, self.plain):
            low = cv2.GaussianBlur(skin, (0, 0), 26)
            column = np.clip(2 * int(self.MID) - np.arange(self.w), 0, self.w - 1)
            skin *= 1 + 0.85 * ((low + low[:, column]) / (2 * low) - 1)
        soft = cv2.GaussianBlur(self.light, (0, 0), 1.2)
        wide = cv2.GaussianBlur(self.light, (0, 0), 22)
        brows = (self.area([(180, 405), (195, 365), (240, 340), (300, 345), (342, 368), (335, 392), (260, 385), (200, 415)]) | self.area([(425, 380), (440, 352), (500, 338), (560, 355), (590, 405), (570, 405), (510, 378), (440, 392)])) & ~near
        self.browed = cv2.GaussianBlur(np.clip((wide - soft) * 5, 0, 1) * brows, (0, 0), 1.0)
        cheeks = self.area([(330, 440), (420, 440), (430, 500), (320, 500)])
        self.tone = np.median(self.rgb[cheeks], 0) * 1.1

    def hair_maps(self):
        self.locks = np.array([1.42, 1.5, 1.5], np.float32) * self.spread(self.rgb, cv2.erode(self.hair.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0)
        whole = self.hair | self.area([(110, 430), (180, 300), (240, 230), (600, 300), (660, 430), (640, 900), (130, 900)])
        rim, fringe = self.away(whole), self.away(self.hair)
        y, x = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        x, y = (x - self.MID) / self.SCALE, 0.12 - (y - self.EYES) / self.SCALE
        lo, hi = np.full_like(x, -1.2), np.full_like(x, 5.0)
        for _ in range(14):
            t = (lo + hi) / 2
            inside = skull([x, y, t]) < 0
            lo, hi = np.where(inside, t, lo), np.where(inside, hi, t)
        t = np.minimum(rim / 3.3, 1)
        front = np.minimum(-1.0 + 4.7 * np.sqrt(1 - (1 - t) ** 2 + 1e-6), cv2.GaussianBlur(lo, (0, 0), 14) + 0.95)
        # What shines lies high and what is dark lies deep, for the locks and for the strands in them.
        full = self.spread(self.light, self.hair)
        blur = [cv2.GaussianBlur(full, (0, 0), k) for k in (1.8, 5, 16, 45)]
        relief = 0.55 * np.tanh((blur[0] - blur[1]) * 7) * 0.22 + np.tanh((blur[1] - blur[2]) * 7) * 0.3 + np.tanh((blur[2] - blur[3]) * 5) * 0.28
        self.mane = front + relief - 0.4 * (1 - np.minimum(fringe / 0.32, 1)) ** 2 * step(rim, 0.05, 0.4)
        self.inside = fringe - self.away(~self.hair)

    def plate_maps(self):
        """The waffle; its ends are behind his fingers."""
        body = self.area([(86, 720), (120, 696), (150, 690), (170, 662), (200, 655), (240, 668), (275, 658), (315, 684), (345, 703), (400, 700), (430, 710), (470, 690), (495, 660), (530, 655), (560, 670), (590, 662), (625, 678), (650, 690), (680, 705), (690, 730), (672, 800), (620, 850), (590, 860), (570, 895), (530, 899), (200, 899), (185, 840), (130, 800), (92, 760)])
        fingers = self.area([(0, 725), (130, 728), (160, 738), (182, 765), (182, 899), (0, 899)]) | self.area([(750, 725), (650, 728), (620, 738), (598, 770), (598, 899), (750, 899)])
        sure = self.area([(180, 690), (260, 680), (330, 710), (440, 730), (540, 680), (600, 700), (590, 830), (520, 870), (300, 870), (200, 820)]) & ~fingers
        seen = self.cut(sure, body & ~fingers)
        ends = self.area([(92, 722), (180, 700), (180, 845), (130, 810), (92, 765)]) | self.area([(598, 700), (680, 715), (684, 765), (650, 810), (598, 845)])
        whole = cv2.morphologyEx((seen | (ends & fingers)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8)) > 0
        whole = cv2.morphologyEx(whole.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))) > 0
        known = cv2.erode(seen.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        # Behind his fingers the pattern goes on as in a mirror.
        column = np.arange(self.w)
        column = np.where(column < 184, 368 - column, np.where(column > 596, 1192 - column, column)).clip(0, self.w - 1)
        rgb = np.where(known[..., None], self.rgb, self.rgb[:, column])
        grey = np.where(known, self.light, self.light[:, column])
        known |= known[:, column] & whole
        self.dough = self.spread(rgb, known) * 1.25
        light = cv2.medianBlur((self.spread(grey, known) * 255).astype(np.uint8), 9).astype(np.float32) / 255
        soft, wide = cv2.GaussianBlur(light, (0, 0), 2.5), cv2.GaussianBlur(light, (0, 0), 30)
        rim = self.away(whole)
        self.crust = 0.42 + 0.34 * np.tanh((soft - wide) * 6) - 0.05 - 0.42 * (1 - np.minimum(rim / 0.4, 1)) ** 2
        butter = cv2.GaussianBlur(self.area([(318, 738), (372, 700), (432, 722), (430, 745), (378, 772), (330, 765)]).astype(np.float32), (0, 0), 3)
        self.crust += butter * (0.62 - self.crust)
        self.edge = rim - self.away(~whole)

    def at(self, image, x, y, middle=None):
        cx, cy = (self.MID, self.EYES + 0.12 * self.SCALE) if middle is None else middle
        u = np.asarray(x, np.float32) * self.SCALE + cx
        v = cy - np.asarray(y, np.float32) * self.SCALE
        flat = u.ravel().astype(np.float32), v.ravel().astype(np.float32)
        # OpenCV takes no more than 32767 in one direction.
        out = [cv2.remap(image, flat[0][i:i + 30000, None], flat[1][i:i + 30000, None], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[:, 0] for i in range(0, u.size, 30000)]
        return np.concatenate(out).reshape(u.shape + image.shape[2:])


class Sides:
    """Him from all round, in the owner's second drawing: from the front, from his left, from his right and from behind, each
    1024 by 1024. The front one reaches no further than his fringe; what grows on the rest of his head comes from here."""
    SCALE, LEVEL = 51.0, 404.0
    # Where the middle of him (or, from aside, the tip of his nose, at NOSE) is, and which way the picture runs.
    NOSE = 4.0
    VIEWS = ((513.0, 1), (362.5, -1), (665.7, 1), (515.2, -1))
    # What is hair for sure, and what may be; in the picture as it was looked at, a little smaller.
    ZOOM = 1024 / 966
    SURE = (
        [(290, 330), (280, 240), (330, 170), (420, 110), (520, 100), (620, 150), (680, 240), (690, 320), (650, 290), (600, 260), (520, 240), (470, 290), (430, 280), (400, 220), (340, 270), (310, 340)],
        [(370, 230), (430, 150), (560, 110), (700, 140), (770, 250), (780, 350), (740, 420), (720, 480), (690, 500), (660, 440), (655, 360), (600, 320), (540, 320), (470, 260), (390, 250)],
        [(200, 330), (190, 230), (250, 140), (400, 110), (540, 150), (590, 220), (600, 260), (540, 220), (470, 300), (420, 330), (330, 340), (300, 370), (290, 480), (260, 480), (240, 430)],
        [(280, 300), (290, 180), (380, 110), (520, 105), (640, 150), (680, 260), (670, 340), (620, 440), (560, 500), (460, 510), (380, 490), (320, 430), (300, 360)],
    )
    MAYBE = (
        [(225, 60), (735, 60), (735, 345), (690, 375), (640, 370), (637, 290), (600, 305), (480, 335), (380, 300), (340, 330), (320, 390), (270, 380), (230, 340)],
        [(330, 60), (820, 60), (820, 420), (740, 560), (690, 555), (620, 485), (655, 440), (650, 370), (610, 360), (570, 365), (555, 428), (535, 420), (530, 360), (480, 312), (380, 325), (345, 312)],
        [(160, 60), (640, 60), (632, 250), (600, 325), (572, 250), (540, 262), (470, 345), (430, 400), (415, 430), (388, 420), (385, 380), (340, 358), (312, 400), (320, 480), (300, 560), (250, 560), (165, 330)],
        [(240, 60), (730, 60), (730, 350), (690, 400), (660, 480), (625, 565), (360, 570), (330, 500), (300, 400), (240, 350)],
    )

    @staticmethod
    def crisp(rgb):
        """What shines shines more, what is dark is darker."""
        low = cv2.GaussianBlur(rgb, (0, 0), 14) + 1e-3
        return low * np.clip(rgb / low, 0.2, 3) ** 1.45

    CHEEK = [(480, 345), (525, 385), (540, 440), (565, 500), (605, 520), (655, 565), (560, 640), (470, 635), (430, 590), (445, 520), (425, 465), (470, 440), (485, 395)]

    def __init__(self, paths):
        self.views = []
        for k, path in enumerate(paths):
            im = cv2.imread(str(path))
            srgb = im[:, :, ::-1].astype(np.float32) / 255
            rgb = np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4).astype(np.float32)
            light = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
            shape = (np.abs(im.astype(int) - im[5, 5].astype(int)).sum(2) > 40)
            sure, maybe = (cv2.fillPoly(np.zeros(light.shape, np.uint8), [np.int32(np.array(a[k]) * self.ZOOM)], 1) > 0 for a in (self.SURE, self.MAYBE))
            mask = np.where(maybe & shape, cv2.GC_PR_FGD, cv2.GC_BGD).astype(np.uint8)
            mask[sure & shape] = cv2.GC_FGD
            # Skin next to it, to tell them apart by.
            cv2.grabCut(im, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
            hair = cv2.morphologyEx(((mask == 1) | (mask == 3)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
            _, label, stats, _ = cv2.connectedComponentsWithStats(hair)
            hair = label == 1 + stats[1:, 4].argmax()
            _, label, stats, _ = cv2.connectedComponentsWithStats((~hair).astype(np.uint8))
            hair |= stats[label, 4] < 900
            solid = cv2.erode(hair.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
            full = Portrait.spread(light, solid, (2, 5, 12, 30))
            blur = [cv2.GaussianBlur(full, (0, 0), t) for t in (1.3, 3.6, 11, 32)]
            relief = 0.13 * np.tanh((blur[0] - blur[1]) * 9) + 0.3 * np.tanh((blur[1] - blur[2]) * 8) + 0.24 * np.tanh((blur[2] - blur[3]) * 6)
            away = [cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5) / self.SCALE for m in (hair, ~hair)]
            self.views.append({"hair": hair, "edge": cv2.GaussianBlur(away[0] - away[1], (0, 0), 1.2), "relief": relief, "locks": self.crisp(Portrait.spread(rgb, solid, (2, 5, 12, 30)))})
            if k in (1, 2):
                # The side of his face, without what has a shape of its own.
                bare = [((970 - a if k == 2 else a) * self.ZOOM, b * self.ZOOM) for a, b in self.CHEEK]
                bare = cv2.fillPoly(np.zeros(light.shape, np.uint8), [np.int32(bare)], 1) > 0
                near = cv2.dilate(hair.astype(np.uint8), np.ones((13, 13), np.uint8)) > 0
                small = cv2.resize(np.dstack([rgb, (bare & ~near & (cv2.erode(shape.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0))[..., None]]).astype(np.float32), None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
                self.views[k]["skin"] = cv2.resize(Portrait.spread(small[..., :3], small[..., 3] > 0.99, (1, 3, 8, 20, 50)), (1024, 1024), interpolation=cv2.INTER_CUBIC)
        rows = np.arange(-4.4, 6.6, 0.05)
        self.rows, self.ends = rows, []
        for k, first in ((3, 0), (1, 1), (2, 1)):
            broad = cv2.morphologyEx(self.views[k]["hair"].astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (45, 45)))
            mid, way = self.VIEWS[k]
            got = []
            for y in rows:
                on = np.where(broad[int(np.clip(self.LEVEL - (y - 0.12) * self.SCALE, 0, 1023))])[0]
                a = [(on.min() - mid) / self.SCALE * way, (on.max() + 1 - mid) / self.SCALE * way] if len(on) else [np.nan] * 2
                got.append(sorted(a))
            got = np.array(got) + (self.NOSE if first else 0)
            good = np.where(~np.isnan(got[:, 0]))[0]
            for c in (0, 1):
                got[:, c] = np.interp(rows, rows[good], got[good, c])
            self.ends.append(got)
            self.top = rows[good[-1]]
        self.wide = self.ends[0]
        self.deep = (self.ends[1] + self.ends[2]) / 2
        # Under the fringe the front runs straight down: there the outline of the hair cuts it off.
        front = self.deep[:, 1]
        brow = np.searchsorted(rows, 2.6)
        front[:brow] = front[brow]
        for ends in (self.wide, self.deep):
            for c in (0, 1):
                ends[:, c] = np.convolve(np.pad(ends[:, c], 8, mode="edge"), np.ones(17) / 17, "valid")

    def hull(self, p):
        """The head with all its hair, as smooth as an egg."""
        x, y, z = p
        a, b, c, e = (np.interp(y, self.rows, q).astype(np.float32) for q in (self.wide[:, 0], self.wide[:, 1], self.deep[:, 0], self.deep[:, 1]))
        ox, oz, hx, hz = (a + b) / 2, (c + e) / 2, (b - a) / 2, (e - c) / 2
        u, w = (x - ox) / hx, (z - oz) / hz
        d = ((np.abs(u) ** 2.25 + np.abs(w) ** 2.25 + 1e-9) ** (1 / 2.25) - 1) * np.minimum(hx, hz) * 0.9
        # The crown is round.
        d = smax(d, ell(p, (0, 1.0, -0.85), (5.0, self.top - 1.0, 5.4)), 0.5)
        return d

    def sight(self, p):
        """Which of the four sees a place best."""
        x, y, z = p
        a, b, c, e = (np.interp(y, self.rows, q).astype(np.float32) for q in (self.wide[:, 0], self.wide[:, 1], self.deep[:, 0], self.deep[:, 1]))
        u, w = (2 * x - a - b) / (b - a), (2 * z - c - e) / (e - c)
        n = np.sqrt(u * u + w * w) + 1e-6
        u, w = u / n, w / n
        weight = [np.maximum(k, 0) ** 5 for k in (w, u, -u, -w)]
        total = sum(weight)
        return [k / total for k in weight]

    def see(self, name, p, weight):
        x, y, z = p
        out = 0
        for k, across in enumerate((x, z - self.NOSE, z - self.NOSE, x)):
            if name not in self.views[k]:
                continue
            mid, way = self.VIEWS[k]
            image = self.views[k][name]
            u = (across * way * self.SCALE + mid).astype(np.float32)
            v = (self.LEVEL - (y - 0.12) * self.SCALE).astype(np.float32)
            flat = u.ravel(), v.ravel()
            got = np.concatenate([cv2.remap(image, flat[0][i:i + 30000, None], flat[1][i:i + 30000, None], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[:, 0] for i in range(0, u.size, 30000)]).reshape(u.shape + image.shape[2:])
            out = out + got * (weight[k][..., None] if image.ndim == 3 else weight[k])
        return out


PORTRAIT = None
SIDES = None


# ------------------------------------------------------------------------------------------------ meshes

class Grid:
    def __init__(self, low, high, cell):
        self.low, self.cell = np.asarray(low, np.float32), cell
        self.n = [int(math.ceil((b - a) / cell)) + 1 for a, b in zip(low, high)]
        self.axes = [self.low[i] + cell * np.arange(self.n[i], dtype=np.float32) for i in range(3)]

    def points(self, window=None):
        ax = self.axes if window is None else [a[w] for a, w in zip(self.axes, window)]
        return np.meshgrid(*ax, indexing="ij", sparse=False)

    def window(self, c, r):
        return tuple(slice(max(0, int((c[i] - r - self.low[i]) / self.cell)), min(self.n[i], int((c[i] + r - self.low[i]) / self.cell) + 2)) for i in range(3))

    def surface(self, d):
        v, f, _, _ = marching_cubes(d.astype(np.float32), 0.0, spacing=(self.cell,) * 3)
        return v + self.low, f


def sample(grid, d, v):
    """The field at any place, between its cells; far away outside it."""
    q = (v - grid.low) / grid.cell
    n = np.array(grid.n)
    out = np.any((q < 0) | (q > n - 1.001), axis=1)
    q = np.clip(q, 0, n - 1.001)
    i = q.astype(int)
    t = (q - i).astype(np.float32)
    s = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = np.abs(1 - a - t[:, 0]) * np.abs(1 - b - t[:, 1]) * np.abs(1 - c - t[:, 2])
                s = s + w * d[i[:, 0] + a, i[:, 1] + b, i[:, 2] + c]
    return np.where(out, 3.0, s)


def shaded(v, f, rgb, fields, reach=1.0, much=1.0):
    """Darkens the colour where something else is near: soft shadow, from the solids themselves. Red goes last, as in skin."""
    n = np.zeros_like(v)
    face = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3):
        for a in range(3):
            n[:, a] += np.bincount(f[:, k], face[:, a], len(v)).astype(np.float32)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    dark, weight = 0, 0.62
    for h in (0.06, 0.14, 0.3, 0.6, 1.1):
        h *= reach
        near = np.min([sample(g, d, v + n * h) for g, d in fields], axis=0)
        dark = dark + weight * np.clip((h - near) / h, 0, 1)
        weight *= 0.72
    light = np.clip(1 - 0.62 * dark, 0.04, 1)[:, None] ** np.reshape(much, (-1, 1))
    return rgb * light ** np.array([[0.6, 0.92, 1.0]], np.float32)


def linear(c):
    c = np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255], np.float32) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def blend(a, b, t):
    return a + (b - a) * np.clip(t, 0, 1)[:, None]


def noise(v, scale, seed=0):
    """Soft bumps between about -1 and 1."""
    r = np.random.default_rng(seed)
    out = np.zeros(len(v), np.float32)
    for k in range(9):
        w = r.normal(size=3)
        w *= scale * (0.6 + 0.12 * k) / np.linalg.norm(w)
        out += np.sin(v @ w + r.uniform(0, 6.3)) / 3
    return out


def make(name, v, f, rgb):
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(v))
    mesh.vertices.foreach_set("co", np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).astype(np.float32).ravel())
    mesh.loops.add(f.size)
    mesh.loops.foreach_set("vertex_index", f.ravel().astype(np.int32))
    mesh.polygons.add(len(f))
    mesh.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, dtype=np.int32))
    mesh.polygons.foreach_set("use_smooth", np.ones(len(f), bool))
    colour = mesh.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    colour.data.foreach_set("color", np.concatenate([rgb, np.ones((len(v), 1), np.float32)], 1).astype(np.float32).ravel())
    mesh.update(calc_edges=True)
    mesh.validate()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    return o


BLUSH, LIP = linear(0xDE6450), linear(0xC97C66)


def paint_head(v, big):
    p = [v[:, 0], v[:, 1], v[:, 2]]
    x, y, z = p
    ax = np.abs(x)
    _, lip, rim, base = head(p, big)
    c = np.repeat(PORTRAIT.tone[None], len(v), 0).astype(np.float32)
    px, py = (x, y) if big else play(x, y)
    c = blend(c, PORTRAIT.at(PORTRAIT.plain if big else PORTRAIT.smile, px * (1 - np.where(ax > 3.75, 0.035, 0.09 * step(ax, 1.4, 3.0)) * step(y, 0.6, -0.8)), py), np.maximum(step(z, -0.2, 0.9), step(ax, 3.74, 3.9) * step(z, -1.6, -0.6)))
    c = c * (1 - 0.5 * PORTRAIT.at(PORTRAIT.browed, *((x, y) if big else play(x, y))) * step(z, 0.5, 1))[:, None]
    # What looks aside, and all behind it, is as the second drawing has it from there.
    aside = SIDES.see("skin", p, [0 * x, (x > 0).astype(np.float32), (x <= 0).astype(np.float32), 0 * x]) * 1.2
    both = SIDES.see("skin", [-x, y, z], [0 * x, (x <= 0).astype(np.float32), (x > 0).astype(np.float32), 0 * x]) * 1.2
    c = blend(c, aside + (both - aside) * step(ax, 0.8, 0)[:, None] * 0.5, step(z, 2.3, 0.7))
    # The picture shows no more of his ears than their front.
    near, deep = ear([ax, y, z])
    c = blend(c, blend(blend(np.repeat(PORTRAIT.tone[None], len(v), 0), BLUSH, 0.22 + 0.2 * step(y, -0.9, -1.8)), linear(0xA8452F), 0.45 * deep), step(near, 0.12, 0.02) * step(ax, 3.7, 3.95))
    bx, by = ax - EYE[0], y - EYE[1]
    q = np.clip((bx / 0.7) ** 2, 0, 1.5)
    ball = np.sqrt(bx ** 2 + by ** 2 + (z - EYE[2]) ** 2)
    # Lashes: a dark line along the upper lid.
    near = step(ball, BALL + 0.25, BALL + 0.13) * step(z, 1.7, 2.1)
    c = blend(c, linear(0x40240F), 0.85 * near * np.exp(-((by - 0.415 * (1 - q ** 1.25)) / 0.035) ** 2) * step(q, 1.25, 1.0))
    if big:
        c = blend(c, LIP * (1 + 0.07 * noise(v, 13, 9))[:, None], step(lip, 0.1, 0.03) * step(rim, -0.4, -0.2) * step(z, 0.3, 0.6))
    inside = step(rim, -0.02, -0.14) * step(base, -0.02, -0.15)
    back = step(z, 0.7, -0.3) if big else step(z, 2.6, 1.2)
    red = blend(np.repeat(linear(0xD2555A if big else 0x7A2426)[None], len(v), 0), linear(0xA8262F if big else 0x5A1418), back)
    if big:
        red = blend(red, linear(0x6E0F16), step(z, -0.65, -0.95))
        red = blend(red, linear(0x100102), step(z, -0.9, -1.4))
    else:
        red = blend(red, linear(0x2C0608), back)
    c = blend(c, red * (1 + 0.06 * noise(v, 7, 4))[:, None], np.maximum(inside, step(base, -0.3, -0.55)) * step(z, -2.2, -1.8))
    return np.clip(c, 0, 1)


def painted(v, big):
    """How much shadow to add: little where the picture has it already, all of it in the mouth."""
    _, _, rim, base = head([v[:, 0], v[:, 1], v[:, 2]], big)
    mouth = step(rim, 0.1, -0.05) * step(base, -0.05, -0.2)
    return np.maximum(0.3, mouth)


def hair(cell):
    """Cut along the outlines of the locks in the drawing, and carved after the light in them."""
    g = Grid((-5.4, -4.4, -6.2), (5.4, 7.0, 4.8), cell)
    d = np.full(g.n, 3.0, np.float32)
    # In slabs, to spare memory.
    for i in range(0, g.n[1], 24):
        w = (slice(None), slice(i, i + 24), slice(None))
        p = g.points(w)
        egg = SIDES.hull(p)
        near = (egg > -1.0) & (egg < 0.6)
        q = [k[near] for k in p]
        weight = SIDES.sight(q)
        edge = SIDES.see("edge", q, weight)
        # Towards their ends the locks grow thin.
        thin = 0.4 * (1 - np.clip(edge / 0.4, 0, 1)) ** 2
        out = egg[near] - SIDES.see("relief", q, weight) + thin
        out = smin(out, skull(q) - 0.14, 0.1)
        slab = np.where(egg < 0, -1.0, 3.0).astype(np.float32)
        slab[near] = smax(out, -edge, 0.06)
        d[w] = slab
    # What will not lie down: on his crown, and where the locks turn outwards at his sides.
    flicks = []
    for x, y, z in ((3.75, 4.45, -0.9), (4.85, 3.0, -0.6), (4.95, 1.4, -0.5), (4.75, 0.55, -0.9), (4.7, 2.2, -2.2), (-4.75, 2.95, -0.7), (-4.95, 1.35, -0.5), (-4.8, 0.55, -0.9), (-4.7, 2.1, -2.2)):
        flicks.append([(x * 0.76, y + (0.3 if y > 4 else 0.85), z + 0.15, 0.42), (x * 0.88, y + (0.12 if y > 4 else 0.3), z + 0.1, 0.3), (x * 0.965, y + 0.02, z, 0.16), (x * 1.02, y + 0.08, z - 0.05, 0.03)])
    for path in (*flicks, [(-1.7, 5.2, -2.5, 0.3), (-1.75, 5.75, -2.4, 0.2), (-1.5, 6.1, -2.2, 0.12), (-1.1, 6.4, -2.05, 0.03)], [(-1.7, 5.2, -2.7, 0.28), (-2.1, 5.6, -3.0, 0.2), (-2.6, 5.7, -3.4, 0.12), (-3.05, 5.5, -3.75, 0.03)]):
        for a, b in zip(path, path[1:]):
            w = g.window([(a[k] + b[k]) / 2 for k in range(3)], 1.0)
            d[w] = smin(d[w], cone(g.points(w), a[:3], b[:3], a[3], b[3]), 0.12)
    # Nothing of it inside his head: that would show in his mouth.
    for i in range(0, g.n[1], 24):
        w = (slice(None), slice(i, i + 24), slice(None))
        d[w] = np.maximum(d[w], -skull(g.points(w)) - 0.45)
    v, f = g.surface(d)
    keep = skull([v[:, 0], v[:, 1], v[:, 2]])[f].max(1) > -0.3
    used, f = np.unique(f[keep], return_inverse=True)
    v, f = v[used], f.reshape(-1, 3)
    p = [v[:, 0], v[:, 1], v[:, 2]]
    c = SIDES.see("locks", p, SIDES.sight(p)) * np.array([1.4, 1.52, 1.58], np.float32)
    return (v, f, np.clip(c, 0, 1)), (g, d)


def waffle(cell):
    """The waffle in his hands, with butter: the front as painted, pits in the back as well."""
    g = Grid((-4.6, -2.1, -0.9), (4.6, 2.1, 1.0), cell)
    x, y, z = g.points()
    lane = [k[:, :, 0] for k in (x, y)]
    top, inner = (PORTRAIT.at(k, *lane, Portrait.PLATE)[..., None] for k in (PORTRAIT.crust, PORTRAIT.edge))
    d = smax(smax((z - top) * 0.7, -inner, 0.12), (-0.42 - z), 0.25)
    a, b = (x + y) * 0.7071, (x - y) * 0.7071
    pa, pb = (np.abs((q / 1.12) % 1 - 0.5) * 1.12 for q in (a, b))
    d = smax(d, -smax(smax(np.maximum(pa, pb) - 0.42, z + 0.18, 0.04), 0.25 - inner, 0.06), 0.07)
    v, f = g.surface(d)
    c = PORTRAIT.at(PORTRAIT.dough, v[:, 0], v[:, 1], Portrait.PLATE)
    return [(v, f, shaded(v, f, np.clip(c, 0, 1), [(g, d)], 0.5, 0.35))]


def hand(cell):
    """His left hand (+X) round the end of the waffle: fingers in front, thumb behind, in a knitted sleeve."""
    g = Grid((2.2, -4.0, -2.4), (6.9, 2.6, 1.7), cell)
    p = g.points()
    x, y, z = p
    palm = cone(p, (4.75, 0.85, -0.12), (4.75, -0.75, -0.12), 0.58, 0.62)
    skin = smin(palm, cone(p, (4.8, -0.6, -0.2), (5.35, -2.4, -0.5), 0.72, 0.68), 0.45)
    size = (0.93, 1.0, 0.97, 0.82)
    reach = (3.15, 2.95, 3.05, 3.42)
    for k in range(4):
        s = size[k]
        h = 1.1 - 0.62 * k
        lean = 0.12 - 0.07 * k
        a, b_, c_, d_ = (4.85, h, 0.18), (4.5, h, 0.86), (3.85, h + lean * 0.6, 0.98), (reach[k], h + lean, 0.74)
        finger = smin(cone(p, a, b_, 0.36 * s, 0.335 * s), cone(p, b_, c_, 0.335 * s, 0.3 * s), 0.08)
        finger = smin(finger, cone(p, c_, d_, 0.3 * s, 0.25 * s), 0.06)
        for jx in (4.35, 3.85):
            finger = finger + 0.018 * np.exp(-((x - jx) / 0.05) ** 2) + 0.014 * np.exp(-((x - jx - 0.11) / 0.04) ** 2)
        skin = smin(skin, finger, 0.09)
    thumb = smin(cone(p, (4.8, 0.2, -0.45), (4.1, 0.85, -0.85), 0.42, 0.36), cone(p, (4.1, 0.85, -0.85), (3.3, 1.0, -0.78), 0.35, 0.26), 0.08)
    skin = smin(skin, thumb, 0.2)
    field = [(g, skin)]
    v, f = g.surface(skin)
    c = np.repeat(PORTRAIT.tone[None], len(v), 0) * (1 + 0.04 * noise(v, 3.4, 6))[:, None]
    red = sum(np.exp(-((v[:, 0] - 4.55) ** 2 + (v[:, 1] - 1.1 + 0.62 * k) ** 2 + (v[:, 2] - 1.15) ** 2) / 0.07) + np.exp(-((v[:, 0] - reach[k]) ** 2 + (v[:, 1] - 1.1 + 0.62 * k) ** 2 + (v[:, 2] - 0.8) ** 2) / 0.12) for k in range(4))
    c = blend(c, BLUSH, 0.36 * red)
    parts = [(v, f, shaded(v, f, np.clip(c, 0, 1), field, 0.5))]
    for k in range(4):
        s, h = size[k], 1.1 - 0.62 * k + 0.12 - 0.07 * k
        cx = reach[k] + 0.0
        n = Grid((cx - 0.35, h - 0.3, 0.6), (cx + 0.4, h + 0.3, 1.2), 0.018)
        q = n.points()
        nv, nf = n.surface(ell(q, (cx - 0.02, h, 0.74 + 0.19 * s), (0.23 * s, 0.165 * s, 0.085)))
        parts.append((nv, nf, np.repeat(linear(0xF6CDB8)[None], len(nv), 0)))
    # The sleeve, knitted in ribs, goes down and out.
    g = Grid((3.6, -6.8, -3.4), (8.6, -1.2, 1.6), cell)
    q = g.points()
    a, b_ = np.array([5.05, -1.55, -0.35]), np.array([6.5, -5.8, -1.0])
    axis = (b_ - a) / np.linalg.norm(b_ - a)
    along = sum((q[i] - a[i]) * axis[i] for i in range(3))
    off = [q[i] - a[i] - axis[i] * along for i in range(3)]
    r = np.sqrt(sum(o * o for o in off))
    turn = np.arctan2(off[2], off[0])
    cuff = step(along, 0.95, 0.75)
    fold = 0.1 * np.sin(along * 3.4 + 1.5 * np.sin(turn + 1)) * step(along, 0.9, 1.6)
    wide = 0.98 + 0.13 * np.maximum(along - 0.8, 0) + 0.1 * step(along, 0.7, 1.1) + fold + 0.03 * np.sin(turn * 26) * (0.5 + 0.5 * cuff)
    sleeve = smax(r - wide, np.abs(along - 2.2) - 2.25, 0.2)
    sleeve = smax(sleeve, -np.maximum(r - 0.8, along - 0.5), 0.08)
    v, f = g.surface(sleeve)
    parts.append((v, f, shaded(v, f, np.clip(np.repeat(linear(0xE9DEC6)[None], len(v), 0) * (1 + 0.05 * noise(v, 8, 2))[:, None], 0, 1), [(g, sleeve)], 0.4)))
    return parts


def teeth(cell, big):
    """The upper row. In the wide mouth one is missing, and in the smile they are small and close."""
    g = Grid((-3, -4.6, 0), (3, -1.6, 4.6), cell)
    d = np.full(g.n, 3.0, np.float32)
    n = 11 if big else 10
    for k in range(n):
        if big and k == 7:
            continue
        if big:
            a = math.pi * (0.12 + 0.076 * k)
            cx, cy = 2.42 * math.copysign(abs(math.cos(a)) ** 0.9, math.cos(a)), -3.35 + 1.16 * math.sin(a) ** 0.9 - 0.36
            half, tall = 0.31 - 0.012 * abs(k - 5) ** 1.3, 0.42 - 0.02 * abs(k - 5)
        else:
            # Two broad ones in front, and ever smaller to the sides.
            place = abs(k - 4.5) - 0.5
            half = (0.215, 0.15, 0.15, 0.12, 0.1)[int(place)]
            cx = math.copysign((0.22, 0.6, 0.905, 1.165, 1.36)[int(place)], k - 4.5)
            tall = 0.27 - 0.028 * place
            cy = -2.39 - 0.12 * (cx / 1.52) ** 2 + (0.27 - tall) * 0.5 + float(grin(cx))
        z = depth(cx, cy - 0.1, -0.36 if big else -0.3, big)
        turn = math.atan2(cx, 3.4)
        w = g.window((cx, cy, z), 0.95)
        q = g.points(w)
        ox, oy, oz = q[0] - cx, q[1] - cy, q[2] - z
        lx, lz = ox * math.cos(turn) - oz * math.sin(turn), ox * math.sin(turn) + oz * math.cos(turn)
        tilt = -0.05 * cx
        lx, ly = lx * math.cos(tilt) - oy * math.sin(tilt), lx * math.sin(tilt) + oy * math.cos(tilt)
        one = box([lx * (1 + 0.22 * ly), ly + (0.06 * math.sin(k * 2.3) if big else 0), lz + (0.12 * ly * ly if big else 0)], (0, 0, 0), (half, tall, 0.15), 0.1 if not big else 0.145)
        d[w] = np.minimum(d[w], one)
    v, f = g.surface(d)
    return v, f, blend(np.repeat(linear(0xFBF6EA)[None], len(v), 0), linear(0xE3CFA6), 0.75 * step(v[:, 1] - (-3.4 + 1.16 * np.sqrt(np.clip(1 - (v[:, 0] / 2.5) ** 2, 0, 1))), -0.15, 0.3) if big else 0.0 * v[:, 0])


def gums(cell):
    """What the teeth of the wide mouth stand in: it bulges over every root and comes down between them."""
    g = Grid((-3, -4.2, -0.5), (3, -1.4, 4.6), cell)
    d = np.full(g.n, 3.0, np.float32)
    row = []
    for k in range(23):
        a = math.pi * (0.12 + 0.038 * (k - 1))
        cx, cy = 2.42 * math.copysign(abs(math.cos(a)) ** 0.9, math.cos(a)), -3.35 + 1.16 * max(math.sin(a), 0) ** 0.9 - 0.36
        row.append((cx, cy, depth(cx, cy - 0.1, -0.36, True)))
    for k, (cx, cy, z) in enumerate(row):
        root = k % 2 == 1
        c = (cx, cy + (0.56 if root else 0.44), z + 0.03)
        w = g.window(c, 1.0)
        d[w] = smin(d[w], ell(g.points(w), c, (0.29, 0.36, 0.27) if root else (0.17, 0.44, 0.22)), 0.14)
    q = g.points()
    v, f = g.surface(smax(d, gulp(q[0], q[1]) - 0.06, 0.05))
    c = blend(np.repeat(linear(0xDE7274)[None], len(v), 0), linear(0xEE9A94), 0.5 + 0.3 * noise(v, 6, 31))
    return v, f, c


def uvula(cell):
    g = Grid((-0.55, -1.3, -0.55), (0.55, 0.25, 0.55), cell)
    p = g.points()
    d = smin(cone(p, (0, 0.12, 0), (0, -0.4, 0), 0.36, 0.17), cone(p, (0, -0.4, 0), (0, -0.88, 0.02), 0.165, 0.265), 0.14)
    v, f = g.surface(d)
    return v, f, blend(np.repeat(linear(0xD9535C)[None], len(v), 0), linear(0xEE7F83), step(v[:, 1], -0.3, -0.9))


def eyeball(name):
    """Rings about +Z, close together where the colours change."""
    rings = [0, 0.08, 0.165, 0.175, 0.24, 0.33, 0.37, 0.415, 0.43, 0.5, 0.62, 0.85, 1.25, 1.8]
    n = 40
    v, c = [], []
    pupil, iris, edge, white = linear(0x060505), linear(0x7E8B94), linear(0x46525B), linear(0xEFEAE2)
    for a in rings:
        r = BALL * (1 + 0.05 * max(0, 1 - (a / 0.43) ** 2))
        for i in range(n):
            u = i / n * 2 * math.pi
            v.append((r * math.sin(a) * math.cos(u), r * math.sin(a) * math.sin(u), r * math.cos(a)))
            streak = 0.9 + 0.14 * math.sin(i * 5.1) * math.sin(i * 2.3)
            if a < 0.17:
                k = pupil
            elif a < 0.35:
                k = iris * streak * (1.35 - 1.6 * (a - 0.17))
            elif a < 0.42:
                k = edge
            else:
                k = white * (1 - 0.15 * max(0, a - 0.45)) * np.array([1, 0.985 - 0.05 * max(0, a - 0.6), 0.97 - 0.06 * max(0, a - 0.6)])
            c.append(np.clip(k, 0, 1))
    f = []
    for j in range(len(rings) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            f += [(a, a + n, b + n), (a, b + n, b)]
    # The window of heaven in it.
    for i in range(n):
        u = i / n * 2 * math.pi
        for k in (0.0, 0.062):
            a = np.array([-0.17 + k * math.cos(u), 0.19 + k * math.sin(u), 0])
            v.append((a[0], a[1], math.sqrt((BALL * (1.052 if k == 0 else 1.035)) ** 2 - a[0] ** 2 - a[1] ** 2)))
            c.append((1, 1, 1))
        o = len(rings) * n
        f.append((o + 2 * i, o + 2 * i + 1, o + 2 * ((i + 1) % n) + 1))
    return make(name, np.array(v, np.float32), np.array(f), np.array(c, np.float32))


# ------------------------------------------------------------------------------------------------ bake and export

def select(*objects):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def join(name, objects):
    select(*objects)
    if len(objects) > 1:
        bpy.ops.object.join()
    objects[0].name = name
    return objects[0]


def lighter(o, share):
    copy = o.copy()
    copy.data = o.data.copy()
    copy.name = f"{o.name}_low"
    bpy.context.collection.objects.link(copy)
    m = copy.modifiers.new("less", "DECIMATE")
    m.ratio = share
    select(copy)
    bpy.ops.object.modifier_apply(modifier="less")
    return copy


def coloured(name, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    a = t.nodes.new("ShaderNodeVertexColor")
    a.layer_name = "Col"
    b = t.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    t.links.new(a.outputs["Color"], b.inputs["Base Color"])
    return m


def bake(high, low, size, name, cage):
    """Colour and relief, from the fine mesh onto the light one."""
    scene = bpy.context.scene
    select(low)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.003, area_weight=0.3)
    bpy.ops.object.mode_set(mode="OBJECT")
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    low.data.materials.clear()
    low.data.materials.append(m)
    images = {}
    for kind, space in (("colour", "sRGB"), ("relief", "Non-Color")):
        im = bpy.data.images.new(f"{name}_{kind}", size, size, float_buffer=kind != "relief")
        im.colorspace_settings.name = space if kind != "colour" else "Linear Rec.709"
        node = t.nodes.new("ShaderNodeTexImage")
        node.image = im
        t.nodes.active = node
        select(high, low)
        bpy.context.view_layer.objects.active = low
        scene.cycles.samples = 4 if kind == "colour" else 1
        kw = dict(use_selected_to_active=True, cage_extrusion=cage, max_ray_distance=cage * 2.5, margin=6)
        if kind == "colour":
            bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, **kw)
        else:
            bpy.ops.object.bake(type="NORMAL", **kw)
        images[kind] = (im, node)
    n = size * size * 4
    c = np.empty(n, np.float32)
    images["colour"][0].pixels.foreach_get(c)
    c = c.reshape(-1, 4)
    rgb = np.clip(c[:, :3], 0, 1)
    rgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - 0.055)
    out = bpy.data.images.new(f"{name}_baked", size, size)
    out.pixels.foreach_set(np.concatenate([rgb, np.ones((len(c), 1), np.float32)], 1).astype(np.float32).ravel())
    out.pack()
    for im, node in images.values():
        t.nodes.remove(node)
    b = t.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.5
    node = t.nodes.new("ShaderNodeTexImage")
    node.image = out
    t.links.new(node.outputs["Color"], b.inputs["Base Color"])
    relief = t.nodes.new("ShaderNodeTexImage")
    relief.image = images["relief"][0]
    relief.image.pack()
    bump = t.nodes.new("ShaderNodeNormalMap")
    t.links.new(relief.outputs["Color"], bump.inputs["Color"])
    t.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    if low.data.color_attributes:
        low.data.color_attributes.remove(low.data.color_attributes[0])


def world():
    """Late sun, a camera."""
    scene = bpy.context.scene
    sky = bpy.data.worlds.new("w")
    sky.use_nodes = True
    sky.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.68, 0.8, 1)
    sky.node_tree.nodes["Background"].inputs[1].default_value = 0.7
    scene.world = sky
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3.4
    sun.data.color = (1, 0.82, 0.62)
    sun.data.angle = 0.05
    sun.rotation_euler = (0.85, 0.0, -0.55)
    bpy.context.collection.objects.link(sun)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = 71
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    scene.render.resolution_x, scene.render.resolution_y = 500, 600
    scene.view_settings.view_transform = "AgX"


def preview(path, shots):
    scene = bpy.context.scene
    cam = scene.camera
    for i, (eye, aim) in enumerate(shots):
        e, a = (Vector((p[0], -p[2], p[1])) for p in (eye, aim))
        cam.location = e
        cam.rotation_euler = (a - e).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = f"{path}{i}.png"
        bpy.ops.render.render(write_still=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--portrait", type=Path, required=True, help="the painted picture of him")
    ap.add_argument("--sides", type=Path, nargs=4, required=True, help="the second drawing: front, his left, his right, back")
    ap.add_argument("--output", type=Path, default=ROOT / "public" / "models" / "kid.glb")
    ap.add_argument("--preview", help="render pictures to PATH0.png, PATH1.png …")
    ap.add_argument("--draft", action="store_true", help="coarse, pictures only")
    args = ap.parse_args(argv)
    began = time.time()
    global PORTRAIT, SIDES
    PORTRAIT = Portrait(args.portrait)
    SIDES = Sides(args.sides)

    def log(*a):
        print(f"[{time.time() - began:5.1f}]", *a, flush=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.engine = "CYCLES"
    fine = 0.055 if args.draft else 0.04

    made = {}
    locks, mane = hair(fine)
    log("hair", len(locks[1]))
    solid = {}
    for name, big in (("Smile", False), ("Gulp", True)):
        g = Grid((-4.9, -6.2 if not big else -5.2, -5.6), (4.9, 5.7, 4.9), fine)
        d = head(g.points(), big)[0]
        near = [(g, d), mane]
        solid[big] = (g, d)
        parts = []
        v, f = g.surface(d)
        parts.append(make(f"{name}_Skin", v, f, shaded(v, f, paint_head(v, big), near, 1, painted(v, big))))
        g = Grid((-2.5, -5.4, -2.0), (2.5, -3.0, 3.6), fine)
        v, f = g.surface(tongue(g.points(), big))
        c = blend(np.repeat(linear(0xE27C82)[None], len(v), 0), linear(0xB94550), np.exp(-(v[:, 0] / 0.1) ** 2) * 0.6)
        parts.append(make("Tongue", v, f, shaded(v, f, c, near)))
        v, f, c = teeth(fine * 0.75, big)
        parts.append(make("Teeth", v, f, shaded(v, f, c, near, 0.6)))
        if big:
            v, f, c = gums(fine * 0.75)
            parts.append(make("Gums", v, f, shaded(v, f, c, near, 0.6, 0.7)))
        made[f"{name}_Face"] = parts
        log(name, sum(len(o.data.polygons) for o in parts))
    made["Hair"] = [make("Hair", locks[0], locks[1], shaded(*locks, [mane, solid[False]], 0.7, 0.35 + 0.65 * step(locks[0][:, 2], -0.2, -1.2)))]
    made["Snack"] = [make("Snack", *part) for part in waffle(fine * 0.8)]
    made["Hand"] = [make("Hand", *part) for part in hand(fine * 0.8)]
    log("waffle and hand")
    made["Uvula"] = [make("Uvula", *uvula(fine * 0.6))]
    eyes = [eyeball("Eye")]
    skin = coloured("skin", 0.45)
    for parts in (*made.values(), eyes):
        for o in parts:
            o.data.materials.append(skin)

    def show(big):
        """Puts him together for a picture."""
        extra = []
        for side in (1, -1):
            e = eyes[0].copy()
            e.hide_render = False
            e.location = (side * EYE[0], -EYE[2], EYE[1])
            bpy.context.collection.objects.link(e)
            extra.append(e)
        for key, on in (("Smile_Face", not big), ("Gulp_Face", big), ("Snack", not big), ("Hand", not big), ("Uvula", big)):
            for o in objects[key]:
                o.hide_render = not on
                if key in ("Snack", "Hand"):
                    o.location = (0, -4.6, -5.2)
                if key == "Uvula":
                    o.location = (0, 0.3, -2.45)

    objects = made
    if not args.draft:
        objects = {}
        plan = {"Smile_Face": (9000, 1024, 0.05), "Gulp_Face": (11000, 1024, 0.05), "Hair": (15000, 1024, 0.07), "Snack": (4500, 512, 0.05), "Hand": (4200, 512, 0.04), "Uvula": (500, 128, 0.03)}
        for name, (faces, size, cage) in plan.items():
            fineone = join(f"{name}_fine", made[name])
            for other in bpy.context.scene.objects:
                other.hide_render = other is not fineone
            low = lighter(fineone, faces / len(fineone.data.polygons))
            low.hide_render = False
            bake(fineone, low, size, name, cage)
            fineone.hide_render = True
            low.name = name
            objects[name] = [low]
            log("baked", name, len(low.data.polygons))
        eyes[0].hide_render = False
        select(*(o for parts in objects.values() for o in parts), *eyes)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=str(args.output), export_format="GLB", use_selection=True, export_yup=True, export_image_format="WEBP", export_image_quality=84, export_tangents=False, export_vertex_color="ACTIVE", export_animations=False)
        log("written", args.output, args.output.stat().st_size)
        for parts in objects.values():
            for o in parts:
                o.hide_render = False
    if args.preview:
        eyes[0].hide_render = True
        world()
        show(False)
        preview(f"{args.preview}a", [((0, -1.2, 26), (0, -0.1, 0)), ((14, -3, 21), (0, -0.1, 0))])
        show(True)
        preview(f"{args.preview}b", [((0, -2.6, 13), (0, -2.0, 0)), ((5, -3, 11), (0, -2.4, 2))])
        log("pictures")


main()
