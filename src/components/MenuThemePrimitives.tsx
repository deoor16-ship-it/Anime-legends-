import React from 'react';

export const EldoriaDiamondCrest: React.FC<{ className?: string; size?: number }> = ({
  className = '',
  size = 86,
}) => (
  <svg
    viewBox="0 0 96 124"
    width={size}
    height={Math.round((size * 124) / 96)}
    className={`shrink-0 drop-shadow-[0_6px_18px_rgba(220,68,46,0.45)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="crestRubyL" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ff9a68" />
        <stop offset="45%" stopColor="#dc382e" />
        <stop offset="100%" stopColor="#69121a" />
      </linearGradient>
      <linearGradient id="crestRubyR" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ef533b" />
        <stop offset="55%" stopColor="#a61c24" />
        <stop offset="100%" stopColor="#3c0a12" />
      </linearGradient>
      <linearGradient id="crestSilver" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="50%" stopColor="#cfd8e3" />
        <stop offset="100%" stopColor="#6e7c91" />
      </linearGradient>
      <radialGradient id="crestCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff7d1" />
        <stop offset="45%" stopColor="#ffaa4c" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#dc382e" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* Subtle crimson outer ambient ring */}
    <path
      d="M48 4 L86 62 L48 120 L10 62 Z"
      fill="none"
      stroke="#f97352"
      strokeOpacity="0.32"
      strokeWidth="2"
    />
    {/* Brushed silver beveled outer kite frame */}
    <path
      d="M48 8 L81 62 L48 116 L15 62 Z"
      fill="#101520"
      stroke="url(#crestSilver)"
      strokeWidth="3.2"
      strokeLinejoin="miter"
    />
    {/* Left & right faceted ruby interior */}
    <path d="M48 18 L24 62 L48 106 Z" fill="url(#crestRubyL)" />
    <path d="M48 18 L72 62 L48 106 Z" fill="url(#crestRubyR)" />
    {/* Facet edge highlights */}
    <path
      d="M48 18 L48 106 M24 62 L72 62"
      stroke="#ffd5a8"
      strokeOpacity="0.55"
      strokeWidth="1.2"
    />
    <path
      d="M48 26 L62 62 L48 98 L34 62 Z"
      fill="none"
      stroke="#ffe3ba"
      strokeOpacity="0.4"
      strokeWidth="1.2"
    />
    {/* Radiant center star core */}
    <circle cx="48" cy="62" r="22" fill="url(#crestCore)" />
    <path
      d="M48 34 L51 59 L66 62 L51 65 L48 90 L45 65 L30 62 L45 59 Z"
      fill="#fff8dc"
    />
    {/* Delicate top/bottom finials */}
    <circle cx="48" cy="8" r="2.2" fill="#fff1cc" />
    <circle cx="48" cy="116" r="2.2" fill="#e5b887" />
  </svg>
);

export const EldoriaTitleLogo: React.FC<{ compact?: boolean; showCrest?: boolean }> = ({
  compact = false,
  showCrest = true,
}) => (
  <div className={`flex items-center select-none ${showCrest ? 'gap-3 sm:gap-4' : 'justify-center'}`}>
    {showCrest && <EldoriaDiamondCrest size={compact ? 54 : 84} />}
    <div className={`flex flex-col ${showCrest ? '' : 'items-center'}`}>
      <svg
        viewBox="0 0 340 108"
        className={
          compact
            ? 'w-[216px] sm:w-[244px] drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]'
            : 'w-[260px] sm:w-[320px] drop-shadow-[0_6px_18px_rgba(0,0,0,0.88)]'
        }
        role="img"
        aria-label="ANIME LEGENDS — Eldoria"
      >
        <defs>
          <linearGradient id="animeWordGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="56%" stopColor="#dce6f2" />
            <stop offset="100%" stopColor="#8fa1b8" />
          </linearGradient>
          <linearGradient id="legendsWordGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffe5be" />
            <stop offset="40%" stopColor="#ef8352" />
            <stop offset="76%" stopColor="#c13328" />
            <stop offset="100%" stopColor="#69121a" />
          </linearGradient>
          <linearGradient id="goldRuleGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e5b46e" stopOpacity="0" />
            <stop offset="25%" stopColor="#f0cb8b" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#fff1cf" stopOpacity="1" />
            <stop offset="75%" stopColor="#f0cb8b" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#e5b46e" stopOpacity="0" />
          </linearGradient>
        </defs>

        <text
          x="170"
          y="46"
          textAnchor="middle"
          fill="url(#animeWordGrad)"
          stroke="#131926"
          strokeWidth="3.5"
          paintOrder="stroke fill"
          fontFamily="Cinzel, Georgia, serif"
          fontWeight="800"
          fontSize="50"
          letterSpacing="3"
        >
          ANIME
        </text>
        <text
          x="170"
          y="96"
          textAnchor="middle"
          fill="url(#legendsWordGrad)"
          stroke="#1b0b0e"
          strokeWidth="4"
          paintOrder="stroke fill"
          fontFamily="Cinzel, Georgia, serif"
          fontWeight="800"
          fontSize="52"
          letterSpacing="3"
        >
          LEGENDS
        </text>
      </svg>

      {/* Ornate gold filigree divider + ELDORIA subtitle */}
      <div className={compact ? 'mt-0.5 flex w-full flex-col items-center' : 'mt-1 flex flex-col items-center'}>
        <div className="flex w-full items-center gap-2">
          <span className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent via-[#e8b974]/85 to-[#fff0cb]" />
          <span className="h-2 w-2 rotate-45 border border-[#ffdfab] bg-[#f4b96b] shadow-[0_0_8px_rgba(255,204,120,0.8)]" />
          <span className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent via-[#e8b974]/85 to-[#fff0cb]" />
        </div>
        <div
          className={`mt-1 flex items-center gap-2 font-display font-bold text-[#f3cf95] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] ${
            compact ? 'text-xs sm:text-sm tracking-[0.34em]' : 'text-lg sm:text-[22px] tracking-[0.32em]'
          }`}
        >
          <span aria-hidden="true" className="h-1 w-1 rotate-45 bg-[#f3cf95]/85" />
          <span>ELDORIA</span>
          <span aria-hidden="true" className="h-1 w-1 rotate-45 bg-[#f3cf95]/85" />
        </div>
      </div>
    </div>
  </div>
);

interface EldoriaButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'ember' | 'frost' | 'slate';
  size?: 'lg' | 'md' | 'sm';
  ornateFlares?: boolean;
}

export const EldoriaButton: React.FC<EldoriaButtonProps> = ({
  variant = 'slate',
  size = 'md',
  ornateFlares = false,
  className = '',
  children,
  ...props
}) => {
  const sizeCls =
    size === 'lg'
      ? 'px-6 py-3.5 text-sm sm:text-[15px]'
      : size === 'sm'
        ? 'px-3.5 py-2 text-xs'
        : 'px-5 py-2.5 text-xs sm:text-sm';

  if (variant === 'ember') {
    return (
      <button
        type="button"
        className={`group relative overflow-visible rounded-md border border-[#f2be76] bg-gradient-to-b from-[#b14c2e] via-[#8d3324] to-[#581e1a] font-display font-bold uppercase tracking-[0.14em] text-[#fff6e8] shadow-[0_6px_22px_rgba(196,68,38,0.42),inset_0_1px_0_rgba(255,234,194,0.55)] transition-all duration-150 hover:from-[#c75835] hover:via-[#a33b28] hover:to-[#69241f] hover:shadow-[0_0_24px_rgba(245,158,66,0.52),inset_0_1px_0_rgba(255,244,218,0.75)] active:translate-y-px cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${sizeCls} ${className}`}
        {...props}
      >
        {/* Subtle inner double-frame line */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] rounded-[4px] border border-[#f6cf90]/45"
        />
        {/* Side diamond star flares matching reference primary CTA */}
        {ornateFlares && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -left-[7px] h-3.5 w-3.5 -translate-y-1/2 rotate-45 border border-[#ffdfa0] bg-gradient-to-br from-[#fff5cc] to-[#e08b3e] shadow-[0_0_14px_rgba(255,196,92,0.95)] transition-transform group-hover:scale-110"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -right-[7px] h-3.5 w-3.5 -translate-y-1/2 rotate-45 border border-[#ffdfa0] bg-gradient-to-br from-[#fff5cc] to-[#e08b3e] shadow-[0_0_14px_rgba(255,196,92,0.95)] transition-transform group-hover:scale-110"
            />
          </>
        )}
        <span className="relative z-10 flex flex-col items-center justify-center">{children}</span>
      </button>
    );
  }

  if (variant === 'frost') {
    return (
      <button
        type="button"
        className={`group relative overflow-hidden rounded-md border border-[#92c9ea]/75 bg-gradient-to-b from-[#2f5878]/88 via-[#20405c]/88 to-[#13293d]/92 font-display font-bold uppercase tracking-[0.14em] text-[#eef8ff] shadow-[0_6px_18px_rgba(12,32,56,0.5),inset_0_1px_0_rgba(204,238,255,0.45)] backdrop-blur-sm transition-all duration-150 hover:border-[#b7e2fa] hover:from-[#3a6b8f]/92 hover:via-[#284f70]/92 hover:to-[#18354e]/95 hover:shadow-[0_0_18px_rgba(125,211,252,0.34),inset_0_1px_0_rgba(232,248,255,0.65)] active:translate-y-px cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${sizeCls} ${className}`}
        {...props}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] rounded-[4px] border border-[#b2ddf7]/30"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l border-[#d8f1ff]/80"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-2 w-2 border-t border-r border-[#d8f1ff]/80"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-2 w-2 border-b border-l border-[#d8f1ff]/80"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-[#d8f1ff]/80"
        />
        <span className="relative z-10 flex items-center justify-center gap-2">{children}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className={`group relative overflow-hidden rounded-md border border-[#7297b8]/48 bg-[#121e2e]/82 font-semibold uppercase tracking-[0.11em] text-[#e6eff7] shadow-[0_4px_14px_rgba(4,9,18,0.52),inset_0_1px_0_rgba(191,219,254,0.18)] backdrop-blur-sm transition-all duration-150 hover:border-[#9bc6eb]/75 hover:bg-[#1a2b40]/90 hover:text-white active:translate-y-px cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${sizeCls} ${className}`}
      {...props}
    >
      <span className="relative z-10 flex items-center justify-center gap-2">{children}</span>
    </button>
  );
};

interface EldoriaDialogFrameProps {
  ariaLabel: string;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const EldoriaDialogFrame: React.FC<EldoriaDialogFrameProps> = ({
  ariaLabel,
  title,
  subtitle,
  maxWidthClass = 'max-w-md',
  children,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label={ariaLabel}
    className={`relative w-full ${maxWidthClass} rounded-lg border border-[#8db8db]/50 bg-[#0b1320]/90 p-6 shadow-[0_24px_64px_rgba(2,6,14,0.85),inset_0_1px_0_rgba(219,238,255,0.2)] backdrop-blur-md space-y-5`}
  >
    {/* Subtle gilded top hairline + corner diamond ticks */}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-8 right-8 h-[1.5px] bg-gradient-to-r from-transparent via-[#f0bf78]/90 to-transparent"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-[#82bce6]/55 to-transparent"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-1 left-4 h-2 w-2 rotate-45 border border-[#f5c882] bg-[#d9853b]"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-1 right-4 h-2 w-2 rotate-45 border border-[#f5c882] bg-[#d9853b]"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-2 left-2 h-3 w-3 border-t border-l border-[#a2d0f2]/45"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-2 right-2 h-3 w-3 border-t border-r border-[#a2d0f2]/45"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-2 left-2 h-3 w-3 border-b border-l border-[#a2d0f2]/45"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-2 right-2 h-3 w-3 border-b border-r border-[#a2d0f2]/45"
    />

    <header className="text-center">
      <div className="mx-auto mb-2 flex items-center justify-center gap-2 max-w-[200px]">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#e8b974]/75" />
        <span className="h-1.5 w-1.5 rotate-45 bg-[#f4c67f] shadow-[0_0_8px_rgba(244,198,127,0.85)]" />
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#e8b974]/75" />
      </div>
      <h2 className="font-display text-2xl font-bold tracking-[0.12em] text-[#f5f8fc] drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-1 text-xs tracking-wide text-[#9db8d4]">{subtitle}</p>
      )}
    </header>

    {children}
  </div>
);

export const EldoriaControlsBar: React.FC = () => {
  const hints: Array<[string, string]> = [
    ['WASD', 'Mover'],
    ['LMB / RMB', 'Atacar'],
    ['Shift', 'Rolar'],
    ['Espaço', 'Salto'],
    ['F', 'Interagir'],
    ['Q', 'Stand'],
    ['T', 'Ult. Stand'],
    ['I', 'Inventário'],
  ];
  return (
    <footer className="relative z-20 w-full border-t border-[#8bb5d9]/28 bg-[#080e18]/78 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3.5 gap-y-1 px-4 py-2.5 text-[11px] sm:text-xs text-[#c7d7e8] tracking-wide">
        {hints.map(([key, action], idx) => (
          <React.Fragment key={key}>
            <span className="whitespace-nowrap">
              <strong className="font-semibold text-[#f3f8fc]">{key}:</strong>{' '}
              <span className="text-[#aec3d8]">{action}</span>
            </span>
            {idx < hints.length - 1 && (
              <span aria-hidden="true" className="text-[#6f90b0]/65">
                ·
              </span>
            )}
          </React.Fragment>
        ))}
      </div>
    </footer>
  );
};
