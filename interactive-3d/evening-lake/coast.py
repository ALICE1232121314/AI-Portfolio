from PIL import Image, ImageDraw, ImageFilter, ImageOps
import numpy as np, math as m, random as R
from pathlib import Path

base = Path(__file__).resolve().parent
R.seed(701)
rng = np.random.default_rng(1207)
W, H = 3600, 2160
X, Y = np.meshgrid(np.arange(W, dtype="f") / 1.8, np.arange(H, dtype="f") / 1.8)


def col(s):
    return np.array(list(bytes.fromhex(s)), dtype="f")


def noise(w, h):
    return np.asarray(
        Image.fromarray(rng.normal(size=(h, w)).astype("f")).resize((W, H), Image.Resampling.BICUBIC)
    )


def clip(z):
    return np.clip(z, 0, 1)


def colorise(x, keys):
    l, c = zip(*keys)
    rgb = np.array([col(a) for a in c])
    return np.stack([np.interp(x, l, co) for co in rgb.T], 2).astype("f")


def mix(a, b, f):
    return a + (b - a) * clip(f)[:, :, None]


def image(a):
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"))


X -= 500
xs, ys = 668, 428
rad = np.full_like(X, 8000.0)
background = colorise(
    Y,
    [
        (0, "172b86"),
        (110, "2450c1"),
        (246, "5866db"),
        (375, "a085ec"),
        (573, "ff96b2"),
        (688, "ffb450"),
        (767, "ffe999"),
        (920, "97ccf3"),
    ],
)
background = mix(background, col("57befa"), 0.12 * np.sin(X / 225) ** 2)
background = mix(background, col("ffb986"), np.exp(-((rad / 152) ** 2)) * 0.61)
# high altitude streaks
warp = noise(4, 8) * 9 + noise(6, 22) * 4
f1 = noise(6, 54) * 0.6 + noise(15, 117) * 0.26 + noise(12, 176) * 0.22 + noise(28, 275) * 0.13
wisp = clip((f1 - 0.37) * 1.27) * clip((Y - 116 - 0.25 * X) / 60) * clip((735 - Y) / 215)
rows = np.clip(((Y - 108 + 0.22 * X + warp) * 1.8).astype(int), 0, H - 1)
cols = np.arange(W)[None, :]
background = mix(background, col("ffe3ef"), 0.48 * wisp[rows, cols])
relief = np.zeros_like(X)
# billows, layered self-shaded cloud relief
wx = 0
wy = 0
fz = 0
for scale, p in [(18, 6.1), (33, 3.95), (65, 2.48), (133, 1.6), (228, 0.9), (440, 0.5), (710, 0.28)]:
    wx = wx + p * noise(scale, scale)
    wy = wy + p * noise(scale, scale)
    fz = fz + noise(scale, scale) * p


