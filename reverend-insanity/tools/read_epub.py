"""Prepare the owner's copy of the novel for reading: extract, condense, batch. Writes only to OUT (a temp dir).

    python3 -I reverend-insanity/tools/read_epub.py OUT [EPUB]

EPUB defaults to the owner's copy in iCloud Drive/Downloads (the owner paid for the novel on Webnovel; this file is
used only as a reading reference, never published or committed). Writes OUT/txt/NNNN.txt (full text per chapter),
OUT/c/NNNN.txt (condensed to ~950 words: every third of the chapter sampled, paragraphs that name a character or Gu,
narration and event verbs preferred, the last paragraph always kept) and OUT/b/NNNN.txt (10 chapters per batch file).
"""
import sys, os, re, html, glob, zipfile, json
OUT = sys.argv[1]
EPUB = sys.argv[2] if len(sys.argv) > 2 else os.path.expanduser('~/Library/Mobile Documents/com~apple~CloudDocs/Downloads/Reverend_Insanity 2.epub')
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
for d in ('txt', 'c', 'b'): os.makedirs(os.path.join(OUT, d), exist_ok=True)
z = zipfile.ZipFile(EPUB)
for name in z.namelist():
    m = re.search(r'Text/(\d{4})_Chapter_', name)
    if not m: continue
    n = int(m.group(1)); s = z.read(name).decode('utf-8')
    s = re.sub(r'(?s)<head.*?</head>', '', s); s = re.sub(r'</p>|<br\s*/?>', '\n', s)
    lines = [l.strip() for l in html.unescape(re.sub(r'<[^>]+>', '', s)).split('\n') if l.strip()]
    lines = [l for l in lines if not re.match(r'(?i)^(translator|editor|translated by|edited by)\b', l) and 'report chapter' not in l]
    open(os.path.join(OUT, 'txt', f'{n:04d}.txt'), 'w').write('\n'.join(lines))
# names to prefer when condensing
names = []
for f, key in (('people.js', 'RI_PEOPLE'), ('fy.js', 'RI_FY')):
    src = open(os.path.join(ROOT, 'data', f)).read(); i = re.search(r'window\.' + key + r'\s*=\s*', src).end()
    data = json.JSONDecoder().raw_decode(src, i)[0]
    names += [p[0] for p in data] if key == 'RI_PEOPLE' else [g[1] for g in data['gu']]
toks = set()
for nm in names:
    if len(nm) > 3: toks.add(nm)
    for w in nm.split():
        if len(w) > 3 and w[0].isupper() and w not in ('Rank', 'Immortal', 'Clan', 'Path', 'Venerable', 'Demon', 'Sect'): toks.add(w)
pat = re.compile(r'\b(' + '|'.join(sorted(map(re.escape, toks), key=len, reverse=True)) + r')\b')
EV = re.compile(r'\b(killed|died|dead|refined|obtained|attacked|fled|escaped|broke through|advanced|rank|immortal|aperture|inheritance|battle|blood|kill)\b', re.I)
BUDGET = 950
for f in sorted(glob.glob(os.path.join(OUT, 'txt', '*.txt'))):
    n = int(os.path.basename(f)[:4]); paras = open(f).read().split('\n')[1:]
    L = len(paras); parts = [paras[i * L // 3:(i + 1) * L // 3] for i in range(3)]; keep = []
    for pi, part in enumerate(parts):
        sc = [((2 if pat.search(p) else 0) + (1.2 if not p.startswith(('“', '"')) else 0) + (1.5 if EV.search(p) else 0) - (1 if len(p.split()) < 6 else 0), i, p) for i, p in enumerate(part)]
        ch, used = [], 0
        for s, i, p in sorted(sc, key=lambda x: -x[0]):
            w = len(p.split())
            if used + w > BUDGET // 3 and used > BUDGET // 5: continue
            ch.append((i, p)); used += w
            if used >= BUDGET // 3: break
        if pi == 2 and part and all(i != len(part) - 1 for i, _ in ch): ch.append((len(part) - 1, part[-1]))
        keep += [p for i, p in sorted(ch)]
    open(os.path.join(OUT, 'c', f'{n:04d}.txt'), 'w').write('\n'.join(keep))
for s in range(1, 2335, 10):
    with open(os.path.join(OUT, 'b', f'{s:04d}.txt'), 'w') as fh:
        for n in range(s, min(s + 10, 2335)):
            fh.write(f'\n===== CH {n} =====\n' + open(os.path.join(OUT, 'c', f'{n:04d}.txt')).read() + '\n')
print('ok', OUT)
