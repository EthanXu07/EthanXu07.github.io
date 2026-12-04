"""Rebuild data/people.js (characters + per-chapter links) from the wiki dump and the site's own data.

    python3 reverend-insanity/tools/build_codex.py     # first, creates tools/wiki-dump.json if missing
    python3 reverend-insanity/tools/build_people.py

People come from wiki pages with a character infobox (name, Chinese name, affiliation, cultivation, region).
A person is linked to a chapter when their name (or a short form: clan prefix dropped, " Immortal Venerable"
etc. dropped) appears in that chapter's title, key moment, hand-written beats, codex, or a wiki sentence citing
it. Arc casts are curated by hand in data/story.js (arcs[].cast); tools/arc_cast_reference.py keeps the list.
"""
import json, os, re, subprocess, collections
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
P = json.load(open(os.path.join(HERE, 'wiki-dump.json'))); P.pop('Volumes', None)
link = lambda t: re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', t)
def field(t, k):
    m = re.search(r'\|\s*' + k + r'\s*=\s*([^\n]*)', t)
    if not m: return ''
    v = link(m.group(1)); v = re.sub(r'<br\s*/?>', ';', v); v = re.sub(r"<[^>]+>|\{\{[^}]*\}\}|'''?", '', v)
    v = v.split('|')[0]; v = re.sub(r'\s*=\s*.*$', '', v)
    return re.sub(r'\s+', ' ', v).strip(' *;,-')
people = {}
for title, txt in P.items():
    if '/' in title or not re.search(r'\{\{\s*Infobox[ _]?Character', txt): continue
    if not re.search(r'\|\s*(gender|cultivation|occupations|affiliations)\s*=\s*\S', txt): continue
    zh = ''.join(re.findall(r'[一-鿿]', field(txt, 'title1')))[:6]
    row = [zh, field(txt, 'affiliations').split(';')[0].split('(')[0].strip()[:40], field(txt, 'cultivation').split(';')[0].split('(')[0].strip()[:30], field(txt, 'region').split(';')[0].strip()[:30]]
    if any(row[1:]) or field(txt, 'gender'): people[title] = row
people.update({'Fang Yuan': ['方源', 'Gu Yue Clan, later demonic path', 'Rank 9 · Heaven Refining Demon Venerable', 'Southern Border'],
               'Chu Ying': ['', '', '', ''], 'Li Xiao Bai': ['李小白', '', '', ''], 'Wu Shuai': ['吴帅', '', '', '']})
# Fang Yuan's split souls (wiki: Fang Yuan/Split Souls) are listed as his clones, whatever their own pages say
for nm, path in [('He Chun Qiu', 'time path'), ('Meng Qiu Zhen', 'dream path'), ('Wu Shuai', 'enslavement path, dragonman'), ('Zhan Bu Du', 'transformation path'),
                 ('Li Xiao Bai', 'information path'), ('Fang Di Chang', 'wisdom path'), ('Qi Sea Ancestor', 'qi path; also an alias of Fang Yuan')]:
    row = people.get(nm, ['', '', '', ''])
    people[nm] = [row[0], 'Fang Yuan’s split soul', path, row[3]]
D = json.loads(subprocess.run(['node', '-e', """global.window={};for(const f of ['titles','story','marks','codex'])require('%s/data/'+f+'.js');console.log(JSON.stringify({T:window.RI_TITLES,M:window.RI_MARKS,B:Object.fromEntries(Object.entries(window.RI_STORY.beats).map(([k,v])=>[k,v.beats.join(' ')])),C:window.RI_CODEX,cast:window.RI_STORY.arcs.flatMap(a=>a.cast||[])}))""" % ROOT], capture_output=True, text=True).stdout)
# wiki sentences citing chapters
CH = re.compile(r'(?:\{\{CC\|1\s*=\s*(\d+)\}\}|[Cc]hapter\s*#?\s*(\d{1,4})|\b[Cc]h\.?\s*(\d{1,4}))')
cites = collections.defaultdict(list)
for title, txt in P.items():
    for para in re.sub(r'\{\{\s*Infobox.*?\n\}\}', '', txt, flags=re.S).split('\n'):
        if len(para) < 40 or para.lstrip().startswith('|'): continue
        for m in CH.finditer(para):
            n = int(next(g for g in m.groups() if g))
            if 1 <= n <= 2334: cites[n].append(title + ' ' + link(para[max(0, m.start() - 300):m.end()]))
COMMON = set('purple blue dragon wolf the moon hope fate luck heaven earth sun star time black white red king lord brother sister mother father old young little big lady elder chief'.split())
alias = {}
for name in people:
    alias[name] = name; w = name.split()
    if w[:2] == ['Gu', 'Yue'] and len(w) >= 4: alias[' '.join(w[2:])] = name
    for suf in [' Immortal Venerable', ' Demon Venerable', ' True Monarch', ' Land Spirit']:
        if name.endswith(suf) and (len(name[:-len(suf)].split()) >= 2 or len(name[:-len(suf)]) >= 8): alias[name[:-len(suf)]] = name
alias = {k: v for k, v in alias.items() if k.lower() not in COMMON and len(k) >= 4}
rx = re.compile(r'\b(' + '|'.join(re.escape(k) for k in sorted(alias, key=len, reverse=True)) + r')\b')
who = {}
for n in range(1, 2335):
    cx = D['C'].get(str(n), {})
    srcs = [D['T'][n - 1], D['M'].get(str(n), ''), D['B'].get(str(n), '')] + [x[0] for x in cx.get('f', [])] + [x[0] + ' ' + x[1] for x in cx.get('d', [])] + cites.get(n, [])
    c = collections.Counter(alias[m.group(1)] for s_ in srcs for m in rx.finditer(s_))
    if c: who[n] = [k for k, _ in c.most_common(6)]
names = sorted(set(k for v in who.values() for k in v) | set(D['cast']), key=lambda x: (x != 'Fang Yuan', x))
idx = {k: i for i, k in enumerate(names)}
rows = [[k] + (people.get(k) or ['', '', '', '']) for k in names]
out = ('// People: characters linked to chapters, with facts from the Reverend Insanity fandom wiki infoboxes.\n'
       '// RI_PEOPLE[i] = [name, Chinese name, affiliation, cultivation, region]. RI_WHO[chapter] = indices of people linked to that chapter\n'
       '// (named in its title, key moment, beats, codex or wiki citations), most-linked first. Arc casts live in story.js.\n'
       '// Regenerate with reverend-insanity/tools/build_people.py\n'
       'window.RI_PEOPLE = ' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ';\n'
       'window.RI_WHO = ' + json.dumps({str(k): [idx[x] for x in v] for k, v in who.items()}, separators=(',', ':')) + ';\n')
open(os.path.join(ROOT, 'data', 'people.js'), 'w').write(out)
print(len(rows), 'people,', len(who), 'chapters linked')
