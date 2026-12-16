# -*- coding: utf-8 -*-
"""
PG500-128 单门摆闸 192 项高精度 3D 装配建模脚本 v3（Blender 5.2 LTS）
混合策略：
  1. 5 个部件直接导入 MIT / Apache-2.0 开源真实 CAD 网格（oss_models/）：
       #42 2D LiDAR <- rplidar_husarion_mit.stl (MIT)
       #43 3D LiDAR <- ouster_os01_apache2.dae (Apache-2.0)
       #45 人数统计传感头 <- astra_3d_husarion_mit.stl (MIT)
       #17 直流电机定子 <- bldc_stator_be4108_mit.stl (MIT)
       #88 网络交换机 <- switch_teltonika_apache2.stl (Apache-2.0)
  2. 其余核心视觉件做高精度程序化精雕：
       - #5 TD 门控板：照用户实拍 JX100_MB V3.25DX 门控驱动一体板精雕细节（多子网格合并进单对象/多材质）
       - #1 Linux 主控板：RK3566 风格 SoC / 散热鳍片 / RJ45 / 双 USB-A / 镀金排针
       - 实拍外形替换仅限 #060、#093、#095、#109、#168、#170。
       - #95 AC/DC 开关电源：按照片 LRS-150-24 外形建模的蜂窝格栅 + 7 位螺丝压线端子排
       - #178 散热风扇：真实 7 片倾斜扇叶 + 圆形风道框架
       - #113 急停按钮：黄色底座 + 红色蘑菇头
       - #47 二维扫码器：内凹光学窗口 + 补光圈
       - #122–#132 机箱与顶盖：micro-bevel 倒角边 + 检修门凹框
       - #150–#165 线束：平滑圆弧曲线走线
"""
import base64
import math
import os
import sys
import xml.etree.ElementTree as ET
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

MODEL_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, MODEL_DIR)
import photo_boards
import photo_panels

OUT_DIR = os.environ.get("TURNSTILE_OUTPUT", MODEL_DIR)
OSS_DIR = os.path.join(MODEL_DIR, "oss_models")
# 指定暂存目录时，GLB、离线脚本和预览一起输出，便于核验后发布。
JS_DIR = OUT_DIR if os.environ.get("TURNSTILE_OUTPUT") else os.path.join(MODEL_DIR, "..", "..", "js")
os.makedirs(OUT_DIR, exist_ok=True)
BLEND_PATH = os.path.join(OUT_DIR, "turnstile_192.blend")
GLB_PATH = os.path.join(OUT_DIR, "turnstile_192.glb")
PREVIEW_PATH = os.path.join(OUT_DIR, "blender_preview.png")
DETAIL_BOARD_PREVIEW = os.path.join(OUT_DIR, "blender_td_board_closeup.png")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0

# ------------------------------------------------------------------
# 材质库
# ------------------------------------------------------------------
MAT_CACHE = {}

def make_mat(name, color, metallic=0.0, roughness=0.45, alpha=1.0, emission=None, emission_strength=1.0):
    if name in MAT_CACHE:
        return MAT_CACHE[name]
    mat = bpy.data.materials.new(name=name)
    if not mat.node_tree:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (color[0], color[1], color[2], 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (emission[0], emission[1], emission[2], 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    MAT_CACHE[name] = mat
    return mat

M = {
    "obsidian":   make_mat("Black_Ceramic", (0.012, 0.021, 0.032), metallic=0.30, roughness=0.20),
    "edge":       make_mat("Glass_Edge", (0.035, 0.27, 0.30), metallic=0.26, roughness=0.12),
    "frost":      make_mat("Frost", (0.89, 0.96, 0.97), roughness=0.48, alpha=0.76),
    "status":     make_mat("Signal_Mint", (0.01, 0.33, 0.18), emission=(0.01, 0.88, 0.46), emission_strength=1.2),
    "display":    make_mat("Display_White", (0.86, 0.95, 1), emission=(0.68, 0.9, 1.0), emission_strength=0.8),
    "steel":      make_mat("SUS304_Steel", (0.64, 0.70, 0.76), metallic=0.88, roughness=0.28),
    "steel_dark": make_mat("Steel_Dark",   (0.18, 0.22, 0.28), metallic=0.82, roughness=0.40),
    "frame":      make_mat("Inner_Frame",  (0.14, 0.17, 0.22), metallic=0.72, roughness=0.48),
    "alu":        make_mat("Aluminum",     (0.68, 0.73, 0.78), metallic=0.86, roughness=0.30),
    "brass":      make_mat("Brass_Gold",   (0.84, 0.66, 0.26), metallic=0.92, roughness=0.25),
    "copper":     make_mat("Copper",       (0.76, 0.42, 0.18), metallic=0.90, roughness=0.30),
    "chrome":     make_mat("Chrome",       (0.88, 0.91, 0.95), metallic=0.96, roughness=0.14),
    "glass_wing": make_mat("Wing_Acrylic", (0.13, 0.47, 0.57), metallic=0.05, roughness=0.08, alpha=0.40),
    "glass_side": make_mat("Side_Glass",   (0.62, 0.80, 0.90), metallic=0.05, roughness=0.10, alpha=0.17),
    "glass_dark": make_mat("Scan_Glass",   (0.009, 0.016, 0.029), metallic=0.10, roughness=0.06, alpha=0.68),
    "pcb_linux":  make_mat("PCB_Linux",    (0.013, 0.19, 0.091), metallic=0.10, roughness=0.42),
    "pcb_black":  make_mat("PCB_Black",    (0.014, 0.021, 0.022), metallic=0.10, roughness=0.40),
    "pcb_td":     make_mat("PCB_TD",       (0.06, 0.22, 0.42), metallic=0.12, roughness=0.42),
    "pcb_sub":    make_mat("PCB_Sub",      (0.10, 0.28, 0.26), metallic=0.10, roughness=0.45),
    "pcb_pwr":    make_mat("PCB_Power",    (0.42, 0.26, 0.08), metallic=0.10, roughness=0.46),
    "term_green": make_mat("Term_Green",   (0.14, 0.56, 0.22), metallic=0.0,  roughness=0.48),
    "cap_blue":   make_mat("Cap_Blue",     (0.10, 0.36, 0.78), metallic=0.0,  roughness=0.40),
    "cap_red":    make_mat("Cap_Red",      (0.66, 0.14, 0.10), metallic=0.0,  roughness=0.38),
    "ic":         make_mat("IC_Black",     (0.022, 0.025, 0.031), metallic=0.10, roughness=0.42),
    "rubber":     make_mat("Rubber",       (0.11, 0.12, 0.14), metallic=0.0,  roughness=0.82),
    "plastic":    make_mat("Plastic_Dark", (0.04, 0.05, 0.064), metallic=0.0,  roughness=0.50),
    "plastic_w":  make_mat("Plastic_W",    (0.84, 0.86, 0.90), metallic=0.0,  roughness=0.40),
    "diffuser":   make_mat("Diffuser",     (0.84, 0.95, 0.96), metallic=0.0,  roughness=0.25, alpha=0.42),
    "ir_lens":    make_mat("IR_Lens",      (0.32, 0.04, 0.06), metallic=0.1,  roughness=0.12, emission=(0.65, 0.06, 0.08), emission_strength=0.7),
    "led_green":  make_mat("LED_Green",    (0.10, 0.84, 0.36), metallic=0.0,  roughness=0.2,  emission=(0.12, 0.92, 0.42), emission_strength=2.2),
    "led_red":    make_mat("LED_Red",      (0.52, 0.012, 0.016), metallic=0.0,  roughness=0.2,  emission=(0.93, 0.020, 0.018), emission_strength=2.0),
    "led_blue":   make_mat("LED_Blue",     (0.14, 0.62, 0.96), metallic=0.0,  roughness=0.2,  emission=(0.18, 0.68, 1.0),  emission_strength=2.0),
    "led_amber":  make_mat("LED_Amber",    (0.96, 0.66, 0.08), metallic=0.0,  roughness=0.2,  emission=(0.98, 0.64, 0.08), emission_strength=1.8),
    "led_rgb":    make_mat("LED_RGB",      (0.05, 0.80, 0.88), metallic=0.0,  roughness=0.2,  emission=(0.06, 0.86, 0.96), emission_strength=1.9),
    "lcd":        make_mat("LCD_Screen",   (0.05, 0.22, 0.42), metallic=0.05, roughness=0.15, emission=(0.10, 0.54, 0.92), emission_strength=1.4),
    "wire_ac":    make_mat("Wire_AC",      (0.84, 0.22, 0.16), metallic=0.0,  roughness=0.58),
    "wire_dc":    make_mat("Wire_DC",      (0.90, 0.66, 0.08), metallic=0.0,  roughness=0.58),
    "wire_sig":   make_mat("Wire_Sig",     (0.14, 0.48, 0.90), metallic=0.0,  roughness=0.55),
    "wire_eth":   make_mat("Wire_Eth",     (0.08, 0.70, 0.66), metallic=0.0,  roughness=0.55),
    "wire_gnd":   make_mat("Wire_GND",     (0.50, 0.80, 0.14), metallic=0.0,  roughness=0.58),
    "wire_bus":   make_mat("Wire_Bus",     (0.62, 0.30, 0.84), metallic=0.0,  roughness=0.55),
    "badge_lbl":  make_mat("Label_Plate",  (0.90, 0.91, 0.94), metallic=0.25, roughness=0.35),
    "battery":    make_mat("Battery_Pack", (0.12, 0.34, 0.66), metallic=0.10, roughness=0.45),
    "estop_yel":  make_mat("EStop_Yellow", (0.94, 0.74, 0.06), metallic=0.0,  roughness=0.38),
}

# ------------------------------------------------------------------
# 几何构造辅助器（始终使用 bmesh ret["verts"] 避开顶点重排穿模）
# ------------------------------------------------------------------
CREATED_IDS = set()

def create_empty(name, location=(0, 0, 0), parent=None):
    emp = bpy.data.objects.new(name, None)
    emp.location = location
    scene.collection.objects.link(emp)
    if parent is not None:
        emp.parent = parent
    return emp

def _assign_mat_idx(bm, verts, mat_idx):
    # 新建的独立几何只需访问自身相邻的面。
    for v in verts:
        for face in v.link_faces:
            face.material_index = mat_idx

def _add_box(bm, cx, cy, cz, sx, sy, sz, rot=(0, 0, 0), bevel=0.0, mat_idx=0):
    ret = bmesh.ops.create_cube(bm, size=1.0)
    verts = [v for v in ret["verts"] if v.is_valid]
    for v in verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    if bevel > 0.0:
        edges = list({edge for v in verts for edge in v.link_edges})
        bev = bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=3, affect="EDGES", clamp_overlap=True)
        # bevel 会替换并移除原角顶点，仅保留仍有效的顶点
        verts = [v for v in (set(verts) | set(bev["verts"])) if v.is_valid]
    if rot != (0, 0, 0):
        rm = Euler(rot, "XYZ").to_matrix()
        for v in verts:
            v.co = rm @ v.co
    for v in verts:
        v.co += Vector((cx, cy, cz))
    if mat_idx != 0:
        _assign_mat_idx(bm, verts, mat_idx)

def _add_cyl(bm, cx, cy, cz, r, h, seg=16, axis="Z", r2=None, mat_idx=0):
    ret = bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=seg,
        radius1=r, radius2=(r if r2 is None else r2), depth=h
    )
    verts = ret["verts"]
    rm = None
    if axis == "X":
        rm = Euler((0, math.pi / 2, 0), "XYZ").to_matrix()
    elif axis == "Y":
        rm = Euler((math.pi / 2, 0, 0), "XYZ").to_matrix()
    for v in verts:
        if rm:
            v.co = rm @ v.co
        v.co += Vector((cx, cy, cz))
    for v in verts:
        for f in v.link_faces:
            if len(f.verts) == 4 and seg >= 12:
                f.smooth = True
    if mat_idx != 0:
        _assign_mat_idx(bm, verts, mat_idx)

