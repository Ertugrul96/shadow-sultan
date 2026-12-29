import sys,os,json,math,random; D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D)
from kit import *
from hands import limb,skin,tube3
random.seed(3); C=json.load(open(D+'/cut.json')); BOX={}
def M():
    g=globals(); g.update(GOLD=mat('gold','ffc24a',.26,.72,coat=.5,emit=.05),RED=mat('red','c21f35',.6,sheen=.6,bump=.08,bscale=60),WINE=mat('wine','6b1634',.5,sheen=.4),WHITE=mat('fur','fff6e8',.9,sheen=.8,bump=.6,bscale=26),
     SKIN=mat('sk','f2b48e',.42,sss=.15),PINK=mat('pk','ee7f76',.5),INK=mat('ink','20121f',.45),HAIR=mat('hair','fffaf2',.6,sheen=.4,bump=.25,bscale=14),GEM=mat('gem','e01c46',.05,coat=1),BLUE=mat('blue','2b7fc0',.2,coat=1),
     WOOD=mat('wd','b8693a',.4,coat=.4,wood=('7a3c1e',(1.2,8,8))),DARK=mat('dw','6e3522',.45,coat=.3,wood=('42190f',(8,8,1.2))),GREEN=mat('gr','1f8a63',.55,sheen=.5,bump=.08,bscale=60),YEL=mat('ye','eab02e',.5,sheen=.3),CREAM=mat('cr','f8e6bd',.6,sheen=.4,bump=.1,bscale=40),STEEL=mat('st','aab2c4',.25,1),BLACK=mat('bk','1c1420',.7,sheen=.5,bump=.5,bscale=16),TEAL=mat('te','39b8a2',.45,coat=.3))
def rig(k=1,sun=False):
    s=bpy.context.scene; w=s.world.node_tree.nodes['Background']; w.inputs[0].default_value=hexc('d9b9c4'); w.inputs[1].default_value=.45
    if sun:
        for loc,p,c in (((-3,-5,6),3.4*k,'fff0d8'),((4,-3,-2),.9*k,'ff9a5a')):
            l=bpy.data.lights.new('s','SUN'); l.energy=p; l.color=hexc(c)[:3]; l.angle=.2; o=bpy.data.objects.new('s',l); bpy.context.collection.objects.link(o); o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
        return
    light('AREA',(-3,-4.5,4.5),(0,0,.5),330*k,1.4,'fff0d8'); light('AREA',(3.5,-3.5,-1.5),(0,0,.5),110*k,2,'ffae6a'); light('AREA',(-3,3,2),(0,0,.6),200*k,1.4,'ffd9a0'); light('AREA',(3.6,2.6,2.5),(0,0,.6),230*k,1.4,'ff8a7a')
def snap(name,x,z,w,h,scale=3):
    BOX[name]=[round(v,2) for v in (x*100-w/2,-(z*100+h/2),w,h)]; camera(x,z,w,h,scale,pitch=0); shot(name)
