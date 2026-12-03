"""
サイトで使うデジタルな小道具の 3D モデルを作って public/models/world.glb に書き出す。
実行: blender -b --python blender/build_assets.py
オブジェクト名がそのままサイト側の参照名になる（Core, Ring, Chip, CRT, Window, Cursor, CanSat, ESP32 ...）。
"""
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "models", "world.glb")
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def link(name, bm, smooth_angle=35, bevel=0.0):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    if bevel > 0:
        m = ob.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = 2
        m.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier="bevel")
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth_angle))
    ob.select_set(False)
    return ob


def lathe(bm, profile, segs=64, offset=(0, 0, 0), radial=None):
    """profile = [(r, z), ...] 下から上。radial(theta, z) で半径に掛ける係数"""
    rings = []
    for (r, z) in profile:
        ring = []
        for i in range(segs):
            t = 2 * math.pi * i / segs
            rr = r * (radial(t, z) if radial else 1.0)
            ring.append(bm.verts.new((offset[0] + rr * math.cos(t), offset[1] + rr * math.sin(t), offset[2] + z)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((a[i], a[j], b[j], b[i]))
    # 上下のふた
    if profile[0][0] > 0:
        bm.faces.new(list(reversed(rings[0])))
    if profile[-1][0] > 0:
        bm.faces.new(rings[-1])
    return rings


def box(bm, cx, cy, cz, sx, sy, sz):
    r = bmesh.ops.create_cube(bm, size=1.0)
    for v in r["verts"]:
        v.co = Vector((cx + v.co.x * sx, cy + v.co.y * sy, cz + v.co.z * sz))
    return r["verts"]



# ---------------------------------------------------------------- コア（パネルの溝と凹凸のある球）
def make_core():
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    faces = [f for f in bm.faces if random.random() < 0.55]
    r = bmesh.ops.inset_individual(bm, faces=faces, thickness=0.018, depth=0.0)
    for f in faces:  # パネルを出したり沈めたりする
        d = random.choice((-0.035, 0.025, 0.05))
        for v in f.verts:
            v.co += v.co.normalized() * d
    link("Core", bm, smooth_angle=20)


# ---------------------------------------------------------------- 軌道の輪（目盛りつき）と、切れ目のある輪
def make_rings():
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=192, radius1=1.0, radius2=1.0, depth=0.035)
    for i in range(96):
        a = 2 * math.pi * i / 96
        long = i % 8 == 0
        r = bmesh.ops.create_cube(bm, size=1.0)
        L = 0.09 if long else 0.04
        for v in r["verts"]:
            v.co = Vector((v.co.x * L, v.co.y * 0.008, v.co.z * 0.03))
            v.co.x += 1.0 + L / 2
            v.co.rotate(Matrix.Rotation(a, 3, "Z"))
    link("Ring", bm, smooth_angle=10)
    bm = bmesh.new()
    for k in range(5):  # 弧を 5 本
        a0, a1 = k * 2 * math.pi / 5, k * 2 * math.pi / 5 + 0.9
        segs = 40
        prev = None
        for i in range(segs + 1):
            a = a0 + (a1 - a0) * i / segs
            q = [bm.verts.new(((1.0 + dr) * math.cos(a), (1.0 + dr) * math.sin(a), dz)) for dr, dz in ((0, -0.02), (0.06, -0.02), (0.06, 0.02), (0, 0.02))]
            if prev:
                for j in range(4):
                    bm.faces.new((prev[j], prev[(j + 1) % 4], q[(j + 1) % 4], q[j]))
            else:
                bm.faces.new(q[::-1])
            prev = q
        bm.faces.new(prev)
    link("Arcs", bm, smooth_angle=30)


# ---------------------------------------------------------------- チップ（QFN パッケージ）
def make_chip():
    bm = bmesh.new()
    box(bm, 0, 0, 0.09, 1.0, 1.0, 0.18)
    for side in range(4):
        for i in range(12):
            t = -0.41 + i * 0.075
            x, y = (t, 0.53) if side == 0 else (t, -0.53) if side == 1 else (0.53, t) if side == 2 else (-0.53, t)
            sx, sy = (0.035, 0.08) if side < 2 else (0.08, 0.035)
            box(bm, x, y, 0.02, sx, sy, 0.04)
    lathe(bm, [(0.0, 0.181), (0.05, 0.181), (0.05, 0.19), (0.0, 0.19)], segs=24, offset=(-0.36, 0.36, 0))  # 1 番ピンの印
    link("Chip", bm, bevel=0.006)


# ---------------------------------------------------------------- CRT モニター（画面は別オブジェクト CRT_Screen）
def make_crt():
    bm = bmesh.new()
    box(bm, 0, 0, 1.05, 1.6, 1.3, 1.25)                 # 筐体
    box(bm, 0, 0.55, 1.05, 1.1, 0.9, 0.95)              # 後ろのふくらみ
    box(bm, 0, -0.05, 0.22, 0.9, 0.8, 0.12)              # 台
    box(bm, 0, -0.05, 0.36, 0.5, 0.5, 0.18)
    for i in range(6):                                   # 通気スリット
        box(bm, 0.55, 0.1 + i * 0.07, 1.62, 0.3, 0.03, 0.02)
    link("CRT", bm, bevel=0.05)
    bm = bmesh.new()
    # 画面: わずかに膨らんだ面（前 = -Y）
    nx, nz = 24, 18
    W, Hh = 1.22, 0.92
    grid = []
    for j in range(nz + 1):
        row = []
        for i in range(nx + 1):
            u, v = i / nx - 0.5, j / nz - 0.5
            bulge = 0.06 * (1 - (2 * u) ** 2) * (1 - (2 * v) ** 2)
            row.append(bm.verts.new((u * W, -0.66 - bulge, 1.08 + v * Hh)))
        grid.append(row)
    for j in range(nz):
        for i in range(nx):
            bm.faces.new((grid[j][i], grid[j + 1][i], grid[j + 1][i + 1], grid[j][i + 1]))
    me = bpy.data.meshes.new("CRT_Screen")
    bm.to_mesh(me)
    bm.free()
    uv = me.uv_layers.new(name="UVMap")
    for loop in me.loops:
        co = me.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = (co.x / W + 0.5, (co.z - 1.08) / Hh + 0.5)
    ob = bpy.data.objects.new("CRT_Screen", me)
    scene.collection.objects.link(ob)


# ---------------------------------------------------------------- ウィンドウ枠（タイトルバーとボタン）
def make_window():
    bm = bmesh.new()
    W, H, t = 1.6, 1.0, 0.03
    box(bm, 0, 0, H / 2 + 0.06, W, t, 0.12)            # タイトルバー
    box(bm, 0, 0, -H / 2, W, t, 0.03)                  # 下
    box(bm, -W / 2, 0, 0.03, 0.03, t, H + 0.06)        # 左
    box(bm, W / 2, 0, 0.03, 0.03, t, H + 0.06)         # 右
    for k in range(3):  # 閉じる・最小化・最大化
        box(bm, -W / 2 + 0.1 + k * 0.08, -t, H / 2 + 0.06, 0.05, 0.012, 0.05)
    link("Window", bm, bevel=0.004)


def make_cursor():
    bm = bmesh.new()
    pts = [(0, 0), (0, -1.0), (0.24, -0.76), (0.42, -1.15), (0.56, -1.09), (0.38, -0.7), (0.72, -0.7)]
    f = [bm.verts.new((x, -0.06, y)) for x, y in pts]
    b = [bm.verts.new((x, 0.06, y)) for x, y in pts]
    bm.faces.new(f)
    bm.faces.new(b[::-1])
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((f[i], b[i], b[j], f[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    link("Cursor", bm, bevel=0.02)


# ---------------------------------------------------------------- CanSat・パラシュート・グラス
def make_cansat():
    bm = bmesh.new()
    prof = [(0.0, 0.0), (0.28, 0.0), (0.3, 0.03), (0.3, 0.08), (0.285, 0.1), (0.3, 0.12)]
    for k in range(6):  # 缶のくびれの筋
        z = 0.14 + k * 0.12
        prof += [(0.3, z), (0.292, z + 0.03), (0.3, z + 0.06)]
    prof += [(0.3, 0.86), (0.27, 0.9), (0.2, 0.92), (0.0, 0.92)]
    lathe(bm, prof, segs=72)
    box(bm, 0.12, 0, 1.1, 0.02, 0.02, 0.36)  # アンテナ
    link("CanSat", bm, smooth_angle=50)

    bm = bmesh.new()  # パラシュート（ひだのある傘）
    segs, rings = 96, 12
    vs = []
    for r in range(rings + 1):
        phi = (math.pi / 2) * r / rings
        row = []
        for i in range(segs):
            t = 2 * math.pi * i / segs
            rad = math.sin(phi) * (1.0 + (0.06 * math.cos(12 * t) if r == rings else 0.03 * math.cos(12 * t) * math.sin(phi)))
            z = math.cos(phi) * 0.75
            row.append(bm.verts.new((rad * math.cos(t), rad * math.sin(t), z)))
        vs.append(row)
    for a, b in zip(vs, vs[1:]):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((a[i], a[j], b[j], b[i]))
    for i in range(0, segs, 8):  # 吊りひも
        t = 2 * math.pi * i / segs
        p0 = Vector((math.cos(t), math.sin(t), 0))
        p1 = Vector((0, 0, -1.6))
        d = (p1 - p0)
        mid = (p0 + p1) / 2
        r = bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=0.008, radius2=0.008, depth=d.length)
        rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation(mid) @ rot, verts=r["verts"])
    link("Parachute", bm, smooth_angle=60)




def make_esp32():
    bm = bmesh.new()
    box(bm, 0, 0, 0.03, 1.0, 2.2, 0.06)          # 基板
    box(bm, 0, 0.55, 0.1, 0.72, 0.9, 0.1)        # シールド缶
    box(bm, 0, 1.0, 0.07, 0.72, 0.18, 0.02)      # アンテナ部
    for i in range(15):                          # ピン
        for sx in (-1, 1):
            box(bm, sx * 0.44, -0.95 + i * 0.13, -0.12, 0.05, 0.05, 0.24)
    box(bm, 0, -0.95, 0.08, 0.3, 0.2, 0.1)       # USB
    link("ESP32", bm, bevel=0.006)


make_core()
make_rings()
make_chip()
make_crt()
make_window()
make_cursor()
make_cansat()
make_esp32()

# 並びを見やすく（サイト側では原点基準で置き直す）
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format="GLB", export_apply=True, export_yup=True,
    export_materials="NONE", export_normals=True, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
)
print("EXPORTED", OUT, [o.name for o in scene.objects])
