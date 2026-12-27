import sys,json,struct
for f in sys.argv[1:]:
    d=open(f,'rb').read()
    magic,ver,length=struct.unpack('<4sII',d[:12])
    clen,ctype=struct.unpack('<I4s',d[12:20]);j=json.loads(d[20:20+clen])
    print('==',f,magic,ver,length)
    print(' generator',j.get('asset'))
    print(' scenes',len(j.get('scenes',[])),'nodes',len(j.get('nodes',[])),'meshes',len(j.get('meshes',[])),'skins',len(j.get('skins',[])),'anims',[(a.get('name'),len(a.get('channels',[]))) for a in j.get('animations',[])])
    print(' materials',[(m.get('name'),list(m.get('pbrMetallicRoughness',{}).keys())) for m in j.get('materials',[])])
    print(' images',[(i.get('mimeType'),i.get('uri','')[:30]) for i in j.get('images',[])],'textures',len(j.get('textures',[])))
    print(' extensions',j.get('extensionsUsed'),j.get('extensionsRequired'))
    acc=j.get('accessors',[]);bv=j.get('bufferViews',[])
    for m in j.get('meshes',[]):
        for p in m['primitives']:
            a=acc[p['attributes']['POSITION']];idx=acc[p['indices']]['count'] if 'indices' in p else a['count']
            print('  mesh',m.get('name'),'verts',a['count'],'tris',idx//3,'min',[round(v,2) for v in a['min']],'max',[round(v,2) for v in a['max']],'attrs',list(p['attributes'].keys()))
    for im in j.get('images',[]):
        if 'bufferView' in im: print('  image bytes',bv[im['bufferView']]['byteLength'])
    print(' root nodes',[ (j['nodes'][n].get('name'),j['nodes'][n].get('scale'),j['nodes'][n].get('rotation')) for n in j['scenes'][0]['nodes']])