def rounded_panel(bm, center, size, radius, axis="Z", mat=0, segments=8, rim=None):
    """圆角薄板沿法向挤出。弧面平滑，两个端面保留硬边，可单独指定玻璃边材质。"""
    w, h, thickness = size
    rx = w / 2 - radius
    ry = h / 2 - radius
    assert min(rx, ry) >= 0 and thickness > 0
    ring = []
    for quadrant, (x, y) in enumerate(((rx, ry), (-rx, ry), (-rx, -ry), (rx, -ry))):
        for i in range(segments + 1):
            angle = (quadrant + i / segments) * math.pi / 2
            ring.append((x + radius * math.cos(angle), y + radius * math.sin(angle)))
    def vertex(u, v, d):
        if axis == "X":
            xyz = d, u, v
        elif axis == "Y":
            xyz = u, -d, v
        else:
            xyz = u, v, d
        return bm.verts.new(Vector(center) + Vector(xyz))
    lo = [vertex(u, v, -thickness / 2) for u, v in ring]
    hi = [vertex(u, v,  thickness / 2) for u, v in ring]
    bm.faces.new(lo[::-1]).material_index = mat
    bm.faces.new(hi).material_index = mat
    for i in range(len(ring)):
        face = bm.faces.new((lo[i-1], lo[i], hi[i], hi[i-1]))
        face.smooth = True
        face.material_index = mat if rim is None else rim


def _add_torus(bm, cx, cy, cz, major_r, minor_r, seg_maj=20, seg_min=10, axis="Z", mat_idx=0):
    verts = []
    rm = None
    if axis == "X":
        rm = Euler((0, math.pi / 2, 0), "XYZ").to_matrix()
    elif axis == "Y":
        rm = Euler((math.pi / 2, 0, 0), "XYZ").to_matrix()
    ring_verts = []
    for i in range(seg_maj):
        th = 2.0 * math.pi * i / seg_maj
        ct, st = math.cos(th), math.sin(th)
        ring = []
        for j in range(seg_min):
            ph = 2.0 * math.pi * j / seg_min
            cp, sp = math.cos(ph), math.sin(ph)
            x = (major_r + minor_r * cp) * ct
            y = (major_r + minor_r * cp) * st
            z = minor_r * sp
            p = Vector((x, y, z))
            if rm:
                p = rm @ p
            p += Vector((cx, cy, cz))
            v = bm.verts.new(p)
            ring.append(v)
            verts.append(v)
        ring_verts.append(ring)
    for i in range(seg_maj):
        i2 = (i + 1) % seg_maj
        for j in range(seg_min):
            j2 = (j + 1) % seg_min
            f = bm.faces.new((ring_verts[i][j], ring_verts[i2][j], ring_verts[i2][j2], ring_verts[i][j2]))
            f.material_index = mat_idx
            f.smooth = True
    return verts

def _add_tube(bm, p1, p2, r=0.004, seg=8, mat_idx=0):
    v1, v2 = Vector(p1), Vector(p2)
    diff = v2 - v1
    length = diff.length
    if length < 1e-5:
        return
    ret = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r, depth=length)
    verts = ret["verts"]
    quat = Vector((0, 0, 1)).rotation_difference(diff.normalized())
    mid = (v1 + v2) * 0.5
    for v in verts:
        v.co = (quat @ v.co) + mid
    if mat_idx != 0:
        _assign_mat_idx(bm, verts, mat_idx)

def _catmull_rom(pts, steps=5):
    if len(pts) < 2:
        return pts
    vs = [Vector(p) for p in pts]
    ext = [vs[0]] + vs + [vs[-1]]
    out = []
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        for s in range(steps):
            t = s / float(steps)
            t2, t3 = t * t, t * t * t
            p = 0.5 * (
                (2.0 * p1)
                + (-p0 + p2) * t
                + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
                + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
            )
            out.append(p)
    out.append(vs[-1])
    return out

def _add_wire_path(bm, pts, r=0.004, seg=8, smooth=True):
    path = _catmull_rom(pts, steps=4) if (smooth and len(pts) >= 3) else [Vector(p) for p in pts]
    for i in range(len(path) - 1):
        _add_tube(bm, path[i], path[i + 1], r=r, seg=seg)

def finalize_part(pid, slug, parts_fn, mat_key, parent=None, origin=(0, 0, 0), extra_mats=None):
    assert pid not in CREATED_IDS, f"Duplicate part id: {pid}"
    CREATED_IDS.add(pid)
    bm = bmesh.new()
    parts_fn(bm)
    if origin != (0, 0, 0):
        ox, oy, oz = origin
        for v in bm.verts:
            v.co.x -= ox
            v.co.y -= oy
            v.co.z -= oz
    bm.normal_update()
    mesh = bpy.data.meshes.new(f"M{pid:03d}_{slug}")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(f"P{pid:03d}_{slug}", mesh)
    obj.location = origin
    obj.data.materials.append(M[mat_key])
    if extra_mats:
        for mk in extra_mats:
            obj.data.materials.append(M[mk])
    scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj

def photo_part(pid, slug, module, x, y, z, side=1):
    """将照片提供的同类外形装入单门示意。排布沿用原清单，线束由整机统一生成。"""
    if pid in CREATED_IDS:
        raise ValueError(f"零件编号重复 {pid}")
    CREATED_IDS.add(pid)
    for layer, geom in [("base", module.base), ("parts", module.parts), ("cover", module.cover)]:
        if not geom.faces:
            continue
        name = f"P{pid:03d}_{slug}__{layer}"
        mesh = geom.mesh(name)
        mesh.transform(Matrix.Translation((x, y, z)) @ Matrix.Rotation(side*math.pi/2, 4, "Z"))
        scene.collection.objects.link(bpy.data.objects.new(name, mesh))


def box_part(pid, slug, cx, cy, cz, sx, sy, sz, mat_key, rot=(0, 0, 0), bevel=0.0, parent=None):
    return finalize_part(pid, slug, lambda bm: _add_box(bm, cx, cy, cz, sx, sy, sz, rot, bevel=bevel), mat_key, parent=parent)

def cyl_part(pid, slug, cx, cy, cz, r, h, mat_key, seg=18, axis="Z", parent=None):
    return finalize_part(pid, slug, lambda bm: _add_cyl(bm, cx, cy, cz, r, h, seg=seg, axis=axis), mat_key, parent=parent)

def import_oss_part(pid, slug, filename, target_center, target_max_dim, rot_euler=(0, 0, 0), mat_key="steel_dark", add_to_bm_fn=None, extra_mats=()):
    """导入开源 STL / DAE 网格，合并为单对象，按目标中心与最大边长归一化缩放并命名 P{pid:03d}_{slug}。"""
    assert pid not in CREATED_IDS, f"Duplicate part id: {pid}"
    CREATED_IDS.add(pid)
    fpath = os.path.join(OSS_DIR, filename)
    assert os.path.exists(fpath), f"OSS model missing: {fpath}"
    before = set(scene.objects)
    if filename.lower().endswith(".stl"):
        bpy.ops.wm.stl_import(filepath=fpath)
        new_objs = [o for o in scene.objects if o not in before]
        meshes = [o for o in new_objs if o.type == "MESH"]
        assert meshes, f"No mesh imported from {filename}"
        bpy.context.view_layer.update()
        bm = bmesh.new()
        for mo in meshes:
            tmp = mo.data.copy()
            tmp.transform(mo.matrix_world)
            bm.from_mesh(tmp)
            bpy.data.meshes.remove(tmp)
        for o in new_objs:
            bpy.data.objects.remove(o, do_unlink=True)
    elif filename.lower().endswith(".dae"):
        # Blender 5.2 移除内置 collada_import，用标准库直接解析 COLLADA <triangles> 网格
        tree = ET.parse(fpath)
        eroot = tree.getroot()
        ns = eroot.tag.split("}")[0] + "}" if eroot.tag.startswith("{") else ""
        sources = {}
        for src in eroot.findall(f".//{ns}source"):
            fa = src.find(f"{ns}float_array")
            if fa is not None and fa.text:
                sources[src.attrib["id"]] = [float(x) for x in fa.text.split()]
        vert_src_map = {}
        for ve in eroot.findall(f".//{ns}vertices"):
            inp = ve.find(f"{ns}input[@semantic='POSITION']")
            if inp is not None:
                vert_src_map[ve.attrib["id"]] = inp.attrib["source"].lstrip("#")
        bm = bmesh.new()
        for geom in eroot.findall(f".//{ns}geometry"):
            mesh_el = geom.find(f"{ns}mesh")
            if mesh_el is None:
                continue
            for tri in mesh_el.findall(f"{ns}triangles"):
                inputs = tri.findall(f"{ns}input")
                stride = max(int(i.attrib.get("offset", "0")) for i in inputs) + 1
                v_inp = next(i for i in inputs if i.attrib.get("semantic") == "VERTEX")
                v_off = int(v_inp.attrib.get("offset", "0"))
                pos_id = vert_src_map[v_inp.attrib["source"].lstrip("#")]
                pos_arr = sources[pos_id]
                vobjs = [bm.verts.new((pos_arr[k], pos_arr[k + 1], pos_arr[k + 2])) for k in range(0, len(pos_arr), 3)]
                p_el = tri.find(f"{ns}p")
                if p_el is None or not p_el.text:
                    continue
                idxs = [int(x) for x in p_el.text.split()]
                for k in range(0, len(idxs), stride * 3):
                    a, b, c = idxs[k + v_off], idxs[k + stride + v_off], idxs[k + stride * 2 + v_off]
                    if a != b and b != c and a != c:
                        try:
                            bm.faces.new((vobjs[a], vobjs[b], vobjs[c]))
                        except ValueError:
                            pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    else:
        raise ValueError(f"Unsupported format: {filename}")

    # 旋转
    if rot_euler != (0, 0, 0):
        rm = Euler(rot_euler, "XYZ").to_matrix()
        for v in bm.verts:
            v.co = rm @ v.co

    # 归一化缩放并居中到 target_center
    xs = [v.co.x for v in bm.verts]
    ys = [v.co.y for v in bm.verts]
    zs = [v.co.z for v in bm.verts]
    cur_min = Vector((min(xs), min(ys), min(zs)))
    cur_max = Vector((max(xs), max(ys), max(zs)))
    cur_size = cur_max - cur_min
    cur_center = (cur_min + cur_max) * 0.5
    max_s = max(cur_size.x, cur_size.y, cur_size.z, 1e-6)
    scale = target_max_dim / max_s
    tc = Vector(target_center)
    for v in bm.verts:
        v.co = (v.co - cur_center) * scale + tc

    if add_to_bm_fn is not None:
        add_to_bm_fn(bm)

    bm.normal_update()
    mesh = bpy.data.meshes.new(f"M{pid:03d}_{slug}")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(f"P{pid:03d}_{slug}", mesh)
    obj.data.materials.append(M[mat_key])
    for key in extra_mats:
        obj.data.materials.append(M[key])
    scene.collection.objects.link(obj)
    print(f"OSS IMPORTED: P{pid:03d}_{slug} <- {filename} (verts={len(obj.data.vertices)}, polys={len(obj.data.polygons)})")
    return obj

# ------------------------------------------------------------------
# 关键尺寸常量
# ------------------------------------------------------------------
XL = -0.364
XR =  0.364
CAB_W = 0.128
CAB_L = 1.600
CAB_H = 0.980

# 门轴离开内壁，给开门后的玻璃、门夹和感应条预留空间。
PIVOT_X = 0.274
left_wing_grp = create_empty("LeftWingGroup", location=(-PIVOT_X, 0.0, 0.0))
right_wing_grp = create_empty("RightWingGroup", location=(PIVOT_X, 0.0, 0.0))
for wing_group in (left_wing_grp, right_wing_grp):
    wing_group.scale.x = (PIVOT_X - 0.010) / 0.290

# ==================================================================
# 一、核心控制系统（1 - 12）
# ==================================================================
# #1 Linux 主控板（RK3566 开发板风格：深绿 PCB + 多接口 + 镀金排针）
finalize_part(1, "Linux_Board", lambda bm: (
    _add_box(bm, XL, -0.30, 0.54, 0.004, 0.184, 0.132, bevel=0.001, mat_idx=0),
    # 屏蔽罩与板载电容/电感
    _add_box(bm, XL + 0.005, -0.33, 0.51, 0.007, 0.026, 0.020, mat_idx=1),
    _add_cyl(bm, XL + 0.006, -0.24, 0.51, 0.005, 0.008, seg=10, axis="X", mat_idx=1),
    _add_cyl(bm, XL + 0.006, -0.255, 0.51, 0.005, 0.008, seg=10, axis="X", mat_idx=1),
    # 2x20 GPIO 镀金排针条
    _add_box(bm, XL + 0.006, -0.30, 0.594, 0.008, 0.096, 0.008, mat_idx=3),
    *[_add_box(bm, XL+0.013, -0.345+i*0.0047, z, 0.010, 0.0015, 0.0015, mat_idx=2)
      for z in (0.592,0.596) for i in range(20)],
    *[_add_box(bm, XL+0.0035, -0.382+i*0.005, z, 0.002,0.003,0.0013,mat_idx=1)
      for z in (0.486,0.489,0.523) for i in range(33)],
), "pcb_linux", extra_mats=["alu", "brass", "ic"])

