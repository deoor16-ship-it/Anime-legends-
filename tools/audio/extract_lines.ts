/** Lista as falas do jogo (diálogos, saudações e frases de combate) para o gerador de vozes. */
import { readFileSync } from 'node:fs';
import { voiceHash, voiceIdFor, voiceSentences, type VoiceId } from '../../src/game/audio/voiceKey';
import { BARKS } from '../../src/game/audio/barks';

const lines = new Map<string, { voice: VoiceId; hash: string; text: string }>();
const add = (voice: VoiceId, text: string) => {
  for (const s of voiceSentences(text)) lines.set(`${voice}/${voiceHash(s)}`, { voice, hash: voiceHash(s), text: s });
};

// o texto vem depois de quem fala (speaker: '...' nos diálogos, npcId === '...' nas rotinas)
const TOKEN = /(?:speaker:\s*'([^']+)')|(?:npcId === '(\w+)')|(?:\b(?:text|greetingLine):)/g;
const STRING = /'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
for (const file of ['src/data/quests.ts', 'src/game/world/NpcScheduleSystem.ts']) {
  const source = readFileSync(file, 'utf8');
  let speaker = '';
  for (const m of source.matchAll(TOKEN)) {
    if (m[1] || m[2]) {
      speaker = m[1] ?? m[2];
      continue;
    }
    // o valor vai até a próxima propriedade ou o fim do objeto
    const rest = source.slice(m.index + m[0].length);
    const value = rest.slice(0, rest.search(/,\s*\n\s*(?:\w+\??:|\})|\n\s*\};/));
    for (const [, single, template] of value.matchAll(STRING)) {
      const text = (single ?? template).replace(/\$\{[^}]*\}/g, '0').replace(/\\(.)/g, '$1');
      // a última rotina, fora de qualquer if, é a genérica
      if (text.includes(' ')) add(voiceIdFor(/ressonância do seu espírito/.test(text) ? 'núcleo' : speaker), text);
    }
  }
}
for (const [voice, groups] of Object.entries(BARKS)) for (const list of Object.values(groups!)) for (const t of list) {
  // gritos e falas de cena são tocados inteiros, sem separar as frases
  lines.set(`${voice}/${voiceHash(t)}`, { voice: voice as VoiceId, hash: voiceHash(t), text: t });
}
console.log(JSON.stringify([...lines.values()]));
