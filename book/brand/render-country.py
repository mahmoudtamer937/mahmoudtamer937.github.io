# مشهد مصر الواقعي: طبقات منفصلة (خلفية / فلوكة / نخلتين) عشان تتحرك في المتصفح.
# الاستخدام: python render-country.py <outdir> [samples] [width] [--only=boat]
# بيطلع PNG لكل طبقة؛ بعدها تتقص وتتحفظ webp في brand/countries/<code>/ وتتسجل مقاساتها في js/scene.js
import bpy, math, random, sys
from mathutils import Vector, noise
random.seed(11)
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
        f = n.math('MULTIPLY', n.math('SUBTRACT', d, 70.0, clamp=False), 1 / 430, clamp=True)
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
    bank = min(max((y - 30) / 8, 0), 1)  # من المية للضفة
    dunes = noise.noise(Vector((x * .022, y * .03, 0))) * 3.0 + noise.noise(Vector((x * .09, y * .09, 3))) * .55
    far = min(max((y - 55) / 40, 0), 1)
    drift = 0
    for px_, py_, r in [(-20, 175, 46), (38, 150, 38), (57, 122, 17)]:
        d = math.hypot(x - px_, y - py_)
        drift += max(0, 1 - abs(d - r * .9) / (r * .45)) * (1.6 + noise.noise(Vector((x * .12, y * .12, 7))) * 2.0)
    return -1.2 + bank * 1.9 + bank * (max(dunes, -.5) * (.35 + far) + drift)
def grid(x0, x1, y0, y1, nx, ny, m):
    vs = [(x, y, height(x, y)) for j in range(ny + 1) for y in [y0 + (y1 - y0) * j / ny] for i in range(nx + 1) for x in [x0 + (x1 - x0) * i / nx]]
    fs = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    obj('ground', vs, fs, m, smooth=True)
sand = mat('sand', 'b67c46', 'd6a066', .09, .92, .35, bscale=3.0)
grid(-320, 320, 28, 150, 320, 90, sand); grid(-600, 600, 150, 620, 120, 60, sand)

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
pyramid(-20, 175, 36, 45, math.radians(36))
pyramid(38, 150, 29, 39, math.radians(36), cap=.2)
pyramid(57, 122, 11, 14.5, math.radians(36), course=.62)

# ---------- صخور وحشايش وزرع على الضفة ----------
green = [mat('grass%d' % i, a, b, .8, .8, .2) for i, (a, b) in enumerate([('3f5a24', '6f8a35'), ('55702a', '93a344'), ('2f4a22', '4f6e2c')])]
blades = [Soup() for _ in green]
def tuft(x, y, z, size, count):
    sp = random.choice(blades)
    for _ in range(count):
        px, py = x + random.gauss(0, size * .4), y + random.gauss(0, size * .25); hh = size * random.uniform(.6, 1.4)
        lean = random.uniform(-.45, .45) * hh; wd = .05 + hh * .025
        sp.add([(px - wd, py, z), (px + wd, py, z), (px + lean, py + random.uniform(-.2, .2), z + hh)], [(0, 1, 2)])
for _ in range(3600):
    x = random.uniform(-75, 75); y = random.uniform(30.6, 41) + noise.noise(Vector((x * .09, 0, 0))) * 3
    dense = noise.noise(Vector((x * .11, y * .18, 5)))
    if dense < -.22: continue
    tuft(x, y, height(x, y) - .12, random.uniform(.16, .5) + max(dense, 0) * 1.0, 26)
for sp, m in zip(blades, green): obj('grass', sp.v, sp.f, m)
bushm = [mat('bush%d' % i, a, b, 1.6, .75, .15) for i, (a, b) in enumerate([('2c4420', '56702f'), ('435a2a', '76853f')])]
bushes = [Soup() for _ in bushm]
def bush(x, y, z, r):
    sp = random.choice(bushes)
    for _ in range(int(420 * r)):
        v = Vector((random.gauss(0, .45), random.gauss(0, .45), abs(random.gauss(0, .38)))) * r
        p = Vector((x, y, z)) + v; q = .06 + .05 * random.random()
        sp.add([tuple(p + Vector((random.uniform(-q, q), random.uniform(-q, q), random.uniform(-q, q))) * 1.8) for _ in range(3)], [(0, 1, 2)])
for cx_ in [-46, -31, -27, -12, 6, 21, 25, 40, 52, -58, 63]:
    for _ in range(random.randint(2, 5)):
        x = cx_ + random.gauss(0, 2.2); y = random.uniform(34, 44); bush(x, y, height(x, y) - .2, random.uniform(.5, 1.5))
for sp, m in zip(bushes, bushm): obj('bushes', sp.v, sp.f, m)
rock = mat('rock', '8d6a48', 'b48a5e', .7, .95, .7)
for _ in range(1500):
    x = random.uniform(-110, 110); y = random.uniform(40, 150); r = random.uniform(.08, .75) ** 1.6
    p = Vector((x, y, height(x, y)))
    vs = [(p + Vector((random.uniform(-r, r), random.uniform(-r, r), random.uniform(0, r)))) for _ in range(5)]
    obj('rock', [tuple(q) for q in vs], [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1), (1, 4, 2), (2, 4, 3)], rock)

