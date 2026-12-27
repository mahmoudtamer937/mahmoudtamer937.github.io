# مشهد مصر الواقعي: طبقات منفصلة (خلفية / فلوكة / نخلتين) عشان تتحرك في المتصفح.
# الاستخدام: python render-country.py <outdir> [samples] [width] [--only=boat]
# بيطلع PNG لكل طبقة؛ بعدها تتقص وتتحفظ webp في brand/countries/<code>/ وتتسجل مقاساتها في js/scene.js
import bpy, math, random, sys
from mathutils import Vector, noise
random.seed(11)
LAND = '--land' in sys.argv
OUT = sys.argv[1]; SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 96; W = int(sys.argv[3]) if len(sys.argv) > 3 else 1600
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = W, W // 2
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = -.18

def lin(h): return tuple(((c / 255) / 12.92) if c / 255 <= .04045 else (((c / 255) + .055) / 1.055) ** 2.4 for c in bytes.fromhex(h)) + (1,)

class N:  # بناء شجرة خامات باختصار
    def __init__(self, tree): self.t = tree; tree.nodes.clear()
    def node(self, kind, **inputs):
        n = self.t.nodes.new(kind)
        for k, v in inputs.items(): self.set(n.inputs[k.replace('_', ' ')], v)
        return n
    def set(self, socket, v):
        if isinstance(v, bpy.types.NodeSocket): self.t.links.new(v, socket)
        else: socket.default_value = v
    def math(self, op, a, b=None, clamp=False):
        n = self.t.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp; self.set(n.inputs[0], a)
        if b is not None: self.set(n.inputs[1], b)
        return n.outputs[0]
    def mix(self, a, b, f):
        n = self.t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'
        self.set(n.inputs[0], f); self.set(n.inputs[6], a); self.set(n.inputs[7], b); return n.outputs[2]
    def ramp(self, f, stops):
        n = self.t.nodes.new('ShaderNodeValToRGB'); e = n.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for el, (p, c) in zip(e, stops): el.position = p; el.color = lin(c)
        self.set(n.inputs[0], f); return n.outputs[0]

