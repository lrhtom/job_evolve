"""Blender 5.2 后台执行 --background --factory-startup --python build_photo_parts.py。
保留每种外形的一套几何；各照片中可见的多块同形板由查看器分别实例化。
"""
import base64
import os
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parent
DEST = Path(os.environ.get("TURNSTILE_OUTPUT", ROOT))
sys.path.insert(0, str(ROOT))
import photo_boards as boards
import photo_panels as panels

LAYOUT = [
    ("Out", boards.io_board, -270, 208),
    ("Trim", lambda: boards.io_board(True), -105, 208),
    ("Inputs", boards.inputs, 60, 208),
    ("Digit", boards.digit, 225, 208),
    ("Shield", boards.shielded, -270, 0),
    ("WG", boards.converter, -100, 0),
    ("Panel", panels.panel, 80, 0),
    ("Plate", panels.plate, 255, 0),
    ("Supply", panels.supply, -268, -222),
    ("Breaker", panels.breaker, -156, -222),
    ("Rail", panels.rail, -51, -222),
    ("Drive", panels.driver, 110, -222),
    ("Duct", panels.duct, 255, -222),
]


def main():
    DEST.mkdir(exist_ok=True, parents=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    for code, build, x, y in LAYOUT:
        module = build()
        module.export(code, x, y)
        print(code, sum(len(layer.faces) for layer in vars(module).values()), flush=True)
    for obj in bpy.context.scene.objects:
        assert obj.type == "MESH" and len(obj.data.polygons)
        assert not obj.data.validate(), obj.name
    bpy.context.scene.unit_settings.length_unit = "MILLIMETERS"
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.region_3d.view_rotation = (0.70710678, 0.70710678, 0, 0)
            space.region_3d.view_distance = .86
            space.region_3d.view_perspective = "ORTHO"
            space.shading.color_type = "MATERIAL"
            space.overlay.show_floor = False
    bpy.ops.wm.save_as_mainfile(filepath=str(DEST/"photo_parts.blend"))
    path = DEST/"photo_parts.glb"
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", export_yup=True,
                              export_normals=True, export_materials="EXPORT",
                              export_cameras=False, export_lights=False)
    # 本地查看器按需加载，直接双击 HTML 也可用。
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    (DEST/"photo_parts_glb.js").write_text('window.PHOTO_PARTS_GLB="' + encoded + '";\n', encoding="ascii")
    print("EXPORTED",path,path.stat().st_size)


if __name__ == "__main__":
    main()

