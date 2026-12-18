"""TryOn accessory models. Coordinates in metres, forward -Y."""
import bpy as b, math as m, os
from math import pi,sin,cos
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=10
scene.cycles.use_denoising=False
scene.render.resolution_x=scene.render.resolution_y=1600
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=94
scene.world=b.data.worlds.new('Studio')
scene.world.color=(.38,.38,.38)
from mathutils import Vector
def aim(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for loc,power in [((-.4,-.4,.5),9),((.4,.2,.3),6),((.11,-.55,.21),3)]:
 b.ops.object.light_add(type='AREA',location=loc)
 l=b.context.object;l.data.energy=power;l.data.shape='RECTANGLE';l.data.size=.28;l.data.size_y=.12 if power!=3 else .048;aim(l)
b.ops.object.camera_add()
cam=b.context.object;scene.camera=cam
cam.data.type='ORTHO';cam.data.clip_start=.01
def mat(name,rgb,metal=0):
 a=b.data.materials.new(name);a.diffuse_color=(*rgb,1);a.metallic=metal;a.roughness=.27;return a
black=mat('Graphite',(.019,.018,.019),.25)
gold=mat('Copper',(.53,.25,.095),.85)
glass=mat('Smoke',(.013,.024,.032),.18)
glass.roughness=.068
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
def ball(at,size,material):
 b.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=at)
 obj=b.context.object;obj.scale=size;obj.data.materials.append(material)
 for poly in obj.data.polygons:poly.use_smooth=True

def specs(idx):
 metal=idx in (0,2)
 frame=gold if metal else black
 r=[.00095,.0027,.001,.0029,.00235,.0021][idx]
 def power(x):return m.copysign(abs(x)**[.83,.62,1,.45,.73,.63][idx],x)
 for sign in [-1,1]:
  def lens(u,t):
   a=u*2*pi;x=power(cos(a))*t;z=power(sin(a))*t
   h=[.023,.020,.024,.022,.019,.016][idx]
   if idx==0:
    z=z*(1+.10*x)-.085*x-.17*z*z
   if idx==1:x*=1+.13*z
   if idx==4:z+=.39*x+.21*x*x;x*=1+.22*z
   if idx==5:z+=.12*x
   width=[.028,.027,.024,.026,.027,.029][idx]
   x*=width
   return (sign*(.033+x),x*.114+(x*x+(h*z)**2)*(10 if idx==5 else 4.3),h*z)
  wire([lens(i/96,1) for i in range(96)],r,frame,True)
  # Radial surface welded at the optical centre, without a seam through the lens.
  verts=[lens(0,0)]+[lens(i/96,j/12) for j in range(1,13) for i in range(96)]
  faces=[(0,i+1,(i+1)%96+1) for i in range(96)]
  for j in range(11):
   for i in range(96):
    k=1+96*j+i;n=1+96*j+(i+1)%96
    faces.append((k,k+96,n+96,n))
  mesh(verts,faces if sign>0 else [f[::-1] for f in faces],glass)
  # Hinge barrels, side pins, curved temples and ear tips.
  x,y,z=lens(.07,1);x=abs(x)
  wire([(sign*a,c,d) for a,c,d in [(x,y,z),(.066,y+.002,z),(.069,.034,z),(.071,.094,z),(.071,.112,z-.001),(.070,.122,z-.004),(.067,.144,z-.022)]],r,frame)
  ball((sign*.065,y+.002,z),(.0028,.003,r*1.5),frame)
  for dx in [.0625,.065]:
   ball((sign*dx,y-r+.0009,z),(.00068,.00068,.00068),gold)
  wire([(sign*.071,.098,z), (sign*.071,.112,z-.001),(sign*.070,.122,z-.004),(sign*.067,.144,z-.022)],.0024,black)
  if metal:
   wire([(sign*.008,0,.009),(sign*.009,.006,.003),(sign*.008,.009,-.003)],.00065,gold)
   ball((sign*.008,.009,-.004),(.0019,.003,.0058),pads)
 span=abs(lens(.455,1)[0])+.0014
 wire([(span*cos(i*pi/24),.0003,.005+.005*sin(i*pi/24)) for i in range(25)],r,frame)
 if idx in (0,5):
  x,y,z=lens(.36,1)
  wire([(x*u,y-.001*(1-u*u),z-.001*(1-u*u)) for u in [i/10 for i in range(-10,11)]],r,frame)
