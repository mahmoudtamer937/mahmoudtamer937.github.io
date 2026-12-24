# بيرندر أيقونات brand/3d بمكتبة Blender (bpy 4.5) و svgelements. الاستخدام: python render-icons.py jobs.json out
# jobs.json: {"اسم": ["محتوى SVG للأيقونة", "#لون القاعدة"]}
import bpy, json, math, os, sys, addon_utils
from mathutils import Vector
import io
from svgelements import SVG, Path, Shape, Move, Close
jobs = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
only = sys.argv[3].split(',') if len(sys.argv) > 3 else None

def lin(h):
    return tuple(((c / 255) / 12.92) if c / 255 <= .04045 else (((c / 255) + .055) / 1.055) ** 2.4 for c in bytes.fromhex(h[1:])) + (1,)

def mat(name, hexcol, rough, coat=.5, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(hexcol); b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Metallic'].default_value = metal
    return m

def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True
    sc.render.resolution_x = sc.render.resolution_y = 192; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (1, 1, 1, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = .42
    def light(loc, energy, size):
        d = bpy.data.lights.new('l', 'AREA'); d.energy = energy; d.size = size
        o = bpy.data.objects.new('l', d); sc.collection.objects.link(o); o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    light((-3, -2, 5), 150, 2.5); light((4, 1, 3), 45, 3); light((0, 4, 2), 70, 2)
    cam = bpy.data.cameras.new('c'); cam.type = 'PERSP'; cam.lens = 110
    o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o
    o.rotation_euler = (math.radians(19), math.radians(11), 0)
    o.location = o.rotation_euler.to_matrix() @ Vector((0, 0, 10.4))
    return sc

def tile(color):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -.24))
    t = bpy.context.object; t.scale = (2.62, 2.62, .46)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    # حواف الأركان كبيرة، وحافة الوش ناعمة
    bm = t.modifiers.new('corner', 'BEVEL'); bm.width = .62; bm.segments = 12; bm.limit_method = 'WEIGHT'
    attr = t.data.attributes.new('bevel_weight_edge', 'FLOAT', 'EDGE')
    for e in t.data.edges:
        a, b = (t.data.vertices[i].co for i in e.vertices)
        attr.data[e.index].value = 1.0 if abs(a.z - b.z) > .1 else 0.0
    soft = t.modifiers.new('soft', 'BEVEL'); soft.width = .11; soft.segments = 5; soft.limit_method = 'ANGLE'; soft.angle_limit = math.radians(50)
    for p in t.data.polygons: p.use_smooth = True
    t.data.materials.append(mat('tile', color, .36, .4))

def strokes(inner):
    """كل خط في الأيقونة كقايمة نقط بإحداثيات SVG (0..24)، ومعاها هل هو مقفول."""
    doc = SVG.parse(io.StringIO('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + inner + '</svg>'), reify=True)
    for el in doc.elements():
        if not isinstance(el, Shape): continue
        for sub in Path(el).as_subpaths():
            line, closed = [], False
            for seg in Path(sub):
                if isinstance(seg, Move): continue
                closed = closed or isinstance(seg, Close)
                for i in range(33):
                    q = seg.point(i / 32)
                    if not line or math.hypot(q.x - line[-1][0], q.y - line[-1][1]) > .06: line.append((q.x, q.y))
            if not line:
                q = Path(sub).point(0); line = [(q.x, q.y)]
            if len(line) > 2 and math.hypot(line[0][0] - line[-1][0], line[0][1] - line[-1][1]) < .12:
                closed = True; line.pop()
            yield line, closed

def icon(inner, glyph):
    size, r, z = 2.05, .098, .17
    m = mat('glyph', glyph, .2, .8)
    def ball(p, radius):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=p, segments=24, ring_count=12)
        bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(m)
    cu = bpy.data.curves.new('g', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 8; cu.use_fill_caps = True; cu.twist_mode = 'Z_UP'
    cu.materials.append(m)
    for line, closed in strokes(inner):
        pts = [((x - 12) / 24 * size, (12 - y) / 24 * size, z) for x, y in line]
        if len(pts) < 2:
            ball(pts[0], r * 1.15); continue
        sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = closed
        for p, q in zip(sp.points, pts): p.co = (*q, 1)
        if not closed: ball(pts[0], r); ball(pts[-1], r)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new('g', cu))

for name, (inner, color) in jobs.items():
    if only and name not in only: continue
    sc = scene(); tile(color); icon(inner, '#fffaf0')
    sc.render.filepath = os.path.join(out, name + '.png'); bpy.ops.render.render(write_still=True)
    print('done', name, flush=True)
