"""照片中的钣金、操作面板及配电件。仅表达外观，不提供接线定义。"""
from math import pi, sin, cos, sqrt
from photo_geometry import Module, arc, terminal, cap, harness, chip, chinese_font


def driver():
    m=Module()
    b=m.base
    b.box("dark",0,0,-2,122,188,4,1.4)
    for x in (-55,55):
        for y in (-87,87):
            b.screw(x,y,0,2.85)
    b.box("mask",0,0,.85,99,156,1.7,.22)
    p=m.parts
    for x,n in [(-45,2),(-29,4),(-7,4),(17,5),(41,4)]:
        terminal(p,x,81,n,1,z=3)
    terminal(p,0,-81,3,-1,z=3)
    for i in range(8):
        p.box("black",-37+i*10.6,52,6.3,8,14,10,.5)
        p.box("steel",-37+i*10.6,60,7,7,5,10,.34)
    # 只补通风缝中可见的深色内衬和散热肋，内部线路无照片依据。
    p.box("black",0,-12,5,88,103,6,.35)
    for i in range(17):
        p.box("key",-40+i*5,-11,11,1.5,99,7,.32)
    c=m.cover
    for x in [-51,51]:
        c.box("cover",x,0,12.6,2,171,25,1)
    # 折边壳体用两个独立风口区、16 条贯通槽复原。
    c.box("cover",0,59.5,25,103,53,2,.5)
    c.box("cover",0,-74.5,25,103,23,2,.5)
    c.box("cover",0,-15,25,11,96,2,.35)
    for x in [-49,49]:
        c.box("cover",x,-15,25,5,96,2,.35)
    for i in range(16):
        for x in [-26,26]:
            c.box("cover",x,28.65-i*6,25,41.2,3.3,2,.29)
    # 丝印表中仅保留可辨文字，线缆挡住的格子留空。
    for j, row in enumerate([["+24V","GND","+24V","GND","GRE","RED","GND","L/TXD","R/RXD","+5V","H Z","","","","GND","RL+","RL-","P+","P-"],
                             ["+24V","GND","+24V","GND","GRE","RED","GND","TXD","RXD","+5V","H C","H B","H A","GND","","","","",""]]):
        y=70-j*14.4
        c.border("paper",0,y,26.09,91,13.62,.32)
        for i, s in enumerate(row):
            if s:
                c.text("paper",s,-43+i*4.78,y,26.14,3.3,-pi/2)
        for i in [2,6,9,15,17]:
            c.box("paper",-45.3+i*4.78,y,26.11,.28,13.6,.12)
    harness(m.leads,17,101,1,-11,("grey","white","blue","wire"),8)
    m.leads.pipe("wire",[(-49,98,24),(-30,80,34),(34,46,35),(58,13,30),(61,-40,27)],2.4)
    m.leads.pipe("paper",[(60,-20,27.8),(61,-32,27.3)],2.55)
    return m


def panel():
    m=Module()
    b=m.base
    b.box("dark",0,0,-4,112,116,3.3,1.45)
    b.box("black",0,0,6,111,98,17,1.6)
    for x in [-50,50]:
        for y in [-55,55]:
            b.screw(x,y,-2.35,2.18)
    terminal(m.parts,6,51,3,1,z=0)
    terminal(m.parts,-31,-49,4,-1,z=0)
    terminal(m.parts,-7,-49,3,-1,z=0)
    harness(m.leads,-31,-69,-1,-4)
    c=m.cover
    c.box("dark",0,0,17.8,128,113,8,1.5)
    c.box("black",0,0,21.95,108,91,1.2,.55)
    c.box("cyan",0,0,22.75,106.4,89.4,.66,.24)
    c.box("black",0,11,23.16,82.5,41,.51,.2)
    c.box("glass",0,11,23.45,80.6,39.4,.57,.21)
    for x,y,t in [(-21,-25,"ESC"),(-6,-25,"left"),(6,-19,"up"),(6,-32,"down"),(18,-25,"right"),(33,-25,"ENT")]:
        c.disc("dark",x,y,23.27,5.97,.58,32)
        c.disc("cyan",x,y,23.62,5.52,.52,32,.18)
        if t in ("ESC","ENT"):
            c.text("white",t,x,y,23.94,3.37)
        else:
            a={"up":0,"right":-pi/2,"left":pi/2,"down":pi}[t]
            points=[(x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)) for u,v in [(0,3.64),(-3.17,-2.72),(0,-1.44),(3.17,-2.72)]]
            c.polygon("white",points,23.98,.16)
    c.border("white",-37,-25,23.21,7.54,7.54,.34)
    c.pipe("white",[(-37+2.32*cos(.65*pi+i*1.7*pi/22),-25+2.32*sin(.65*pi+i*1.7*pi/22),23.31)
                    for i in range(23)],.24,7,1)
    c.box("white",-37,-23.1,23.35,.52,2.23,.38)
    return m


