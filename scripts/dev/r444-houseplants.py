"""Round 444: the species whose Wikipedia summary, as the dossiers hold it, calls them a houseplant. Reads the corpus and writes the site's file.
  python -X utf8 scripts/dev/r444-houseplants.py <corpus dir>        (from the repo's root; under a minute)

The rule: the summary holds "houseplant", "house plant" or "indoor plant" as whole words (so not "greenhouse plant" or "hothouse plant"), of this
plant. Every matched sentence is read by hand; those that say it of another plant, or say the plant is not one, are named in NOT with why.
A match no one has read stops the script.
"""
import json, re, sys
from multiprocessing import Pool
SAYS = re.compile(r'\b(?:house[ -]?plants?|indoor plants?)\b', re.I)
NOT = {
  'Ceropegia linearis': 'said of Ceropegia woodii',
  'Dracaena steudneri': 'said of Dracaena fragrans, once given this name',
  'Myrmecodia beccarii': '"ant-house plant", its common name',
  'Philodendron cordatum': '"not often found or offered as a houseplant"',
  'Philodendron cruentum': '"has the potential to become" one',
  'Philodendron imbe': 'those sold by the name are most likely another species',
  'Anthurium regale': 'collected for the trade; not called one',
  'Schlumbergera kautskyi': 'said of another plant of its genus',
  'Schlumbergera opuntioides': 'said of another plant of its genus',
  'Schlumbergera orssichiana': 'said of another plant of its genus',
  'Schlumbergera russelliana': 'said of the hybrids raised from it',
  'Schlumbergera truncata': 'said of the hybrids raised from it',
}
# The rest of the 148 matched that day were read by hand on 29 December 2026 and are the keys of the site's file. When Wikipedia's text is read again, run
# this again: a match in neither is printed and nothing is written; read it, name it in NOT if need be, and run with --read. The file's days,
# which the page prints, are the summaries' own and move with it.
FILE = 'src/lib/browse/houseplants.json'
D = sys.argv[1].rstrip('/') + '/'
def one(k):
    d = json.load(open(f'{D}{k}.json', encoding='utf8')); s = d.get('summary')
    s = s if isinstance(s, dict) else {}
    return (k, d['name']['scientific'], bool(SAYS.search(s.get('text') or '')), s.get('source'), s.get('read'))
if __name__ == '__main__':
    keys = [e['key'] for e in json.load(open(D + 'index.json', encoding='utf8'))]
    with Pool(8) as p: hit = sorted((r for r in p.imap_unordered(one, keys, chunksize=200) if r[2]), key=lambda r: r[1])
    assert all(r[3] == 'wikipedia' for r in hit), 'a summary that is not Wikipedia\'s'
    was = set(json.load(open(FILE, encoding='utf8'))['keys']); new = [r[1] for r in hit if r[0] not in was and r[1] not in NOT]
    if new and '--read' not in sys.argv: sys.exit(f'{len(new)} new: read each sentence, then run with --read\n' + '\n'.join(new))
    gone = sorted(set(NOT) - {r[1] for r in hit}); print('named in NOT and no longer matched:', gone)
    keep = [r[0] for r in hit if r[1] not in NOT]
    days = sorted(r[4] for r in hit if r[4])
    with open(FILE, 'w', encoding='utf8', newline='\n') as f:
        f.write('{ "from": "%s", "to": "%s", "keys": [\n%s\n] }\n' % (days[0], days[-1], ',\n'.join(', '.join(json.dumps(k) for k in keep[i:i+10]) for i in range(0, len(keep), 10))))
    print(len(hit), 'match,', len(NOT), 'left out,', len(keep), 'kept; summaries read', days[0], 'to', days[-1])
