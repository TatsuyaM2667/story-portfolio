"""
マントの人物（5 ポーズ）と、寄りの手を作って public/models/figures.glb に書き出す。
実行: blender -b --python blender/build_figures.py
体はスキンモディファイアの骨格から作り、マントは布シミュレーションで体と地面に落として形を焼き付ける。
出力するメッシュ: Fig_<pose>_cloak（マントとフード）, Fig_<pose>_body（体）, Hand_skin, Hand_sleeve
"""
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "models", "figures.glb")
FRAMES = 70

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24


def V(x, y, z):
    return Vector((x, y, z))


# ---------------------------------------------------------------- ポーズ（Blender 座標: Z 上、-Y が正面）
def stand():
    return dict(
        pelvis=V(0, 0, 0.95), chest=V(0, 0, 1.28), neck=V(0, 0, 1.5), head=V(0, 0, 1.63), top=V(0, 0.01, 1.76),
        shL=V(0.19, 0, 1.44), elL=V(0.23, 0.02, 1.16), wrL=V(0.24, 0, 0.9), haL=V(0.24, -0.02, 0.8),
        shR=V(-0.19, 0, 1.44), elR=V(-0.23, 0.02, 1.16), wrR=V(-0.24, 0, 0.9), haR=V(-0.24, -0.02, 0.8),
        hiL=V(0.1, 0, 0.92), knL=V(0.11, -0.02, 0.5), anL=V(0.11, 0.02, 0.08), toL=V(0.11, -0.12, 0.03),
        hiR=V(-0.1, 0, 0.92), knR=V(-0.11, -0.02, 0.5), anR=V(-0.11, 0.02, 0.08), toR=V(-0.11, -0.12, 0.03),
    )


def kneel():
    return dict(
        pelvis=V(0, 0.05, 0.56), chest=V(0, -0.04, 0.88), neck=V(0, -0.1, 1.07), head=V(0, -0.18, 1.16), top=V(0, -0.22, 1.28),
        shL=V(0.19, -0.06, 1.01), elL=V(0.22, -0.2, 0.78), wrL=V(0.16, -0.38, 0.6), haL=V(0.13, -0.44, 0.56),
        shR=V(-0.19, -0.06, 1.01), elR=V(-0.23, -0.06, 0.74), wrR=V(-0.22, -0.12, 0.5), haR=V(-0.21, -0.14, 0.4),
        hiL=V(0.1, 0.03, 0.55), knL=V(0.1, -0.4, 0.52), anL=V(0.1, -0.44, 0.08), toL=V(0.1, -0.56, 0.03),
        hiR=V(-0.1, 0.03, 0.55), knR=V(-0.1, 0.06, 0.07), anR=V(-0.1, 0.46, 0.07), toR=V(-0.1, 0.56, 0.02),
    )


def reach():
    p = stand()
    p.update(
        chest=V(0, -0.03, 1.28), neck=V(0, -0.05, 1.49), head=V(0, -0.09, 1.61), top=V(0, -0.09, 1.74),
        shR=V(-0.19, -0.03, 1.44), elR=V(-0.2, -0.3, 1.4), wrR=V(-0.2, -0.57, 1.38), haR=V(-0.2, -0.68, 1.37),
    )
    return p


POSES = {"stand": (stand, 0.0), "kneel": (kneel, 0.0), "reach": (reach, 0.0), "wind": (stand, 7.0)}

BONES = [
    ("pelvis", "chest"), ("chest", "neck"), ("neck", "head"), ("head", "top"),
    ("chest", "shL"), ("shL", "elL"), ("elL", "wrL"), ("wrL", "haL"),
    ("chest", "shR"), ("shR", "elR"), ("elR", "wrR"), ("wrR", "haR"),
    ("pelvis", "hiL"), ("hiL", "knL"), ("knL", "anL"), ("anL", "toL"),
    ("pelvis", "hiR"), ("hiR", "knR"), ("knR", "anR"), ("anR", "toR"),
]
RADIUS = dict(pelvis=0.15, chest=0.16, neck=0.055, head=0.095, top=0.075,
              shL=0.06, elL=0.045, wrL=0.034, haL=0.042, shR=0.06, elR=0.045, wrR=0.034, haR=0.042,
              hiL=0.085, knL=0.058, anL=0.042, toL=0.036, hiR=0.085, knR=0.058, anR=0.042, toR=0.036)


def bake(ob):
    """モディファイア込みの形を、ただのメッシュに焼き付ける"""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    old = ob.data
    ob.data = me
    bpy.data.meshes.remove(old)
    return ob


