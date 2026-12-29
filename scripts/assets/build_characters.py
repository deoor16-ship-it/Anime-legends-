"""Gera public/models/*.vrm a partir de modelos VRoid CC0 (github.com/madjin/vrm-samples).
Uso: python3 scripts/assets/build_characters.py <pasta do clone vrm-samples>"""
import io, json, struct, sys
from PIL import Image, ImageEnhance, ImageOps

def ramp(img, dark, light):
    """Recolore preservando o sombreado pintado e o alfa."""
    a = img.getchannel('A')
    g = ImageOps.autocontrast(img.convert('L'), cutoff=1)
    out = ImageOps.colorize(g, dark, light).convert('RGBA')
    out.putalpha(a)
    return out

def build(src, dst, rules):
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
    for i, im in enumerate(j['images']):
        img = Image.open(io.BytesIO(chunks[im['bufferView']])).convert('RGBA')
        img.thumbnail((1024, 1024), Image.LANCZOS)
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
build(src + 'Sakurada_Fumiriya.vrm', 'public/models/deoor.vrm', {
    'HAIR': WHITE, 'FaceBrow': ((120, 122, 140), (225, 226, 235)),
    'EyeIris': ((45, 0, 8), (255, 70, 70)),
    'Tops': ((8, 8, 12), (78, 76, 90)), 'Bottoms': ((6, 6, 10), (58, 58, 72)),
    'Shoes': ((12, 12, 16), (110, 112, 126)), 'AccessoryNeck': ((60, 0, 6), (225, 30, 45)),
})
build(src + 'HairSample_Male.vrm', 'public/models/corrompido.vrm', {
    'HAIR': ((20, 6, 40), (150, 90, 220)), 'EyeIris': ((60, 0, 60), (255, 90, 255)),
    'SKIN': ((70, 50, 90), (205, 190, 225)),
    'Tops': ((8, 2, 16), (90, 50, 130)), 'Bottoms': ((6, 2, 12), (60, 36, 90)),
    'Shoes': ((6, 2, 12), (70, 40, 100)),
})
