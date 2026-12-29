import React from 'react';
import { PORTRAITS } from '../data/quests';

interface StandCutInOverlayProps {
  standName: string;
  ultimateName: string;
  color: number;
}

export const StandCutInOverlay: React.FC<StandCutInOverlayProps> = ({
  standName,
  ultimateName,
  color,
}) => {
  const hexColor = `#${color.toString(16).padStart(6, '0')}`;

  return (
    <div
      data-testid="stand-cutin-overlay"
      className="pointer-events-none fixed top-14 sm:top-16 right-2.5 sm:right-5 z-40 w-60 sm:w-72 overflow-hidden"
    >
      {/* Compact JoJo corner summon card (top-right) */}
      <div
        className="relative rounded-l-xl rounded-r-md border-r-4 border-y-2 border-l-2 shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'rgba(13, 10, 22, 0.94)',
          borderColor: hexColor,
          boxShadow: `0 8px 26px ${hexColor}66`,
        }}
      >
        <div
          className="absolute inset-0 opacity-22 pointer-events-none"
          style={{
            backgroundImage: `repeating-linear-gradient(-25deg, ${hexColor} 0px, ${hexColor} 4px, transparent 4px, transparent 16px)`,
          }}
        />

        <span
          className="absolute right-2 top-1 text-xs font-black tracking-widest select-none"
          style={{ color: '#c084fc', textShadow: '1px 1px 0 #140824' }}
        >
          ゴゴゴゴ
        </span>
        <span
          className="absolute right-2 bottom-1 text-[10px] font-black tracking-wider select-none opacity-85"
          style={{ color: '#fde047', textShadow: '1px 1px 0 #140824' }}
        >
          バァーン
        </span>

        <div className="relative z-10 flex items-center gap-2.5 px-2.5 py-2 pr-8">
          <div
            className="h-11 w-11 shrink-0 overflow-hidden rounded-md border-2 shadow-md"
            style={{ borderColor: '#facc15' }}
          >
            <img
              src={PORTRAITS.deoor}
              alt="Deoor Invocação"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover scale-110"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-amber-300">
              <span>STAND INVOCADO</span>
              <span className="text-purple-300">ドド</span>
            </div>
            <h2
              className="font-display text-sm sm:text-base font-black uppercase tracking-wide text-white truncate"
              style={{
                textShadow: `2px 2px 0 ${hexColor}, 3px 3px 0 #090612`,
              }}
            >
              「{standName.toUpperCase()}」
            </h2>
            <p className="text-[10px] font-semibold text-amber-200 truncate">
              {ultimateName}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
