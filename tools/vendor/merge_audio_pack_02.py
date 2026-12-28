#!/usr/bin/env python3
"""Validate and merge Pack 02 into the existing project assets/audio. No runtime changes."""
import argparse, pathlib, json, hashlib, shutil, os, tempfile
ap=argparse.ArgumentParser();ap.add_argument('project',type=pathlib.Path);ap.add_argument('--apply',action='store_true');args=ap.parse_args()
src=pathlib.Path(__file__).resolve().parents[1]/'assets/audio'; dest=args.project.resolve()/'assets/audio'
old_file=dest/'manifest.json'; old=json.loads(old_file.read_text()); patch=json.loads((src/'manifest.patch.json').read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def safe(root,rel):
 p=(root/rel).resolve()
 if not p.is_relative_to(root.resolve()):raise ValueError('unsafe path '+rel)
 return p
for id,e in patch['entries'].items():
 if id in old['entries'] and old['entries'][id]!=e:raise ValueError('cue collision: '+id)
 if 'path' not in e:continue
 p=safe(src,e['path']);q=safe(dest,e['path'])
 assert p.is_file() and sha(p)==e['sha256'],id
 if q.exists() and sha(q)!=e['sha256']:raise ValueError('file collision: '+str(q))
for k,v in patch['exactTextIndex'].items():
 if v not in patch['entries'] or not patch['entries'][v].get('path'):raise ValueError('invalid cue alias: '+k)
 if k in old['exactTextIndex'] and old['exactTextIndex'][k]!=v:raise ValueError('index collision: '+k)
print('Validated',sum(bool(e.get('path')) for e in patch['entries'].values()),'new files; preserved existing entries:',len(old['entries']))
if args.apply:
 for e in patch['entries'].values():
  if 'path' in e:
   q=safe(dest,e['path']);q.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(safe(src,e['path']),q)
 old['entries'].update(patch['entries']);old['exactTextIndex'].update(patch['exactTextIndex'])
 old['pack']='Little Light Audio Packs 01 + 02';old['review_status']='candidate; Mike must approve listening before release'
 tmp=old_file.with_suffix('.tmp');tmp.write_text(json.dumps(old,indent=2,ensure_ascii=False)+'\n');os.replace(tmp,old_file)
 print('Merged manifest; existing slices.json untouched. Integrate only after checkpoint approval.')
else:print('Dry run only; use --apply on the designated audio development branch.')
