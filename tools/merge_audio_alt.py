#!/usr/bin/env python3
"""Adds an ALTERNATE VOICE SET (Pack 05: Noah 2 and Shem 1) beside the catalogue without merging it.   python3 tools/merge_audio_alt.py <unpacked pack folder> <two-digit pack number>
An alternate set records lines that may already have a recording, so it must never enter assets/audio/manifest.json: that index allows one recording per speaker|caption.
Its patch is kept whole as assets/audio/pack<NN>.alt.patch.json and the build turns it into a separate trial-only index.
- every file is checked against the pack's SHA256SUMS.txt and the sha256 in its entry before it is copied; only the MP3s the patch names are copied
- an id that already exists in the catalogue or in another alternate set, a file of the same name with different bytes, or two entries for one key stops with a report and changes nothing
- manifest.json, approved.json and every existing file are left untouched.   Running it twice changes nothing."""
import glob, hashlib, json, os, shutil, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); DST = os.path.join(R, 'assets/audio'); P = os.path.abspath(sys.argv[1]); NN = sys.argv[2]
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
sums = {}
for line in open(os.path.join(P, 'SHA256SUMS.txt'), encoding='utf-8'):
    if line.strip(): h, name = line.rstrip('\n').split('  ', 1); sums[name] = h
bad = [n for n, h in sums.items() if not os.path.exists(os.path.join(P, n)) or sha(os.path.join(P, n)) != h]
assert not bad, ('hash mismatch', bad[:5])
patch = json.load(open(os.path.join(P, 'assets/audio/manifest.patch.json'), encoding='utf-8')); man = json.load(open(os.path.join(DST, 'manifest.json'), encoding='utf-8'))
others = {}
for f in glob.glob(os.path.join(DST, 'pack[0-9][0-9].alt.patch.json')):
    if not f.endswith('pack%s.alt.patch.json' % NN): others.update(json.load(open(f, encoding='utf-8'))['entries'])
conflicts = []; keys = {}
for k, e in patch['entries'].items():
    src = os.path.join(P, 'assets/audio', e['path'])
    if not os.path.exists(src) or sha(src) != e['sha256'] or sums.get('assets/audio/' + e['path']) != e['sha256']: conflicts.append(('file or hash', k))
    if k in man['entries'] or k in others: conflicts.append(('id already exists', k))
    dst = os.path.join(DST, e['path'])
    if os.path.exists(dst) and sha(dst) != e['sha256']: conflicts.append(('a different file is already at', e['path']))
    if any(z.get('path') == e['path'] for z in man['entries'].values()): conflicts.append(('path belongs to a catalogue entry', e['path']))
for t, k in patch['exactTextIndex'].items():
    e = patch['entries'].get(k)
    if not e or t != e['speaker'] + '|' + e['text']: conflicts.append(('key does not equal speaker|text of its entry', t, k))
    if t in keys: conflicts.append(('two takes for one key', t))
    keys[t] = k
if conflicts:
    print('CONFLICTS, nothing changed:'); [print('   ', c) for c in conflicts]; sys.exit(1)
copied = 0
for k, e in patch['entries'].items():
    dst = os.path.join(DST, e['path'])
    if not os.path.exists(dst): shutil.copyfile(os.path.join(P, 'assets/audio', e['path']), dst); copied += 1
out = os.path.join(DST, 'pack%s.alt.patch.json' % NN); new = json.dumps(patch, indent=2, ensure_ascii=False) + '\n'; same = os.path.exists(out) and open(out, encoding='utf-8').read() == new
if not same: open(out, 'w', encoding='utf-8').write(new)
over = [t for t in patch['exactTextIndex'] if t in man['exactTextIndex']]
print(f'hashes ok: {len(sums)} files. alternate takes {len(patch["entries"])}. files copied {copied}. index {"unchanged" if same else "written"}. keys that also have a catalogue recording (kept as the fallback): {len(over)}. catalogue untouched. conflicts 0.')