box_part(2, "CPU_SoC",          XL + 0.005, -0.30, 0.556, 0.005, 0.036, 0.036, "ic", bevel=0.0008)
box_part(3, "RAM_DDR",          XL + 0.005, -0.248, 0.556, 0.004, 0.026, 0.017, "ic")
box_part(4, "eMMC_Flash",       XL + 0.005, -0.350, 0.556, 0.004, 0.024, 0.018, "ic")

# #5 TD 门控板（照用户实拍 JX100_MB V3.25DX 黑底一体门控板精雕！）
# 材质槽: 0=pcb_black, 1=term_green, 2=alu, 3=ic, 4=cap_red, 5=cap_blue, 6=copper, 7=plastic_w, 8=brass
def _build_td_board(bm):
    cx, cy, cz = XR, -0.22, 0.54
    # 黑底 PCB 主板（168 x 116 x 4 mm，竖装于右机箱中部，正面朝 -X 通道方向）
    _add_box(bm, cx, cy, cz, 0.004, 0.168, 0.116, bevel=0.0008, mat_idx=0)
    # 顶部一整排绿色插拔式接线端子排（6 联格 + 右上凸出 4pin 端子）
    for i in range(6):
        _add_box(bm, cx - 0.009, cy - 0.068 + i * 0.027, cz + 0.049, 0.016, 0.025, 0.020, bevel=0.0006, mat_idx=1)
    _add_box(bm, cx - 0.012, cy + 0.056, cz + 0.063, 0.014, 0.024, 0.014, mat_idx=1)
    # 白色条码标签面（JXK221109132）
    for i in range(18):
        y = cy - 0.077 + i * 0.009
        _add_cyl(bm, cx-0.017, y, cz+0.050, 0.00345, 0.0015, 12, "X", mat_idx=2)
        _add_box(bm, cx-0.018, y, cz+0.050, 0.0007, 0.005, 0.0009, rot=(0.4,0,0), mat_idx=3)
    for y, z in [(cy-0.016,0.530), (cy+0.014,0.530)]:
        for n in range(-6,7):
            for side in (-1,1):
                _add_box(bm, cx-0.004, y+side*0.0125, z+0.0015*n, 0.001, 0.004, 0.0007, mat_idx=2)
                _add_box(bm, cx-0.004, y+0.0015*n, z+side*0.0125, 0.001, 0.0007, 0.004, mat_idx=2)
    for i in range(12):
        y = cy - 0.036 + 0.004*i
        _add_box(bm, cx-0.003, y, 0.493, 0.002, 0.002, 0.005, mat_idx=2)
        _add_box(bm, cx-0.004, y, 0.493, 0.001, 0.002, 0.003, mat_idx=3)
    # 左上绿色磁环共模电感 + 铜线圈绕组
    _add_torus(bm, cx - 0.010, cy - 0.052, cz + 0.026, 0.010, 0.0045, seg_maj=32, seg_min=12, axis="Y", mat_idx=1)
    # 顶部两颗蓝色精密电流采样电阻 + 大黑电解滤波电容
    _add_cyl(bm, cx - 0.008, cy - 0.012, cz + 0.029, 0.004, 0.018, seg=18, axis="Y", mat_idx=5)
    _add_cyl(bm, cx - 0.008, cy - 0.012, cz + 0.020, 0.004, 0.018, seg=18, axis="Y", mat_idx=5)
    _add_cyl(bm, cx - 0.013, cy + 0.022, cz + 0.024, 0.011, 0.022, seg=36, axis="X", mat_idx=3)
    _add_cyl(bm, cx - 0.0245, cy + 0.022, cz + 0.024, 0.009, 0.001, seg=32, axis="X", mat_idx=2)
    for i in range(20):
        a = (i-2)*2*math.pi/24
        x = cx-0.010+0.010*math.cos(a)
        z = cz+0.026+0.010*math.sin(a)
        # 横向绕在磁芯上的独立铜线圈，保留线间隙。
        turns = _add_torus(bm, 0, 0, 0, 0.0047, 0.00085, seg_maj=12, seg_min=6, axis="Z", mat_idx=6)
        rotation = Matrix.Rotation(-a, 3, "Y")
        for v in turns:
            v.co = rotation @ v.co + Vector((x, cy-0.052, z))
    # 左边缘 232 / CAN 排针座
    _add_box(bm, cx - 0.007, cy - 0.072, cz - 0.004, 0.010, 0.008, 0.028, mat_idx=7)
    _add_box(bm, cx - 0.008, cy - 0.072, cz - 0.004, 0.006, 0.004, 0.024, mat_idx=8)
    # 左下贴片铝电解电容 (470uF/100uF) + 黑色方形功率电感
    for dy, dz, r in [(-0.056, -0.026, 0.006), (-0.062, -0.046, 0.005), (-0.036, -0.048, 0.005)]:
        _add_cyl(bm, cx - 0.008, cy + dy, cz + dz, r, 0.011, seg=24, axis="X", mat_idx=2)
    _add_box(bm, cx - 0.008, cy - 0.048, cz - 0.036, 0.009, 0.016, 0.016, mat_idx=3)
    for y,z in [(cy + 0.022, cz + 0.024)]:
        for angle in (0, math.pi/2):
            _add_box(bm, cx-0.025, y, z, 0.0005, 0.012, 0.00055, rot=(angle, 0, 0), mat_idx=3)
    # 中间白色金属椭圆形晶振 + 红色薄膜电容排（对应功率管旁）
    _add_box(bm, cx - 0.006, cy - 0.054, cz - 0.004, 0.005, 0.010, 0.018, bevel=0.001, mat_idx=2)
    for k in range(5):
        _add_box(bm, cx - 0.009, cy + 0.036, cz - 0.042 + k * 0.016, 0.010, 0.008, 0.010, mat_idx=4)
    # 白色贴片蜂鸣器标示圈 + 4 角安装铜环
    _add_cyl(bm, cx - 0.006, cy - 0.034, cz + 0.002, 0.0045, 0.006, seg=14, axis="X", mat_idx=7)
    for dy, dz in [(-0.076, -0.050), (-0.076, 0.034), (0.076, -0.050), (0.076, 0.034)]:
        _add_cyl(bm, cx - 0.003, cy + dy, cz + dz, 0.004, 0.006, seg=10, axis="X", mat_idx=8)

finalize_part(5, "TD_ControlBoard", _build_td_board, "pcb_black",
    extra_mats=["term_green", "alu", "ic", "cap_red", "cap_blue", "copper", "plastic_w", "brass"])

# #6 MCU 单片机（双 QFP 大芯片）
finalize_part(6, "MCU_Chip", lambda bm: (
    _add_box(bm, XR - 0.005, -0.236, 0.530, 0.004, 0.024, 0.024, bevel=0.0005),
    _add_box(bm, XR - 0.005, -0.206, 0.530, 0.004, 0.022, 0.022, bevel=0.0005),
), "ic")

# #7 电机驱动电路（8 颗 TO-220 功率管 + 螺丝排，紧贴 #177 散热片）
finalize_part(7, "MotorDriver_Ckt", lambda bm: [
    (
        _add_box(bm, XR - 0.010, -0.174, 0.494 + i * 0.010, 0.007, 0.010, 0.008),
        _add_cyl(bm, XR - 0.015, -0.174, 0.494 + i * 0.010, 0.0022, 0.003, seg=8, axis="X")
    )
    for i in range(8)
], "ic")

box_part(8,  "IO_Circuit",       XR - 0.005, -0.253, 0.505, 0.004, 0.012, 0.010, "ic")
box_part(9,  "Serial_Circuit",   XL + 0.005, -0.340, 0.502, 0.004, 0.056, 0.020, "alu")
box_part(10, "Net_Circuit",      XL + 0.005, -0.250, 0.502, 0.005, 0.034, 0.026, "alu")
box_part(11, "Watchdog_Ckt",     XL + 0.005, -0.300, 0.508, 0.004, 0.018, 0.014, "brass")
box_part(12, "Ext_Board",        XL, -0.52, 0.42, 0.005, 0.132, 0.092, "pcb_sub", bevel=0.001)

# ==================================================================
# 二、门翼与机械传动系统（13 - 30）
# ==================================================================
def build_wing(bm, sign):
    """一对圆角门翼，共用同一转轴局部坐标。磨砂带与深色抛光边跟随门翼转动。"""
    x = sign * 0.147
    rounded_panel(bm, (x, 0, 0.56), (0.278, 0.72, 0.010), 0.032, "Y", rim=1)
    for y in (-0.00525, 0.00525):
        for z, height in [(0.591, 0.003), (0.608, 0.020), (0.625, 0.003)]:
            _add_box(bm, x, y, z, 0.252, 0.00035, height, mat_idx=2)
        for i in range(13):
            _add_box(bm, x + (i-6)*0.020, y, 0.575, 0.008, 0.00035, 0.004, mat_idx=2)

finalize_part(13, "Left_Wing", lambda bm: build_wing(bm, 1), "glass_wing",
              parent=left_wing_grp, extra_mats=["edge", "frost"])
finalize_part(14, "Right_Wing", lambda bm: build_wing(bm, -1), "glass_wing",
              parent=right_wing_grp, extra_mats=["edge", "frost"])

def drive_frame(bm, x):
    """机芯用开框安装架，透视时可以看到定子、传动和编码器。"""
    for y in (-0.128, 0.128):
        _add_box(bm, x, y, 0.56, 0.096, 0.007, 0.228, bevel=0.002)
    for dx in (-0.044, 0.044):
        for z in (0.456, 0.665):
            _add_box(bm, x+dx, 0, z, 0.009, 0.26, 0.020, bevel=0.001)
            for y in (-0.115, -0.055, 0.055, 0.115):
                _add_cyl(bm, x+dx*1.12, y, z, 0.005, 0.004, 6, "X", mat_idx=1)

finalize_part(15, "Left_Mechanism", lambda bm: drive_frame(bm, XL), "steel_dark", extra_mats=["chrome"])
finalize_part(16, "Right_Mechanism", lambda bm: drive_frame(bm, XR), "steel_dark", extra_mats=["chrome"])

# ★ #17 直流电机 —— 导入 MIT 开源 BE4108 无刷电机定子 CAD（左机芯）+ 对称精雕电机壳与铜绕组（右机芯）
def motor_housings(bm):
    for x in (XL, XR):
        _add_cyl(bm, x, -0.080, 0.52, 0.030, 0.063, 32, "Y", mat_idx=1)
        for y in (-0.112, -0.048):
            _add_cyl(bm, x, y, 0.52, 0.033, 0.008, 32, "Y", mat_idx=2)
            for i in range(6):
                a = i*math.pi/3
                _add_cyl(bm, x+0.027*math.cos(a), y, 0.52+0.027*math.sin(a),
                         0.0028, 0.010, 6, "Y", mat_idx=1)
        for i in range(6):
            _add_cyl(bm, x, -0.105+i*0.006, 0.52, 0.031, 0.002, 32, "Y", mat_idx=2)
        _add_cyl(bm, x, -0.040, 0.52, 0.010, 0.030, 24, "Y", mat_idx=2)

import_oss_part(
    17, "DC_Motor", "bldc_stator_be4108_mit.stl",
    target_center=(XL, -0.066, 0.52), target_max_dim=0.076,
    rot_euler=(math.pi / 2, 0, 0), mat_key="copper",
    add_to_bm_fn=motor_housings, extra_mats=["obsidian", "alu"]
)

def driver_module(bm):
    for x in (XL, XR):
        _add_box(bm, x, -0.164, 0.652, 0.054, 0.057, 0.038, bevel=0.002)
        for i in range(9):
            _add_box(bm, x-0.023+i*0.0058, -0.164, 0.675, 0.002, 0.054, 0.011, mat_idx=1)
        for i in range(6):
            dx = x-0.019+i*0.0075
            _add_box(bm, dx, -0.197, 0.648, 0.007, 0.010, 0.012, mat_idx=2)
            _add_cyl(bm, dx, -0.202, 0.648, 0.002, 0.001, 12, "Y", mat_idx=3)

finalize_part(18, "Motor_Driver", driver_module, "steel_dark", extra_mats=["alu","term_green","obsidian"])

# 一组同轴机芯示意。每个模块保留端盖、止口及紧固件，便于单独查看。
def bolt_circle(bm, x, z, radius, count, size):
    for i in range(count):
        angle = math.tau * i / count
        u, v = x + radius*math.cos(angle), radius*math.sin(angle)
        _add_cyl(bm, u, v, z, size, 0.0015, 16, mat_idx=1)
        _add_cyl(bm, u, v, z+0.0008, size*0.55, 0.0003, 6, mat_idx=2)

