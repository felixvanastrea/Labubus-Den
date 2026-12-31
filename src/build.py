"""Build the site: question bank + topic tags + repeated-question clusters, injected into template.html.

    python3 src/build.py          (from anywhere: builds every semester in semesters.json, one after the other)

One page per semester (Abi, 21 November 2026: each semester kept apart, loaded only when picked). Each has its own
data folder ("dir" in semesters.json: bank.json, lectures.json, quests.json...) and address ("path").

Writes
    index.html             EFM3 S5, the site GitHub Pages serves (a full HTML page, at the repo root next to img/)
    efm1-s1/index.html     and the other semesters, each in its folder, with its own version.json
    src/out/artifact.html  EFM3 S5 without the <html>/<head>/<body> wrapper, for the claude.ai artifact
"""
import json
import os
import re
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
os.chdir(HERE)                      # data files and modules sit next to this script
sys.path.insert(0, HERE)

# every semester, one build each (a fresh interpreter, since the build runs top to bottom on one bank)
SEMS = json.load(open('semesters.json', encoding='utf8'))
if not os.environ.get('DEN_SEM'):
    import subprocess
    for _s in SEMS:
        print(f"===== {_s['name']} =====", flush=True)
        subprocess.run([sys.executable, os.path.abspath(__file__)], env={**os.environ, 'DEN_SEM': _s['id']}, check=True)
    sys.exit(0)
SEM = next(s for s in SEMS if s['id'] == os.environ['DEN_SEM'])
MAIN = SEM is SEMS[0]                 # EFM3 S5: the Den's main address, its concepts, artifact, icon and manifest
DATA = SEM['dir']


def data(name):
    return os.path.join(DATA, name)


def live(s):                          # a semester shows in the switch once it has questions
    return s is SEMS[0] or bool(json.load(open(os.path.join(s['dir'], 'bank.json'), encoding='utf8'))['questions'])


from concepts import CONCEPTS, ASPECT_NAMES, tag  # noqa: E402
import constellations  # noqa: E402
from search_extra import SYN as EXTRA_SYN, ABBR as EXTRA_ABBR  # noqa: E402  (search-only aliases)

SITE_URL = 'https://felixvanastrea.github.io/Labubus-Den/' + SEM['path']
TITLE = 'Labubu’s Den'
DESC = (f"Past {SEM['year']} exam questions (midterms, mocks, finals and second sessions), sorted by module and by exam, "
        'with answers, explanations and a topic search.')

bank = json.load(open(data('bank.json'), encoding='utf8'))
shortids = json.load(open(data('shortids.json'), encoding='utf8'))
Q = {q['id']: q for q in bank['questions']}
rev_sid = {v: k for k, v in shortids.items()}
for sid, qid in shortids.items():
    Q[qid]['sid'] = sid             # shown in mistake reports, so a report names the question

# Mistakes in the docs that Abi confirmed (corrections.json). Applied before tagging, so search and quests use
# the fixed text. "from" must still match the bank; "also" sets other fields. Nothing is shown about the fix.
LETTERS = 'ABCDE'
for f in json.load(open(data('corrections.json'), encoding='utf8'))['fixes']:
    q, field = Q[shortids[f['q']]], f['field']
    if field == 'stem':
        old, put = q['stem'], lambda v: q.__setitem__('stem', v)
    elif field.startswith('option '):
        i = LETTERS.index(field[-1])
        old, put = q['options'][i], lambda v, i=i: q['options'].__setitem__(i, v)
    elif field == 'answer':
        old = ''.join(LETTERS[i] for i in q['answer'])
        put = lambda v: q.__setitem__('answer', [LETTERS.index(c) for c in v])
    else:
        raise ValueError(f"correction {f['q']}: unknown field {field!r}")
    assert old == f['from'], f"correction {f['q']} {field}: the bank says {old!r}, not {f['from']!r}"
    put(f['to'])
    q.update(f.get('also', {}))
    assert all(0 <= i < len(q['options']) for i in q['answer']), f"correction {f['q']}: answer outside the options"

# Answers checked against the lectures (checked.json): the "Checked against lecture" label, only when the key is
# still the one the check confirmed. The per-option evidence stays in the file for us; nothing else is shown.
# A Claude-suggested answer that was checked drops Claude's reasoning note, which argued for the old key.
for s, c in json.load(open(data('checked.json'), encoding='utf8'))['questions'].items():
    q = Q[shortids[s]]
    if not c['label']:
        continue
    if ''.join(LETTERS[i] for i in q['answer']) != c['key']:
        print(f"checked.json {s}: the key is {''.join(LETTERS[i] for i in q['answer'])}, not {c['key']}: no label")
        continue
    if q.get('key') == 'claude':
        q['qNotes'] = [n for n in q.get('qNotes', []) if n.get('by') != 'claude']
    q['key'] = 'checked'

