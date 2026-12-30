"""Builds public/textures/*.webp from Poly Haven CC0 textures mirrored at github.com/zuujis-cc0.
Usage: python3 -I tools/textures/build_textures.py <folder with the clones> <out folder>
2k = desktop (2048px), 1k = phone (1024px)."""
import io, subprocess, sys
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
SET = {
    'grass': ('ground-and-terrain-3', 'leafy_grass'),
    'dirt': ('ground-and-terrain', 'dirt_floor'),
    'cobble': ('stone-2', 'mossy_cobblestone'),
    'sand': ('ground-and-terrain', 'coast_sand_01'),
    'soil': ('ground-and-terrain-2', 'farm_soil'),
    'snow': ('ground-and-terrain-5', 'snow_02'),
    'cliff': ('stone', 'cliff_side'),
    'ruin': ('stone-2', 'monastery_stone_floor'),
    'rock': ('stone-3', 'rock_face_03'),
    'blocks': ('stone-2', 'medieval_blocks_05'),
    'castle': ('stone', 'castle_wall_varriation'),
    'roof': ('stone-4', 'roof_slates_02'),
    'wood': ('wood-2', 'medieval_wood'),
    'plaster': ('concrete', 'clay_plaster'),
    'bark': ('wood', 'bark_brown_02'),
}
for name, (repo, asset) in SET.items():
    path = f'{asset}/2k/{asset}_diff_2k.jpg'
    data = subprocess.run(['git', '-C', f'{SRC}/{repo}', 'show', f'HEAD:{path}'], capture_output=True, check=True).stdout
    img = Image.open(io.BytesIO(data)).convert('RGB')
    if name in ('plaster', 'roof'):  # neutral gray so the game can paint them any colour
        g = img.convert('L')
        mean = sum(i * n for i, n in enumerate(g.histogram())) / (g.width * g.height)
        img = g.point(lambda v: max(0, min(255, round(v - mean + 190)))).convert('RGB')
    for tag, size, q in (('2k', 2048, 78), ('1k', 1024, 80)):
        img.resize((size, size), Image.LANCZOS).save(f'{OUT}/{name}_{tag}.webp', quality=q, method=5)
    print(name, asset, img.size)