def encoder(bm):
    for x in (XL, XR):
        for z, r, height, material in [
            (0.686,0.006,0.028,1), (0.700,0.025,0.005,0),
            (0.713,0.023,0.021,2), (0.723,0.024,0.002,1),
            (0.726,0.024,0.004,0), (0.729,0.017,0.003,2),
            (0.731,0.010,0.003,3), (0.736,0.005,0.009,1)
        ]:
            _add_cyl(bm, x, 0, z, r, height, 48, mat_idx=material)
        bolt_circle(bm, x, 0.7282, 0.0205, 6, 0.002)
        for i in range(32):
            a = math.tau * i / 32
            _add_box(bm, x+0.014*math.cos(a), 0.014*math.sin(a), 0.7306,
                     0.003 if i%4 else 0.005, 0.0007, 0.0004, rot=(0,0,a), mat_idx=1)
        _add_box(bm, x+0.024, 0, 0.712, 0.010, 0.013, 0.011, bevel=0.001, mat_idx=2)
        _add_box(bm, x+0.029, 0, 0.712, 0.002, 0.010, 0.008, mat_idx=0)
        for i in range(4):
            _add_cyl(bm, x+0.031, -0.003+i*0.002, 0.712, 0.00065, 0.003, 10, "X", mat_idx=3)

def gearbox(bm):
    for x in (XL, XR):
        _add_cyl(bm, x, 0, 0.52, 0.038, 0.062, 40, mat_idx=2)
        for i in range(12):
            angle = i * math.tau / 12
            _add_box(bm, x+0.038*math.cos(angle), 0.038*math.sin(angle), 0.52,
                     0.006, 0.006, 0.056, rot=(0,0,angle), mat_idx=0)
        for z in (0.489,0.553):
            rounded_panel(bm, (x, 0, z), (0.084,0.084,0.008), 0.009)
        bolt_circle(bm, x, 0.557, 0.035, 8, 0.0038)
        _add_cyl(bm, x, 0, 0.560, 0.023, 0.006, 36, mat_idx=2)
        _add_cyl(bm, x, 0, 0.572, 0.011, 0.025, 32, mat_idx=1)

def rotor(bm, z, r, height, coil):
    for x in (XL, XR):
        _add_cyl(bm, x, 0, z, r, height, 48, mat_idx=2)
        for side in (-1,1):
            _add_cyl(bm, x, 0, z+side*height*0.44, r+0.002, 0.004, 48)
        for i in range(-2,3):
            _add_torus(bm, x, 0, z+i*0.0025, r, 0.00115, 36, 6, mat_idx=3 if coil else 1)
        _add_cyl(bm, x, 0, z+height/2, r*0.65, 0.005, 32, mat_idx=2)
        _add_cyl(bm, x, 0, z+height/2+0.009, 0.008, 0.018, 24, mat_idx=1)
        bolt_circle(bm, x, z+height/2, r*0.84, 6, 0.0028)

finalize_part(19, "Encoder", encoder, "alu", extra_mats=["chrome","obsidian","brass"])
finalize_part(20, "Gearbox", gearbox, "alu", extra_mats=["chrome","steel_dark"])
finalize_part(21, "Clutch", lambda bm: rotor(bm,0.60,0.032,0.032,True),
              "alu", extra_mats=["chrome","obsidian","copper"])
finalize_part(22, "Brake", lambda bm: rotor(bm,0.642,0.030,0.022,False),
              "steel_dark", extra_mats=["chrome","obsidian"])

def build_spindles(bm):
    for x in (-PIVOT_X, PIVOT_X):
        for z in (0.196, 0.924):
            _add_box(bm, x*1.096, 0, z, 0.063, 0.052, 0.032, bevel=0.006, mat_idx=1)
        _add_cyl(bm, x, 0, 0.56, 0.014, 0.76, seg=36)
        for z in (0.196, 0.924, 0.34, 0.76):
            _add_cyl(bm, x, 0, z, 0.023, 0.032, seg=32, mat_idx=1)
            for offset in (-0.014, 0.014):
                _add_cyl(bm, x, 0, z+offset, 0.024, 0.003, seg=32)

finalize_part(23, "Wing_Shaft", build_spindles, "chrome", extra_mats=["obsidian"])

finalize_part(24, "Bearing", lambda bm: [
    _add_torus(bm, sx, 0.0, z, 0.022, 0.006, seg_maj=18, seg_min=8, axis="Z")
    for sx in (-PIVOT_X, PIVOT_X) for z in (0.195, 0.925)
], "steel")

finalize_part(25, "Coupling", lambda bm: (
    _add_cyl(bm, XL + 0.038, 0.0, 0.56, 0.021, 0.065, seg=14, axis="X"),
    _add_torus(bm, XL + 0.032, 0.0, 0.56, 0.021, 0.0035, seg_maj=14, seg_min=6, axis="X"),
    _add_cyl(bm, XR - 0.038, 0.0, 0.56, 0.021, 0.065, seg=14, axis="X"),
    _add_torus(bm, XR - 0.032, 0.0, 0.56, 0.021, 0.0035, seg_maj=14, seg_min=6, axis="X"),
), "brass")

def build_clamps(bm, sign):
    for z in (0.34, 0.76):
        rounded_panel(bm, (sign * 0.028, 0, z), (0.057, 0.094, 0.030), 0.008, "Y")
        for side in (-1, 1):
            for dz in (-0.027, 0.027):
                _add_cyl(bm, sign * 0.037, side * 0.0155, z + dz, 0.005, 0.002, 16, "Y", mat_idx=1)
                _add_cyl(bm, sign * 0.037, side * 0.0168, z + dz, 0.0026, 0.001, 6, "Y", mat_idx=2)

finalize_part(26, "Wing_Clamp", lambda bm: build_clamps(bm, 1), "alu", parent=left_wing_grp, extra_mats=["chrome", "obsidian"])
finalize_part(901, "RightClamp_Vis", lambda bm: build_clamps(bm, -1), "alu", parent=right_wing_grp, extra_mats=["chrome", "obsidian"])

finalize_part(27, "Mech_Stop", lambda bm: (
    _add_box(bm, XL, 0.09, 0.56, 0.060, 0.026, 0.060, bevel=0.002),
    _add_box(bm, XR, 0.09, 0.56, 0.060, 0.026, 0.060, bevel=0.002),
), "steel_dark")

finalize_part(28, "Damper", lambda bm: (
    _add_cyl(bm, XL, 0.11, 0.52, 0.012, 0.070, seg=12, axis="Y"),
    _add_cyl(bm, XR, 0.11, 0.52, 0.012, 0.070, seg=12, axis="Y"),
), "rubber")

finalize_part(29, "Mech_Bracket", lambda bm: (
    _add_box(bm, XL, 0.0, 0.42, 0.104, 0.30, 0.022, bevel=0.002),
    _add_box(bm, XR, 0.0, 0.42, 0.104, 0.30, 0.022, bevel=0.002),
), "frame")

finalize_part(30, "Wing_Bumper", lambda bm: (
    _add_box(bm, 0.285, 0.0, 0.56, 0.009, 0.014, 0.664, bevel=0.003),
), "rubber", parent=left_wing_grp)
finalize_part(902, "RightBumper_Vis", lambda bm: (
    _add_box(bm, -0.285, 0.0, 0.56, 0.009, 0.014, 0.664, bevel=0.003),
), "rubber", parent=right_wing_grp)

# ==================================================================
# 三、传感器与人员检测系统（31 - 46）
# ==================================================================
IR_YS = [-0.66, -0.47, -0.28, -0.10, 0.10, 0.28, 0.47, 0.66]

finalize_part(31, "IR_Emitter", lambda bm: [
    _add_cyl(bm, -0.296, y, 0.52, 0.010, 0.014, seg=12, axis="X") for y in IR_YS
], "ir_lens")
finalize_part(32, "IR_Receiver", lambda bm: [
    _add_cyl(bm,  0.296, y, 0.52, 0.010, 0.014, seg=12, axis="X") for y in IR_YS
], "ir_lens")
finalize_part(33, "IR_Bar", lambda bm: (
    _add_box(bm, -0.300, 0.0, 0.52, 0.014, 1.44, 0.044, bevel=0.002),
    _add_box(bm,  0.300, 0.0, 0.52, 0.014, 1.44, 0.044, bevel=0.002),
), "plastic")
def build_light_curtain(bm):
    # 防夹光幕由两列红外窗口构成，避免把检测区域画成不透明实体。
    for sign in (-1, 1):
        for y in (-0.085, 0.085):
            rounded_panel(bm, (sign * 0.294, y, 0.57), (0.024, 0.60, 0.009), 0.010, "X")
            for i in range(15):
                _add_cyl(bm, sign * 0.288, y, 0.29+i*0.040, 0.0043, 0.003, 12, "X", mat_idx=1)

finalize_part(34, "Safety_Curtain", build_light_curtain, "obsidian", extra_mats=["ir_lens"])
finalize_part(35, "Entry_Sensor", lambda bm: (
    _add_cyl(bm, -0.294, -0.58, 0.34, 0.012, 0.016, seg=12, axis="X"),
    _add_cyl(bm,  0.294, -0.58, 0.34, 0.012, 0.016, seg=12, axis="X"),
), "led_green")
finalize_part(36, "Mid_Sensor", lambda bm: (
    _add_cyl(bm, -0.294, 0.0, 0.34, 0.012, 0.016, seg=12, axis="X"),
    _add_cyl(bm,  0.294, 0.0, 0.34, 0.012, 0.016, seg=12, axis="X"),
), "led_blue")
finalize_part(37, "Exit_Sensor", lambda bm: (
    _add_cyl(bm, -0.294, 0.58, 0.34, 0.012, 0.016, seg=12, axis="X"),
    _add_cyl(bm,  0.294, 0.58, 0.34, 0.012, 0.016, seg=12, axis="X"),
), "led_red")
box_part(38, "Sensor_Board",       XL, 0.30, 0.50, 0.005, 0.14, 0.08, "pcb_sub", bevel=0.001)
cyl_part(39, "Zero_Sensor",        XL + 0.025, 0.02, 0.69, 0.010, 0.020, "led_blue", seg=12, axis="Z")
box_part(40, "Current_Sensor",     XR - 0.010, -0.11, 0.48, 0.020, 0.036, 0.024, "cap_blue", bevel=0.001)
box_part(41, "Module_2RD",         XR, -0.44, 0.80, 0.045, 0.068, 0.030, "ic", bevel=0.002)

# ★ #42 2D LiDAR —— 导入 MIT 开源 RPLIDAR 真实 CAD 网格
import_oss_part(
    42, "LiDAR_2D", "rplidar_husarion_mit.stl",
    target_center=(XL, -0.56, 1.008), target_max_dim=0.098,
    rot_euler=(0, 0, math.pi / 2), mat_key="ic"
)

# ★ #43 3D LiDAR —— 导入 Apache-2.0 开源 Ouster OS0/OS1 多线激光雷达塔 CAD 网格
import_oss_part(
    43, "LiDAR_3D", "ouster_os01_apache2.dae",
    target_center=(XR, -0.56, 1.028), target_max_dim=0.095,
    rot_euler=(0, 0, 0), mat_key="steel_dark"
)

box_part(44, "Radar_Board",        XL, -0.56, 0.82, 0.005, 0.095, 0.072, "pcb_sub", bevel=0.001)

# 把统计摄像头支撑在机箱顶部，避免原先 1.24 m 的低横杆穿过通行空间。
import_oss_part(
    45, "People_Counter", "astra_3d_husarion_mit.stl",
    target_center=(XL+0.012, 0.0, 1.120), target_max_dim=0.145,
    rot_euler=(0, 0, math.pi/2), mat_key="plastic",
    add_to_bm_fn=lambda bm: (
        _add_cyl(bm, XL, 0.0, 1.047, 0.014, 0.120, seg=24),
        _add_cyl(bm, XL, 0.0, 0.991, 0.034, 0.012, seg=28),
        _add_box(bm, XL, 0.0, 1.106, 0.040, 0.120, 0.012, bevel=0.004),
    )
)

# #46 雷达保护罩（透明弧形烟熏亚克力）
cyl_part(46, "Radar_Cover",        XL, -0.56, 1.018, 0.056, 0.072, "glass_dark", seg=24, axis="Z")