HAZE = 'e2c3a6'
def mat(name, c1, c2, scale=1.0, rough=.85, bump=.3, haze=True, bscale=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = N(m.node_tree)
    pos = n.node('ShaderNodeNewGeometry').outputs['Position']
    noi = n.node('ShaderNodeTexNoise', Vector=pos, Scale=scale, Detail=8.0)
    col = n.ramp(noi.outputs['Fac'], [(.35, c1), (.65, c2)])
    fine = n.node('ShaderNodeTexNoise', Vector=pos, Scale=bscale or scale * 9, Detail=6.0)
    bp = n.node('ShaderNodeBump', Height=fine.outputs['Fac'], Strength=bump, Distance=.25)
    if name.startswith('stone') or name in ('sand', 'rock'):
        big = n.node('ShaderNodeTexNoise', Vector=pos, Scale=.045 if name != 'rock' else .2, Detail=7.0, Roughness=.65)
        col = n.mix(col, lin('7d6450'), n.math('MULTIPLY', n.math('SUBTRACT', big.outputs['Fac'], .47), 2.6, clamp=True))
    b = n.node('ShaderNodeBsdfPrincipled', Base_Color=col, Roughness=rough, Normal=bp.outputs['Normal'])
    shader = b.outputs[0]
    if haze:  # ضباب المسافة
        d = n.node('ShaderNodeCameraData').outputs['View Distance']
        f = n.math('MULTIPLY', n.math('SUBTRACT', d, 150.0, clamp=False), 1 / 620, clamp=True)
        em = n.node('ShaderNodeEmission', Color=lin(HAZE), Strength=1.0)
        mx = n.node('ShaderNodeMixShader', Fac=f); n.t.links.new(shader, mx.inputs[1]); n.t.links.new(em.outputs[0], mx.inputs[2]); shader = mx.outputs[0]
    n.node('ShaderNodeOutputMaterial', Surface=shader)
    return m

# ---------- السما: تدرج غروب + سحب + قرص الشمس ----------
SUN_DIR = Vector((-.37, 1.0, .17)).normalized()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; n = N(w.node_tree)
v = n.node('ShaderNodeTexCoord').outputs['Generated']
z = n.node('ShaderNodeSeparateXYZ', Vector=v).outputs['Z']
sky = n.ramp(z, [(0.0, 'e6b88e'), (.05, 'f0c597'), (.13, 'd2bab2'), (.26, '8aa6c2'), (.55, '41688f')])
mp = n.node('ShaderNodeMapping', Vector=v, Scale=(1.2, 1.2, 11.0))
cl = n.node('ShaderNodeTexNoise', Vector=mp.outputs[0], Scale=1.6, Detail=9.0, Roughness=.62)
clf = n.math('MULTIPLY', n.math('SUBTRACT', cl.outputs['Fac'], .5), 4.0, clamp=True)
clf = n.math('MULTIPLY', clf, n.math('MULTIPLY', z, 14.0, clamp=True))
sky = n.mix(sky, n.ramp(z, [(0.05, 'ffd9a8'), (.3, 'f3cdbd')]), n.math('MULTIPLY', clf, .55))
dot = n.t.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; n.set(dot.inputs[0], v); dot.inputs[1].default_value = SUN_DIR
d = dot.outputs['Value']
glow = n.math('POWER', d, 40.0); disc = n.math('GREATER_THAN', d, math.cos(math.radians(.95)))
sky = n.mix(sky, lin('ffdca0'), n.math('MULTIPLY', glow, .7, clamp=True))
sky = n.mix(sky, lin('fff6da'), disc)
bg = n.node('ShaderNodeBackground', Color=sky, Strength=1.25)
n.node('ShaderNodeOutputWorld', Surface=bg.outputs[0])

# ---------- أدوات الأشكال ----------
groups = {}
def obj(name, verts, faces, m, group='base', smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update(); me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); groups.setdefault(group, []).append(o); return o

def tube(pts, radii, m, group='base', sides=8):
    verts, faces = [], []
    for i, (p, r) in enumerate(zip(pts, radii)):
        p = Vector(p); t = Vector(pts[min(i + 1, len(pts) - 1)]) - Vector(pts[max(i - 1, 0)]); t.normalize()
        a = t.orthogonal().normalized(); b = t.cross(a)
        verts += [tuple(p + (a * math.cos(k * math.tau / sides) + b * math.sin(k * math.tau / sides)) * r) for k in range(sides)]
        if i:
            o0 = (i - 1) * sides; o1 = i * sides
            faces += [(o0 + k, o0 + (k + 1) % sides, o1 + (k + 1) % sides, o1 + k) for k in range(sides)]
    return obj('tube', verts, faces, m, group, True)

class Soup:  # مجموعة وشوش كتير في جسم واحد
    def __init__(self): self.v, self.f = [], []
    def add(self, verts, faces): o = len(self.v); self.v += verts; self.f += [tuple(i + o for i in f) for f in faces]
CUBE_F = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]

# ---------- الأرض ----------
def height(x, y):
    dunes = noise.noise(Vector((x * .03, y * .045, 0))) * 3.4 * min(max((y + 18) / 30, .35), 1)
    far = min(max((y - 55) / 90, 0), 1)
    drift = 0
    for px_, py_, r in [(-42, 312, 46), (52, 290, 38), (96, 250, 17)]:
        d = math.hypot(x - px_, y - py_)
        drift += max(0, 1 - abs(d - r * .9) / (r * .45)) * (1.6 + noise.noise(Vector((x * .12, y * .12, 7))) * 2.0)
    return .7 + max(dunes, -.5) * (.3 + far) + drift
def grid(x0, x1, y0, y1, nx, ny, m):
    vs = [(x, y, height(x, y)) for j in range(ny + 1) for y in [y0 + (y1 - y0) * j / ny] for i in range(nx + 1) for x in [x0 + (x1 - x0) * i / nx]]
    fs = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    obj('ground', vs, fs, m, smooth=True)