def new_obj(name, me):
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def skin_object(name, joints, bones, radius, subsurf=2, keep=False):
    keys = list(joints.keys())
    idx = {k: i for i, k in enumerate(keys)}
    me = bpy.data.meshes.new(name)
    me.from_pydata([joints[k] for k in keys], [(idx[a], idx[b]) for a, b in bones], [])
    ob = new_obj(name, me)
    sk = ob.modifiers.new("skin", "SKIN")
    sk.use_smooth_shade = True
    for k, i in idx.items():
        sv = me.skin_vertices[0].data[i]
        sv.radius = (radius[k], radius[k])
        sv.use_root = i == 0
    ss = ob.modifiers.new("sub", "SUBSURF")
    ss.levels = ss.render_levels = subsurf
    return ob if keep else bake(ob)


def make_body(name, p):
    return skin_object(name, p, BONES, RADIUS)


def make_cloak(name, p, slit_deg):
    """首から地面までの円錐。上の輪を留め、重力で体と地面に落とす"""
    bm = bmesh.new()
    segs, rings = 96, 46
    neck = p["neck"]
    sh_z = (p["shL"].z + p["shR"].z) / 2
    top_z = sh_z + 0.05
    cx, cy = neck.x, (neck.y + p["chest"].y) / 2
    slit = math.radians(slit_deg)
    grid = []
    for r in range(rings):
        f = r / (rings - 1)
        z = top_z + (0.04 - top_z) * f
        rad = 0.13 + 0.2 * min(f / 0.1, 1) + 0.14 * max(f - 0.1, 0) / 0.9
        row = []
        for i in range(segs):
            a = -math.pi / 2 + slit / 2 + (2 * math.pi - slit) * i / (segs - 1)  # -Y（正面）を開ける
            row.append(bm.verts.new((cx + rad * math.cos(a), cy + rad * math.sin(a), z)))
        grid.append(row)
    for r in range(rings - 1):
        for i in range(segs - 1):
            bm.faces.new((grid[r][i], grid[r][i + 1], grid[r + 1][i + 1], grid[r + 1][i]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = new_obj(name, me)
    pin = ob.vertex_groups.new(name="pin")
    pin.add(list(range(segs)), 1.0, "REPLACE")  # 一番上の輪
    cl = ob.modifiers.new("cloth", "CLOTH")
    s = cl.settings
    s.quality = 7
    s.mass = 0.25
    s.tension_stiffness = s.compression_stiffness = 12
    s.shear_stiffness = 6
    s.bending_stiffness = 0.25
    s.air_damping = 1.5
    s.vertex_group_mass = "pin"
    c = cl.collision_settings
    c.distance_min = 0.01
    c.use_self_collision = True
    c.self_distance_min = 0.006
    cl.point_cache.frame_start = 1
    cl.point_cache.frame_end = FRAMES
    return ob


def make_hood(name, p):
    head, neck = p["head"], p["neck"]
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=28, radius=0.15)
    kill = []
    for v in bm.verts:
        x, y, z = v.co
        v.co = Vector((x * 1.0, y * 1.15, z * 1.2))
        if (y < -0.075 and -0.11 < z < 0.12) or z < -0.16:  # 顔の前だけ開ける
            kill.append(v)
        elif y > 0.02 and z > 0.04:  # 後ろ上を尖らせる
            v.co.y += 0.07 * (z / 0.16) * (y / 0.15)
            v.co.z += 0.03 * (y / 0.15)
    bmesh.ops.delete(bm, geom=kill, context="VERTS")
    d = head - neck
    tilt = math.atan2(-d.y, d.z)  # 頭の前傾に合わせる
    bmesh.ops.transform(bm, matrix=Matrix.Translation(head + Vector((0, 0.01, 0.02))) @ Matrix.Rotation(-tilt, 4, "X"), verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = new_obj(name, me)
    so = ob.modifiers.new("solid", "SOLIDIFY")
    so.thickness = 0.014
    ss = ob.modifiers.new("sub", "SUBSURF")
    ss.levels = 1
    return bake(ob)


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = name
    objs[0].data.name = name
    return objs[0]


def smooth(ob):
    for poly in ob.data.polygons:
        poly.use_smooth = True


# ---------------------------------------------------------------- 地面と風
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0))
ground = bpy.context.active_object
ground.name = "ground"
ground.modifiers.new("col", "COLLISION")

