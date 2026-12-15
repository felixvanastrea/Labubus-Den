"""Médecine dentaire S3 (FMD Casablanca): raw/*.txt (typed from the scans) + keys.txt (from the circled corrections)
+ place.txt (one lecture per question) -> src/sem/fmd2-s3/. Rerun after adding a set."""
import json, re, hashlib, html, os, sys
from collections import defaultdict, Counter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from lectures import MODULES
D = os.path.join(HERE, '../../sem/fmd2-s3/')
os.makedirs(D, exist_ok=True)

# Abi (15 December 2026): the section is for UM6SS dental students; other schools share professors, so their
# exams are kept as their own sets, the school named in every set's label (SCHOOL).
SCHOOL = {'um6ss': 'UM6SS', 'fmdc': 'FMD Hassan II', 'fpmdm': 'FPMDM', 'rev': 'Étudiants', 'fmdr': 'FMD Rabat', 'na': 'École non indiquée'}
SETS = {   # key: (épreuve as printed on the paper, type, year, school, when)
 'um6-2022-01': ('Matériaux de restauration et de réplique', 'Finals', '2022', 'um6ss', 'Examen janvier 2022'),
 'um6-cc': ('Matériaux de restauration et de réplique', 'Midterms', '', 'um6ss', 'Contrôle continu'),
 'eco-um6-2018': ('Écosystème oral', 'Finals', '2018', 'um6ss', 'Examen janvier 2018'),
 'he-um6-2018': ('Histologie / embryologie dentaire et parodonte', 'Finals', '2018', 'um6ss', 'Examen final 2017–2018'),
 'hcc-um6-2018': ('Histologie / embryologie dentaire', 'Midterms', '2018', 'um6ss', '1er contrôle continu 2017–2018 (Pr Rhrich-Haddout)'),
 'cd-um6-cc2018': ('Croissance et développement', 'Midterms', '2018', 'um6ss', 'Contrôle continu 2017–2018'),
 'atc-um6-2018': ('Anatomie tête et cou', 'Finals', '2018', 'um6ss', 'Examen final 2017–2018'),
 'he-um6-2023': ('Histologie-embryologie dentaire', 'Finals', '2023', 'um6ss', 'Examen décembre 2023'),
 'ph-um6': ('Physiologie oro-faciale', 'Finals', '', 'um6ss', 'Examen en ligne'),
 'pt-um6-2018': ('Pathologie dentaire', 'Finals', '2019', 'um6ss', 'Examen final 2018–2019'),
 'rx-um6-cc2025': ('Imagerie', 'Midterms', '2025', 'um6ss', 'Contrôle continu 2025'),
 'mrr-2025-01': ('Matériaux de restauration et de réplique', 'Finals', '2025', 'fmdc', 'Examen janvier 2025'),
 'mrr-2025-ratt': ('Matériaux de restauration et de réplique', 'Second session', '2025', 'fmdc', 'Rattrapage 2025'),
 'cc-fpmdm-2025-mrr': ('Matériaux de restauration et de réplique', 'Midterms', '2025', 'fpmdm', 'Contrôle continu 2025'),
 'cc-fpmdm-2025-pc': ('Prothèse conjointe', 'Midterms', '2025', 'fpmdm', 'Contrôle continu 2025'),
 'mrr-2022-01': ('Matériaux de restauration et de réplique', 'Finals', '2022', 'fmdc', 'Examen janvier 2022'),
 'mrr-2022-06': ('Matériaux de restauration et de réplique', 'Second session', '2022', 'fmdc', 'Session de juin 2022'),
 'pf-blanc-benfaida': ('PFURT', 'Mock', '', 'fmdc', 'Examen blanc (Pr Benfaida)'),
 'mrr-2024-06': ('Matériaux de restauration et de réplique', 'Second session', '2024', 'fmdc', 'Rattrapage juin 2024'),
 'mrr-2024-01': ('Matériaux de restauration et de réplique', 'Finals', '2024', 'fmdc', 'Examen janvier 2024'),
 'pt-karami-corr': ('Pathologie dentaire', 'Collected', '', 'rev', 'QCM du Pr Karami'),
 'pt-karami-ex': ('Pathologie dentaire', 'Collected', '', 'rev', 'Exemples de QCM du Pr Karami'),
 'rev-occ2a': ("Initiation à l'occlusodontie", 'Collected', '', 'rev', 'QCM de révision OCC 2A'),
 'rev-occ40': ("Occlusodontie et appareil manducateur", 'Collected', '', 'rev', 'QCM de révision'),
 'rev-am41': ('Appareil manducateur', 'Collected', '', 'rev', 'QCM de révision'),
 'rev-chafii-gemeni': ('PFURT (Pr Chafii)', 'Collected', '', 'rev', 'QCM de révision'),
 'rev-chafii-walid': ('PFURT (Pr Chafii)', 'Collected', '', 'rev', 'QCM de révision (Walid)'),
 'or-2025-01': ('Odontologie restauratrice', 'Finals', '2025', 'fmdc', 'Examen janvier 2025'),
 'eco-2024-01': ('Écosystème oral', 'Finals', '2024', 'fmdc', 'Examen janvier 2024'),
 'eco-2026-01': ('Écosystème oral', 'Finals', '2026', 'fmdc', 'Examen janvier 2026'),
 'eco-2023-01': ('Écosystème oral', 'Finals', '2023', 'fmdc', 'Examen janvier 2023'),
 'eco-2022-01': ('Écosystème oral', 'Finals', '2022', 'fmdc', 'Examen janvier 2022'),
 'or-2026-01': ('Odontologie restauratrice et biomatériaux', 'Finals', '2026', 'fmdc', 'Examen janvier 2026'),
 'pf-2026-01': ('PFURT', 'Finals', '2026', 'fmdc', 'Examen janvier 2026'),
 'he-2025-01': ('Histologie-embryologie dentaire et parodontale', 'Finals', '2025', 'fmdc', 'Examen janvier 2025'),
 'ph-2026-01': ('Physiologie oro-faciale', 'Finals', '2026', 'fmdc', 'Examen janvier 2026'),
 'oc-2026-01': ("Initiation à l'occlusodontie", 'Finals', '2026', 'fmdc', 'Examen janvier 2026'),
 'pt-2026-01': ('Pathologie des tissus durs de la dent', 'Finals', '2026', 'fmdc', 'Examen janvier 2026'),
 'rx-2021-05': ('Incidences radiologiques intra-orales', 'Finals', '2021', 'fmdc', 'Examen mai 2021'),
 'hd-embryo': ('Histologie-embryologie dentaire et parodontale', 'Collected', '', 'rev', 'QCM du Pr Rhrich-Haddout, 1re partie (embryologie)'),
 'hd-histo': ('Histologie-embryologie dentaire et parodontale', 'Collected', '', 'rev', 'QCM du Pr Rhrich-Haddout, 2e partie (histologie)'),
 'ph-saliv': ('Physiologie oro-faciale', 'Collected', '', 'rev', 'QCM de révision sur la salivation'),
 'ph-gust': ('Physiologie oro-faciale', 'Collected', '', 'rev', 'QCM de révision sur la gustation'),
 'ph-um6-cc': ('Physiologie oro-faciale', 'Midterms', '', 'um6ss', 'Contrôle continu (année antérieure)'),
 'ph-um6-blanc': ('Physiologie oro-faciale', 'Mock', '', 'um6ss', 'Partiel blanc (année antérieure)'),
 'ph-rabat-2024': ('Physiologie oro-faciale', 'Finals', '2024', 'fmdr', 'Examen 2023-2024, 1re session'),
 'pt-elmerini-karami': ('Pathologie dentaire', 'Finals', '', 'fmdc', 'Examen (année non indiquée)'),
 'he-um6-cc2024': ('Histologie-embryologie dentaire', 'Midterms', '2024', 'um6ss', 'Contrôle continu 2024'),
 'he-um6-blanc2023': ('Histologie-embryologie dentaire', 'Mock', '2023', 'um6ss', 'Partiel blanc 2023'),
 'he-2020': ('Histologie-embryologie dentaire', 'Finals', '2020', 'fmdc', 'Examen 2020'),
 'he-um6-2019': ('Histologie-embryologie dentaire', 'Finals', '2019', 'um6ss', 'Examen 2018-2019'),
 'he-cc2019': ('Histologie-embryologie dentaire', 'Midterms', '2019', 'na', 'Contrôle continu 2018-2019 (Pr Rhrich-Haddout)'),
 'am-um6-blanc': ('Appareil manducateur', 'Mock', '', 'um6ss', 'Partiel blanc'),
 'zak-gust': ('Physiologie oro-faciale', 'Collected', '', 'rev', 'QCM de révision « Zak » sur la gustation'),
 'zak-cine': ('Physiologie oro-faciale', 'Collected', '', 'rev', 'QCM de révision « Zak » sur la cinématique mandibulaire'),
 'zak-saliv': ('Physiologie oro-faciale', 'Collected', '', 'rev', 'QCM de révision « Zak » sur la salivation'),
 'zak-mast': ('Physiologie oro-faciale', 'Collected', '', 'rev', 'QCM de révision « Zak » sur la mastication'),
 'ph-2025-01': ('Physiologie oro-faciale', 'Finals', '2025', 'fmdc', 'Examen 2024-2025'),
 'pt-2025-01': ('Pathologie dentaire', 'Finals', '2025', 'fmdc', 'Examen janvier 2025'),
 'pt-2025-06': ('Pathologie dentaire', 'Second session', '2025', 'fmdc', 'Rattrapage juin 2025'),
}
OFFICIAL = {'um6-cc'}   # keys from the school's own platform
SRC_NOTE = {   # where the key came from, shown as the question's note
 'corr': 'Réponse tirée d’une correction d’étudiants.',
 'claude': 'Réponse de Claude.',
}