def plate():
    m=Module()
    b=m.base
    b.box("steel",0,0,-1.1,118,78,2.2,.88)
    for u in (-54,54):
        for v in (-34,34):
            b.screw(u,v,0)
    c=m.cover
    c.box("paper",0,0,.26,100,54,.5,.23)
    c.text("black","evolve",-35,20,.57,6.7)
    c.text("key","10 / 2024",36,20,.57,3.8)
    c.box("key",0,14,.64,99,.48,.08)
    # 铭牌只对应第 6 张。序列号未抄入模型。
    title = "速通门    AB门" if chinese_font() else "AB"
    c.text("dark",title,-25,8,.62,5.15)
    for i,line in enumerate(["100 - 120 VAC    /    200 - 240 VAC", "3.0 A / 115 VAC    1.7 A / 230 VAC", "50 / 60 Hz"]):
        c.text("dark",line,-18,-1-i*8,.62,3.53)
    c.text("dark","UK",24,-10,.62,6.1)
    c.text("dark","CA",24,-15,.62,6.1)
    c.text("dark","CE",38,-13,.62,8.2)
    return m


def supply():
    m=Module()
    b=m.base
    b.box("steel",0,0,-1,98,159,2,.4)
    b.box("ceramic",0,0,2,94,148,2,.55)
    for x in [-48.5,48.5]:
        b.box("steel",x,0,14,1.45,158,30,.42)
    b.box("steel",0,79,14,96,1.32,29,.37)
    for x in (-43,43):
        for y in (-55,73):
            b.screw(x,y,3)
    p=m.parts
    # 开孔中可见的变压器、绕组、电解电容、散热片和盘状器件。
    p.box("dark",21,25,13,37,48,20,1.8)
    p.box("yellow",21,25,16,33,43,19,3.1)
    for y in (13,36):
        p.box("cream",21,y,25.56,31,6,.32,.15)
    for y in [-28,53]:
        p.box("black",-26,y,12,29,26,18,1.9)
        for i in range(11):
            p.box("copper",-36+i*1.95,y,17,1.46,21,10,.68)
        for k in [-1,1]:
            p.box("cream",-26,y+k*10,22,26,3.4,3.2,.72)
    for x,y,r in [(-32,13,11),(-14,5,7),(8,-35,7.4),(25,-33,7.4),(39,-31,5.4)]:
        p.disc("black",x,y,12,r,18,22,.84)
        p.disc("silver",x,y,21.05,r*.83,.31,22)
        for t in (.44,2.01):
            p.box("key",x,y,21.22,r*1.4,.27,.07,angle=t)
    for x in [-4,2,8,15]:
        p.disc("blue",x,-13,11,2.61,12)
    # 低矮元件和压条位于主变压器与电容的间隙中。
    for x,y in [(-8,-36),(-4,32),(-36,-9),(23,-20)]:
        for j in range(3):
            u,v=x,y+4.6*j
            p.box("ceramic",u,v,6.1,7,2.5,3,.62)
            p.box("steel",u-3.1,v,6.12,1.05,2.66,3.1,.22)
            p.box("steel",u+3.1,v,6.12,1.05,2.66,3.1,.22)
            p.box("red",u+.61,v,7.71,.75,2.29,.19)
    for x in (-44,45):
        p.box("steel",x,5,13,1.3,92,20,.26)
    for i in range(7):
        p.box("silver",-4+i*6.23,63,12,2,20,18,.44)
    # 蜂窝格采用贯通的六边形空腔。保留内壁，不用黑色贴图代替孔。
    c=m.cover
    radius=3.92
    step=sqrt(3)*radius
    for row in range(20):
        y=-43+row*1.5*radius
        for col in range(13 if row%2 else 14):
            x=(col-(6 if row%2 else 6.5))*step
            outer=[(u*radius,v*radius) for u,v in arc(6,pi/6)]
            inner=[(u*(radius-.43),v*(radius-.43)) for u,v in arc(6,pi/6)]
            c.perforation("silver",x,y,28,inner,outer,1.1)
    for x in (-1,1):
        c.box("silver",x*46.32,14,28.32,5.6,127,1.16,.25)
    c.box("silver",0,75,28.45,98,9,1.12,.25)
    c.box("silver",0,-54.1,28.45,98,18.6,1.12,.25)
    c.box("paper",0,-54,29.16,95,17.4,.33,.12)
    c.box("red",-42.8,-49,29.44,8.3,4.2,.26)
    c.text("white","MW",-42.8,-49,29.6,3.68)
    c.text("black","LRS-150-24",-23,-49,29.54,4.38)
    c.text("dark","INPUT  100-120 / 200-240 VAC",-22,-53,29.54,2.6)
    c.text("dark","OUTPUT  24 V      6.5 A",-23,-56.4,29.54,2.64)
    c.text("dark","MEAN WELL",12,-50,29.54,3.5)
    c.text("key","CE  UKCA",34,-50,29.54,4.43)
    c.text("dark","L         N         PE         -V          -V         +V         +V",0,-60,29.54,2.79)
    c.box("yellow",-35,32,29.25,17,45,.39,.19)
    c.border("black",-35,32,29.5,15,43,.24)
    for i,line in enumerate(["INPUT VOLTAGE", "SELECT BY SWITCH", "CHECK BEFORE ON"]):
        c.text("dark",line,-31-4*i,32,29.6,3.34,-pi/2)
    p.box("black",0,-70,9,82,17,12,.73)
    for i in range(7):
        x=(i-3)*11.1
        p.box("brass",x,-70,15.4,9.27,12,1.3,.36)
        p.screw(x,-69,16.18,3.5)
        p.box("dark",x+5.55,-70,18,1.32,17,10,.5)
        key=["red","blue","yellow","blue","blue","red","red"][i]
        m.leads.box(key,x,-80,16,6.37,9.4,5.9,.85)
        m.leads.pipe(["red","wire","yellow","wire","wire","red","red"][i],
                     [(x,-84,16),(x,-90,16),(x*.94,-96,18),(x*.79,-102,19)],1.51)
    return m