finished = []
for i, (pose, (fn, wind)) in enumerate(POSES.items()):
    p = fn()
    body = make_body(f"Fig_{pose}_body", p)
    body.modifiers.new("col", "COLLISION")
    body.collision.thickness_outer = 0.015
    cloak = make_cloak(f"Fig_{pose}_cloak", p, slit_deg=40 if pose == "reach" else 14)
    # 風: 力場は布に効きにくいので、重力を横へ傾けて一定の風に流れる形にする
    scene.gravity = (wind, 0.25 * wind, -9.81) if wind else (0, 0, -9.81)
    for f in range(1, FRAMES + 1):
        scene.frame_set(f)
    bake(cloak)
    so = cloak.modifiers.new("solid", "SOLIDIFY")
    so.thickness = 0.012
    bake(cloak)
    hood = make_hood(f"hood_{pose}", p)
    cloak = join([cloak, hood], f"Fig_{pose}_cloak")
    smooth(cloak)
    body.modifiers.clear()
    # シミュレーションが互いに当たらないよう、できたものは隠しておく（書き出し前に戻す）
    for o in (body, cloak):
        o.hide_viewport = True
        o.hide_render = True
        finished.append(o)
    scene.frame_set(1)
    print("POSE_DONE", pose, len(cloak.data.vertices))

# ---------------------------------------------------------------- 歩きのアニメーション
CYCLE = 24          # 1 周期（2 歩）のフレーム数
WALK_FRAMES = 12    # 書き出すコマ数
LEG = 0.42          # 腿・すねの長さ


def gait(phi):
    """歩行周期の位相 phi（0..2π）での関節位置。その場で足踏みし、前進はサイト側で付ける"""
    legs = {}
    for side, sx, ph in (("L", 0.1, phi), ("R", -0.1, phi + math.pi)):
        a = 0.42 * math.sin(ph)                                   # 腿の前後の振り（+ が前）
        k = 0.08 + 0.95 * max(0.0, math.cos(ph - 0.3)) ** 2       # 振り出す間だけ膝を曲げる
        knee = V(sx, -LEG * math.sin(a), -LEG * math.cos(a))
        ankle = knee + V(0, -LEG * math.sin(a - k), -LEG * math.cos(a - k))
        legs[side] = (sx, knee, ankle, a)
    hip_z = 0.08 - min(legs["L"][2].z, legs["R"][2].z)  # 低い方の足が地面に着くよう骨盤の高さを決める
    pel = V(0, 0, hip_z)
    p = dict(pelvis=pel, chest=pel + V(0, -0.04, 0.34), neck=pel + V(0, -0.06, 0.56), head=pel + V(0, -0.08, 0.69), top=pel + V(0, -0.08, 0.82))
    for side, (sx, knee, ankle, a) in legs.items():
        hi = V(sx, 0, hip_z - 0.03)
        p["hi" + side], p["kn" + side], p["an" + side] = hi, hi + knee, hi + ankle
        p["to" + side] = hi + ankle + V(0, -0.12, -0.05)
        sh = pel + V(sx * 1.9, -0.04, 0.5)
        sw = -0.8 * a                                              # 腕は逆の脚と一緒に振る
        el = sh + V(sx * 0.3, -0.27 * math.sin(sw), -0.27 * math.cos(sw))
        wr = el + V(0, -0.26 * math.sin(sw + 0.3), -0.26 * math.cos(sw + 0.3))
        p["sh" + side], p["el" + side], p["wr" + side] = sh, el, wr
        p["ha" + side] = wr + V(0, -0.1 * math.sin(sw + 0.3), -0.1 * math.cos(sw + 0.3))
    return p


def make_walk():
    p0 = gait(0.0)
    keys = list(p0.keys())
    body = skin_object("walk_body", p0, BONES, RADIUS, keep=True)
    body.modifiers.new("col", "COLLISION")
    body.collision.thickness_outer = 0.015
    cloak = make_cloak("walk_cloak", p0, slit_deg=14)

    def pose_at(frame):
        p = gait(2 * math.pi * ((frame - 1) % CYCLE) / CYCLE)
        for i, k in enumerate(keys):
            body.data.vertices[i].co = p[k]
        body.data.update()
        return p

    bpy.app.handlers.frame_change_pre.append(lambda sc, *_: pose_at(sc.frame_current))
    start = 2 * CYCLE + 1  # 布が落ち着いた 3 周目を書き出す
    take = {start + round(i * CYCLE / WALK_FRAMES): i for i in range(WALK_FRAMES)}
    out = []
    scene.frame_set(1)
    for f in range(1, start + CYCLE):
        scene.frame_set(f)
        if f not in take:
            continue
        i = take[f]
        dg = bpy.context.evaluated_depsgraph_get()
        c = new_obj(f"Walk_{i}_cloak", bpy.data.meshes.new_from_object(cloak.evaluated_get(dg)))
        so = c.modifiers.new("solid", "SOLIDIFY")
        so.thickness = 0.012
        bake(c)
        c = join([c, make_hood(f"hood_w{i}", pose_at(f))], f"Walk_{i}_cloak")
        smooth(c)
        b = new_obj(f"Walk_{i}_body", bpy.data.meshes.new_from_object(body.evaluated_get(dg)))
        for o in (c, b):
            o.hide_viewport = True  # 以後のシミュレーションに当たらないように
        out += [c, b]
    bpy.app.handlers.frame_change_pre.clear()
    # 1 周期で骨盤が進むべき距離（立脚の足が後ろへ動く量 × 2）
    ys = [gait(2 * math.pi * k / 48)["anL"].y for k in range(48)]
    print("WALK_STRIDE", round(2 * (max(ys) - min(ys)), 3))
    bpy.data.objects.remove(cloak)
    bpy.data.objects.remove(body)
    scene.frame_set(1)
    return out


