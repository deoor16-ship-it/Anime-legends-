import type { VoiceId } from './voiceKey';

export type BarkKind = 'attack' | 'heavy' | 'hurt' | 'skill' | 'ultimate' | 'stand' | 'enemy' | 'victory' | 'defeat' | 'intro';

/** Gritos e frases curtas. Cada entrada vira um arquivo de voz. */
export const BARKS: Partial<Record<VoiceId, Partial<Record<BarkKind, string[]>>>> = {
  deoor: {
    attack: ['Há!', 'Hyá!', 'Toma!', 'Agora!'],
    heavy: ['Caia!', 'Sinta o peso!', 'Raaah!'],
    hurt: ['Ugh!', 'Argh!', 'Tsc!'],
    skill: ['Não vai escapar!', 'Sinta o meu poder!'],
    ultimate: ['Este é o fim!', 'Acabou para você!'],
    stand: ['Apareça, meu Stand!', 'Lute comigo!'],
    victory: ['Acabou. Valdora está segura.', 'Mais um que cai.'],
    defeat: ['Ainda não acabou...'],
  },
  boss: {
    intro: ['Você ousa me desafiar?', 'Este mundo pertence ao Vazio.'],
    enemy: ['Ajoelhe-se!', 'Sua luz vai se apagar!'],
    defeat: ['Impossível... a Ruptura... não termina aqui.'],
  },
  boss_storm: {
    intro: ['Ouça o trovão. Ele anuncia o seu fim.', 'Nenhum mortal atravessa a minha tempestade.'],
    defeat: ['Os céus... se calaram.'],
  },
  boss_sovereign: {
    intro: ['Todos os Stands se curvam a mim.', 'Mostre-me o seu espírito, criança.'],
    defeat: ['O trono... está vazio.'],
  },
  boss_ice: {
    intro: ['Silêncio. O gelo eterno não perdoa.', 'Seu sangue vai congelar aqui.'],
    defeat: ['O inverno... se desfaz.'],
  },
  boss_titan: {
    intro: ['Pequeno demais para me derrubar.', 'A obsidiana vai ser o seu túmulo.'],
    defeat: ['A pedra... se partiu.'],
  },
  boss_flame: {
    intro: ['Queime diante da chama primordial!', 'Das cinzas ninguém retorna.'],
    defeat: ['Minha chama... se apaga.'],
  },
};