def h(*a):
    return hashlib.sha1('|'.join(map(str, a)).encode()).hexdigest()[:10]
def slugify(t):
    import unicodedata
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')
def esc(t):
    return html.escape(t.strip(), quote=False)

def read_raw(k):
    qs, cur = [], None
    for line in open(os.path.join(HERE, 'raw', k + '.txt'), encoding='utf8'):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('#'):
            continue
        m = re.match(r'^(\d+) (.+)$', line)
        if m:
            cur = {'n': int(m.group(1)), 's': m.group(2), 'o': []}; qs.append(cur); continue
        m = re.match(r'^([A-E]) (.+)$', line)
        assert m and cur, (k, line)
        assert 'ABCDE'.index(m.group(1)) == len(cur['o']), (k, cur['n'], line)
        cur['o'].append(m.group(2))
    return qs

KEYS, FLAGS = {}, {}
for line in open(os.path.join(HERE, 'keys.txt'), encoding='utf8'):
    line = line.split('#', 1)
    body, note = line[0].split(), (line[1].strip() if len(line) > 1 else '')
    if len(body) < 3:
        continue
    k, n, key = body[0], int(body[1]), body[2]
    KEYS[(k, n)] = key
    if '?' in key:
        FLAGS[(k, n)] = note
# answers Claude gives where the copy has none (key '?') or after checking a flagged one: claude.txt "set n KEY why"
CLAUDE = {}
if os.path.exists(os.path.join(HERE, 'claude.txt')):
    for line in open(os.path.join(HERE, 'claude.txt'), encoding='utf8'):
        p = line.split(None, 3)
        if len(p) >= 3 and not line.startswith('#'):
            CLAUDE[(p[0], int(p[1]))] = p[2]