finished += make_walk()
print("WALK_DONE")

bpy.data.objects.remove(ground)
for o in finished:
    o.hide_viewport = False
    o.hide_render = False


# ---------------------------------------------------------------- 寄りの手（つまむ形）と袖
def make_hand():
    j = {"wrist": V(0, 0, 0), "palm": V(0, -0.045, 0.005), "knu": V(0, -0.085, 0.004)}
    bones = [("wrist", "palm"), ("palm", "knu")]
    rad = {"wrist": 0.026, "palm": 0.034, "knu": 0.03}
    fingers = [  # 付け根 x, 曲げ（各関節の下向き角度）, 長さ
        ("i", 0.028, (0.25, 0.5, 0.5), (0.042, 0.026, 0.02)),
        ("m", 0.009, (0.45, 0.9, 0.7), (0.046, 0.029, 0.021)),
        ("r", -0.01, (0.55, 1.0, 0.75), (0.043, 0.027, 0.02)),
        ("p", -0.027, (0.65, 1.05, 0.8), (0.034, 0.021, 0.018)),
    ]
    for n, x, bend, lens in fingers:
        prev = f"{n}0"
        j[prev] = V(x, -0.088, 0.004)
        rad[prev] = 0.0095
        bones.append(("palm", prev))
        ang, pos = 0.0, j[prev].copy()
        for k in range(3):
            ang += bend[k]
            pos = pos + V(0, -math.cos(ang) * lens[k], -math.sin(ang) * lens[k])
            nm = f"{n}{k + 1}"
            j[nm] = pos.copy()
            rad[nm] = 0.0088 - k * 0.0012
            bones.append((prev, nm))
            prev = nm
    # 親指：手のひらの横から前へ、人差し指の先に近づける
    j["t0"], j["t1"], j["t2"], j["t3"] = V(0.03, -0.025, -0.008), V(0.045, -0.05, -0.02), V(0.042, -0.075, -0.03), V(0.034, -0.096, -0.034)
    for k, r in zip(("t0", "t1", "t2", "t3"), (0.014, 0.011, 0.0095, 0.008)):
        rad[k] = r
    bones += [("palm", "t0"), ("t0", "t1"), ("t1", "t2"), ("t2", "t3")]
    j["arm"] = V(0, 0.3, 0.02)
    rad["arm"] = 0.04
    bones.append(("wrist", "arm"))
    return skin_object("Hand_skin", j, bones, rad, subsurf=2)


def make_sleeve():
    bm = bmesh.new()
    segs, rings = 64, 30
    grid = []
    for r in range(rings):
        f = r / (rings - 1)
        y = 0.035 + 0.4 * f
        row = []
        for i in range(segs):
            a = 2 * math.pi * i / segs
            fold = 0.006 * math.sin(a * 6 + 2.0 * f) * (0.5 + f) + 0.003 * math.sin(a * 11)
            rad = 0.05 + 0.03 * f + fold
            row.append(bm.verts.new((rad * math.cos(a), y, 0.015 + rad * math.sin(a) * 0.9 - 0.02 * f * f)))
        grid.append(row)
    for r in range(rings - 1):
        for i in range(segs):
            k = (i + 1) % segs
            bm.faces.new((grid[r][i], grid[r][k], grid[r + 1][k], grid[r + 1][i]))
    me = bpy.data.meshes.new("Hand_sleeve")
    bm.to_mesh(me)
    bm.free()
    ob = new_obj("Hand_sleeve", me)
    so = ob.modifiers.new("solid", "SOLIDIFY")
    so.thickness = 0.008
    ss = ob.modifiers.new("sub", "SUBSURF")
    ss.levels = 1
    bake(ob)
    smooth(ob)
    return ob


make_hand()
make_sleeve()

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_apply=True, export_yup=True,
                          export_materials="NONE", export_normals=True,
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7)
print("EXPORTED", OUT, sorted(o.name for o in scene.objects))
