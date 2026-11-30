"""
Round 146 (GROWERS round 43): CHELSA's daily data for the extremes, a trial. It changes no page (rule 1: no figure of it
appears on one) and logs every read (rule 6) to <out>/trial.log.

CHELSA-daily V2.1 (Karger 2025, EnviDat, doi 10.16904/envidat.687; CC0 1.0): one cloud-optimised GeoTIFF a day a
variable on CHELSA's object store, os.unil.cloud.switch.ch/chelsa02/chelsa/global/daily/<var>/<year>/
CHELSA_<var>_<DD>_<MM>_<YYYY>_V.2.1.tif, uint16 tenths of a kelvin, 65535 no data, 30 arc-seconds (about 1 km), 512 px
tiles, deflate.

  python scripts/dev/r146-chelsa-daily.py count   --out DIR      # step 1: the files, their sizes, the days (list calls only)
  python scripts/dev/r146-chelsa-daily.py cells   --out DIR      # step 2: the species and their five cells (the live site's dossiers)
  python scripts/dev/r146-chelsa-daily.py read    --out DIR [--workers 6] [--from 1981 --to 2024]   # step 3: partial reads, resumable
  python scripts/dev/r146-chelsa-daily.py compare --out DIR      # steps 4 and 5: the page's figures from CHELSA beside NASA POWER's

The figures follow the build's own rules (src/lib/core/extremes.ts, src/lib/climate/year-lows.ts): the cold floor is the
1st percentile of every daily low (linear between ranks), the hottest day in 100 the 99th percentile of every daily
high, a frost night a low at or below 0 °C, a year's lowest night counted only with 347 of its days, the USDA zone the
zone of the mean of those (src/lib/dossier/hardiness.ts, usdaOfShown).
"""
import argparse, csv, json, math, os, sys, time, threading, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, timedelta

BASE = 'https://os.unil.cloud.switch.ch/chelsa02'
PREFIX = 'chelsa/global/daily'
UA = 'cultifolio-trial (CHELSA-daily read test; one reader, a few requests at a time)'
SITE = 'https://cultifolio.com'
# Step 2: one mountain genus the site holds with a climate and extremes, and five of its species (the report says why).
SPECIES = ['k2502537', 'k2502520', 'k2502661', 'k2502517', 'k2502527']  # Meconopsis paniculata, grandis, simplicifolia, henrici, discigera
VARS = ['tasmin', 'tasmax']

log_lock = threading.Lock()
def log(out, msg):
    line = f"{time.strftime('%Y-%m-%d %H:%M:%S', time.gmtime())} UTC  {msg}"
    with log_lock:
        print(line, flush=True)
        with open(os.path.join(out, 'trial.log'), 'a', encoding='utf8') as f: f.write(line + '\n')

def get(url, timeout=60):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=timeout) as r: return r.read()

def list_keys(prefix):
    """Every key under a prefix, with its size, by the store's S3 listing (1,000 a page)."""
    import xml.etree.ElementTree as ET
    ns = {'s': 'http://s3.amazonaws.com/doc/2006-03-01/'}
    out, token = [], None
    while True:
        q = f'{BASE}/?list-type=2&prefix={prefix}&max-keys=1000' + (f'&continuation-token={urllib.parse.quote(token)}' if token else '')
        root = ET.fromstring(get(q))
        for c in root.findall('s:Contents', ns):
            k = c.find('s:Key', ns).text; n = int(c.find('s:Size', ns).text)
            if k.endswith('.tif'): out.append((k, n))
        if root.find('s:IsTruncated', ns).text != 'true': return out
        token = root.find('s:NextContinuationToken', ns).text

def day_of(key):
    d, m, y = key.rsplit('/', 1)[1].split('_')[2:5]
    return date(int(y), int(m), int(d))

def cmd_count(a):
    import urllib.parse  # noqa: F401 (list_keys)
    res = {}
    for var in VARS:
        t0 = time.time(); keys = []
        for y in range(1941, 2027):
            got = list_keys(f'{PREFIX}/{var}/{y}/')
            keys += got
        days = sorted(day_of(k) for k, _ in keys)
        total = sum(n for _, n in keys)
        span = (days[-1] - days[0]).days + 1 if days else 0
        missing = span - len(days)
        res[var] = {'files': len(keys), 'bytes': total, 'first': str(days[0]), 'last': str(days[-1]), 'calendarDays': span, 'missingDays': missing, 'meanBytes': round(total / max(1, len(keys))), 'listSeconds': round(time.time() - t0, 1)}
        log(a.out, f"count {var}: {len(keys)} files, {total / 1e12:.3f} TB, {days[0]} to {days[-1]}, {missing} days missing in that span ({res[var]['listSeconds']} s of listing)")
    json.dump(res, open(os.path.join(a.out, 'count.json'), 'w'), indent=1)

