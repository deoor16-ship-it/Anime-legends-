"""Gera public/audio/sfx a partir de sons CC0 (github.com/lavenderdotpet/CC0-Public-Domain-Sounds).
Uso: python3 tools/audio/build_sfx.py <pasta-da-biblioteca>"""
import json, subprocess, sys
from pathlib import Path

LIB = Path(sys.argv[1]); OUT = Path(__file__).resolve().parents[2] / 'public/audio/sfx'
OUT.mkdir(parents=True, exist_ok=True)
K, R, G = 'kenney_impactsounds/Audio/', 'kenney_rpgaudio/Audio/', '80-CC0-RPG-SFX/'
C, H, W = '80-CC0-creature-SFX/', '100-cc0-sfx-2/sfx100v2_', 'Micro Pack - Organic Wooshes/'

def kenney(name, n=5): return [f'{K}{name}_{i:03d}.ogg' for i in range(n)]
def num(prefix, ids): return [f'{prefix}{i:02d}.ogg' for i in ids]

# nome -> (arquivos, filtro ffmpeg para dar identidade própria)
BANK = {
  'swing_light': ([W+f'Swish {i}.wav' for i in (1,2,3,4)], 'asetrate=48000*1.15,aresample=44100'),
  'swing_katana': ([W+f'Classic Swish {i}.wav' for i in (1,2,3)], 'highpass=f=500,treble=g=5'),
  'swing_heavy': ([W+f'Swish {i}.wav' for i in (5,6)] + [W+'Thunk 1.wav'], 'asetrate=44100*0.62,aresample=44100,bass=g=7'),
  'swing_spear': ([W+f'Whistle {i}.wav' for i in (1,2,3)], 'highpass=f=250'),
  'swing_dual': ([W+f'Combo {i}.wav' for i in (1,2,3)], 'asetrate=48000*1.1,aresample=44100'),
  'bow': ([W+f'Twirl Smol {i}.wav' for i in (1,2,3)], 'highpass=f=700'),
  'blade_hit': (num(G+'blade_',(1,2,3)) + [R+'knifeSlice.ogg', R+'chop.ogg'], ''),
  'heavy_hit': (kenney('impactMetal_heavy'), 'asetrate=44100*0.8,aresample=44100,bass=g=6'),
  'blunt_hit': (kenney('impactPunch_heavy'), ''),
  'flesh_hit': (kenney('impactSoft_heavy'), ''),
  'armor_hit': (kenney('impactPlate_heavy'), ''),
  'clash': (kenney('impactMetal_medium'), 'treble=g=4,aecho=0.8:0.6:22:0.25'),
  'block': (kenney('impactPlate_medium'), 'bass=g=4'),
  'crit': (kenney('impactBell_heavy'), 'asetrate=44100*1.3,aresample=44100'),
  'ground': (kenney('impactMining') + num(G+'stones_',(1,2)), 'bass=g=8'),
  'break_wood': (kenney('impactPlank_medium'), ''),
  'break_glass': (kenney('impactGlass_heavy'), ''),
  'step_grass': (kenney('footstep_grass'), ''), 'step_stone': (kenney('footstep_concrete'), ''),
  'step_wood': (kenney('footstep_wood'), ''), 'step_snow': (kenney('footstep_snow'), ''),
  'step_sand': (kenney('footstep_carpet'), 'highpass=f=350'),
  'step_water': (num(H+'footstep_wet_',(1,2,3)), ''),
  'armor_move': ([R+'metalClick.ogg', R+'beltHandle1.ogg', R+'beltHandle2.ogg', R+'clothBelt.ogg'], ''),
  'cloth': ([f'{R}cloth{i}.ogg' for i in (1,2,3,4)], ''),
  'fire': (num(G+'spell_fire_', range(1,8)), ''),
  'magic': (num(G+'spell_',(1,2)), ''),
  'ice': (kenney('impactGlass_medium'), 'asetrate=44100*1.25,aresample=44100,aecho=0.8:0.7:35|61:0.4|0.25'),
  'thunder': ([H+'thunder_01.ogg'], 'atrim=0:2.6,afade=t=out:st=1.8:d=0.8'),
  'zap': (num(C+'bug_',(1,2,3)), 'asetrate=44100*2.1,aresample=44100,highpass=f=1200,acrusher=bits=6:mix=0.5'),
  'charge': (num(G+'spell_fire_',(2,4)), 'areverse,asetrate=44100*0.8,aresample=44100,afade=t=in:d=0.3'),
  'aura': (num(G+'item_gem_',(1,2)), 'asetrate=44100*0.55,aresample=44100,aecho=0.8:0.8:90|160:0.5|0.35'),
  'boom': (kenney('impactMetal_heavy',2) + num(G+'stones_',(3,4)), 'asetrate=44100*0.45,aresample=44100,bass=g=10,aecho=0.8:0.8:70:0.4'),
  'coins': (num(G+'item_coins_',(1,2,3,4)), ''), 'gem': (num(G+'item_gem_',(3,4)), ''),
  'door': ([f'{R}doorOpen_{i}.ogg' for i in (1,2)], ''), 'book': ([f'{R}bookFlip{i}.ogg' for i in (1,2,3)], ''),
  # monstros: (alerta, ataque, dor, morte) de cada espécie
  'mon_slime_alert': (num(G+'creature_slime_',(1,2)), 'asetrate=44100*0.85'),
  'mon_slime_attack': (num(G+'creature_slime_',(3,4)), 'asetrate=44100*1.15'),
  'mon_slime_hurt': (num(G+'creature_slime_',(2,3)), 'asetrate=44100*1.4'),
  'mon_slime_die': (num(G+'creature_slime_',(4,1)), 'asetrate=44100*0.6,aecho=0.8:0.6:60:0.3'),
  'mon_wolf_alert': ([C+'howl.ogg'], ''),
  'mon_wolf_attack': (num(C+'barking_',(1,2)), 'asetrate=44100*0.85,bass=g=4'),
  'mon_wolf_hurt': (num(C+'barking_',(2,1)), 'asetrate=44100*1.45'),
  'mon_wolf_die': ([C+'howl.ogg'], 'asetrate=44100*1.35,atrim=0:1.1,afade=t=out:st=0.6:d=0.5'),
  'mon_goblin_alert': (num(C+'grunt_',(1,2)), 'asetrate=44100*1.5'),
  'mon_goblin_attack': (num(C+'grunt_',(3,4,5)), 'asetrate=44100*1.35'),
  'mon_goblin_hurt': (num(C+'hurt_',(1,2,3)), 'asetrate=44100*1.4'),
  'mon_goblin_die': (num(C+'scream_',(1,)), 'asetrate=44100*1.35'),
  'mon_goblin_archer_alert': (num(C+'spit_',(1,2)), 'asetrate=44100*1.2'),
  'mon_goblin_archer_attack': ([W+'Twirl Smol 1.wav', W+'Twirl Smol 2.wav'], 'highpass=f=600'),
  'mon_goblin_archer_hurt': (num(C+'hurt_',(4,5)), 'asetrate=44100*1.75'),
  'mon_goblin_archer_die': (num(C+'scream_',(2,)), 'asetrate=44100*1.65'),
  'mon_ruin_guardian_alert': (num(C+'troll_',(1,)) + num(G+'stones_',(1,)), 'asetrate=44100*0.65,aecho=0.8:0.7:80:0.3'),
  'mon_ruin_guardian_attack': (num(G+'stones_',(2,3,4)), 'asetrate=44100*0.7,bass=g=9'),
  'mon_ruin_guardian_hurt': (num(C+'troll_',(2,3)), 'asetrate=44100*0.72'),
  'mon_ruin_guardian_die': (num(G+'stones_',(1,4)), 'asetrate=44100*0.45,bass=g=10,aecho=0.8:0.8:90|170:0.4|0.25'),
  'mon_void_guardian_alert': (num(C+'alien_',(1,2)), 'asetrate=44100*0.7,aecho=0.8:0.85:110|210:0.5|0.35'),
  'mon_void_guardian_attack': (num(C+'alien_',(3,4)), 'asetrate=44100*0.9,aecho=0.8:0.7:45:0.4'),
  'mon_void_guardian_hurt': (num(C+'weird_',(1,2,3)), 'asetrate=44100*0.8,aecho=0.8:0.7:60:0.35'),
  'mon_void_guardian_die': (num(C+'alien_',(5,6)), 'asetrate=44100*0.5,areverse,aecho=0.8:0.85:130|260:0.5|0.3'),
  'mon_boss_guardian_alert': (num(G+'creature_roar_',(1,)), 'asetrate=44100*0.62,bass=g=8,aecho=0.8:0.85:140|290:0.45|0.3'),
  'mon_boss_guardian_attack': (num(G+'creature_roar_',(2,3)), 'asetrate=44100*0.82,bass=g=5'),
  'mon_boss_guardian_hurt': (num(C+'monster_',(3,4)), 'asetrate=44100*0.6,bass=g=6'),
  'mon_boss_guardian_die': (num(G+'creature_die_',(1,)), 'asetrate=44100*0.55,aecho=0.8:0.9:180|360:0.5|0.35'),
}
# movimento: cada ação mistura camadas num só som
def mix(name, layers, n=3):
    global manifest
    for i in range(n):
        args, chains = [], []
        for j, (files, fx, vol, delay) in enumerate(layers):
            args += ['-i', str(LIB / files[i % len(files)])]
            chains.append(f'[{j}:a]{fx + "," if fx else ""}aresample=44100,aformat=channel_layouts=mono,volume={vol},adelay={delay}[a{j}]')
        graph = ';'.join(chains) + ';' + ''.join(f'[a{j}]' for j in range(len(layers))) + f'amix=inputs={len(layers)}:duration=longest:normalize=0,alimiter=limit=0.8'
        subprocess.run(['ffmpeg','-v','error','-y',*args,'-filter_complex',graph,'-ac','1','-b:a','64k',str(OUT / f'{name}_{i}.mp3')], check=True)
    manifest[name] = n
