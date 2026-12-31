# Builds the leaf, palm, grass and needle cards from CC0 leaf photos (polyhaven.com) and adds them to surfaces.js.
# usage: pack_plants.py folder-with-photos surfaces.js [preview.png]   (needs opencv-python and numpy)
import sys, json, base64, numpy as np, cv2
SRC, OUT = sys.argv[1:3]
rng = np.random.default_rng(5)

def sheet(n, ext='png', alpha=None):
    d = cv2.imread(f'{SRC}/{n}_diff_1k.{ext}')[..., :3]; a = cv2.imread(f'{SRC}/{alpha or n}_alpha_1k.png', 0)
    return np.dstack([d, cv2.resize(a, d.shape[1::-1])]).astype(np.float32)
def cut(s, lo, hi, box=None):
    """Separate pictures on a sheet, each cropped, biggest first."""
    if box: s = s[box[1]:box[3], box[0]:box[2]]
    n, lab, st, _ = cv2.connectedComponentsWithStats((s[..., 3] > 120).astype(np.uint8), connectivity=8); r = []
    for i in range(1, n):
        x, y, w, h, area = st[i]
        if lo < area < hi: c = s[y:y + h, x:x + w].copy(); c[..., 3] *= lab[y:y + h, x:x + w] == i; r.append(c)
    return sorted(r, key=lambda c: -c.shape[0])
def place(img, c, x, y, ang, length, light=1, wide=1, tint=(1, 1, 1)):
    """Paste a picture whose stem (bottom middle) sits at x,y and whose tip points along ang (0 = up)."""
    h, w = c.shape[:2]; k = length / h; ca, sa = np.cos(ang), np.sin(ang)
    M = np.float32([[k * wide * ca, -k * sa, x - k * wide * ca * w / 2 + k * sa * h], [k * wide * sa, k * ca, y - k * wide * sa * w / 2 - k * ca * h]])
    q = c.copy(); q[..., :3] *= q[..., 3:] / 255; H, W = img.shape[:2]; big = cv2.warpAffine(q, M, (W, H), flags=cv2.INTER_AREA if k > .6 else cv2.INTER_LINEAR)
    a = big[..., 3:] / 255; img[..., :3] = img[..., :3] * (1 - a) + big[..., :3] * light * np.float32(tint); img[..., 3:] = np.maximum(img[..., 3:], big[..., 3:])
def small(c, f): return cv2.resize(c, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)

