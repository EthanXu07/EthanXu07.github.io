"""Rebuild data/titles.js from the Reverend Insanity fandom wiki "Volumes" page.

    python3 reverend-insanity/tools/fetch_titles.py

Writes reverend-insanity/data/titles.js (2334 titles) and, next to this script, wiki-summaries.json with the
wiki's per-chapter summaries (only ~40 chapters have one: 1-32, 200-201, 342-346). Those summaries are the
fact source for the hand-written beats in data/story.js; the beats themselves must stay in our own words.
"""
import json, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
API = 'https://reverend-insanity.fandom.com/api.php?action=parse&page=Volumes&prop=wikitext&format=json'
# curl, because python.org builds on macOS often lack SSL root certificates
wikitext = json.loads(subprocess.run(['curl', '-s', API], capture_output=True, check=True).stdout)['parse']['wikitext']['*']

rows = []
for vol, sec in enumerate(re.split(r'\n== ', wikitext)[1:], 1):
    for r in re.split(r'\n\|-\s*\n', sec):
        m = re.match(r'\|\s*(?:\{\{CC\|1=\s*)?(\d+)\s*(?:\}\})?\s*\n\|(.*?)(?:\n\|(.*))?$', r.strip(), re.S)
        if m:
            rows.append(dict(n=int(m.group(1)), v=vol, title=m.group(2).strip(), sum=(m.group(3) or '').strip()))
assert [r['n'] for r in rows] == list(range(1, len(rows) + 1)), 'chapter numbers are not contiguous'

FIXES = {'Inner Conflic': 'Inner Conflict', 'Lightning Fores': 'Lightning Forest', 'Predicamen': 'Predicament',
         'Land Spiri': 'Land Spirit', 'Gu Refinemen': 'Gu Refinement', 'Plundering Loo': 'Plundering Loot',
         'Immortal Trave': 'Immortal Travel', '(3/3': '(3/3)'}
def clean(t):
    t = re.sub(r'[​-‏﻿]', '', t)
    t = re.sub(r'<[^>]+>', '', t)
    t = re.sub(r'\s+', ' ', t).strip()
    t = re.sub(r"(\w)['’]S\b", lambda m: m.group(1) + '’s', t).replace("'", '’')
    for a, b in FIXES.items():
        if t.endswith(a): t = t[:-len(a)] + b
    return t

titles = [clean(r['title']) for r in rows]
out = os.path.join(HERE, '..', 'data', 'titles.js')
with open(out, 'w') as f:
    f.write('// Chapter titles 1–2334 (index 0 = chapter 1), from the official English translation via the Reverend Insanity fandom wiki "Volumes" page.\n')
    f.write('// Regenerate with reverend-insanity/tools/fetch_titles.py\n')
    f.write('window.RI_TITLES = ' + json.dumps(titles, ensure_ascii=False, separators=(',', ':')) + ';\n')
summ = {r['n']: re.sub(r'\[\[(?:[^]|]*\|)?([^]]*)\]\]', r'\1', r['sum']) for r in rows if len(r['sum']) > 40}
with open(os.path.join(HERE, 'wiki-summaries.json'), 'w') as f:
    json.dump(summ, f, ensure_ascii=False, indent=1)
print(len(titles), 'titles,', len(summ), 'summaries')
