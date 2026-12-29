import bpy, math, sys, os
from mathutils import Vector
PITCH=math.radians(12)            # every sprite shares this camera angle
PX=100                            # pixels per Blender unit
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out')

def hexc(h):
    c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c)+(1,)

def reset(samples=64):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.render.engine='CYCLES'; c=s.cycles
    c.device='CPU'; c.samples=samples; c.use_denoising=True; c.max_bounces=6
    try: c.denoiser='OPENIMAGEDENOISE'
    except Exception as e: print('dn',e)
    s.render.film_transparent=True
    s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.exposure=.12
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value=hexc('ffcf9a'); bg.inputs[1].default_value=.42
    out=w.node_tree.nodes.get('World Output') or w.node_tree.nodes.new('ShaderNodeOutputWorld')
    w.node_tree.links.new(bg.outputs[0],out.inputs[0])
    return s

def mat(name,color,rough=.45,metal=0,coat=0,sss=0,emit=0,trans=0,sheen=0,bump=0,bscale=18,wood=None,alpha=1,ior=1.45):
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; b=nt.nodes.get('Principled BSDF'); I=b.inputs
    I['Base Color'].default_value=hexc(color); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal
    I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.08
    I['Subsurface Weight'].default_value=sss; I['Subsurface Scale'].default_value=.12
    I['Transmission Weight'].default_value=trans; I['IOR'].default_value=ior
    I['Sheen Weight'].default_value=sheen; I['Alpha'].default_value=alpha
    if emit: I['Emission Color'].default_value=hexc(color); I['Emission Strength'].default_value=emit
    if wood:
        tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=wood[1]
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.4; n.inputs['Detail'].default_value=8; n.inputs['Distortion'].default_value=1.4
        r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.7
        r.color_ramp.elements[0].color=hexc(wood[0]); r.color_ramp.elements[1].color=hexc(color)
        L=nt.links; L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],n.inputs[0]); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],I['Base Color'])
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.16; bp.inputs['Distance'].default_value=.04; L.new(n.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],I['Normal'])
    elif bump:
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=bscale; n.inputs['Detail'].default_value=6
        tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],n.inputs[0])
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.03
        nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],I['Normal'])
    return m

def fin(o,m,bevel=0,seg=4,smooth=True,sub=0):
    if m: o.data.materials.append(m)
    if bevel:
        bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; b.limit_method='ANGLE'
    if sub: x=o.modifiers.new('s','SUBSURF'); x.levels=x.render_levels=sub
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
        if bevel:
            w=o.modifiers.new('wn','WEIGHTED_NORMAL'); w.keep_sharp=True
    return o