# ==================================================================
# 四、身份识别与检票系统（47 - 60）
# ==================================================================
def qr_reader(bm):
    # 镜头、压圈与补光灯同轴，窗口与模组分开，便于从清单查看。
    rounded_panel(bm, (XR, -0.66, 0.866), (0.080,0.094,0.076), 0.009)
    rounded_panel(bm, (XR, -0.66, 0.906), (0.084,0.098,0.007), 0.010, mat=1)
    rounded_panel(bm, (XR, -0.66, 0.911), (0.078,0.092,0.004), 0.009)
    for z, r, height, m in [(0.920,0.030,0.014,0),(0.927,0.025,0.002,1),
                             (0.930,0.022,0.006,0),(0.934,0.017,0.003,2),
                             (0.936,0.010,0.002,0),(0.938,0.006,0.002,3)]:
        _add_cyl(bm, XR, -0.66, z, r, height, 40, mat_idx=m)
    for dx in (-0.031, 0.031):
        for dy in (-0.038, 0.038):
            _add_cyl(bm, XR+dx, -0.66+dy, 0.913, 0.0035, 0.002, 16, mat_idx=1)
            _add_cyl(bm, XR+dx, -0.66+dy, 0.914, 0.0018, 0.0006, 6, mat_idx=0)
    for i in range(6):
        _add_box(bm, XR, -0.707, 0.845+i*0.008, 0.052, 0.001, 0.003, mat_idx=4)

finalize_part(47, "QR_Reader", qr_reader, "obsidian", extra_mats=["alu","pcb_td","glass_dark","steel_dark"])
def scan_window(bm):
    rounded_panel(bm, (XR,-0.66,0.984), (0.088,0.113,0.005), 0.012, mat=1)
    rounded_panel(bm, (XR,-0.66,0.987), (0.082,0.107,0.003), 0.010)
    for dx in (-1,1):
        for dy in (-1,1):
            _add_box(bm, XR+dx*0.026, -0.66+dy*0.036, 0.989, 0.016,0.003,0.001, mat_idx=2)
            _add_box(bm, XR+dx*0.033, -0.66+dy*0.029, 0.989, 0.003,0.016,0.001, mat_idx=2)

finalize_part(48, "QR_Window", scan_window, "obsidian", extra_mats=["chrome", "status"])
finalize_part(49, "QR_Light", lambda bm: _add_torus(bm, XR, -0.66, 0.932, 0.028, 0.002, seg_maj=40, seg_min=8, axis="Z"), "led_blue")
box_part(50, "IC_Reader",          XL, -0.68, 0.975, 0.080, 0.095, 0.014, "plastic", bevel=0.003)
box_part(51, "RFID_Reader",        XR, -0.285, 0.975, 0.076, 0.082, 0.014, "plastic", bevel=0.003)
box_part(52, "NFC_Reader",         XL, -0.44, 0.975, 0.062, 0.074, 0.012, "plastic_w", bevel=0.003)
box_part(53, "ID_Reader",          XR, -0.165, 0.975, 0.090, 0.115, 0.016, "steel_dark", bevel=0.003)
box_part(54, "Passport_Reader",    XR, 0.0, 1.005, 0.105, 0.145, 0.042, "plastic", bevel=0.004)
def build_fr(bm):
    _add_cyl(bm, XL, 0.42, 0.992, 0.041, 0.024, 32)
    _add_cyl(bm, XL, 0.42, 1.12, 0.016, 0.28, 32, mat_idx=1)
    _add_cyl(bm, XL, 0.42, 1.223, 0.022, 0.035, 24)
    rounded_panel(bm, (XL, 0.40, 1.32), (0.120, 0.205, 0.038), 0.018, "Y", 1)
    rounded_panel(bm, (XL, 0.380, 1.32), (0.116, 0.200, 0.006), 0.016, "Y")
    rounded_panel(bm, (XL, 0.376, 1.28), (0.098, 0.088, 0.003), 0.007, "Y", 2)
    _add_torus(bm, XL, 0.373, 1.28, 0.029, 0.0018, 40, 6, "Y", mat_idx=3)
    _add_cyl(bm, XL, 0.373, 1.288, 0.009, 0.001, 24, "Y", mat_idx=4)
    rounded_panel(bm, (XL, 0.373, 1.268), (0.030, 0.012, 0.001), 0.005, "Y", 4)

finalize_part(55, "FR_Terminal", build_fr, "obsidian", extra_mats=["steel", "pcb_td", "status", "display"])
finalize_part(56, "FR_Camera", lambda bm: (
    _add_cyl(bm, XL, 0.375, 1.376, 0.019, 0.010, 32, "Y"),
    _add_cyl(bm, XL, 0.369, 1.376, 0.015, 0.004, 32, "Y", mat_idx=1),
    _add_cyl(bm, XL, 0.366, 1.376, 0.010, 0.004, 32, "Y", mat_idx=2),
    _add_cyl(bm, XL+0.003, 0.363, 1.380, 0.002, 0.001, 16, "Y", mat_idx=3)
), "chrome", extra_mats=["obsidian", "pcb_td", "display"])
finalize_part(57, "FR_IR_Light", lambda bm: [
    _add_cyl(bm, XL+i*0.008, 0.376, 1.343, 0.0024, 0.003, 12, "Y") for i in range(-3,4)
], "ir_lens")
box_part(58, "Fingerprint", XR, 0.32, 0.987, 0.052, 0.068, 0.014, "glass_dark", bevel=0.004)
def build_iris(bm):
    _add_cyl(bm, XR, 0.42, 0.989, 0.036, 0.018, 32)
    _add_cyl(bm, XR, 0.42, 1.07, 0.013, 0.19, 24, mat_idx=1)
    rounded_panel(bm, (XR, 0.40, 1.18), (0.108, 0.068, 0.038), 0.023, "Y", 1)
    rounded_panel(bm, (XR, 0.380, 1.18), (0.103, 0.063, 0.005), 0.021, "Y")
    for dx in (-0.024, 0.024):
        for y, r, m in [(0.377, 0.019, 1), (0.374, 0.017, 0), (0.371, 0.011, 2), (0.368, 0.006, 0)]:
            _add_cyl(bm, XR+dx, y, 1.18, r, 0.004, 24, "Y", mat_idx=m)
    _add_cyl(bm, XR, 0.376, 1.164, 0.002, 0.003, 12, "Y", mat_idx=3)

finalize_part(59, "Iris_Scanner", build_iris, "obsidian", extra_mats=["steel", "pcb_td", "status"])
photo_part(60, "Wiegand_Module", photo_boards.converter(), XL, 0.42, 0.64)

# ==================================================================
# 五、灯光、声音与显示系统（61 - 75）
# ==================================================================
def signal_window(bm, x, side):
    """深色嵌入式玻璃视窗与分立的 LED 发光像素。入口显示箭头，背面显示叉号。"""
    rounded_panel(bm, (x, side*0.800, 0.763), (0.094, 0.160, 0.010), 0.039, "Y", 1)
    rounded_panel(bm, (x, side*0.806, 0.763), (0.087, 0.153, 0.004), 0.036, "Y")
    for row in range(-5, 6):
        for col in range(-5, 6):
            if side < 0:
                on = abs(abs(col) + row - 3) <= 1 or (row <= 2 and abs(col) <= 1)
            else:
                on = abs(abs(col) - abs(row)) <= 1
            if on:
                _add_cyl(bm, x+col*0.006, side*0.809, 0.763+row*0.006, 0.00265,
                         0.0016, 10, "Y", mat_idx=2 if side < 0 else 3)
    # 环形灯带和遮光衬条绕过前后立柱的圆角。
    for z, depth, width, mat in [(0.929, 0.034, 0.1285, 0), (0.929, 0.014, 0.131, 2 if side < 0 else 3)]:
        rounded_panel(bm, (x, side*0.719, z), (width, 0.164 if depth < 0.02 else 0.162, depth), 0.048, mat=mat)

signal_mats = ["chrome", "status", "led_red"]
finalize_part(61, "Entrance_LED", lambda bm: signal_window(bm, XR, -1), "obsidian", extra_mats=signal_mats)
finalize_part(62, "Exit_LED", lambda bm: signal_window(bm, XR, 1), "obsidian", extra_mats=signal_mats)
finalize_part(63, "Direction_LED", lambda bm: [signal_window(bm, XL, side) for side in (-1,1)],
              "obsidian", extra_mats=signal_mats)
cyl_part(64, "Status_LED",         XL, -0.74, 0.986, 0.014, 0.012, "led_blue", seg=16, axis="Z")
finalize_part(65, "RGB_Strip", lambda bm: (
    _add_box(bm, -0.299, 0.0, 0.929, 0.006, 1.297, 0.007, bevel=0.001),
    _add_box(bm,  0.299, 0.0, 0.929, 0.006, 1.297, 0.007, bevel=0.001),
), "status")
finalize_part(66, "Wing_Light", lambda bm: (
    _add_box(bm, 0.018, 0.0, 0.56, 0.014, 0.018, 0.62, bevel=0.002),
), "led_blue", parent=left_wing_grp)
box_part(67, "LED_Driver",         XL, 0.54, 0.58, 0.010, 0.082, 0.056, "pcb_sub", bevel=0.001)
finalize_part(68, "Light_Diffuser", lambda bm:
              rounded_panel(bm, (XR, -0.811, 0.763), (0.086, 0.152, 0.001), 0.035, "Y"), "glass_side")
def buzzer(bm):
    for z, r, d, m in [(0.749,0.022,0.004,1),(0.761,0.020,0.020,0),(0.772,0.019,0.002,1),
                         (0.773,0.008,0.002,0),(0.774,0.0055,0.001,2)]:
        _add_cyl(bm, XR, 0.48, z, r, d, 32, mat_idx=m)
    for x in (-0.006, 0.006):
        _add_cyl(bm, XR+x, 0.48, 0.741, 0.001, 0.012, 12, mat_idx=3)
    for i in range(12):
        angle = math.tau * i / 12
        _add_box(bm, XR+0.014*math.cos(angle), 0.48+0.014*math.sin(angle), 0.773,
                 0.006,0.0017,0.001, rot=(0,0,angle),mat_idx=2)

finalize_part(69, "Buzzer", buzzer, "ic", extra_mats=["steel_dark","obsidian","brass"])
finalize_part(70, "Speaker", lambda bm: (
    _add_cyl(bm, XL, 0.62, 0.78, 0.036, 0.026, seg=20, axis="X"),
    _add_torus(bm, XL - 0.013, 0.62, 0.78, 0.030, 0.003, seg_maj=20, seg_min=6, axis="X"),
), "steel_dark")
box_part(71, "Voice_Module",       XL, 0.60, 0.66, 0.008, 0.058, 0.044, "pcb_linux", bevel=0.001)
box_part(72, "Audio_Amp",          XL, 0.68, 0.66, 0.010, 0.050, 0.042, "pcb_pwr", bevel=0.001)
def ticket_screen(bm):
    # 显示器独立安装在读头后方，避开扫码窗和雷达。
    rounded_panel(bm, (XR, -0.391, 1.109), (0.142, 0.200, 0.024), 0.014, "Y")
    rounded_panel(bm, (XR, -0.405, 1.109), (0.134, 0.193, 0.006), 0.012, "Y", 1)
    rounded_panel(bm, (XR, -0.409, 1.109), (0.117, 0.162, 0.002), 0.006, "Y", 2)
    _add_cyl(bm, XR, -0.411, 1.123, 0.037, 0.002, 36, "Y", mat_idx=3)
    for dx, z, angle, width in [(-0.011, 1.119, 0.79, 0.023), (0.008, 1.124, -0.79, 0.036)]:
        _add_box(bm, XR+dx, -0.413, z, width, 0.001, 0.005, rot=(0, angle, 0), mat_idx=4)
    for z, width in [(1.061, 0.076), (1.049, 0.042)]:
        _add_box(bm, XR, -0.412, z, width, 0.001, 0.003, mat_idx=4)
    _add_cyl(bm, XR, -0.4, 1.002, 0.017, 0.045, 24, "Z")
    _add_cyl(bm, XR, -0.4, 0.988, 0.032, 0.012, 24, "Z", mat_idx=1)

finalize_part(73, "LCD_Display", ticket_screen, "steel", extra_mats=["obsidian", "pcb_td", "status", "display"])
box_part(74, "LCD_Driver", XR, -0.40, 0.90, 0.006, 0.080, 0.060, "pcb_td", bevel=0.001)
finalize_part(75, "Touch_Screen", lambda bm:
              rounded_panel(bm, (XR, -0.415, 1.109), (0.127, 0.18, 0.002), 0.007, "Y"), "glass_side")

