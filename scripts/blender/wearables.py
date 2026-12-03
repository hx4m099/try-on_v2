"""Run from repository root with blender -b -P scripts/blender/wearables.py."""
import bpy, math, os
from math import sin, cos, pi
from mathutils import Vector

for style in ['blazer','jacket','shirt','top','jogger','falda-plisada','capa-corta','glasses']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    arm=bpy.data.armatures.new('Patrón'); rig=bpy.data.objects.new('Prenda',arm)
    bpy.context.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name in ['hip','chest','head']+[side+part for side in ['L','R'] for part in ['arm','fore','thigh','shin']]:
        bone=arm.edit_bones.new(name);bone.head=(0,0,0);bone.tail=(0,0,.1)
    bpy.ops.object.mode_set(mode='OBJECT')
    def ringmesh(name, rings, accent=False):
        verts=[];faces=[];weights=[]
        for row in rings:
            for point,weight in row:
                verts.append(point);weights.append(weight)
        n=len(rings[0])
        for j in range(len(rings)-1):
            for i in range(n):
                k=(i+1)%n; a=j*n
                faces.append((a+i,a+k,a+n+k,a+n+i))
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
        obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
        mat=bpy.data.materials.new('Trim' if accent else 'Fabric');mat.diffuse_color=(.22,.20,.19,1);mat.roughness=.87
        obj.data.materials.append(mat)
        for p in mesh.polygons:p.use_smooth=True
        for i,w in enumerate(weights):
            for key,val in w.items():
                group=obj.vertex_groups.get(key) or obj.vertex_groups.new(name=key)
                group.add([i],val,'REPLACE')
        mod=obj.modifiers.new('Patron articulado','ARMATURE');mod.object=rig;obj.parent=rig
    angles=[i*2*pi/64 for i in range(64)]
    if style=='glasses':
        for sign in [-1,1]:
            ringmesh('Aro',[[((sign*.034+(.032+r)*cos(a),-.01+y,(.022+r)*sin(a)),{'head':1}) for a in angles] for r,y in [(0,0),(.003,-.003),(.004,.001),(0,.003),(0,0)]],True)
        ringmesh('Puente',[[((x,-.01+.002*cos(a),.002*sin(a)),{'head':1}) for a in angles] for x in [-.008,.008]],True)
    else:
        skirt=style=='falda-plisada'; cape=style=='capa-corta'
        hem=-.48 if skirt else (.12 if style=='top' else -.08)
        rows=[(hem,.33 if skirt or cape else .205,.195 if skirt or cape else .145),(.015,.17 if skirt else .19,.13)]
        if not skirt:rows += [(.20,.176,.13),(.40,.225,.151),(.49,.224,.107),(.515,.083,.080)]
        for_trim=[]
        rings=[]
        for z,rx,ry in rows:
            row=[]
            for a in angles:
                t=0 if skirt else max(0,min(1,z/.48))
                fold=.008*cos((20 if skirt else 8)*a)*(1-t)
                row.append((((rx+fold)*cos(a),(ry+fold)*sin(a),z),{'hip':1-t,'chest':t}))
            rings.append(row)
        ringmesh('Cuerpo',rings)
        if not skirt:
            ringmesh('Cuello',[[((r*cos(a),r*.9*sin(a),z),{'chest':1}) for a in angles] for r,z in [(.085,.510),(.084,.529)]],True)
        if style in ['blazer','jacket','shirt']:
            # Narrow front placket, lapel piping and centre-back seam conform to the shell.
            for sign in [-1,1]:
                lapel=[(.075,.513,.079),(.113,.448,.113),(.096,.419,.138),(.109,.409,.137),(.020,.275,.141)]
                ringmesh('Solapa',[[((sign*(x+.014*cos(a)),-depth+.004*sin(a),z),{'chest':max(0,min(1,z/.48)), 'hip':1-max(0,min(1,z/.48))}) for a in angles] for x,z,depth in lapel],True)
            for z in [.05,.15,.25]:
                weight={'chest':z/.48,'hip':1-z/.48}
                ringmesh('Botón',[[((r*cos(a),-depth,z+r*sin(a)),weight) for a in angles] for depth,r in [(.140,.003),(.148,.009),(.150,.006),(.151,.0002)]],True)
        for side,s in [('L',1),('R',-1)]:
            if style not in ['falda-plisada','capa-corta','top']:
                rings=[]
                for x,z,r,k in [(.192,.478,.095,0),(.24,.42,.087,.0),(.314,.27,.072,.45),(.33,.24,.069,1),(.41,.065,.052,1)]:
                    rings.append([((s*(x+r*.85*cos(a)),r*sin(a),z+r*.45*cos(a)),{side+'arm':1-k,side+'fore':k}) for a in angles])
                ringmesh('Manga'+side,rings)
            if style=='jogger':
                ringmesh('Pierna'+side,[[((s*.109+r*cos(a),r*sin(a),z),{side+'thigh':1-k,side+'shin':k}) for a in angles] for z,r,k in [(.04,.112,0),(-.23,.102,0),(-.43,.084,.5),(-.48,.079,1),(-.88,.057,1)]])
    bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/probador/ropa/'+style+'.glb'),export_format='GLB')
