import base64
R='/home/claude/ark/'
shell=open(R+'shell10.html').read().replace('%%GAME%%',open(R+'game10.js').read()).replace('%%NAV%%',open(R+'nav6.js').read()).replace('%%MOTION%%',open(R+'motion7.js').read())
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
data="<script>/* embedded game data: the world placement file, the valley scene, and the four rigged characters */\nwindow.LL_WORLD="+open(R+'world6.json').read()+";\nwindow.LL_VALLEY=\""+b(R+'world.glb')+"\";\nwindow.LL_MODELS={"+",".join(f'{n}:"{b(R+"models_rig/"+n+".glb")}"' for n in ['explorer','noah','sheep','rabbit'])+"};</script>\n"
assert shell.count('%%DATA%%')==1
open(R+'index10.html','w').write(shell.replace('%%DATA%%',data));print('built',round((len(shell)+len(data))/1e6,2),'MB')
