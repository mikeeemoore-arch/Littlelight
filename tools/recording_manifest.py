#!/usr/bin/env python3
"""Builds the consolidated recording manifest for the voice producer: docs/recording-manifest/ and Little-Light-Noah-Recording-Manifest.zip
Three lists, exact captions as the game shows them (speaker + caption is the key the game matches on):
 1 every active Noah and Shem line, with the recording it has now (all to be replaced)   2 the essential instructions with no recording   3 learning-card lines with no recording
Left out: developer and grown-up screens, lines only the older automated checks can reach, obsolete chores.   Run tools/voice_pickup.py first."""
import csv, json, os, re, sys, zipfile
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sys.path.insert(0, os.path.join(R, 'tools')); import audio_assets
rows = list(csv.DictReader(open(os.path.join(R, 'docs/VOICE-PICKUP.tsv'), encoding='utf-8'), delimiter='\t'))
man = json.load(open(os.path.join(R, 'assets/audio/manifest.json'), encoding='utf-8')); E, X = man['entries'], man['exactTextIndex']; cfg, _ = audio_assets.config('audio/'); SHIP = cfg['entries']
UNREACHABLE = {'The animals may be a little frightened. Let us look after them.'}   # Shem, only in the older test path
def who(r):
    t = r['exact_caption']
    for w in ('Noah', 'Shem'):
        if (w + '|' + t) in X or (w + '|' + w + ': ' + t) in X: return w
    return r['speaker']
def existing(w, t): return X.get(w + '|' + t) or X.get(w + '|' + w + ': ' + t) or ''
FN = {'n3Talk': 'N03', 'n3Finish': 'N03', 'boardNow': 'N04', 'n5Tell': 'N05', 'n6Rain': 'N06', 'done': 'N06', 'n6Family': 'N06', 'n7Brace': 'N07', 'n7Sort': 'N07', 'measureWithNoah': 'N01', 'hammerPegs': 'N02', 'updAnimals': 'N02'}
def mission(r, aid):
    m = re.match(r'(N0\d)', aid or '');
    if m: return m.group(1)
    fn = r['source'].split(':')[-1]; return FN.get(fn, 'N03' if 'Shem is waiting' in r['exact_caption'] or 'comfortable places' in r['exact_caption'] else '')
out = os.path.join(R, 'docs/recording-manifest'); os.makedirs(out, exist_ok=True)
# 1 Noah and Shem
ns, seen = [], set()
for r in rows:
    w = who(r); t = r['exact_caption']
    if w not in ('Noah', 'Shem') or t in UNREACHABLE or (w, t) in seen: continue
    seen.add((w, t)); aid = r['audio_id'] or existing(w, t); st = 'none'
    if aid: st = 'in the game now' if aid in SHIP and not SHIP[aid].get('c') else 'recorded, trial only (not approved)' if aid in SHIP else 'recorded earlier, not shipped' if aid in E and E[aid].get('path') and os.path.exists(os.path.join(R, 'assets/audio', E[aid]['path'])) else 'none (an earlier batch was blocked)'
    ns.append([w, t, mission(r, aid), r['source'].replace('src/', ''), aid, st])
if ('Noah', 'Well done!') not in seen and 'Noah|Noah: Well done!' in X: aid = X['Noah|Noah: Well done!']; ns.append(['Noah', 'Well done!', 'N02', 'game.js:fit (praise after a board is pegged; shown as "Noah: Well done!")', aid, 'recorded, trial only (not approved)' if aid in SHIP and SHIP[aid].get('c') else 'in the game now' if aid in SHIP else 'none'])
ns.sort(key=lambda q: (q[0], q[2], q[3]))
for i, q in enumerate(ns): q.insert(0, 'r05.%s.%02d' % (q[0].lower(), sum(1 for z in ns[:i] if z[1] == q[0]) + 1))
def write(name, head, data):
    with open(os.path.join(out, name), 'w', encoding='utf-8', newline='') as f: w = csv.writer(f, delimiter='\t'); w.writerow(head); w.writerows(data)
