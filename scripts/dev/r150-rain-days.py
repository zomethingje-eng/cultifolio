"""
Round 150 (docs/PLAN-SPECIES-24.md, "Rain days: a test before anything is shown"): NASA POWER's daily rain counted into
days a month, set against CRU TS 4.09's wet-day frequency, on 200 pages. A trial: it changes no page (rule 1), and
rain days are drawn only if it passes; every read is logged (rule 6) to <out>/trial.log, dated in UTC.

- The pages: 200 with a habitat climate on the live index, 40 in each of five bands of the year's rain (under 250 mm,
  250 to 600, 600 to 1,200, 1,200 to 2,500, over 2,500), chosen by a fixed seed; each one's typical cell and Köppen
  class read from its own page's data (the live site's /api/dossier).
- NASA POWER: the daily corrected rain (PRECTOTCORR) at the typical cell, 1981 to 2024, its point API, one request a page.
- CRU TS 4.09 (Climatic Research Unit, University of East Anglia): `wet`, wet days a month, 0.5° cells, its decade files
  1981 to 2024 (about 280 MB), read at the 0.5° cell holding the typical cell. CRU counts a wet day at 0.1 mm or more.
- The comparison, page-month by page-month, of the mean days a month over 1981 to 2024: POWER's days of 0.1 mm or more
  (like for like with CRU) and of 1 mm or more (what a page would show). The bar, set before the test: within two days
  a month in four page-months of five.

  python scripts/dev/r150-rain-days.py cru     --out DIR
  python scripts/dev/r150-rain-days.py pages   --out DIR
  python scripts/dev/r150-rain-days.py power   --out DIR
  python scripts/dev/r150-rain-days.py compare --out DIR
"""
import argparse, gzip, json, os, random, shutil, sys, time, urllib.request

UA = 'cultifolio-trial (a rain-days check of two sources; one reader, one request at a time)'
CRU = 'https://crudata.uea.ac.uk/cru/data/hrg/cru_ts_4.09/cruts.2503051245.v4.09/wet'
DECADES = ['1981.1990', '1991.2000', '2001.2010', '2011.2020', '2021.2024']
SITE = 'https://cultifolio.com'
POWER = 'https://power.larc.nasa.gov/api/temporal/daily/point'
BANDS = [(0, 250), (250, 600), (600, 1200), (1200, 2500), (2500, 10 ** 6)]
Y0, Y1 = 1981, 2024

def log(out, msg):
    line = f"{time.strftime('%Y-%m-%d %H:%M:%S', time.gmtime())} UTC  {msg}"
    print(line, flush=True)
    with open(os.path.join(out, 'trial.log'), 'a', encoding='utf8') as f: f.write(line + '\n')

def get(url, timeout=300):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=timeout) as r: return r.read()

def cmd_cru(a):
    for d in DECADES:
        nc = os.path.join(a.out, f'cru_ts4.09.{d}.wet.dat.nc')
        if os.path.exists(nc): continue
        t0 = time.time(); gz = nc + '.gz'
        open(gz, 'wb').write(get(f'{CRU}/cru_ts4.09.{d}.wet.dat.nc.gz', 900))
        with gzip.open(gz, 'rb') as fi, open(nc, 'wb') as fo: shutil.copyfileobj(fi, fo)
        os.remove(gz)
        log(a.out, f'cru {d}: {os.path.getsize(nc) / 1e6:.0f} MB in {time.time() - t0:.0f} s')

