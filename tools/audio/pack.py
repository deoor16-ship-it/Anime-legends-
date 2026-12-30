"""Junta os efeitos e as falas em um arquivo cada (menos pedidos de rede no celular).
Rode depois de build_sfx.py e build_voice.py."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / 'public/audio'
for folder in ('sfx', 'voice'):
    files = sorted((ROOT / folder).rglob('*.mp3'))
    files = [f for f in files if f.name != 'pack.mp3']
    if not files: continue
    index, blob = {}, bytearray()
    for f in files:
        data = f.read_bytes()
        index[f.relative_to(ROOT).as_posix()] = [len(blob), len(data)]
        blob += data
        f.unlink()
    (ROOT / folder / 'pack.mp3').write_bytes(blob)
    (ROOT / folder / 'index.json').write_text(json.dumps(index))
    for d in (ROOT / folder).iterdir():
        if d.is_dir() and not any(d.iterdir()): d.rmdir()
    print(folder, len(index), 'sons,', len(blob) // 1024, 'KB')