# Follow-up questions in the dermatology professor set that say "this case" / "your diagnosis" without the case:
# show the vignette they follow as an open case box.
FOLLOW_UPS = {
    'S138': 'S137', 'S174': 'S173', 'S186': 'S185', 'S189': 'S187', 'S192': 'S191', 'S193': 'S191',
    'S199': 'S198', 'S207': 'S206', 'S209': 'S208', 'S211': 'S210', 'S224': 'S223', 'S226': 'S225',
    'S232': 'S231', 'S234': 'S233', 'S236': 'S235',
}
case_ids = {c['id'] for c in bank['cases']}
for f, v in (FOLLOW_UPS.items() if MAIN else ()):
    fq, vq = Q[shortids[f]], Q[shortids[v]]
    assert not fq.get('case') and fq['source'] == vq['source'], f
    cid = 'fu-' + vq['id']
    if cid not in case_ids:
        bank['cases'].append({'id': cid, 'html': vq['stem']})
        case_ids.add(cid)
    fq['case'] = cid
    fq['caseOpen'] = True

tags = tag(bank, shortids) if MAIN else {}
# other semesters bring their own tag dictionary (concepts.json, made with their questions) and the tags in bank.json
SEM_CONCEPTS = json.load(open(data('concepts.json'), encoding='utf8')) if not MAIN and os.path.exists(data('concepts.json')) else []
rep = json.load(open(data('repeats.json'), encoding='utf8'))
order = {q['id']: i for i, q in enumerate(bank['questions'])}
cluster_of = {qid: i for i, r in enumerate(rep['repeats']) for qid in r['q']}
for q in bank['questions']:
    q.pop('_stem', None)
    q.pop('_pi', None)
    q['c'] = tags[q['id']]['c'] if MAIN else q.get('c', [])   # S5's from concepts.py; others' from their bank.json
    q['a'] = tags[q['id']]['a'] if MAIN else ''
# word-for-word copies (same stem, same options) inside one repeated question are practised once
for d, keep in rep['dup'].items():
    if cluster_of.get(d) == cluster_of.get(keep):
        Q[d]['dupOf'] = keep
# rank: number of different sets, then number of distinct versions
repeats = []
for r in rep['repeats']:
    repeats.append(dict(r, v=sum(1 for qid in r['q'] if not Q[qid].get('dupOf'))))
repeats.sort(key=lambda r: (-r['s'], -r['v'], order[r['q'][0]]))
for i, r in enumerate(repeats):
    for qid in r['q']:
        Q[qid]['rep'] = i
bank['repeats'] = repeats
# constellations (constellations.py): copies of a repeated question with the same propositions and the same key.
# Only the quest groups them, as one question (the lead, listed first) whose copies can be done one by one.
cst, cst_conflicts = constellations.find(bank, [r['q'] for r in rep['repeats']])
for x, y, _ in cst_conflicts:
    print('  key conflict between copies, left ungrouped (show Abi):', rev_sid[x], rev_sid[y])
for i, ids in enumerate(cst):
    for qid in ids:
        Q[qid]['cst'] = i
bank['cst'] = cst
# the copies of a question that are really the same question (same options, one apart at most): only these make "Also in"
# and "Asked N times" on a card. The rest of its cluster is the same topic asked another way, and is never named there.
case_html = {c['id']: c['html'] for c in bank['cases']}
for r in rep['repeats']:
    for x in r['q']:
        same = [y for y in r['q'] if y != x and (('cst' in Q[x] and Q[x].get('cst') == Q[y].get('cst'))
                or Q[x].get('dupOf') == y or Q[y].get('dupOf') == x or constellations.same_question(Q[x], Q[y], case_html))]
        if same:
            Q[x]['same'] = same
print('  same question in another set:', sum(1 for q in bank['questions'] if any(Q[y]['source'] != q['source'] for y in q.get('same', []))), 'questions')

# explanations (explanations.json): why each proposition is right or wrong, from Abi's lecture summaries. An entry
# also covers its constellation's other stars and word-for-word copies, matched option by option.
ex = json.load(open(data('explanations.json'), encoding='utf8'))
n_exp = 0
for sid, e in ex['questions'].items():
    q = Q[shortids[sid]]
    lines = [e.get(LETTERS[i]) for i in range(len(q['options']))]
    assert all(lines) and len([k for k in e if len(k) == 1]) == len(lines), f'explanations {sid}: one line per option'
    lec = ex['lectures'][e['lecture']]['title']
    targets = [q['id']] + [i for i in (cst[q['cst']] if 'cst' in q else []) if i != q['id']]
    targets += [d for d, keep in rep['dup'].items() if keep in targets and d not in targets]
    for t in targets:
        m = {i: i for i in range(len(lines))} if t == q['id'] else constellations.pair_options(q, Q[t])
        assert m, f'explanations {sid}: the options of {rev_sid[t]} do not pair up'
        if 'exp' in Q[t] and t != q['id']:
            continue   # that copy has an entry of its own
        o = [None] * len(Q[t]['options'])
        for i, j in m.items():
            o[j] = lines[i]
        Q[t]['exp'] = {'lec': lec, 'o': o}
        n_exp += 1
