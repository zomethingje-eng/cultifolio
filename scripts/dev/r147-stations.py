"""
Round 147: the station check PLAN-146 recommends before any choice between CHELSA-daily and NASA POWER for the page's
cold figures. A trial: it changes no page (rule 1) and logs every read (rule 6) to <out>/trial.log, dated in UTC.

Mountain stations of GHCN-daily (NOAA NCEI, public domain; www.ncei.noaa.gov/pub/data/ghcn/daily/), chosen by rule: at
2,500 m or above, between 60° S and 60° N, with daily lows and highs from 1981 or before to 2024 or after in the
inventory, at most three a country (the highest first), and kept only where 30 of the 44 years 1981 to 2024 hold 347
days with both a low and a high that passed GHCN's quality checks (no quality flag); at most 16. Every source is read on
the station's own days alone, so a station's gaps are the same gaps in all three (40 years kept only 7 stations, none
outside the Alps and the Rockies).

At each station three series, 1981 to 2024: the station's own; CHELSA-daily V2.1 at the station's 1 km pixel (as
round 146 read it, partial reads of each day's file); NASA POWER's daily point series for the station (its API, one
request a station), corrected from POWER's cell elevation to the station's at 6.5 °C/km as the build corrects it to a
typical cell's. Their figures by the build's own rules (round 146's `figures`), and each source's difference from the
station's.

  python scripts/dev/r147-stations.py select  --out DIR   # the stations and their own series
  python scripts/dev/r147-stations.py power   --out DIR   # NASA POWER at each
  python scripts/dev/r147-stations.py chelsa  --out DIR [--workers 6]   # CHELSA's pixel at each, resumable by year
  python scripts/dev/r147-stations.py compare --out DIR
"""
import argparse, csv, io, json, math, os, sys, time, threading, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, timedelta

UA = 'cultifolio-trial (a station check of two climate sources; one reader, a few requests at a time)'
GHCN = 'https://www.ncei.noaa.gov/pub/data/ghcn/daily'
GHCN_CSV = 'https://www.ncei.noaa.gov/data/global-historical-climatology-network-daily/access'
POWER = 'https://power.larc.nasa.gov/api/temporal/daily/point'
CHELSA = 'https://os.unil.cloud.switch.ch/chelsa02/chelsa/global/daily'
Y0, Y1 = 1981, 2024
LAPSE = 0.0065

log_lock = threading.Lock()
def log(out, msg):
    line = f"{time.strftime('%Y-%m-%d %H:%M:%S', time.gmtime())} UTC  {msg}"
    with log_lock:
        print(line, flush=True)
        with open(os.path.join(out, 'trial.log'), 'a', encoding='utf8') as f: f.write(line + '\n')

def get(url, timeout=120):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=timeout) as r: return r.read()

def cached(out, name, url):
    p = os.path.join(out, name)
    if not os.path.exists(p):
        b = get(url); open(p, 'wb').write(b)
    return p

def station_series(out, sid):
    """The station's daily lows and highs in °C, 1981 to 2024, a day only where both passed (no quality flag)."""
    p = cached(out, f'ghcn-{sid}.csv', f'{GHCN_CSV}/{sid}.csv')
    tmin, tmax = {}, {}
    with open(p, encoding='utf8', newline='') as f:
        for r in csv.DictReader(f):
            d = r['DATE']
            if not (f'{Y0}' <= d[:4] <= f'{Y1}'): continue
            for el, out_ in (('TMIN', tmin), ('TMAX', tmax)):
                v = (r.get(el) or '').strip(); a = (r.get(f'{el}_ATTRIBUTES') or '').split(',')
                if v and (len(a) < 2 or not a[1].strip()):
                    try: out_[d] = int(v) / 10
                    except ValueError: pass
    days = {d for d in tmin if d in tmax}
    return {d: tmin[d] for d in days}, {d: tmax[d] for d in days}

def full_years(tmin):
    n = {}
    for d in tmin: n[d[:4]] = n.get(d[:4], 0) + 1
    return sum(1 for y in range(Y0, Y1 + 1) if n.get(str(y), 0) >= 347)

