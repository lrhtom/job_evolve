"""实拍部件共用造型工具。局部坐标从正面读图，X 向右，Y 向上，Z 朝观察者。
数值用毫米表达相对比例，未经过实物测量。导出 Blender 时统一换算为米。
"""
from math import cos, sin, tau, pi
from functools import lru_cache
from pathlib import Path

import bpy
from mathutils import Vector, Matrix

# 丝印用矢量轮廓。所有接头、通风孔和线束均由实体几何构成。
COLORS = {
    "mask": "116048", "trace": "287a57", "edge": "b6a67c", "silk": "e1e9d5",
    "solder": "aeb8bd", "steel": "a8b2be", "silver": "d0d4da", "brass": "d9a552",
    "copper": "bd652d", "dark": "252930", "black": "13171d", "well": "060b11",
    "cover": "30353d", "key": "414b56", "green": "78bd5b", "socket": "4b954f",
    "lip": "9bd876", "blue": "1868be", "red": "ca3235", "yellow": "f6cb25",
    "wire": "1d2027", "grey": "a8b0bc", "paper": "efeee1", "orange": "fa8430",
    "white": "f8f9f7", "cream": "ddded6", "cyan": "15b7cf", "glass": "122941",
    "on": "ff1616", "ok": "47ff59", "ceramic": "c49d75", "duct": "909db1",
}


@lru_cache(None)
def material(key):
    color = COLORS[key]
    rgb = [int(color[i:i+2], 16) / 255 for i in (0, 2, 4)]
    linear = [v / 12.92 if v <= 0.04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb]
    mat = bpy.data.materials.new("Photo_" + key)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    mat.diffuse_color = (*linear, 1)
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    metal = key in ("steel", "silver", "solder", "copper", "brass")
    shader.inputs["Metallic"].default_value = .77 if metal else .04
    shader.inputs["Roughness"].default_value = .16 if key == "glass" else .34 if metal else .49
    if key in ("on", "ok"):
        shader.inputs["Emission Color"].default_value = (*linear, 1)
        shader.inputs["Emission Strength"].default_value = 3.0
    return mat


@lru_cache(None)
def chinese_font():
    for path in ["C:/Windows/Fonts/msyh.ttc", "C:/Windows/Fonts/simhei.ttf"]:
        if Path(path).exists():
            return bpy.data.fonts.load(path)
    return None


@lru_cache(None)
def lettering(text):
    """缓存平面字体轮廓，不需要发布字体文件。"""
    curve = bpy.data.curves.new("legend", "FONT")
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.resolution_u = 2
    curve.body = text
    if not text.isascii() and chinese_font():
        curve.font = chinese_font()
    obj = bpy.data.objects.new("legend", curve)
    bpy.context.scene.collection.objects.link(obj)
    mesh = obj.to_mesh()
    vertices = [tuple(v.co) for v in mesh.vertices]
    faces = [tuple(f.vertices) for f in mesh.polygons]
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)
    return vertices, faces


def arc(n, phase=0):
    return [(cos(phase + tau*i/n), sin(phase + tau*i/n)) for i in range(n)]


