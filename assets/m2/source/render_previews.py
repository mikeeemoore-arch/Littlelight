import bpy, pathlib, sys, math
from mathutils import Vector
R=pathlib.Path(__file__).resolve().parents[1]
kind=sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def load(p,xyz=(0,0,0),yaw=0):
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/p));new=set(bpy.data.objects)-before
 # apply group transform to all imported root nodes
 for o in new:
  if o.parent is None:
   o.location+=Vector((xyz[0],-xyz[2],xyz[1]));o.rotation_euler.z+=yaw
 return new
def setcam(pos,target,lens=30):
 data=bpy.data.cameras.new('Camera');o=bpy.data.objects.new('Camera',data);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();scene.camera=o;data.lens=lens;data.clip_end=2000
def light(pos,target,power,color=(1,.79,.60),size=4,type='AREA'):
 d=bpy.data.lights.new('Light',type);d.energy=power;d.color=color
 if type=='AREA':d.size=size
 o=bpy.data.objects.new('Light',d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def world(color,power):
 w=bpy.data.worlds.new('World');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(*color,1);w.node_tree.nodes['Background'].inputs[1].default_value=power;scene.world=w
def ground():
 bpy.ops.mesh.primitive_plane_add(size=200);o=bpy.context.object;o.location.z=-.015;m=bpy.data.materials.new('Background clay');m.diffuse_color=(.23,.25,.21,1);o.data.materials.append(m)
if kind in ['animals','supplies','family','observation']:
 load('world/ark_'+kind+'.glb')
 if kind=='animals':
  setcam((-18,1.3,2.0),(5,-3.0,1.35),24)
  for i,x in enumerate([-12,0,12]):
   for p,xyz in [('bedding_mat',(x-1,7.7,0)),('trough_full',(x+2.95,6.75,0))]:
    load('props/mobile/'+p+'.glb',(xyz[0],xyz[2],xyz[1]))
  for i,x in enumerate([-12,0,12]):
   # Preview gates in opened position; actual transforms from layout
   load('props/full/gate.glb',(x-1.04,0,3.45),math.pi/2)
 elif kind=='supplies':
  setcam((-15,1.9,2.05),(6,-5.1,1.35),24)
  for x,prop in [(-12,'grain_bag'),(0,'fruit_basket'),(12,'water_jug')]:
   for dx in [-.65,.65]:load('props/mobile/'+prop+'.glb',(x+dx,.53,-4.9))
 elif kind=='family':setcam((-16,1.0,1.9),(5,-5.3,1.4),26);load('characters/mobile/noahs_wife.glb',(0,0,1.8))
 else:
  setcam((3.9,3.5,2.2),(-.5,-4.0,1.70),31);load('characters/full/dove.glb',(0,1.40,3.62))
 for x in range(-46,48,6):light((x,0,3.5),(x,0,0),180,(1,.78,.51),4)
 if kind=='observation':light((0,-5.0,3.4),(0,0,1.5),600,(.60,.79,1),5)
 world((.65,.50,.38),.30)
elif kind=='characters':
 import json
 names=['noahs_wife','shem','shem_wife','ham','ham_wife','japheth','japheth_wife']
 for i,n in enumerate(names):load('characters/full/'+n+'.glb',((i-3)*.82,0,0))
 ground();setcam((.05,-9,2.55),(0,0,.87),42)
 # Blender import +Z glTF front becomes -Y Blender -> faces camera
 world((.62,.72,.85),.65);light((-3,-5,6),(0,0,1),1100,(1,.83,.62),5);light((3,-1,3),(0,0,1),460,(.74,.85,1),4)
elif kind=='birds':
 load('characters/full/dove.glb',(-.55,0,0));load('characters/full/raven.glb',(.55,0,0))
 ground();setcam((.28,-2.5,1.32),(0,0,.22),49);world((.62,.72,.85),.65);light((-1,-2,3),(0,0,0),230,(1,.88,.70),2)
elif kind=='landing':
 load('world/dry_land_mobile.glb');load('source/m1-hull-source.glb',(0,.35,0));load('world/ark_completed_roof_mobile.glb',(0,.35,0));load('props/full/seedling.glb',(19,1,47))
 setcam((30,-63,15),(0,-1,8),29);world((.68,.78,.95),.70);light((30,-45,80),(0,0,0),3,(1,.87,.68),1,'SUN')
elif kind=='flood':
 load('world/flood_sea_mobile.glb');load('source/m1-hull-source.glb',(0,-4.4,0));load('world/ark_completed_roof_mobile.glb',(0,-4.4,0))
 setcam((65,-81,21),(0,0,4),33);world((.49,.60,.74),.65);light((30,-45,80),(0,0,0),2,(.76,.86,1),1,'SUN')
else:
 raise ValueError(kind)
scene.render.engine='CYCLES';scene.cycles.samples=10;scene.cycles.use_denoising=False
scene.render.resolution_x=1000;scene.render.resolution_y=560;scene.render.resolution_percentage=100
scene.render.threads_mode='FIXED';scene.render.threads=6
scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=92
scene.render.filepath=str(R/'previews'/f'{kind}.jpg');bpy.ops.render.render(write_still=True)
