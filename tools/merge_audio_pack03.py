#!/usr/bin/env python3
"""Merges Audio Pack 03 into assets/audio, append-only.  python3 tools/merge_audio_pack03.py <unpacked pack folder>
- every file is checked against the pack's SHA256SUMS and the sha256 in its manifest entry before it is copied
- only new paths and new keys are added; an existing path with different content, or an existing key, stops the merge
- an exact-caption mapping that already exists is kept as it is (the new clip is still shipped for audition under its own id)
- the patch itself is kept beside the manifest as pack03.manifest.patch.json; it is never the active manifest
Running it twice changes nothing."""
import hashlib, json, os, shutil, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); DST = os.path.join(R, 'assets/audio'); P = os.path.abspath(sys.argv[1])
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
sums = {}
for line in open(os.path.join(P, 'docs/SHA256SUMS.txt')):
    h, name = line.split(None, 1); sums[name.strip().lstrip('*')] = h
bad = [n for n, h in sums.items() if not os.path.exists(os.path.join(P, n)) or sha(os.path.join(P, n)) != h]
assert not bad, ('hash mismatch', bad[:5])
patch = json.load(open(os.path.join(P, 'assets/audio/manifest.patch.json'))); man_p = os.path.join(DST, 'manifest.json'); man = json.load(open(man_p))
added = kept = copied = same = 0; collide = []
for k, e in patch['entries'].items():
    assert k.startswith('p03.'), ('not in the p03 namespace', k)
    src = os.path.join(P, 'assets/audio', e['path']); assert os.path.exists(src), ('file missing', e['path']); assert sha(src) == e['sha256'] == sums['assets/audio/' + e['path']], ('sha', k)
    dst = os.path.join(DST, e['path'])
    if os.path.exists(dst): assert sha(dst) == e['sha256'], ('a different file is already at', e['path']); same += 1
    else: shutil.copyfile(src, dst); copied += 1
    if k in man['entries']: assert man['entries'][k] == e, ('key exists with different content', k); kept += 1
    else: man['entries'][k] = e; added += 1
for t, k in patch.get('exactTextIndex', {}).items():
    if t in man['exactTextIndex'] and man['exactTextIndex'][t] != k: collide.append((t, man['exactTextIndex'][t], k))
    else: man['exactTextIndex'][t] = k
open(man_p, 'w').write(json.dumps(man, indent=2, ensure_ascii=False) + '\n'); shutil.copyfile(os.path.join(P, 'assets/audio/manifest.patch.json'), os.path.join(DST, 'pack03.manifest.patch.json'))
os.makedirs(os.path.join(R, 'assets/audio-pack-03'), exist_ok=True)
for f in ('START-HERE.md', 'PROMPT-TO-CLAUDE.txt', 'audition.html', 'docs/INTEGRATION.md', 'docs/SOUND-MAP.md', 'docs/CUE-STATUS.tsv', 'docs/EDUCATION-AUDIO-MAP.tsv', 'docs/clip-metrics.csv', 'docs/summary.json', 'docs/SHA256SUMS.txt'):
    os.makedirs(os.path.dirname(os.path.join(R, 'assets/audio-pack-03', f)), exist_ok=True); shutil.copyfile(os.path.join(P, f), os.path.join(R, 'assets/audio-pack-03', f))
print(f'hashes ok: {len(sums)} files. entries added {added}, already there {kept}. files copied {copied}, already there {same}.')
print(f'exact-caption mappings kept on the earlier recording: {len(collide)}'); [print('   ', c) for c in collide]