PLACE = {}
for line in open(os.path.join(HERE, 'place.txt'), encoding='utf8'):
    p = line.split()
    if len(p) == 3 and not line.startswith('#'):
        a, b = map(int, p[1].split('-'))
        for n in range(a, b + 1):
            PLACE[(p[0], n)] = p[2]

PFX = {m: pfx for m, _, pfx, _ in MODULES}
sources, questions, short, answers = [], [], {}, {}
nxt = Counter()
pending = []
LECMOD = {lid: m for m, _, _, lecs in MODULES for lid, *_ in lecs}
PROFS = {lid: prof for _, _, _, lecs in MODULES for lid, _, prof, _ in lecs}
srcs = {}
for k, (paper, typ, year, school, when, *rest) in SETS.items():
    if not os.path.exists(os.path.join(HERE, 'raw', k + '.txt')):
        continue
    qs = read_raw(k)
    mods_here = []
    for q in qs:
        assert (k, q['n']) in PLACE, ('no lecture for', k, q['n'])
        m = LECMOD[PLACE[(k, q['n'])]]
        if m not in mods_here:
            mods_here.append(m)
    for q in qs:
        lid = PLACE[(k, q['n'])]
        mod = LECMOD[lid]
        part = ''
        if len(mods_here) > 1:   # an old paper whose parts now belong to two épreuves: name the part by its professor
            profs = sorted({PROFS[PLACE[(k, x['n'])]] for x in qs if LECMOD[PLACE[(k, x['n'])]] == mod} - {'', 'APP'})
            part = f" (partie {', '.join(profs)})" if profs else ''
        label = f'{when} · {SCHOOL[school]} · {paper}{part}'
        sid_src = 'fmd-' + slugify(k + '-' + mod)
        if sid_src not in srcs:
            srcs[sid_src] = {'id': sid_src, 'topic': mod, 'type': typ, 'year': year, 'label': label, 'school': school,
                             'added': rest[0] if rest else '2026-12-15'}
            sources.append(srcs[sid_src])
        qid = h('fmd', k, q['n'], q['s'])
        e = {'id': qid, 'n': q['n'], 'topic': mod, 'source': sid_src, 'stem': esc(q['s']),
             'options': [esc(o) for o in q['o']], 'answer': [], 'key': 'none', 'c': [lid]}
        p = PFX[mod]; nxt[p] += 1; sid = f'{p}{nxt[p]}'; short[sid] = qid
        raw = KEYS.get((k, q['n']), '?')
        if (k, q['n']) in CLAUDE:
            key, by = CLAUDE[(k, q['n'])], 'claude'
        elif raw.replace('?', ''):
            key, by = raw.replace('?', ''), 'corr'
        else:
            key, by = '', 'none'
            pending.append(f'{k} {q["n"]}')
        if key:
            e['answer'] = ['ABCDE'.index(c) for c in key]
            assert max(e['answer']) < len(q['o']), (k, q['n'])
            e['key'] = ('official' if k in OFFICIAL else 'proposed') if by == 'corr' else 'claude'
            if by == 'claude':
                e['qNotes'] = [{'by': 'claude', 'anchor': None, 'html': '<p>' + SRC_NOTE[by] + '</p>'}]
        answers[sid] = {'key': key, 'by': by, 'set': k, 'n': q['n'], **({'flag': FLAGS[(k, q['n'])]} if (k, q['n']) in FLAGS else {})}
        questions.append(e)
