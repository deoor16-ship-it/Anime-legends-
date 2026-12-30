import type { VoiceId } from './voiceKey';

export type BarkKind = 'attack' | 'heavy' | 'hurt' | 'dodge' | 'jump' | 'skill' | 'ultimate' | 'stand' | 'enemy' | 'victory' | 'defeat' | 'intro';

/** Gritos e frases curtas. Cada entrada vira um arquivo de voz. */
export const BARKS: Partial<Record<VoiceId, Partial<Record<BarkKind, string[]>>>> = {
  deoor: {
    attack: ['Há!', 'Hyá!', 'Toma!', 'Agora!'],
    heavy: ['Caia!', 'Sinta o peso!', 'Raaah!'],
    hurt: ['Ugh!', 'Argh!', 'Tsc!'],
    dodge: ['Ôpa!', 'Hup!'],
    jump: ['Hop!', 'Hup!'],
    skill: ['Não vai escapar!', 'Sinta o meu poder!'],
    ultimate: ['Este é o fim!', 'Acabou para você!'],
    stand: ['Apareça, meu Stand!', 'Lute comigo!'],
    enemy: ['Inimigos à frente.', 'Venham!'],
    victory: ['Acabou. Valdora está segura.', 'Mais um que cai.'],
    defeat: ['Ainda não acabou...'],
  },
  boss: {
    intro: ['Você ousa me desafiar?', 'Este mundo pertence ao Vazio.'],
    enemy: ['Ajoelhe-se!', 'Sua luz vai se apagar!'],
    defeat: ['Impossível... a Ruptura... não termina aqui.'],
  },
};
