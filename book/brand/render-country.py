# بيرندر مشهد هوية الدولة (brand/countries/<code>.webp) بمكتبة Blender. الاستخدام: python render-country.py out.png
# دولة جديدة = دالة مشهد جديدة بنفس الكاميرا والإضاءة.
import bpy, bmesh, math, random, sys
from mathutils import Vector
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 1400, 520; sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (.55, .75, .8, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = .45

def lin(h): return tuple(((c / 255) / 12.92) if c / 255 <= .04045 else (((c / 255) + .055) / 1.055) ** 2.4 for c in bytes.fromhex(h)) + (1,)
def mat(col, rough=.55, glow=0):
    m = bpy.data.materials.new(col); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = .25
    if glow: b.inputs['Emission Color'].default_value = lin(col); b.inputs['Emission Strength'].default_value = glow
    return m
def mesh(name, verts, faces, m, bevel=0, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3
    for p in me.polygons: p.use_smooth = smooth
    return o
def ball(loc, scale, m):
    bpy.ops.mesh.primitive_uv_sphere_add(location=loc, segments=48, ring_count=24); o = bpy.context.object
    o.scale = scale; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def tube(points, radius, m, taper=False):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.bevel_resolution = 6; cu.use_fill_caps = True
    s = cu.splines.new('POLY'); s.points.add(len(points) - 1)
    for i, (p, q) in enumerate(zip(s.points, points)):
        p.co = (*q, 1); p.radius = 1 - .85 * i / (len(points) - 1) if taper else 1
    cu.materials.append(m); sc.collection.objects.link(bpy.data.objects.new('t', cu))

def pyramid(x, y, half, height, turn=math.radians(31)):
    c, sn = math.cos(turn), math.sin(turn)
    def at(dx, dy, z): return (x + dx * c - dy * sn, y + dx * sn + dy * c, z)
    v = [at(-half, -half, 0), at(half, -half, 0), at(half, half, 0), at(-half, half, 0), (x, y, height)]
    mesh('p', v, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], mat('e9b25a', .6), bevel=.04)
    for i in range(1, 9):  # صفوف الحجارة
        k = i / 9; h = half * (1 - k) * 1.006; z = height * k
        tube([at(-h, -h, z), at(h, -h, z), at(h, h, z), at(-h, h, z), at(-h, -h, z)], .012, mat('c98f3f', .7))

def palm(x, y, h, lean):
    trunk = [(x + lean * (i / 10) ** 2, y, h * i / 10) for i in range(11)]
    tube(trunk, .11, mat('8a5a2e', .8))
    top = Vector(trunk[-1])
    for k in range(7):
        a = k * math.tau / 7 + .3; d = Vector((math.cos(a), math.sin(a) * .6, 0))
        tube([tuple(top + d * (1.15 * t) + Vector((0, 0, .55 * math.sin(t * math.pi * .8) - .35 * t * t))) for t in [i / 12 for i in range(13)]], .13, mat('2f9c76', .5), taper=True)
    for dx in (-.12, .12): ball((x + lean + dx, y - .1, h - .16), (.11, .11, .11), mat('d9822b', .5))

# رمال وكثبان
for x, y, sx, sy, sz, col in [(-6.5, 1.5, 6, 3, .75, 'd99c48'), (6.8, 2, 6, 3.2, .9, 'd99c48'), (0, 3.5, 9, 3, .6, 'c98a3c'), (-2.5, -1.6, 7, 2, .34, 'f0bd6a'), (5, -1.8, 6, 2, .3, 'eab462')]:
    ball((x, y, -.06), (sx, sy, sz), mat(col, .85))
pyramid(-1.0, 1.9, 1.85, 3.15); pyramid(2.5, 1.0, 1.25, 2.2); pyramid(4.6, .2, .72, 1.28)
palm(-6.0, -.4, 2.5, .55); palm(-4.9, .1, 1.75, -.3); palm(7.2, -.2, 2.1, -.45)
# النيل وفلوكة
mesh('nile', [(-9, -3.4, .36), (9, -3.4, .36), (9, -2.25, .36), (-9, -2.25, .36)], [(0, 1, 2, 3)], mat('1f8f9e', .12))
for _ in range(16):
    x, y = random.uniform(-8, 8), random.uniform(-3.2, -2.45); tube([(x, y, .375), (x + random.uniform(.2, .6), y, .375)], .014, mat('bfeaf0', .3))
hull = ball((-3.1, -2.8, .42), (.72, .24, .17), mat('7a3f22', .4))
tube([(-3.05, -2.8, .45), (-3.05, -2.8, 2.0)], .025, mat('5a3418', .5))
mesh('sail', [(-3.0, -2.8, 2.0), (-3.0, -2.8, .72), (-2.15, -2.8, .72)], [(0, 1, 2)], mat('fff6e6', .7))
ball((-3.6, 3, 3.2), (.56, .56, .56), mat('ffc65c', .4, glow=.9))

def sun(rot, energy, col):
    d = bpy.data.lights.new('s', 'SUN'); d.energy = energy; d.color = col; d.angle = math.radians(12)
    o = bpy.data.objects.new('s', d); sc.collection.objects.link(o); o.rotation_euler = rot
sun((math.radians(48), math.radians(-42), 0), 3.1, (1, .9, .74)); sun((math.radians(65), math.radians(55), 0), .55, (.55, .8, 1))
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 15.6
o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o
o.rotation_euler = (math.radians(77), 0, 0); o.location = Vector((0, 0, 1.6)) + o.rotation_euler.to_matrix() @ Vector((0, 0, 30))
sc.render.filepath = sys.argv[1]; bpy.ops.render.render(write_still=True)