# ==================================================================
# 六、通信系统（76 - 90）
# ==================================================================
box_part(76, "Ethernet_Port",      XL - 0.016, -0.22, 0.44, 0.020, 0.022, 0.020, "alu", bevel=0.001)
box_part(77, "RJ45_Jack",          XL - 0.056, -0.22, 0.18, 0.024, 0.028, 0.024, "chrome", bevel=0.001)
box_part(78, "RS232_Port",         XL + 0.026, -0.40, 0.50, 0.016, 0.036, 0.016, "alu", bevel=0.001)
box_part(79, "RS485_Port",         XR - 0.024, -0.34, 0.52, 0.016, 0.032, 0.016, "term_green", bevel=0.001)
box_part(80, "UART_Header",        XL + 0.014, -0.36, 0.58, 0.012, 0.026, 0.010, "brass")
def usb_socket(bm):
    _add_box(bm, XL+0.010, -0.216, 0.54, 0.018, 0.018, 0.016, bevel=0.0008)
    for z in (0.5365, 0.5435):
        _add_box(bm, XL+0.019, -0.216, z, 0.001, 0.015, 0.005, mat_idx=1)
        _add_box(bm, XL+0.020, -0.216, z-0.0007, 0.001, 0.013, 0.0015, mat_idx=2)
        for i in range(4):
            _add_box(bm, XL+0.0205, -0.2205+i*0.003, z, 0.0004, 0.001, 0.0005, mat_idx=3)

finalize_part(81, "USB_Port", usb_socket, "chrome", extra_mats=["obsidian","cap_blue","brass"])
box_part(82, "GPIO_Header",        XR - 0.016, -0.28, 0.58, 0.014, 0.038, 0.012, "brass")
box_part(83, "DryContact_Port",    XR - 0.016, -0.32, 0.44, 0.020, 0.044, 0.020, "term_green", bevel=0.001)
box_part(84, "Wiegand_Port",       XL + 0.018,  0.34, 0.64, 0.018, 0.034, 0.016, "term_green", bevel=0.001)
box_part(85, "Relay_Module",       XR, 0.28, 0.42, 0.034, 0.072, 0.040, "pcb_td", bevel=0.002)
box_part(86, "Optocoupler",        XR - 0.012, -0.24, 0.46, 0.010, 0.034, 0.018, "plastic_w")
box_part(87, "Serial_Converter",   XL, -0.46, 0.60, 0.024, 0.062, 0.034, "alu", bevel=0.002)

# ★ #88 网络交换机 —— 导入 Apache-2.0 开源 Teltonika 工业网管设备外壳 CAD 网格
import_oss_part(
    88, "Net_Switch", "switch_teltonika_apache2.stl",
    target_center=(XL, 0.18, 0.26), target_max_dim=0.145,
    rot_euler=(0, math.pi / 2, 0), mat_key="steel_dark"
)

box_part(89, "USB_Hub",            XL, -0.46, 0.28, 0.028, 0.095, 0.042, "plastic", bevel=0.003)
finalize_part(90, "Cross_LinkPort", lambda bm: (
    _add_box(bm, -0.364, 0.0, 0.065, 0.048, 0.048, 0.026, bevel=0.002),
    _add_box(bm,  0.364, 0.0, 0.065, 0.048, 0.048, 0.026, bevel=0.002),
), "brass")

# ==================================================================
# 七、电源系统（91 - 108）
# ==================================================================
box_part(91,  "AC_Inlet",          XR, 0.785, 0.16, 0.044, 0.026, 0.036, "ic", bevel=0.002)
box_part(92,  "Main_Switch",       XR, 0.72, 0.22, 0.030, 0.038, 0.046, "led_red", bevel=0.002)
photo_part(93, "Breaker", photo_panels.breaker(), XR+0.027, 0.60, 0.24, -1)
box_part(94,  "Fuse_Holder",       XR, 0.52, 0.20, 0.022, 0.036, 0.022, "brass", bevel=0.001)

# 仅借用图 5 外观，不能据此确认单门实物的额定配置。
photo_part(95, "ACDC_PSU", photo_panels.supply(), XR+0.016, 0.30, 0.211, -1)

finalize_part(96, "PSU_24V", lambda bm: (
    _add_box(bm, XR, 0.08, 0.19, 0.048, 0.142, 0.096, bevel=0.002, mat_idx=0),
    _add_box(bm, XR - 0.025, 0.08, 0.21, 0.003, 0.11, 0.032, mat_idx=1),
), "steel_dark", extra_mats=["led_amber"])
box_part(97,  "PSU_12V",           XL, 0.36, 0.18, 0.040, 0.092, 0.058, "alu", bevel=0.002)
box_part(98,  "PSU_5V",            XL, 0.48, 0.18, 0.036, 0.078, 0.048, "alu", bevel=0.002)
box_part(99,  "DCDC_Buck",         XL, 0.58, 0.20, 0.022, 0.058, 0.034, "pcb_pwr", bevel=0.001)
box_part(100, "Power_DistBoard",   XR, -0.06, 0.22, 0.012, 0.125, 0.076, "pcb_pwr", bevel=0.001)
box_part(101, "Power_Terminals",   XR, -0.22, 0.16, 0.032, 0.115, 0.036, "plastic_w", bevel=0.001)
box_part(102, "GND_Terminal",      XR, 0.46, 0.09, 0.030, 0.042, 0.026, "brass", bevel=0.001)
finalize_part(103, "GND_Wire", lambda bm: _add_wire_path(bm, [
    (XR, 0.46, 0.09), (XR, 0.46, 0.03), (XR, 0.30, 0.03), (XR, 0.30, 0.14)
], r=0.004), "wire_gnd")
box_part(104, "EMI_Filter",        XR, 0.66, 0.14, 0.046, 0.076, 0.048, "chrome", bevel=0.002)
box_part(105, "Surge_Protector",   XR, 0.54, 0.14, 0.030, 0.048, 0.064, "led_amber", bevel=0.002)
box_part(106, "UPS_Unit",          XL, 0.66, 0.13, 0.070, 0.158, 0.132, "steel_dark", bevel=0.004)
box_part(107, "Backup_Battery",    XL, -0.66, 0.13, 0.064, 0.142, 0.098, "battery", bevel=0.004)
box_part(108, "Charger_Module",    XL, -0.54, 0.22, 0.016, 0.072, 0.046, "pcb_pwr", bevel=0.001)

# ==================================================================
# 八、本地操作与应急控制系统（109 - 121）
# ==================================================================
photo_part(109, "Local_Panel", photo_panels.panel(), XL+0.004, 0.20, 0.72)
cyl_part(110, "Btn_Open",          XL - 0.012, 0.16, 0.74, 0.012, 0.016, "led_green", seg=16, axis="X")
cyl_part(111, "Btn_Close",         XL - 0.012, 0.20, 0.74, 0.012, 0.016, "led_blue", seg=16, axis="X")
cyl_part(112, "Btn_Reset",         XL - 0.012, 0.24, 0.74, 0.012, 0.016, "led_amber", seg=16, axis="X")

# ★ #113 紧急放行急停按钮（黄色底座环 + 红色蘑菇头）
finalize_part(113, "Btn_Emergency", lambda bm: (
    _add_cyl(bm, XL, 0.68, 0.990, 0.028, 0.014, seg=20, axis="Z", mat_idx=0),
    _add_cyl(bm, XL, 0.68, 1.004, 0.012, 0.016, seg=14, axis="Z", mat_idx=1),
    _add_cyl(bm, XL, 0.68, 1.016, 0.022, 0.012, seg=20, axis="Z", r2=0.016, mat_idx=1),
), "estop_yel", extra_mats=["led_red"])

box_part(114, "Fire_SignalPort",   XR, 0.36, 0.44, 0.022, 0.042, 0.022, "led_red", bevel=0.001)
box_part(115, "Emergency_Relay",   XR, 0.42, 0.38, 0.030, 0.056, 0.042, "led_amber", bevel=0.002)
box_part(116, "Emergency_Release", XL, 0.08, 0.46, 0.036, 0.054, 0.036, "brass", bevel=0.002)
box_part(117, "Maint_Switch",      XL - 0.012, 0.18, 0.69, 0.014, 0.022, 0.022, "plastic", bevel=0.002)
cyl_part(118, "Key_Switch",        XL, 0.74, 0.992, 0.014, 0.020, "chrome", seg=16, axis="Z")
box_part(119, "Lid_Open_Switch",   XL, 0.02, 0.945, 0.018, 0.026, 0.022, "plastic_w")
box_part(120, "Debug_Port",        XL - 0.016, -0.34, 0.44, 0.014, 0.034, 0.016, "brass")
box_part(121, "RF_Receiver",       XR, 0.62, 0.80, 0.020, 0.056, 0.036, "ic", bevel=0.002)

# ==================================================================
# 九、机箱与结构件（122 - 149 · 全部增加微倒角提升工业质感）
# ==================================================================
def build_cabinet(bm, side):
    # 分段折弯侧壁，外侧开检修面板，后部有沉入式通风格栅。
    x = side * 0.425
    _add_box(bm, x, 0, 0.49, 0.005, 1.425, 0.914, bevel=0.0018)
    for y, length in [(-0.614, 0.170), (-0.270, 0.51), (0.252, 0.524), (0.607, 0.178)]:
        _add_box(bm, side * 0.429, y, 0.493, 0.004, length, 0.812, bevel=0.0012)
    for y in (-0.635, -0.503, -0.035, 0.541, 0.66):
        for z in (0.109, 0.875):
            _add_cyl(bm, side * 0.4315, y, z, 0.004, 0.002, 12, "X", mat_idx=2)
            _add_cyl(bm, side * 0.4327, y, z, 0.0017, 0.001, 6, "X", mat_idx=1)
    for z in (0.067, 0.917):
        _add_box(bm, side*0.428, 0, z, 0.006, 1.410, 0.030, bevel=0.0018, mat_idx=1)
        _add_box(bm, side*0.431, 0, z+0.009, 0.002, 1.402, 0.003, mat_idx=2)
    for i in range(13):
        for y in (-0.63, 0.617):
            rounded_panel(bm, (side*0.4313, y, 0.192+i*0.011), (0.097, 0.0056, 0.001), 0.0026, "X", 1, 3)

finalize_part(122, "Left_Cabinet", lambda bm: build_cabinet(bm, -1), "steel", extra_mats=["obsidian", "chrome"])
finalize_part(123, "Right_Cabinet", lambda bm: build_cabinet(bm, 1), "steel", extra_mats=["obsidian", "chrome"])

def build_trim(bm):
    for x in (XL, XR):
        for z in (0.048, 0.951):
            rounded_panel(bm, (x, 0, z), (0.131, 1.602, 0.014), 0.048)
        for side in (-1, 1):
            for y in (-0.699, 0.699):
                _add_box(bm, x+side*0.063, y, 0.494, 0.004, 0.007, 0.866, mat_idx=1)

finalize_part(124, "SUS_Shell_Trim", build_trim, "chrome", extra_mats=["frame"])

def build_frame(bm):
    for x in (XL, XR):
        for dx in (-0.048, 0.048):
            for y in (-0.736, -0.140, 0.140, 0.736):
                _add_box(bm, x+dx, y, 0.490, 0.016, 0.018, 0.919, bevel=0.001)
            for z in (0.055, 0.938):
                _add_box(bm, x+dx, 0, z, 0.017, 1.470, 0.020, bevel=0.002)
        # 沿机柜纵向的安装导轨，托住电气件与控制板。
        for z in (0.125, 0.424, 0.635, 0.812):
            _add_box(bm, x+math.copysign(0.033, x), 0, z, 0.010, 1.41, 0.024, mat_idx=1)
            for i in range(28):
                _add_box(bm, x+math.copysign(0.039, x), i*0.05-0.675, z, 0.003, 0.024, 0.007)
        for y in (-0.55, -0.44, -0.32, 0.25, 0.40, 0.625):
            _add_box(bm, x+math.copysign(0.022, x), y, 0.47, 0.012, 0.022, 0.698, bevel=0.001)

finalize_part(125, "Inner_Frame", build_frame, "frame", extra_mats=["alu"])

def build_lid(bm):
    for x in (XL, XR):
        rounded_panel(bm, (x, 0, 0.959), (0.132, 1.602, 0.012), 0.048, mat=1)
        rounded_panel(bm, (x, 0, 0.971), (0.134, 1.604, 0.014), 0.050)
        rounded_panel(bm, (x, 0, 0.978), (0.128, 1.598, 0.004), 0.048)
        for y in (-0.664, 0.664):
            rounded_panel(bm, (x, y, 0.980), (0.103, 0.238, 0.003), 0.044, mat=1)
        for side in (-1, 1):
            _add_box(bm, x+side*0.060, 0, 0.980, 0.0014, 1.47, 0.0005, mat_idx=2)

