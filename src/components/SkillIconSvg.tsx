import React from 'react';
import { SkillIconKind } from '../types/game';

interface SkillIconSvgProps {
  kind: SkillIconKind;
  primaryColor?: string;
  secondaryColor?: string;
  className?: string;
}

export const SkillIconSvg: React.FC<SkillIconSvgProps> = ({
  kind,
  primaryColor = '#38bdf8',
  secondaryColor = '#facc15',
  className = 'h-6 w-6',
}) => {
  switch (kind) {
    case 'shield_bash':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M8 7L16 4L24 7V15C24 21 19.5 25.5 16 28C12.5 25.5 8 21 8 15V7Z" fill={primaryColor} fillOpacity="0.28" stroke={primaryColor} strokeWidth="2" />
          <path d="M16 9V22M11 14H21" stroke={secondaryColor} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'steel_stance':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M16 4L26 9V17C26 23 21 27 16 29C11 27 6 23 6 17V9L16 4Z" stroke={primaryColor} strokeWidth="2" fill={primaryColor} fillOpacity="0.2" />
          <circle cx="16" cy="16" r="4.5" fill={secondaryColor} />
        </svg>
      );
    case 'unstoppable_charge':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M4 21H18L14 26M7 14H24L18 8M11 14L27 14" stroke={primaryColor} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 9L27 14L21 19" stroke={secondaryColor} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'combo_strike':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M6 25L24 7M10 7L25 22" stroke={primaryColor} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="16" cy="16" r="3" fill={secondaryColor} />
        </svg>
      );
    case 'aegis_quake':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="11" stroke={primaryColor} strokeWidth="2" strokeDasharray="4 2" />
          <circle cx="16" cy="16" r="6" stroke={secondaryColor} strokeWidth="2" />
          <path d="M16 6V26M6 16H26" stroke={secondaryColor} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'multi_arrow':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M6 24L18 12M11 26L25 12M5 17L17 5" stroke={primaryColor} strokeWidth="2" strokeLinecap="round" />
          <path d="M14 12H18V16M21 12H25V16M13 5H17V9" stroke={secondaryColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'wind_step':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M5 13H21C23.5 13 25 11.5 25 9.5C25 7.5 23.5 6 21.5 6C19.8 6 18.6 7 18.2 8.2" stroke={primaryColor} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M4 19H24C26 19 27.5 20.5 27.5 22.5C27.5 24.5 26 26 24 26" stroke={secondaryColor} strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'hawk_eye':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M4 16C7.5 10 12 8 16 8C20 8 24.5 10 28 16C24.5 22 20 24 16 24C12 24 7.5 22 4 16Z" stroke={primaryColor} strokeWidth="2" fill={primaryColor} fillOpacity="0.18" />
          <circle cx="16" cy="16" r="4" fill={secondaryColor} />
          <circle cx="16" cy="16" r="1.5" fill="#091024" />
        </svg>
      );
    case 'spike_trap':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <circle cx="16" cy="17" r="9.5" stroke={primaryColor} strokeWidth="2" />
          <path d="M9 17L13 12L16 17L19 12L23 17" stroke={secondaryColor} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="16" cy="21" r="2.2" fill={secondaryColor} />
        </svg>
      );
    case 'astral_arrow':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M5 27L25 7" stroke={primaryColor} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M17 6L27 5L26 15L22 10L17 6Z" fill={secondaryColor} />
          <circle cx="15" cy="17" r="3" stroke={secondaryColor} strokeWidth="1.5" />
        </svg>
      );
    case 'elemental_orbs':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="8" fill={primaryColor} fillOpacity="0.3" stroke={primaryColor} strokeWidth="2" />
          <ellipse cx="16" cy="16" rx="12" ry="4.5" transform="rotate(-28 16 16)" stroke={secondaryColor} strokeWidth="1.6" />
          <circle cx="16" cy="16" r="3.2" fill={secondaryColor} />
        </svg>
      );
    case 'gravity_prison':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="10.5" stroke={primaryColor} strokeWidth="2" strokeDasharray="3 2" />
          <circle cx="16" cy="16" r="5" fill={primaryColor} fillOpacity="0.35" stroke={secondaryColor} strokeWidth="1.8" />
          <path d="M16 4V9M16 23V28M4 16H9M23 16H28" stroke={secondaryColor} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'elemental_burst':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M16 3L19.5 11.5L28 12L21.5 17.5L24 26L16 21L8 26L10.5 17.5L4 12L12.5 11.5L16 3Z" fill={primaryColor} fillOpacity="0.35" stroke={secondaryColor} strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'arcane_flow':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M16 4C16 4 24 13 24 19C24 23.4 20.4 27 16 27C11.6 27 8 23.4 8 19C8 13 16 4 16 4Z" fill={primaryColor} fillOpacity="0.3" stroke={primaryColor} strokeWidth="2" />
          <path d="M13 20C13 21.8 14.3 23 16 23" stroke={secondaryColor} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'meteor_rain':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M7 6L15 16M15 4L23 14M20 11L27 21" stroke={secondaryColor} strokeWidth="2" strokeLinecap="round" />
          <circle cx="15" cy="18" r="3.2" fill={primaryColor} stroke={secondaryColor} strokeWidth="1.3" />
          <circle cx="24" cy="22" r="2.6" fill={primaryColor} stroke={secondaryColor} strokeWidth="1.3" />
        </svg>
      );
    case 'sword_cross':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M6 26L25 7M26 26L7 7" stroke={primaryColor} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M9 21L12 24M23 21L20 24" stroke={secondaryColor} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'blade_dance':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M6 16C6 10.5 10.5 6 16 6C21.5 6 26 10.5 26 16C26 21.5 21.5 26 16 26" stroke={primaryColor} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 23L16 26L19 23" stroke={secondaryColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="16" r="3.5" fill={secondaryColor} />
        </svg>
      );
    case 'rage_cleave':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M6 22C11 11 19 6 27 6C24 14 19 21 10 26L6 22Z" fill={primaryColor} fillOpacity="0.45" stroke={secondaryColor} strokeWidth="1.8" />
        </svg>
      );
    case 'shadow_blink':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M6 24L15 8L20 15L26 8L23 24H6Z" fill={primaryColor} fillOpacity="0.32" stroke={primaryColor} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="20" cy="18" r="2.2" fill={secondaryColor} />
        </svg>
      );
    case 'spirit_nova':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="9" stroke={primaryColor} strokeWidth="1.8" />
          <path d="M16 4V28M4 16H28M8 8L24 24M24 8L8 24" stroke={secondaryColor} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
};
