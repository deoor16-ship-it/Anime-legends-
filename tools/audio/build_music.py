"""Trilha original de ANIME LEGENDS: composta aqui e tocada com o soundfont FluidR3 GM (licença MIT).
Uso: python3 tools/audio/build_music.py  (apt install fluidsynth fluid-soundfont-gm; pip install mido)"""
import json, subprocess, tempfile
from pathlib import Path
import mido

OUT = Path(__file__).resolve().parents[2] / 'public/audio/music'; OUT.mkdir(parents=True, exist_ok=True)
SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
TPB = 480
PITCH = {'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'Ab':8,'A':9,'Bb':10,'B':11}
QUAL = {'':(0,4,7),'m':(0,3,7),'sus':(0,5,7),'7':(0,4,7,10),'m7':(0,3,7,10),'maj7':(0,4,7,11),'dim':(0,3,6)}

def note(name):
    return 12 * (int(name[-1]) + 1) + PITCH[name[:-1]]
def chord(name, octave):
    root = name[:2] if len(name) > 1 and name[1] in '#b' else name[0]
    base = 12 * (octave + 1) + PITCH[root]
    return [base + i for i in QUAL[name[len(root):]]]

class Song:
    def __init__(self, bpm): self.bpm, self.events, self.programs = bpm, [], {}
    def add(self, ch, beat, dur, key, vel):
        self.events.append((int(beat*TPB), 'note_on', ch, key, vel)); self.events.append((int((beat+dur)*TPB)-6, 'note_off', ch, key, 0))
    def save(self, path, reverb):
        mid = mido.MidiFile(ticks_per_beat=TPB); tr = mido.MidiTrack(); mid.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(self.bpm)))
        for ch,(prog,vol,pan) in self.programs.items():
            if ch != 9: tr.append(mido.Message('program_change', channel=ch, program=prog))
            for cc,v in ((7,vol),(10,pan),(91,reverb),(93,20)): tr.append(mido.Message('control_change', channel=ch, control=cc, value=v))
        last = 0
        for tick, kind, ch, key, vel in sorted(self.events, key=lambda e: (e[0], e[1] == 'note_on')):
            tr.append(mido.Message(kind, channel=ch, note=key, velocity=vel, time=tick-last)); last = tick
        tr.append(mido.MetaMessage('end_of_track', time=TPB*4)); mid.save(path)

# camadas: cada uma escreve um compasso de 4 tempos
def pad(s, ch, t, c, vel, oct_=4):
    for k in chord(c, oct_): s.add(ch, t, 4, k, vel)
def arp(s, ch, t, c, vel, oct_=4, order=(0,1,2,3,2,1,2,1), step=0.5):
    notes = chord(c, oct_); notes = notes + [notes[0] + 12]
    for i, idx in enumerate(order): s.add(ch, t + i*step, step*1.6, notes[idx], vel - (i % 2)*8)
def bass(s, ch, t, c, vel, pattern):
    root = chord(c, 2)[0]
    for start, dur, off in pattern: s.add(ch, t + start, dur, root + off, vel)
def drums(s, t, pattern):
    for key, beats, vel in pattern:
        for b in beats: s.add(9, t + b, 0.2, key, vel)
def melody(s, ch, t, line, vel, shift=0):
    for tok in line.split():
        n, d = tok.split(':'); d = float(d)
        if n != '-': s.add(ch, t, d*0.96, note(n) + shift, vel)
        t += d

# instrumentos por canal: (programa GM, volume, panorama)
def compose(spec):
    s = Song(spec['bpm']); s.programs = spec['inst']
    prog = spec['chords']; length = len(prog) * 4
    for rep in range(spec.get('reps', 3)):
        t0 = rep * length
        for i, c in enumerate(prog):
            spec['bar'](s, t0 + i*4, c, i)
        for ch, start_bar, line, vel, shift in spec.get('melodies', []):
            melody(s, ch, t0 + start_bar*4, line, vel, shift)
    return s, length * 60 / spec['bpm']

