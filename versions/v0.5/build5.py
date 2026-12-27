import base64,json
R='/home/claude/ark/'
shell=open(R+'shell5.html').read().replace('%%GAME%%',open(R+'game5.js').read())
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
data="<script>/* embedded game data: terrain heights and colliders, the valley scene, and the four rigged characters */\nwindow.LL_DATA="+open(R+'lldata.json').read()+";\nwindow.LL_VALLEY=\""+b(R+'valley.glb')+"\";\nwindow.LL_MODELS={"+",".join(f'{n}:"{b(R+"models_rig/"+n+".glb")}"' for n in ['explorer','noah','sheep','rabbit'])+"};</script>\n"
o='<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
assert shell.count(o)==1
open(R+'index5.html','w').write(shell.replace(o,data+o));open(R+'src5_nodata.html','w').write(shell);print('built',round((len(shell)+len(data))/1e6,2),'MB')