sand = mat('sand', 'b67c46', 'd6a066', .045, .96, .08, bscale=3.0)
nt = sand.node_tree; bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); nn = N.__new__(N); nn.t = nt
geo = nn.node('ShaderNodeNewGeometry').outputs['Position']
wv = nn.node('ShaderNodeTexWave', Vector=nn.node('ShaderNodeMapping', Vector=geo, Scale=(.35, 1.0, 1.0), Rotation=(0, 0, .5)).outputs[0], Scale=.55, Distortion=5.0, Detail=2.0)
old = bsdf.inputs['Normal'].links[0].from_socket
nt.links.new(nn.node('ShaderNodeBump', Height=wv.outputs['Fac'], Strength=.12, Distance=.3, Normal=old).outputs[0], bsdf.inputs['Normal'])
grid(-90, 90, -16, 60, 360, 152, sand); grid(-320, -90, -16, 60, 60, 40, sand); grid(90, 320, -16, 60, 60, 40, sand); grid(-320, 320, 60, 160, 480, 76, sand); grid(-700, 700, 160, 760, 200, 90, sand)

# ---------- الأهرامات: حجر حجر ----------
stones = [mat('stone%d' % i, a, b, .35, .9, .6, bscale=2.5) for i, (a, b) in enumerate([('b88a58', 'd2a46c'), ('a87c4e', 'c59761'), ('c79a66', 'dcb27c')])]
casing = mat('casing', 'd9b98a', 'ecd3a6', .12, .75, .15)
def pyramid(cx, cy, half, h, turn, cap=0.0, course=.82):
    c, s = math.cos(turn), math.sin(turn); soups = [Soup() for _ in stones]
    base = height(cx, cy) - 1.0; levels = int(h * (1 - cap) / course)
    def at(dx, dy, z): return (cx + dx * c - dy * s, cy + dx * s + dy * c, base + z)
    for lv in range(levels):
        z0 = lv * course; hw = half * (1 - z0 / h)
        for face in range(4):
            u = -hw
            while u < hw - .2:
                bw = random.uniform(.7, 2.1); u2 = min(u + bw, hw)
                worn = max(0, noise.noise(Vector((u * .09 + face * 11 + cx, z0 * .12, cy))))
                inset = random.uniform(-.16, .24) + worn * 1.5; top = z0 + course * (random.uniform(.84, 1.04) - worn * .25); d0, d1 = hw - 2.4, hw - inset
                if random.random() < .012 + worn * .08: u = u2; continue
                pts = [(u + .04, d0), (u2 - .04, d0), (u2 - .04, d1), (u + .04, d1)]
                pts = [[(a, -b), (b, a), (-a, b), (-b, -a)][face] for a, b in pts]
                random.choice(soups).add([at(*p, z0) for p in pts] + [at(*p, top) for p in pts], CUBE_F)
                u = u2
    for sp, m in zip(soups, stones): obj('blocks', sp.v, sp.f, m)
    if cap:  # الكسوة الملساء في قمة خفرع
        z0 = levels * course; hw = half * (1 - z0 / h) + .35
        obj('cap', [at(-hw, -hw, z0), at(hw, -hw, z0), at(hw, hw, z0), at(-hw, hw, z0), at(0, 0, h + .3)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], casing)
pyramid(-42, 312, 40, 45, math.radians(36))
pyramid(52, 290, 32, 39, math.radians(36), cap=.2)
pyramid(96, 250, 12, 14.5, math.radians(36), course=.62)

# ---------- الكاميرا ----------
# لوحة طويلة: السما والأهرامات فوق، ومع النزول الرملة والجمال بتقرب
cam = bpy.data.cameras.new('c'); cam.sensor_width = 36; cam.sensor_fit = 'HORIZONTAL'
cam.lens = 34 if LAND else 44; HW = 1.5 if LAND else 3.0; sc.render.resolution_x, sc.render.resolution_y = W, int(W * HW)
cam.shift_y = ((.27 if LAND else .26) - .5) * HW
co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -18, 16.7); co.rotation_euler = (math.radians(90), 0, 0)