print('explanations:', len(ex['questions']), 'entries, on', n_exp, 'questions')
bank['concepts'] = [{'id': c['id'], 'm': c['m'], 'n': c['n'], 's': c['s'], 'ab': c['ab'], 'p': None}
                    for c in SEM_CONCEPTS] if not MAIN else [{'id': cid, 'm': mod, 'n': name,
                     's': list(dict.fromkeys(syn + EXTRA_SYN.get(cid, []))),
                     'ab': list(dict.fromkeys(abbr + EXTRA_ABBR.get(cid, []))), 'p': parent}
                    for cid, mod, name, syn, abbr, parent in CONCEPTS]
bank['aspects'] = ASPECT_NAMES if MAIN else {}

# lectures (lectures.json): each module split into its lectures, in course order, one weak-spot topic each (a lecture
# with under 3 past questions shares a topic with the closest one). A question goes to the topic of its first concept
# that a topic takes ("concept@T": only with that aspect), unless "q" moves it. Word-for-word copies and constellation
# stars go with their lead, so a topic holds every copy. Sizes count a question once with its copies.
LEC = json.load(open(data('lectures.json'), encoding='utf8'))
LEC_MIN = 3
c_name = {c[0]: c[2] for c in CONCEPTS} if MAIN else {c['id']: c['n'] for c in SEM_CONCEPTS}


def canon(q):
    k = q.get('dupOf') or q['id']
    return cst[Q[k]['cst']][0] if 'cst' in Q[k] else k


# what the class ticked is counted on the lead (the canon id): a copy whose options come in another order says where
# each of its options is in the lead ("om": lead index per option); "om": 0 if they don't pair up (not counted)
n_om = n_nom = 0
for q in bank['questions']:
    c = canon(q)
    if c == q['id']:
        continue
    m = constellations.pair_options(Q[c], q)   # lead index -> this question's index
    if not m:
        q['om'] = 0; n_nom += 1
        continue
    inv = [None] * len(q['options'])
    for i, j in m.items():
        inv[j] = i
    if inv != list(range(len(inv))):
        q['om'] = inv; n_om += 1
print('class picks: copies in another order', n_om, '| copies that do not pair', n_nom)

assert set(LEC['modules']) == {t['id'] for t in bank['topics']}, 'lectures.json: one entry per module'
tid_mod = {d['id']: m for m, ds in LEC['modules'].items() for d in ds}
assert len(tid_mod) == sum(len(ds) for ds in LEC['modules'].values()), 'lectures.json: topic ids must be unique'
moved = {}
for sid, tid in LEC['q'].items():
    q = Q[shortids[sid]]
    assert tid_mod.get(tid) == q['topic'], f'lectures.json q: {sid} cannot go to {tid}'
    moved[canon(q)] = tid
diag = []
for t in bank['topics']:
    spec = LEC['modules'][t['id']]
    rules = []
    for d in spec:
        for r in d['take']:
            c, _, asp = r.partition('@')
            assert c in c_name, f"lectures.json {d['id']}: unknown concept {c}"
            rules.append((c, asp, d['id']))

    def by_rule(q):
        for c in q['c']:
            for rc, asp, tid in rules:
                if rc == c and asp and q['a'] in asp:
                    return tid
            for rc, asp, tid in rules:
                if rc == c and not asp:
                    return tid
        return None

    members = defaultdict(list)
    lost = []
    for q in bank['questions']:
        if q['topic'] != t['id']:
            continue
        k = canon(q)
        assert Q[k]['topic'] == q['topic'], f"{q['sid']}: its lead {Q[k]['sid']} is in another module"
        tid = moved.get(k) or by_rule(Q[k])
        if tid:
            members[tid].append(q['id'])
        else:
            lost.append(q['sid'])
    assert not lost, f"lectures.json: no topic takes {', '.join(lost)} ({t['id']}): add a rule or a 'q' entry"
    sizes = []
    for d in spec:
        ids = members.get(d['id'], [])
        n = len({canon(Q[i]) for i in ids})
        assert n or LEC.get('allowEmpty'), f"lectures.json {d['id']}: no question"
        sizes.append(f"{d['name'][:24]} {n}{' (small)' if n < LEC_MIN else ''}")
        e = {'id': d['id'], 'm': t['id'], 'n': d['name'], 'q': ids}
        if d.get('p'):
            e['p'] = d['p']             # its part of the module (General chemistry...), a heading on the page
        if len(d['lectures']) > 1:
            e['l'] = list(dict.fromkeys(x['t'] for x in d['lectures']))
        diag.append(e)
    print(f"lectures {t['id'][:22]}: {len(spec)} topics |", ', '.join(sizes))
bank['diag'] = diag

