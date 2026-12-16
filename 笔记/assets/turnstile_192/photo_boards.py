"""按照片可辨识的外观建立板卡族。同形板复用网格，不确定功能不赋予具体型号。"""
from math import pi, atan2, hypot
from photo_geometry import Module, pcb, chip, cap, lamp, terminal, passives, jst, harness, arc


def tracks(p, x, y, dx, dy, count=5):
    """局部扇出走线，用于表达蚀刻层次，不是电路原理图。"""
    offset = .48
    for i in range(count):
        start = x + offset*i
        p.box("trace",start,y+dy*.25,.043,.24,abs(dy*.5),.065)
        p.box("trace",start+dx/2,y+dy*.75,.043,hypot(dx,dy*.5),.23,.065,angle=atan2(dy*.5,dx))
        p.disc("brass",start+dx,y+dy,.08,.18,.08,7)


def dip(p,x,y):
    p.box("red",x,y,2.65,9,10,5.2,.44)
    p.text("white","ON",x,y+3.1,5.28,2.3)
    for i,u in enumerate([x-1.85,x+1.85]):
        p.box("well",u,y,5.27,1.83,3.6,.14)
        p.box("cream",u,y+(-.85 if i else .85),5.86,1.55,1.84,1.2,.18)
        p.text("white",str(i+1),u,y-3.12,5.28,2.3)


def io_board(adjustable=False):
    m=Module()
    pcb(m,108,60)
    p=m.parts
    # 图 1 两板都有上下两排分组端子。图 6/7 右侧被盖板遮挡。
    for sign in [-1,1]:
        for i, (x,n) in enumerate([(-38,4),(-17,4),(4,4),(20,2),(33.5,3)]):
            plugged = (i != 2) if not adjustable else (i > 2 or (sign == 1 and i == 0))
            terminal(p,x,24*sign,n,sign,plugged)
    dip(p,-48,4)
    lamp(p,-48,-9)
    p.text("silk","D", -51,-9,.15,2)
    chip(p,-35,1.3,9,9,12,True)
    tracks(m.base,-39,-4,-2,-8)
    passives(p,-41,9,7,2)
    passives(p,-25,-6,2,5)
    chip(p,-14,3,6,5,4)
    chip(p,-2,6,11,5,7)
    passives(p,-17,11,6,2)
    passives(p,-11,-3.5,5,2)
    for i in range(8):
        x=-39+i*5.4
        p.box("dark",x,-11.55,1.26,2.32,3.4,2,.2)
        for j in (-1,1):
            p.box("solder",x,-11.55+j*1.95,.44,1.8,1.29,.64)
        p.text("silk",("I" if adjustable else "O")+str(i+1),x,-16.55,.15,2.34)
    p.text("silk","GND    +V",13,-16.55,.15,2.14)
    p.text("silk","CH  CL  GND",34,-16.55,.15,2.14)
    for x in (9,39):
        tracks(m.base,x,12,-4,-17)
        passives(p,x,-10,2,2)
    if adjustable:
        p.box("blue",14,10,4.2,10,10,8,.55)
        p.disc("blue",14,10,8.84,4.5,1.6,24,.22)
        p.box("well",14,10,9.68,7.6,1.1,.15,angle=-.77)
        cap(p,14,.5)
        cap(p,24,-11)
        p.box("key",15,-9,3.8,7,7,7,.4)
        p.text("silk","150",15,-9,7.35,2.6)
        for x in (5,28,39):
            chip(p,x,3,5,5,4)
        harness(m.leads,-39,44,1,14)
    else:
        chip(p,12,3,5,5,4)
        cap(p,24,11)
        cap(p,40,-1)
        p.box("key",36,10,3.7,11,12,7.4,.82)
        p.text("cream","470",36,10,7.5,4.0)
        p.box("solder",26,-2,1.1,12,12,1.8,.2)
        p.box("black",26,-1,3.7,11,8.4,4.4,.3)
        for i in range(5):
            p.box("silver",22+i*2,5,1.46,1.12,4.5,1.23,.18)
        p.box("dark",25,-11.4,1.4,6,3.7,2.76,.34)
        p.text("white","200",25,-11.4,2.81,1.9)
        harness(m.leads,-17,-44,-1,15)
        harness(m.leads,34,44,1,-12,("wire","yellow","red"))
    p.box("socket",50,0,4.1,8.4,26,8.2,.3)
    for i in range(5):
        p.box("well",50,i*5-10,8.23,6,4.5,.24)
        p.box("brass",50,i*5-10,9,1,1,1.65)
    return m


