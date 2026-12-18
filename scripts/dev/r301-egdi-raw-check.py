"""Round 301b (the reviewer's reply 32, part 3): does EGDI's file AS DOWNLOADED, before any preparation, hold any unit
inside a region's shape? Read-only. For each region code given: the pixels of the raw raster inside the region's TDWG
shape (scripts/tdwg3-shapes.json, projected to the raster's EPSG:3035), how many are a class (not nodata, not 0), and
how many of those fall in the raster's extent at all.

    python -I scripts/dev/r301-egdi-raw-check.py <the downloaded .tif> <tdwg3-shapes.json> TUR SWI YUG
"""
import json
import sys

import numpy as np
import rasterio
from rasterio.features import geometry_mask
from rasterio.warp import transform_geom
from rasterio.windows import from_bounds


def main(argv):
    tif, shapes_file, codes = argv[0], argv[1], argv[2:]
    shapes = json.load(open(shapes_file, encoding='utf-8'))['shapes']
    with rasterio.open(tif) as r:
        print(f'{tif.split(chr(92))[-1]}: {r.width} x {r.height}, {r.crs}, bounds {tuple(round(v) for v in r.bounds)}, nodata {r.nodata}')
        for code in codes:
            geom = {'type': 'MultiPolygon', 'coordinates': [[[[x / 1000, y / 1000] for x, y in ring] for ring in poly] for poly in shapes[code]]}
            g = transform_geom('EPSG:4326', r.crs, geom)
            xs = [p[0] for poly in g['coordinates'] for ring in poly for p in ring]
            ys = [p[1] for poly in g['coordinates'] for ring in poly for p in ring]
            b = r.bounds
            box = (max(min(xs), b.left), max(min(ys), b.bottom), min(max(xs), b.right), min(max(ys), b.top))
            if box[0] >= box[2] or box[1] >= box[3]:
                print(f'{code}: outside the raster\'s extent altogether')
                continue
            win = from_bounds(*box, transform=r.transform).round_offsets().round_lengths()
            a = r.read(1, window=win)
            inside = ~geometry_mask([g], out_shape=a.shape, transform=r.window_transform(win))
            n = int(inside.sum())
            vals = a[inside]
            unit = vals[(vals != 0) & (vals != (r.nodata if r.nodata is not None else -1))]
            top = np.unique(unit, return_counts=True)
            top = sorted(zip(top[1].tolist(), top[0].tolist()), reverse=True)[:5]
            print(f'{code}: {n:,} pixels inside its shape within the extent; {unit.size:,} hold a class ({(unit.size / n if n else 0):.1%}); leading classes {top}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