# new professors this year (Abi, 19 December 2026): past-year questions on a lecture someone else now teaches are less
# likely to come back, so they get 'np' (the professor), a line on their card, and stay out of Most asked. Not when this
# year's exams (sets with 'added') asked the same question again, and never on this year's own questions.
NP = (LEC.get('newProf') or {}).get('topics', {})
if NP:
    this_year = {s['id'] for s in bank['sources'] if s.get('added')}
    in_topic = {i: d['id'] for d in diag for i in d['q']}
    spec_of = {d['id']: d for ds in LEC['modules'].values() for d in ds}
    cl_of = {i: n for n, r in enumerate(repeats) for i in r['q']}
    asked_again = {cl_of[q['id']] for q in bank['questions'] if q['source'] in this_year and q['id'] in cl_of}
    n_np = 0
    for q in bank['questions']:
        tid = in_topic.get(q['id']); rule = NP.get(tid)
        if not rule or q['source'] in this_year or cl_of.get(q['id'], -1) in asked_again:
            continue
        if rule.get('c'):
            take = spec_of[tid]['take']
            qc = Q[canon(q)]['c']
            if rule.get('any'):
                if not any(c in rule['c'] for c in qc):
                    continue
            elif next((c for c in qc if c in take), None) not in rule['c']:
                continue
        q['np'] = rule['by']; n_np += 1
    print('new professor this year: past questions tagged', n_np)

# who likely asked each question (profs.json; Abi, 29 December 2026): 'pr' is an index into bank.profs
if MAIN:
    PF = json.load(open(data('profs.json'), encoding='utf8'))
    spec_of = {d['id']: d for ds in LEC['modules'].values() for d in ds}
    in_topic = {i: d['id'] for d in diag for i in d['q']}
    src_of = {s['id']: s for s in bank['sources']}
    assert set(PF['blocks']) | set(PF['sets']) <= set(src_of), 'profs.json: unknown set'
    assert set(PF['before']) | set(PF['now']) | set(PF['concepts']) <= set(spec_of), 'profs.json: unknown lecture'

    def prof_of(q):
        if q['sid'] in PF['q']:
            return PF['q'][q['sid']]
        if q['source'] in PF['sets']:
            return PF['sets'][q['source']]
        for a, z, who in PF['blocks'].get(q['source'], []):
            if a <= int(q['n']) <= z:
                return who
        when = PF['years'].get(src_of[q['source']].get('year'))
        tid = in_topic.get(q['id'])
        if not when or not tid:
            return None
        by_c = PF['concepts'].get(tid)
        if by_c:
            c = next((c for c in Q[canon(q)]['c'] if c in by_c), None)
            return by_c[c][when] if c else None
        if tid in PF[when]:
            return PF[when][tid]
        by = {PF['short'].get(x['by'], x['by']) for x in spec_of[tid]['lectures'] if x.get('by')}
        return by.pop() if len(by) == 1 else None    # two professors share the lecture: not known

    names, untagged = [], defaultdict(list)
    for q in bank['questions']:
        who = prof_of(q)
        if who:
            if who not in names:
                names.append(who)
            q['pr'] = names.index(who)
        elif src_of[q['source']].get('year') in PF['years']:
            untagged[src_of[q['source']]['label']].append(q['sid'])
    bank['profs'] = {'see': PF['see'], 'n': names}
    print('likely professor:', ', '.join(f"{n} {sum(q.get('pr') == i for q in bank['questions'])}" for i, n in enumerate(names)))
    print('  no professor in a dated exam:', dict(untagged))

    # each professor's repeat rate (Abi, 29 December 2026), per module: of the questions they asked, how many had come up
    # before (same repeats.json cluster). y = this year's exams, f = last year's final, each [asked before, with nearly the
    # same stem, questions]; fd = the final again, counting only that year's midterm and mock (the professors' lists have
    # no date); c = that midterm's and mock's questions that came back in the final, [came back, questions].
    from difflib import SequenceMatcher
    WHEN = {('2025–2026', 'Midterms'): 1, ('2025–2026', 'Mock'): 2, ('2025–2026', 'Finals'): 3, ('2026–2027', 'Midterms'): 4, ('2026–2027', 'Mock'): 5}

    def when_of(q):
        s = src_of[q['source']]
        w = WHEN.get((s.get('year'), s['type']))
        return 4.5 if w == 4 and s['label'].startswith('Retake') else w
    cl_q = {i: r['q'] for r in repeats for i in r['q']}
    stem_of = lambda q: re.sub(r'<[^>]+>|&[#\w]+;|[^a-z0-9]+', ' ', q['stem'].lower()).strip()
    same_stem = lambda a, b: SequenceMatcher(None, stem_of(a), stem_of(b)).ratio() >= .9
    asked = defaultdict(list)
    for q in bank['questions']:
        if when_of(q) and 'pr' in q:
            asked[(q['topic'], PF['together'].get(names[q['pr']], names[q['pr']]))].append(q)
    rates = {}
    for (mod, who), qs in asked.items():
        def before(q, dated=False):
            t = when_of(q)
            return [m for m in (Q[i] for i in cl_q.get(q['id'], [])) if (when_of(m) and when_of(m) < t) or
                    (not dated and not when_of(m) and not src_of[m['source']].get('added') and m['id'] != q['id'])]

        def rate(part):
            hit = [(q, before(q)) for q in part]
            return [sum(bool(m) for _, m in hit), sum(any(same_stem(q, x) for x in m) for q, m in hit), len(part)]
        year = [q for q in qs if when_of(q) > 3]
        fin = [q for q in qs if when_of(q) == 3]
        mid = [q for q in qs if when_of(q) < 3]
        row = {'n': who}
        if year:
            row['y'] = rate(year)
            row['yl'] = [[lab, *rate(p)[::2]] for lab, lo, hi in (('Midterm', 4, 4), ('Retake', 4.5, 4.5), ('Mock', 5, 5))
                         if (p := [q for q in year if lo <= when_of(q) <= hi])]
        if fin:
            row['f'] = rate(fin)
            row['fd'] = sum(bool(before(q, True)) for q in fin)
            if mid:
                row['c'] = [sum(any(when_of(Q[i]) == 3 for i in cl_q.get(q['id'], [])) for q in mid), len(mid)]
        rates.setdefault(mod, []).append(row)
    for mod, rows in rates.items():
        rows.sort(key=lambda r: -sum(r[k][0] for k in 'yf' if k in r) / sum(r[k][2] for k in 'yf' if k in r))
        for r in rows:
            print('  repeats', mod[:12], r)
    bank['profs']['rates'] = rates

