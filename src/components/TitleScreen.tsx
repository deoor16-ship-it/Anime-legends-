import React, { useEffect } from 'react';
import { Coins, Flame, ScrollText, Settings, User } from 'lucide-react';
import eldoriaMenuBg from '../assets/images/eldoria_menu_clean_1798545837455.jpg';
import { SaveGameData } from '../types/game';
import {
  EldoriaButton,
  EldoriaControlsBar,
  EldoriaTitleLogo,
} from './MenuThemePrimitives';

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
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT') return;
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
    <div className="title-screen fixed inset-0 z-30 flex flex-col justify-between overflow-hidden bg-[#080d16]">
      {/* Clean text-free Eldoria key-art backdrop based on user's chosen art direction */}
      <img
        src={eldoriaMenuBg}
        alt="Deoor em um penhasco observando as ruínas cristalinas de Eldoria sob o portal da Ruptura"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center select-none"
      />

      {/* Atmospheric left-third contrast scrim keeping hero, Stand & Rift bright */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[5] bg-[#060b14]/52 sm:bg-transparent"
        style={{
          backgroundImage:
            'linear-gradient(94deg, rgba(7,12,22,0.88) 0%, rgba(7,12,22,0.68) 32%, rgba(7,12,22,0.12) 60%, rgba(7,12,22,0.18) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[6] h-28 bg-gradient-to-t from-[#060b14]/85 via-[#060b14]/35 to-transparent"
      />

      {/* Left-Third Focal Logo & Actions */}
      <main className="relative z-20 flex flex-1 items-center px-6 sm:px-12 lg:px-20">
        <div className="w-full max-w-[440px]">
          <EldoriaTitleLogo />

          <p className="mt-5 max-w-[390px] text-sm sm:text-[15px] leading-relaxed text-[#e2ecf5] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
            Explore Eldoria como Deoor, domine armas e maestrias, desperte Stands e enfrente a Ruptura.
          </p>

          {/* Primary, Secondary & Utility Actions */}
          <div className="mt-7 flex flex-col gap-3 w-full max-w-[404px]">
            {existingSave ? (
              <>
                <EldoriaButton
                  variant="ember"
                  size="lg"
                  ornateFlares
                  data-start="true"
                  onClick={onContinue}
                  className="w-full"
                >
                  <span>Continuar Jornada</span>
                  <span className="mt-1 flex items-center justify-center gap-2 font-sans text-[11px] font-medium normal-case tracking-normal text-[#ffe8cc]/92">
                    <span className="inline-flex items-center gap-1 font-mono-num">
                      <Flame className="h-3 w-3 shrink-0 text-[#ffcf87]" />
                      Nv. {existingSave.progress.level}
                    </span>
                    <span aria-hidden="true" className="opacity-65">·</span>
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3 w-3 shrink-0 text-[#ffe0b8]" />
                      Deoor
                    </span>
                    <span aria-hidden="true" className="opacity-65">·</span>
                    <span className="inline-flex items-center gap-1 font-mono-num">
                      <Coins className="h-3 w-3 shrink-0 text-[#ffd27d]" />
                      {existingSave.progress.coins} G
                    </span>
                  </span>
                </EldoriaButton>

                <EldoriaButton
                  variant="frost"
                  size="lg"
                  onClick={onStartNew}
                  className="w-full"
                >
                  <span>Iniciar Nova Jornada</span>
                </EldoriaButton>
              </>
            ) : (
              <EldoriaButton
                variant="ember"
                size="lg"
                ornateFlares
                data-start="true"
                onClick={onStartNew}
                className="w-full py-4"
              >
                <span>Iniciar Jornada</span>
              </EldoriaButton>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <EldoriaButton
                variant="slate"
                size="sm"
                onClick={onOpenSettings}
                className="px-3 py-2.5 whitespace-nowrap tracking-[0.08em]"
              >
                <Settings className="h-3.5 w-3.5 shrink-0 text-[#dceafa]" />
                <span>Configurações</span>
              </EldoriaButton>
              <EldoriaButton
                variant="slate"
                size="sm"
                onClick={onOpenCredits}
                className="px-3 py-2.5 whitespace-nowrap tracking-[0.08em]"
              >
                <ScrollText className="h-3.5 w-3.5 shrink-0 text-[#dceafa]" />
                <span>Créditos</span>
              </EldoriaButton>
            </div>
          </div>
        </div>
      </main>

      {/* Sleek bottom keyboard hints strip */}
      <EldoriaControlsBar />
    </div>
  );
};