# ---------- النخل ----------
trunk = mat('trunk', '4a3018', '7a5330', 2.5, .95, .9, haze=False)
trunk_far = mat('trunkf', '5a3c22', '87603a', 1.5, .95, .6)
leaf = [mat('leaf%d' % i, a, b, 1.3, .6, .1, haze=False) for i, (a, b) in enumerate([('244a1c', '4f7a2a'), ('37591f', '6c8a30'), ('6e6a2a', '9a8a3a')])]
dates = mat('dates', '8a3d10', 'c2701c', 6.0, .5, .1, haze=False)
def palm(x, y, z, h, lean, group, size=1.0):
    pts = [Vector((x + lean * (i / 22) ** 2, y + random.uniform(-.03, .03), z + h * i / 22)) for i in range(23)]
    m = trunk_far if group == 'base' else trunk
    tube(pts, [size * (.42 - .14 * i / 22) * (1.16 if i % 2 else .92) for i in range(23)], m, group, 10)
    top = pts[-1]
    soups = [Soup() for _ in leaf]
    for k in range(19):
        a = k * 2.39996; up = random.uniform(-.15, 1.1); ln = size * random.uniform(3.2, 4.4)
        d = Vector((math.cos(a), math.sin(a), 0)); side = Vector((-d.y, d.x, 0))
        def rach(t): return top + d * (ln * t) + Vector((0, 0, ln * (up * t - (.45 + up * .7) * t * t)))
        tube([rach(i / 10) for i in range(11)], [size * (.075 - .006 * i) for i in range(11)], leaf[1], group, 5)
        sp = soups[2 if up < .05 else random.randrange(2)]
        for j in range(1, 34):
            t = j / 34; p = rach(t); fw = (rach(t + .02) - p).normalized(); l = size * 1.25 * math.sin(math.pi * (t * .85 + .12))
            for sgn in (-1, 1):
                tip = p + side * (sgn * l * .7) + fw * (l * .65) + Vector((0, 0, -l * random.uniform(.25, .55)))
                wd = fw * (size * .085)
                mid = p.lerp(tip, .45) + Vector((0, 0, l * .08))
                sp.add([tuple(p - wd * .5), tuple(mid - wd), tuple(tip), tuple(mid + wd), tuple(p + wd * .5)], [(0, 1, 2, 3, 4)])
    for sp, m in zip(soups, leaf): obj('leaves', sp.v, sp.f, m, group)
    for k in range(3):
        c = top + Vector((math.cos(k * 2.1) * .45, math.sin(k * 2.1) * .45 - .2, -.55)) 
        for _ in range(60):
            q = c + Vector((random.gauss(0, .14), random.gauss(0, .14), random.gauss(0, .28))) * size; r = .085 * size
            obj('date', [tuple(q + Vector(o) * r) for o in [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1.4), (0, 0, -1.4)]],
                [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)], dates, group, True)
for x, y, h, ln in [(-52, 62, 9, 1.5), (-47, 66, 7, -.8), (-58, 58, 6.5, .6), (-9, 92, 8, .8), (-5, 96, 6.5, -1), (55, 70, 8.5, -1.4), (60, 66, 6.5, .7), (24, 100, 7, 1)]:
    palm(x, y, height(x, y) - .2, h, ln, 'base', 1.0)
for cx_, cy_, count in [(-36, 58, 4), (-64, 80, 6), (41, 62, 3), (70, 90, 5), (8, 118, 3)]:
    for _ in range(count):
        x = cx_ + random.gauss(0, 4); y = cy_ + random.gauss(0, 5)
        palm(x, y, height(x, y) - .2, random.uniform(4.5, 7.5), random.uniform(-1.2, 1.2), 'base', random.uniform(.65, .85))

# ---------- الكاميرا ----------
cam = bpy.data.cameras.new('c'); cam.lens = 38; cam.sensor_width = 36; cam.shift_y = .048
co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -18, 6.0); co.rotation_euler = (math.radians(90), 0, 0)
def at_frame(u, v, depth):  # u,v من 0..1 (يمين، تحت) على بعد depth من الكاميرا
    sw = depth * 36 / 38; sh = sw / 2
    return (sw * (u - .5), -18 + depth, 6.0 + sh * (.5 - v) + .048 * sw)
def base_of(u, v, depth): p = at_frame(u, v, depth); return p
# نخلتين قدام على الجنبين
px, py, pz = at_frame(.085, 1.06, 30); palm(px, py, pz, 10.2, 1.4, 'palm-left', .92)
px, py, pz = at_frame(.935, 1.07, 33); palm(px, py, pz, 9.4, -1.6, 'palm-right', .9)