cloth = [f'{R}cloth{i}.ogg' for i in (1,2,3,4)]
air = [W + f'Swish {i}.wav' for i in (1,2,3)]
soft, step = kenney('impactSoft_medium'), kenney('footstep_concrete')

manifest = {}
mix('move_jump', [(air, 'asetrate=44100*0.85', 0.7, 0), (cloth, '', 0.9, 0), (step, 'highpass=f=300', 0.6, 0)])
mix('move_roll', [(cloth, 'asetrate=44100*0.8', 1.0, 0), (soft, '', 0.55, 90), (cloth[1:] + cloth[:1], '', 0.8, 220), (air, 'asetrate=44100*0.7', 0.35, 0)])
mix('move_land', [(soft, 'bass=g=5', 0.9, 0), (step, '', 0.9, 0), (cloth, '', 0.5, 30)])
# loops ambientes: inteiros, sem cortar silêncio nem nivelar
for name, src in [('loop_water', H + 'loop_water_01.ogg')]:
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(LIB / src),'-ac','1','-b:a','64k',str(OUT / f'{name}_0.mp3')], check=True); manifest[name] = 1
# fogueira: estalos aleatórios sobre um sopro grave (sintetizado aqui)
subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','aevalsrc=random(0)*gt(random(1)\\,0.9993)*2+random(2)*0.03:d=6:s=44100','-af','highpass=f=180,lowpass=f=5000,alimiter=limit=0.8','-b:a','64k',str(OUT / 'loop_fire_0.mp3')], check=True); manifest['loop_fire'] = 1
for name, (files, extra) in BANK.items():
    manifest[name] = 0
    for f in files:
        src = LIB / f
        if not src.exists(): print('falta', f); continue
        out = OUT / f'{name}_{manifest[name]}.mp3'
        chain = ','.join(x for x in [extra, 'silenceremove=start_periods=1:start_threshold=-50dB', 'atrim=0:3.2', 'aresample=44100', 'alimiter=limit=0.9'] if x)
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(src),'-af',chain,'-ac','1','-ar','44100','-b:a','64k',str(out)], check=True)
        # nivela o pico em -3 dB
        r = subprocess.run(['ffmpeg','-i',str(out),'-af','volumedetect','-f','null','-'],capture_output=True,text=True).stderr
        peak = float(r.split('max_volume:')[1].split()[0])
        tmp = out.with_suffix('.tmp.mp3')
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(out),'-af',f'volume={-3-peak}dB','-b:a','64k',str(tmp)],check=True)
        tmp.replace(out); manifest[name] += 1
(OUT / 'manifest.json').write_text(json.dumps(manifest))
print(len(manifest), 'grupos,', sum(manifest.values()), 'arquivos')