def cmd_select(a):
    st, inv = {}, {}
    for l in open(cached(a.out, 'ghcnd-stations.txt', f'{GHCN}/ghcnd-stations.txt'), encoding='utf8', errors='replace'):
        st[l[0:11]] = (float(l[12:20]), float(l[21:30]), float(l[31:37]), l[41:71].strip())
    for l in open(cached(a.out, 'ghcnd-inventory.txt', f'{GHCN}/ghcnd-inventory.txt')):
        inv.setdefault(l[0:11], {})[l[31:35]] = (int(l[36:40]), int(l[41:45]))
    cand = sorted(((el, sid, lat, lon, name) for sid, (lat, lon, el, name) in st.items()
                   if el >= 2500 and abs(lat) < 60 and all(k in inv.get(sid, {}) and inv[sid][k][0] <= Y0 and inv[sid][k][1] >= Y1 for k in ('TMIN', 'TMAX'))), reverse=True)
    log(a.out, f'select: {len(cand)} stations at 2,500 m or above with lows and highs {Y0} to {Y1} in the inventory')
    per, keep = {}, []
    for el, sid, lat, lon, name in cand:
        if per.get(sid[:2], 0) >= 3 or len(keep) >= 16: continue
        try: tmin, tmax = station_series(a.out, sid)
        except Exception as e:  # noqa: BLE001 (said in the log: a station not read is not kept)
            log(a.out, f'select {sid} {name}: not read ({str(e)[:80]})'); continue
        fy = full_years(tmin)
        log(a.out, f'select {sid} {name} ({el:.0f} m, {lat}, {lon}): {fy} of {Y1 - Y0 + 1} years with 347 days of both')
        if fy < 30: continue
        per[sid[:2]] = per.get(sid[:2], 0) + 1
        keep.append({'id': sid, 'name': name, 'lat': lat, 'lon': lon, 'elevation': el, 'fullYears': fy})
    json.dump(keep, open(os.path.join(a.out, 'stations.json'), 'w', encoding='utf8'), indent=1)
    log(a.out, f"select: {len(keep)} kept: {', '.join(s['name'] for s in keep)}")

def cmd_power(a):
    sts = json.load(open(os.path.join(a.out, 'stations.json'), encoding='utf8'))
    for s in sts:
        p = os.path.join(a.out, f"power-{s['id']}.json")
        if os.path.exists(p): continue
        t0 = time.time()
        url = f"{POWER}?parameters=T2M_MIN,T2M_MAX&community=AG&longitude={s['lon']}&latitude={s['lat']}&start={Y0}0101&end={Y1}1231&format=JSON"
        b = get(url, 300); open(p, 'wb').write(b)
        j = json.loads(b)
        log(a.out, f"power {s['name']}: cell elevation {j['geometry']['coordinates'][2]} m, {len(j['properties']['parameter']['T2M_MIN'])} days ({time.time() - t0:.0f} s)")
        time.sleep(1)

def cmd_chelsa(a):
    import rasterio
    from rasterio.env import Env
    sts = json.load(open(os.path.join(a.out, 'stations.json'), encoding='utf8'))
    pts = [(s['lon'], s['lat']) for s in sts]
    env = dict(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_USERAGENT=UA, GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='3', VSI_CACHE='FALSE')
    os.makedirs(os.path.join(a.out, 'days'), exist_ok=True)
    def one(var, d):
        url = f"/vsicurl/{CHELSA}/{var}/{d.year}/CHELSA_{var}_{d.day:02d}_{d.month:02d}_{d.year}_V.2.1.tif"
        err = ''
        for attempt in range(3):
            try:
                with Env(**env):
                    with rasterio.open(url) as s: return d, [int(x[0]) for x in s.sample(pts)], None
            except Exception as e:  # noqa: BLE001 (said in the log: a day not answered is a gap, never a value)
                err = str(e)
                if '404' in err or 'not recognized' in err: return d, None, 'missing'
                time.sleep(3 * (attempt + 1))
        return d, None, f'failed: {err[:100]}'
    for y in range(Y0, Y1 + 1):
        for var in ('tasmin', 'tasmax'):
            path = os.path.join(a.out, 'days', f'{var}-{y}.csv')
            n = (date(y + 1, 1, 1) - date(y, 1, 1)).days
            if os.path.exists(path) and sum(1 for _ in open(path)) == n: continue
            t0 = time.time(); rows = {}
            with ThreadPoolExecutor(a.workers) as ex:
                for f in as_completed([ex.submit(one, var, date(y, 1, 1) + timedelta(i)) for i in range(n)]):
                    d, v, why = f.result(); rows[d] = (v, why)
                    if why and why != 'missing': log(a.out, f'chelsa {var} {d}: {why}')
            with open(path, 'w', newline='') as fh:
                w = csv.writer(fh)
                for d in sorted(rows): v, why = rows[d]; w.writerow([d.isoformat(), why or 'ok'] + (v if v else [''] * len(pts)))
            log(a.out, f"chelsa {var} {y}: {n} days in {time.time() - t0:.0f} s ({sum(1 for v, w in rows.values() if v)} read)")

def quantile(xs, q):
    pos = (len(xs) - 1) * q; lo, hi = math.floor(pos), math.ceil(pos)
    return xs[lo] + (xs[hi] - xs[lo]) * (pos - lo)

def usda_zone(c):
    h = round(c * 10) * 18 + 3200
    if h < -6000: return 'below 1a'
    if h >= 7000: return 'above 13b'
    s = (h + 6000) // 500
    return f"{s // 2 + 1}{'b' if s % 2 else 'a'}"

def zone_steps(z):
    if not z or not z[0].isdigit(): return None
    return (int(z[:-1]) - 1) * 2 + (1 if z[-1] == 'b' else 0)