finalize_part(126, "Top_Cover", build_lid, "steel", extra_mats=["obsidian", "chrome"])
finalize_part(127, "Base_Plate", lambda bm: [
    rounded_panel(bm, (x, 0, 0.027), (0.145, 1.610, 0.036), 0.045)
    for x in (XL, XR)
], "obsidian")

def build_posts(bm, side):
    for x in (XL, XR):
        rounded_panel(bm, (x, side*0.709, 0.482), (0.128, 0.182, 0.862), 0.048, segments=16)
        for z, thickness, mat in [(0.092, 0.072, 1), (0.13, 0.004, 2), (0.908, 0.006, 2)]:
            rounded_panel(bm, (x, side*0.709, z), (0.129, 0.183, thickness), 0.048, mat=mat, segments=16)

finalize_part(128, "Front_Panel", lambda bm: build_posts(bm, -1), "steel", extra_mats=["frame", "chrome"])
finalize_part(129, "Rear_Panel", lambda bm: build_posts(bm, 1), "steel", extra_mats=["frame", "chrome"])
finalize_part(130, "Side_Panel", lambda bm: [
    _add_box(bm, x, 0, 0.488, 0.004, 1.397, 0.854, bevel=0.0015)
    for x in (-0.302, 0.302)
], "steel")
finalize_part(131, "Fixed_SideGlass", lambda bm: [
    rounded_panel(bm, (x, y, 0.738), (0.561, 0.32, 0.005), 0.016, "X", rim=1)
    for x in (-0.297, 0.297) for y in (-0.378, 0.378)
], "glass_dark", extra_mats=["chrome"])

def maintenance_doors(bm):
    for side in (-1, 1):
        for x, w, h, mat in [(0.431, 0.478, 0.644, 1), (0.433, 0.470, 0.636, 0)]:
            rounded_panel(bm, (side*x, 0.242, 0.462), (w, h, 0.003), 0.013, "X", mat)
        for i in range(6):
            for y in (0.094, 0.237, 0.380):
                rounded_panel(bm, (side*0.4348, y, 0.683+i*0.011), (0.123, 0.004, 0.001), 0.0019, "X", 1, 3)
        for y in (0.021, 0.461):
            for z in (0.165, 0.753):
                _add_cyl(bm, side*0.435, y, z, 0.004, 0.002, 12, "X", mat_idx=2)

finalize_part(132, "Service_Door", maintenance_doors, "steel", extra_mats=["obsidian", "chrome"])
finalize_part(133, "Door_Lock", lambda bm: (
    _add_cyl(bm, -0.435, 0.40, 0.44, 0.011, 0.012, seg=14, axis="X"),
    _add_cyl(bm,  0.435, 0.40, 0.44, 0.011, 0.012, seg=14, axis="X"),
), "chrome")
finalize_part(134, "Door_Hinge", lambda bm: (
    _add_cyl(bm, -0.434, 0.03, 0.26, 0.006, 0.055, seg=10, axis="Z"),
    _add_cyl(bm, -0.434, 0.03, 0.62, 0.006, 0.055, seg=10, axis="Z"),
    _add_cyl(bm,  0.434, 0.03, 0.26, 0.006, 0.055, seg=10, axis="Z"),
    _add_cyl(bm,  0.434, 0.03, 0.62, 0.006, 0.055, seg=10, axis="Z"),
), "steel_dark")
box_part(135, "QR_Bracket",        XR, -0.66, 0.82, 0.092, 0.104, 0.012, "frame")
box_part(136, "QR_CoverGlass",     XR, -0.66, 0.991, 0.078, 0.098, 0.002, "glass_side")
finalize_part(137, "Sensor_Bracket", lambda bm: (
    _add_box(bm, -0.312, 0.0, 0.48, 0.012, 1.44, 0.020),
    _add_box(bm,  0.312, 0.0, 0.48, 0.012, 1.44, 0.020),
), "frame")
finalize_part(138, "Sensor_Cover", lambda bm: (
    _add_box(bm, -0.292, 0.0, 0.52, 0.004, 1.46, 0.052),
    _add_box(bm,  0.292, 0.0, 0.52, 0.004, 1.46, 0.052),
), "glass_dark")
box_part(139, "PCB_MountPlate",    XL - 0.010, -0.30, 0.54, 0.006, 0.26, 0.22, "alu")
box_part(140, "PSU_Bracket",       XR, 0.24, 0.12, 0.090, 0.36, 0.012, "frame")
finalize_part(141, "LED_Cover", lambda bm: [
    rounded_panel(bm, (x, y, 0.763), (0.086, 0.152, 0.001), 0.035, "Y")
    for x, y in [(XL, -0.811), (XL, 0.811), (XR, 0.811)]
], "glass_side")
finalize_part(142, "Pedestal_Base", lambda bm: (
    _add_box(bm, XL, 0.0, 0.004, 0.164, 1.621, 0.008, bevel=0.003),
    _add_box(bm, XR, 0.0, 0.004, 0.164, 1.621, 0.008, bevel=0.003),
), "steel_dark")
finalize_part(143, "Anchor_Plate", lambda bm: [
    _add_box(bm, cx + dx, dy, 0.006, 0.044, 0.044, 0.010, bevel=0.001)
    for cx in (XL, XR) for dx in (-0.072, 0.072) for dy in (-0.70, 0.70)
], "steel")
finalize_part(144, "Leveling_Foot", lambda bm: [
    _add_cyl(bm, cx, dy, 0.004, 0.018, 0.012, seg=14, axis="Z")
    for cx in (XL, XR) for dy in (-0.50, 0.0, 0.50)
], "rubber")
finalize_part(145, "Trim_Plate", lambda bm: (
    _add_box(bm, XL, 0.0, 0.983, CAB_W - 0.03, 0.42, 0.005, bevel=0.001),
    _add_box(bm, XR, 0.0, 0.983, CAB_W - 0.03, 0.42, 0.005, bevel=0.001),
), "plastic")
finalize_part(146, "Seal_Strip", lambda bm: (
    _add_box(bm, -0.428, 0.0, 0.960, 0.008, 1.47, 0.010),
    _add_box(bm,  0.428, 0.0, 0.960, 0.008, 1.47, 0.010),
), "rubber")
box_part(147, "Dust_Cover",        XR, -0.66, 0.77, 0.088, 0.098, 0.012, "plastic")
box_part(148, "Nameplate",         -0.432, -0.414, 0.754, 0.003, 0.11, 0.056, "badge_lbl")
box_part(149, "ID_Label",           0.432, -0.414, 0.754, 0.003, 0.150, 0.053, "obsidian")

# ==================================================================
# 十、线束与连接件（150 - 175 · 全部使用 Catmull-Rom 平滑曲线）
# ==================================================================
finalize_part(150, "AC_Cable", lambda bm: _add_wire_path(bm, [(XR, 0.78, 0.16), (XR, 0.72, 0.22), (XR, 0.60, 0.24), (XR, 0.36, 0.19)], r=0.0055), "wire_ac")
finalize_part(151, "DC_Cable", lambda bm: _add_wire_path(bm, [(XR, 0.22, 0.19), (XR, 0.08, 0.19), (XR, -0.06, 0.22), (XR, -0.22, 0.20)], r=0.0050), "wire_dc")
finalize_part(152, "Motor_Cable", lambda bm: _add_wire_path(bm, [(XR, -0.17, 0.50), (XR, -0.11, 0.45), (XR, -0.07, 0.52)], r=0.0045), "wire_ac")
finalize_part(153, "Encoder_Cable", lambda bm: _add_wire_path(bm, [(XR, 0.0, 0.71), (XR, -0.10, 0.66), (XR, -0.18, 0.58)], r=0.0035), "wire_sig")
finalize_part(154, "IR_Harness", lambda bm: _add_wire_path(bm, [(XL, -0.64, 0.50), (XL, 0.0, 0.47), (XL, 0.30, 0.50)], r=0.0040), "wire_sig")
finalize_part(155, "LED_Harness", lambda bm: _add_wire_path(bm, [(XL, 0.54, 0.58), (XL, 0.70, 0.70), (XL, 0.80, 0.72)], r=0.0035), "wire_dc")
finalize_part(156, "Buzzer_Wire", lambda bm: _add_wire_path(bm, [(XR, 0.48, 0.76), (XR, 0.30, 0.66), (XR, -0.14, 0.58)], r=0.0030), "wire_ac")
finalize_part(157, "QR_Cable", lambda bm: _add_wire_path(bm, [(XR, -0.66, 0.83), (XR, -0.52, 0.66), (XR, -0.28, 0.56)], r=0.0040), "wire_eth")
finalize_part(158, "RS232_Cable", lambda bm: _add_wire_path(bm, [(XL + 0.02, -0.40, 0.50), (XL + 0.02, -0.46, 0.56), (XL + 0.02, -0.52, 0.46)], r=0.0035), "wire_bus")
finalize_part(159, "RS485_Cable", lambda bm: _add_wire_path(bm, [(XR - 0.02, -0.34, 0.52), (XR - 0.02, -0.20, 0.34), (XR - 0.02, 0.0, 0.08)], r=0.0035), "wire_bus")
finalize_part(160, "USB_Cable", lambda bm: _add_wire_path(bm, [(XL + 0.02, -0.20, 0.54), (XL + 0.02, -0.36, 0.35), (XL + 0.02, -0.46, 0.28)], r=0.0035), "wire_sig")
finalize_part(161, "Ethernet_Cable", lambda bm: _add_wire_path(bm, [(XL - 0.02, -0.22, 0.44), (XL - 0.02, 0.0, 0.32), (XL - 0.02, 0.18, 0.26)], r=0.0045), "wire_eth")
finalize_part(162, "Cross_Harness", lambda bm: _add_wire_path(bm, [(-0.364, 0.0, 0.065), (-0.337, 0.0, 0.009), (0.337, 0.0, 0.009), (0.364, 0.0, 0.065)], r=0.006, smooth=False), "wire_bus")
finalize_part(163, "Fire_Wire", lambda bm: _add_wire_path(bm, [(XR, 0.36, 0.44), (XR, 0.42, 0.38), (XR, 0.42, 0.22)], r=0.0035), "wire_ac")
finalize_part(164, "Panel_Cable", lambda bm: _add_wire_path(bm, [(XL, 0.20, 0.72), (XL, 0.0, 0.68), (XL, -0.26, 0.58)], r=0.0035), "wire_sig")
finalize_part(165, "PE_GroundWire", lambda bm: _add_wire_path(bm, [(XL, 0.01, 0.05), (-0.33, 0.01, 0.009), (0.33, 0.01, 0.009), (XR, 0.01, 0.09), (XR, 0.46, 0.09)], r=0.0040, smooth=False), "wire_gnd")
box_part(166, "Ribbon_Cable",      XL + 0.014, -0.40, 0.46, 0.003, 0.14, 0.026, "plastic_w")
finalize_part(167, "Connectors", lambda bm: (
    _add_box(bm, XL + 0.016, -0.26, 0.44, 0.018, 0.024, 0.016),
    _add_box(bm, XR - 0.016, -0.20, 0.44, 0.018, 0.024, 0.016),
), "plastic_w")
photo_part(168, "Terminal_Block", photo_panels.rail(standalone=True), XL-0.012, -0.10, 0.157)
finalize_part(169, "Shield_Cable", lambda bm: _add_wire_path(bm, [(XL, -0.34, 0.48), (XL, -0.34, 0.30), (XL, -0.34, 0.16)], r=0.0040), "alu")
def build_slotted_duct(bm):
    # 图 1、2 中可见梳齿状线槽。长度按原机箱底部空间设置。
    for x in (XL, XR):
        _add_box(bm, x, 0, .098, .030, 1.32, .002)
        for s in (-1, 1):
            _add_box(bm, x+s*.014, 0, .102, .002, 1.32, .006)
            for i in range(88):
                y = -.6525 + i*.015
                _add_box(bm, x+s*.014, y, .111, .002, .0085, .014)
                _add_box(bm, x+s*.013, y, .120, .004, .0122, .004)