write('1-NOAH-SHEM-ALL-LINES.tsv', ['suggested_id', 'speaker', 'exact_caption', 'mission', 'where_in_code', 'existing_recording_id', 'existing_state'], ns)
# 2 essential instructions
cues = list(csv.DictReader(open(os.path.join(R, 'docs/V0.46-ACTIVE-CUES.tsv'), encoding='utf-8'), delimiter='\t'))
ess = [[c['speaker'], c['final_caption'], c['mission'], c['trigger']] for c in cues if c['audit_status'] in ('blocked', 'prior_block')]
for i, q in enumerate(ess): q.insert(0, 'r05.guide.%02d' % (i + 1))
write('2-ESSENTIAL-INSTRUCTIONS.tsv', ['suggested_id', 'speaker', 'exact_caption', 'mission', 'trigger'], ess)
# 3 learning cards
edu = []
for r in rows:
    if 'ark-residents' in r['source'] and r['state'] == 'no recording' and who(r) not in ('Noah', 'Shem'):
        t = r['exact_caption']
        if t in ('which is the same kind?',): continue            # a code comment, not a line
        if t == ', side by side.':
            for n in re.findall(r"name:'([a-z]+)'", open(os.path.join(R, 'src/ark-residents.js'), encoding='utf-8').read()): edu.append([r['speaker'], 'Two %s, side by side.' % n, 'answer line on the "Meet the %s" card' % n])
            continue
        fn = r['source'].split(':')[-1]; edu.append([r['speaker'], t, {'quiz': 'food game: question, or the kind word for a wrong pick, or the praise for the right one', 'foodQuiz': 'resident card: the fact, or the kind word for a wrong pick; or a food-game notice', 'meetResident': 'resident card: praise for the right pair', 'eduRounds': 'any learning card: after a wrong pick', 'HOUSE': 'family member on the ark, when greeted'}.get(fn, fn)])
for i, q in enumerate(edu): q.insert(0, 'r05.edu.%02d' % (i + 1))
write('3-LEARNING-CARDS-NO-AUDIO.tsv', ['suggested_id', 'speaker', 'exact_caption', 'where'], edu)
json.dump({'schema': 1, 'game_version': '0.46.1', 'key': 'speaker + exact_caption (the game matches on these, character for character, emoji included)', 'noah_shem': [dict(zip(['id', 'speaker', 'text', 'mission', 'where', 'existing_id', 'existing_state'], q)) for q in ns], 'essential_instructions': [dict(zip(['id', 'speaker', 'text', 'mission', 'trigger'], q)) for q in ess], 'learning_cards': [dict(zip(['id', 'speaker', 'text', 'where'], q)) for q in edu]}, open(os.path.join(out, 'manifest.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
from collections import Counter
c = Counter((q[1], q[6]) for q in ns)
open(os.path.join(out, 'README.md'), 'w', encoding='utf-8').write("""# Little Light · Noah · consolidated recording manifest (game v0.46.1)

Everything still to record for the Noah chapter, in three lists. The key is **speaker + exact caption**: the game matches a recording to a line character for character, emoji and punctuation included. Put the caption in `text`; a different reading script (for example "sheep picture" for 🐑) goes in `spoken_text`, as in Pack 04. `suggested_id` is only a suggestion (`r05.` = the next pack).

## 1-NOAH-SHEM-ALL-LINES.tsv — %d lines (Noah %d, Shem %d)
Every line Noah or Shem can say in ordinary play, for a complete recast. `existing_recording_id` and `existing_state` show what each line has today; all of them would be replaced so each character has one voice. Lines in the game now keep playing until a replacement is approved.

%s

## 2-ESSENTIAL-INSTRUCTIONS.tsv — %d lines
Storyteller instructions and hints a child who cannot read needs, with no recording at all. Mostly the N03 stall jobs.

## 3-LEARNING-CARDS-NO-AUDIO.tsv — %d lines
Learning-card questions, facts, kind corrections and praise with no recording, plus one family greeting. "Two <animals>, side by side." is written out once per animal.

## Left out on purpose
Developer, loading, backup and grown-up screens. Chores that ordinary play no longer has (three-press stroking, goat water and deer bin in the flood, the loose basket). One old Shem line only the older automated checks can reach. Notices and storybook lines already covered by Packs 03 and 04.

## To deliver
One MP3 per line, a `manifest.patch.json` in the Pack 04 shape (entries + exactTextIndex, `path`, `sha256`), and a `SHA256SUMS.txt`. Nothing is approved on arrival; every clip goes behind the trial switch until Mike has listened.
""" % (len(ns), sum(1 for q in ns if q[1] == 'Noah'), sum(1 for q in ns if q[1] == 'Shem'), '\n'.join('- %s, %s: %d' % (k[0], k[1], v) for k, v in sorted(c.items())), len(ess), len(edu)))
zp = os.path.join(R, 'docs/Little-Light-Noah-Recording-Manifest.zip')
with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(os.listdir(out)): z.write(os.path.join(out, f), 'Little-Light-Noah-Recording-Manifest/' + f)
print(len(ns), dict(c), len(ess), len(edu), os.path.getsize(zp))
