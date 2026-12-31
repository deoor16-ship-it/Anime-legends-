"""Gera public/audio/voice com Piper (vozes pt_BR faber, cadu e jeff, dados CC0).
Uso: python3 tools/audio/build_voice.py <pasta-com-as-vozes>  (pip install piper-tts)"""
import json, subprocess, sys, wave, tempfile
from pathlib import Path
from piper import PiperVoice, SynthesisConfig

ROOT = Path(__file__).resolve().parents[2]; OUT = ROOT / 'public/audio/voice'; VOICES = Path(sys.argv[1])
# personagem: (voz base, semitons, lentidão, efeito)
CAST = {
  'deoor': ('faber', -2.0, 1.0, 'bass=g=3'),
  'lyra': ('kokoro:42', 0.0, 1.0, 'highpass=f=90'),  # voz feminina (Kokoro pf_dora, Apache-2.0)
  'borin': ('jeff', -4.0, 1.08, 'bass=g=5'),
  'eron': ('cadu', -1.5, 1.14, 'aecho=0.8:0.5:30:0.15'),
  'kael': ('jeff', 1.5, 0.93, ''),
  'nucleo': ('faber', -6.0, 1.15, 'aecho=0.8:0.85:90|170:0.45|0.3'),
  'boss': ('jeff', -7.0, 1.12, 'bass=g=6,aecho=0.8:0.8:110:0.35'),
  'boss_storm': ('kokoro:42', -4.0, 1.08, 'aecho=0.8:0.85:60|120:0.5|0.35,treble=g=3'),
  'boss_sovereign': ('faber', -4.5, 1.2, 'aecho=0.8:0.9:200|330:0.4|0.3'),
  'boss_ice': ('cadu', -4.0, 1.25, 'highpass=f=80,aecho=0.8:0.8:35|55:0.5|0.4'),
  'boss_titan': ('kokoro:44', -8.0, 1.2, 'bass=g=8,aecho=0.8:0.8:90:0.4'),
  'boss_flame': ('kokoro:43', -5.0, 1.0, 'bass=g=5,acrusher=bits=10:mix=0.35,aecho=0.8:0.7:70:0.3'),
}
def encode(wav, semi, fx, out):
    ratio = 2 ** (semi / 12)
    # formantes acompanham o tom: muda o "tamanho" da voz, não só a nota
    chain = ','.join(x for x in [f'rubberband=pitch={ratio:.4f}:formant=shifted', fx, 'loudnorm=I=-16:TP=-1.5'] if x)
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',chain,'-ac','1','-ar','24000','-b:a','48k',str(out)],check=True)

_kokoro = None
def kokoro(text, speaker, speed, wav):
    """Kokoro v1.0 (pasta kokoro-multi-lang-v1_0 dos lançamentos do sherpa-onnx, dentro da pasta de vozes)."""
    global _kokoro
    if _kokoro is None:
        import numpy, onnxruntime, soundfile, espeakng_loader
        from phonemizer.backend import EspeakBackend
        from phonemizer.backend.espeak.wrapper import EspeakWrapper
        EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
        d = VOICES / 'kokoro/kokoro-multi-lang-v1_0'
        vocab = {l.rsplit(' ',1)[0] or ' ': int(l.rsplit(' ',1)[1]) for l in (d/'tokens.txt').read_text('utf-8').split('\n') if l}
        _kokoro = (numpy, soundfile, vocab, onnxruntime.InferenceSession(str(d/'model.onnx')),
                   numpy.fromfile(d/'voices.bin', dtype=numpy.float32).reshape(-1,510,256),
                   EspeakBackend('pt-br', preserve_punctuation=True, with_stress=True))
    np, sf, vocab, session, styles, g2p = _kokoro
    ids = [vocab[c] for c in g2p.phonemize([text])[0].strip() if c in vocab][:500]
    audio = session.run(None, {'tokens': np.array([[0,*ids,0]], dtype=np.int64), 'style': styles[speaker][len(ids)][None],
                               'speed': np.array([speed], dtype=np.float32)})[0].squeeze()
    sf.write(wav, audio, 24000)

lines = json.loads(subprocess.run(['npx','tsx','tools/audio/extract_lines.ts'],cwd=ROOT,capture_output=True,text=True,check=True).stdout)
models = {}
keys = []
for line in lines:
    who, h = line['voice'], line['hash']
    base, semi, slow, fx = CAST[who]
    out = OUT / who / f'{h}.mp3'; out.parent.mkdir(parents=True, exist_ok=True); keys.append(f'{who}/{h}')
    if out.exists(): continue
    if base.startswith('kokoro:'):
        with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
            kokoro(line['text'], int(base.split(':')[1]), 1 / slow, tmp.name)
            encode(tmp.name, semi, fx, out)
        continue
    if base not in models:
        models[base] = PiperVoice.load(str(VOICES / f'vits-piper-pt_BR-{base}-medium/pt_BR-{base}-medium.onnx'))
    with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
        with wave.open(tmp.name, 'wb') as w:
            models[base].synthesize_wav(line['text'], w, syn_config=SynthesisConfig(length_scale=slow))
        encode(tmp.name, semi, fx, out)
for f in OUT.glob('*/*.mp3'):
    if f'{f.parent.name}/{f.stem}' not in keys: f.unlink()
(OUT / 'manifest.json').write_text(json.dumps(sorted(keys)))
print(len(keys), 'falas')