def shielded():
    m=Module()
    pcb(m,100,102)
    p=m.parts
    terminal(p,-25,46,6,orange=True)
    jst(p,5,46)
    # 屏蔽罩外部仅能看见冲孔和翻边，罩下留空。
    plate=m.cover
    for sx in (-1,1):
        plate.box("steel",-6+sx*27.5,-17,3,.65,54,6)
        plate.box("steel",-6,-17+sx*26.5,3,55,.65,6)
    for i in range(3):
        for j in range(2):
            inside=[(1.9*x,1.9*y) for x,y in arc(16,pi/4)]
            outside=[(9.25*x/max(abs(x),abs(y)),13.5*y/max(abs(x),abs(y))) for x,y in arc(16,pi/4)]
            plate.perforation("silver",-24.5+i*18.5,-30.5+j*27,5.98,inside,outside,.8)
    for side in (-1,1):
        for i in range(39):
            u=-31.6+i*1.34
            p.box("solder",u,-17+side*27.94,1,.73,1.8,1.32)
            p.box("solder",-6+side*28.6,-42+i*1.3,.65,1.74,.76,1.22)

    p.box("steel",33,43,7,17.8,21,14,.4)
    p.box("black",33,53.58,7.1,14.4,.24,10.9)
    p.box("well",33,53.75,7.2,12,.15,9.2)
    for i in range(8):
        p.box("brass",29.5+i,53.93,5,.5,.42,4)
        p.box("solder",29.5+i,31,1,.62,3,1.33)
    for x in (25,41):
        p.box("silver",x,38,1,3.5,2.7,1.4,.24)
    for y in [1,-21]:
        jst(p,-45,y,3)
    chip(p,36,19,15,8.8,11)
    chip(p,11,23,7,7,8,True)
    p.box("black",34,-4,1.35,7.4,7.4,2.5,.26,pi/4)
    for x in [26,41]:
        passives(p,x,-15,2,9)
    passives(p,-45,-34,3,4)
    passives(p,23,-30,4,5)
    passives(p,-10,15,4,7)
    passives(p,-43,13,5,3)
    cap(p,-24,24)
    cap(p,-42,32)
    chip(p,-35,24,6,5,4)
    for x,y in [(-17,17),(40,-25)]:
        p.box("key",x,y,2.5,7.4,7,5,.65)
        p.text("white","100",x,y,5.07,2.6,pi/2)
    for x in [31,41]:
        p.box("steel",x,-37,1.6,7.4,5,3,.25)
        p.disc("dark",x,-37,3.7,1.7,1.6)
    tracks(m.base,3,32,3,-17,8)
    lamp(p,-42,7,"on")
    lamp(p,44,31,"ok")
    harness(m.leads,-24,66,1,-12,("red","white","yellow","wire"))
    m.leads.pipe("grey",[(5,50,6),(8,60,9),(19,57,16),(22,31,21),(25,-18,18),(20,-62,14)],2.8)
    m.leads.pipe("wire",[(18.7,57.5,16),(21.4,48,20),(22.2,31,21)],3.1)
    return m


def converter():
    m=Module()
    pcb(m,76,43,"dark")
    p=m.parts
    p.text("white","WG <--> RS232    RS485", -4,18,.22,3.35)
    p.text("silk","WG", -14,-18,.12,2.9)
    p.border("silk",-13.5,-11,.12,13,4.2,.14)
    for x,y in [(-17,4),(-9,-2),(-17,-8),(6,6),(9,-11)]:
        tracks(m.base,x,y,-2.4,6.6,4)
    for i in range(9):
        for x in [-21,15]:
            p.text("silk","R"+str(i+1),x,-10.8+i*2.3,.1,1.53)
    for col in [-24,11.6]:
        p.border("silk",col,.25,.12,3.2,24.8,.13)
    for u in (-13.2,-7.5,3,9):
        p.box("solder",u,14.4,.4,2.48,1.24,.62)
        p.box("black",u,14.4,.7,1.6,1.26,.56)
    for i in range(9):
        y=(i-4)*2.49
        p.box("solder",19.66,y,1.09,2.6,1.1,1.23,.21)
    p.box("socket",-32,0,5.2,9,30,10.4,.5)
    for i in range(5):
        y=11.8-i*5.9
        p.disc("silver",-32,y,10.52,2.28,.42,16)
        p.box("dark",-32,y,10.77,3.9,.54,.12,angle=.4)
        p.box("well",-36.56,y,5.2,.26,3.7,4.5)
    chip(p,-14,1,9,9,9)
    chip(p,3,10,6,5,5)
    chip(p,6,-9,5,4.1,3)
    for u in [-24,11.6]:
        passives(p,u,-11,1,11)
    lamp(p,3,1)
    for x in [-18,-15,-12,-9]:
        p.disc("brass",x,-11,.13,1,.18)
        p.disc("well",x,-11,.24,.54,.08)
    # D-sub：梯形外壳、两排孔位、两端六角柱。
    p.box("black",28,0,6.6,16,30,13.2,.6)
    for y in (-12.5,12.5):
        p.box("steel",29.6,y,13.54,11,2.9,1.08,.25)
        p.screw(26.8,y,14.1,1.51)
    p.box("steel",36,0,6.6,2.1,32,13.5,.45)
    # 横向插口由局部几何旋转到 X 轴。
    q=m.cover
    q.polygon("silver",[(-6.8,-3.8),(6.8,-3.8),(8.2,3.8),(-8.2,3.8)],2.7,5.4)
    q.polygon("dark",[(-6.1,-3.1),(6.1,-3.1),(7.3,3.1),(-7.3,3.1)],5.45,.25)
    for n,h in [(4,-1.32),(5,1.32)]:
        for k in range(n):
            u=2.56*(k-(n-1)*.5)
            q.disc("brass",u,h,5.6,.76,.26)
            q.disc("well",u,h,5.77,.44,.16)
    for sign in (-1,1):
        q.disc("silver",sign*12.45,0,2.8,2.78,5.6,6)
        q.disc("key",sign*12.45,0,5.7,1.1,.28)
    q.vertices=[(37+z,x,6.6+y) for x,y,z in q.vertices]
    m.leads.box("black",56,0,6.6,24,33,17,1.9)
    m.leads.box("wire",70,0,6.6,12,15,11,1.45)
    m.leads.pipe("wire",[(73,0,6.6),(80,0,6.6),(89,5,6.6),(95,18,7)],3.48)
    return m


