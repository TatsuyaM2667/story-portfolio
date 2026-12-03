"""figures.glb を横に並べて確認用に描く。blender -b --python blender/preview_figures.py -- <出力png>"""
import bpy, sys, math, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "public/models/figures.glb"))
order = ["stand", "walk", "kneel", "reach", "wind"]
yel = bpy.data.materials.new("y"); yel.diffuse_color = (0.75, 0.5, 0.1, 1)
ink = bpy.data.materials.new("k"); ink.diffuse_color = (0.08, 0.08, 0.08, 1)
for o in bpy.context.scene.objects:
    if o.type != "MESH": continue
    if o.name.startswith("Fig_"):
        k = order.index(o.name.split("_")[1]); o.location.x += (k - 2) * 1.3
    else:
        o.location.x += 3.6; o.location.z += 1.2; o.scale = (4, 4, 4)
    o.data.materials.append(yel if ("cloak" in o.name or "sleeve" in o.name) else ink)
sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "MATERIAL"
sc.display.shading.show_cavity = True; sc.display.shading.show_shadows = True
sc.render.resolution_x, sc.render.resolution_y = 1800, 700
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (1.0, -9.5, 1.6); cam.rotation_euler = (math.radians(86), 0, math.radians(4)); cam.data.lens = 50
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
print("RENDERED")
