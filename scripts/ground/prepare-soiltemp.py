"""Round 301: SoilTemp's coldest-month soil temperature (source 16) onto the climate grid's own cells.

    python scripts/ground/prepare-soiltemp.py <the .tif> <out dir> --units C|C10 [--check]

Each 0.05-degree cell of the climate grid (7200 by 3600 from 90 N and 180 W, as scripts/pack-climate.py packs CHELSA)
takes the mean of the SoilTemp pixels whose centres lie in it, the map's no-data pixels left out; a cell with none takes
no value. Written as int16 little-endian tenths of a degree, -32768 for no value, with a header naming the source file
and its SHA-256, so `scripts/ground/maps.ts` reads it and the fill names what it read.

--units says what the file's numbers are: C (degrees) or C10 (tenths of a degree). It is not guessed: --check prints the
file's header, its tags and the 1st, 50th and 99th percentiles of a sample, writes nothing, and the units are chosen from
that and from the dataset's own description. A file not on latitude and longitude, or with pixels that do not divide
the cell, is refused.
"""
import hashlib
import json
import os
import sys
from datetime import datetime, timezone

import numpy as np
import rasterio
from rasterio.windows import Window

CELL, COLS, ROWS, NORTH, WEST, NODATA = 0.05, 7200, 3600, 90.0, -180.0, -32768
# Below any soil temperature on Earth in either unit (the file may write its sea as a large negative fill).
FLOOR = -1000


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 22), b''):
            h.update(b)
    return h.hexdigest()


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    src, out = argv[0], argv[1]
    check = '--check' in argv
    units = argv[argv.index('--units') + 1] if '--units' in argv else None
    with rasterio.open(src) as r:
        print(f'{os.path.basename(src)}: {r.width} x {r.height}, crs {r.crs}, bounds {tuple(round(v, 6) for v in r.bounds)}, res {r.res}, dtype {r.dtypes[0]}, nodata {r.nodata}')
        print(f'  tags {r.tags()}; band tags {r.tags(1)}; scale {r.scales[0]}, offset {r.offsets[0]}, units {r.units[0]!r}, description {r.descriptions[0]!r}')
        if r.crs is None or r.crs.to_epsg() != 4326:
            print('refused: not on latitude and longitude (EPSG:4326)')
            return 2
        t = r.transform
        if t.b or t.d or abs(t.a + t.e) > 1e-12:
            print('refused: the pixels are not square and north-up')
            return 2
        per = CELL / t.a
        if abs(per - round(per)) > 1e-6:
            print(f'refused: {per:.6f} pixels to a cell, not a whole number')
            return 2
        per = int(round(per))
        # The source's first row and column on the cells' lines.
        row0, col0 = (NORTH - t.f) / t.a, (t.c - WEST) / t.a
        if abs(row0 - round(row0)) > 1e-6 or abs(col0 - round(col0)) > 1e-6:
            print('refused: the pixels do not line up with the cells')
            return 2
        row0, col0 = int(round(row0)), int(round(col0))
        # A column past 180 E repeats the one at 180 W (SoilTemp's file is 43,201 columns wide): read only the columns that
        # fall on the grid, and say how many were left. More than one cell's worth is refused.
        width = r.width
        if col0 + width > COLS * per:
            extra = col0 + width - COLS * per
            if extra >= per:
                print(f'refused: {extra} columns past 180 E')
                return 2
            width -= extra
            print(f'  {extra} column(s) past 180 E left out (the file repeats 180 W there)')
        if row0 < 0 or col0 < 0 or row0 + r.height > ROWS * per:
            print('refused: the file reaches outside the grid')
            return 2
        if check:
            rng = np.random.default_rng(301)
            vals = []
            for _ in range(40):
                side = min(256, r.width, r.height)
                w = Window(int(rng.integers(0, r.width - side + 1)), int(rng.integers(0, r.height - side + 1)), side, side)
                a = r.read(1, window=w, masked=True)
                vals.append(a.compressed())
            v = np.concatenate(vals).astype('f8')
            bad = ~np.isfinite(v)
            print(f'  sample: {v.size} pixels, {int(bad.sum())} not finite, min {np.nanmin(v[~bad]) if (~bad).any() else None}, max {np.nanmax(v[~bad]) if (~bad).any() else None}, below -100: {int((v[~bad] < -100).sum())}')
            v = v[~bad]
            print(f'  sample of {v.size} pixels with a value: 1st {np.percentile(v, 1):.2f}, 50th {np.percentile(v, 50):.2f}, 99th {np.percentile(v, 99):.2f}')
            print(f'  {per} pixels to a cell; the first pixel at cell row {row0 / per:g}, column {col0 / per:g}')
            return 0
        if units not in ('C', 'C10'):
            print('--units C or C10 (run --check first)')
            return 2
        to_tenths = 10.0 if units == 'C' else 1.0
        grid = np.full((ROWS, COLS), NODATA, dtype='<i2')
        # A band of cell rows at a time: `per` source rows to a cell row.
        band = 60
        for cr in range(0, ROWS, band):
            sr0 = cr * per - row0
            sr1 = (cr + band) * per - row0
            if sr1 <= 0 or sr0 >= r.height:
                continue
            a0, a1 = max(sr0, 0), min(sr1, r.height)
            a = r.read(1, window=Window(0, a0, width, a1 - a0), masked=True).astype('f8')
            # No value where the file says none, or holds a number that is not one (NaN), or a fill below any soil's.
            a = np.ma.masked_where(~np.isfinite(a.filled(np.nan)) | (a.filled(np.nan) < FLOOR), a)
            # Pad to whole cells, the pixels outside the file as no value.
            full = np.ma.masked_all((sr1 - sr0, COLS * per))
            c0 = col0
            full[a0 - sr0:a1 - sr0, c0:c0 + width] = a
            blocks = full.reshape(band, per, COLS, per)
            mean = blocks.mean(axis=(1, 3))
            vals = np.ma.round(mean * to_tenths)
            grid[cr:cr + band] = np.where(np.ma.getmaskarray(vals), NODATA, np.clip(vals.filled(0), -32767, 32767)).astype('<i2')
            print(f'  cell rows {cr} to {cr + band - 1}', end='\r')
        print()
    os.makedirs(out, exist_ok=True)
    grid.tofile(os.path.join(out, 'soiltemp-005.i16'))
    head = {'v': 1, 'cell': CELL, 'cols': COLS, 'rows': ROWS, 'north': NORTH, 'west': WEST, 'scale': 0.1, 'nodata': NODATA,
            'built': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'units': units,
            'source': {'file': os.path.basename(src), 'sha256': sha256(src)}}
    with open(os.path.join(out, 'soiltemp-005.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(head, f, indent=1)
    held = int((grid != NODATA).sum())
    print(f'soiltemp-005.i16: {held} cells with a value of {ROWS * COLS}; median {np.median(grid[grid != NODATA]) / 10:.1f} C')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