# lectures the finals leave out (Abi, 23 December 2026): 'off' on their questions, and on the lecture when it's all of it
# ('offn' names the part when it isn't). The page reads it only until the last final.
OFF = (LEC.get('offFinal') or {}).get('topics', {})
assert set(OFF) <= {d['id'] for d in diag}, 'lectures.json offFinal: unknown lecture'
for d in diag:
    rule = OFF.get(d['id'])
    if rule is None:
        continue
    off = [i for i in d['q'] if not rule.get('c') or any(c in rule['c'] for c in Q[canon(Q[i])]['c'])]
    for i in off:
        Q[i]['off'] = 1
    if len(off) == len(d['q']):
        d['off'] = 1
    else:
        d['offn'] = rule['n']
    print(f"not on the final: {d['n']} {len(off)} of {len(d['q'])}")

# lectures not to focus on (Abi, 31 December 2026): only a label, they still count everywhere
LOW = (LEC.get('lowFocus') or {}).get('topics', [])
assert set(LOW) <= {d['id'] for d in diag}, 'lectures.json lowFocus: unknown lecture'
for d in diag:
    if d['id'] in LOW:
        d['low'] = 1
        for i in d['q']:
            Q[i]['low'] = 1

# the current quest (quests.json): every question in its module tagged with one of each topic's concepts,
# plus hand-picked extras ("add") minus exclusions ("drop"), by short id. A topic can instead name a lecture
# ("lecture": a lectures.json topic id) and take exactly that lecture's questions. Word-for-word copies are left
# out, and a constellation counts once, as its lead. Within a topic, versions of the most repeated questions come first.
quests = json.load(open(data('quests.json'), encoding='utf8'))
# "current" is one quest id, or a list of them (two exams a few days apart): the page shows the first one whose due
# date hasn't passed, else the last one
cur_ids = quests.get('current') or []
cur_ids = [cur_ids] if isinstance(cur_ids, str) else list(cur_ids)