# ---------- قافلة جمال بدل النخل ----------
import bmesh
# ---------- الجمل: أجزاء بتتلحم في جسم واحد ناعم ----------
hide = mat('hide', '946236', 'b4804e', 1.4, .9, .05, haze=False, bscale=8.0)
red = mat('saddle', '7c1f1c', 'a93226', 3.0, .8, .06, haze=False); teal = mat('trim', '0f4a44', '1d6b60', 3.0, .75, .05, haze=False); gold_ = mat('gold', 'b8812c', 'd9a548', 5.0, .55, .05, haze=False)
def camel(cx, cy, cz, k, turn=0.0, step=1.0):
    ct, st = math.cos(turn), math.sin(turn)
    def W(p): x, y, z = p; return Vector((cx + (x * ct - y * st) * k, cy + (x * st + y * ct) * k, cz + z * k))
    bm = bmesh.new()
    def ball(c, r):
        res = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
        for v in res['verts']: v.co = W((c[0] + v.co.x * r[0], c[1] + v.co.y * r[1], c[2] + v.co.z * r[2]))
    def limb(pts, radii):
        for (a, ra), (b, rb) in zip(zip(pts, radii), zip(pts[1:], radii[1:])):
            for i in range(11):
                t = i / 10; p = Vector(a).lerp(Vector(b), t); r = ra + (rb - ra) * t; ball(p, (r, r, r))
    ball((0, 0, 2.62), (1.35, .56, .70)); ball((-.15, 0, 3.12), (.78, .42, .68)); ball((.95, 0, 2.48), (.62, .50, .74)); ball((-1.05, 0, 2.66), (.55, .48, .60))
    limb([(1.3, 0, 2.45), (1.92, 0, 2.30), (2.36, 0, 2.82), (2.46, 0, 3.55)], [.40, .25, .19, .17])
    ball((2.68, 0, 3.66), (.36, .19, .22)); ball((3.02, 0, 3.55), (.24, .13, .14)); 
    for s_ in (-1, 1): ball((2.45, .13 * s_, 3.91), (.06, .05, .13))
    for s_, dx in ((-1, .28 * step), (1, -.22 * step)):
        y = .30 * s_
        limb([(1.0, y, 2.2), (1.08 + dx * .5, y, 1.28), (1.02 + dx, y, .16)], [.25, .10, .075]); ball((1.08 + dx * .5, y, 1.25), (.13, .12, .13)); ball((1.1 + dx, y, .09), (.19, .16, .09))
        limb([(-1.05, y, 2.4), (-1.38 - dx * .4, y, 1.48), (-1.14 - dx, y, .16)], [.34, .11, .075]); ball((-1.38 - dx * .4, y, 1.46), (.13, .11, .13)); ball((-1.08 - dx, y, .09), (.19, .16, .09))
    limb([(-1.5, 0, 2.85), (-1.78, 0, 2.3), (-1.74, 0, 1.7)], [.08, .04, .035]); ball((-1.74, 0, 1.62), (.09, .08, .18))
    me = bpy.data.meshes.new('camel'); bm.to_mesh(me); bm.free(); me.materials.append(hide)
    o = bpy.data.objects.new('camel', me); sc.collection.objects.link(o); groups.setdefault('base', []).append(o)
    md = o.modifiers.new('r', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = .042 * k; md.use_smooth_shade = True
    sm = o.modifiers.new('s', 'SMOOTH'); sm.iterations = 16; sm.factor = .65
    # بردعة ملونة فوق السنام
    nx, na = 26, 30
    def drape(x, a, lift):
        hump = max(0, 1 - ((x + .15) / .82) ** 2) ** .5
        zc, ry, rz = 2.66, .60, .70 + .68 * hump
        return W((x, ry * math.sin(a) * lift, zc + rz * math.cos(a) * lift))
    for x0, x1, m, lift in [(-.78, .52, red, 1.06), (-.80, -.66, gold_, 1.08), (.40, .54, gold_, 1.08), (-.2, -.06, teal, 1.085)]:
        vs = [tuple(drape(x0 + (x1 - x0) * i / nx, -1.75 + 3.5 * j / na, lift)) for i in range(nx + 1) for j in range(na + 1)]
        obj('cloth', vs, [(i * (na + 1) + j, (i + 1) * (na + 1) + j, (i + 1) * (na + 1) + j + 1, i * (na + 1) + j + 1) for i in range(nx) for j in range(na)], m, smooth=True)
    for s_ in (-1, 1):
        for i in range(9):
            x = -.72 + i * .15; tube([tuple(drape(x, 1.74 * s_, 1.06)), tuple(drape(x, 1.74 * s_, 1.06) + Vector((0, 0, -.28 * k)))], [.012 * k, .035 * k], gold_)
# ---------- معالم الصحرا: مسلة وأعمدة، خيمة بدوية، صخور طينية ----------
granite = mat('granite', 'a4664c', 'c4896a', 1.6, .6, .35, haze=False, bscale=9.0)
ruin = mat('ruin', 'c2a176', 'dcc095', 1.2, .85, .6, haze=False, bscale=6.0)
mudrock = mat('mudrock', '7a4a2c', 'a8704a', .9, .95, .9, haze=False, bscale=5.0)
tentm = mat('tent', '3a2418', '5a3a24', 2.5, .9, .4, haze=False); stripe = mat('stripe', '8e2a20', 'b23a28', 3.0, .8, .3, haze=False)
rug = mat('rug', '7c1f1c', '9e2f26', 4.0, .85, .5, haze=False); cream = mat('cream', 'd8c39a', 'ecdbb4', 3.0, .85, .3, haze=False)
clay = mat('clay', '8c4c2a', 'ab6436', 3.0, .6, .25, haze=False)
def ground(x, d): return (x, d - 18, height(x, d - 18))
def ruins(x, d, k):
    cx, cy, z = ground(x, d)
    def sq(z0, z1, a, b, m, dx=0, dy=0):
        c = lambda r, zz: [(cx + dx + u * r * k, cy + dy + v * r * k, z + zz * k) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        obj('ob', c(a, z0) + c(b, z1), CUBE_F, m)
    sq(-.3, .5, 1.05, 1.0, ruin); sq(.5, 7.6, .55, .34, granite); sq(7.6, 8.5, .34, .01, granite)
    for dx, dy, h in [(-2.6, .6, 3.4), (-4.0, -.3, 1.9), (2.4, 1.0, 2.6)]:
        px_, py_ = cx + dx * k, cy + dy * k
        n_ = int(h / .55) + 1
        for q in range(n_):
            r = .5 * k * random.uniform(.94, 1.03); z0 = z + q * .55 * k - .1
            tube([(px_, py_, z0), (px_, py_, z0 + .52 * k)], [r, r], ruin, sides=20)
    for dx, dy, a in [(1.6, -1.4, .3), (-1.6, -1.7, -.5)]:  # حتت أعمدة واقعة
        px_, py_ = cx + dx * k, cy + dy * k
        tube([(px_, py_, z + .34 * k), (px_ + math.cos(a) * 1.3 * k, py_ + math.sin(a) * 1.3 * k, z + .34 * k)], [.45 * k, .45 * k], ruin, sides=18)
def tent(x, d, k):
    cx, cy, z = ground(x, d)
    W_ = lambda u, v, w: (cx + u * k, cy + v * k, z + w * k)
    n_ = 24; front, back = -1.3, 1.6
    top = lambda u: 1.15 + 1.0 * max(0, 1 - abs(abs(u) - 1.1) / 1.5) ** .8 if abs(u) < 2.6 else .2
    us = [-3.0 + 6.0 * i / n_ for i in range(n_ + 1)]
    for v0, v1, h0, h1 in [(front, 0, .72, 1.0), (0, back, 1.0, .12)]:
        for i in range(n_):
            a, b = us[i], us[i + 1]
            obj('tent', [W_(a, v0, top(a) * h0), W_(b, v0, top(b) * h0), W_(b, v1, top(b) * h1), W_(a, v1, top(a) * h1)], [(0, 1, 2, 3)], stripe if i % 6 == 2 else tentm)
    for u in (-2.4, -1.1, 1.1, 2.4):
        tube([W_(u, front, 0), W_(u, front, top(u) * .74)], [.06 * k, .05 * k], clay)
    obj('rug', [W_(-1.9, -3.0, .06), W_(1.9, -3.0, .06), W_(1.9, -1.2, .06), W_(-1.9, -1.2, .06)], [(0, 1, 2, 3)], rug)
    for off, m in [(-2.75, cream), (-1.55, cream), (-2.15, gold_)]:
        obj('band', [W_(-1.9, off, .07), W_(1.9, off, .07), W_(1.9, off + .14, .07), W_(-1.9, off + .14, .07)], [(0, 1, 2, 3)], m)
    for u, v, q in [(2.75, -1.9, 1.0), (3.35, -1.4, .72)]:  # قلل فخار
        tube([W_(u, v, w * q) for w in (0, .15, .45, .72, .86, 1.02)], [r * q * k for r in (.2, .34, .42, .2, .13, .19)], clay, sides=18)
def mud_rock(x, d, k, tilt):
    cx, cy, z = ground(x, d)
    import bmesh
    def lump(c, r, seed):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1.0)
        for v in bm.verts:
            q = v.co.copy(); n1 = 1 + noise.noise(q * 1.6 + Vector((seed, 0, 0))) * .38 + noise.noise(q * 5.0) * .09
            v.co = Vector((c[0] + q.x * r[0] * n1, c[1] + q.y * r[1] * n1, c[2] + q.z * r[2] * n1))
        me = bpy.data.meshes.new('wr'); bm.to_mesh(me); bm.free(); me.materials.append(mudrock)
        o = bpy.data.objects.new('wr', me); sc.collection.objects.link(o); groups.setdefault('base', []).append(o)
    tube([(cx, cy, z - .2), (cx, cy, z + .45 * k), (cx + .1 * tilt * k, cy, z + 1.0 * k), (cx + .25 * tilt * k, cy, z + 1.5 * k)], [r * k for r in (.95, .55, .34, .42)], mudrock, sides=26)
    lump((cx + .35 * tilt * k, cy, z + 1.95 * k), (1.25 * k, .9 * k, .62 * k), x)
    lump((cx - 1.9 * k, cy + .8 * k, z + .2), (.8 * k, .7 * k, .55 * k), x + 3)
    lump((cx + 1.7 * k, cy - .5 * k, z + .1), (.45 * k, .4 * k, .3 * k), x + 7)

# (يمين/شمال، البعد عن الكاميرا، الحجم، الاتجاه، خطوة الرجل)
if LAND:
    CAMELS = [(-11, 33, 1.05, 0, 1), (5.0, 17, .9, 1, -.9)]
    ruins(19, 56, 1.1); tent(9.5, 27, .95); mud_rock(-7.5, 21, .75, 1)
    BALLOONS = [(-48, 175, 6.5, 'c0462c'), (40, 240, 6.0, '1d6b60'), (20, 300, 9.5, 'd9902a')]
else:
    CAMELS = [(-4.2, 29, 1.0, 0, 1), (-1.5, 14, .8, 0, -.9)]
    ruins(8.0, 48, .95); tent(2.4, 20, .72); mud_rock(1.7, 11.2, .42, -1)
    BALLOONS = [(-27, 150, 6.0, 'c0462c'), (30, 215, 6.2, '1d6b60'), (9, 290, 9.5, 'd9902a')]
# بالونات الأقصر في السما
def balloon(x, d_, r, colour, g):
    a_ = mat('bal' + colour, colour, colour, 1.0, .55, .02, haze=False); b_ = mat('balw' + colour, 'f2e3c4', 'f7ecd2', 1.0, .55, .02, haze=False)
    v_h, f_, H_ = (.27, W * 34 / 36, W * 1.5) if LAND else (.26, W * 44 / 36, W * 3.0)
    v = .19 if d_ < 200 else (.17 if d_ < 280 else .215)
    y, z = d_ - 18, 16.7 + (v_h - v) * H_ * d_ / f_
    prof = [(-1.45, .2), (-1.1, .46), (-.6, .78), (0, 1.0), (.5, .95), (.85, .7), (1.05, .35), (1.12, .02)]
    n_ = 24
    for i in range(n_):
        t0, t1 = 2 * math.pi * i / n_, 2 * math.pi * (i + 1) / n_
        vs = [(x + r * q * math.cos(t), y + r * q * math.sin(t), z + r * h) for h, q in prof for t in (t0, t1)]
        obj('balloon', vs, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(len(prof) - 1)], a_ if i % 4 < 2 else b_, group=g, smooth=True)
    for s_ in (-1, 1): tube([(x + s_ * r * .18, y, z - r * 1.42), (x + s_ * r * .14, y, z - r * 1.9)], [r * .012, r * .012], clay, g)
    tube([(x, y, z - r * 2.15), (x, y, z - r * 1.88)], [r * .17, r * .19], clay, g, sides=10)