def cmd_cells(a):
    out = []
    for key in SPECIES:
        d = json.loads(get(f'{SITE}/api/dossier/{key}'))
        c = d['climate']; ex = c['extremes']
        cells = [{'lat': c['at']['lat'], 'lon': c['at']['lon'], 'why': 'the typical cell (where the page reads NASA POWER)'}]
        seen = {(round(c['at']['lat'] / 0.05), round(c['at']['lon'] / 0.05))}
        # Four more: open records in range, each in a 0.05° cell not taken yet, the newest first (a newer record is the better placed).
        for lat, lon, yr, *_ in sorted(d['occurrences']['open'], key=lambda r: -(r[2] or 0)):
            k = (round(lat / 0.05), round(lon / 0.05))
            if k in seen: continue
            seen.add(k); cells.append({'lat': lat, 'lon': lon, 'why': f'an open record of {yr}'})
            if len(cells) == 5: break
        out.append({'key': key, 'name': d['name']['scientific'], 'elevation': c['src'].get('elevation'), 'extremesSrc': c['src'].get('extremes'), 'power': {k: ex.get(k) for k in ['years', 'minAbs', 'minP01', 'maxP99', 'frostDaysPerYear', 'frostNights', 'lapseAppliedM']}, 'lows': ex.get('lows'), 'usda': (d.get('hardiness') or {}).get('usda'), 'cells': cells})
        log(a.out, f"cells {d['name']['scientific']} ({key}): {len(cells)} cells; POWER minP01 {ex.get('minP01')}, maxP99 {ex.get('maxP99')}, lapse {ex.get('lapseAppliedM')} m")
    json.dump(out, open(os.path.join(a.out, 'cells.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)

def cmd_read(a):
    import rasterio
    from rasterio.env import Env
    sp = json.load(open(os.path.join(a.out, 'cells.json'), encoding='utf8'))
    pts = [(c['lon'], c['lat']) for s in sp for c in s['cells']]
    env = dict(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_USERAGENT=UA, GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='3', VSI_CACHE='FALSE')
    os.makedirs(os.path.join(a.out, 'days'), exist_ok=True)
    stats = {'reads': 0, 'seconds': 0.0, 'missing': 0, 'failed': 0}
    def one(var, d):
        url = f"/vsicurl/{BASE}/{PREFIX}/{var}/{d.year}/CHELSA_{var}_{d.day:02d}_{d.month:02d}_{d.year}_V.2.1.tif"
        t0 = time.time()
        for attempt in range(3):
            try:
                with Env(**env):
                    with rasterio.open(url) as s:
                        v = [int(x[0]) for x in s.sample(pts)]
                return d, v, time.time() - t0, None
            except Exception as e:  # noqa: BLE001 (said in the log, with the file: a day not answered is a gap, never a value)
                err = str(e)
                if '404' in err or 'not recognized' in err or 'No such file' in err: return d, None, time.time() - t0, 'missing'
                time.sleep(3 * (attempt + 1))
        return d, None, time.time() - t0, f'failed: {err[:120]}'
    for y in range(a.from_, a.to + 1):
        for var in VARS:
            path = os.path.join(a.out, 'days', f'{var}-{y}.csv')
            n = (date(y + 1, 1, 1) - date(y, 1, 1)).days
            if os.path.exists(path) and sum(1 for _ in open(path)) == n: continue
            t0 = time.time(); rows = {}
            with ThreadPoolExecutor(a.workers) as ex:
                futs = [ex.submit(one, var, date(y, 1, 1) + timedelta(i)) for i in range(n)]
                for f in as_completed(futs):
                    d, v, sec, why = f.result()
                    stats['reads'] += 1; stats['seconds'] += sec
                    if why == 'missing': stats['missing'] += 1
                    elif why: stats['failed'] += 1; log(a.out, f'read {var} {d}: {why}')
                    rows[d] = (v, why)
            with open(path, 'w', newline='') as fh:
                w = csv.writer(fh)
                for d in sorted(rows):
                    v, why = rows[d]
                    w.writerow([d.isoformat(), why or 'ok'] + (v if v else [''] * len(pts)))
            log(a.out, f"read {var} {y}: {n} days in {time.time() - t0:.0f} s ({sum(1 for v, w in rows.values() if v)} read, {sum(1 for v, w in rows.values() if w == 'missing')} missing, {sum(1 for v, w in rows.values() if w and w != 'missing')} failed); mean {stats['seconds'] / max(1, stats['reads']):.2f} s a file so far")
    json.dump(stats, open(os.path.join(a.out, 'read-stats.json'), 'w'), indent=1)
    log(a.out, f"read done: {stats}")

def k10_to_c(x):
    return None if x in ('', None) or int(x) == 65535 else int(x) / 10 - 273.15

def quantile(xs, q):
    pos = (len(xs) - 1) * q; lo, hi = math.floor(pos), math.ceil(pos)
    return xs[lo] + (xs[hi] - xs[lo]) * (pos - lo)

def usda_zone(mean_c):
    tenths = round(mean_c * 10); h = tenths * 18 + 3200
    if h < -6000: return 'below 1a'
    if h >= 7000: return 'above 13b'
    steps = (h + 6000) // 500
    return f"{steps // 2 + 1}{'b' if steps % 2 else 'a'}"

def figures(tmin_by_day, tmax_by_day, years):
    mins = sorted(v for d, v in tmin_by_day.items() if v is not None and tmax_by_day.get(d) is not None)
    maxs = sorted(tmax_by_day[d] for d, v in tmin_by_day.items() if v is not None and tmax_by_day.get(d) is not None)
    frost = sum(1 for v in mins if v <= 0)
    lows = []
    for y in years:
        ds = [v for d, v in tmin_by_day.items() if d.startswith(str(y)) and v is not None]
        lows.append(min(ds) if len(ds) >= 347 else None)
    held = [x for x in lows if x is not None]
    mean = sum(held) / len(held) if held else None
    return {'days': len(mins), 'minAbs': mins[0], 'minP01': quantile(mins, 0.01), 'maxP99': quantile(maxs, 0.99), 'frostDaysPerYear': frost / max(1, len(years)), 'frostNights': frost, 'lowsMean': mean, 'zone': usda_zone(mean) if mean is not None and len(held) >= 20 else None, 'lows': lows}

def cmd_compare(a):
    sp = json.load(open(os.path.join(a.out, 'cells.json'), encoding='utf8'))
    years = list(range(a.from_, a.to + 1))
    series = {var: {} for var in VARS}
    for var in VARS:
        for y in years:
            p = os.path.join(a.out, 'days', f'{var}-{y}.csv')
            if not os.path.exists(p): continue
            for row in csv.reader(open(p)):
                series[var][row[0]] = row[2:] if row[1] == 'ok' else None
    out, i = [], 0
    for s in sp:
        res = {'name': s['name'], 'key': s['key'], 'power': s['power'], 'usda': s['usda'], 'elevation': s['elevation'], 'extremesSrc': s['extremesSrc'], 'cells': []}
        for c in s['cells']:
            tmin = {d: (k10_to_c(v[i]) if v else None) for d, v in series['tasmin'].items()}
            tmax = {d: (k10_to_c(v[i]) if v else None) for d, v in series['tasmax'].items()}
            f = figures(tmin, tmax, years)
            res['cells'].append({**c, **{k: (round(v, 2) if isinstance(v, float) else v) for k, v in f.items() if k != 'lows'}, 'lows': [None if x is None else round(x, 1) for x in f['lows']]})
            i += 1
        out.append(res)
        t = res['cells'][0]; p = s['power']
        log(a.out, f"compare {s['name']}: typical cell CHELSA minP01 {t['minP01']:.1f} vs POWER {p['minP01']}, minAbs {t['minAbs']:.1f} vs {p['minAbs']}, maxP99 {t['maxP99']:.1f} vs {p['maxP99']}, frost/yr {t['frostDaysPerYear']:.1f} vs {p['frostDaysPerYear']}, zone {t['zone']} vs {(s['usda'] or {}).get('zone')}")
    json.dump(out, open(os.path.join(a.out, 'compare.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)

if __name__ == '__main__':
    import urllib.parse  # noqa: F401
    ap = argparse.ArgumentParser()
    ap.add_argument('step', choices=['count', 'cells', 'read', 'compare'])
    ap.add_argument('--out', required=True)
    ap.add_argument('--workers', type=int, default=6)
    ap.add_argument('--from', dest='from_', type=int, default=1981)
    ap.add_argument('--to', type=int, default=2024)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    log(a.out, f"step {a.step}: {' '.join(sys.argv[1:])}")
    {'count': cmd_count, 'cells': cmd_cells, 'read': cmd_read, 'compare': cmd_compare}[a.step](a)
    sys.stdout.flush()
    os._exit(0)  # GDAL's network threads can hold the interpreter open at exit (seen on the first test read)