def village(s,t,c,i):
    arp(s,0,t,c,62); pad(s,1,t,c,38); bass(s,2,t,c,58,[(0,1.5,0),(2,1.5,7)])
    drums(s,t,[(70,(0.5,1.5,2.5,3.5),30),(54,(1,3),34)])
def forest(s,t,c,i):
    arp(s,0,t,c,48,4,(0,2,1,3,2,3,1,2)); pad(s,1,t,c,40)
    if i % 2 == 0: s.add(3, t+3, 0.5, chord(c,5)[2], 36)
def field(s,t,c,i):
    arp(s,0,t,c,52,3); pad(s,1,t,c,46); bass(s,2,t,c,62,[(0,1,0),(1.5,0.5,0),(2,1,7),(3,1,12)])
    drums(s,t,[(36,(0,2),48),(70,(0.5,1,1.5,2.5,3,3.5),28)]); 
    if i % 4 == 3: s.add(4, t+3, 1, note('D2'), 50)
def night(s,t,c,i):
    arp(s,0,t,c,40,4,(0,1,2,3),1.0); pad(s,1,t,c,34,3); bass(s,2,t,c,36,[(0,4,0)])
def dungeon(s,t,c,i):
    pad(s,1,t,c,44,2); bass(s,2,t,c,50,[(0,3,0),(3,1,1)]); arp(s,0,t,c,30,4,(0,2,1),1.25)
    drums(s,t,[(41,(0,),52),(41,(2.75,),30)])
    if i % 4 == 2: s.add(3, t+1, 3, chord(c,3)[0]+13, 34)
def cave(s,t,c,i):
    pad(s,1,t,c,40,2); arp(s,0,t,c,26,5,(0,3,1),1.33); bass(s,2,t,c,44,[(0,4,0)])
    drums(s,t,[(41,(0,),46),(76,(2.5,) if i % 2 else (1.25,3.75),22)])
    if i % 4 == 1: s.add(3, t, 4, chord(c,3)[0]+1, 24)
def mystery(s,t,c,i):
    arp(s,0,t,c,42,5,(0,2,3,1,2,0),0.66); pad(s,1,t,c,40,3); s.add(3, t, 4, chord(c,4)[0]+6, 22)
def combat(s,t,c,i):
    root = chord(c,3)[0]
    for k,o in enumerate((0,0,12,0,7,0,12,7)): s.add(0, t+k*0.5, 0.4, root+o, 78 if k%2==0 else 62)
    pad(s,1,t,c,50,4); bass(s,2,t,c,80,[(x*0.5,0.45,0) for x in range(8)])
    drums(s,t,[(36,(0,1.5,2,3.25),96),(38,(1,3),88),(42,tuple(x*0.5 for x in range(8)),48)]+([(49,(0,),80)] if i%4==0 else []))
    for k in (0,1.5,3): [s.add(4, t+k, 0.4, n, 72) for n in chord(c,4)]
def boss(s,t,c,i):
    root = chord(c,2)[0]
    for k,o in enumerate((0,0,12,0,0,13,0,12,0,0,12,0,7,8,7,1)): s.add(0, t+k*0.25, 0.22, root+12+o, 88 if k%4==0 else 66)
    pad(s,1,t,c,74,4); pad(s,3,t,c,66,3); bass(s,2,t,c,96,[(0,1,0),(1,0.5,0),(1.5,0.5,0),(2,1,0),(3,1,7)])
    drums(s,t,[(36,(0,0.75,2,2.5,2.75),112),(41,(1,3,3.25,3.5,3.75),104),(38,(1,3),96)]+([(49,(0,),104),(57,(2,),70)] if i%2==0 else []))
    for k in (0,0.75,2): [s.add(4, t+k, 0.6, n, 92) for n in chord(c,3)]
    s.add(5, t, 1.5, root, 100)
def menu(s,t,c,i):
    pad(s,1,t,c,56); arp(s,0,t,c,54,4); bass(s,2,t,c,66,[(0,3,0),(3,1,7)])
    if i >= 4: pad(s,3,t,c,44,4)
    s.add(5, t, 1, chord(c,2)[0], 60); drums(s,t,[(41,(0,),58)]+([(49,(0,),62)] if i==4 else []))