def bow(P,r,m): return tube(P,r,m)
def grid(fn,nu,nv,m,thick=0):
    me=bpy.data.meshes.new('g'); me.from_pydata([fn(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)],[],[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)])
    for p in me.polygons: p.use_smooth=True
    o=bpy.data.objects.new('g',me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if thick: q=o.modifiers.new('s','SOLIDIFY'); q.thickness=thick
    return o
def pleat(z0,z1,r0,r1,n,amp,m,flat=.8):
    return grid(lambda u,v:((lambda a,r:(math.cos(a)*r,math.sin(a)*r*flat,z0+(z1-z0)*v))(u*2*math.pi,(r0+(r1-r0)*v**.8)*(1+amp*(1-v*.8)*math.cos(u*2*math.pi*n)))),180,30,m)
def fluff(x,z,rx,y,m,n=26,r=.035,ry=.8,zf=lambda a:0):
    for i in range(n): a=i/n*2*math.pi; ball(math.cos(a)*rx,y+math.sin(a)*rx*ry,z+zf(a)+random.uniform(-.006,.006),r*random.uniform(.9,1.15),m)
# ---- the king
def kbody():
    # a small sultan: a robe with gold flowers, fur down the front, a sash
    HAIR=mat('hr','5a2c18',.5,sheen=.3,bump=.3,bscale=16); RB=mat('rb','1f6f8f',.5,sheen=.6,bump=.08,bscale=60); SA=mat('sa','c8253a',.5,sheen=.5); FUR=mat('fu','6b3d22',.9,sheen=.8,bump=.6,bscale=26)
    pleat(.05,.44,.25,.135,9,.035,RB); torus(0,0,.06,.25,.016,GOLD,scale=(1,.8,1))
    R=lambda z:.25+(.135-.25)*((z-.05)/.39)**.8
    for a,z in((-1.0,.13),(-.62,.21),(-2.14,.13),(-2.52,.21),(-.75,.32),(-2.39,.32)):
        r=R(z)*1.0; x,y=math.cos(a)*r,math.sin(a)*r*.8
        for q in range(5): b=q/5*2*math.pi+.3; ball(x+math.cos(b)*.021*abs(math.sin(a)),y-.006,z+math.sin(b)*.021,.0125,GOLD,(1,.5,1))
        ball(x,y-.014,z,.0105,GEM,(1,.6,1))
    for s in(-1,1):
        for q in range(9): z=.07+q*.043; ball(s*(.03+.0*q),-(R(z))*.8-.004,z,.026,FUR)
    for q in range(3): torus(0,0,.25+q*.02,.2-.004*q,.017,SA,(0,.04*(q%2*2-1),0),(1,.82,1))
    ball(0,-.175,.27,.026,GOLD,(1,.6,1)); ball(0,-.19,.27,.013,BLUE,(1,.6,1))
    fluff(0,.425,.15,0,FUR,20,.042)
    ball(0,0,.61,.205,SKIN,(1,.92,.95))
    for s in(-1,1):
        ball(s*.2,.02,.6,.045,SKIN); ball(s*.13,-.15,.575,.036,PINK,(1,.4,.7))
    # a short round beard and a proud moustache
    P=[ball(math.sin(a)*.165,-math.cos(a)*.13,.5-.045*math.cos(a)+.02*abs(math.sin(a))*3,.052,HAIR) for a in[(q-6)/6*1.35 for q in range(13)]]+[ball(0,-.13,.455,.07,HAIR,(1.3,.8,1))]; merge(P,.011,8,HAIR)
    for s in(-1,1): give(tube3([(s*.004,-.2,.55,.026),(s*.05,-.208,.532,.036),(s*.115,-.19,.535,.027),(s*.165,-.165,.575,.012),(s*.172,-.16,.61,.003)],n=10),HAIR)
    ball(0,-.205,.59,.036,mat('n','ee9478',.4,sss=.2)); rig(); snap('kbody',0,.42,84,92,4)
def wrap(m,R,z,fat,n=6,tilt=.24,y=.97):
    """A turban: cloth laid round and round, every turn a little crosswise."""
    for k in range(n): a=(-1)**k*tilt*(1-k*.07); torus(0,0,z+k*.016,R-.008*k,fat,m,(.07*(-1)**(k//2),a,0),(1,y,1))
def kcrown():
    # the turban: a tall red cap, white cloth around it, and a jewel with feathers
    m=mat('wh','fbf1da',.7,sheen=.4,bump=.12,bscale=34); red=mat('kv','b51f30',.6,sheen=.6,bump=.08,bscale=50)
    lathe(0,0,0,[(.12,0),(.135,.1),(.135,.2),(.115,.3),(.07,.345),(0,.355)],red); soft(bpy.context.collection.objects[-1])
    for a in range(8): t=a/8*2*math.pi; tube([(math.cos(t)*.137,math.sin(t)*.137,.14),(math.cos(t)*.12,math.sin(t)*.12,.29),(0,0,.36)],.0055,GOLD)
    ball(0,0,.365,.018,GOLD); wrap(m,.142,.05,.056,7,.3)
    torus(0,-.2,.085,.03,.01,GOLD,(math.pi/2,0,0)); ball(0,-.2,.085,.027,GEM)
    for q in range(8): a=q/8*2*math.pi; ball(math.cos(a)*.043,-.2,.085+math.sin(a)*.043,.0095,mat('pr','fff8ee',.2,coat=1))
    for q in range(7): b=(q-3)*.17; give(tube3([(0,-.2,.12,.006),(math.sin(b)*.07,-.19,.22,.017),(math.sin(b)*.13+.02,-.17,.31+.03*math.cos(b),.003)],(1,.4),n=10),m)
    rig(); snap('kcrown',0,.17,48,46,4)
def karm(): give(tube3([(0,0,.0,.04),(0,-.01,-.07,.045),(0,-.02,-.13,.055)],n=12),mat('rb','1f6f8f',.5,sheen=.6)); torus(0,-.02,-.145,.05,.012,GOLD); ball(0,-.01,-.185,.042,SKIN); ball(.03,-.03,-.175,.018,SKIN); rig(); snap('karm',0,-.09,24,34,4)
def kboot(): ball(.03,-.02,.035,.05,DARK,(1.45,1,.75)); cyl(0,0,.075,.036,.08,DARK,bevel=.01); torus(0,0,.11,.037,.011,GOLD); rig(); snap('kboot',.02,.055,30,22,4)
def kcape():
    grid(lambda u,v:((u-.5)*(.24+.34*v)+(-.05*v),.03*math.sin(u*22)*(.4+v),.44-.36*v),70,20,mat('cape','a5182f',.6,sheen=.7),.01)
    for i in range(15): u=i/14; ball((u-.5)*.58-.05,0,.08,.02,GOLD)
    rig(); snap('kcape',-.04,.26,72,50,4)
HAIRY=lambda:mat('hb','33191d',.55,coat=.05,sheen=.5,bump=.22,bscale=22)
def soft(o): x=o.modifiers.new('ss','SUBSURF'); x.levels=x.render_levels=2
def lock3(P,m,sq=(1,.8)): return tube3(P,sq,n=9,tip=.9)
def give(o,m): o.data.materials.append(m); [setattr(p,'use_smooth',True) for p in o.data.polygons]; return o
# ---- the house
def arch(w,h,n=40): r=w/2; return [(-r,0),(r,0)]+[(math.cos(a)*r,h-r+math.sin(a)*r) for a in [i/n*math.pi for i in range(n+1)]]
def door():
    poly(arch(.9,1.26),.1,.1,DARK,.02); poly(arch(.8,1.2),.02,.08,GOLD,.025); poly(arch(.66,1.11),-.04,.06,mat('hole','14060f',1),.002)
    for i in range(9): a=math.pi*i/8; ball(math.cos(a)*.395,-.06,.86+math.sin(a)*.395,.026,GEM if i%2 else BLUE)
    for s in(-1,1): 
        for z in(.12,.4,.66): ball(s*.395,-.06,z,.02,GOLD)
    poly([(-.13,1.2),(.13,1.2),(.09,1.36),(-.09,1.36)],-.03,.1,GOLD,.02); ball(0,-.12,1.29,.045,GEM); rig(1.2); snap('door',0,.68,104,144,3.4)
def leaf():
    w=mat('dl','d8623a',.38,coat=.5,wood=('a33a22',(8,8,1.2))); d=mat('dp','f0964c',.36,coat=.5,wood=('c9622e',(8,8,1.2)))
    poly(arch(.66,1.11),0,.06,w,.008); poly([(x*.62*.92,.62+(z-.0)*.36) for x,z in arch(.8,1.11)],-.05,.04,d,.015); 
    for x in(-.14,.14): box(x,-.05,.32,.2,.05,.42,d,.02)
    for z in(.18,.62,.86): box(-.27,-.07,z,.12,.02,.05,GOLD,.01); ball(-.23,-.09,z,.012,GOLD)
    torus(.23,-.12,.5,.045,.013,GOLD,(math.pi/2,0,0)); ball(.23,-.09,.55,.028,GOLD); rig(1.2); snap('leaf',0,.555,68,113,3.4)
def plank():
    box(0,0,-.17,1.32,.3,.2,DARK,.05); box(0,-.02,-.05,1.36,.36,.08,GOLD,.025)
    for i in range(7): ball(-.54+i*.18,-.17,-.17,.03,GOLD,(1,.6,1))
    rig(1.2); snap('plank',0,-.13,140,34,3)
def wall():
    for i in range(-3,4):
        for k in range(-3,4):
            o=poly([(0,-.22),(.17,0),(0,.22),(-.17,0)],0,.05,mat('dia','8a3560',.5,coat=.3),.04); o.location=(i*.58+(k%2)*.29,-.03,k*.33); ball(i*.58+(k%2)*.29,-.09,k*.33,.03,GOLD,(1,.5,1))
    b=box(0,.12,0,6,.1,6,mat('w','4d1638',.7,sheen=.3,bump=.15,bscale=12),0); rig(.8,True); snap('wall',0,0,58,66,2.5)
def brim():
    box(0,0,-.06,6,.4,.1,GOLD,.03); box(0,.02,-.18,6,.34,.16,DARK,.03)
    for i in range(-6,7): ball(i*.29,-.16,-.18,.04,GOLD,(1,.6,1))
    rig(1,True); snap('brim',0,-.13,58,30,2.5)
def stage():
    box(0,-.05,-.07,8,.5,.14,WOOD,.05); box(0,0,-.19,8,.36,.07,GOLD,.02); box(0,.1,-.7,8,.2,1.1,mat('f','4a1626',.5,sheen=.3),0); box(0,0,-1.0,8,.36,.1,GOLD,.02); box(0,-.04,-1.2,8,.4,.34,WOOD,.05)
    for i in range(-3,4):
        o=poly([(0,-.29),(.3,0),(0,.29),(-.3,0)],0,.06,BLUE,.04); o.location=(i*.84,-.04,-.6); o=poly([(0,-.16),(.16,0),(0,.16),(-.16,0)],0,.06,mat('c','f6e8c8',.2,coat=1),.03); o.location=(i*.84,-.1,-.6); ball(i*.84,-.17,-.6,.06,GEM,(1,.6,1)); ball(i*.84+.42,-.03,-.6,.07,GOLD,(1,.6,1))
    rig(1,True); snap('stage',0,-.65,84,130,2)
def curtain():
    m=mat('vel','b3152f',.55,sheen=1,bump=.05,bscale=70); grid(lambda u,v:((u-.5)*6.4,.17*math.cos(u*6.4/.8*2*math.pi)+.05*math.sin(u*6.4/.8*4*math.pi+1)+.03*math.cos(u*6.4/1.6*2*math.pi),(v-.5)*2),900,4,m); rig(.9,True); snap('curtain',0,0,160,20,2)
def swag():
    m=mat('vel','a5122c',.5,sheen=1,bump=.05,bscale=70)
    for i in (-1,0,1):
        cx=i*1.8; dip=lambda u:.2+.62*math.sin(math.pi*u)**.8
        grid(lambda u,v:(cx+(u-.5)*1.8,-.05-.1*math.sin(math.pi*u)*math.sin(math.pi*v)-.05*math.sin(v*math.pi*7)*math.sin(math.pi*u)**.5*(.3+v),.45-dip(u)*v-.0),80,70,m)
        tube([(cx+(k/16-.5)*1.8,-.1,.45-dip(k/16)) for k in range(17)],.026,GOLD)
        for k in range(1,60): u=k/60; z=.45-dip(u); tube([(cx+(u-.5)*1.8,-.1,z),(cx+(u-.5)*1.8,-.1,z-.09)],.011,GOLD)
        x=cx+.9; ball(x,-.16,.26,.08,GOLD); lathe(x,-.16,-.12,[(.09,0),(.085,.15),(.05,.24),(.03,.32)],GOLD); torus(x,-.16,.12,.05,.02,RED)
    box(0,.1,.5,8,.3,.16,GOLD,.03); rig(.9,True); snap('swag',0,.0,180,116,2)
def lamp():
    b=mat('brass','ffb838',.22,.75,coat=.6,emit=.05); lathe(0,0,0,[(0,-.3),(.12,-.3),(.13,-.27),(.05,-.24),(.05,-.2),(.2,-.14),(.25,-.05),(.19,.02),(.12,.035),(.1,.05)],b); torus(0,0,-.05,.25,.016,b)
    for i in range(10): a=i/10*2*math.pi; ball(math.cos(a)*.24,math.sin(a)*.24,-.09,.02,GEM if i%2 else BLUE)
    torus(-.3,0,-.05,.085,.024,b,(math.pi/2,0,0)); tube([(.18,0,-.06,1.5),(.3,0,-.02,1.1),(.36,0,.05,.8)],.04,b); cyl(0,0,.07,.022,.09,mat('wk','4a3020',.9)); ball(0,0,.04,.095,mat('oil','ffb740',.1,coat=1,emit=1.2),(1,1,.3))
    rig(.8); light('POINT',(0,-.12,.3),(0,0,0),9,.1,'ffb050'); snap('lamp',0,-.1,90,52,3)
def key():
    torus(0,0,.17,.115,.036,GOLD,(math.pi/2,0,0)); torus(0,0,.32,.04,.02,GOLD,(math.pi/2,0,0)); ball(0,0,.17,.055,GEM,(1,.6,1)); ball(0,0,.035,.05,GOLD,(1.3,1,.6)); cyl(0,0,-.13,.033,.36,GOLD)
    for z in(-.14,-.27): box(.075,0,z,.13,.05,.055,GOLD,.012)
    ball(0,0,-.32,.043,GOLD); rig(); snap('key',.02,.0,44,78,3)
def lock():
    tube([(-.13,0,.0),(-.13,0,.17),(-.08,0,.26),(0,0,.29),(.08,0,.26),(.13,0,.17),(.13,0,0)],.034,STEEL); box(0,0,-.09,.42,.16,.34,GOLD,.06); ball(0,-.08,-.05,.045,INK,(1,.4,1)); box(0,-.08,-.12,.035,.02,.11,INK,.01)
    for x in(-.16,.16): 
        for z in(-.21,.03): ball(x,-.08,z,.018,DARK)
    rig(); snap('lock',0,.02,50,64,3)
def tomato():
    m=mat('tom','dc2a1c',.5,sss=.15); lathe(0,0,0,[(0,-.17),(.1,-.18),(.2,-.1),(.23,0),(.2,.11),(.11,.16),(.03,.13),(0,.12)],m); soft(bpy.context.collection.objects[-1]); g=mat('lf','3f9e3d',.5)
    for i in range(6): a=i/6*2*math.pi; tube([(0,0,.14,1.4),(math.cos(a)*.1,math.sin(a)*.1,.17,1.2),(math.cos(a)*.17,math.sin(a)*.17,.13,.1)],.022,g)
    cyl(0,0,.19,.018,.1,g,(.2,.2,0)); rig(); snap('tomato',0,.01,54,50,3)
def boxer():
    m=mat('bx','d81f34',.3,coat=.7); o=merge([ball(-.16,0,0,.24,m,(1.1,.9,1)),ball(.02,0,-.02,.2,m,(1,.9,1)),ball(-.06,-.12,.17,.11,m,(1.5,1,.8)),cyl(.2,0,-.02,.17,.16,m,(0,math.pi/2,0))],.02,14,m); cyl(.33,0,-.02,.185,.14,CREAM,(0,math.pi/2,0),.03); torus(.26,0,-.02,.185,.018,GOLD,(0,math.pi/2,0)); rig(); snap('boxer',0,.02,92,62,3)
def glove():
    m=mat('gl','3cc0aa',.5,sheen=.4,bump=.12,bscale=50); P=[ball(0,0,0,.27,m,(1.05,.55,1)),cyl(0,0,-.2,.22,.24,m)]
    for x,h,t in((-.2,.36,-.14),(-.07,.46,-.04),(.07,.45,.05),(.2,.34,.16)): P.append(limb([(x,.12,.085),(x+t*.3,.12+h*.5,.088),(x+t*.6,.1+h,.08)],0,0))
    P.append(limb([(.22,-.06,.09),(.36,.05,.09),(.42,.17,.08)],-.04,-.06)); merge(P,.018,6,m)
    ball(0,-.13,0,.16,CREAM,(1,.4,1)); cyl(0,0,-.35,.235,.12,CREAM); torus(0,0,-.29,.23,.02,GOLD); rig(); snap('glove',.05,.08,104,110,2.6)
def cut(k):
    P=[(x/100,-y/100) for x,y in C[k]]; m=mat('paint','f4f4f4',.42,coat=.45,bump=.05,bscale=30); xs=[p[0] for p in P]; zs=[p[1] for p in P]
    poly(P,.03,.05,CREAM,.02); cx,cz=sum(xs)/len(P),sum(zs)/len(P)
    o=poly(P,-.02,.05,m,-.02 if False else .0); o.data.offset=-.035; o.data.bevel_depth=.018
    dots={'whale':[(-.4+i*.17,-.03) for i in range(5)],'elephant':[(-.3+i*.2,.03) for i in range(4)],'turtle':[(-.35+i*.17,.02+.03*(i%2)) for i in range(5)],'bird':[(-.3+i*.15,.03) for i in range(4)],'plank':[(-.7,0),(.7,0)]}[k]
    for x,z in dots: torus(x,-.075,z,.032,.009,GOLD,(math.pi/2,0,0)); ball(x,-.065,z,.022,mat('ho','5a3048',.6),(1,.3,1))
    rig(1.1); snap(k,(min(xs)+max(xs))/2,(min(zs)+max(zs))/2,(max(xs)-min(xs))*100+14,(max(zs)-min(zs))*100+14,3)
def stick(): cyl(0,0,0,.042,6,WOOD); rig(1,True); snap('stick',0,0,12,40,3)
def badge(): cyl(0,0,0,.36,.12,GOLD,(math.pi/2,0,0),.04); cyl(0,-.05,0,.285,.08,mat('bd','a31a38',.35,coat=.8),(math.pi/2,0,0),.02); torus(0,-.09,0,.29,.022,GOLD,(math.pi/2,0,0)); rig(); snap('badge',0,0,78,78,3)
def sleeve(n,c):
    m=mat('sl',c,.55,sheen=.7,bump=.06,bscale=60); r=.32
    grid(lambda u,v:((lambda a,q:(math.cos(a)*q,math.sin(a)*q,-4.6*v))(u*2*math.pi,r*(1+.35*v)*(1+.02*math.sin(v*60+2*math.sin(u*2*math.pi*2))+.02*math.sin(u*2*math.pi*7)))),120,200,m)
    cyl(0,0,.0,r*1.06,.2,GOLD,bevel=.03); 
    for z in(-.12,.12): torus(0,0,z,r*1.07,.02,GOLD)
    for i in range(12): a=i/12*2*math.pi; ball(math.cos(a)*r*1.07,math.sin(a)*r*1.07,0,.045,GEM if i%2 else BLUE)
    lathe(0,0,.1,[(r*.98,0),(r*.9,.02),(r*.85,-.05)],INK); light('AREA',(-4,-4,1),(0,0,-1.5),500,2.4,'fff0d8'); light('AREA',(4,-2,-2),(0,0,-2),260,2.4,'ff9a5a'); light('AREA',(3,3,0),(0,0,-1.5),300,2,'ffb0a0'); snap(n,0,-2.2,96,480,1.7)
TY=json.load(open(D+'/toys.json'))
def pp(P): return [(x/100,-y/100) for x,y in P]
def flat(P,y,d,m,bev=.02,off=0): o=poly(P,y,d,m,0); o.data.bevel_depth=bev; o.data.offset=-bev+off; return o
def rect(x0,z0,x1,z1,y,m,r=.012): return flat([(x0,z0),(x1,z0),(x1,z1),(x0,z1)],y,.03,m,r)
def toy(n,extra=0):
    P=[pp(q) for q in TY[n]['parts']]; A=[p for q in P for p in q]; xs=[p[0] for p in A]; zs=[p[1] for p in A]
    rig(1.1); snap(n,(min(xs)+max(xs))/2,(min(zs)+max(zs))/2,(max(xs)-min(xs))*100+16,(max(zs)-min(zs))*100+16,3.4)
G=lambda n,c,**k:mat(n,c,.36,coat=.5,**k)
def ferry():
    P=[pp(q) for q in TY['ferry']['parts']]; w=G('fw','fff6e6'); b=G('fb','1d2f4f'); o=G('fo','f08a1e'); r=G('fr','c62a2f'); gl=mat('gl','7fd0ee',.1,coat=1)
    flat(P[0],.0,.14,w); H=[(x,z) for x,z in [(-.66,-.02),(.70,.0),(.55,-.2),(-.52,-.2)]]; flat(H,-.05,.12,b,.02); rect(-.6,-.055,.62,-.025,-.12,o,.008)
    for i in range(10): rect(-.54+i*.11,.015,-.47+i*.11,.085,-.09,gl,.008)
    rect(-.6,.105,.57,.135,-.09,r,.008)
    flat(P[1],.0,.1,o,.015); rect(-.16,.195,.04,.24,-.05,b,.008); rect(-.175,.15,.05,.17,-.06,w,.005); flat(P[2],.0,.09,w,.012); rect(.37,.14,.47,.18,-.05,gl,.006)
    for x in(-.35,.12): torus(x,-.13,-.115,.03,.011,r,(math.pi/2,0,0))
    toy('ferry')
def tram():
    P=[pp(q) for q in TY['tram']['parts']]; r=G('tr','c8202c'); w=G('tw','fff3dc'); gl=mat('gl','8fd6ef',.1,coat=1); 
    flat(P[3],.03,.05,STEEL,.01)
    flat(P[0],0,.16,r); rect(-.57,.145,.6,.195,-.08,w,.012); rect(-.57,-.01,.6,.02,-.09,GOLD,.008)
    for i in range(5): rect(-.5+i*.19,.035,-.36+i*.19,.13,-.09,gl,.012)
    rect(.44,.035,.56,.13,-.09,gl,.012); rect(-.57,-.23,.6,-.19,-.09,INK,.008)
    for x in(-.33,.34): cyl(x,-.09,-.25,.1,.06,INK,(math.pi/2,0,0),.012); torus(x,-.125,-.25,.07,.012,GOLD,(math.pi/2,0,0)); ball(x,-.13,-.25,.022,GOLD)
    ball(.585,-.06,-.07,.035,mat('hl','fff2a8',.3,emit=1.5),(.6,1,1)); 
    for q in range(3): ball(-.12+q*.09,-.11,-.085,.018,GOLD)
    toy('tram')
def gull():
    P=[pp(q) for q in TY['gull']['parts']]; w=G('gw','fbfbf7'); g=G('gg','8f9db0'); y=G('gy','f6a81c'); b=G('gb','2b2f3a')
    flat(P[1],.1,.05,g,.02); flat([(.34,-.22),(.47,-.375),(.3,-.29)],.06,.03,b,.01); flat(P[2],.05,.04,y,.012)
    flat(P[0],0,.09,w); flat([(-.52,.05),(-.28,.09),(-.04,.11),(.06,.06),(.03,-.1),(.0,-.26),(-.11,-.28),(-.1,-.08),(-.32,-.03)],-.05,.05,g,.02); flat([(.02,-.2),(.0,-.27),(-.12,-.285),(-.1,-.2)],-.085,.03,b,.012); flat([(-.54,.05),(-.43,.07),(-.42,.025)],-.05,.04,b,.01)
    flat([(.46,.135),(.62,.08),(.46,.045)],-.04,.06,y,.012); ball(.55,-.085,.075,.014,mat('rr','d8352a',.4)); toy('gull')
def cat():
    P=[pp(q) for q in TY['cat']['parts']]; o=mat('co','f0953a',.6,sheen=.6,bump=.12,bscale=50); d=mat('cd','c4621c',.6,sheen=.6); w=mat('cw','fff2dd',.6,sheen=.6); p=mat('cp','f08a94',.5); f=mat('cf','cf7426',.6,sheen=.5)
    for q in P[2:]: flat(q,.11,.06,f,.022)
    flat(P[1],.04,.06,o,.025); ball(-.555,0,.135,.04,w,(.95,.9,.95)); flat(P[0],0,.13,o,.032)
    ball(.25,-.05,.15,.18,o,(1.0,.6,.87))
    for x,h in((-.27,.115),(-.16,.13),(-.05,.13)): flat([(x,h),(x+.055,h),(x+.027,h-.12)],-.075,.04,d,.01)
    for x in(.19,.25,.31): flat([(x-.014,.285),(x+.014,.285),(x,.235)],-.12,.05,d,.005)
    ball(.25,-.15,.075,.075,w,(1.15,.5,.68)); ball(.25,-.195,.107,.018,p,(1.3,.7,.9)); tube([(.205,-.2,.075),(.228,-.205,.058),(.25,-.205,.078),(.272,-.205,.058),(.295,-.2,.075)],.006,INK)
    for x in(.105,.395): flat([(x-.025,.29),(x+(-.01 if x<.2 else .01),.335),(x+.025,.285)],-.075,.03,p,.006)
    for s in(-1,1):
        for q in(0,1): tube([(.25+s*.1,-.19,.09-q*.022),(.25+s*.2,-.19,.105-q*.045)],.0045,INK)
    for x in(.215,-.22): ball(x,-.05,-.25,.075,w,(1.02,1,.5))
    tube([(.1,-.1,-.03),(.2,-.13,-.055),(.3,-.1,-.035)],.018,mat('cl','2374b8',.5)); ball(.2,-.16,-.085,.03,GOLD)
    toy('cat')
def plane():
    P=[pp(q) for q in TY['plane']['parts']]; w=G('pw','fdf7ea'); r=G('pr','d22a34'); g=G('pg','9fb1c7'); gl=mat('gl','6cc6ec',.1,coat=1)
    flat(P[0],0,.13,w,.03); flat([(-.67,.225),(-.56,.235),(-.42,.1),(-.53,.06)],-.05,.07,r,.018); flat([(.16,.0),(-.06,.02),(-.27,-.33),(-.14,-.33)],-.1,.05,r,.02); rect(-.45,-.045,.6,-.02,-.08,r,.008)
    for i in range(8): ball(-.32+i*.085,-.085,.055,.02,gl,(1,.5,1.25))
    flat([(.44,.1),(.55,.065),(.6,.03),(.43,.03)],-.05,.06,gl,.012); cyl(.06,-.15,-.15,.045,.16,g,(0,math.pi/2,0),.015)
    # a small moon and star on the tail
    torus(-.555,-.105,.165,.022,.008,w,(math.pi/2,0,0)); toy('plane')
def umbrella():
    P=[pp(q) for q in TY['umbrella']['parts']]; r=mat('ur','d3222f',.42,coat=.4,sheen=.3); w=mat('uw','fff3dc',.42,coat=.4,sheen=.3)
    E=[-.78,-.52,-.26,0,.26,.52,.78]; import bisect
    for i in range(6):
        a,b=E[i],E[i+1]
        def f(u,v,a=a,b=b):
            x=(a+(b-a)*u); edge=-.11+ (.09*math.sin(math.pi*u)); top=.44*math.sqrt(max(0,1-(v*0)**2)); c=math.cos((1-v)*math.pi/2); X=x*c**.9 if v>0 else 0; Z=.44-(.44-edge)*(1-math.cos(v*math.pi/2)); return (X,-.16*math.sin(v*math.pi/2)*(1-(x/.8)**2)-.02,Z)
        grid(f,20,26,r if i%2 else w,.02)
    for x in E: tube([(x*math.cos((1-v)*math.pi/2)**.9 if v else 0,-.16*math.sin(v*math.pi/2)*(1-(x/.8)**2)-.045,.44-(.44+.11)*(1-math.cos(v*math.pi/2))) for v in [q/10 for q in range(11)]],.008,GOLD)
    cyl(0,0,.0,.018,.8,WOOD); ball(0,-.03,.48,.03,GOLD); tube([(0,0,-.3),(0,0,-.4),(.05,0,-.45),(.1,0,-.4)],.022,WOOD); rig(1.1); snap('umbrella',0,.02,174,112,3.4)
def sign():
    box(0,.02,0,3.9,.14,.98,WOOD,.09); box(0,-.05,0,3.7,.1,.8,GOLD,.05); box(0,-.09,0,3.56,.08,.66,mat('sg','a3172f',.55,sheen=.7,bump=.08,bscale=40),.04)
    for x in(-1.8,1.8):
        for z in(-.36,.36): ball(x,-.1,z,.045,GOLD,(1,.6,1))
    for x in(-1.45,1.45): torus(x,-.02,.56,.07,.022,GOLD,(math.pi/2,0,0))
    rig(1.25); snap('sign',0,.06,404,122,2)
def bead():
    b=mat('n1','1440b8',.06,coat=1,sss=.05); w=mat('n2','fbfdff',.12,coat=1); l=mat('n3','4fc3f2',.1,coat=1); k=mat('n4','0c1022',.06,coat=1)
    ball(0,0,0,.24,b,(1,.42,1)); ball(0,-.072,0,.158,w,(1,.32,1)); ball(0,-.1,0,.108,l,(1,.34,1)); ball(0,-.122,0,.056,k,(1,.4,1)); torus(0,0,.27,.045,.016,GOLD,(math.pi/2,0,0)); rig(1.1); snap('bead',0,.03,62,70,4)
def puff():
    random.seed(9); m=mat('pf','fff0d8',.9,sss=.4,sheen=.6); P=[ball(0,0,0,.24,m)]
    for i in range(11): a=i/11*2*math.pi+random.random()*.3; r=random.uniform(.2,.27); P.append(ball(math.cos(a)*r,-.05*random.random(),math.sin(a)*r*.85,random.uniform(.12,.18),m))
    merge(P,.015,5,m); rig(1.15); snap('puff',0,0,92,86,3)
def ghost():
    m=mat('gh','eef4ff',.55,sss=.35,sheen=.5,coat=.1,emit=.12); 
    def f(u,v):
        a=u*2*math.pi; t=v*1.0
        if t<.5: q=t/.5*math.pi/2; r=.5*math.sin(q); z=.1+.5*math.cos(q)
        else: q=(t-.5)/.5; r=.5+.05*q**2; z=.1-.72*q
        wave=max(0,t-.62)/.38; r*=1+.11*wave*math.cos(a*7); z+=.075*wave*math.cos(a*7+.6)
        return (math.cos(a)*r,math.sin(a)*r*.8,z)
    grid(f,168,70,m,.02)
    for s in(-1,1):
        give(tube3([(s*.4,-.1,-.02,.13),(s*.54,-.17,.0,.115),(s*.66,-.2,.09,.09),(s*.72,-.2,.19,.07)],n=14),m); ball(s*.3,-.375,-.03,.07,mat('pk','ffa0b4',.6),(1,.22,.62))
    fz=mat('fz','b3202e',.6,sheen=.6,bump=.1,bscale=40); lathe(.1,0,.55,[(.19,0),(.17,.1),(.145,.22),(.13,.235),(0,.235)],fz).rotation_euler=(-.08,.2,0); soft(bpy.context.collection.objects[-1])
    give(tube3([(.15,-.02,.79,.011),(.27,-.1,.79,.011),(.33,-.14,.68,.011)],n=8),GOLD)
    for q in range(6): give(tube3([(.33+(q-2.5)*.008,-.14,.69,.007),(.335+(q-2.5)*.016,-.145,.58,.006)],n=4),GOLD)
    rig(1.0); snap('ghost',0,.1,172,166,3)
def wing():
    o=mat('w1','f08a24',.55,sheen=.8,bump=.12,bscale=50); d=mat('w2','3a1a34',.5,sheen=.6); y=mat('w3','ffd76a',.5,sheen=.6); t=mat('w4','2fb3b8',.45,sheen=.6)
    def blob(c,a,b,rot,yy,m,k=1,n=60,pinch=.0):
        P=[]
        for i in range(n):
            q=i/n*2*math.pi; x=math.cos(q)*a*k*(1+pinch*math.cos(q)); z=math.sin(q)*b*k*(1+.12*math.cos(q)); P.append((c[0]+x*math.cos(rot)-z*math.sin(rot),c[1]+x*math.sin(rot)+z*math.cos(rot)))
        poly(P,yy,.02,m,.012)
    up=((.33,.2),.34,.2,.62); lo=((.25,-.17),.24,.165,-.55)
    for (c,a,b,ro) in(lo,up): blob(c,a,b,ro,0,d,1,pinch=.12); blob(c,a,b,ro,-.02,o,.84,pinch=.12); blob((c[0]*.8,c[1]*.8),a,b,ro,-.04,y,.46,pinch=.2)
    for x,z,q in((.53,.36,.045),(.42,.43,.03),(.6,.25,.028),(.4,-.28,.035)): ball(x,-.05,z,q,t,(1,.3,1)); ball(x,-.065,z,q*.5,mat('w5','fff6de',.5),(1,.3,1))
    rig(1.0); snap('wing',.32,.05,78,92,4)
def moth():
    b=mat('mb','4a2440',.7,sheen=1,bump=.5,bscale=30); merge([ball(0,-.05,.14,.075,b),ball(0,-.05,.03,.07,b,(1,1,1.3)),ball(0,-.04,-.14,.052,b,(1,1,2.1))],.01,6,b)
    for q in range(3): torus(0,-.04,-.09-q*.06,.05-q*.006,.012,GOLD)
    for s in(-1,1): ball(s*.036,-.115,.165,.027,mat('me','fffdf6',.1,coat=1),(1,.6,1)); ball(s*.036,-.133,.163,.014,INK,(1,.5,1)); give(tube3([(s*.02,-.06,.2,.01),(s*.07,-.07,.29,.009),(s*.13,-.07,.33,.008)],n=8),b); ball(s*.135,-.07,.335,.02,GOLD)
    rig(1.0); snap('moth',0,.03,36,72,4)
ALL=['kbody','kcrown','karm','kboot','kcape','door','leaf','plank','wall','brim','stage','curtain','swag','lamp','key','lock','tomato','boxer','glove','whale','elephant','turtle','bird','cplank','stick','badge']+['sleeve_'+k for k in('dog','dragon','croc','rabbit','flick')]
SL=dict(dog='b01c38',dragon='1f8a5f',croc='2470a4',rabbit='6b3fa8',flick='dc7426')
if __name__=='__main__':
    p=D+'/box.json'
    for n in sys.argv[1:] or ALL:
        reset(40); bpy.context.scene.view_settings.exposure=.2; M(); BOX.clear()
        try:
            if n.startswith('sleeve_'): sleeve(n,SL[n[7:]])
            elif n in('whale','elephant','turtle','bird','cplank'): cut('plank' if n=='cplank' else n); 
            else: globals()[n]()
        except Exception as e: import traceback; traceback.print_exc(); continue
        if n=='cplank': os.rename(OUT+'/plank.png',OUT+'/cplank.png'); BOX['cplank']=BOX.pop('plank')
        b=json.load(open(p)) if os.path.exists(p) else {}; b.update(BOX); json.dump(b,open(p,'w'))
