"""Rebuild data/fy.js (Fang Yuan's progress by chapter) from the wiki dump's Fang Yuan subpages.

    python3 reverend-insanity/tools/build_fy.py      # needs tools/wiki-dump.json (see build_codex.py)

Reads the structured tables only: Fang Yuan/Cultivation (novel chapter links, not manhua), /Gu, /Fights,
/Techniques, /Split Souls. Writes names, ranks, paths, results and chapter numbers; no wiki prose.
"""
import json, os, re, collections
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
P = json.load(open(os.path.join(HERE, 'wiki-dump.json')))
link = lambda s: re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', s)
strip = lambda s: re.sub(r'\s+', ' ', re.sub(r"'''?|<[^>]+>|\{\{[^}]*\}\}|^\s*(?:rowspan|colspan|style|data-sort-type)=\"?[^\"|]*\"?\s*;?\s*\|", '', link(s))).strip(' *;.,')
NOVEL = re.compile(r'\[https?://[^\s\]]*(?:/book/|/novel/)[^\s\]]*\s+(\d{1,4})\]|\{\{CC\|1\s*=\s*(\d+)\}\}')
def cells(row):
    row = re.sub(r'\{\{CC\|1\s*=\s*(\d+)\}\}', r'\1', row); row = re.sub(r'\{\{Spoilers\|([^}]*)\}\}', r'\1', row)
    row = re.sub(r'\[https?://\S+\s+([^\]]*)\]', r'\1', row)
    return [strip(p) for p in re.split(r'\n\s*[|!]|\|\|', '\n' + row) if strip(p)]
def chs(s):
    out = []
    for a, b in re.findall(r'(\d{1,4})\s*(?:[-~–]\s*(\d{1,4}))?', s):
        a = int(a); b = int(b) if b else a
        if 1 <= a <= 2334 and a <= b < a + 40: out.append(a)
    return out

# cultivation: rank headers in <big>, stage cell (Initial..Peak) or calamity bullet list, novel chapter link
cult, rank, section = [], '', ''
for r in P['Fang Yuan/Cultivation'].split('\n|-'):
    h = re.search(r'==\s*(.*?)\s*==', r)
    if h: section = strip(h.group(1))
    m = re.search(r"<big>'''(.*?)'''</big>", r)
    if m and 'Reset' not in m.group(1): rank = re.sub(r'\(.*?\)', '', strip(m.group(1))).strip()
    if 'Cultivation Reset' in r: cult.append([0, 'reset'])
    nums = [int(a or b) for a, b in NOVEL.findall(r)]
    if not nums or not rank or not re.search(r'Realms', section): continue
    cs = [c for c in (strip(x) for x in re.split(r'\n\s*\|', r)) if c]
    stage = next((c for c in cs if c in ('Initial', 'Middle', 'Upper', 'Peak')), '')
    calam = [strip(x) for x in re.findall(r'^\s*\*\s*(.+)$', r, re.M) if strip(x) and strip(x) != 'N/A']
    label = rank + (f' · {stage.lower()} stage' if stage else '') + (f' · passes {", ".join(calam[:3])}' if calam and not stage else '')
    tag = 'second aperture' if 'Second' in section else ''
    cult.append([nums[0], label + (f' ({tag})' if tag else '')])
cult = [c for c in cult if c[0] and c[0] != 1480]   # 1480 is the original body handed to a split soul, not a rank change
seen = set(); cult = [c for c in sorted(cult) if not (tuple(c) in seen or seen.add(tuple(c)))]
cult.append([2211, 'Rank 9 · Venerable'])

gus = []
# When a row's path cell is merged with the row above (rowspan), its cells shift left: the chapter is then c[3].
gu_cols = lambda c: (c[3], '', c[4:]) if re.fullmatch(r'\s*\d{1,4}(\s*[-~–,&]\s*\d{1,4})*\s*(\(.*\))?\s*', c[3] or '') else (c[4], c[3], c[5:])
last_path = ''
for r in P['Fang Yuan/Gu'].split('\n|-'):
    c = cells(r)
    if len(c) < 4 or not c[0].isdigit(): continue
    ch, path, rest = gu_cols(c + [''])
    if path and not re.fullmatch(r'[\d\s?()A-Za-z]*Mortal\)?|N/A', path): last_path = path
    elif not path: path = last_path
    if (n := chs(ch)): gus.append([n[0], c[1][:60], c[2][:10], path[:30]])
fights = []
for r in P['Fang Yuan/Fights'].split('\n|-'):
    c = cells(r)
    if len(c) >= 5 and '===' not in r and c[0] and len(c[0]) < 120 and (n := chs(c[4])):
        fights.append([n[0], c[0][:90], c[1][:20], c[2][:6], c[3].split('.')[0][:70]])
moves = []
for r in P['Fang Yuan/Techniques'].split('\n|-'):
    c = cells(r)
    if len(c) >= 4 and (m := re.match(r'(\d{1,4})', c[0])) and 1 <= int(m.group(1)) <= 2334 and c[1] and len(c[1]) < 60:
        moves.append([int(m.group(1)), c[1], c[2][:20], c[3][:12], (c[4] if len(c) > 4 else '')[:14]])
clones = []
for r in P['Fang Yuan/Split Souls'].split('\n|-'):
    c = cells(r)
    if len(c) >= 4 and (b := re.search(r'(\d{1,4})', c[1])):
        d = re.search(r'(\d{1,4})', c[2]) if 'Path' not in c[2] else None
        path = next((x for x in c[2:5] if 'Path' in x), '')
        clones.append([c[0], int(b.group(1)), int(d.group(1)) if d else 0, path])
out = ("// Fang Yuan's progress, chapter by chapter, from the structured tables on the Reverend Insanity fandom wiki\n"
       '// (Fang Yuan/Cultivation, /Gu, /Fights, /Techniques, /Split Souls). Names, ranks, paths, results and chapter numbers only.\n'
       '// cult [ch, stage] · gu [ch, name, rank, path] · fights [ch, opponent, result, type, opponentStatus] · moves [ch, name, path, status, origin] · clones [name, born, died, path]\n'
       '// Regenerate with reverend-insanity/tools/build_fy.py\n'
       'window.RI_FY = ' + json.dumps({'cult': cult, 'gu': sorted(gus), 'fights': sorted(fights), 'moves': sorted(moves), 'clones': clones}, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(os.path.join(ROOT, 'data', 'fy.js'), 'w').write(out)
print(len(cult), 'cultivation,', len(gus), 'gu,', len(fights), 'fights,', len(moves), 'moves,', len(clones), 'clones')
for c in cult: print('  ', c)
