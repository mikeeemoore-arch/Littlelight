#!/usr/bin/env python3
"""Prepares the audio packs (01 and 02) for the game (used by both build scripts).

assets/audio/ is the pack exactly as delivered (hashes match its manifest). This tool decides what ships and writes the small
config the game reads. It ships only cues that are recorded AND not marked draft_script, so draft M2 lines cannot be played by accident.
Ambience for scenes that do not exist yet (rain, flood water) is not shipped either.

    python3 tools/audio_assets.py            list what ships
    python3 tools/audio_assets.py --measure  print where the loud parts of each effect file are (how assets/audio/slices.json was made)"""
import json, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SRC = os.path.join(R, 'assets/audio')
NOT_YET = {'amb_flood_water', 'hatch.open', 'leaf.return'}   # Audio Pack 02 cues for N05-N08
PACK2 = set(json.load(open(os.path.join(SRC, 'pack02.manifest.patch.json')))['entries'])     # every cue that arrived with Audio Pack 02
PACK3 = set(json.load(open(os.path.join(SRC, 'pack03.manifest.patch.json')))['entries']) if os.path.exists(os.path.join(SRC, 'pack03.manifest.patch.json')) else set()   # Audio Pack 03: 159 voice clips and 8 resident-animal sounds, every one a candidate
import glob as _glob
LATER = set()
AUDITION_DRAFTS = {'draft.book.n05', 'draft.book.n07', 'draft.book.n08'}   # v0.46.1: whole-page storybook recordings whose words equal the page as it reads now; shipped as candidates so they can be auditioned (the N06 draft is left out: its words differ)
for _f in sorted(_glob.glob(os.path.join(SRC, 'pack[0-9][0-9].manifest.patch.json'))):   # Pack 04 onwards: same rule as Pack 03, every clip a candidate until approved.json names it
    if int(os.path.basename(_f)[4:6]) >= 4: LATER |= set(json.load(open(_f, encoding='utf-8'))['entries'])
    if int(os.path.basename(_f)[4:6]) >= 4: PACK3 |= set(json.load(open(_f, encoding='utf-8'))['entries'])
_ap = json.load(open(os.path.join(SRC, 'approved.json'))); APPROVED = set(_ap.get('approved', [])); REJECTED = set(_ap.get('rejected', [])); TESTING = list(_ap.get('testing', []))

def config(base):
    m = json.load(open(os.path.join(SRC, 'manifest.json'))); ent = {}; skipped = []
    for k, e in m['entries'].items():
        if not e.get('path') or e.get('status') != 'draft_recorded': skipped.append((k, 'no recording')); continue
        if (e.get('draft_script') or k.startswith('draft.')) and k not in PACK3 and k not in AUDITION_DRAFTS: skipped.append((k, 'draft script, not approved')); continue   # Pack 03's clips are all marked draft: they ship, but only as candidates (below), so they can be listened to on the grown-ups page
        if k in NOT_YET: skipped.append((k, 'scene not built yet')); continue
        if k in REJECTED: skipped.append((k, 'rejected after listening')); continue
        ent[k] = {'t': e['type'], 'p': e['path'], 'd': e.get('duration') or 0}
        if (k in PACK2 or k in PACK3 or k in AUDITION_DRAFTS) and k not in APPROVED: ent[k]['c'] = 1
        if ent[k].get('c') and any(k.startswith(pre) for pre in TESTING): ent[k]['on'] = 1          # a candidate that plays in the game for everyone while it is being tested; still listed to be judged          # candidate: ships for the audition list only; not used in play until approved
        if e.get('text'): ent[k]['x'] = e['text'][:90] if k not in PACK3 else e['text']          # the whole caption for Pack 03, so each clip can be checked word for word while listening
        if e.get('speaker'): ent[k]['w'] = e['speaker']
    # v0.46: candidates from Pack 04 onwards travel as one bundle per pack (audio/packs/p04.pack) instead of one file each: the private candidate page may hold 512 files at most.
    # A clip that is later approved ships as its own file again. 'k' = [bundle, offset, length].
    off = {}
    for k in sorted(ent):
        if k in LATER and ent[k].get('c'):
            pk = 'packs/' + k.split('.')[0] + '.pack'; n = os.path.getsize(os.path.join(SRC, ent[k]['p'])); ent[k]['k'] = [pk, off.get(pk, 0), n]; off[pk] = off.get(pk, 0) + n
    text = {k: v for k, v in m['exactTextIndex'].items() if v in ent}
    # v0.47: alternate voice sets (Pack 05: Noah 2, Shem 1). Kept OUT of the catalogue index: the same speaker|caption may already have a recording, which stays the fallback.
    # Each take is a candidate marked with its set ('a'); the game uses it only with the trial switch on AND that set chosen. One bundle per set.
    alt = {}
    for f in sorted(_glob.glob(os.path.join(SRC, 'pack[0-9][0-9].alt.patch.json'))):
        name = 'p' + os.path.basename(f)[4:6]; pj = json.load(open(f, encoding='utf-8')); idx = {}; o = 0
        for k in sorted(pj['entries']):
            e = pj['entries'][k]; assert k not in ent, ('alternate id clashes with the catalogue', k); n = os.path.getsize(os.path.join(SRC, e['path']))
            ent[k] = {'t': 'voice', 'p': e['path'], 'd': round(e.get('duration', 0), 2), 'c': 1, 'a': name, 'x': e['text'], 'w': e['speaker'], 'k': ['packs/' + name + '.alt.pack', o, n]}; o += n
        for t, k in pj['exactTextIndex'].items(): idx[t] = k
        alt[name] = idx
    sl = json.load(open(os.path.join(SRC, 'slices.json'))); sl.pop('_note', None)
    w = json.load(open(os.path.join(R, 'assets/world/world-placement.json')))
    return {'base': base, 'entries': ent, 'text': text, 'alt': alt, 'slices': {k: v for k, v in sl.items() if k in ent}, 'roads': w.get('roads', [])}, skipped

def files():
    """relative path -> absolute path of every audio file that ships"""
    c, _ = config(''); return {e['p']: os.path.join(SRC, e['p']) for e in c['entries'].values() if not e.get('k')}

def packs():
    """bundle path -> the files it is made of, in offset order"""
    c, _ = config(''); out = {}
    for k in sorted(c['entries']):
        e = c['entries'][k]
        if e.get('k'): out.setdefault(e['k'][0], []).append(os.path.join(SRC, e['p']))
    return out

if __name__ == '__main__':
    if '--measure' in sys.argv:
        import wave, numpy as np
        for name in sorted(os.listdir(os.path.join(SRC, 'sfx'))):
            w = wave.open(os.path.join(SRC, 'sfx', name)); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
            win = int(sr * .01); env = np.sqrt(np.convolve(a * a, np.ones(win) / win, 'same')); thr = max(env.max() * .12, 1e-4); on = env > thr; segs = []; i = 0
            while i < len(a):
                if on[i]:
                    j = i; gap = 0
                    while j < len(a) and gap < int(sr * .06): gap = 0 if on[j] else gap + 1; j += 1
                    segs.append((round(i / sr, 3), round((j - gap) / sr, 3))); i = j
                else: i += 1
            print(name, round(len(a) / sr, 2), 's', segs)
    else:
        c, skipped = config('audio/'); f = files(); print(len(c['entries']), 'cues ship in', len(f), 'files,', round(sum(os.path.getsize(p) for p in f.values()) / 1e6, 2), 'MB'); print('not shipped:', skipped)