def build_quest(cur):
    rank = lambda q: (Q[q['id']].get('rep', 10 ** 6), order[q['id']])
    # a set added on or after the quest's due date (the exam itself, typed up afterwards) isn't part of it
    after = {s['id'] for s in bank['sources'] if s.get('added', '') >= cur['due']}
    topics, seen, flat = [], set(), []
    lec_of = {d['id']: set(d['q']) for d in diag}
    for t in cur['topics']:
        want = set(t.get('concepts', []))
        add = {shortids[s] for s in t.get('add', [])}
        drop = {shortids[s] for s in t.get('drop', [])}
        if t.get('lecture'):
            assert t['lecture'] in lec_of, f"quest topic {t['name']!r}: no lecture {t['lecture']} in lectures.json"
            add |= lec_of[t['lecture']]
        picked = [q for q in bank['questions']
                  if q['topic'] == cur['module'] and not q.get('dupOf') and q['id'] not in drop and q['source'] not in after
                  and (want & set(q['c']) or q['id'] in add)]
        picked.sort(key=rank)
        ids = list(dict.fromkeys(cst[q['cst']][0] if 'cst' in q else q['id'] for q in picked))
        assert ids, f"quest topic {t['name']!r} has no questions"
        # questions of the lecture the topic leaves out on purpose (Abi: not the professor's style); lectures.js counts them
        cut = len(drop & add) if t.get('lecture') else 0
        topics.append({k: v for k, v in {'name': t['name'], 'q': ids, 'lec': t.get('lecture'), 'cut': cut}.items() if v})
        flat += [i for i in ids if i not in seen]
        seen.update(ids)
    out = {k: cur[k] for k in ('id', 'title', 'module', 'due', 'goal', 'note', 'end') if k in cur}
    # the must-know list (Abi, 10 November 2026): one question per idea the past exams keep asking, shown above the quest
    if cur.get('must'):
        m = cur['must']
        for sid, n in m['q']:
            assert sid in shortids, f"quest {cur['id']} must-know: no question {sid}"
            assert shortids[sid] in Q and Q[shortids[sid]]['topic'] == cur['module'], f"quest {cur['id']} must-know: {sid} isn't in {cur['module']}"
        out['must'] = {k: m[k] for k in ('id', 't', 'note', 'q') if k in m}
        if m.get('sheet'):
            import markdown
            md = open(data(os.path.join('cheatsheets', m['sheet'])), encoding='utf8').read()
            html = markdown.markdown(md, extensions=['tables'])
            html = html.replace('<table>', '<div class="cs-table"><table>').replace('</table>', '</table></div>')
            out['must']['sheet'] = html
            print('quest', cur['id'], 'cheat sheet |', len(html), 'bytes')
        print('quest', cur['id'], 'must-know |', len(m['q']), 'questions')
    out.update(topics=topics, q=flat)
    print('quest', cur['id'], cur['due'], '|', len(flat), 'questions |',
          ', '.join(f"{t['name']} {len(t['q'])}" for t in topics),
          '| without a key:', sum(1 for i in flat if not Q[i]['answer']),
          '| constellations:', sum(1 for i in flat if 'cst' in Q[i]), f'(of {len(cst)} in the bank)')
    return out


built = []
for qid in cur_ids:
    cur = next((x for x in quests['quests'] if x['id'] == qid), None)
    assert cur, f'quests.json: current names {qid!r}, which is not a quest'
    built.append(build_quest(cur))
built.sort(key=lambda x: x['due'])
if built:
    bank['quest'] = built[0]
    bank['quests'] = built

# the spotlight (quests.json "spotlight"): a set just added, today's exam, on the homepage in the quest's place from
# "from" to "until" (inclusive), with its practice and its timed exam
spot = quests.get('spotlight')
if spot:
    s_ = next(s for s in bank['sources'] if s['id'] == spot['set'])
    n_ = sum(1 for q in bank['questions'] if q['source'] == spot['set'])
    assert n_, f"spotlight: the set {spot['set']} has no questions"
    bank['spotlight'] = dict(spot, module=s_['topic'], label=s_['label'], n=n_)
    print('spotlight', s_['label'], '|', n_, 'questions |', spot['from'], 'to', spot['until'])

# the finals (quests.json "finals", Abi, 12 December 2026): each module's final exam day, for the homepage's finals card,
# the recently worked on module and the map. Every topic named must be a module of this semester.
fin = quests.get('finals')
if fin:
    tids = {t['id'] for t in bank['topics']}
    for e in fin['exams']:
        assert e['m'] in tids, f"finals: {e['m']} is not a module of {SEM['id']}"
    bank['finals'] = dict(fin, exams=sorted(fin['exams'], key=lambda e: e['d']))
    print('finals', ', '.join(f"{e['m']} {e['d']}" for e in bank['finals']['exams']))

# recent mocks (quests.json "mocks", Abi, 28 December 2026): one small tile per finals module; a module with no set yet is locked
mk = quests.get('mocks')
if mk:
    srcs = {s['id']: s for s in bank['sources']}
    for m_, set_ in mk['sets'].items():
        assert set_ in srcs and srcs[set_]['topic'] == m_, f"mocks: {set_} is not a set of {m_}"
    bank['mocks'] = mk
    print('mocks', len(mk['sets']), 'open')

# the update log (updates.json, newest first): what changed and when. An entry that brought questions names
# its exam sets ("sets": set ids, or "types": exam types) and/or single questions ("questions": short ids);
# the build stores the set ids, any single question ids, and the question count. "kind" relabels an entry
# without questions (the default label is "New on the site").
updates = json.load(open(data('updates.json'), encoding='utf8'))
assert len({u['id'] for u in updates}) == len(updates), 'update ids must be unique'
assert [u['date'] for u in updates] == sorted((u['date'] for u in updates), reverse=True), 'updates must be newest first'
src_ids = {s['id'] for s in bank['sources']}
log = []
# questions a newer entry brought one by one into an older set (e.g. 7 professor's questions added later) count
# for the newer entry only: the older entry lists them in "x" and leaves them out
later = set()
for u in updates:
    sets = list(u.get('sets', [])) + [s['id'] for s in bank['sources'] if s['type'] in u.get('types', []) and s.get('added', '') <= u['date']]
    assert all(s in src_ids for s in sets), f"unknown exam set in update {u['id']}"
    single = [shortids[s] for s in u.get('questions', [])]
    skip = [q['id'] for q in bank['questions'] if q['source'] in set(sets) and q['id'] in later]
    n = sum(1 for q in bank['questions'] if q['source'] in set(sets)) - len(skip) + sum(1 for i in single if Q[i]['source'] not in set(sets))
    log.append({k: v for k, v in {'id': u['id'], 'date': u['date'], 'title': u['title'], 'kind': u.get('kind'),
                                  'items': u.get('items', []), 'sets': sets, 'q': single, 'x': skip, 'n': n}.items()
                if v or k in ('n', 'items')})
    later |= set(single)
