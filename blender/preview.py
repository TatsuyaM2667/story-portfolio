"""world.glb を並べて確認用の画像を描く。blender -b --python blender/preview.py -- <出力png>"""
import bpy, sys, math, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "public/models/world.glb"))
obs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
layout = {"Column": (0, 0), "Arch": (5, 0), "Stairs": (13, 4), "Temple": (28, 2), "Altar": (-6, 6), "Monolith": (-6, 3),
          "CanSat": (-4, -4), "Parachute": (-4, -4), "Glass": (-2, -4), "Sun": (-12, 0), "ESP32": (-1, 6)}
for o in obs:
    if o.name.startswith("Frag_"):
        o.location.x += 2.5; o.location.y += -0
    elif o.name in ("DoorL", "DoorR"):
        o.location.x += 28; o.location.y += 2
    elif o.name in layout:
        x, y = layout[o.name]; o.location.x += x; o.location.z += y * 0 ; o.location.y += -y
    if o.name == "Parachute": o.location.z += 2.6
sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.cycles.device = "CPU"
sc.render.resolution_x, sc.render.resolution_y = 1600, 800
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.95, 0.93, 0.88, 1)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (8, -42, 14); cam.rotation_euler = (math.radians(76), 0, math.radians(0)); cam.data.lens = 28
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sun.data.energy = 4; sc.collection.objects.link(sun)
sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(30))
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
print("RENDERED", out)