def leaves(S=1024):
    im = np.zeros((S, S, 4), np.float32); L = [small(c, .5) for c in cut(sheet('island_tree_02_leaves'), 9000, 90000)]
    for t in range(9):  # twigs
        a = rng.uniform(0, 6.28); cv2.line(im, (S // 2, S // 2), (int(S / 2 + np.sin(a) * S * .4), int(S / 2 - np.cos(a) * S * .4)), (38, 52, 66, 255), 5, cv2.LINE_AA)
    N = 620
    for i in range(N):
        a, r = rng.uniform(0, 6.28), np.sqrt(rng.uniform()) * S * .38; place(im, L[rng.integers(len(L))], S / 2 + np.sin(a) * r, S / 2 - np.cos(a) * r, a + rng.normal(0, .8), rng.uniform(66, 112), .42 + .62 * i / N + rng.normal(0, .06), rng.uniform(.6, 1.05))
    return small(im, .5)
def palm(W=256, H=1024):
    im = np.zeros((H, W, 4), np.float32); B = [c for c in cut(sheet('grass_medium_02', 'jpg'), 2500, 60000) if c.shape[0] > 5 * c.shape[1] and c.shape[0] > 350]; B = [small(c, .4) for c in B]
    n = 88
    for i in range(n):
        t = i / n; y = H - 14 - t * (H - 70); l = 128 * np.sin(np.pi * min(1, t * .78 + .2)) ** .7 + 14
        for s in (-1, 1): place(im, B[rng.integers(len(B))], W / 2, y, s * (1.28 - .75 * t + rng.normal(0, .06)), l * rng.uniform(.88, 1.02), rng.uniform(.62, 1.05), rng.uniform(1.5, 2.3), (.72, 1.0, .82) if rng.uniform() > .07 else (.8, .95, 1.1))
    cv2.line(im, (W // 2, H - 2), (W // 2, 24), (62, 128, 132, 255), 6, cv2.LINE_AA); return im
def grass(W=512, H=256):
    im = np.zeros((H, W, 4), np.float32); B = [small(c, .35) for c in cut(sheet('grass_medium_02', 'jpg'), 1500, 60000) if c.shape[0] > 4 * c.shape[1]]; D = [small(c, .35) for c in cut(np.dstack([sheet('grass_medium_02_dry', 'png', 'grass_medium_02')[..., :3], sheet('grass_medium_02', 'jpg')[..., 3]]), 1500, 60000) if c.shape[0] > 4 * c.shape[1]]
    N = 115
    for i in range(N):
        x = W / 2 + rng.normal(0, W * .24); a = (x - W / 2) / W * 1.7 + rng.normal(0, .2); place(im, (D if rng.uniform() < .22 else B)[rng.integers(6)], np.clip(x, 40, W - 40), H + 3, a, rng.uniform(.3, .97) * H * (1 - abs(x - W / 2) / W * .9), .55 + .45 * i / N, rng.uniform(.7, 1.3))
    return im
def needles(snow, S=1024):
    im = np.zeros((S, S, 4), np.float32); im8 = lambda c: tuple(float(v) for v in c) + (255.,)
    def spray(x0, y0, x1, y1, w):
        L, a = np.hypot(x1 - x0, y1 - y0), np.arctan2(y1 - y0, x1 - x0); cv2.line(im, (int(x0), int(y0)), (int(x1), int(y1)), (32, 46, 62, 255), w, cv2.LINE_AA)
        for layer in range(3):
            for i in range(int(L * .62)):
                t = rng.uniform(); s = rng.choice([-1, 1]); b = a + s * (.95 - .5 * t * rng.uniform(.4, 1)) + rng.normal(0, .3); l = rng.uniform(22, 56) * (1 - .4 * t); p, q = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t; g = (.38 + .3 * layer) * rng.uniform(.75, 1.2)
                c = np.array([40, 82, 56]) * g if not (snow and layer > 0 and rng.uniform() < .8) else np.array([250, 240, 232]) * rng.uniform(.78, 1)
                cv2.line(im, (int(p), int(q)), (int(p + np.cos(b) * l), int(q + np.sin(b) * l)), im8(c), 2 if not snow else 3, cv2.LINE_AA)
    for i in range(9):
        y = 965 - i * 98; r = 430 - i * 42
        for s in (-1, 1): e = (S / 2 + s * r * rng.uniform(.86, 1.04), y - 150 - rng.uniform(0, 80)); spray(S / 2, y, *e, 5); u = rng.uniform(.4, .7); spray(S / 2 + (e[0] - S / 2) * u, y + (e[1] - y) * u, S / 2 + (e[0] - S / 2) * (u + .3), y + (e[1] - y) * (u + .3) + rng.choice([-1, 1]) * rng.uniform(40, 75), 3)
    spray(S / 2, 1016, S / 2, 60, 9); return small(im, .5)

def bright(c, k): c[..., :3] = 255 * (1 - np.exp(-c[..., :3] / 255 * k)); return c
cards = dict(leaf=bright(leaves(), 1.75), palm=palm(), grass=bright(grass(), 3.6), pine=needles(False), snow=needles(True)); src = open(OUT).read(); i = src.index('window.CostaSurfaces=') + 21; F = json.loads(src[i:].rstrip().rstrip(';'))
def pack(c):
    c = np.clip(c, 0, 255); m = c[..., 3] > 40; rgb = c[..., :3].copy(); rgb[~m] = rgb[m].mean(0); q = lambda a, k: 'data:image/webp;base64,' + base64.b64encode(cv2.imencode('.webp', a.astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, k])[1]).decode()
    return q(np.concatenate([rgb, np.repeat(c[..., 3:], 3, 2)], 0), 82)  # colour above, cut-out mask below
F['cards'] = {k: pack(c) for k, c in cards.items()}; open(OUT, 'w').write(src[:i] + json.dumps(F, separators=(',', ':')) + ';\n'); print({k: len(v) // 1365 for k, v in F['cards'].items()}, 'KB')
if len(sys.argv) > 3:
    o = []
    for c in cards.values(): h = 512; c = cv2.resize(np.clip(c, 0, 255), (int(c.shape[1] * h / c.shape[0]), h)); a = c[..., 3:] / 255; o.append((c[..., :3] * a + np.array([215, 180, 160]) * (1 - a)).astype(np.uint8))
    cv2.imwrite(sys.argv[3], np.hstack(o))