assert len({q['id'] for q in questions}) == len(questions), 'id clash'

# repeated questions: same module, near-same stem and propositions, never when a meaning word differs
def words(t):
    return set(re.findall(r'\w+', t.lower()))
def ssim(a, b):
    x, y = words(a['stem']), words(b['stem']); return len(x & y) / max(1, len(x | y))
def osim(a, b):
    x = set().union(*map(words, a['options'])); y = set().union(*map(words, b['options'])); return len(x & y) / max(1, len(x | y))
MEANING = set('ne pas sauf seulement aigu aiguë chronique gauche droite antérieur antérieure postérieur postérieure supérieur inférieur interne externe primaire secondaire inconvénients avantages indications contre'.split())
parent = {q['id']: q['id'] for q in questions}
def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]; x = parent[x]
    return x
by_mod = defaultdict(list)
for q in questions:
    by_mod[q['topic']].append(q)
for m, qs in by_mod.items():
    for i, a in enumerate(qs):
        for b in qs[i + 1:]:
            if a['source'] == b['source']:
                continue
            dw = words(a['stem']) ^ words(b['stem'])
            if dw & MEANING or any(w.isdigit() for w in dw):
                continue
            st = ssim(a, b)
            if st >= .5 and osim(a, b) >= .6 or st >= .85 and osim(a, b) >= .4:
                parent[find(a['id'])] = find(b['id'])