for i_, b_ in enumerate(BALLOONS): balloon(*b_, 'bal%d' % i_)
for x_, d_, k_, left, step_ in CAMELS:
    camel(x_, d_ - 18, height(x_, d_ - 18) - .1, k_, math.pi if left else 0.0, step_)

sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 6.2; sun.color = (1, .72, .46); sun.angle = math.radians(9)
so = bpy.data.objects.new('s', sun); sc.collection.objects.link(so)
so.rotation_euler = Vector((-.8, -.25, .42)).normalized().to_track_quat('Z', 'Y').to_euler()

# ---------- الرندر: الخلفية من غير مناطيد، وكل منطاد طبقة شفافة لوحده عشان يتحرك في المتصفح ----------
import json
from bpy_extras.object_utils import world_to_camera_view
name = "land" if LAND else "port"
balls = [groups['bal%d' % i] for i in range(len(BALLOONS))]
ONLY = '--balloons' in sys.argv
for g in balls:
    for o in g: o.hide_render = True
if not ONLY:
    sc.render.filepath = f'{OUT}/tall-{name}.png'; bpy.ops.render.render(write_still=True)
bpy.context.view_layer.update()
for o in sc.collection.objects:
    if o.type == 'MESH': o.hide_render = True
r = sc.render; r.film_transparent = True; r.image_settings.color_mode = 'RGBA'; r.use_border = True; r.use_crop_to_border = True
RW, RH = r.resolution_x, r.resolution_y
boxes = []
for i, g in enumerate(balls):
    pts = [world_to_camera_view(sc, co, o.matrix_world @ v.co) for o in g for v in o.data.vertices]
    x0 = math.floor(min(p.x for p in pts) * RW) - 3; x1 = math.ceil(max(p.x for p in pts) * RW) + 3
    y0 = math.floor(min(p.y for p in pts) * RH) - 3; y1 = math.ceil(max(p.y for p in pts) * RH) + 3
    r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0 / RW, x1 / RW, y0 / RH, y1 / RH
    for o in g: o.hide_render = False
    sc.render.filepath = f'{OUT}/bal-{name}-{i}.png'; bpy.ops.render.render(write_still=True)
    for o in g: o.hide_render = True
    boxes.append([round(100 * x0 / RW, 3), round(100 * (RH - y1) / RH, 3), round(100 * (x1 - x0) / RW, 3)])
json.dump(boxes, open(f'{OUT}/bal-{name}.json', 'w'))