def figures(tmin, tmax):
    days = [d for d in tmin if d in tmax]
    mins = sorted(tmin[d] for d in days); maxs = sorted(tmax[d] for d in days)
    years = list(range(Y0, Y1 + 1))
    lows = []
    for y in years:
        ds = [tmin[d] for d in days if d.startswith(str(y))]
        lows.append(min(ds) if len(ds) >= 347 else None)
    held = [x for x in lows if x is not None]
    mean = sum(held) / len(held) if held else None
    return {'days': len(days), 'minAbs': mins[0], 'minP01': quantile(mins, 0.01), 'maxP99': quantile(maxs, 0.99),
            'frostPerYear': sum(1 for v in mins if v <= 0) / max(1, len({d[:4] for d in days})), 'lowsMean': mean, 'yearsWithLow': len(held),
            'zone': usda_zone(mean) if mean is not None and len(held) >= 20 else None}

def cmd_compare(a):
    sts = json.load(open(os.path.join(a.out, 'stations.json'), encoding='utf8'))
    ch = {'tasmin': {}, 'tasmax': {}}
    for var in ch:
        for y in range(Y0, Y1 + 1):
            p = os.path.join(a.out, 'days', f'{var}-{y}.csv')
            for r in csv.reader(open(p)): ch[var][r[0]] = r[2:] if r[1] == 'ok' else None
    out = []
    keys = ['minP01', 'minAbs', 'maxP99', 'frostPerYear', 'lowsMean']
    for i, s in enumerate(sts):
        smin, smax = station_series(a.out, s['id'])
        st = figures(smin, smax)
        cmin = {d: int(v[i]) / 10 - 273.15 for d, v in ch['tasmin'].items() if v and v[i] and int(v[i]) != 65535}
        cmax = {d: int(v[i]) / 10 - 273.15 for d, v in ch['tasmax'].items() if v and v[i] and int(v[i]) != 65535}
        c = figures({d: v for d, v in cmin.items() if d in smin}, {d: v for d, v in cmax.items() if d in smin})
        pj = json.load(open(os.path.join(a.out, f"power-{s['id']}.json"), encoding='utf8'))
        pel = pj['geometry']['coordinates'][2]; corr = -LAPSE * (s['elevation'] - pel)
        par = pj['properties']['parameter']
        fmt = lambda k: f'{k[:4]}-{k[4:6]}-{k[6:]}'
        pmin = {fmt(k): v + corr for k, v in par['T2M_MIN'].items() if v > -900}
        pmax = {fmt(k): v + corr for k, v in par['T2M_MAX'].items() if v > -900}
        p = figures({d: v for d, v in pmin.items() if d in smin}, {d: v for d, v in pmax.items() if d in smin})
        row = {**s, 'powerCellElevation': pel, 'powerCorrection': round(corr, 2), 'station': st, 'chelsa': c, 'power': p,
               'chelsaMinusStation': {k: round(c[k] - st[k], 2) for k in keys}, 'powerMinusStation': {k: round(p[k] - st[k], 2) for k in keys},
               'zoneSteps': {'chelsa': (zone_steps(c['zone']) or 0) - (zone_steps(st['zone']) or 0), 'power': (zone_steps(p['zone']) or 0) - (zone_steps(st['zone']) or 0)}}
        out.append(row)
        log(a.out, f"compare {s['name']} ({s['elevation']:.0f} m): cold floor station {st['minP01']:.1f}, CHELSA {c['minP01']:.1f}, POWER {p['minP01']:.1f}; hottest day station {st['maxP99']:.1f}, CHELSA {c['maxP99']:.1f}, POWER {p['maxP99']:.1f}; zone {st['zone']} / {c['zone']} / {p['zone']}")
    summary = {}
    for src in ('chelsa', 'power'):
        d = [r[f'{src}MinusStation'] for r in out]
        summary[src] = {k: {'meanAbs': round(sum(abs(x[k]) for x in d) / len(d), 2), 'mean': round(sum(x[k] for x in d) / len(d), 2)} for k in keys}
        summary[src]['zoneSame'] = sum(1 for r in out if r['zoneSteps'][src] == 0)
        summary[src]['zoneMeanAbsSteps'] = round(sum(abs(r['zoneSteps'][src]) for r in out) / len(out), 2)
    json.dump({'stations': out, 'summary': summary}, open(os.path.join(a.out, 'compare.json'), 'w', encoding='utf8'), indent=1)
    for src, s in summary.items():
        log(a.out, f"summary {src}: mean |error| cold floor {s['minP01']['meanAbs']} °C (mean {s['minP01']['mean']}), record low {s['minAbs']['meanAbs']}, hottest day {s['maxP99']['meanAbs']} (mean {s['maxP99']['mean']}), frost nights {s['frostPerYear']['meanAbs']} a year, yearly lows' mean {s['lowsMean']['meanAbs']}; zone the station's at {s['zoneSame']} of {len(out)}, {s['zoneMeanAbsSteps']} half zones off on average")

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('step', choices=['select', 'power', 'chelsa', 'compare'])
    ap.add_argument('--out', required=True)
    ap.add_argument('--workers', type=int, default=6)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    log(a.out, f"step {a.step}: {' '.join(sys.argv[1:])}")
    {'select': cmd_select, 'power': cmd_power, 'chelsa': cmd_chelsa, 'compare': cmd_compare}[a.step](a)
    sys.stdout.flush()
    os._exit(0)