def breaker():
    m=Module()
    b=m.base
    b.box("cream",0,0,11,37,83,22,1.28)
    p=m.parts
    for sign in (-1,1):
        for i,x in enumerate((-11,-1,11)):
            p.box("cream",x,31*sign,26,10 if i<2 else 13.6,20,13,1)
            p.disc("key",x,32*sign,32.6,3.58,.5)
            p.screw(x,32*sign,32.9,2.08)
    p.box("cream",0,0,34,36.9,48.2,24,1.8)
    c=m.cover
    c.box("paper",-8,0,47,20,45,3,.64)
    c.box("paper",10,0,47,15.2,45,3,.64)
    c.text("red","XI",-5,16,48.6,4.12)
    c.text("key","ELECTRIC",-8,12.1,48.6,2)
    c.text("key","N",-12,22,48.6,3.7)
    c.box("key",-8,-5,49,14.4,21,2,.7)
    c.box("red",-8,-10,53,15,9,8,1.1)
    c.box("red",-8,-7,57,17,4,3,.64)
    c.text("white","I",-8,-10.8,57.1,3)
    c.box("key",10,10,50,7,6,3,.65)
    c.text("paper","R",10,10,51.62,3.66)
    c.box("yellow",10,-16,51,7.7,5.1,5.2,.58)
    c.border("key",10,-3,48.62,10,12)
    for i in range(3):
        c.box("key",7+i*3,-3,48.64,.18,8,.12)
        c.disc("key",7+i*3,-1,48.72,.59,.12)
    return m


def rail(standalone=False):
    m=Module()
    b=m.base
    # 单门机的接地端子已有独立编号 #102，不再把图 5 的 PE 位装到 #168 上。
    length=83 if standalone else 101
    b.box("steel",0,0,1,length,35,2,.33)
    for y in [-14,14]:
        b.box("silver",0,y,4,length,1.68,6,.3)
        b.box("silver",0,y*1.12,7,length,5,1.5,.29)
    p=m.parts
    positions = [(i-4.5)*7.32 for i in range(10)] if standalone else [-42,-34.5,-27,-19.5,-12,-4.5,40]
    for idx,x in enumerate(positions):
        earth = not standalone and x==40
        k="yellow" if earth else "duct"
        p.box(k,x,0,13,7.16,43,13,.7)
        for sign in [-1,1]:
            p.box(k,x,sign*13,23,7,16,8,.65)
            p.disc("dark",x,14.6*sign,27.1,2.24,.42,12)
            p.screw(x,14.6*sign,27.39,1.35)
            p.box("black",x,sign*20.94,21,4.5,1,5)
        p.box("cream",x,0,20,6.55,7,.68,.23)
        p.text("key","PE" if earth else str(idx+1),x,0,20.41,2.68)
    return m


def duct():
    m=Module()
    b=m.base
    b.box("duct",0,0,0,28,172,2,.44)
    for x in [-13,13]:
        b.box("duct",x,0,3,2.18,172,7,.33)
        for i in range(14):
            y=-78+i*12
            b.box("duct",x,y,13,1.8,6.75,18,.32)
            b.box("duct",x,y,23,2.3,10.4,7,.48)
            b.box("duct",x*.88,y,26,4.6,10.4,1.57,.28)
    for i in [-1,0,1]:
        m.leads.pipe("wire",[(i*6,-85,10),(i*6+1,0,11),(i*6,85,10)],2.75)
    return m