bank['updates'] = log
print('update log:', len(log), 'entries |', ', '.join(f"{u['id']} +{u['n']}" for u in log if u['n']))

# the feedback form (feedback.json): its pre-filled link gives the form address and the ids of the two fields we
# fill, "What is it about?" (ticked with the mistake option) and "The question" (an x)
fb = json.load(open('feedback.json', encoding='utf8'))
if fb.get('prefilled'):
    from urllib.parse import urlsplit, parse_qsl
    u = urlsplit(fb['prefilled'].strip())
    entries = {k: v for k, v in parse_qsl(u.query) if k.startswith('entry.')}
    kind = [k for k, v in entries.items() if v.strip() == fb['kinds']['mistake']]
    asked = [k for k, v in entries.items() if v.strip().lower() == 'x']
    assert u.netloc == 'docs.google.com' and u.path.endswith('/viewform'), 'feedback: not a Google Form link'
    assert len(kind) == 1 and len(asked) == 1, f'feedback: expected the mistake option and an x in the link, got {entries}'
    bank['feedback'] = {'form': f'https://{u.netloc}{u.path}', 'kind': kind[0], 'question': asked[0], 'kinds': fb['kinds']}
print('feedback form:', bank['feedback']['form'] if bank.get('feedback') else 'none yet, buttons hidden')

# a short readable name per exam set, for links to it (#set-dermatology-midterm-2026-2027)
SHORT = {'digestive-system-disease': 'digestive', 'respiratory-system-diseases': 'respiratory', 'cardio-vascular-system-disease': 'cardio', 'technical-communication': 'communication'}
_seen = set()
for _s in bank['sources']:
    words = [SHORT.get(_s['topic'], _s['topic'])] + re.findall(r'[a-z0-9]+', _s['label'].lower().replace("'", ''))
    out = []
    for w in words:
        if w not in out and not (w in ('digestive', 'respiratory', 'cardio', 'dermatology', 'endocrinology', 'communication') and w in out): out.append(w)
    slug = '-'.join(dict.fromkeys(out))
    if slug in _seen: slug = _s['id']
    _seen.add(slug); _s['slug'] = slug
payload = json.dumps(bank, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
tpl = open('template.html', encoding='utf8').read()
assert '__BANK_JSON__' in tpl and '/*__CSS__*/' in tpl
css = '\n'.join(open(os.path.join('css', f'{name}.css'), encoding='utf8').read() for name in ('base', 'gothic'))
# Labubu's head: a symbol for the logo in the top bar, and the tab icon next to index.html
art = open('labubu.svg', encoding='utf8').read()
art_box = re.search(r'viewBox="([^"]+)"', art).group(1)
art_d = {k: re.search(rf'<path id="{k}" d="([^"]+)"', art).group(1) for k in ('face', 'line')}
symbol = (f'<symbol id="labubu" viewBox="{art_box}"><path fill="currentColor" d="{art_d["face"]}"/>'
          f'<path style="fill: var(--lb-line, #1b1a18)" d="{art_d["line"]}"/></symbol>')
assert '<!--__LABUBU__-->' in tpl
page = (tpl.replace('/*__CSS__*/', '\n' + css).replace('<!--__LABUBU__-->', symbol)
        .replace('__BANK_JSON__', payload))
# practice question lists built into the page for everyone (src/private/*.txt: scrambled JSON, decoded in the page)
priv = {f[:-4]: open(data(os.path.join('private', f)), encoding='utf8').read().strip()
        for f in sorted(os.listdir(data('private'))) if f.endswith('.txt')} if os.path.isdir(data('private')) else {}
# order.json: the lists whose order on the card isn't their id's (Pr Zaghba's, in her lecture order)
_ord = json.load(open(data(os.path.join('private', 'order.json')))) if os.path.exists(data(os.path.join('private', 'order.json'))) else []
priv = {k: priv[k] for k in sorted(priv, key=lambda k: (k in _ord, _ord.index(k) if k in _ord else 0, k))}
assert page.count('/*__PRIV__*/{}') == 1
page = page.replace('/*__PRIV__*/{}', json.dumps(priv))
up = '../' * SEM['path'].count('/')
sem_js = {k: SEM[k] for k in ('id', 'year', 'sem', 'name', 'label', 'store', 'sync', 'sky')}
sem_js['group'] = SEM.get('group', 'med')   # dentistry (Abi, 15 December 2026) is its own world: no link to medicine or back
sem_js['all'] = [{'id': s['id'], 'name': s['name'], 'year': s['year'], 'sem': s['sem'], 'store': s['store'], 'sync': s['sync'],
                  'href': up + s['path'] or './', 'live': live(s)} for s in SEMS if s.get('group', 'med') == sem_js['group']]
assert page.count('/*__SEM__*/{}') == 1
page = page.replace('/*__SEM__*/{}', json.dumps(sem_js, ensure_ascii=False))
# the French interface (Abi, 15 December 2026): a semester with "lang": "fr" gets src/i18n/fr.json, applied as the page renders
_fr = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'i18n', 'fr.json'), encoding='utf8')) if SEM.get('lang') == 'fr' else None
assert page.count('/*__FR__*/null') == 1
page = page.replace('/*__FR__*/null', json.dumps(_fr, ensure_ascii=False).replace('</', '<\\/') if _fr else 'null')
if up:   # a semester in a folder: the shared figures and sounds are one level up
    page = re.sub(r'([\'"(`])(img|snd)/', r'\1' + up + r'\2/', page)
