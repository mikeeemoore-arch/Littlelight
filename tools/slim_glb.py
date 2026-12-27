# Rebuild each GLB with only its mesh data and a resized base-colour texture (drops normal / roughness maps).
import sys,json,struct,io
from PIL import Image
src,dst,size=sys.argv[1],sys.argv[2],int(sys.argv[3])
d=open(src,'rb').read();clen=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+clen]);bo=20+clen;blen=struct.unpack('<I',d[bo:bo+4])[0];bin_=d[bo+8:bo+8+blen]
bv=j['bufferViews'];mat=[m for m in j['materials'] if 'baseColorTexture' in m.get('pbrMetallicRoughness',{})][0];pbr=mat['pbrMetallicRoughness']
img=j['images'][j['textures'][pbr['baseColorTexture']['index']]['source']]
v=bv[img['bufferView']];im=Image.open(io.BytesIO(bin_[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')
print(src,'base colour',im.size,end=' ')
im=im.resize((size,size),Image.LANCZOS);o=io.BytesIO();im.save(o,'JPEG',quality=86);jpg=o.getvalue()
used=sorted({a['bufferView'] for a in j['accessors'] if 'bufferView' in a});remap={};out=bytearray();nbv=[]
for i in used:
    b=bv[i];off=b.get('byteOffset',0);chunk=bin_[off:off+b['byteLength']]
    while len(out)%4:out.append(0)
    nb=dict(b);nb['byteOffset']=len(out);nb['buffer']=0;out+=chunk;remap[i]=len(nbv);nbv.append(nb)
for a in j['accessors']:
    if 'bufferView' in a:a['bufferView']=remap[a['bufferView']]
while len(out)%4:out.append(0)
nbv.append({'buffer':0,'byteOffset':len(out),'byteLength':len(jpg)});out+=jpg
while len(out)%4:out.append(0)
j['bufferViews']=nbv;j['images']=[{'mimeType':'image/jpeg','bufferView':len(nbv)-1}];j['textures']=[{'source':0,**({'sampler':0} if j.get('samplers') else {})}]
pbr['baseColorTexture']={'index':0};pbr.pop('metallicRoughnessTexture',None)
for k in ('normalTexture','occlusionTexture','emissiveTexture'):mat.pop(k,None)
for m in j['meshes']:
    for p in m['primitives']:p['attributes'].pop('TANGENT',None)
j['buffers']=[{'byteLength':len(out)}]
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((4-len(js)%4)%4)
open(dst,'wb').write(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(out))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(out),b'BIN\0')+bytes(out))
print('->',dst,round((28+len(js)+len(out))/1024),'KB')
