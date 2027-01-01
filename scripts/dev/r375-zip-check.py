"""The finished export, read back: no species CITES lists, or whose listing is not decided, is placed more finely than a tenth of a degree
in any file of it (round 375); nor, since round 438, one the site holds few wild places for, or one known to be taken from the wild; nor, since round 459, one whose genus CITES lists for other populations and which is not cleared by name. The listing and the fine positions are read from the stored pages, not from the zip, and by
this file's own reading, not the site's. Counts only: no position is printed.

  python -I scripts/dev/r375-zip-check.py <zip> <static/s/v3> [one species file in N, for a trial]
"""
import collections, csv, io, json, os, re, sys, zipfile
from concurrent.futures import ProcessPoolExecutor

ZIP, SRC = sys.argv[1], sys.argv[2]
EACH = int(sys.argv[3]) if len(sys.argv) > 3 else 1
TAKEN = {e['key'] for e in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../corrections/wild-theft.json'), encoding='utf8'))['entries']}
dec = lambda v: len(repr(v).split('.')[1]) if isinstance(v, float) and '.' in repr(v) else 0
# A NASA POWER cell's own centre (half a degree by five eighths) is the model's grid and no record's place: it may stand.
grid = lambda la, lo: (la * 2) % 1 == 0 and (lo * 1.6) % 1 == 0
PAIR = re.compile(r'(-?\d{1,2}\.\d{2,})\s*[°NS]*\s*,\s*(-?\d{1,3}\.\d{2,})')

def listed(d):
    c = d.get('cites') or {}
    return c.get('status') == 'undecided' or bool(c.get('infra')) or (c.get('status') == 'ok' and c.get('appendix') in ('I', 'II', 'III'))

def why(d):
    """Why a page's places are rounded, by this file's own reading: the CITES line, few wild places (three climate cells or fewer, or the build's own mark), the hand list."""
    c = d.get('climate') or {}
    if listed(d): return 'listed by CITES'
    if (d.get('cites') or {}).get('scoped'): return 'genus listed for other populations'
    if (c.get('status') == 'ok' and c.get('cells') is not None and c['cells'] <= 3) or (d.get('occurrences') or {}).get('fewPlaces') is True: return 'few places'
    return 'taken from the wild' if d.get('key') in TAKEN else None

def fine(o, path=''):
    """Every fine position in a value: a lat with a lon, an array that opens with two such numbers, or a pair in words."""
    if isinstance(o, dict):
        for a, b in (('lat', 'lon'), ('latitude', 'longitude'), ('lat', 'lng')):
            la, lo = o.get(a), o.get(b)
            if isinstance(la, (int, float)) and isinstance(lo, (int, float)) and max(dec(la), dec(lo)) > 1 and not grid(la, lo): yield path, la, lo
        for k, v in o.items(): yield from fine(v, f'{path}.{k}' if path else k)
    elif isinstance(o, list):
        if len(o) >= 2 and all(isinstance(x, (int, float)) and not isinstance(x, bool) for x in o[:2]) and re.search(r'open|edge|point|span|spots?$|cells?$', path) and max(dec(o[0]), dec(o[1])) > 1 and not grid(*o[:2]): yield path, o[0], o[1]
        for v in o:
            if isinstance(v, (dict, list, str)): yield from fine(v, path + '[]')
    elif isinstance(o, str):
        for m in PAIR.finditer(o):
            la, lo = float(m[1]), float(m[2])
            if not grid(la, lo): yield path + ' (words)', la, lo

CHANCE = re.compile(r'\.box(es\[\])?\.[nsew]$|\.at$|^climate\.src\.extremes$|^upstream\.climate\.extremes\.detail$|^hardiness\.src$'
                    r'|^built$|^climate\.extremes\.frostDaysPerYear$|^koppen\.summerShare$')
def leaves(o, path=''):
    if isinstance(o, dict):
        for k, v in o.items(): yield from leaves(v, f'{path}.{k}' if path else k)
    elif isinstance(o, list):
        for v in o: yield from leaves(v, path + '[]')
    elif o is not None: yield path, o if isinstance(o, str) else repr(o)

def one(names):
    z = zipfile.ZipFile(ZIP); n = collections.Counter(); where = collections.Counter(); raw = {}
    for name in names:
        out = json.loads(z.read(name)); n['species'] += 1
        n['photographs with words of place'] += sum(p.get('place') is not None for p in out.get('photos') or [])
        d = json.load(open(os.path.join(SRC, out['key'] + '.json'), encoding='utf8'))
        if not (r := why(d)): continue
        n['listed'] += 1; n[r] += 1
        if (out.get('occurrences') or {}).get('open') and not out['occurrences'].get('pointsRounded'): where['not marked as rounded'] += 1
        before = {(a, b) for _, a, b in fine(d)}; n['stored positions finer than 0.1'] += len(before)
        # Each number of a stored fine position, as text, looked for in every field given out. These fields hold other things and meet
        # one by chance, each seen: the boxes of Kew's regions, the times a source answered, the weather cell's own centre (round 383), and the
        # seconds a page was built at, its frost days a year and its summer share of rain (round 385: six, three and one).
        f = {repr(x) for p in before for x in p if dec(x) > 2}
        for path, x in leaves(out):
            if CHANCE.search(path) or not (hit := {m for m in re.findall(r'(?<![\d.])-?\d+\.\d{3,}(?!\d)', x) if m in f}): continue
            n['numbers of them found as text'] += len(hit); where[f'{path} (one number)'] += len(hit)
        for p, _, _ in fine(out): where[p] += 1
        raw[out['key']] = (before, (out.get('name') or {}).get('scientific'))
    return n, where, raw

if __name__ == '__main__':
    z = zipfile.ZipFile(ZIP); names = [n for n in z.namelist() if n.startswith('species/')][::EACH]; W = 5
    n = collections.Counter(); where = collections.Counter(); raw = {}
    with ProcessPoolExecutor(W) as ex:
        for a, b, c in ex.map(one, [names[i::40] for i in range(40)]): n += a; where += b; raw.update(c)
    print(dict(n)); print('finer than 0.1 in the species files, by field:', dict(where) or 'none')
    bad = sum(where.values()) + n['photographs with words of place']
    rows = list(csv.DictReader(io.StringIO(z.read('species.csv').decode('utf-8-sig')))); m = 0
    for r in rows:
        if r['key'] in raw and any(len(r[c].split('.')[1]) > 1 for c in ('marker_lat', 'marker_lon') if '.' in r[c]): m += 1
    print('species.csv:', len(rows), 'rows,', m, 'listed with a fine marker'); bad += m
    for f in sorted(x for x in z.namelist() if not x.startswith('species/')):
        t = z.read(f).decode('utf8'); pairs = {(float(a), float(b)) for a, b in PAIR.findall(t)}; allraw = set().union(*[v[0] for v in raw.values()]) if raw else set()
        # A plant not listed can stand at the same spot, and its own marker is given as it is: a row of the table is read with its key.
        if f == 'species.csv': pairs = {(float(a), float(b)) for r in rows if r['key'] in raw for a, b in PAIR.findall(','.join(r.values()))}
        h = len(pairs & allraw); bad += h; print(f'{f}: {len(t):,} characters, {h} stored fine positions of a listed plant')
    print('PASS' if not bad and n['listed'] else f'FAIL: {bad}'); sys.exit(1 if bad or not n['listed'] else 0)