def inputs():
    m=Module()
    pcb(m,103,72)
    p=m.parts
    c=m.cover
    c.box("black",0,0,6,103,72,4,.64)
    for x in [-48,48]:
        for y in [-32,32]:
            c.screw(x,y,8,1.63)
            p.disc("brass",x,y,2.1,2,4,6)
    for sign in [-1,1]:
        for i in range(4):
            x=-35+i*16
            terminal(p,x,36*sign,3,sign,True,True)
            n=(i+1 if sign==1 else i+5)
            c.text("white","+V  GND  IN"+str(n),x,24*sign,8.1,2.85,pi/2)
        terminal(p,27,36*sign,2,sign)
        terminal(p,39,36*sign,2,sign)
        c.text("white","+V   GND",27,24*sign,8.1,2.7,pi/2)
        c.text("white","+5V  GND" if sign==1 else "RX  TX",39,24*sign,8.1,2.7,pi/2)
    for i in range(8):
        c.text("white","I"+str(i+1),-37+10.8*i,0,8.1,3.6,pi/2)
    c.text("white","Link",45,8,8.1,3.2,pi/2)
    c.text("white","Power",45,-15,8.1,3.2,pi/2)
    harness(m.leads,-19,56,1,-15,("red","black","white"))
    harness(m.leads,13,-56,-1,-12,("yellow","black","red"))
    return m


def digit():
    m=Module()
    pcb(m,106,66)
    p=m.parts
    terminal(p,-13,27,4,1,True,True)
    terminal(p,16,27,4,1,False)
    terminal(p,33,27,2,1,False)
    for x in [-23,22]:
        terminal(p,x,-28,7,-1)
    # 一位横装七段管与两只轻触键。未点亮，不把段形读成运行状态。
    p.box("cream",-15,5,5.1,23,15,10.2,.5)
    p.box("black",-15,5,10.3,22,14.2,.55,.25)
    def segment(x,y,a):
        from math import sin,cos
        pts=[(x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a))
             for u,v in [(-3.5,0),(-2.6,-.78),(2.6,-.78),(3.5,0),(2.6,.78),(-2.6,.78)]]
        p.polygon("cream",pts,10.7,.25)
    for x in [-22.8,-15,-7.2]:
        segment(x,5,pi/2)
    for x in [-18.9,-11.1]:
        for y in [.84,9.16]:
            segment(x,y,0)
    p.disc("cream",-24,0,10.65,.77,.25)
    for x in [-20,-10]:
        p.box("steel",x,17,1.64,7,5,3.25,.21)
        p.disc("dark",x,17,3.8,1.67,1.4)
    jst(p,2,4,2)
    chip(p,16,5,8,9,9,True)
    passives(p,25,-1,3,6)
    passives(p,-42,-3,4,4)
    p.box("key",37,4,3,8,8,5.9,.62)
    p.text("silk","220",37,4,6.1,2.7)
    for i in range(14):
        x=-40+6.2*i
        p.box("black",x,-14,2.9,4.6,7.8,5.6,.33)
        for j in [-1,1]:
            p.box("brass",x+j*.91,-14,5.88,.78,4.7,.55)
            p.box("solder",x+j*.91,-14,6.3,.65,.78,.68)
    m.base.border("silk",-37,19,.1,18,16)
    harness(m.leads,-30,-48,-1,-14)
    return m