def cloud(spec, index):
    global background, relief
    top = np.full_like(X, -300)
    sheen = np.zeros_like(X)
    heights = np.zeros_like(X)

    def ball(x, y, r, z, ratio=1):
        y0 = max(0, int((y - r - 2) * 1.8))
        y1 = max(0, int((y + r + 2) * 1.8))
        x0 = max(0, int((x + 500 - r * ratio - 2) * 1.8))
        x1 = max(0, int((x + 500 + r * ratio + 2) * 1.8))
        if y1 <= y0 or x1 <= x0:
            return
        sl = np.s_[y0:y1, x0:x1]
        a = (X[sl] - x) / ratio
        b = Y[sl] - y
        d = r * r - a * a - b * b
        dz = np.sqrt(np.maximum(d, 0))
        q = dz + z
        sel = (d > 0) & (q > top[sl])
        top[sl][sel] = q[sel]
        l = (a * 0.57 - b * 0.79 + dz * 0.18) / r
        sheen[sl][sel] = l[sel]
        heights[sl][sel] = (-b / r)[sel]

    for x, y, r in spec:
        ball(x, y, r, 0, 1.17)
        for ii in range(34):
            ang = R.random() * 6.283
            xx, yy = m.cos(ang), m.sin(ang)
            q = R.uniform(0.32, 1.0)
            s = R.uniform(0.14, 0.5) * r * (1.25 - q * 0.46)
            xx = x + xx * q * r * 1.13
            yy = y + yy * q * r * 0.98
            z = r * m.sqrt(1 - q * q) * R.uniform(0.49, 1.04) - s * 0.5
            ball(xx, yy, s, z, 1.25)
            for i in range(7):
                ang = R.random() * 6.28
                sz = s * R.uniform(0.08, 0.41)
                ball(xx + s * m.cos(ang) * 1.08, yy + s * m.sin(ang) * 0.89, sz, z - 0.17 * s, 1.27)
    f = 0.59 if index != 0 else 0.33
    a = np.clip(((X + 500 + wx * f) * 1.8).astype(int), 0, W - 1)
    b = np.clip(((Y + wy * f) * 1.8).astype(int), 0, H - 1)
    mask = top[b, a] > -299
    sh = sheen[b, a]
    hh = top[b, a]
    relief = np.where(mask, 1.25 + np.clip(hh, 0, 230) * 0.019 + index * 0.38, relief)
    light = sh * 0.465 + np.minimum(0.135, hh * 0.0016) + 0.352 + fz * 0.0069 - (Y - 370) * 0.00052
    if index == 0:
        light += 0.18
    c = colorise(
        light,
        [
            (-0.48, "36268c"),
            (0.04, "6741bb"),
            (0.2, "a866d4"),
            (0.34, "ea70a7"),
            (0.373, "ff88ac"),
            (0.51, "ff9c80"),
            (0.581, "ffbd70"),
            (0.8, "ffeb9c"),
            (1.0, "ffffff"),
        ],
    )
    c = mix(c, col("fff8e1"), 0.21 * np.exp(-((rad / 176) ** 2)))
    c = mix(c, col("ffb876"), 0.29 * clip((Y - 610) / 154))
    background = mix(background, c, mask.astype("f") * (0.8 if index == 0 else 0.99))


cloud(
    [(x, 751 + R.randrange(-21, 22), R.randrange(38, 100)) for x in range(-530, 1540, 67)]
    + [(850, 656, 92), (933, 591, 76), (774, 691, 49), (626, 643, 36), (100, 560, 68), (18, 433, 77)],
    0,
)
cloud(
    [
        (-31, 605, 149),
        (50, 559, 117),
        (133, 515, 123),
        (210, 414, 108),
        (263, 358, 83),
        (305, 337, 66),
        (303, 287, 53),
        (376, 378, 74),
        (337, 435, 105),
        (418, 477, 72),
        (308, 548, 126),
        (456, 575, 82),
        (536, 583, 43),
        (510, 637, 65),
        (218, 639, 117),
        (22, 705, 104),
        (378, 687, 77),
        (633, 715, 45),
    ],
    1,
)
cloud(
    [
        (1030, 505, 113),
        (961, 544, 68),
        (907, 602, 80),
        (810, 643, 54),
        (768, 674, 36),
        (885, 709, 76),
    ],
    2,
)
# silky cloud veils
stripe = noise(8, 132) * 0.52 + noise(24, 350) * 0.3 + noise(4, 65) * 0.4
rr = np.clip(((Y + np.sin(X * 0.004) * 10 + 0.04 * X + warp * 0.26) * 1.8).astype(int), 0, H - 1)
background = mix(
    background,
    col("ffda9a"),
    0.64 * clip((stripe[rr, cols] - 0.41) * 1.62) * clip((Y - 494) / 200) * clip((763 - Y) / 75),
)
background = mix(background, col("fff1a3"), np.exp(-((rad / 84) ** 1.5)) * 0.88)
background += np.exp(-rad / 39)[:, :, None] * 55

# Off-axis banks and high cirrus. Matte extends beyond either side of the window.
cloud(
    [
        (-280, 445, 165),
        (-120, 376, 107),
        (-20, 490, 95),
        (66, 595, 106),
        (1175, 345, 93),
        (1126, 467, 126),
        (1266, 538, 172),
        (1450, 481, 146),
        (939, 485, 86),
        (890, 554, 69),
    ],
    1,
)
background = mix(background, col("ffd775"), 0.46 * np.exp(-((rad / 112.0) ** 2)))
background += np.exp(-rad / 72.0)[:, :, None] * 104
# sunset lake
sea = colorise(
    Y,
    [
        (713, "ffd18a"),
        (735, "ffa369"),
        (802, "9651bd"),
        (852, "5353b9"),
        (937, "385bc5"),
        (1051, "2656a8"),
        (1200, "182d78"),
    ],
)
sea += np.sin(X * 0.007 + Y * 0.08)[:, :, None] * 4
sea = mix(sea, col("ffaf70"), 0.0 * X)
background = np.where((Y > 739)[:, :, None], sea, background)
img = image(background)
d = ImageDraw.Draw(img)