def cmd_pages(a):
    idx = json.loads(get(f'{SITE}/api/index'))
    ok = [e for e in idx if e.get('climate') == 'ok' and isinstance(e.get('rain'), (int, float))]
    rnd = random.Random(150)
    rnd.shuffle(ok)
    pages = []
    for lo, hi in BANDS:
        band = [e for e in ok if lo <= e['rain'] < hi][:40]
        for e in band:
            d = json.loads(get(f"{SITE}/api/dossier/{e['key']}"))
            c = d['climate']
            pages.append({'key': e['key'], 'name': e['name'], 'rain': e['rain'], 'band': f'{lo}-{hi if hi < 10 ** 6 else "+"}', 'lat': c['at']['lat'], 'lon': c['at']['lon'], 'koppen': (d.get('koppen') or {}).get('cls') if isinstance(d.get('koppen'), dict) else None})
            time.sleep(0.2)
        log(a.out, f'pages: the band {lo} to {hi} mm: {len(band)} of {sum(1 for e in ok if lo <= e["rain"] < hi)} with a climate')
    json.dump(pages, open(os.path.join(a.out, 'pages.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
    log(a.out, f'pages: {len(pages)} chosen (seed 150)')

def cmd_power(a):
    pages = json.load(open(os.path.join(a.out, 'pages.json'), encoding='utf8'))
    for p in pages:
        f = os.path.join(a.out, f"power-{p['key']}.json")
        if os.path.exists(f): continue
        url = f"{POWER}?parameters=PRECTOTCORR&community=AG&longitude={p['lon']}&latitude={p['lat']}&start={Y0}0101&end={Y1}1231&format=JSON"
        for attempt in range(3):
            try: open(f, 'wb').write(get(url)); break
            except Exception as e:  # noqa: BLE001 (said in the log; a page not answered is left out of the comparison)
                log(a.out, f"power {p['key']}: not answered ({str(e)[:80]}), attempt {attempt + 1}"); time.sleep(5)
        time.sleep(1)
    log(a.out, f"power: {sum(1 for p in pages if os.path.exists(os.path.join(a.out, f'power-' + p['key'] + '.json')))} of {len(pages)} read")

def cmd_compare(a):
    import rasterio
    pages = json.load(open(os.path.join(a.out, 'pages.json'), encoding='utf8'))
    pts = [(p['lon'], p['lat']) for p in pages]
    # CRU's wet days, month by month over 1981 to 2024, at each page's 0.5° cell: the decade files' bands in order.
    cru = [[] for _ in pages]
    for d in DECADES:
        with rasterio.open(f'NETCDF:"{os.path.join(a.out, f"cru_ts4.09.{d}.wet.dat.nc")}":wet') as s:
            for i, v in enumerate(s.sample(pts)): cru[i].extend(float(x) for x in v)
    rows, within01, within1, n = [], 0, 0, 0
    for i, p in enumerate(pages):
        f = os.path.join(a.out, f"power-{p['key']}.json")
        if not os.path.exists(f): continue
        daily = json.load(open(f))['properties']['parameter']['PRECTOTCORR']
        cm = cru[i]
        if len(cm) != (Y1 - Y0 + 1) * 12 or any(x != x or x < 0 or x > 31 for x in cm): continue  # no CRU land cell: left out
        mine01, mine1 = [0.0] * 12, [0.0] * 12
        for k, v in daily.items():
            if v < -900: continue
            m = int(k[4:6]) - 1
            if v >= 0.1: mine01[m] += 1
            if v >= 1.0: mine1[m] += 1
        yrs = Y1 - Y0 + 1
        p01 = [x / yrs for x in mine01]; p1 = [x / yrs for x in mine1]
        c = [sum(cm[y * 12 + m] for y in range(yrs)) / yrs for m in range(12)]
        d01 = [p01[m] - c[m] for m in range(12)]; d1 = [p1[m] - c[m] for m in range(12)]
        within01 += sum(1 for x in d01 if abs(x) <= 2); within1 += sum(1 for x in d1 if abs(x) <= 2); n += 12
        rows.append({**p, 'cruWet': [round(x, 1) for x in c], 'power01': [round(x, 1) for x in p01], 'power1': [round(x, 1) for x in p1], 'meanDiff01': round(sum(d01) / 12, 2), 'meanDiff1': round(sum(d1) / 12, 2), 'within01': sum(1 for x in d01 if abs(x) <= 2), 'within1': sum(1 for x in d1 if abs(x) <= 2)})
    by = {}
    for r in rows:
        b = by.setdefault(r['band'], {'pages': 0, 'within01': 0, 'within1': 0, 'diff01': 0.0, 'diff1': 0.0})
        b['pages'] += 1; b['within01'] += r['within01']; b['within1'] += r['within1']; b['diff01'] += r['meanDiff01']; b['diff1'] += r['meanDiff1']
    for b in by.values():
        b['share01'] = round(b['within01'] / (12 * b['pages']), 3); b['share1'] = round(b['within1'] / (12 * b['pages']), 3)
        b['meanDiff01'] = round(b['diff01'] / b['pages'], 2); b['meanDiff1'] = round(b['diff1'] / b['pages'], 2)
    out = {'pages': len(rows), 'pageMonths': n, 'within2days01': within01, 'within2days1': within1, 'share01': round(within01 / n, 3), 'share1': round(within1 / n, 3), 'bar': 0.8, 'passes01': within01 / n >= 0.8, 'passes1': within1 / n >= 0.8, 'byBand': by, 'rows': rows}
    json.dump(out, open(os.path.join(a.out, 'compare.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
    log(a.out, f"compare: {len(rows)} pages, {n} page-months; within two days of CRU's wet days: {within01} ({out['share01']:.1%}) counting POWER's days of 0.1 mm, {within1} ({out['share1']:.1%}) of 1 mm; the bar 80%: {'passes' if out['passes01'] else 'fails'} at 0.1 mm, {'passes' if out['passes1'] else 'fails'} at 1 mm")
    for k, b in sorted(by.items(), key=lambda kv: float(kv[0].split('-')[0])):
        log(a.out, f"compare band {k} mm: {b['pages']} pages, within two days {b['share01']:.1%} at 0.1 mm (POWER {b['meanDiff01']:+.1f} days a month on average), {b['share1']:.1%} at 1 mm ({b['meanDiff1']:+.1f})")

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('step', choices=['cru', 'pages', 'power', 'compare'])
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    log(a.out, f"step {a.step}: {' '.join(sys.argv[1:])}")
    {'cru': cmd_cru, 'pages': cmd_pages, 'power': cmd_power, 'compare': cmd_compare}[a.step](a)
    sys.stdout.flush()
    os._exit(0)