M["duct_grey"] = make_mat("Slotted_Duct", (0.32, 0.39, 0.48), roughness=0.52)
finalize_part(170, "Wire_Duct", build_slotted_duct, "duct_grey")
finalize_part(171, "Conduit", lambda bm: (
    _add_box(bm, 0, 0, 0.009, 0.694, 0.064, 0.018, bevel=0.007),
    *[_add_box(bm, 0, y, 0.018, 0.682, 0.002, 0.001, mat_idx=1) for y in (-0.017, -0.009, 0, 0.009, 0.017)]
), "steel_dark", extra_mats=["rubber"])
finalize_part(172, "Grommet", lambda bm: (
    _add_torus(bm, -0.300, 0.0, 0.010, 0.008, 0.003, seg_maj=14, seg_min=6, axis="X"),
    _add_torus(bm,  0.300, 0.0, 0.010, 0.008, 0.003, seg_maj=14, seg_min=6, axis="X"),
), "rubber")
finalize_part(173, "Heat_Shrink", lambda bm: _add_cyl(bm, XR, 0.62, 0.18, 0.008, 0.042, seg=12, axis="Y"), "ic")
finalize_part(174, "Cable_Ties", lambda bm: [
    _add_torus(bm, cx, y, 0.115, 0.014, 0.0025, seg_maj=12, seg_min=6, axis="Y") for cx in (XL, XR) for y in (-0.42, 0.0, 0.42)
], "plastic_w")
finalize_part(175, "Wire_Labels", lambda bm: [
    _add_cyl(bm, XR, y, 0.19, 0.009, 0.016, seg=10, axis="Y") for y in (-0.18, 0.16, 0.40)
], "led_amber")

# ==================================================================
# 十一、散热与安装辅件（176 - 192）
# ==================================================================
# #176 CPU 散热鳍片阵列（8 片精密鳍片）
finalize_part(176, "CPU_Heatsink", lambda bm: (
    _add_box(bm, XL + 0.009, -0.30, 0.556, 0.004, 0.040, 0.040),
    *[_add_box(bm, XL + 0.016, -0.30 - 0.017 + i * 0.0048, 0.556, 0.014, 0.002, 0.040) for i in range(8)]
), "steel_dark")

# #177 电机驱动器长条铝散热片（照用户实拍 JX100_MB 右侧大铝条 + 散热鳍槽精雕！）
finalize_part(177, "Driver_Heatsink", lambda bm: (
    _add_box(bm, XR - 0.018, -0.156, 0.534, 0.014, 0.016, 0.096, bevel=0.001),
    *[_add_box(bm, XR - 0.024, -0.156 - 0.006 + i * 0.003, 0.534, 0.008, 0.0015, 0.094) for i in range(5)]
), "alu")

# ★ #178 散热风扇 —— 真实圆形风道框 + 中心转毂 + 7 片 30° 倾斜扇叶！
def _build_fan(bm):
    fx, fy, fz = -0.422, 0.62, 0.42
    # 四边镂空框（避开中心圆形）
    for dy, dz, sy, sz in [(0, 0.038, 0.088, 0.012), (0, -0.038, 0.088, 0.012), (0.038, 0, 0.012, 0.066), (-0.038, 0, 0.012, 0.066)]:
        _add_box(bm, fx, fy + dy, fz + dz, 0.020, sy, sz, bevel=0.002)
    # 中心转毂
    _add_cyl(bm, fx, fy, fz, 0.013, 0.016, seg=14, axis="X")
    # 7 片倾斜扇叶
    for i in range(7):
        ang = 2.0 * math.pi * i / 7.0
        by = fy + math.cos(ang) * 0.023
        bz = fz + math.sin(ang) * 0.023
        _add_box(bm, fx, by, bz, 0.004, 0.020, 0.011, rot=(ang, 0.52, 0.0))

finalize_part(178, "Cooling_Fan", _build_fan, "ic")

# #179 散热百叶通风口（多条斜百叶）
finalize_part(179, "Air_Vent", lambda bm: (
    _add_box(bm, 0.431, 0.62, 0.42, 0.005, 0.105, 0.105),
    *[_add_box(bm, 0.435, 0.62, 0.376 + i * 0.014, 0.006, 0.088, 0.005, rot=(0.0, 0.45, 0.0)) for i in range(7)]
), "steel_dark")

box_part(180, "Dust_Filter",      -0.410, 0.62, 0.42, 0.004, 0.084, 0.084, "rubber")
box_part(181, "Thermal_Pad",       XL + 0.007, -0.30, 0.556, 0.002, 0.034, 0.034, "led_blue")
finalize_part(182, "PCB_Standoff", lambda bm: [
    _add_cyl(bm, XL - 0.004, -0.30 + dy, 0.54 + dz, 0.005, 0.014, seg=6, axis="X")
    for dy in (-0.08, 0.08) for dz in (-0.055, 0.055)
], "brass")
finalize_part(183, "Insul_Washer", lambda bm: [
    _add_torus(bm, XL - 0.001, -0.30 + dy, 0.54 + dz, 0.0055, 0.0018, seg_maj=10, seg_min=6, axis="X")
    for dy in (-0.08, 0.08) for dz in (-0.055, 0.055)
], "plastic_w")
finalize_part(184, "Screws", lambda bm: [
    _add_cyl(bm, cx, dy, 0.980, 0.005, 0.008, seg=10, axis="Z")
    for cx in (XL, XR) for dy in (-0.72, -0.30, 0.30, 0.72)
], "chrome")
finalize_part(185, "Nuts", lambda bm: [
    _add_cyl(bm, cx + dx, dy, 0.022, 0.010, 0.008, seg=6, axis="Z")
    for cx in (XL, XR) for dx in (-0.072, 0.072) for dy in (-0.70, 0.70)
], "steel")
finalize_part(186, "Flat_Washers", lambda bm: [
    _add_torus(bm, cx + dx, dy, 0.016, 0.010, 0.002, seg_maj=12, seg_min=6, axis="Z")
    for cx in (XL, XR) for dx in (-0.072, 0.072) for dy in (-0.70, 0.70)
], "alu")
finalize_part(187, "Spring_Washers", lambda bm: [
    _add_torus(bm, cx + dx, dy, 0.019, 0.009, 0.0018, seg_maj=12, seg_min=6, axis="Z")
    for cx in (XL, XR) for dx in (-0.072, 0.072) for dy in (-0.70, 0.70)
], "steel_dark")
finalize_part(188, "Circlips", lambda bm: (
    _add_torus(bm, -0.300, 0.0, 0.74, 0.016, 0.0025, seg_maj=14, seg_min=6, axis="Z"),
    _add_torus(bm,  0.300, 0.0, 0.74, 0.016, 0.0025, seg_maj=14, seg_min=6, axis="Z"),
), "steel_dark")
finalize_part(189, "Dowel_Pins", lambda bm: (
    _add_cyl(bm, XL, -0.10, 0.43, 0.005, 0.026, seg=10, axis="Z"),
    _add_cyl(bm, XR, -0.10, 0.43, 0.005, 0.026, seg=10, axis="Z"),
), "chrome")
finalize_part(190, "Expansion_Bolts", lambda bm: [
    _add_cyl(bm, cx + dx, dy, 0.010, 0.007, 0.056, seg=10, axis="Z")
    for cx in (XL, XR) for dx in (-0.072, 0.072) for dy in (-0.70, 0.70)
], "steel")
finalize_part(191, "Lock_Fasteners", lambda bm: (
    _add_cyl(bm, XL, 0.12, 0.43, 0.010, 0.014, seg=6, axis="Z"),
    _add_cyl(bm, XR, 0.12, 0.43, 0.010, 0.014, seg=6, axis="Z"),
), "brass")
finalize_part(192, "Vibration_Pad", lambda bm: [
    _add_box(bm, cx, dy, 0.002, 0.16, 0.12, 0.006, bevel=0.002)
    for cx in (XL, XR) for dy in (-0.66, 0.66)
], "rubber")

# ------------------------------------------------------------------
# 成对件保留同一个清单编号，拆成独立节点便于按安装方向展开或观察单侧特写。
def split_pair(part_id, axis, labels):
    source = next(obj for obj in scene.objects if obj.name.startswith(f"P{part_id:03d}_"))
    other = source.copy()
    other.data = source.data.copy()
    scene.collection.objects.link(other)
    for obj, sign, label in [(source, -1, labels[0]), (other, 1, labels[1])]:
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        remove = [v for v in bm.verts if v.co[axis] * sign < 0]
        bmesh.ops.delete(bm, geom=remove, context="VERTS")
        assert len(bm.faces) > 0
        bm.to_mesh(obj.data)
        bm.free()
        obj.name = source.name.split("__")[0] + "__" + label

for part_id in (17, 18, 19, 20, 21, 22, 23, 24, 25, 27, 28, 29, 132, 133, 134, 170):
    split_pair(part_id, 0, ("Left", "Right"))
for part_id in (63, 141):
    split_pair(part_id, 1, ("Entrance", "Exit"))

# 硬断言：192 项完整 + 几何边界不穿模
# ------------------------------------------------------------------
missing_ids = [i for i in range(1, 193) if i not in CREATED_IDS]
assert not missing_ids, f"Missing part IDs: {missing_ids}"
bpy.context.view_layer.update()
bad_bounds = []
for obj in scene.objects:
    if obj.type != "MESH":
        continue
    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    xs, ys, zs = [c.x for c in corners], [c.y for c in corners], [c.z for c in corners]
    if min(zs) < -0.04 or max(zs) > 1.48 or min(xs) < -0.52 or max(xs) > 0.52 or min(ys) < -0.90 or max(ys) > 0.90:
        bad_bounds.append((obj.name, round(min(xs),3), round(max(xs),3), round(min(ys),3), round(max(ys),3), round(min(zs),3), round(max(zs),3)))
assert not bad_bounds, f"Out-of-bounds parts detected: {bad_bounds}"
print(f"VERIFIED V3: All 192 numbered parts P001..P192 OK! (objects={len(scene.objects)})")

# 灯光与相机
bpy.ops.object.light_add(type="AREA", location=(2.1, -2.5, 2.5))
l1 = bpy.context.active_object; l1.data.energy = 150; l1.data.size = 2.0; l1.rotation_euler = Euler((0.85, 0.0, 0.68), "XYZ")
bpy.ops.object.light_add(type="AREA", location=(-2.3, 1.9, 1.9))
l2 = bpy.context.active_object; l2.data.energy = 85; l2.data.size = 2.4; l2.rotation_euler = Euler((1.05, 0.0, -2.35), "XYZ")
bpy.ops.object.camera_add(location=(2.20, -4.36, 2.36))
cam = bpy.context.active_object; cam.name = "PreviewCamera"
cam.rotation_euler = (Vector((0.0, 0.0, 0.625)) - cam.location).to_track_quat("-Z", "Y").to_euler()
scene.camera = cam

world = bpy.data.worlds.new("Studio")
scene.world = world
if not world.node_tree:
    world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[0].default_value = (0.90, 0.93, 0.96, 1.0)
    bg.inputs[1].default_value = 0.85

bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
print(f"SAVED BLEND: {BLEND_PATH}")

# 导出未压缩标准 glTF 2.0（注意保留多材质 primitives！）
bpy.ops.object.select_all(action="DESELECT")
for obj in scene.objects:
    if obj.type in ("MESH", "EMPTY"):
        obj.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=GLB_PATH,
    export_format="GLB",
    use_selection=True,
    export_apply=False,
    export_yup=True,
    export_normals=True,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
)
with open(GLB_PATH, "rb") as asset:
    glb_base64 = base64.b64encode(asset.read()).decode("ascii")
with open(os.path.join(JS_DIR, "turnstile_192_glb.js"), "w", encoding="utf-8") as script:
    script.write("// 由 build_turnstile_192.py 生成。开源模型许可见 assets/turnstile_192/oss_models/LICENSES.md。\n")
    script.write(f'window.TURNSTILE_GLB_BASE64 = "{glb_base64}";\n')
print(f"EXPORTED GLB: {GLB_PATH} ({os.path.getsize(GLB_PATH)/1024:.1f} KB)")

try:
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1440
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = PREVIEW_PATH
    bpy.ops.render.render(write_still=True)
    print(f"RENDERED PREVIEW: {PREVIEW_PATH}")
    # 预览单独展示板卡组件。临时隐去前景光幕、其他电路和机壳。
    board_ids = {5, 6, 7, 8, 177}
    prev_h = {}
    for obj in scene.objects:
        if obj.type == "MESH" and int(obj.name[1:4]) not in board_ids:
            prev_h[obj.name] = obj.hide_render
            obj.hide_render = True
    cam.location = Vector((XR-0.31, -0.26, 0.58))
    cam.rotation_euler = (Vector((XR, -0.22, 0.546)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.resolution_x = 800
    scene.render.resolution_y = 560
    scene.render.filepath = DETAIL_BOARD_PREVIEW
    bpy.ops.render.render(write_still=True)
    for n, hv in prev_h.items():
        bpy.data.objects[n].hide_render = hv
    print(f"RENDERED TD CLOSEUP: {DETAIL_BOARD_PREVIEW}")
except Exception as exc:
    print(f"PREVIEW SKIPPED: {exc}")
