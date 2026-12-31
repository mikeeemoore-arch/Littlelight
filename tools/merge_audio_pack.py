#!/usr/bin/env python3
"""Merges a later audio pack (Pack 04 onwards) into assets/audio, append-only.   python3 tools/merge_audio_pack.py <unpacked pack folder> <namespace, e.g. p04> <two-digit pack number, e.g. 04>
Same rules as the Pack 03 importer:
- every file is checked against the pack's SHA256SUMS.txt and the sha256 in its manifest entry before it is copied
- only MP3s named by the patch are copied (a pack's review-only folder is never touched)
- only new paths and new keys are added; an existing path with different content, an existing id, or an existing speaker|caption key stops with a report and changes nothing
- the patch is kept beside the manifest as pack<NN>.manifest.patch.json; the build ships these ids as candidates only
Running it twice changes nothing."""
import hashlib, json, os, shutil, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); DST = os.path.join(R, 'assets/audio'); P = os.path.abspath(sys.argv[1]); NS = sys.argv[2] + '.'; NN = sys.argv[3]
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
sums = {}
for line in open(os.path.join(P, 'SHA256SUMS.txt'), encoding='utf-8'):
    if line.strip(): h, name = line.rstrip('\n').split('  ', 1); sums[name] = h
bad = [n for n, h in sums.items() if not os.path.exists(os.path.join(P, n)) or sha(os.path.join(P, n)) != h]
assert not bad, ('hash mismatch', bad[:5])
patch = json.load(open(os.path.join(P, 'assets/audio/manifest.patch.json'), encoding='utf-8')); man_p = os.path.join(DST, 'manifest.json'); man = json.load(open(man_p, encoding='utf-8'))
conflicts = []
for k, e in patch['entries'].items():
    if not k.startswith(NS): conflicts.append(('outside the namespace', k))
    src = os.path.join(P, 'assets/audio', e['path'])
    if not os.path.exists(src) or sha(src) != e['sha256'] or sums.get('assets/audio/' + e['path']) != e['sha256']: conflicts.append(('file or hash', k))
    dst = os.path.join(DST, e['path'])
    if os.path.exists(dst) and sha(dst) != e['sha256']: conflicts.append(('a different file is already at', e['path']))
    if k in man['entries'] and man['entries'][k] != e: conflicts.append(('id exists with different content', k))
for t, k in patch.get('exactTextIndex', {}).items():
    if t in man['exactTextIndex'] and man['exactTextIndex'][t] != k: conflicts.append(('caption already has a recording', t, man['exactTextIndex'][t], k))
if conflicts:
    print('CONFLICTS, nothing changed:'); [print('   ', c) for c in conflicts]; sys.exit(1)
added = copied = 0
for k, e in patch['entries'].items():
    dst = os.path.join(DST, e['path'])
    if not os.path.exists(dst): shutil.copyfile(os.path.join(P, 'assets/audio', e['path']), dst); copied += 1
    if k not in man['entries']: man['entries'][k] = e; added += 1
for t, k in patch.get('exactTextIndex', {}).items(): man['exactTextIndex'][t] = k
open(man_p, 'w', encoding='utf-8').write(json.dumps(man, indent=2, ensure_ascii=False) + '\n'); shutil.copyfile(os.path.join(P, 'assets/audio/manifest.patch.json'), os.path.join(DST, 'pack%s.manifest.patch.json' % NN))
print(f'hashes ok: {len(sums)} files. entries added {added} of {len(patch["entries"])}. files copied {copied}. caption keys {len(patch.get("exactTextIndex", {}))}. conflicts 0.')