def P(q, c):
    d.polygon([(round((u + 500) * 1.8), round(v * 1.8)) for u, v in q], fill="#" + c)


def L(q, c, w=1):
    d.line(
        [(round((u + 500) * 1.8), round(v * 1.8)) for u, v in q],
        fill="#" + c,
        width=max(1, round(1.8 * w)),
    )


def B(x, y, w, h, c):
    d.rectangle(tuple(round(1.8 * k) for k in [x + 500, y, x + w + 500, y + h]), fill="#" + c)


def O(x, y, u, v, c):
    d.ellipse(tuple(round(1.8 * k) for k in [x + 500 - u, y - v, x + 500 + u, y + v]), fill="#" + c)


for i in range(15300):
    x = R.uniform(-500, 1500)
    y = R.uniform(739, 1200)
    s = R.expovariate(0.18)
    c = R.choice(["8361ce", "9588ed", "de81cc", "5b4aab", "765ee3", "f2a1cd"])
    if abs(x - 667) < R.uniform(33, 173) and i % 3 != 0 and False:
        c = R.choice(["fff6bf", "fff5a6", "ffce74", "fffedf"])
        s *= 1.4
    if y < 780:
        c = R.choice(["ffdb98", "ffa574", "ffc88b", "fc9476"])
    L([(x, y), (x + s, y)], c, R.uniform(0.2, 1.25))
for j in range(0):
    x = R.gauss(677, 57)
    y = R.uniform(764, 918)
    q = R.uniform(0.5, 5.0)
    L([(x - q, y), (x + q, y)], "fff7d2", 1)
    L([(x, y - q * 2), (x, y + q * 2)], "fff7d2", 1)


def ridge(poly, c, cy, detail=1):
    xx, yy = zip(*poly)
    a = np.arange(min(xx), max(xx) + 1, 1)
    y = np.interp(a, xx, yy)
    y = y + detail * (
        np.sin(a * 0.25) * 1.2
        + np.sin(a * 0.093) * 2.5
        + np.sin(a * 0.35) * 0.6
        + np.sin(a * 0.023) * 4
        + rng.normal(size=len(a)) * 0.63
    )
    P(list(zip(a, y)) + [(max(a), cy), (min(a), cy)], c)


ridge(
    [
        (-505, 499),
        (-100, 510),
        (18, 633),
        (130, 624),
        (201, 651),
        (243, 626),
        (320, 668),
        (381, 658),
        (418, 671),
        (459, 699),
        (520, 681),
        (615, 727),
        (760, 705),
        (865, 678),
        (935, 614),
        (1086, 622),
        (1187, 555),
        (1381, 635),
        (1510, 574),
    ],
    "bc76b6",
    742,
    0.84,
)
ridge(
    [
        (-510, 601),
        (-313, 643),
        (-26, 589),
        (58, 624),
        (126, 668),
        (193, 653),
        (267, 701),
        (300, 694),
        (352, 718),
        (418, 705),
        (496, 731),
        (537, 752),
    ],
    "8a58a9",
    756,
)
ridge(
    [
        (694, 749),
        (765, 737),
        (822, 707),
        (858, 712),
        (909, 685),
        (960, 699),
        (1120, 644),
        (1260, 622),
        (1370, 684),
        (1503, 573),
    ],
    "8550ac",
    754,
)
ridge(
    [
        (746, 779),
        (802, 755),
        (866, 732),
        (897, 741),
        (964, 698),
        (995, 718),
        (1150, 632),
        (1280, 696),
        (1503, 610),
    ],
    "554098",
    783,
)
ridge(
    [
        (-506, 647),
        (-14, 652),
        (72, 698),
        (153, 708),
        (220, 737),
        (278, 721),
        (380, 762),
        (423, 753),
        (489, 778),
        (520, 792),
    ],
    "593c91",
    793,
    1.27,
)
ridge(
    [
        (-506, 656),
        (5, 690),
        (79, 689),
        (125, 725),
        (203, 755),
        (239, 765),
        (328, 779),
        (363, 798),
        (419, 815),
    ],
    "322f6d",
    819,
    1.42,
)
for i in range(830):
    x = R.uniform(24, 493)
    y = R.randrange(748, 788) + max(0, (x - 260) * 0.15)
    if y < 763 + abs(x - 300) * 0.12:
        continue
    B(x, y, R.uniform(0.5, 2.5), 0.7, R.choice(["ffb280", "ea6394", "ffdfa5", "ae74cd"]))
