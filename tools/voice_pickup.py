#!/usr/bin/env python3
"""The voice pick-up sheet: every line the current build can show as speech, word for word, with whether a recording may play for it.
    python3 tools/voice_pickup.py > docs/VOICE-PICKUP.tsv
Read from the source as it is now (captions, spoken notes, story cards, the storybook, household, bird beats, mission hints) and from the education
content file. A static reading: a line the code builds from pieces appears as its pieces, and "other text" rows may never be spoken at all.
state:  in use               an earlier recording of exactly these words ships and plays
        candidate, off       a recording exists (Pack 02 or 03) but is not approved: audition only
        blocked before       one of the 15 lines an earlier pack could not record: caption only, not to be regenerated
        blocked in pack 03   one of the 7 Noah lines Pack 03 could not record: caption only, not to be regenerated
        no recording         nothing exists for these exact words"""
import csv, glob, json, os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import audio_assets
cfg, _ = audio_assets.config('audio/'); ent = cfg['entries']; man = json.load(open(os.path.join(R, 'assets/audio/manifest.json')))
plain = lambda s: re.sub(r'\s+', ' ', re.sub(r"[^\w\s.,!?'’:;()\-–…]", '', s)).strip()
blocked_old = {(e.get('speaker'), e.get('text')) for e in man['entries'].values() if e.get('status') == 'missing_blocked'}
blocked_new = set()
cs = os.path.join(R, 'assets/audio-pack-03/docs/CUE-STATUS.tsv')
if os.path.exists(cs):
    for r in csv.DictReader(open(cs, encoding='utf-8'), delimiter='\t'):
        if r['status'] == 'blocked_generation': blocked_new.add((r['speaker'], r['caption']))
        if r['status'] == 'previously_blocked': blocked_old.add((r['speaker'], r['caption']))
def state(who, text):
    k = man['exactTextIndex'].get(who + '|' + text) or man['exactTextIndex'].get(who + '|' + plain(text))
    if k and k in ent: return k, ('candidate, off' if ent[k].get('c') else 'in use')
    if (who, text) in blocked_new: return k or '', 'blocked in pack 03'
    if (who, text) in blocked_old or (who, who + ': ' + text) in blocked_old: return k or '', 'blocked before'
    return k or '', 'no recording' + (' (an entry exists but does not ship: ' + k + ')' if k else '')
STR = re.compile(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"")
def span(s, i):
    d = 0; k = i
    while k < len(s):
        c = s[k]
        if c in "'\"":
            m = STR.match(s, k)
            if m: k = m.end(); continue
        if c == '(': d += 1
        elif c == ')':
            d -= 1
            if d == 0: return s[i:k + 1]
        k += 1
    return s[i:i + 400]
lits = lambda t: [(a or b).replace("\\'", "'") for a, b in STR.findall(t)]
spoken = lambda t: len(t) > 9 and ' ' in t and not re.search(r'[{}<>=;]|^\s|px|rgba|\.(glb|json|webp|mp3)|^[a-z_.]+$', t) and re.search(r'[.!?…]$', t)
rows = []; seen = set()
def add(who, text, kind, where):
    if (who, text) in seen: return
    seen.add((who, text)); k, st = state(who, text); rows.append((who, text, k, kind, where, st))
