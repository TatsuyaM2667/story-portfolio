"""
サイトで使う 3D モデルを作って public/models/world.glb に書き出す。
実行: blender -b --python blender/build_assets.py
オブジェクト名がそのままサイト側の参照名になる（Column, Arch, Stairs, Temple, DoorL, ...）。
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


# ---------------------------------------------------------------- 円柱（ドーリア式、20 本の溝とエンタシス）
H = 6.0
FLUTES = 20


def shaft_radius(z):
    h = z / H
    return 0.42 - 0.07 * h + 0.018 * math.sin(math.pi * h)


def flute(t, z):
    return 1.0 - 0.045 * (0.5 + 0.5 * math.cos(FLUTES * t)) ** 2


def column_base_capital(bm):
    lathe(bm, [(0.62, 0.0), (0.62, 0.16), (0.56, 0.2), (0.53, 0.26), (0.5, 0.32), (0.46, 0.36)], segs=64)
    lathe(bm, [(0.36, H - 0.32), (0.4, H - 0.26), (0.5, H - 0.16), (0.56, H - 0.1), (0.56, H - 0.06)], segs=64)
    box(bm, 0, 0, H + 0.06, 1.22, 1.22, 0.2)


def make_column():
    bm = bmesh.new()
    column_base_capital(bm)
    lathe(bm, [(shaft_radius(z), 0.34 + z * (H - 0.68) / H) for z in [H * i / 28 for i in range(29)]], segs=160, radial=flute)
    return link("Column", bm, bevel=0.01)


def make_broken_column(pieces=6):
    """崩れる柱。高さ方向にギザギザの断面で分割した破片（Frag_0..）を返す"""
    cuts = [0.34] + sorted(random.uniform(0.9, H - 0.6) for _ in range(pieces - 1)) + [H - 0.34]
    segs = 96
    jag = [[(random.uniform(-0.22, 0.22) if 0 < k < pieces else 0) for _ in range(segs)] for k in range(pieces + 1)]
    # 断面のギザギザをなめらかにする
    for k in range(pieces + 1):
        row = jag[k]
        jag[k] = [(row[i - 1] + 2 * row[i] + row[(i + 1) % segs]) / 4 for i in range(segs)]
    for k in range(pieces):
        bm = bmesh.new()
        z0, z1 = cuts[k], cuts[k + 1]
        rings = []
        for s in range(9):
            f = s / 8
            ring = []
            for i in range(segs):
                t = 2 * math.pi * i / segs
                zb = z0 + jag[k][i]
                zt = z1 + jag[k + 1][i]
                z = zb + (zt - zb) * f
                r = shaft_radius(z) * flute(t, z)
                ring.append(bm.verts.new((r * math.cos(t), r * math.sin(t), z)))
            rings.append(ring)
        for a, b in zip(rings, rings[1:]):
            for i in range(segs):
                j = (i + 1) % segs
                bm.faces.new((a[i], a[j], b[j], b[i]))
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
        if k == 0:
            lathe(bm, [(0.62, 0.0), (0.62, 0.16), (0.56, 0.2), (0.5, 0.3), (0.46, 0.36)], segs=64)
        if k == pieces - 1:
            lathe(bm, [(0.36, H - 0.32), (0.5, H - 0.16), (0.56, H - 0.06)], segs=64)
            box(bm, 0, 0, H + 0.06, 1.22, 1.22, 0.2)
        ob = link(f"Frag_{k}", bm, smooth_angle=30)
        # 原点を破片の中心に（崩れるときの回転軸）
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
        ob.select_set(False)


# ---------------------------------------------------------------- アーチ（迫石を並べる）
def make_arch():
    bm = bmesh.new()
    span, rise_at, thick = 3.2, 3.6, 1.0
    R0, R1 = span / 2, span / 2 + 0.6
    # 柱脚
    for sx in (-1, 1):
        box(bm, sx * (R0 + 0.3), 0, rise_at / 2, 0.6, thick, rise_at)
        box(bm, sx * (R0 + 0.3), 0, rise_at + 0.08, 0.8, thick + 0.15, 0.16)
    # 迫石 15 個
    n = 15
    for i in range(n):
        a0 = math.pi * i / n
        a1 = math.pi * (i + 1) / n
        gap = 0.012
        a0 += gap
        a1 -= gap
        pts = []
        for (r, a) in ((R0, a0), (R1, a0), (R1, a1), (R0, a1)):
            pts.append((r * math.cos(a), r * math.sin(a) + rise_at + 0.16))
        vf = [bm.verts.new((x, -thick / 2, z)) for (x, z) in pts]
        vb = [bm.verts.new((x, thick / 2, z)) for (x, z) in pts]
        bm.faces.new(vf[::-1])
        bm.faces.new(vb)
        for k in range(4):
            j = (k + 1) % 4
            bm.faces.new((vf[k], vf[j], vb[j], vb[k]))
    # 上の壁と梁
    top = rise_at + 0.16 + R1
    box(bm, 0, 0, top + 0.35, span + 1.8, thick + 0.1, 0.7)
    box(bm, 0, 0, top + 0.8, span + 2.1, thick + 0.3, 0.22)
    return link("Arch", bm, bevel=0.015)


# ---------------------------------------------------------------- 大階段
def make_stairs(steps=14, width=6.0, rise=0.32, depth=0.7):
    bm = bmesh.new()
    for i in range(steps):
        box(bm, 0, -(i * depth + depth / 2), rise * (i + 1) / 2, width, depth, rise * (i + 1))
    # 両側の袖壁
    L = steps * depth
    for sx in (-1, 1):
        verts = []
        for (y, z) in ((0, 0), (-L, 0), (-L, rise * steps + 0.5), (0, 0.5)):
            verts.append((sx * (width / 2 + 0.35), y, z))
        f = [bm.verts.new((x - 0.35 * sx * 0 , y, z)) for (x, y, z) in verts]
        b = [bm.verts.new((x + 0.7 * sx, y, z)) for (x, y, z) in verts]
        bm.faces.new(f)
        bm.faces.new(b[::-1])
        for k in range(4):
            j = (k + 1) % 4
            bm.faces.new((f[k], b[k], b[j], f[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return link("Stairs", bm, bevel=0.01)


# ---------------------------------------------------------------- 神殿（柱はサイト側で Column を並べる）
def make_temple():
    bm = bmesh.new()
    W, D = 14.0, 9.0
    for i in range(3):  # 基壇の 3 段
        box(bm, 0, 0, 0.2 + i * 0.4, W + 2.4 - i * 0.8, D + 2.4 - i * 0.8, 0.4)
    base = 1.2
    top = base + H + 0.16
    box(bm, 0, 0, top + 0.35, W + 0.6, D + 0.6, 0.7)   # アーキトレーブ
    box(bm, 0, 0, top + 0.85, W + 0.9, D + 0.9, 0.3)   # コーニス
    # 破風（三角）
    y0, y1 = D / 2 + 0.45, -D / 2 - 0.45
    peak = top + 1.0 + 2.2
    tri = [(-W / 2 - 0.45, top + 1.0), (W / 2 + 0.45, top + 1.0), (0, peak)]
    f = [bm.verts.new((x, y0, z)) for (x, z) in tri]
    b = [bm.verts.new((x, y1, z)) for (x, z) in tri]
    bm.faces.new(f)
    bm.faces.new(b[::-1])
    for k in range(3):
        j = (k + 1) % 3
        bm.faces.new((f[k], b[k], b[j], f[j]))
    # 奥の壁と扉枠（扉の穴は 3.2 x 5.2）
    wall_y = -D / 2 + 1.2
    dw, dh = 3.2, 5.2
    box(bm, -(dw / 2 + (W / 2 - dw / 2) / 2), wall_y, base + H / 2, W / 2 - dw / 2, 0.6, H)
    box(bm, (dw / 2 + (W / 2 - dw / 2) / 2), wall_y, base + H / 2, W / 2 - dw / 2, 0.6, H)
    box(bm, 0, wall_y, base + dh + (H - dh) / 2, dw, 0.6, H - dh)
    for sx in (-1, 1):
        box(bm, sx * (dw / 2 + 0.15), wall_y + 0.35, base + dh / 2, 0.3, 0.3, dh)
    box(bm, 0, wall_y + 0.35, base + dh + 0.2, dw + 0.9, 0.3, 0.4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    link("Temple", bm, bevel=0.012)
    # 扉 2 枚（原点は蝶番の位置）
    for name, sx in (("DoorL", -1), ("DoorR", 1)):
        bm = bmesh.new()
        box(bm, -sx * dw / 4, 0, dh / 2, dw / 2 - 0.03, 0.16, dh)
        for k in range(3):  # 鏡板
            box(bm, -sx * dw / 4, 0.09, 0.9 + k * 1.6, dw / 2 - 0.5, 0.05, 1.2)
        ob = link(name, bm, bevel=0.008)
        ob.location = (sx * dw / 2, wall_y + 0.1, base)


# ---------------------------------------------------------------- 祭壇と碑
def make_altar():
    bm = bmesh.new()
    box(bm, 0, 0, 0.15, 3.6, 1.6, 0.3)
    box(bm, 0, 0, 0.75, 3.0, 1.2, 0.9)
    box(bm, 0, 0, 1.28, 3.4, 1.5, 0.16)
    link("Altar", bm, bevel=0.02)
    bm = bmesh.new()
    box(bm, 0, 0, 1.6, 0.9, 0.35, 3.2)
    box(bm, 0, 0, 0.1, 1.2, 0.6, 0.2)
    link("Monolith", bm, bevel=0.05)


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

    bm = bmesh.new()
    lathe(bm, [(0.0, 0.0), (0.34, 0.0), (0.36, 0.06), (0.4, 1.0), (0.38, 1.0), (0.34, 0.1), (0.0, 0.1)], segs=72)
    link("Glass", bm, smooth_angle=50)


# ---------------------------------------------------------------- 太陽（同心円の溝を刻んだ円盤）
def make_sun():
    bm = bmesh.new()
    prof = [(0.0, 0.25)]
    n = 60
    for k in range(1, n + 1):
        r = 5.0 * k / n
        prof.append((r, 0.25 + 0.045 * math.sin(k * 1.7) * math.sin(math.pi * k / n)))
    prof.append((5.0, 0.0))
    prof.append((0.0, 0.0))
    rings = []
    segs = 128
    for (r, z) in prof:
        ring = [bm.verts.new((r * math.cos(2 * math.pi * i / segs), r * math.sin(2 * math.pi * i / segs), z)) for i in range(segs)]
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = link("Sun", bm, smooth_angle=20)
    ob.rotation_euler = (math.pi / 2, 0, 0)  # 正面（-Y 方向）を向く円盤


# ---------------------------------------------------------------- ESP32 基板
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


make_column()
make_broken_column()
make_arch()
make_stairs()
make_temple()
make_altar()
make_cansat()
make_sun()
make_esp32()

# 並びを見やすく（サイト側では原点基準で置き直す）
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format="GLB", export_apply=True, export_yup=True,
    export_materials="NONE", export_normals=True, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
)
print("EXPORTED", OUT, [o.name for o in scene.objects])
