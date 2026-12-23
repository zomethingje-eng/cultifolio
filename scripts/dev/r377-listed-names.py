"""The plants whose positions the site rounds (`$core/cites-points`, `roundedFor`), as tests/unit/fixtures/listed-names.json: every genus
whose species in the reference are all of them, and the species of the others. Read from the stored pages.

  python -I scripts/dev/r377-listed-names.py <static/s/v3> <out.json> <day>
"""
import collections, json, os, sys
from concurrent.futures import ProcessPoolExecutor
D = sys.argv[1]
def one(files):
    out = []
    for f in files:
        d = json.load(open(os.path.join(D, f), encoding='utf8')); c = d.get('cites') or {}
        out.append((d['name']['scientific'].replace('× ', '').replace('×', '').split(' ')[:2], c.get('status') == 'undecided' or (c.get('status') == 'ok' and bool(c.get('appendix'))) or bool(c.get('infra'))))
    return out
if __name__ == '__main__':
    files = [f for f in os.listdir(D) if f.endswith('.json') and f[0] in 'kg' and f[1:-5].isdigit()]; g = collections.defaultdict(lambda: [set(), set()])
    with ProcessPoolExecutor(5) as ex:
        for part in ex.map(one, [files[i::40] for i in range(40)]):
            for (n, *e), y in part: g[n][0 if y else 1].add(e[0] if e else '')
    out = {'from': f'the CITES listing on every page of the corpus, {sys.argv[3]} (src/lib/dossier/cites-appendices.tsv): Appendix I, II or III, or not decided',
           'genera': sorted(n for n, (y, o) in g.items() if y and not o), 'species': {n: sorted(y) for n, (y, o) in sorted(g.items()) if y and o}}
    json.dump(out, open(sys.argv[2], 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0); print(len(files), 'pages;', len(out['genera']), 'genera,', sum(map(len, out['species'].values())), 'species of', len(out['species']), 'more')