for x, y, k in [
    (589, 825, 1.4),
    (532, 796, 0.54),
    (781, 810, 0.85),
    (880, 863, 0.53),
    (640, 767, 0.39),
]:
    L([(x - 4, y), (x + 51 * k, y - 2)], "ffe39b", 0.65)
    P([(x - 8 * k, y - 1), (x + 9 * k, y - 1), (x + 6 * k, y + 3), (x - 6 * k, y + 3)], "36326d")
    P([(x - 8 * k, y - 3), (x, y - 25 * k), (x, y - 3)], "ffebb6")
    P([(x + 1, y - 19 * k), (x + 7 * k, y - 3), (x + 1, y - 3)], "fff6b6")
# Layers of rock, gravel and trees connect the village to the near shore.
shoreRandom = R.Random(3927)


def coastHeight(x):
    return (
        837
        + 125 * m.exp(-(((x - 657) / 279) ** 2))
        + 14 * m.sin(0.018 * x)
        + 0.21 * max(0, -x)
        + 0.21 * max(0, x - 1000)
    )


edge = [(x, coastHeight(x)) for x in range(-520, 1521, 3)]
for dy, c in [(-5, "c885b4"), (-2, "ffd692"), (1, "493776"), (6, "494080"), (16, "226277")]:
    P([(x, y + dy) for x, y in edge] + [(1515, 1300), (-520, 1300)], c)
for j in range(630):
    x = shoreRandom.uniform(-510, 1520)
    y = coastHeight(x) + shoreRandom.uniform(-1, 36)
    r = shoreRandom.uniform(1, 10)
    O(x, y, r * 1.52, r * 0.47, shoreRandom.choice(["634677", "383968", "833f6c", "ab6e93", "b28b94"]))
    L([(x - r * 0.9, y - r * 0.4), (x + r * 0.5, y - r * 0.38)], "ecbb8c", 0.7)


def trees(x, y, r):
    shade = shoreRandom.choice(["233357", "1f4359", "176260", "1a4958", "214566"])
    light = shoreRandom.choice(["578062", "657a59", "489174", "84a269", "b49b64"])
    leaf = shoreRandom.choice(["15565e", "275465", "236668", "247677"])
    O(x, y, r, r * 0.8, shade)
    for j in range(10):
        a = shoreRandom.random() * m.pi * 2
        b = shoreRandom.uniform(0.14, 0.68) * r
        dx = m.cos(a) * b
        dy = m.sin(a) * b
        O(x + dx, y + dy - r * 0.27, r * 0.425, r * 0.408, leaf if dy < 0 else shade)
        if dy < -0.16 * r:
            O(x + dx + r * 0.092, y + dy - r * 0.461, r * 0.241, r * 0.17, light)


for j in range(2110):
    x = shoreRandom.uniform(-510, 1510)
    r = shoreRandom.uniform(3, 15)
    y = coastHeight(x) + shoreRandom.uniform(32, 260)
    trees(x, y, r)
