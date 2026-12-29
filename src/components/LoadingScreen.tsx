import React, { useEffect, useState } from 'react';
import eldoriaMenuBg from '../assets/images/eldoria_menu_clean_1798545837455.jpg';
import { EldoriaDiamondCrest, EldoriaTitleLogo } from './MenuThemePrimitives';

const LOADING_TIPS: string[] = [
  'Segure Q para se transformar no seu Stand e ampliar sua duração com o nível.',
  'Converse com Borin na Vila de Valdora para forjar e evoluir suas armas.',
  'Use K ou Espaço para esquivar com invulnerabilidade durante ataques pesados.',
  'Explore o Bosque de Bambu e Sakura em busca de baús antigos e atalhos.',
  'A Lua Vermelha desperta a cada dez noites, fortalecendo monstros e recompensas.',
  'Alternar a câmera com N permite jogar em 3ª pessoa ou em 1ª pessoa livre.',
];

interface LoadingScreenProps {
  /** 0..100 numeric completion */
  progress: number;
  /** Real loading phase description */
  stage: string;
  /** Fade out gracefully once ready */
  fading?: boolean;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  progress,
  stage,
  fading = false,
}) => {
  const [tipIndex, setTipIndex] = useState(0);
  const pct = Math.max(0, Math.min(100, Math.round(progress)));

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % LOADING_TIPS.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Carregando Eldoria: ${pct}%`}
      data-testid="loading-screen"
      className={`fixed inset-0 z-[60] flex flex-col items-center justify-between overflow-hidden bg-[#080d16] transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Shared clean Eldoria key-art backdrop with atmospheric depth */}
      <img
        src={eldoriaMenuBg}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center scale-105 opacity-42"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(16,28,48,0.48) 0%, rgba(7,12,22,0.88) 65%, rgba(5,8,15,0.96) 100%)',
        }}
      />

      {/* Top subtle filigree rule */}
      <div className="relative z-10 w-full px-8 pt-8 flex items-center justify-center">
        <div className="h-px w-full max-w-3xl bg-gradient-to-r from-transparent via-[#8ebae0]/40 to-transparent" />
      </div>

      {/* Center crest + rotating arcane rings + title lockup */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <div className="relative mb-6 flex h-36 w-36 items-center justify-center">
          {/* Outer frost-blue arcane ring */}
          <svg
            viewBox="0 0 160 160"
            className="absolute inset-0 h-full w-full animate-[spin_14s_linear_infinite] motion-reduce:animate-none opacity-75"
            aria-hidden="true"
          >
            <circle
              cx="80"
              cy="80"
              r="72"
              fill="none"
              stroke="#7bc2ed"
              strokeWidth="1.2"
              strokeDasharray="18 10 4 10"
            />
            <circle cx="80" cy="8" r="2.5" fill="#c9eeff" />
            <circle cx="80" cy="152" r="2.5" fill="#c9eeff" />
          </svg>
          {/* Inner ember-gold counter-rotating ring */}
          <svg
            viewBox="0 0 160 160"
            className="absolute inset-2 h-[calc(100%-16px)] w-[calc(100%-16px)] animate-[spin_9s_linear_infinite_reverse] motion-reduce:animate-none opacity-85"
            aria-hidden="true"
          >
            <circle
              cx="80"
              cy="80"
              r="62"
              fill="none"
              stroke="#f0b768"
              strokeWidth="1.4"
              strokeDasharray="28 14"
            />
          </svg>
          <div className="relative animate-pulse motion-reduce:animate-none">
            <EldoriaDiamondCrest size={66} />
          </div>
        </div>

        <EldoriaTitleLogo compact showCrest={false} />

        {/* Progress Bar Panel */}
        <div className="mt-9 w-[min(88vw,448px)] space-y-2.5">
          <div className="flex items-baseline justify-between gap-4 text-xs sm:text-sm">
            <span className="truncate font-medium tracking-wide text-[#d4e2f0]">
              {stage}
            </span>
            <span className="font-mono-num font-bold tracking-wider text-[#f5cf93]">
              {pct}%
            </span>
          </div>

          <div className="relative h-3.5 w-full overflow-hidden rounded-sm border border-[#96c5e8]/60 bg-[#070d18]/90 p-[2px] shadow-[0_0_24px_rgba(10,20,38,0.85),inset_0_1px_3px_rgba(0,0,0,0.9)]">
            <div
              className="relative h-full rounded-[1px] bg-gradient-to-r from-[#8b281f] via-[#d95e33] to-[#ffd27d] transition-[width] duration-300 ease-out shadow-[0_0_14px_rgba(244,158,66,0.65)]"
              style={{ width: `${pct}%` }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-white/40"
              />
              {pct > 2 && pct < 100 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-0 h-5 w-2 -translate-y-1/2 translate-x-1/2 rounded-full bg-[#fff7dc] blur-[2px]"
                />
              )}
            </div>
          </div>

          {/* Ornamental divider dot row */}
          <div className="flex items-center justify-center gap-2 pt-1">
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#e8b974]/60" />
            <span className="h-1.5 w-1.5 rotate-45 bg-[#7cc4ef]/80" />
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#e8b974]/60" />
          </div>
        </div>
      </div>

      {/* Bottom tip strip */}
      <footer className="relative z-10 w-full border-t border-[#8bb5d9]/25 bg-[#070c16]/82 backdrop-blur-md px-6 py-4 text-center">
        <p className="mx-auto max-w-2xl text-xs sm:text-sm text-[#c4d6e8] tracking-wide">
          <span className="mr-2 font-display font-bold uppercase tracking-[0.14em] text-[#f3c782]">
            Dica:
          </span>
          {LOADING_TIPS[tipIndex]}
        </p>
      </footer>
    </div>
  );
};
