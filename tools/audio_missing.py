#!/usr/bin/env python3
"""Lists every spoken line in the game that has no recording, for the audio brief.  python3 tools/audio_missing.py > docs/V0.41-MISSING-AUDIO.md
A line counts as recorded when the voice manifest's exact-text index has "Speaker|text". Lines are read from the game source:
captions (cap), story cards, the household's greetings, the bird beats, and the Refinement 07 education cue sheet.
This is a reading of the source, not of a play-through: a line built from pieces at run time shows as its pieces.
Not covered: the Storyteller's short on-screen notes (toasts and hints), which are spoken through say() and are scattered through the code."""
import json, os, re, glob, csv
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
man = json.load(open(os.path.join(R, 'assets/audio/manifest.json'))); idx = man['exactTextIndex']; ent = man['entries']
approved = set(json.load(open(os.path.join(R, 'assets/audio/approved.json'))).get('approved', []))
src = {f: open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(R, 'src/*.js')) + glob.glob(os.path.join(R, 'src/missions/*.js')) + glob.glob(os.path.join(R, 'src/systems/*.js')))}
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
def lits(t): return [(a or b).replace("\\'", "'") for a, b in STR.findall(t)]
def spoken(t): return len(t) > 11 and ' ' in t and not re.search(r'[{}<>=;]|^\s|px|rgba|\.(glb|json|webp)', t) and re.search(r'[.!?]$', t)
WHERE = {'game.js': 'Valley (N01, N02, N04)', 'interior.js': 'Ark, N03', 'voyage.js': 'Voyage (N05 to N08)', 'ark-residents.js': 'Household and activities', 'noah.js': 'Missions'}
rows = []; seen = set()
def add(who, text, where):
    key = who + '|' + text
    if key in seen: return
    seen.add(key); rows.append((where, who, text, idx.get(key)))
for f, s in src.items():
    base = os.path.basename(f); where = WHERE.get(base, base)
    for m in re.finditer(r'\bcap\(', s):
        call = span(s, m.end() - 1); arg = call[1:].split(',', 1)[0].strip()
        who = 'Shem' if arg == 'HELPER' else arg.strip("'\"") if arg[:1] in "'\"" else {'best.label': 'Household', 'h.label': 'Household'}.get(arg, arg)
        for t in lits(call.split(',', 1)[1] if ',' in call else ''):
            if spoken(t): add(who, t, where)
    for m in re.finditer(r'\bstoryCard\(', s):
        call = span(s, m.end() - 1)
        for part in re.findall(r'lines:(.*?)(?:\}\)|,ref:|$)', call, re.S):
            for t in lits(part):
                if spoken(t): add('Storyteller', t, where + ' · story card')
    for m in re.finditer(r"say:\[(.*?)\]", s):
        for t in lits(m.group(1)):
            if spoken(t): add('Storyteller', t, where + ' · the birds')
    hm = re.search(r'const HOUSE=\[(.*?)\];', s, re.S)
    if hm:
        for person in re.finditer(r"\['[a-z_]+',(\"[^\"]+\"|'[^']+'),[-\d.]+,[-\d.]+,\[(.*?)\]\]", hm.group(1), re.S):
            for t in lits(person.group(2)): add(person.group(1).strip("'\""), t, 'Valley · household greetings')
edu = []
cue = os.path.join(R, 'assets/refinement-07/education/recording-cue-sheet.tsv')
if os.path.exists(cue):
    for r in csv.DictReader(open(cue, encoding='utf-8'), delimiter='\t'): edu.append((r['key'], r['speaker'], r['caption'], idx.get(r['speaker'] + '|' + r['caption'])))
miss = [r for r in rows if not r[3]]; have = [r for r in rows if r[3]]
DELIVERY = {'Noah': 'Warm, unhurried, a kind grandfather. Never stern.', 'Shem': 'Friendly young man, encouraging, a little playful.', 'Storyteller': 'Calm storybook narrator, gentle and clear, slower than conversation.', 'Household': 'Each in their own voice: welcoming, everyday, brief.'}
print('# Missing audio, build v0.41.0\n')
print('Made by `tools/audio_missing.py` from the game source and the voice manifest. Nobody has listened to anything here; this only says whether a recording exists for the exact words.\n')
print(f'- Spoken lines found in the source: **{len(rows)}**. With a recording in the manifest: **{len(have)}**. Without: **{len(miss)}**.')
print(f'- Refinement 07 education lines (cue sheet): **{len(edu)}**, with a recording: **{sum(1 for e in edu if e[3])}**.')
print('- A recording being in the manifest does not mean it is approved or switched on; see `docs/AUDIO-COVERAGE.md`.\n')
print('Only Noah and the Storyteller have any recordings. Shem, Ham, Japheth and the four women have none at all, so every line of theirs is listed.\nNot covered here: the Storyteller\'s short on-screen notes and hints (they are spoken through a different call and are scattered through the code).\n')
print('## Lines with no recording\n')
for where in sorted({r[0] for r in miss}):
    print(f'### {where}\n\n| Speaker | Exact caption | Intended delivery |\n|---|---|---|')
    for r in [q for q in miss if q[0] == where]:
        d = DELIVERY.get(r[1], DELIVERY['Household'] if r[1] not in DELIVERY else '')
        print(f'| {r[1]} | {r[2]} | {d} |')
    print()
print('## Education cards (Refinement 07 cue sheet), no recording\n\nSpeaker for all: Storyteller. Delivery: bright and patient, a question asked with real curiosity; hints kind, never corrective; answer labels said plainly as single words.\n\n| Key | Exact caption |\n|---|---|')
for e in edu:
    if not e[3]: print(f'| `{e[0]}` | {e[2]} |')
print('\n## Sounds with no recording\n')
have_sfx = sorted(k for k, v in ent.items() if v.get('type') == 'sfx')
print('Animal sounds that exist: ' + ', '.join(f'`{k}`' for k in have_sfx if k in ('sheep', 'goat', 'deer', 'rabbit', 'dove', 'songbird', 'raven.call', 'wings')) + '.\n')
print('| Wanted | Where it would play | Note |\n|---|---|---|')
for a, w, n in [('elephant: soft low rumble, and a short gentle trumpet', 'animal deck, elephants\' pen; "Meet the elephants"', 'quiet, friendly, never startling'), ('giraffe: soft snort or hum', 'animal deck', 'giraffes are nearly silent; a breath is enough'), ('zebra: short whinny-bark', 'animal deck', ''), ('lion: low purr-like rumble, one soft yawn', 'animal deck', 'no roar: this is a calm, safe place'), ('donkey: gentle bray, short', 'animal deck, when they come to the gate', ''), ('chicken: clucks, a few variations', 'animal deck', 'for pecking and the little dash'), ('duck: quacks, two or three', 'animal deck', ''), ('tortoise: none needed', '', 'a soft shell-on-wood scrape is optional'), ('hooves and feet on wood, slow', 'animal deck, residents walking', 'elephant heavy, zebra light'), ('straw rustle', 'pens', ''), ('wind in leaves, open hillside', 'dry land', '`amb_dry_land` exists as an unapproved candidate'), ('a soft shimmer for the rainbow appearing', 'N08', 'must not sound like a reward jingle: it is God\'s sign'), ('wooden ramp creak', 'walking down the ramp', '')]:
    print(f'| {a} | {w} | {n} |')
print('\nNothing in this list has been generated or switched on. The residents are silent in v0.41.0.')
