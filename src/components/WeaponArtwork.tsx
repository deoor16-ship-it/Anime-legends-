import React from 'react';
import { Rarity, WeaponCategory } from '../types/game';
import { getWeaponDesignSpec } from '../game/weapons/WeaponDesignSystem';

interface WeaponArtworkProps {
  weaponId?: string | null;
  category: WeaponCategory;
  rarity?: Rarity;
  awakened?: boolean;
  className?: string;
}

const RARITY_GLOW: Record<Rarity, { ring: string; gem: string; intensity: number }> = {
  Comum: { ring: '#94a3b8', gem: '#cbd5e1', intensity: 0 },
  Incomum: { ring: '#22c55e', gem: '#86efac', intensity: 0.3 },
  Rara: { ring: '#38bdf8', gem: '#7dd3fc', intensity: 0.55 },
  Épica: { ring: '#c084fc', gem: '#e879f9', intensity: 0.78 },
  Lendária: { ring: '#f59e0b', gem: '#fde047', intensity: 0.92 },
  Mítica: { ring: '#fb7185', gem: '#fda4af', intensity: 1.0 },
  Ancestral: { ring: '#2dd4bf', gem: '#99f6e4', intensity: 1.0 },
};

export const WeaponArtwork: React.FC<WeaponArtworkProps> = ({
  weaponId,
  category,
  rarity = 'Comum',
  awakened = false,
  className = 'h-7 w-7',
}) => {
  const { design } = getWeaponDesignSpec(weaponId, category);
  const p = design.primaryHex;
  const s = design.secondaryHex;
  const e = design.edgeHex;
  const h = design.hiltHex;
  const rg = RARITY_GLOW[rarity] ?? RARITY_GLOW.Comum;

  return (
    <svg
      viewBox="0 0 36 36"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      {rg.intensity > 0 && (
        <>
          <circle
            cx="18"
            cy="18"
            r="16"
            stroke={rg.ring}
            strokeOpacity={0.35 + rg.intensity * 0.4}
            strokeWidth={rg.intensity > 0.75 ? '1.3' : '0.9'}
            strokeDasharray={rg.intensity > 0.85 ? '4 2' : '2 2'}
          />
          {rg.intensity >= 0.55 && (
            <>
              <polygon points="18,1.5 19.8,3.6 18,5.7 16.2,3.6" fill={rg.gem} opacity="0.9" />
              <polygon points="18,30.3 19.8,32.4 18,34.5 16.2,32.4" fill={rg.gem} opacity="0.9" />
            </>
          )}
          {(rg.intensity >= 0.85 || awakened) && (
            <>
              <circle cx="5" cy="18" r="1.3" fill={rg.gem} opacity="0.9" />
              <circle cx="31" cy="18" r="1.3" fill={rg.gem} opacity="0.9" />
            </>
          )}
        </>
      )}
      {design.silhouette === 'twin_edge' && (
        <>
          <path d="M7 29 L12 24 L27 7 L25 13 L14 25 Z" fill={p} stroke={e} strokeWidth="1" />
          <path d="M9 23 L14 28" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M29 29 L24 24 L9 7 L11 13 L22 25 Z" fill={s} stroke={e} strokeWidth="1" />
          <path d="M27 23 L22 28" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {design.silhouette === 'katana_curve' && (
        <>
          <path d="M7 29 L11 25" stroke={h} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="12.5" cy="23.5" r="2.2" fill="#facc15" />
          <path d="M12.5 23.5 Q22 16 29 5 Q24 14 14 25 Z" fill={p} stroke={s} strokeWidth="1.1" />
          <path d="M16 20 Q23 14 28 7" stroke={e} strokeWidth="1" strokeLinecap="round" />
        </>
      )}

      {design.silhouette === 'titan_greatsword' && (
        <>
          <path d="M6 30 L11 25" stroke={h} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M8 21 L15 28" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
          <path d="M12 24 L26 6 L30 10 L15 27 Z" fill={p} stroke={e} strokeWidth="1.1" />
          <path d="M14 24 L25 10" stroke={s} strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {design.silhouette === 'ether_crescents' && (
        <>
          <path d="M8 26 Q7 13 21 7 Q14 15 13 25 Z" fill={p} stroke={e} strokeWidth="1" />
          <path d="M28 26 Q29 13 15 7 Q22 15 23 25 Z" fill={s} stroke={e} strokeWidth="1" />
          <circle cx="11" cy="26" r="2.4" stroke="#facc15" strokeWidth="1.4" />
          <circle cx="25" cy="26" r="2.4" stroke="#facc15" strokeWidth="1.4" />
        </>
      )}

      {design.silhouette === 'arcane_staff' && (
        <>
          <path d="M8 30 L24 12" stroke={p} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M22 10 L27 7 L26 14" stroke="#facc15" strokeWidth="1.6" strokeLinecap="round" />
          <polygon points="27,5 31,9 27,13 23,9" fill={s} stroke={e} strokeWidth="1" />
          <ellipse cx="27" cy="9" rx="6.5" ry="2.5" transform="rotate(-35 27 9)" stroke={e} strokeWidth="0.9" />
        </>
      )}

      {design.silhouette === 'dragon_spear' && (
        <>
          <path d="M6 30 L24 12" stroke={h} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M20 11 L24 16" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="22,12 31,5 25,15" fill={p} stroke={e} strokeWidth="1" />
          <path d="M21 15 Q25 19 21 24" stroke={p} strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {design.silhouette === 'sword_shield' && (
        <>
          <path d="M18 22 L29 7" stroke={p} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M17 19 L21 23" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M7 11 L17 9 L20 19 Q14 27 7 25 Q5 18 7 11 Z" fill={s} stroke="#facc15" strokeWidth="1.6" />
          <circle cx="13" cy="18" r="2.2" fill="#facc15" />
        </>
      )}

      {design.silhouette === 'recurve_bow' && (
        <>
          <path d="M11 6 Q24 18 11 30" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="11" y1="6.5" x2="11" y2="29.5" stroke={e} strokeWidth="1.1" />
          <line x1="9" y1="18" x2="29" y2="18" stroke="#facc15" strokeWidth="1.6" />
          <polygon points="27,15 32,18 27,21" fill={p} />
        </>
      )}

      {design.silhouette === 'arcane_grimoire' && (
        <>
          <path d="M5 10 L18 13 L18 29 L5 26 Z" fill={h} stroke="#facc15" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M31 10 L18 13 L18 29 L31 26 Z" fill={h} stroke="#facc15" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M7 9 Q12 10 18 13 L18 27 Q12 24 7 24 Z" fill="#fef3c7" stroke={p} strokeWidth="0.9" />
          <path d="M29 9 Q24 10 18 13 L18 27 Q24 24 29 24 Z" fill="#fde68a" stroke={p} strokeWidth="0.9" />
          <path d="M10 14 L15 15.2 M10 18 L15 19.2 M21 15.2 L26 14 M21 19.2 L26 18" stroke={p} strokeWidth="1.3" strokeLinecap="round" />
          <path d="M18 27 L16 32 L18 30.5 L20 32 Z" fill="#dc2626" />
          <circle cx="18" cy="7.5" r="2.6" fill={s} stroke={e} strokeWidth="0.9" />
        </>
      )}

      {design.silhouette === 'spirit_wings' && (
        <>
          <circle cx="18" cy="14" r="7" stroke={p} strokeWidth="1.4" />
          <path d="M9 28 L14 8 L17 24 Z" fill={p} stroke={e} strokeWidth="0.9" />
          <path d="M27 28 L22 8 L19 24 Z" fill={s} stroke={e} strokeWidth="0.9" />
          <path d="M7 17 L12 20 M29 17 L24 20" stroke={e} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};