def emotional(s,t,c,i):
    arp(s,0,t,c,48,3); pad(s,1,t,c,38,3); bass(s,2,t,c,44,[(0,4,0)])

HARP, STR, BASS_P, FLUTE, HORN, TIMP = 46, 48, 33, 73, 60, 47
def inst(a, b, c, d, e=61, f=47, m=73):
    return {0:(a,92,54), 1:(b,80,64), 2:(c,88,64), 3:(d,74,80), 4:(e,84,46), 5:(f,96,70), 6:(m,100,68), 9:(0,82,64)}

TRACKS = {
 'menu': dict(bpm=76, reverb=85, inst=inst(46,48,43,52,61,47,60), chords=['Dm','Bb','F','C','Dm','Bb','Gm','A'], bar=menu,
   melodies=[(6,0,'D4:2 A4:2 G4:1 F4:1 D4:2 C4:1.5 F4:.5 A4:2 G4:4',84,0),(6,4,'A4:2 D5:2 C5:1 Bb4:1 F4:2 G4:1.5 Bb4:.5 D5:2 C#5:4',96,0)]),
 'village': dict(bpm=96, reverb=60, inst=inst(24,48,32,73,m=73), chords=['G','D','Em','C','G','C','D','G'], bar=village,
   melodies=[(6,0,'B4:1 D5:1 G5:1.5 F#5:.5 A4:2 D5:2 G4:1 B4:1 E5:1.5 D5:.5 C5:2 E5:2',74,0),(6,4,'D5:1 B4:1 G4:2 E5:1 G5:1 E5:1 C5:1 F#5:1.5 E5:.5 D5:1 A4:1 G5:3 -:1',74,0)]),
 'forest': dict(bpm=72, reverb=90, inst=inst(46,49,43,9,m=68), chords=['Am','F','C','G','Am','Dm','F','E'], bar=forest,
   melodies=[(6,0,'E5:3 C5:1 A4:4 -:2 G4:1 C5:1 D5:3 B4:1',56,0),(6,4,'C5:3 E5:1 F5:2 D5:2 C5:2 A4:2 B4:4',56,0)]),
 'field': dict(bpm=104, reverb=65, inst=inst(45,48,32,0,m=73), chords=['D','A','Bm','G','D','G','Em','A'], bar=field,
   melodies=[(6,0,'F#5:1.5 A5:.5 D5:2 E5:1 C#5:1 A4:2 D5:1 F#5:1 B5:1.5 A5:.5 G5:2 D5:2',72,0),(6,4,'A5:2 F#5:1 D5:1 B4:1 D5:1 G5:2 E5:1.5 G5:.5 B5:2 A5:3 -:1',72,0)]),
 'night': dict(bpm=62, reverb=95, inst=inst(8,49,43,73,m=71), chords=['Em','C','Am','B7','Em','G','Am','Em'], bar=night,
   melodies=[(6,0,'B4:4 G4:2 E4:2 A4:3 C5:1 B4:4',44,0),(6,4,'E5:4 D5:2 B4:2 C5:2 A4:2 E4:4',44,0)]),
 'dungeon': dict(bpm=58, reverb=110, inst=inst(11,44,42,52,m=42), chords=['Cm','Cm','Ab','Gm','Cm','Fm','Ab','G'], bar=dungeon,
   melodies=[(6,2,'Eb3:3 D3:1 C3:4',50,0),(6,6,'C3:2 Eb3:2 D3:4',50,0)]),
 'cave': dict(bpm=50, reverb=127, inst=inst(11,89,43,52,m=73), chords=['Em','Em','C','Em','Am','Em','F','Em'], bar=cave,
   melodies=[(6,2,'B4:2 G4:6 C5:2 B4:6',34,0)]),
 'mystery': dict(bpm=66, reverb=105, inst=inst(8,49,43,92,m=68), chords=['F#m','D','Bm','C#','F#m','Em','D','C#'], bar=mystery,
   melodies=[(6,0,'C#5:3 A4:1 F#5:4 D5:2 B4:2 F4:4',42,0)]),
 'combat': dict(bpm=148, reverb=40, inst=inst(48,49,33,52,61,47,60), chords=['Em','Em','C','D','Em','G','C','B7'], bar=combat,
   melodies=[(6,0,'E4:1.5 G4:.5 B4:2 A4:1 G4:1 E4:2 C5:1.5 B4:.5 G4:2 A4:2 F#4:2',96,0),(6,4,'E5:2 B4:2 D5:1.5 B4:.5 G4:2 C5:1 E5:1 G5:2 F#5:2 D#5:2',100,0)]),
 'boss': dict(bpm=132, reverb=55, inst=inst(48,52,43,53,61,47,57), chords=['Dm','Dm','Bb','A','Dm','Eb','Bb','A'], bar=boss,
   melodies=[(6,0,'D3:3 F3:1 A3:2 Ab3:2 Bb3:3 A3:1 G3:1 F3:1 E3:2',112,0),(6,4,'D4:2 A3:2 Eb4:3 D4:1 F4:2 D4:2 E4:1 C#4:1 A3:2',116,0)]),
 'emotional': dict(bpm=68, reverb=80, inst=inst(0,48,43,73,m=42), chords=['C','Em','F','G','Am','F','Dm','G'], bar=emotional,
   melodies=[(6,0,'E4:3 G4:1 B4:2 G4:2 A4:3 C5:1 B4:4',70,0),(6,4,'C5:2 E5:2 F4:2 A4:2 D5:2 F5:2 D5:4',76,0)]),
}