def hat(idx):
 textile=fabrics[idx]
 def crown(u,t):
  angle=u*2*pi;theta=t*pi/2
  r=max(0,cos(theta))**[.65,.49,.18,.48,.86,.73][idx]
  if idx==2:r*=1-.11*t
  if idx==4:r*=1+.42*sin(theta*2)
  if idx in (0,1,3):
   # Gather the six panels above the sweatband, leaving the bill seam fixed.
   fade=sin(theta*2)*m.exp(-theta*2.7)
   r+=fade*(.074*sin(12*angle+theta*4)+.038*cos(19*angle-theta*7))
   r-=.025*(.5+.5*cos(angle*6))**6*sin(theta*2)
  if idx!=4:
   r*=1-.011*cos(angle*6)*sin(theta*2)
   r-=.013*(.5+.5*cos(angle*6))**18*sin(theta*2)
   r+=.011*sin(angle*15+sin(angle*5)+theta*4)*sin(theta*2)*m.exp(-theta*3)
  return (.086*r*cos(angle)+(.022*t if idx==4 else 0),.097*r*sin(angle),[.108,.112,.087,.117,.076,.127][idx]*sin(theta))
 grid(crown,144,34,textile)
 if idx in (0,1,3):
  ball(crown(0,1),(.006,.006,.0035),textile)
  for i in range(6):
   u=i/6
   wire([crown(u,j/36) for j in range(37)],.00054,trim)
   for offset in (-.004,.004):
    wire([crown(u+offset,j/36) for j in range(37)],.00024,thread)
   def eye(a):return crown(u+1/12+.005*cos(a),.39+.019*sin(a))
   wire([eye(j*pi/12) for j in range(24)],.00074,thread,True)
   ball(crown(u+1/12,.39),(.0023,.0023,.0023),black)
 if idx==3:
  for sign in [-1,1]:
   for j in range(39):
    wire([crown(.75+sign*(.167+j*.0084),k/22) for k in range(22)],.00061,trim)
  for j in range(2,29):
   wire([crown(.917+k/144,j/34) for k in range(97)],.00052,trim)
 if idx==4:ball(crown(0,1),(.003,.003,.006),textile)
 wire([crown(i/96,0) for i in range(96)],.002,trim,True)
 wire([crown(i/96,.029) for i in range(96)],.00038,thread,True)
 if idx<4:
  def visor(u,t):
   a=(u-.5)*(2*pi if idx==2 else 2.16)
   if idx==2:return ((.086+.054*t)*sin(a),-(.097+.054*t)*cos(a),-.038*t+.002*sin(5*a)*t)
   # Blend the curved attachment seam into a rounded bill.
   x=.086*sin(a)
   y=-.097*cos(a)
   return (x*(1+.055*sin(t*pi)-.035*t),y-t*(.061+.009*cos(a*2)+.019*(1-cos(a))-.039*(2*u-1)**10),-.001-t*(.007 if idx==1 else .009+.036*sin(a)**2))
  grid(visor,96,12,textile)
  wire([visor(i/96,1) for i in range(97)],.0018,trim)
  for j in range(6):
   wire([visor(i/96,.94-j*.052) for i in range(97)],.00032,thread)
  if idx!=2:
   for u in [0,1]:wire([visor(u,j/24) for j in range(25)],.0016,trim)
 if idx==5:
  def knit(u,t):return (.089*cos(2*pi*u),.1*sin(2*pi*u),t*.045)
  grid(knit,120,6,textile)
  for j in range(120):
   wire([knit(j/120,t) for t in [0,1]],.00145,textile)
   wire([crown(j/120,i/24) for i in range(6,24)],.00076,textile)

pads=mat('Nose pads',(.45,.37,.26))
trim=mat('Binding',(.025,.022,.021))
thread=mat('Stitch',(.18,.16,.14))
fabrics=[mat('Twill'+str(i),rgb) for i,rgb in enumerate([(.025,.03,.046),(.078,.065,.056),(.36,.28,.18),(.048,.063,.037),(.104,.021,.028),(.22,.205,.18)])]
for fabric in fabrics:fabric.roughness=.92
def weave(fabric):
 fabric.use_nodes=True
 nodes=fabric.node_tree.nodes;link=fabric.node_tree.links.new
 shader=nodes.get('Principled BSDF')
 shader.inputs['Base Color'].default_value=fabric.diffuse_color
 shader.inputs['Roughness'].default_value=.92
 shader.inputs['Sheen Weight'].default_value=.18
 noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=170
 bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.58;bump.inputs['Distance'].default_value=.00034
 link(noise.outputs['Fac'],bump.inputs['Height']);link(bump.outputs['Normal'],shader.inputs['Normal'])
# Same CC0 studio used for the reflections in the live fitting.
scene.world.use_nodes=True
world=scene.world.node_tree
env=world.nodes.new('ShaderNodeTexEnvironment')
env.image=b.data.images.load(os.path.abspath('public/probador/materiales/estudio.webp'))
world.nodes.get('Background').inputs['Strength'].default_value=.66
world.links.new(env.outputs['Color'],world.nodes.get('Background').inputs['Color'])
for idx,slug in enumerate(['aviador','wayfarer','redondas','cuadradas','ojo-de-gato','deportivas','beisbol','snapback','bucket','trucker','boina','lana']):
 if os.getenv('ONLY') and slug not in os.getenv('ONLY').split(','):continue
 for o in list(scene.objects):
  if o.type=='MESH':b.data.objects.remove(o,do_unlink=True)
 (specs if idx<6 else hat)(idx%6)
 b.ops.object.select_all(action='DESELECT')
 for o in scene.objects:
  if o.type in ('MESH','CURVE'):o.select_set(True);b.context.view_layer.objects.active=o
 b.ops.object.convert(target='MESH')
 folder=os.path.abspath('public/catalogo/'+slug);os.makedirs(folder,exist_ok=True)
 b.context.view_layer.objects.active=next(o for o in scene.objects if o.type=='MESH')
 b.ops.object.join()
 b.ops.export_scene.gltf(filepath=folder+'/modelo.glb',use_selection=True,export_texcoords=False)
 if os.getenv('GLB_ONLY'):continue
 if idx>=6:weave(fabrics[idx-6])
 cam.data.ortho_scale=.205 if idx<6 else .354 if idx==8 else .306
 for i,x in enumerate([.19,.85] if idx<6 else [.56,-.92]):
  if os.getenv("SECOND") and i==0:continue
  cam.location=(x,-1,.19 if idx<6 else .43);aim(cam);cam.data.ortho_scale=.23 if idx<6 and i else cam.data.ortho_scale;cam.data.shift_x=.22 if idx<6 and i else .055 if idx<6 else .025 if i==0 else -.03;cam.data.shift_y=.13 if idx>=6 else .07
  scene.render.filepath=folder+'/'+str(i)+'.webp';b.ops.render.render(write_still=True)