print('semester', SEM['id'], '|', 'live' if live(SEM) else 'hidden until it has questions', '| switch:', ', '.join(s['id'] for s in sem_js['all'] if s['live'] or s['id'] == SEM['id']))
print('private lists |', ', '.join(f'{k} ({len(v)} chars)' for k, v in priv.items()) or 'none')
# the tab icon: the head in bone on a charcoal tile
favicon = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="142.5 146.6 698 698">'
           '<rect x="142.5" y="146.6" width="698" height="698" rx="150" fill="#1b1a18"/>'
           f'<path fill="#ece3d1" d="{art_d["face"]}"/><path fill="#1b1a18" d="{art_d["line"]}"/></svg>\n')
if MAIN:
    open(os.path.join(ROOT, 'favicon.svg'), 'w', encoding='utf8').write(favicon)

os.makedirs('out', exist_ok=True)
open(os.path.join('out', 'artifact.html' if MAIN else f"artifact-{SEM['id']}.html"), 'w', encoding='utf8').write(page)

# the home-screen app: on GitHub Pages the Den installs like an app (full screen, its own icon). The icons are drawn
# from the art by src/pipeline/app_icons.js
manifest = {
    'id': './', 'name': TITLE, 'short_name': 'Labubu’s Den', 'description': DESC, 'lang': 'en',
    'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': '#1b1a18', 'theme_color': '#1b1a18',
    'categories': ['education', 'medical'],
    'icons': [{'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
              {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
              {'src': 'icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
for i in manifest['icons']:
    assert os.path.exists(os.path.join(ROOT, i['src'])), f"{i['src']} is missing: run src/pipeline/app_icons.js"
if MAIN:
    open(os.path.join(ROOT, 'manifest.webmanifest'), 'w', encoding='utf8').write(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
# the Den remembers the last semester picked (den-sem): its main address sends you on to it, before the page loads further
others = [s for s in SEMS[1:] if live(s)]
go_on = ('<script>try{var g=localStorage.getItem("den-sem"),m=' + json.dumps({s['id']: s['path'] for s in others})
         + ';if(m[g]&&!location.hash)location.replace(m[g]+location.search)}catch(e){}</script>\n') if MAIN and others else ''

# the standalone page: the template's title, font links and styles go in <head>, everything else in <body>
cut = page.index('</style>') + len('</style>')
head, body = page[:cut], page[cut:]
doc = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{DESC}">
<meta name="theme-color" content="#1b1a18">
<meta property="og:type" content="website">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{SITE_URL}">
<meta property="og:image" content="{SITE_URL.rsplit(SEM['path'], 1)[0] if SEM['path'] else SITE_URL}og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
{go_on}<link rel="icon" href="{up}favicon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="{up}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{up}icon-180.png">
<link rel="manifest" href="{up}manifest.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Labubu’s Den">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
{head}
</head>
<body>{body}
</body>
</html>
'''
# its version, for open tabs to notice a newer Den (fresh in template.html): a hash of the page, also in version.json
import hashlib
ver = hashlib.sha1(doc.encode()).hexdigest()[:12]
assert doc.count('__DEN_VERSION__') == 1
doc = doc.replace('__DEN_VERSION__', ver)
OUT = os.path.join(ROOT, SEM['path'])
os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf8').write(doc)
open(os.path.join(OUT, 'version.json'), 'w', encoding='utf8').write(json.dumps({'v': ver}) + '\n')
print('version', ver)
print('questions', len(bank['questions']), '| repeated clusters', len(repeats),
      '| dups', sum(1 for q in bank['questions'] if q.get('dupOf')), '| index.html bytes', len(doc.encode()))
