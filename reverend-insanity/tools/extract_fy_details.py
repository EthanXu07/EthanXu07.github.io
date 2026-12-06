"""Pull the chapter-tagged description rows out of the wiki dump's Fang Yuan tables, as raw material for notes.

    python3 reverend-insanity/tools/extract_fy_details.py   # needs tools/wiki-dump.json

Writes tools/fy-details.json ({chapter: [{k: gu|fight|move|inherit, h: row header, t: wiki text}]}). That file is wiki
prose (CC BY-SA) and is git-ignored. Use it only as a fact source: data/notes.js entries are rewritten in my own words.
"""
import json, os, re, collections
HERE = os.path.dirname(os.path.abspath(__file__))
__file__ = os.path.join(HERE, 'build_fy.py')
exec(open(__file__).read().split('# cultivation')[0])   # reuse P, link, strip, cells, chs
out = collections.defaultdict(list)
def add(n, kind, head, txt):
    if txt and len(txt) >= 40: out[n].append({'k': kind, 'h': head, 't': txt})
gu_cols = lambda c: (c[3], '', c[4:]) if re.fullmatch(r'\s*\d{1,4}(\s*[-~–,&]\s*\d{1,4})*\s*(\(.*\))?\s*', c[3] or '') else (c[4], c[3], c[5:])   # see build_fy.py
for r in P['Fang Yuan/Gu'].split('\n|-'):
    c = cells(r)
    if len(c) < 5 or not c[0].isdigit(): continue
    ch, path, rest = gu_cols(c + [''])
    if (n := chs(ch)) and rest: add(n[0], 'gu', ' · '.join([c[1], c[2], path]), max(rest, key=len))
for r in P['Fang Yuan/Fights'].split('\n|-'):
    c = cells(r)
    if len(c) >= 6 and '===' not in r and c[0] and len(c[0]) < 120 and (n := chs(c[4])): add(n[0], 'fight', ' · '.join(c[0:4]), max(c[5:], key=len))
for r in P['Fang Yuan/Techniques'].split('\n|-'):
    c = cells(r)
    if len(c) >= 5 and (m := re.match(r'(\d{1,4})', c[0])) and 1 <= int(m.group(1)) <= 2334: add(int(m.group(1)), 'move', ' · '.join(c[1:4]), max(c[4:], key=len))
heir = place = ''
for r in P['Fang Yuan/Inheritances'].split('\n|-'):
    raw = [x for x in re.split(r'\n\s*\|(?!\|)', '\n' + r) if x.strip()]
    firsts = [x for x in raw if 'rowspan' in x or (re.match(r'\s*\[\[', x) and '*' not in x)]
    links = [link(re.sub(r'.*\|', '', x) if 'rowspan' in x else x).strip(" '*") for x in firsts]
    if len(links) >= 2: heir, place = links[0], links[1]
    elif len(links) == 1 and len(raw) >= 3: heir = links[0]
    items = [i for i in (strip(i) for i in re.findall(r'^\s*\*\s*(.+)$', r, re.M)) if i]
    nums = [int(x) for x in re.findall(r'(?m)^\s*\*?\s*(\d{1,4})\s*(?:<sup>.*)?$', r)]
    if items and nums and 1 <= nums[0] <= 2334: out[nums[0]].append({'k': 'inherit', 'h': f'{heir} · {place}', 't': '; '.join(items)[:300]})
json.dump({n: out[n] for n in sorted(out)}, open(os.path.join(HERE, 'fy-details.json'), 'w'), ensure_ascii=False, indent=0)
print(len(out), 'chapters')
