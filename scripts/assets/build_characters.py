"""Gera public/models/*.vrm a partir de modelos VRoid CC0 (github.com/madjin/vrm-samples).
Uso: python3 scripts/assets/build_characters.py <pasta do clone vrm-samples>"""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageOps

def ramp(img, dark, light):
    """Recolore preservando o sombreado pintado e o alfa."""
    a = img.getchannel('A')
    g = ImageOps.autocontrast(img.convert('L'), cutoff=1)
    out = ImageOps.colorize(g, dark, light).convert('RGBA')
    out.putalpha(a)
    return out

# fator de espessura por osso: >1 engrossa o membro (silhueta musculosa)
MUSCLE = {'chest': 1.24, 'upperChest': 1.34, 'spine': 1.08, 'neck': 1.25, 'leftShoulder': 1.45, 'rightShoulder': 1.45,
          'leftUpperArm': 1.55, 'rightUpperArm': 1.55, 'leftLowerArm': 1.32, 'rightLowerArm': 1.32,
          'leftUpperLeg': 1.2, 'rightUpperLeg': 1.2, 'leftLowerLeg': 1.16, 'rightLowerLeg': 1.16}
CHILD = {'spine': 'chest', 'chest': 'upperChest', 'upperChest': 'neck', 'neck': 'head',
         **{f'{s}{a}': f'{s}{b}' for s in ('left', 'right') for a, b in (('Shoulder', 'UpperArm'), ('UpperArm', 'LowerArm'),
            ('LowerArm', 'Hand'), ('UpperLeg', 'LowerLeg'), ('LowerLeg', 'Foot'))}}

def muscle(j, views, chunks, strength):
    """Afasta os vértices do eixo de cada osso, proporcionalmente ao peso de skinning."""
    nodes = j['nodes']
    parent = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}
    def world(i):
        p = np.zeros(3)
        while i is not None:
            p += nodes[i].get('translation', [0, 0, 0]); i = parent.get(i)
        return p
    bones = {b['bone']: b['node'] for b in j['extensions']['VRM']['humanoid']['humanBones']}
    segs = {bones[a]: (world(bones[a]), world(bones[CHILD[a]]), 1 + (f - 1) * strength)
            for a, f in MUSCLE.items() if a in bones and CHILD[a] in bones}
    def read(i):
        a = j['accessors'][i]; v = views[a['bufferView']]
        width = {'VEC3': 3, 'VEC4': 4}[a['type']]
        dtype = {5126: '<f4', 5123: '<u2', 5121: 'u1'}[a['componentType']]
        item = np.dtype(dtype).itemsize * width
        raw = np.frombuffer(chunks[a['bufferView']], 'u1')
        stride = v.get('byteStride', item); off = a.get('byteOffset', 0)
        idx = (off + np.arange(a['count'])[:, None] * stride + np.arange(item)).ravel()
        return raw[idx].view(dtype).reshape(a['count'], width).copy(), (a['bufferView'], idx)
    done = set()
    for node in nodes:
        if 'mesh' not in node or 'skin' not in node: continue
        joints = j['skins'][node['skin']]['joints']
        for prim in j['meshes'][node['mesh']]['primitives']:
            at = prim['attributes']
            if at['POSITION'] in done: continue
            done.add(at['POSITION'])
            pos, (bv, idx) = read(at['POSITION']); ji = read(at['JOINTS_0'])[0]; w = read(at['WEIGHTS_0'])[0]
            out = pos.astype(float)
            for slot, n in enumerate(joints):
                if n not in segs: continue
                a, b, f = segs[n]
                weight = np.where(ji == slot, w, 0).sum(1)
                sel = weight > 0
                if not sel.any(): continue
                ab = b - a; t = np.clip((pos[sel] - a) @ ab / (ab @ ab), 0, 1)
                out[sel] += (pos[sel] - (a + t[:, None] * ab)) * ((f - 1) * weight[sel])[:, None]
            data = bytearray(chunks[bv])
            np.frombuffer(data, 'u1')[idx] = out.astype('<f4').reshape(-1).view('u1')
            chunks[bv] = bytes(data)
            acc = j['accessors'][at['POSITION']]
            acc['min'] = out.min(0).tolist(); acc['max'] = out.max(0).tolist()

