"""从单门模型渲染替换部件索引。仅修改内存中的临时场景，保留原始装配文件。"""
from pathlib import Path
from math import pi
import bpy
import bmesh
from mathutils import Matrix, Vector

root = Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/"turnstile_192.blend"))
scene = bpy.context.scene
items = [
    (60, "韦根转换板"), (93, "断路器"), (95, "开关电源"),
    (109, "液晶按键面板"), (168, "导轨端子排"), (170, "梳齿线槽 · 局部")
]
objects = {}
for obj in list(scene.objects):
    obj.hide_render = True
    if obj.type == "MESH" and obj.name.startswith("P") and not obj.name.endswith("__Right"):
        objects.setdefault(int(obj.name[1:4]), []).append(obj)


def section(obj):
    """预览只取线槽的中间一段，让梳齿细节清晰可见。"""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    # 线槽由几何上分离的梳齿组成，整段删除两端梳齿，保留贯穿底板。
    cut = [v for v in bm.verts if abs(v.co.y) > .09 and (v.co.z > .1051 or abs(v.co.y)<.65999)]
    bmesh.ops.delete(bm, geom=cut, context="VERTS")
    for v in bm.verts:
        v.co.y = min(.09,max(-.09,v.co.y))
    bm.to_mesh(obj.data)
    bm.free()


font_path = Path("C:/Windows/Fonts/msyhbd.ttc")
font = bpy.data.fonts.load(str(font_path)) if font_path.exists() else None
ink = bpy.data.materials.new("Index ink")
ink.use_nodes=True
ink.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(.006,.03,.049,1)
for index, (number, title) in enumerate(items):
    group=objects[number]
    x, z = .31*((index%3)-1), .139 - .254*(index//3)
    side = -1 if number in (93,95) else 1
    rotation = Matrix.Rotation(-side*pi/2-.4,4,"Z")
    rotation = Matrix.Rotation(.29,4,"X") @ rotation
    if number==170:
        section(group[0])
        rotation=Matrix.Rotation(.74,4,"X") @ Matrix.Rotation(-1.07,4,"Z")
    bounds=[rotation @ v.co for obj in group for v in obj.data.vertices]
    low = Vector([min(v[i] for v in bounds) for i in range(3)])
    high = Vector([max(v[i] for v in bounds) for i in range(3)])
    scale=min(.25/(high.x-low.x),.184/(high.z-low.z))
    center=(low+high)*.5
    center.y=high.y
    transform=Matrix.Translation((x,-.007,z)) @ Matrix.Scale(scale,4) @ Matrix.Translation(-center) @ rotation
    for obj in group:
        obj.hide_render=False
        obj.matrix_world=transform
    bpy.ops.object.text_add(location=(x,-.002,z-.114),rotation=(pi/2,0,0))
    text=bpy.context.object
    text.data.body=f"#{number:03d}   {title}" if font else f"#{number:03d}"
    if font:
        text.data.font=font
    text.data.size=.027
    text.data.align_x="CENTER"
    text.data.align_y="CENTER"
    text.data.materials.append(ink)

bpy.ops.mesh.primitive_plane_add(size=4,rotation=(pi/2,0,0))
board=bpy.context.object
paper=bpy.data.materials.new("Paper")
paper.use_nodes=True
paper.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(.48,.56,.67,1)
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world.node_tree.nodes.get("Background").inputs[1].default_value=.45
board.data.materials.append(paper)
for pos,energy,size in [((-.5,-.86,.98),17,.70),((.52,-.54,.16),5,.65),((0,-.22,-.63),2,.55)]:
    bpy.ops.object.light_add(type="AREA",location=pos)
    light=bpy.context.object
    light.data.energy=energy
    light.data.size=size
    light.rotation_euler=(-light.location).to_track_quat("-Z","Y").to_euler()
bpy.ops.object.camera_add(location=(0,-2,0),rotation=(pi/2,0,0))
scene.camera=bpy.context.object
scene.camera.data.type="ORTHO"
scene.camera.data.ortho_scale=.945
scene.render.engine="CYCLES"
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.render.resolution_x=1800
scene.render.resolution_y=1030
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.render.filepath=str(root/"six_parts.png")
bpy.ops.render.render(write_still=True)

