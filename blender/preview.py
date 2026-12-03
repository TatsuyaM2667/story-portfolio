"""world.glb を並べて確認用の画像を描く。blender -b --python blender/preview.py -- <出力png>"""
import bpy, sys, math, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "public/models/world.glb"))
x = {"Core": -6, "Ring": -6, "Arcs": -6, "Chip": -2.6, "CRT": 0, "CRT_Screen": 0, "Window": 2.8, "Cursor": 4.6, "CanSat": 6, "Parachute": 6, "ESP32": 8}
for o in bpy.context.scene.objects:
    if o.type != "MESH": continue
    o.location.x += x.get(o.name, 0)
    if o.name == "Arcs": o.scale = (1.4, 1.4, 1.4)
    if o.name == "Ring": o.scale = (1.2, 1.2, 1.2)
    if o.name in ("Window", "Cursor", "Chip"): o.location.z += 1
    if o.name == "Parachute": o.location.z += 2.4
sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"; sc.display.shading.show_cavity = True; sc.display.shading.show_shadows = True
sc.render.resolution_x, sc.render.resolution_y = 1800, 600
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (1, -18, 3); cam.rotation_euler = (math.radians(84), 0, 0); cam.data.lens = 38
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
