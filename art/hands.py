import sys,os,json,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bmesh
H=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'hands.json')))
import numpy as np
def skin():
    """Colour comes painted on the vertices. Pores and fine lines are bumps."""
    m=mat('skin','e3b397',.52,sss=.1,coat=.05); nt=m.node_tree; b=nt.nodes['Principled BSDF']; L=nt.links; N=nt.nodes.new
    b.inputs['Subsurface Radius'].default_value=(1,.35,.2); b.inputs['Subsurface Scale'].default_value=.05; b.inputs['Coat Roughness'].default_value=.4
    at=N('ShaderNodeAttribute'); at.attribute_name='paint'; tc=N('ShaderNodeTexCoord')
    n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=9; n.inputs['Detail'].default_value=5; L.new(tc.outputs['Object'],n.inputs[0])
    mx=N('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='SOFT_LIGHT'; mx.inputs[0].default_value=.4; L.new(at.outputs['Color'],mx.inputs[6]); L.new(n.outputs['Fac'],mx.inputs[7])
    ge=N('ShaderNodeNewGeometry'); ra=N('ShaderNodeValToRGB'); e=ra.color_ramp.elements; e[0].position=.40; e[0].color=hexc('8a4636'); e[1].position=.495; e[1].color=(1,1,1,1); L.new(ge.outputs['Pointiness'],ra.inputs[0])
    mu=N('ShaderNodeMix'); mu.data_type='RGBA'; mu.blend_type='MULTIPLY'; mu.inputs[0].default_value=.9; L.new(mx.outputs[2],mu.inputs[6]); L.new(ra.outputs[0],mu.inputs[7]); L.new(mu.outputs[2],b.inputs['Base Color'])
    v=N('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=46; L.new(tc.outputs['Object'],v.inputs['Vector']); n2=N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=70; n2.inputs['Detail'].default_value=3; L.new(tc.outputs['Object'],n2.inputs[0])
    b1=N('ShaderNodeBump'); b1.inputs['Strength'].default_value=.16; b1.inputs['Distance'].default_value=.01; L.new(v.outputs['Distance'],b1.inputs['Height'])
    b2=N('ShaderNodeBump'); b2.inputs['Strength'].default_value=.22; b2.inputs['Distance'].default_value=.01; L.new(n2.outputs['Fac'],b2.inputs['Height']); L.new(b1.outputs[0],b2.inputs['Normal']); L.new(b2.outputs[0],b.inputs['Normal'])
    return m
def rgb(h): return np.array(hexc(h)[:3])
def seg(X,a,b):
    """Distance to a line, and how far along it."""
    a,b=np.array(a),np.array(b); d=b-a; t=np.clip(((X-a)@d)/max(1e-9,d@d),0,1); return np.linalg.norm(X-a-t[:,None]*d,axis=1),t
def paint(o,joints,spots,tendons,lines,veins,back):
    """Creases, knuckles, tendons and veins, straight onto the surface."""
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.convert(target='MESH'); me=o.data; n=len(me.vertices)
    X=np.empty(n*3); me.vertices.foreach_get('co',X); X=X.reshape(-1,3); Nn=np.empty(n*3); me.vertices.foreach_get('normal',Nn); Nn=Nn.reshape(-1,3)
    push=np.zeros(n); dark=np.zeros(n); red=np.zeros(n); blue=np.zeros(n)
    for c,ax,r,kind in joints:
        P=X-np.array(c); s=P@np.array(ax); D=np.linalg.norm(P,axis=1); near=D<r*1.75; lat=np.cross(P,np.array(ax)); side=np.abs(lat[:,1])/r  # sideways, seen from us
        up=np.clip(-Nn[:,1]*1.6-.2,0,1) if back else np.clip(-Nn[:,1]*1.6+.1,0,1)
        if back: offs=((-.034,.55,.5),(-.013,1,.8),(.009,.9,.75),(.03,.5,.5)); k=np.exp(-(side/.62)**4)
        else: offs=((-.007,1,1),(.012,.6,.8)); k=np.exp(-(side/.95)**6)
        if kind=='tip': offs=tuple((a*.6,b*.65,w) for a,b,w in offs)
        wob=.006*np.sin(side*9+c[0]*40)+.012*side**2
        for a,amp,w in offs:
            g=np.exp(-((s-a-(wob if back else wob*.35))/(.0055 if back else .008))**2)*amp*k*up*near; push-=g*(.0065 if back else .006); dark=np.maximum(dark,g*(.42 if back else .24))
        if back: push+=.012*np.exp(-(D/(r*1.05))**4)*up
    for p,r,k in spots: d=np.linalg.norm(X-np.array(p),axis=1); red=np.maximum(red,k*np.exp(-(d/r*1.5)**2))
    for a,b in tendons:
        d,t=seg(X,a,b); u=(np.array(b)-np.array(a))[[0,2]]; u=u/np.linalg.norm(u); q=(X-np.array(a))[:,[0,2]]; lx=np.abs(q[:,0]*u[1]-q[:,1]*u[0]); up=np.clip(-Nn[:,1]*2-.6,0,1)
        push+=.013*np.exp(-(lx/.032)**2)*up*np.clip((t-.12)*3,0,1)*np.clip((1.0-t)*9,0,1)*(d<.3)
    for poly_,w,k,dst in [(l,.013,.2,'d') for l in lines]+[(l,.022,.5,'b') for l in veins]:
        best=np.full(n,9.); Y=X[:,[0,2]]
        for a,b in zip(poly_,poly_[1:]):
            a_,b_=np.array(a),np.array(b); d=b_-a_; t=np.clip(((Y-a_)@d)/(d@d),0,1); best=np.minimum(best,np.linalg.norm(Y-a_-t[:,None]*d,axis=1))
        up=np.clip(-Nn[:,1]*2-.7,0,1); g=np.exp(-(best/w)**2)*up
        if dst=='d': push-=g*.007; dark=np.maximum(dark,g*k)
        else: push+=g*.007; blue=np.maximum(blue,g*k)
    X+=Nn*push[:,None]; me.vertices.foreach_set('co',X.ravel())
    C=np.tile(rgb('ebb898'),(n,1)); mixin=lambda C,c,k:C+(rgb(c)-C)*k[:,None]
    C=mixin(C,'dd8a74',np.clip(red,0,1)); C=mixin(C,'b99a9c',blue*.6); C=mixin(C,'8f4a3a',np.clip(dark,0,1))
    at=me.attributes.new('paint','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.c_[C,np.ones(n)].ravel()); me.update(); return o
V=Vector
def spline(P,n=26):
    """Catmull-Rom through (x,y,z,r) points."""
    Q=[tuple(2*a-b for a,b in zip(P[0],P[1]))]+P+[tuple(2*a-b for a,b in zip(P[-1],P[-2]))]; out=[]
    for i in range(1,len(Q)-2):
        for k in range(n):
            t=k/n; out.append(tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3) for a,b,c,d in zip(Q[i-1],Q[i],Q[i+1],Q[i+2])))
    return out+[P[-1]]
def tube3(P,squash=(1,1),creases=(),depth=.05,n=26,tip=1.1):
    """A round-ended tube in space. squash is (across, towards us)."""
    S=spline(P,n); N=len(S); bm=bmesh.new(); rings=[]; pts=[V(p[:3]) for p in S]; last=None; K=44
    def frame(i):
        nonlocal last
        T=(pts[min(N-1,i+1)]-pts[max(0,i-1)]).normalized(); U=T.cross(V((0,1,0)))
        U=U.normalized() if U.length>.25 else (last-T*last.dot(T)).normalized() if last else V((1,0,0))
        if last and U.dot(last)<0: U=-U
        last=U; return T,U,U.cross(T).normalized()
    def ring(c,U,W,r): return [bm.verts.new(c+U*math.cos(a)*r*squash[0]+W*math.sin(a)*r*squash[1]) for a in [i/K*2*math.pi for i in range(K)]]
    T,U,W=frame(0); r=S[0][3]
    for k in range(7,0,-1): u=k/7.5*math.pi/2; rings.append(ring(pts[0]-T*math.sin(u)*r,U,W,r*math.cos(u)))
    for i in range(N):
        T,U,W=frame(i); d=sum(depth*math.exp(-((i-c)/1.1)**2) for c in creases); rings.append(ring(pts[i],U,W,S[i][3]*(1-d)))
    r=S[-1][3]
    for k in range(1,10): u=k/9.4*math.pi/2; rings.append(ring(pts[-1]+T*math.sin(u)*r*tip,U,W,r*math.cos(u)**.9))
    for a,b in zip(rings,rings[1:]):
        for i in range(K): bm.faces.new((a[i],a[(i+1)%K],b[(i+1)%K],b[i]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('f',me); bpy.context.collection.objects.link(o); return o
def limb(P,y0,y1,flat=1,creases=(),sink=0): n=len(P)-1; return tube3([(x,y0+(y1-y0)*i/n,z,r) for i,(x,z,r) in enumerate(P)],(1,flat),creases)
def blush(m,spots):
    """Finger tips and knuckles are a little redder than the rest."""
    nt=m.node_tree; L=nt.links; b=nt.nodes['Principled BSDF']; src=b.inputs['Base Color'].links[0].from_socket; tc=nt.nodes.new('ShaderNodeNewGeometry'); acc=None
    for p,r,k in spots:
        d=nt.nodes.new('ShaderNodeVectorMath'); d.operation='DISTANCE'; d.inputs[1].default_value=p; L.new(tc.outputs['Position'],d.inputs[0])
        q=nt.nodes.new('ShaderNodeMapRange'); q.interpolation_type='SMOOTHSTEP'; q.inputs[1].default_value=0; q.inputs[2].default_value=r; q.inputs[3].default_value=k; q.inputs[4].default_value=0; L.new(d.outputs['Value'],q.inputs[0])
        if acc is None: acc=q.outputs[0]
        else: a=nt.nodes.new('ShaderNodeMath'); a.operation='MAXIMUM'; L.new(acc,a.inputs[0]); L.new(q.outputs[0],a.inputs[1]); acc=a.outputs[0]
    x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; L.new(acc,x.inputs[0]); L.new(src,x.inputs[6]); x.inputs[7].default_value=hexc('e39c88'); L.new(x.outputs[2],b.inputs['Base Color'])
def nail(P,look,m):
    a,c=V(P[-2][:3]),V(P[-1][:3]); r=P[-1][3]; T=(c-a).normalized(); n={'front':V((0,-1,0)),'up':V((0,-.45,1)),'down':V((0,-.45,-1))}[look]; n=(n-T*n.dot(T)).normalized(); S=T.cross(n)
    # a curved plate, set into the finger, with a pale rim
    me=bpy.data.meshes.new('n'); vs=[]; fs=[]; A,Bn=14,16; at=c-T*r*.42
    for i in range(A+1):
        for k in range(Bn+1):
            u=i/A; v=k/Bn*2-1; w=.74*(1-.25*(1-u)**3-.55*max(0,u-.72)**1.3*2.2); th=v*w*1.02
            vs.append(at+T*r*(1.42*u)+(S*math.sin(th)+n*math.cos(th))*r*(.985+.045*min(1,u*3)-.23*max(0,u-.45)**1.5))
    for i in range(A):
        for k in range(Bn): q=i*(Bn+1)+k; fs.append((q,q+1,q+Bn+2,q+Bn+1))
    me.from_pydata([tuple(v) for v in vs],[],fs); [setattr(p,'use_smooth',True) for p in me.polygons]
    o=bpy.data.objects.new('n',me); bpy.context.collection.objects.link(o); q=o.modifiers.new('s','SOLIDIFY'); q.thickness=.011; q.offset=0; b=o.modifiers.new('b','BEVEL'); b.width=.006; b.segments=3; me.materials.append(m)
def hand(name,samples=22,scale=1.7):
    s=reset(samples); F=H[name]; sk=skin(); nl=mat('nail','f3c6b8',.3,coat=.5,sss=.08); parts=[]; core=[]; spots=[]; joints=[]; tendons=[]; lines=[]; veins=[]; kind=name.split('_')[0]
    back=kind in('dog','dogfull','dragon')
    cores={}
    for f in F:
        if f.get('shade'): continue
        core=cores.setdefault(f.get('side',0),[])
        D=f.get('deep') or [0]*len(f['joints']); P=[(x/100,-d/100,-y/100,r/100) for (x,y),d,r in zip(f['joints'],D,f['r'])]
        if f.get('arm'):
            a,b,c=P; e=tuple(p+(q-p)*.55 for p,q in zip(b,c)); far=tuple(p+(q-p)*.4 for p,q in zip(b,a))
            core.append(tube3([far,b,e,c],(1,.8)))
        elif f.get('palm'):
            core.append(tube3(P,(1,.92)))
            if len(P)==3:
                spots.append((tuple(V(P[2][:3])+V((0,-.1,0))),.13,.55 if back else .2))
                if back: tendons.append((P[0][:3],P[2][:3]))
        elif f.get('thumb'):
            # its own ball of muscle belongs to the palm
            a,b,c,d=P; core.append(tube3([tuple(p+(q-p)*t for p,q in zip(a,b))[:3]+(a[3]+(b[3]-a[3])*t+.008*math.sin(t*math.pi),) for t in(0,.35,.7,1)],(1,.95)))
            mid=tuple(p+(q-p)*.5 for p,q in zip(c,d)); Q=[b,tuple(p+(q-p)*.5 for p,q in zip(b,c))[:3]+((b[3]+c[3])/2*.97,),c[:3]+(c[3]*1.02,),mid[:3]+(mid[3]*1.04,),d]
            parts.append(tube3(Q,(1,.92))); spots+=[(d[:3],.13,.7),(c[:3],.1,.4)]; ax=V(d[:3])-V(b[:3]); joints.append((c[:3],tuple(ax.normalized()),c[3],'mid'))
            if f.get('nail'): nail(Q,f['nail'],nl)
        else:
            a,b,c,d=P; h=lambda p,q,t,k:tuple(u+(v-u)*t for u,v in zip(p,q))[:3]+((p[3]+(q[3]-p[3])*t)*k,)
            sl=.93; a,b,c,d=[p[:3]+(p[3]*q,) for p,q in zip((a,b,c,d),(sl,sl,sl*.98,sl*.92))]
            Q=[a,h(a,b,.5,.92),b[:3]+(b[3]*1.05,),h(b,c,.5,.92),c[:3]+(c[3]*1.02,),h(c,d,.55,1.0),d]
            parts.append(tube3(Q,(1,.93))); spots+=[(d[:3],.13,.75),(b[:3],.1,.5),(c[:3],.08,.3)]
            for p,q,w,t in((a,c,b,'mid'),(b,d,c,'tip')):
                ax=(V(q[:3])-V(p[:3])); 
                if abs(ax.y)<ax.length*.75: joints.append((w[:3],tuple(ax.normalized()),w[3],t))
            if f.get('nail'): nail(Q,f['nail'],nl)
    if back: k=1.15; q=.07 if kind=='dragon' else 0; w=[(-.5,-.33),(-.34,-.17),(-.2,-.16),(-.06,-.07)]; veins=[[(x*k,z*k-q) for x,z in w],[(x*k,z*k-q) for x,z in ((-.34,-.17),(-.22,-.06),(-.1,.06))]]
    if kind=='dove':
        for sd in(-1,1): lines+=[[(sd*x,z) for x,z in l] for l in ([(.22,-.13),(.17,-.24),(.13,-.36),(.13,-.5)],[(.25,-.14),(.33,-.26),(.4,-.36)],[(.36,-.13),(.42,-.24),(.48,-.38)],[(.06,-.67),(.12,-.72)])]
    if kind in('rabbit','point'): lines+=[[(-.17,-.24),(-.08,-.3),(-.02,-.42),(-.02,-.6)],[(.1,-.33),(.22,-.27),(.33,-.25)],[(-.13,-.78),(0,-.8),(.13,-.77)]]
    done=[]
    for core in cores.values():
        c=merge(core,.02,30); bpy.ops.object.select_all(action='DESELECT'); c.select_set(True); bpy.context.view_layer.objects.active=c; bpy.ops.object.convert(target='MESH'); done.append(c)
    o=merge(done+parts,.0092,4,sk); paint(o,joints,spots,tendons,lines,veins,back)
    w=s.world.node_tree.nodes['Background']; w.inputs[0].default_value=hexc('c9b2c8'); w.inputs[1].default_value=.38; s.view_settings.exposure=.42
    light('AREA',(-3.2,-2.6,3.4),(0,0,0),215,1.6,'fff3e4'); light('AREA',(2,-2.2,-3.6),(0,0,0),60,2,'ffd3a4'); light('AREA',(-3,3,1),(0,0,0),110,1.4,'ffe6c8'); light('AREA',(4,2.4,1),(0,0,0),95,1.4,'ffc6ac')
    camera(0,-.2,300,300,scale,pitch=0)
    s.render.filepath=os.path.join(OUT,name+'.png'); bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    for n in (sys.argv[1:] or H): hand(n)