class Layer:
    """每层合并同材质图元，保留分层拆解能力。"""
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.indices = []
        self.materials = {}
        self.smooth = []

    def face(self, indices, key, smooth=False):
        self.faces.append(indices)
        self.indices.append(self.materials.setdefault(key, len(self.materials)))
        if smooth:
            self.smooth.append(len(self.faces) - 1)

    def rings(self, key, rows, smooth=False, caps=True):
        count = len(rows[0])
        start = len(self.vertices)
        for row in rows:
            self.vertices.extend(row)
        if caps:
            self.face(tuple(range(start + count - 1, start - 1, -1)), key)
        for i in range(len(rows)-1):
            for j in range(count):
                a = start + i*count + j
                b = start + i*count + (j+1) % count
                self.face((a, b, b+count, a+count), key, smooth)
        if caps:
            last = start + (len(rows)-1)*count
            self.face(tuple(range(last, last + count)), key)

    def box(self, key, x, y, z, w, h, d, bevel=0, angle=0):
        """带倒角的壳体、片式器件和走线。"""
        a, b, c = w/2, h/2, d/2
        q = min(bevel, a*.88, b*.88, c*.88)
        ca, sa = cos(angle), sin(angle)
        if q:
            corners = [(-a+q,-b), (a-q,-b), (a,-b+q), (a,b-q),
                       (a-q,b), (-a+q,b), (-a,b-q), (-a,-b+q)]
            levels = [(-c,q*.56), (-c+q,0), (c-q,0), (c,q*.56)]
        else:
            corners = [(-a,-b), (a,-b), (a,b), (-a,b)]
            levels = [(-c,0), (c,0)]
        rows = []
        for t, inset in levels:
            row = []
            for u, v in corners:
                u *= 1-inset/a
                v *= 1-inset/b
                row.append((x + u*ca-v*sa, y + v*ca+u*sa, z+t))
            rows.append(row)
        self.rings(key, rows)

    def disc(self, key, x, y, z, r, depth, n=16, bevel=0):
        q = min(bevel, r*.8, depth*.4)
        rings = [(-depth/2, r-q), (depth/2, r-q)]
        if q:
            rings[1:1] = [(-depth/2+q,r), (depth/2-q,r)]
        rim = arc(n)
        self.rings(key, [[(x+a*radius, y+b*radius, z+dz) for a,b in rim]
                         for dz,radius in rings], smooth=n >= 12)

    def text(self, key, s, x, y, z, size, angle=0):
        vertices, faces = lettering(s)
        start = len(self.vertices)
        ca, sa = cos(angle)*size, sin(angle)*size
        for u,v,t in vertices:
            self.vertices.append((x + ca*u-sa*v, y + sa*u+ca*v, z+t))
        for face in faces:
            self.face(tuple(start+i for i in face), key)

    def pipe(self, key, points, radius, sides=10, steps=4):
        """连续截面沿 Catmull-Rom 曲线扫掠，转弯处共用相邻圆环。"""
        v = [Vector(p) for p in points]
        path = []
        for i in range(len(v)-1):
            a, b, c, d = v[max(0,i-1)], v[i], v[i+1], v[min(len(v)-1,i+2)]
            for k in range(steps):
                t = k / steps
                path.append((2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)*.5)
        path.append(v[-1])
        rows = []
        u = Vector((0,0,1))
        circle = arc(sides)
        for i, p in enumerate(path):
            tangent = (path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
            if abs(u.dot(tangent)) > .98:
                u = tangent.orthogonal()
            normal = tangent.cross(u).normalized()
            u = normal.cross(tangent).normalized()
            rows.append([tuple(p + (u*a+normal*b)*radius) for a,b in circle])
        self.rings(key, rows, smooth=True)

    def polygon(self, key, points, z, depth):
        self.rings(key, [[(x,y,t) for x,y in points] for t in (z-depth/2,z+depth/2)])

    def perforation(self, key, x, y, z, inner, outer, thickness):
        """将开孔内轮廓连接到外轮廓，孔内壁、正反面均有几何。"""
        rows = []
        for ring, dz in [(inner,0), (outer,0), (outer,thickness), (inner,thickness), (inner,0)]:
            rows.append([(x+a,y+b,z+dz) for a,b in ring])
        self.rings(key, rows, caps=False)

    def screw(self, x, y, z, r=2.2):
        self.disc("steel", x,y,z+.28,r*1.2,.55)
        self.disc("silver", x,y,z+1.05,r,1.3,16,.38)
        for a in (.23, .23+pi/2):
            self.box("key",x,y,z+1.71,1.38*r,.29*r,.055,angle=a)

    def border(self, key, x,y,z,w,h,t=.18):
        for sign in (-1,1):
            self.box(key,x,y+sign*h/2,z,w+t,t,.06)
            self.box(key,x+sign*w/2,y,z,t,h,.06)

    def mesh(self, name):
        mesh = bpy.data.meshes.new(name)
        # 从正视图坐标转换到 Blender Z 向上的世界坐标。
        mesh.from_pydata([(x*.001, -z*.001, y*.001) for x,y,z in self.vertices], [], self.faces)
        for key in self.materials:
            mesh.materials.append(material(key))
        mesh.polygons.foreach_set("material_index", self.indices)
        for index in self.smooth:
            mesh.polygons[index].use_smooth = True
        mesh.update()
        return mesh


class Module:
    def __init__(self):
        self.base = Layer()
        self.parts = Layer()
        self.cover = Layer()
        self.leads = Layer()

    def export(self, key, x, y):
        group = bpy.data.collections.new(key)
        bpy.context.scene.collection.children.link(group)
        for layer, geometry in vars(self).items():
            if not geometry.faces:
                continue
            name = "Photo_" + key + "_" + layer
            obj = bpy.data.objects.new(name, geometry.mesh(name))
            group.objects.link(obj)
            obj.location = (x/1000, 0, y/1000)


# 复用的板级元件，安装面 Z 为 0。
def pcb(module, w, h, key="mask"):
    base = module.base
    base.box(key, 0,0,-.8,w,h,1.6,.24)
    base.border("trace",0,0,.04,w-2,h-2,.28)
    for x in (4-w/2, w/2-4):
        for y in (4-h/2, h/2-4):
            base.disc("brass",x,y,-4,2.6,5,6)
            base.screw(x,y,0,2.05)


def chip(p, x, y, w=8, h=7, pins=6, quad=False, rot=0):
    p.border("silk",x,y,.07,w+3,h+3,.16)
    p.box("black",x,y,1.1,w,h,1.8,.22,rot)
    p.disc("key",x-w*.32,y+h*.32,2.02,.37,.06,10)
    for side in [-1,1]:
        for i in range(pins):
            t = (i+.5)/pins-.5
            p.box("solder", x+t*w*.92, y+side*(h/2+.49),.48,w*.5/pins,1.3,.65,.07)
            if quad:
                p.box("solder", x+side*(w/2+.49), y+t*h*.92,.48,1.3,h*.5/pins,.65,.07)


def passives(p, x, y, cols, rows=1, dx=3.35, dy=2.25):
    for j in range(rows):
        for i in range(cols):
            u, v = x+i*dx,y+j*dy
            p.box("solder",u,v,.29,2.35,1.12,.48)
            p.box("ceramic" if (i+2*j)%3 else "dark",u,v,.55,1.38,1.15,.58)
            p.disc("brass",u+1.39,v-.72,.05,.19,.06,6)


def cap(p,x,y,r=3.05):
    p.box("black",x,y,.6,2*r+.6,2*r+.6,1,.4)
    p.disc("silver",x,y,4,r,6.6,18,.38)
    p.disc("cream",x,y,7.33,r*.81,.08,16)
    p.box("red",x,y+r*.48,7.39,1.25*r,r*.37,.06)
    p.text("key","47",x,y-.6,7.4,r*.6)


def lamp(p,x,y,key="on"):
    p.box("cream",x,y,.55,2.7,2.3,1,.18)
    p.box(key,x,y,1.45,2,1.7,.9,.25)
    p.disc("white",x,y,1.95,.44,.08,10)


def terminal(p,x,y,n,sign=1,plug=True,orange=False,pitch=5,z=0):
    """分体插拔端子，缺插头时单独展示母座。"""
    w = n*pitch-.36
    p.box("socket",x,y,z+4.7,w,10.4,9.4,.42)
    p.box("green",x,y-sign*3.6,z+9.45,w,2.3,.9,.13)
    p.box("well",x,y+sign*5.25,z+4.7,w-1,.18,6.8)
    if plug:
        p.box("green",x,y+sign*12.6,z+5.2,w,15.5,9.3,.34)
    for i in range(n):
        u=x+(i-(n-1)*.5)*pitch
        if not plug:
            p.box("brass",u,y+sign*5.54,z+4.6,1.24,1,1.25)
            continue
        p.box("lip",u,y+sign*15,z+10.05,pitch-.76,9.4,.6,.12)
        p.box("socket",u,y+sign*15.6,z+10.38,1.08,7.9,.12)
        p.box("socket",u,y+sign*8.5,z+9.93,2.32,1.85,.22)
        p.box("well",u,y+sign*8.5,z+10.07,1.66,1.15,.1)
        p.box("dark",u,y+sign*20.4,z+5.4,pitch*.6,.22,3.45)
        if orange:
            p.box("orange",u,y+sign*20.14,z+9.72,pitch*.68,2.2,1.8,.2)


def jst(p,x,y,n=4):
    w=n*2.5+3
    p.box("cream",x,y,3.3,w,9.5,6.6,.4)
    p.box("white",x,y+2.1,7,w-1.2,7.8,2,.18)
    p.box("cream",x,y+1.5,8.25,5,3.5,.72)
    for i in range(n):
        p.box("silver",x+(i-(n-1)*.5)*2.5,y-5.5,.7,1,2.8,1)


def harness(p,x,y,sign=1,drift=12,colors=("red","wire","yellow","white"),z=6):
    """线束示意只保留可见局部，不推导跨设备接线。"""
    for i, key in enumerate(colors):
        dx = (i-(len(colors)-1)*.5)
        p.pipe(key,[(x+dx*5,y,z),(x+dx*4,y+sign*6,z+1),
                    (x+drift*.5+dx*2,y+sign*12,z+3),(x+drift+dx,y+sign*18,z+5)],.87,8)
    a=(x+drift,y+sign*18,z+5)
    b=(x+drift*1.25,y+sign*27,z+6)
    c=(x+drift*1.7,y+sign*34,z+6)
    p.pipe("wire",[a,b,c],3.2,12)
    p.pipe("paper",[a,b],3.45,12)