def render(name, song, reverb, args, rate='96k'):
    with tempfile.TemporaryDirectory() as tmp:
        song.save(f'{tmp}/s.mid', reverb)
        subprocess.run(['fluidsynth','-ni','-q','-g','0.6','-r','44100','-F',f'{tmp}/s.wav',SF2,f'{tmp}/s.mid'],check=True,stderr=subprocess.DEVNULL)
        # ganho único calculado sobre o arquivo todo, para o loop não "respirar"
        r = subprocess.run(['ffmpeg','-i',f'{tmp}/s.wav','-af','volumedetect','-f','null','-'],capture_output=True,text=True).stderr
        mean = float(r.split('mean_volume:')[1].split()[0])
        chain = f'volume={-19-mean:.1f}dB,alimiter=limit=0.95'
        subprocess.run(['ffmpeg','-v','error','-y','-i',f'{tmp}/s.wav','-af',chain,*args,'-b:a',rate,str(OUT/f'{name}.mp3')],check=True)

PAD = 0.5
manifest = {}
for name, spec in TRACKS.items():
    song, loop = compose(spec)
    # trecho do meio: a cauda do fim já soa no começo, então a emenda não aparece
    render(name, song, spec['reverb'], ['-ss', f'{loop-PAD:.4f}', '-t', f'{loop+2*PAD:.4f}'])
    manifest[name] = {'start': PAD, 'end': round(PAD + loop, 4)}

for name, bpm, line, chords, vel in [
    ('victory', 112, 'G4:.5 C5:.5 E5:.5 G5:1.5 E5:.5 F5:.5 G5:3', ['C','F','C'], 100),
    ('defeat', 60, 'A4:1.5 G4:.5 F4:1 E4:1 D4:4', ['Dm','Bb','Dm'], 70)]:
    s = Song(bpm); s.programs = inst(48,48,43,52,61,47,61)
    melody(s,6,0,line,vel); 
    for i,c in enumerate(chords): [s.add(1,i*2.5,2.5 if i<2 else 3.5,k,vel-30) for k in chord(c,3)]
    s.add(5,0,1,note('C2') if name=='victory' else note('D2'),vel)
    render(name, s, 80, [])
    manifest[name] = None
(OUT/'manifest.json').write_text(json.dumps(manifest))
for n,v in manifest.items(): print(n, v)
