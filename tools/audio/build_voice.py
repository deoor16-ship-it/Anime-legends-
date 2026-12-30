"""Gera public/audio/voice com Piper (vozes pt_BR faber, cadu e jeff, dados CC0).
Uso: python3 tools/audio/build_voice.py <pasta-com-as-vozes>  (pip install piper-tts)"""
import json, subprocess, sys, wave, tempfile
from pathlib import Path
from piper import PiperVoice, SynthesisConfig

ROOT = Path(__file__).resolve().parents[2]; OUT = ROOT / 'public/audio/voice'; VOICES = Path(sys.argv[1])
# personagem: (voz base, semitons, lentidão, efeito)
CAST = {
  'deoor': ('faber', -2.0, 1.0, 'bass=g=3'),
  'lyra': ('cadu', 5.0, 0.98, 'highpass=f=140,treble=g=2'),
  'borin': ('jeff', -4.0, 1.08, 'bass=g=5'),
  'eron': ('cadu', -1.5, 1.14, 'aecho=0.8:0.5:30:0.15'),
  'kael': ('jeff', 1.5, 0.93, ''),
  'nucleo': ('faber', -6.0, 1.15, 'aecho=0.8:0.85:90|170:0.45|0.3'),
  'boss': ('jeff', -7.0, 1.12, 'bass=g=6,aecho=0.8:0.8:110:0.35'),
}
lines = json.loads(subprocess.run(['npx','tsx','tools/audio/extract_lines.ts'],cwd=ROOT,capture_output=True,text=True,check=True).stdout)
models = {}
keys = []
for line in lines:
    who, h = line['voice'], line['hash']
    base, semi, slow, fx = CAST[who]
    out = OUT / who / f'{h}.mp3'; out.parent.mkdir(parents=True, exist_ok=True); keys.append(f'{who}/{h}')
    if out.exists(): continue
    if base not in models:
        models[base] = PiperVoice.load(str(VOICES / f'vits-piper-pt_BR-{base}-medium/pt_BR-{base}-medium.onnx'))
    with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
        with wave.open(tmp.name, 'wb') as w:
            models[base].synthesize_wav(line['text'], w, syn_config=SynthesisConfig(length_scale=slow))
        ratio = 2 ** (semi / 12)
        # formantes acompanham o tom: muda o "tamanho" da voz, não só a nota
        chain = ','.join(x for x in [f'rubberband=pitch={ratio:.4f}:formant=shifted', fx, 'loudnorm=I=-16:TP=-1.5'] if x)
        subprocess.run(['ffmpeg','-v','error','-y','-i',tmp.name,'-af',chain,'-ac','1','-ar','24000','-b:a','48k',str(out)],check=True)
for f in OUT.glob('*/*.mp3'):
    if f'{f.parent.name}/{f.stem}' not in keys: f.unlink()
(OUT / 'manifest.json').write_text(json.dumps(sorted(keys)))
print(len(keys), 'falas')