# town on slope with rooftops, aerials, tracks
for i in range(3):
    for j in range(78):
        x = R.uniform(-60, 1060)
        y = (
            800 + i * 32 + 0.19 * x + R.uniform(-7, 22)
            if x < 580
            else 928 + (1000 - x) * 0.14 + i * 33 + R.uniform(-6, 20)
        )
        if (x > 475 and x < 870) or y < coastHeight(x) + 5:
            continue
        h = R.uniform(8, 35)
        w = R.uniform(9, 34)
        c = R.choice(["8162a4", "8a64b3", "af7cad", "966aa6"])
        B(x, y, w, h, c)
        B(x + w * 0.7, y, w * 0.3, h, "ffefc7")
        B(x - 1, y - 1, w + 2, 2, "f4b376")
        B(x + 4, y - 4, w * 0.5, 3, "714374")
        for h1 in range(4, int(h) - 1, 6):
            B(x + 2, y + h1, w * 0.52, 1, "423472")
for j in range(570):
    x = R.uniform(-50, 1050)
    y = 857 + x * 0.2 if x < 524 else 939 + (1000 - x) * 0.13
    y = max(y + R.uniform(-4, 115), coastHeight(x) + 37)
    r = R.uniform(2, 13)
    O(x, y, r, r, R.choice(["36316d", "433873", "413a82", "45357c", "694983"]))
    O(x + 1, y - r * 0.5, r * 0.64, r * 0.46, R.choice(["8a5790", "6b4e96", "764a94"]))
for j in range(4):
    for i in range(16):
        x = i * 79 - 120 + R.uniform(-28, 28)
        y = max(coastHeight(x) + 27 + j * 49, 912 + j * 65 + x * 0.15 + R.randrange(20))
        w = R.randint(48, 108)
        h = R.randint(42, 97)
        c = R.choice(["516baf", "2866a0", "305e93", "b16a70", "81445d"])
        B(x, y, w, h, R.choice(["9eadd7", "d5c4c9", "f4ddbd", "aec7df"]))
        B(x, y, w * 0.38, h, "657da9")
        P([(x - 4, y + 1), (x + w * 0.2, y - 17), (x + w * 0.85, y - 19), (x + w + 10, y + 1)], c)
        L([(x - 4, y + 1), (x + w + 10, y + 1)], "232d5e", 2)
        L([(x + w * 0.2, y - 17), (x + w * 0.85, y - 19)], "ffe5c6", 1.7)
        for a in range(1, 11):
            L([(x + w * 0.2 + w * 0.055 * a, y - 16), (x + 10 + w * 0.075 * a, y - 2)], "709bba", 0.7)
        for a in [0.48, 0.71]:
            B(x + w * a, y + 8, w * 0.17, h * 0.23, "354779")
            B(x + w * a + 1, y + 8, w * 0.12, h * 0.14, "5381af")
        if i % 2:
            L([(x + 9, y - 9), (x + 9, y - 46)], "535585", 1)
            L([(x, y - 44), (x + 22, y - 44)], "495780", 1)
# Terraced lane and shadowed foreground foliage
lane = [(x, 1052 + 31 * m.sin(x * 0.0091) + 0.048 * x) for x in range(-510, 1511, 2)]
for dy, w, c in [(3, 38, "1d4156"), (0, 26, "84698a"), (-3, 16, "d5998b"), (-1, 1.6, "ffddb0")]:
    L([(x, y + dy) for x, y in lane], c, w)
for j in range(1102):
    x = shoreRandom.uniform(-525, 1510)
    y = 1052 + 31 * m.sin(x * 0.0091) + 0.048 * x + shoreRandom.uniform(29, 257)
    r = shoreRandom.uniform(7.0, 28.0)
    trees(x, y, r)
for x, y, a in [(466, 433, 1.0), (506, 422, 0.62), (564, 514, 0.65), (598, 496, 0.38)]:
    P(
        [
            (x - 11 * a, y - 6 * a),
            (x - 5 * a, y - 6 * a),
            (x, y - 1 * a),
            (x + 5 * a, y - 5 * a),
            (x + 12 * a, y - 6 * a),
            (x + 4 * a, y - 3 * a),
            (x, y + 1 * a),
            (x - 6 * a, y - 4 * a),
        ],
        "583365",
    )

for i in range(340):
    x = R.uniform(-500, 1500)
    y = R.uniform(45, 305)
    if R.random() > 0.42:
        O(x, y, 0.45, 0.6, R.choice(["ffffff", "a4bef6", "ead4f9"]))
# Live sun, streaks, reflection and stars are added at runtime.
img.save(base / "coast.webp", quality=95, method=5)
