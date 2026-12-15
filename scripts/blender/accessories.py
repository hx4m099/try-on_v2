"""Original TryOn accessory prototypes. Coordinates in metres, forward -Y."""
import bpy as b, math as m, os
from math import pi,sin,cos
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=7
scene.cycles.use_denoising=False
scene.render.resolution_x=scene.render.resolution_y=1600
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=94
scene.world=b.data.worlds.new('Studio')
scene.world.color=(.55,.55,.55)
from mathutils import Vector
def aim(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for loc,power in [((-.4,-.4,.5),9),((.4,.2,.3),6)]:
 b.ops.object.light_add(type='AREA',location=loc)
 l=b.context.object;l.data.energy=power;l.data.size=.35;aim(l)
b.ops.object.camera_add()
cam=b.context.object;scene.camera=cam
cam.data.type='ORTHO';cam.data.clip_start=.01
def mat(name,rgb,metal=0):
 a=b.data.materials.new(name);a.diffuse_color=(*rgb,1);a.metallic=metal;a.roughness=.27;return a
black=mat('Graphite',(.019,.018,.019),.25)
gold=mat('Copper',(.53,.25,.095),.85)
glass=mat('Smoke',(.044,.062,.07),.62)
cloth=mat('Canvas',(.057,.063,.076))
cloth.roughness=.88
def mesh(v,f,material,thick=0):
 me=b.data.meshes.new('Form');me.from_pydata(v,[],f);me.update()
 o=b.data.objects.new('Piece',me);scene.collection.objects.link(o)
 me.materials.append(material)
 for p in me.polygons:p.use_smooth=True
 if thick:o.modifiers.new('Edge','SOLIDIFY').thickness=thick
def wire(pts,r,material,closed=False):
 c=b.data.curves.new('Wire','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3
 s=c.splines.new('POLY');s.points.add(len(pts)-1)
 for p,v in zip(s.points,pts):p.co=(*v,1)
 s.use_cyclic_u=closed
 o=b.data.objects.new('Trim',c);scene.collection.objects.link(o);c.materials.append(material)
def grid(fn,n,k,material):
 mesh([fn(i/n,j/k) for j in range(k+1) for i in range(n+1)],[(i,i+1,i+n+2,i+n+1) for j in range(k) for i in range(j*(n+1),j*(n+1)+n)],material,.0016)
def specs(idx):
 metal=idx in (0,2)
 frame=gold if metal else black
 r=.0011 if metal else .0025
 def power(x):return m.copysign(abs(x)**[.88,.56,1,.42,.72,.64][idx],x)
 for sign in [-1,1]:
  pts=[]
  for i in range(96):
   a=i*pi/48;x=power(cos(a));z=power(sin(a))
   h=[.024,.02,.024,.024,.02,.017][idx]
   pts.append((sign*(.033+.026*x),.006*x*x+.004*x,h*z+(.008*x if idx==4 else .004*x if idx in (0,5) else 0)))
  wire(pts,r,frame,True)
  mesh(pts+[(sign*.033,-.002,0)],[(i,(i+1)%96,96) for i in range(96)],glass,.0009)
  wire([(sign*x,y,z) for x,y,z in [(.055,.007,.012),(.066,.011,.012),(.069,.035,.011),(.071,.106,.009),(.071,.123,.005),(.07,.14,-.011)]],r,frame)
  wire([(sign*.071,.108,.009),(sign*.071,.123,.005),(sign*.07,.14,-.011)],.0023,black)
 wire([(.009*cos(i*pi/24),.001,.006+.005*sin(i*pi/24)) for i in range(25)],r,frame)
 if idx in (0,5):wire([(-.018,0,.017),(.018,0,.017)],r,frame)
def hat(idx):
 def crown(u,t):
  angle=u*2*pi;theta=t*pi/2
  r=cos(theta)**(.48 if idx in (1,2) else .8)
  if idx==4:r*=1+.32*sin(theta*2)
  return (.086*r*cos(angle),.097*r*sin(angle),(.084 if idx==4 else .118)*sin(theta))
 grid(crown,96,32,cloth)
 for i in range(6):wire([crown(i/6,j/32) for j in range(33)],.0009,black)
 wire([crown(i/96,0) for i in range(96)],.002,black,True)
 if idx<4:
  def visor(u,t):
   a=(u-.5)*(2*pi if idx==2 else 2.34)
   ext=.045 if idx==2 else .075*(1-(2*u-1)**4)
   return ((.086+t*ext*.52)*sin(a),-(.097+t*ext)*cos(a),-.005-t*(.038 if idx==2 else .006 if idx==1 else .023)+(.009*cos(2*a) if idx in (0,3) else 0))
  grid(visor,96,10,cloth);wire([visor(i/96,1) for i in range(97)],.0016,black)
 if idx==5:
  grid(lambda u,t:(.088*cos(2*pi*u),.099*sin(2*pi*u),t*.046),120,6,cloth)
  for j in range(120):
   a=j*pi/60;wire([(.088*cos(a),.099*sin(a),z) for z in [0,.046]],.001,black)
for idx,slug in enumerate(['aviador','wayfarer','redondas','cuadradas','ojo-de-gato','deportivas','beisbol','snapback','bucket','trucker','boina','lana']):
 for o in list(scene.objects):
  if o.type=='MESH':b.data.objects.remove(o,do_unlink=True)
 (specs if idx<6 else hat)(idx%6)
 b.ops.object.select_all(action='DESELECT')
 for o in scene.objects:
  if o.type in ('MESH','CURVE'):o.select_set(True);b.context.view_layer.objects.active=o
 b.ops.object.convert(target='MESH')
 folder=os.path.abspath('public/catalogo/'+slug);os.makedirs(folder,exist_ok=True)
 b.ops.export_scene.gltf(filepath=folder+'/modelo.glb',use_selection=True)
 cam.data.ortho_scale=.176 if idx<6 else .32
 for i,x in enumerate([.15,.8]):
  cam.location=(x,-1,.24 if idx<6 else .35);aim(cam);cam.data.shift_y=.095 if idx>=6 else .07
  scene.render.filepath=folder+'/'+str(i)+'.webp';b.ops.render.render(write_still=True)
