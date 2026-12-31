"""Sons de ambiente em loop (pássaros, grilos, folhas, burburinho), criados aqui a partir do zero
e das próprias falas do jogo. Rode depois de build_sfx.py, build_voice.py e antes de pack.py, ou depois:
os arquivos ficam soltos em public/audio/sfx. Uso: python3 -I tools/audio/build_ambience.py"""
import io, json, subprocess
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2] / 'public/audio'
SR, DUR = 22050, 16
N = SR * DUR
rng = np.random.default_rng(7)
t = np.arange(N) / SR

def place(buf, sound, at):
    i = (np.arange(len(sound)) + int(at * SR)) % N  # o que passa do fim volta ao começo: loop sem emenda
    np.add.at(buf, i, sound)

def band(lo, hi):
    spec = np.fft.rfft(rng.standard_normal(N))
    f = np.fft.rfftfreq(N, 1 / SR)
    spec[(f < lo) | (f > hi)] = 0
    x = np.fft.irfft(spec, N)
    return x / np.abs(x).max()

def birds():
    buf = np.zeros(N)
    for _ in range(26):
        base, at, amp = rng.uniform(2200, 4800), rng.uniform(0, DUR), rng.uniform(0.15, 0.8)
        sweep, notes, length = rng.uniform(-900, 1200), rng.integers(2, 6), rng.uniform(0.05, 0.12)
        for k in range(notes):
            n = int(length * SR); u = np.linspace(0, 1, n)
            phase = 2 * np.pi * np.cumsum(base + sweep * u + 180 * np.sin(2 * np.pi * 3 * u)) / SR
            place(buf, amp * np.sin(np.pi * u) ** 2 * np.sin(phase), at + k * length * 1.5)
    return buf

def crickets():
    buf = np.zeros(N)
    for freq, rate, amp in ((4300, 1.5, 0.5), (4750, 1.25, 0.3), (3900, 1.0, 0.2)):
        for c in range(int(DUR * rate)):
            for k in range(3):
                n = int(0.028 * SR); u = np.linspace(0, 1, n)
                place(buf, amp * np.sin(np.pi * u) * np.sin(2 * np.pi * freq * u * n / SR), c / rate + k * 0.042)
    return buf

def leaves():
    gust = 0.45 + 0.3 * np.sin(2 * np.pi * 2 * t / DUR) + 0.25 * np.sin(2 * np.pi * 5 * t / DUR + 1.7)
    return band(1500, 7000) * gust + band(150, 500) * gust * 0.6

def crowd():
    """Muitas falas do jogo, ao contrário e abafadas: parece gente conversando, sem dizer nada."""
    index = json.loads((ROOT / 'voice/index.json').read_text())
    pack = (ROOT / 'voice/pack.mp3').read_bytes()
    names = sorted(n for n in index if not n.startswith('voice/boss') and not n.startswith('voice/nucleo'))
    buf = np.zeros(N)
    for name in rng.choice(names, 60):
        start, size = index[name]
        raw = subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-f','f32le','-ac','1','-ar',str(SR),'pipe:1'],
                             input=pack[start:start + size], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, dtype=np.float32)[::-1]
        x = np.interp(np.arange(0, len(x), rng.uniform(0.85, 1.15)), np.arange(len(x)), x)
        place(buf, x * rng.uniform(0.2, 1.0), rng.uniform(0, DUR))
    spec = np.fft.rfft(buf); f = np.fft.rfftfreq(N, 1 / SR)
    spec *= 1 / (1 + (f / 1100) ** 4); spec[f < 180] = 0
    return np.fft.irfft(spec, N)

manifest = json.loads((ROOT / 'sfx/manifest.json').read_text())
for name, make, peak in (('birds', birds, 0.5), ('crickets', crickets, 0.35), ('leaves', leaves, 0.45), ('crowd', crowd, 0.55)):
    x = make()
    pcm = (x / np.abs(x).max() * peak).astype(np.float32).tobytes()
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','pipe:0','-b:a','64k',str(ROOT / f'sfx/loop_{name}_0.mp3')], input=pcm, check=True)
    manifest[f'loop_{name}'] = 1
(ROOT / 'sfx/manifest.json').write_text(json.dumps(manifest))
print('ambiente pronto')