groups = defaultdict(list)
order = {q['id']: i for i, q in enumerate(questions)}
for q in questions:
    groups[find(q['id'])].append(q['id'])
Qi = {q['id']: q for q in questions}
reps, dup = [], {}
norm = lambda t: ' '.join(re.findall(r'\w+', t.lower()))
for g in groups.values():
    if len(g) < 2:
        continue
    g.sort(key=order.get)
    nsets = len({Qi[x]['source'] for x in g})
    if nsets < 2:
        continue
    reps.append({'q': g, 's': nsets, 'v': len(g)})
    seen = {}
    for x in g:
        kk = norm(Qi[x]['stem']) + '||' + '|'.join(sorted(norm(o) for o in Qi[x]['options']))
        if kk in seen:
            dup[x] = seen[kk]
        else:
            seen[kk] = x

mods = {m: [{'id': lid, 'name': t, 'p': part, 'take': [lid], 'lectures': [{'t': t + (f' ({prof})' if prof else '')}]}
            for lid, t, prof, part in lecs] for m, _, _, lecs in MODULES}
LEC = {'note': 'Médecine dentaire S3 (FMD Casablanca, programme de la nouvelle réforme), cours dans l’ordre du dossier dentaire de Abi. '
               'Une question va au cours de son étiquette (concepts.json : une étiquette par cours), placée à la main (place.txt).',
       'allowEmpty': True, 'modules': mods, 'q': {}, 'unasked': {}}
STOP = set('le la les de des du d l et en au aux un une pour par sur à introduction'.split())
concepts = []
for m, ds in mods.items():
    for d in ds:
        nm = d['name']
        parts = [x.strip() for x in re.split(r"[:,;()’']| et ", nm.lower()) if len(x.strip()) > 3 and x.strip() not in STOP]
        concepts.append({'id': d['id'], 'm': m, 'n': nm, 's': list(dict.fromkeys([nm.lower()] + parts)), 'ab': [], 'rx': ''})

bank = {'types': ['Midterms', 'Finals', 'Second session', 'Mock', 'Collected'],
        'topics': [{'id': m, 'name': n} for m, n, _, _ in MODULES],
        'sources': sources, 'cases': [], 'questions': questions}
def dump(name, obj):
    json.dump(obj, open(D + name, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
dump('bank.json', bank); dump('shortids.json', short); dump('repeats.json', {'repeats': reps, 'dup': dup})
dump('concepts.json', concepts); dump('lectures.json', LEC); dump('answers.json', answers)
for name, empty in (('explanations.json', {'lectures': {}, 'questions': {}}), ('corrections.json', {'fixes': []}),
                    ('checked.json', {'questions': {}}), ('updates.json', []),
                    ('quests.json', {'current': [], 'quests': []})):
    if not os.path.exists(D + name):
        dump(name, empty)
print('questions', len(questions), dict(Counter(q['topic'] for q in questions)), '| sources', len(sources))
print('keys:', dict(Counter(a['by'] for a in answers.values())), '| flagged', len(FLAGS), '| no key yet', len(pending), pending)
print('repeats', len(reps), '| copies', len(dup))
print('per lecture', sorted(Counter(q['c'][0] for q in questions).items()))