# ---------- الفلوكة ----------
wood = mat('wood', '4a2410', '7e4522', 3.0, .45, .3, haze=False)
paint = mat('paint', '1d5a6e', '2a7488', 2.0, .4, .1, haze=False)
cloth = mat('cloth', 'e8dcc0', 'fbf3dc', 1.2, .8, .25, haze=False, bscale=14.0)
def felucca(bx, by, bz, s=1.0):
    n_, sec = 24, 9; vs, fs = [], []
    for i in range(n_ + 1):
        t = i / n_ * 2 - 1; wd = (1 - abs(t) ** 2.2) * 1.05 + .03; dep = .62 * (1 - abs(t) ** 3) + .08; sheer = .42 * abs(t) ** 2.5
        for k in range(sec):
            a = math.pi * k / (sec - 1)
            vs.append((bx + s * 3.4 * t, by - s * wd * math.cos(a), bz + s * (.42 + sheer - dep * math.sin(a))))
        if i:
            for k in range(sec - 1): fs.append(((i - 1) * sec + k, i * sec + k, i * sec + k + 1, (i - 1) * sec + k + 1))
    obj('hull', vs, fs, wood, 'boat', True)
    obj('deck', [vs[i * sec] for i in range(n_ + 1)] + [vs[i * sec + sec - 1] for i in range(n_, -1, -1)], [tuple(range(2 * (n_ + 1)))], wood, 'boat')
    tube([vs[i * sec] for i in range(n_ + 1)], [s * .07] * (n_ + 1), paint, 'boat')
    mast = [(bx - s * .5, by, bz + s * .4), (bx - s * .5, by, bz + s * 5.4)]; tube(mast, [s * .09, s * .06], wood, 'boat')
    A = Vector((bx - s * 2.5, by - s * .1, bz + s * 1.0)); B = Vector((bx + s * 1.2, by, bz + s * 8.4)); C = Vector((bx + s * 2.7, by - s * .2, bz + s * 1.15))
    tube([tuple(A), tuple(B)], [s * .065, s * .035], wood, 'boat')
    tube([(bx - s * .5, by, bz + s * 1.05), tuple(C)], [s * .06, s * .045], wood, 'boat')
    m_, sv, sf, idx = 18, [], [], {}
    for i in range(m_ + 1):
        for j in range(m_ + 1 - i):
            u, vv = i / m_, j / m_; p = A * (1 - u - vv) + B * u + C * vv
            belly = 27 * u * vv * max(1 - u - vv, 0) * .75 + .5 * u * vv
            idx[i, j] = len(sv); sv.append((p.x, p.y - s * belly, p.z))
    for i in range(m_):
        for j in range(m_ - i):
            sf.append((idx[i, j], idx[i + 1, j], idx[i, j + 1]))
            if i + j < m_ - 1: sf.append((idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    obj('sail', sv, sf, cloth, 'boat', True)
    skin = mat('skin', '6b4228', '8a5a38', 5.0, .6, .1, haze=False); robe = mat('robe', 'dfe6ee', 'f5f7fa', 4.0, .8, .2, haze=False)
    tube([(bx + s * 2.2, by, bz + s * .5), (bx + s * 2.2, by, bz + s * 1.55)], [s * .27, s * .15], robe, 'boat')
    tube([(bx + s * 2.2, by, bz + s * z_) for z_ in (1.6, 1.7, 1.86, 1.98)], [s * .08, s * .17, s * .17, s * .05], skin, 'boat')
bx, by, _ = at_frame(.34, .86, 43); felucca(bx, by, -1.0, .82)

# ---------- النيل ----------
wm = bpy.data.materials.new('water'); wm.use_nodes = True; n = N(wm.node_tree)
pos = n.node('ShaderNodeNewGeometry').outputs['Position']
mp = n.node('ShaderNodeMapping', Vector=pos, Scale=(.32, 1.0, 1.0))
r1 = n.node('ShaderNodeTexNoise', Vector=mp.outputs[0], Scale=.55, Detail=3.0)
bp = n.node('ShaderNodeBump', Height=r1.outputs['Fac'], Strength=.085, Distance=.5)
b = n.node('ShaderNodeBsdfPrincipled', Base_Color=lin('12373d'), Roughness=.06, Normal=bp.outputs['Normal'], IOR=1.9)
n.node('ShaderNodeOutputMaterial', Surface=b.outputs[0])
obj('water', [(-300, -60, -.75), (300, -60, -.75), (300, 40, -.75), (-300, 40, -.75)], [(0, 1, 2, 3)], wm)

sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 6.2; sun.color = (1, .72, .46); sun.angle = math.radians(2.5)
so = bpy.data.objects.new('s', sun); sc.collection.objects.link(so)
so.rotation_euler = Vector((-.8, -.25, .42)).normalized().to_track_quat('Z', 'Y').to_euler()

# ---------- الرندر: كل طبقة لوحدها ----------
ONLY = [a[7:] for a in sys.argv if a.startswith('--only=')]
for name in ONLY or ['base', 'boat', 'palm-left', 'palm-right']:
    for g, objs in groups.items():
        for o in objs: o.hide_render = g != name
    sc.render.film_transparent = name != 'base'
    sc.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
    if '--base-only' in sys.argv: break
