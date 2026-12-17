"""Round 301: EGDI's 1:1M surface lithology (source 18) as one byte a pixel, with its legend checked.

    python scripts/ground/prepare-egdi.py <the .tif> <the legend .csv> <out dir> [--check]

The raster is kept in its own projection (ETRS89 / LAEA Europe, EPSG:3035) and its own pixels; the fill projects each
point to it (`scripts/ground/proj.ts`). Written: egdi-250m.u8 (the class number, 0 where the map has none) and
egdi-250m.json (the raster's corner and pixel size, the legend, the source's SHA-256).

The legend is checked before anything is written (the coordinator's rule for source 18): every class number in the
raster must be in the legend file, and where the raster carries its own table (a raster attribute table, or band tags
naming the classes), each of its names must be the legend's. A class the raster holds and the legend lacks, or a name
that differs, is refused. Classes in the legend the raster never holds are listed. The names are the legend's
vocabulary identifiers (CGI Simple Lithology, camel case, as "alkaliOlivineBasalt"); `label` splits them into words
("alkali olivine basalt"), nothing else. Classes naming water or ice are counted as no rock (`notRock`).

--check prints the header, the raster's own tables and the class counts against the legend, and writes nothing.
"""
import csv
import hashlib
import json
import os
import re
import sys
from datetime import datetime, timezone

import numpy as np
import rasterio


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 22), b''):
            h.update(b)
    return h.hexdigest()


def label(name):
    return re.sub(r'(?<=[a-z0-9])(?=[A-Z])', ' ', name).lower()


def main(argv):
    if len(argv) < 3:
        print(__doc__)
        return 2
    src, legend_file, out = argv[0], argv[1], argv[2]
    check = '--check' in argv
    with open(legend_file, encoding='utf-8-sig', newline='') as f:
        rows = list(csv.reader(f))
    if [c.strip().lower() for c in rows[0][:2]] != ['class', 'description']:
        print(f'refused: the legend begins {rows[0]!r}, not Class, Description')
        return 2
    legend = {int(r[0]): r[1].strip() for r in rows[1:] if r and r[0].strip()}
    with rasterio.open(src) as r:
        print(f'{os.path.basename(src)}: {r.width} x {r.height}, crs {r.crs}, bounds {tuple(round(v) for v in r.bounds)}, res {r.res}, dtype {r.dtypes[0]}, nodata {r.nodata}')
        print(f'  tags {r.tags()}; band tags {r.tags(1)}; description {r.descriptions[0]!r}')
        own = {}
        # The raster's own names for its classes, where it carries any: a GDAL raster attribute table in the band's tags.
        for k, v in r.tags(1).items():
            m = re.match(r'^(?:class|CLASS|value|VALUE)_?(\d+)$', k)
            if m:
                own[int(m.group(1))] = v.strip()
        # Or in the .aux.xml GDAL writes beside a file: its raster attribute table, the first integer column the class and
        # the first text column its name.
        aux = src + '.aux.xml'
        if os.path.exists(aux):
            import xml.etree.ElementTree as ET
            rat = ET.parse(aux).getroot().find('.//GDALRasterAttributeTable')
            if rat is not None:
                kinds = [int(fd.findtext('Type', '-1')) for fd in rat.findall('FieldDefn')]
                vi = next((i for i, k in enumerate(kinds) if k == 0), None)
                ni = next((i for i, k in enumerate(kinds) if k == 2), None)
                if vi is not None and ni is not None:
                    for row in rat.findall('Row'):
                        f = [x.text or '' for x in row.findall('F')]
                        own[int(f[vi])] = f[ni].strip()
            print(f'  {os.path.basename(aux)}: ' + ('a raster attribute table' if rat is not None else 'no raster attribute table'))
        try:
            cmap = r.colormap(1)
            print(f'  a colour table of {len(cmap)} entries (colours only, no names)')
        except ValueError:
            print('  no colour table')
        if r.crs is None or r.crs.to_epsg() != 3035:
            print('refused: not ETRS89 / LAEA Europe (EPSG:3035)')
            return 2
        t = r.transform
        if t.b or t.d or abs(t.a + t.e) > 1e-9:
            print('refused: the pixels are not square and north-up')
            return 2
        a = r.read(1)
        nodata = r.nodata
    values, counts = np.unique(a, return_counts=True)
    held = {int(v): int(c) for v, c in zip(values, counts) if nodata is None or v != nodata}
    if nodata is not None and nodata != 0 and 0 in held:
        print('refused: the raster holds 0 as a class and another value as no data')
        return 2
    held.pop(0, None)
    print(f'  {len(held)} classes held; legend has {len(legend)}')
    lacking = sorted(set(held) - set(legend))
    unused = sorted(set(legend) - set(held))
    differ = sorted(k for k in own if k in legend and own[k] != legend[k])
    print(f'  the raster\'s own table: {len(own)} names' + (f', {len(differ)} differing from the legend' if own else ' (none: the legend file is the only source of the names)'))
    for k in sorted(held):
        print(f'    {k:3d} {legend.get(k, "(not in the legend)")!s:40s} {held[k]:>12,d} px')
    if unused:
        print(f'  in the legend, never in the raster: {", ".join(f"{k} {legend[k]}" for k in unused)}')
    if lacking or differ:
        print(f'refused: classes not in the legend {lacking}; names differing from the raster\'s own {differ}')
        return 2
    if check:
        return 0
    if a.dtype != np.uint8 or (nodata is not None and nodata != 0):
        a = np.where(a == nodata, 0, a).astype(np.uint8) if nodata is not None else a.astype(np.uint8)
    os.makedirs(out, exist_ok=True)
    a.astype(np.uint8).tofile(os.path.join(out, 'egdi-250m.u8'))
    # Whole words of the class's name as the page writes it ("siliceous" holds "ice"): NOT_GROUND in scripts/ground/maps.ts.
    not_rock = [k for k, v in legend.items() if re.search(r'\b(water|ice|glacier|dam)\b', label(v), re.I)]
    head = {'v': 1, 'cols': int(a.shape[1]), 'rows': int(a.shape[0]), 'x0': t.c, 'y0': t.f, 'res': t.a,
            'built': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
            'source': {'file': os.path.basename(src), 'sha256': sha256(src), 'legend': os.path.basename(legend_file), 'legendSha256': sha256(legend_file)},
            'classes': {str(k): label(v) for k, v in sorted(legend.items())}, 'ids': {str(k): v for k, v in sorted(legend.items())},
            'notRock': not_rock, 'rasterNames': len(own)}
    with open(os.path.join(out, 'egdi-250m.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(head, f, indent=1)
    print(f'egdi-250m.u8: {a.shape[1]} x {a.shape[0]} px of {t.a:g} m; not rock: {not_rock or "none"}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