def box(x,y,z,w,d,h,m,bevel=.05,rot=(0,0,0),seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=(w,d,h); return fin(o,m,bevel,seg)
def ball(x,y,z,r,m,scale=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=r,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=scale; return fin(o,m)
def cyl(x,y,z,r,h,m,rot=(0,0,0),bevel=.03,r2=None,v=64):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=h,location=(x,y,z),rotation=rot); return fin(bpy.context.object,m,bevel)
def torus(x,y,z,R,r,m,rot=(0,0,0),scale=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(location=(x,y,z),rotation=rot,major_radius=R,minor_radius=r,major_segments=96,minor_segments=24); o=bpy.context.object; o.scale=scale; return fin(o,m)
def lathe(x,y,z,prof,m,solid=0,steps=96):
    me=bpy.data.meshes.new('l'); vs=[(r,0,h) for r,h in prof]; me.from_pydata(vs,[(i,i+1) for i in range(len(vs)-1)],[])
    o=bpy.data.objects.new('l',me); bpy.context.collection.objects.link(o); o.location=(x,y,z)
    s=o.modifiers.new('sc','SCREW'); s.steps=s.render_steps=steps; s.use_smooth_shade=True; s.use_merge_vertices=True; s.merge_threshold=.001
    if solid: k=o.modifiers.new('so','SOLIDIFY'); k.thickness=solid; k.offset=0
    me.materials.append(m); return o
def poly(pts,y,depth,m,bevel=.04,z=0,x=0):
    """Extruded outline in the X-Z plane, facing the camera."""
    cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for i,(a,b) in enumerate(pts): sp.points[i].co=(a,b,0,1)
    sp.use_cyclic_u=True; cu.extrude=depth/2; cu.bevel_depth=bevel; cu.bevel_resolution=4
    o=bpy.data.objects.new('p',cu); bpy.context.collection.objects.link(o); o.rotation_euler=(math.pi/2,0,0); o.location=(x,y,z); cu.materials.append(m); return o
def tube(pts,r,m,cyclic=False):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=8; cu.use_fill_caps=True
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1); sp.use_cyclic_u=cyclic
    for i,p in enumerate(pts):
        b=sp.bezier_points[i]; b.co=p[:3]; b.handle_left_type=b.handle_right_type='AUTO'; b.radius=p[3] if len(p)>3 else 1
    o=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(o); cu.materials.append(m); return o
def merge(objs,voxel=.045,smooth=10,m=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o=bpy.context.object
    r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=voxel; r.use_smooth_shade=True
    s=o.modifiers.new('s','SMOOTH'); s.factor=.6; s.iterations=smooth
    if m: o.data.materials.clear(); o.data.materials.append(m)
    return o

def light(kind,loc,target,power,size,color,shadow=True):
    l=bpy.data.lights.new('l',kind); l.energy=power; l.color=hexc(color)[:3]
    if kind=='AREA': l.size=size
    elif kind=='SPOT': l.spot_size=math.radians(size); l.spot_blend=.9; l.shadow_soft_size=.6
    else: l.shadow_soft_size=size
    o=bpy.data.objects.new('l',l); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def studio(at=(0,0,1),k=1):
    """Warm key from the lamp above, moonlight rim from the window side, soft front fill."""
    x,y,z=at
    light('AREA',(x+1.2,y-3.2,z+6),at,430*k,2.2,'ffdca6')
    light('AREA',(x-5.5,y+2.2,z+2.6),at,330*k,1.6,'6f9cff')
    light('AREA',(x+3.5,y-7,z+1),at,120*k,5,'ffb98c')
def camera(cx,cz,w,h,scale=1.0,dist=40,y=0,pitch=PITCH):
    """Frames w by h game units, centred on the point (cx, y, cz)."""
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.type='ORTHO'; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o)
    o.rotation_euler=(math.pi/2-pitch,0,0); f=Vector((0,math.cos(pitch),-math.sin(pitch))); o.location=Vector((cx,y,cz))-f*dist
    c.ortho_scale=max(w,h)/PX; c.clip_end=200
    s.camera=o; s.render.resolution_x=round(w*scale); s.render.resolution_y=round(h*scale); s.render.resolution_percentage=100
def catcher(z=None,y=None):
    if z is not None: bpy.ops.mesh.primitive_plane_add(size=40,location=(0,0,z))
    else: bpy.ops.mesh.primitive_plane_add(size=40,location=(0,y,0),rotation=(math.pi/2,0,0))
    o=bpy.context.object; o.is_shadow_catcher=True; return o
def shot(name):
    s=bpy.context.scene; s.render.filepath=os.path.join(OUT,name+'.png'); bpy.ops.render.render(write_still=True)
def palette():
    return dict(
      brass=mat('brass','f2b233',.22,1), wood=mat('wood','e39a55',.38,coat=.35,wood=('9c5228',(1.2,8,8))), wood2=mat('wood2','a35a33',.4,coat=.3,wood=('5e2c1c',(1.2,8,8))),
      cream=mat('cream','fff0cf',.4,sss=.2), red=mat('red','e8402c',.28,coat=.8,sss=.15), teal=mat('teal','15897f',.2,coat=1), green=mat('green','19c795',.25,coat=.8),
      ink=mat('ink','1b1420',.5), yellow=mat('yellow','ffbe2e',.32,coat=.6,sss=.15), purple=mat('purple','6b3fa0',.42,coat=.4), glow=mat('glow','ffc54d',.5,emit=6))
