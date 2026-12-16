#!/usr/bin/env python3
"""
Round 290 (DATA-1's step 0): the map sources read at a few real pages' places, for the example lines of the count.

  python -I scripts/dev/r290-data1-maps.py --points <out>/map-points.tsv \
      --soil  <bulk>/data1/16-soiltemp/SBIO6_0_5cm_MinT_coldestMonth.tif \
      --egdi  <bulk>/data1/18-egdi-lithology/EGDI_GE_GeologicUnit_EN_1M_Surface_LithologyPolygon_v2_250m_epsg.3035.tif \
      --egdi-legend <bulk>/data1/18-egdi-lithology/dtm_surface.lithology_egdi...v20240530.tif.csv \
      --out <out>

Read-only: it opens each raster, reads the cell under each place and writes <out>/map-soil.tsv and map-egdi.tsv. The
rasters are data; nothing in them is run. Run with -I: the script adds the user's site-packages itself (rasterio and
numpy are installed there, as scripts/pack-climate.py needs them) and loads nothing from the folder it is run in.

A place is a cell of the climate grid that holds an open-licence wild record (scripts/dev/r290-data1-points.ts); the
map is read at the cell's centre. The build of the wave would lay each map onto the grid as round 277 laid the
ecoregions (the largest cover of the cell, not its centre), so these lines are examples, not the figures a page would
show.

SoilTemp (Lembrechts et al. 2022, version 2): SBIO6, minimum temperature of the coldest month at 0 to 5 cm, in degrees
Celsius as the record states; 30 arc-seconds. The line gives the median and the 10th to 90th percentile across the
places, as "How cold it gets" gives CHELSA's.

EGDI (the 1:1M surface lithology, EPSG:3035, 250 m): a class number a cell, named by the legend CSV. The line follows
round 277's floor: a rock type is named at a tenth of the places and at least two, three named, then "and N more".
"""
import argparse, csv, io, os, site, sys

sys.path.append(site.getusersitepackages())  # -I leaves the user's site-packages out; this adds only that one folder
import numpy as np  # noqa: E402
import rasterio  # noqa: E402
from rasterio.warp import transform  # noqa: E402

FLOOR_SHARE, FLOOR_MIN, NAMED = 0.10, 2, 3


def read_points(path):
    pages = []
    with io.open(path, encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            cells = [tuple(float(x) for x in c.split(",")) for c in r["places"].split(";") if c]
            pages.append((r["set"], r["key"], r["page"], r["grown"], int(r["open"] or 0), cells))
    return pages


def words(camel):
    """The legend's camelCase term as words: 'impureLimestone' -> 'impure limestone'."""
    out = ""
    for ch in camel:
        out += (" " + ch.lower()) if ch.isupper() else ch
    return out.strip()


def pct(v, q):
    return float(np.percentile(np.array(v, dtype="float64"), q))


def soil(pages, tif, out):
    rows = ["key\tpage\tgrown\tplaces\twith_value\tp10\tp50\tp90\tline"]
    with rasterio.open(tif) as r:
        print(f"soil: {os.path.basename(tif)}: {r.crs}, {r.width} x {r.height}, cell {r.res[0]:.6f} deg, {r.dtypes[0]}, nodata {r.nodata}")
        for set_, key, page, grown, _open, cells in pages:
            if set_ != "soil":
                continue
            vals = [float(v[0]) for v in r.sample([(lon, lat) for lat, lon in cells])]
            ok = [v for v in vals if v == v and (r.nodata is None or v != r.nodata) and -90 < v < 60]
            if len(ok) < 3:
                rows.append(f"{key}\t{page}\t{grown}\t{len(cells)}\t{len(ok)}\t\t\t\t")
                continue
            p10, p50, p90 = pct(ok, 10), pct(ok, 50), pct(ok, 90)
            line = (f"Soil temperature of the coldest month, 0 to 5 cm deep: median {p50:.1f} °C across {len(ok)} places "
                    f"(10th to 90th percentile {p10:.1f} to {p90:.1f} °C). SoilTemp, Lembrechts et al. 2022, version 2, CC BY 4.0.")
            rows.append(f"{key}\t{page}\t{grown}\t{len(cells)}\t{len(ok)}\t{p10:.1f}\t{p50:.1f}\t{p90:.1f}\t{line}")
    io.open(os.path.join(out, "map-soil.tsv"), "w", encoding="utf-8", newline="").write("\n".join(rows) + "\n")
    print(f"soil: {len(rows) - 1} pages -> {os.path.join(out, 'map-soil.tsv')}")


def egdi(pages, tif, legend_csv, out):
    legend = {}
    with io.open(legend_csv, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            legend[int(r["Class"])] = r["Description"]
    rows = ["key\tpage\tgrown\tplaces\ton_the_map\ttally\tline"]
    seen = {}
    with rasterio.open(tif) as r:
        print(f"egdi: {os.path.basename(tif)}: {r.crs}, {r.width} x {r.height}, cell {r.res[0]:.0f} m, {r.dtypes[0]}, nodata {r.nodata}; legend {len(legend)} classes")
        for set_, key, page, grown, _open, cells in pages:
            if set_ != "egdi":
                continue
            xs, ys = transform("EPSG:4326", r.crs, [lon for _, lon in cells], [lat for lat, _ in cells])
            tally, off = {}, 0
            for (x, y), v in zip(zip(xs, ys), r.sample(list(zip(xs, ys)))):
                c = float(v[0])
                inside = r.bounds.left <= x < r.bounds.right and r.bounds.bottom <= y < r.bounds.top
                if not inside or c != c or c == r.nodata:
                    off += 1
                    continue
                tally[int(c)] = tally.get(int(c), 0) + 1
                seen[int(c)] = seen.get(int(c), 0) + 1
            on = sum(tally.values())
            order = sorted(tally.items(), key=lambda kv: (-kv[1], kv[0]))
            named = [(c, n) for c, n in order if n >= FLOOR_MIN and n >= FLOOR_SHARE * on][:NAMED]
            more = len(order) - len(named)
            if on < 3:
                line = ""
            elif not named:
                line = f"Its {on} places on the map lie on {len(order)} mapped rock types, none holding a tenth of them."
            else:
                line = (f"Mapped rock under its places, counted by the {on} places on the map: "
                        + ", ".join(f"{words(legend.get(c, f'class {c}'))} ({n})" for c, n in named)
                        + (f", and {more} more" if more else "") + "."
                        + (f" {off} places are not mapped here." if off else ""))
            if line:
                line += " EGDI 1:1M surface lithology, version 2, CC BY 4.0."
            rows.append(f"{key}\t{page}\t{grown}\t{len(cells)}\t{on}\t{'; '.join(f'{legend.get(c, c)} {n}' for c, n in order)}\t{line}")
    io.open(os.path.join(out, "map-egdi.tsv"), "w", encoding="utf-8", newline="").write("\n".join(rows) + "\n")
    print(f"egdi: {len(rows) - 1} pages -> {os.path.join(out, 'map-egdi.tsv')}; classes met: "
          + ", ".join(f"{legend.get(c, c)} {n}" for c, n in sorted(seen.items(), key=lambda kv: -kv[1])[:25]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--points", required=True)
    ap.add_argument("--soil")
    ap.add_argument("--egdi")
    ap.add_argument("--egdi-legend")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    pages = read_points(a.points)
    if a.soil:
        soil(pages, a.soil, a.out)
    if a.egdi:
        egdi(pages, a.egdi, a.egdi_legend, a.out)


if __name__ == "__main__":
    main()