files = sorted(glob.glob(os.path.join(R, 'src/*.js')) + glob.glob(os.path.join(R, 'src/missions/*.js')) + glob.glob(os.path.join(R, 'src/systems/*.js')))
for f in files:
    s = open(f, encoding='utf-8').read(); rel = os.path.relpath(f, R); taken = []
    fn_at = [(m.start(), m.group(1)) for m in re.finditer(r'function ([A-Za-z0-9_]+)\(', s)]
    def where(i):
        n = ''
        for p, name in fn_at:
            if p <= i: n = name
            else: break
        return rel + ':' + (n or 'top level')
    for m in re.finditer(r'\bcap\(', s):
        call = span(s, m.end() - 1); arg = call[1:].split(',', 1)[0].strip(); taken.append((m.start(), m.start() + len(call)))
        who = 'Shem' if arg == 'HELPER' else arg.strip("'\"") if arg[:1] in "'\"" else {'best.label': '(household member)', 'h.label': '(household member)'}.get(arg, arg)
        for t in lits(call.split(',', 1)[1] if ',' in call else ''):
            if spoken(t): add(who, t, 'caption', where(m.start()))
    for m in re.finditer(r'\btoast\(', s):
        call = span(s, m.end() - 1); taken.append((m.start(), m.start() + len(call))); quiet = bool(re.search(r',\s*true\)$', call))
        for t in lits(call):
            if spoken(t): add('Storyteller', t, 'note, shown only (quiet)' if quiet else 'note, spoken', where(m.start()))
    for m in re.finditer(r'\bstoryCard\(', s):
        call = span(s, m.end() - 1); taken.append((m.start(), m.start() + len(call)))
        for t in lits(call):
            if spoken(t): add('Storyteller', t, 'story card', where(m.start()))
    hm = re.search(r'const HOUSE=\[(.*?)\];', s, re.S)
    if hm:
        taken.append((hm.start(), hm.end()))
        for person in re.finditer(r"\['[a-z_]+',(\"[^\"]+\"|'[^']+'),[-\d.]+,[-\d.]+,\[(.*?)\]\]", hm.group(1), re.S):
            for t in lits(person.group(2)): add(person.group(1).strip("'\""), t, 'caption (greeting)', rel + ':HOUSE')
    pm = re.search(r'const PAGES=\[(.*?)\n\];', s, re.S)
    if pm:
        taken.append((pm.start(), pm.end()))
        for t in lits(pm.group(1)):
            if spoken(t): add('Storyteller', t, 'storybook page', rel + ':PAGES')
    for m in STR.finditer(s):
        if any(a <= m.start() < b for a, b in taken): continue
        t = (m.group(1) or m.group(2) or '').replace("\\'", "'")
        if spoken(t) and len(t) > 14: add('Storyteller', t, 'other text (hint, label or help; may not be spoken)', where(m.start()))
edu = os.path.join(R, 'assets/audio-pack-03/docs/EDUCATION-AUDIO-MAP.tsv'); cue = os.path.join(R, 'assets/refinement-07/education/recording-cue-sheet.tsv')
live = set()
def walk(o):
    if isinstance(o, str): live.add(o)
    elif isinstance(o, list): [walk(x) for x in o]
    elif isinstance(o, dict): [walk(x) for x in o.values()]
walk(json.load(open(os.path.join(R, 'assets/refinement-07/education/quiz-content.json'))))
offered = ('food.', 'meet.elephant', 'meet.giraffe', 'meet.zebra', 'meet.lion', 'meet.donkey', 'meet.tortoise', 'meet.chicken', 'meet.duck')
if os.path.exists(cue):
    for r in csv.DictReader(open(cue, encoding='utf-8'), delimiter='\t'):
        k, st = state(r['speaker'], r['caption']); inplay = r['key'].startswith(offered)
        rows.append((r['speaker'], r['caption'], k, 'education card' + ('' if inplay else ' (converted, not offered in play)') + ('' if r['caption'] in live else ' (CAPTION NOT IN CURRENT CONTENT)'), 'assets/refinement-07/education/quiz-content.json:' + r['key'], st))
w = csv.writer(sys.stdout, delimiter='\t', lineterminator='\n'); w.writerow(['speaker', 'exact_caption', 'audio_id', 'kind', 'source', 'state'])
order = {'no recording': 0, 'blocked in pack 03': 1, 'blocked before': 2, 'candidate, off': 3, 'in use': 4}
for r in sorted(rows, key=lambda r: (order.get(r[5].split(' (')[0], 0), r[3], r[4])): w.writerow(r)
import collections; c = collections.Counter(r[5].split(' (')[0] for r in rows); print('rows', len(rows), dict(c), file=sys.stderr)
k2 = collections.Counter((r[3].split(' (')[0], r[5].split(' (')[0]) for r in rows); [print('  ', a, '|', b, n, file=sys.stderr) for (a, b), n in sorted(k2.items())]
