import React, { useEffect } from 'react';
import { SaveGameData } from '../types/game';
import { Title3DBackdrop } from './Title3DBackdrop';

interface TitleScreenProps {
  existingSave: SaveGameData | null;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  existingSave,
  onStartNew,
  onContinue,
  onOpenSettings,
  onOpenCredits,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (existingSave) {
          onContinue();
        } else {
          onStartNew();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [existingSave, onContinue, onStartNew]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden bg-[#0b0f17]">
      {/* Key-Art Backdrop */}
      <img
        src="/src/assets/images/title_bg_1794792057702.jpg"
        alt="Deoor observando a Floresta de Eldoria e suas ruínas antigas"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      {/* 3D Floating Crystal & Twin Blades Backdrop */}
      <Title3DBackdrop />
      {/* Left-third contrast scrim for typography legibility over negative space */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[5]"
        style={{
          background:
            'linear-gradient(95deg, rgba(8,11,19,0.92) 0%, rgba(8,11,19,0.74) 38%, rgba(8,11,19,0.18) 72%, rgba(8,11,19,0.35) 100%)',
        }}
      />

      {/* Main Left-Third Focal Lockup & Actions */}
      <main className="relative z-20 flex flex-1 items-center px-6 sm:px-14 lg:px-20">
        <div className="max-w-lg w-full">
          {/* Custom Inline SVG Emblem Lockup */}
          <div className="mb-8">
            <svg
              viewBox="0 0 460 118"
              className="w-full max-w-[420px] drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
              role="img"
              aria-label="ANIME LEGENDS — Crônicas de Eldoria"
            >
              {/* Crossed Crimson & Silver Crest */}
              <path
                d="M28 18 L48 54 L28 90 L8 54 Z"
                fill="#111827"
                stroke="#e2e8f0"
                strokeWidth="2"
              />
              <path d="M28 24 L40 54 L28 84 L16 54 Z" fill="#dc2626" />
              <path d="M28 12 L28 96" stroke="#f8fafc" strokeWidth="2" />
              <path d="M12 54 L44 54" stroke="#f8fafc" strokeWidth="1.5" />

              {/* Title Typography */}
              <text
                x="66"
                y="56"
                fill="#f8fafc"
                fontFamily="Cinzel, Georgia, serif"
                fontWeight="800"
                fontSize="40"
                letterSpacing="3"
              >
                ANIME
              </text>
              <text
                x="66"
                y="94"
                fill="#ef4444"
                fontFamily="Cinzel, Georgia, serif"
                fontWeight="800"
                fontSize="36"
                letterSpacing="5"
              >
                LEGENDS
              </text>
              <line x1="66" y1="104" x2="340" y2="104" stroke="#cbd5e1" strokeOpacity="0.45" strokeWidth="1.5" />
            </svg>
            <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-md leading-relaxed">
              Explore Eldoria como Deoor, domine armas e maestrias, desperte Stands e enfrente a Ruptura.
            </p>
          </div>

          {/* Primary & Secondary Menu Actions */}
          <div className="flex flex-col gap-3 max-w-xs">
            {existingSave ? (
              <>
                <button
                  type="button"
                  data-start="true"
                  onClick={onContinue}
                  className="group flex items-center justify-between px-6 py-3.5 rounded-md bg-red-600 hover:bg-red-500 text-white font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap shadow-[0_6px_20px_rgba(220,38,38,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
                >
                  <span>Continuar Jornada</span>
                  <span className="text-xs text-red-100 font-mono-num">
                    Nv.{existingSave.progress.level} · {existingSave.progress.coins}m
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onStartNew}
                  className="px-6 py-3 rounded-md bg-slate-900/90 hover:bg-slate-800 border border-slate-600/70 text-slate-100 font-medium text-left transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
                >
                  Iniciar Nova Jornada
                </button>
              </>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={onStartNew}
                className="px-6 py-4 rounded-md bg-red-600 hover:bg-red-500 text-white font-semibold tracking-wide text-base transition-colors cursor-pointer whitespace-nowrap shadow-[0_8px_24px_rgba(220,38,38,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
              >
                Iniciar Jornada
              </button>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenSettings}
                className="flex-1 px-4 py-2.5 rounded-md bg-slate-900/85 hover:bg-slate-800 border border-slate-700/80 text-slate-200 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Configurações
              </button>
              <button
                type="button"
                onClick={onOpenCredits}
                className="flex-1 px-4 py-2.5 rounded-md bg-slate-900/85 hover:bg-slate-800 border border-slate-700/80 text-slate-200 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Créditos
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Single flat borderless bottom control hint line */}
      <footer className="relative z-20 px-6 sm:px-14 lg:px-20 pb-5">
        <p className="text-xs text-slate-400 tracking-wide">
          WASD Mover · J / Clique Atacar · Espaço Esquivar · F Interagir · 1 Especial · Q Stand · E Fruta · I Inventário
        </p>
      </footer>
    </div>
  );
};
