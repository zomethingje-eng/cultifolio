"""How much of each NASA POWER cell (0.5 by 0.625 degrees) is land: ETOPO 2022's 60 arc-second surface, counted pixel by pixel
(round 391). Land is every pixel that is not the sea's: at or above 0 m, or below it and not joined to the ocean (the Caspian
shore, the Dead Sea, Death Valley). The Caspian itself is water. Lakes count as land. A pixel down to 10 m below 0 that ETOPO
joins to the sea counts as land where it stands well inside the ecoregion map's land (the Dutch polders, whose dikes are
narrower than a pixel): its 0.05 degree cell and all eight around it hold an ecoregion.

  python scripts/power-land.py <ETOPO_2022_v1_60s_surface.tif> <ecoregions-005.u16> scripts/power-land.bin.gz

Writes 361 rows (90 S to 90 N) of 576 cells (180 W eastward), one byte each: per cent of the cell's area, rounded.
"""
import gzip, sys
import numpy as np, rasterio

src, eco, out = sys.argv[1:4]
with rasterio.open(src) as f:
    z = f.read(1); assert z.shape == (10800, 21600) and abs(f.bounds.left + 180) < 1e-3 and abs(f.bounds.top - 90) < 1e-3
low = z < 0
# The ocean: the pixels below 0 m joined, side by side or corner to corner, to the mid Atlantic. Runs of each row, joined to the row above's.
parent: list[int] = []
def find(a: int) -> int:
    while parent[a] != a:
        parent[a] = parent[parent[a]]; a = parent[a]
    return a
def join(a: int, b: int) -> None:
    a, b = find(a), find(b)
    if a != b: parent[max(a, b)] = min(a, b)
rows = []; prev = None
for r in range(low.shape[0]):
    d = np.diff(np.concatenate(([0], low[r].astype(np.int8), [0])))
    s, e = np.flatnonzero(d == 1), np.flatnonzero(d == -1); base = len(parent); parent.extend(range(base, base + len(s)))
    if len(s) and s[0] == 0 and e[-1] == low.shape[1]: join(base, base + len(s) - 1)  # the date line
    if prev is not None and len(s) and len(prev[0]):
        i = j = 0; ps, pe, pb = prev
        while i < len(s) and j < len(ps):
            if s[i] <= pe[j] and ps[j] <= e[i]: join(base + i, pb + j)
            if e[i] < pe[j]: i += 1
            else: j += 1
    prev = (s.tolist(), e.tolist(), base); rows.append(prev)
px = lambda lat, lon: (int((90 - lat) * 60), int((lon + 180) * 60))
def at(lat: float, lon: float) -> int:
    r, c = px(lat, lon); s, e, b = rows[r]
    return next(find(b + i) for i in range(len(s)) if s[i] <= c < e[i])
ocean, sea = at(0.5, -30.5), np.zeros_like(low)
for r, (s, e, b) in enumerate(rows):
    for i in range(len(s)):
        if find(b + i) == ocean: sea[r, s[i]:e[i]] = True
caspian = np.zeros_like(low); r0, c0 = px(47.5, 46); r1, c1 = px(36, 55.5)
caspian[r0:r1, c0:c1] = z[r0:r1, c0:c1] < -29  # its surface stands near 28 m below the ocean's
e = np.fromfile(eco, '<u2').reshape(3600, 7200) > 0
inside = e.copy()
for dy in (-1, 0, 1):
    for dx in (-1, 0, 1): inside &= np.roll(np.roll(e, dy, 0), dx, 1)
polder = sea & (z >= -10) & np.repeat(np.repeat(inside, 3, 0), 3, 1)
water = (sea & ~polder) | caspian
print('below 0 m', int(low.sum()), 'pixels; sea', int(sea.sum()), '; joined to it and counted as land', int(polder.sum()), '; below 0 m and land', int((low & ~water).sum()), '; Caspian', int((caspian & ~sea).sum()))
weight = np.cos(np.radians(90 - (np.arange(10800) + 0.5) / 60))
land = np.zeros((361, 576), np.uint8)
for i in range(361):
    mid = 10800 - i * 30; a, b = max(0, mid - 15), min(10800, mid + 15); w = weight[a:b]
    s = (~water[a:b]).astype(np.float32)
    cols = s; half = 37.5 / 2  # 0.625 degrees are 37.5 pixels
    cum = np.concatenate((np.zeros((b - a, 1)), np.cumsum(np.concatenate((cols[:, -60:], cols, cols[:, :60]), axis=1), axis=1)), axis=1)
    x = np.arange(576) * 37.5 + 60
    def upto(p):
        k = np.floor(p).astype(int); fr = p - k
        return cum[:, k] * (1 - fr) + cum[:, np.minimum(k + 1, cum.shape[1] - 1)] * fr
    share = (upto(x + half) - upto(x - half)) / 37.5
    land[i] = np.rint(100 * (share * w[:, None]).sum(0) / w.sum())
open(out, 'wb').write(gzip.compress(land.tobytes(), 9, mtime=0))
print('cells', land.size, 'all land', int((land == 100).sum()), 'no land', int((land == 0).sum()), 'between', int(((land > 0) & (land < 100)).sum()))
