"""Rebuild data/codex.js from the Reverend Insanity fandom wiki (public MediaWiki API).

    python3 reverend-insanity/tools/build_codex.py

1. Downloads the wikitext of every main-namespace article (about 4,300 pages) into tools/wiki-dump.json
   (git-ignored: it is CC BY-SA wiki prose and must not be published or committed).
2. Pulls structured facts out of the infoboxes only: first appearance (`first` / `introduced` / ...),
   death chapter (`novel_death`, with `killed by`) and killer moves tagged "(Chapter N)".
3. Writes data/codex.js: names and chapter numbers only, no prose.
"""
import json, os, re, subprocess, time, collections
HERE = os.path.dirname(os.path.abspath(__file__))
API = 'https://reverend-insanity.fandom.com/api.php'
DUMP = os.path.join(HERE, 'wiki-dump.json')

def get(params):
    q = '&'.join(f'{k}={v}' for k, v in params.items())
    for _ in range(4):
        r = subprocess.run(['curl', '-s', f'{API}?{q}'], capture_output=True)   # curl: macOS python lacks SSL roots
        try: return json.loads(r.stdout)
        except Exception: time.sleep(2)
    raise SystemExit('wiki API failed')

if not os.path.exists(DUMP):
    pages, cont = {}, {}
    while True:
        d = get({'action': 'query', 'generator': 'allpages', 'gapnamespace': 0, 'gaplimit': 50, 'gapfilterredir': 'nonredirects',
                 'prop': 'revisions', 'rvprop': 'content', 'rvslots': 'main', 'format': 'json', **cont})
        for p in d.get('query', {}).get('pages', {}).values():
            try: pages[p['title']] = p['revisions'][0]['slots']['main']['*']
            except Exception: pass
        if 'continue' not in d: break
        cont = {k: str(v).replace('|', '%7C') for k, v in d['continue'].items()}
    json.dump(pages, open(DUMP, 'w'))
P = json.load(open(DUMP)); P.pop('Volumes', None)
link = lambda t: re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', t)
clean = lambda s: re.sub(r'\s+', ' ', re.sub(r"\{\{[^}]*\}\}|\[.*?\]|<[^>]*>|'''?", '', s)).strip(' *;,.')
KIND = {'gu': 'gu', 'killer': 'move', 'location': 'place', 'world': 'place', 'calamities': 'calamity', 'plants': 'plant', 'races': 'race'}
C = collections.defaultdict(dict)
for title, txt in P.items():
    if '/' in title: continue
    t = link(txt)
    box = re.search(r'\{\{\s*Infobox[ _]?(\w*)', txt)
    kind = KIND.get((box.group(1) if box else '').lower(), '')
    if re.search(r'\bGu\b$', title): kind = 'gu'
    m = re.search(r'\|\s*(first|introduced|1st_appear|first_appearance|debut)\s*=\s*([^\n|]*)', txt)
    if m and (n := re.search(r'(\d{1,4})', m.group(2))) and 1 <= int(n.group(1)) <= 2334:
        C[int(n.group(1))].setdefault('f', []).append([title, kind, 1 if 'mention' in m.group(2).lower() else 0])
    m = re.search(r'\|\s*novel_death\s*=\s*([^\n|]*)', t)
    if m and 'reset' not in m.group(1).lower() and (mm := re.search(r'(?:[Cc]h(?:apter)?\.?\s*|\[ch)(\d{1,4})', m.group(1))):
        k = re.search(r'\|\s*killed[ _]by\s*=\s*([^\n|]*)', t)
        by = clean(k.group(1)).split('(')[0].strip() if k else ''
        C[int(mm.group(1))].setdefault('d', []).append([title, by if len(by) <= 40 else ''])
    for mv in re.finditer(r'\*\s*([^*\n|()]{3,60}?)\s*\((?:[Cc]hapter|ch\.?)\s*(\d{1,4})\)', t):
        if 'killer' in t[max(0, mv.start() - 400):mv.start()].lower() and 1 <= int(mv.group(2)) <= 2334:
            name = clean(mv.group(1))
            lst = C[int(mv.group(2))].setdefault('m', [])
            if name and len(name) < 50 and name not in [x[0] for x in lst]: lst.append([name, title])
for n in C:
    for k in C[n]: C[n][k] = C[n][k][:8]
out = ('// Codex: per-chapter facts from the Reverend Insanity fandom wiki infoboxes (names only, no prose copied).\n'
       '// f = first appearances [name, kind (gu|move|place|calamity|plant|race|""), mentionOnly], d = deaths [who, killedBy], m = killer moves first named [move, page].\n'
       '// Regenerate with reverend-insanity/tools/build_codex.py (see PROGRESS.md).\n'
       'window.RI_CODEX = ' + json.dumps({str(k): C[k] for k in sorted(C)}, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(os.path.join(HERE, '..', 'data', 'codex.js'), 'w').write(out)
print(len(C), 'chapters')