def build(src, dst, rules, strength=0.0, size=1024):
    d = open(src, 'rb').read()
    n = struct.unpack_from('<I', d, 12)[0]
    j = json.loads(d[20:20 + n]); binary = d[28 + n:]
    views = j['bufferViews']
    chunks = [binary[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in views]
    style = {}  # imagem -> regra
    for m in j['materials']:
        t = m.get('pbrMetallicRoughness', {}).get('baseColorTexture')
        for key, rule in rules.items():
            if key in m['name'] and t:
                style[j['textures'][t['index']]['source']] = rule
    if strength:
        muscle(j, views, chunks, strength)
    # sem expressões faciais no jogo: remover os morph targets reduz muito o download
    targets = set()
    for mesh in j['meshes']:
        mesh.pop('weights', None); mesh.get('extras', {}).pop('targetNames', None)
        for prim in mesh['primitives']:
            prim.get('extras', {}).pop('targetNames', None)
            for t in prim.pop('targets', []):
                targets.update(t.values())
    dropped = {j['accessors'][i].pop('bufferView') for i in targets if 'bufferView' in j['accessors'][i]}
    used = {a.get('bufferView') for a in j['accessors']} | {im['bufferView'] for im in j['images']}
    for i in dropped - used:
        chunks[i] = b'\0' * 4
    for group in j['extensions']['VRM'].get('blendShapeMaster', {}).get('blendShapeGroups', []):
        group['binds'] = []
    for i, im in enumerate(j['images']):
        img = Image.open(io.BytesIO(chunks[im['bufferView']])).convert('RGBA')
        img.thumbnail((size, size), Image.LANCZOS)
        if i in style:
            img = ramp(img, *style[i])
        out = io.BytesIO(); img.save(out, 'PNG', optimize=True)
        chunks[im['bufferView']] = out.getvalue(); im['mimeType'] = 'image/png'
    # cor base/sombra do MToon nos materiais recoloridos
    for p in j['extensions']['VRM']['materialProperties']:
        if any(k in p['name'] for k in rules):
            vp = p.setdefault('vectorProperties', {})
            vp['_Color'] = [1, 1, 1, 1]
            vp['_ShadeColor'] = [0.66, 0.64, 0.76, 1]
            vp['_EmissionColor'] = [0, 0, 0, 1]
    blob = bytearray()
    for v, c in zip(views, chunks):
        v['byteOffset'] = len(blob); v['byteLength'] = len(c)
        blob += c; blob += b'\0' * (-len(blob) % 4)
    j['buffers'][0]['byteLength'] = len(blob)
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob))
        + struct.pack('<I4s', len(js), b'JSON') + js
        + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))

src = sys.argv[1] + '/vroid/beta/'
WHITE = ((128, 132, 158), (255, 255, 255))
build(src + 'Sakurada_Fumiriya.vrm', 'public/models/deoor.glb', {
    'HAIR': WHITE, 'FaceBrow': ((120, 122, 140), (225, 226, 235)),
    'EyeIris': ((45, 0, 8), (255, 70, 70)),
    'Tops': ((8, 8, 12), (78, 76, 90)), 'Bottoms': ((6, 6, 10), (58, 58, 72)),
    'Shoes': ((12, 12, 16), (110, 112, 126)), 'AccessoryNeck': ((60, 0, 6), (225, 30, 45)),
}, strength=1.0)
build(src + 'HairSample_Male.vrm', 'public/models/corrompido.glb', {
    'HAIR': ((20, 6, 40), (150, 90, 220)), 'EyeIris': ((60, 0, 60), (255, 90, 255)),
    'SKIN': ((70, 50, 90), (205, 190, 225)),
    'Tops': ((8, 2, 16), (90, 50, 130)), 'Bottoms': ((6, 2, 12), (60, 36, 90)),
    'Shoes': ((6, 2, 12), (70, 40, 100)),
}, strength=0.9)

# NPCs: um modelo base diferente (ou paleta diferente) para cada um
def npc(name, base, rules, strength=0.0):
    build(src + base + '.vrm', f'public/models/npc/{name}.glb', rules, strength, size=512)

npc('lyra', 'Sendagaya_Shino', {'HAIR': ((90, 40, 90), (255, 200, 235))})
npc('borin', 'HairSample_Male', {'HAIR': ((40, 16, 6), (190, 100, 50)), 'Tops': ((35, 18, 8), (170, 110, 60)),
                                 'Bottoms': ((20, 14, 10), (100, 80, 60))}, strength=1.25)
npc('eron', 'Sakurada_Fumiriya', {'HAIR': ((80, 80, 85), (210, 210, 215)), 'Tops': ((10, 30, 20), (80, 150, 100)),
                                  'Bottoms': ((25, 20, 14), (120, 105, 80))})
npc('explorer', 'Vita', {'Tops': ((40, 30, 10), (200, 160, 80))})
npc('villager_a', 'Vivi', {})
npc('villager_b', 'Victoria_Rubin', {})
npc('farmer', 'HairSample_Male', {'HAIR': ((60, 40, 10), (230, 190, 90)), 'Tops': ((60, 20, 10), (190, 90, 60))}, strength=0.5)
