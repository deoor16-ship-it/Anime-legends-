import { WeaponCategory } from '../../types/game';

export type WeaponSilhouetteId =
  | 'twin_edge'
  | 'katana_curve'
  | 'titan_greatsword'
  | 'ether_crescents'
  | 'arcane_staff'
  | 'arcane_grimoire'
  | 'dragon_spear'
  | 'sword_shield'
  | 'recurve_bow'
  | 'spirit_wings';

export type WeaponSoundSignature =
  | 'dual_iron_starter'
  | 'dual_twin_slice'
  | 'dual_abyss_rend'
  | 'dual_seraph_flurry'
  | 'katana_iaido_shing'
  | 'katana_sakura_flash'
  | 'katana_thunder_snap'
  | 'titan_anvil_cleave'
  | 'obsidian_void_cleave'
  | 'celestial_cleave'
  | 'ether_arcane_chime'
  | 'prism_frost_chime'
  | 'ruby_ether_chime'
  | 'eldoria_staff_pulse'
  | 'tempest_staff_crack'
  | 'crimson_staff_flare'
  | 'grimoire_arcane_pages'
  | 'cronos_tome_chime'
  | 'abyss_tome_whisper'
  | 'dragon_spear_zip'
  | 'glacial_spear_pierce'
  | 'thunder_spear_thrust'
  | 'valdora_steel_clang'
  | 'solar_aegis_clang'
  | 'abyssal_aegis_clang'
  | 'wind_bow_twang'
  | 'jade_bow_whisper'
  | 'astral_bow_flare'
  | 'aurora_spirit_choir'
  | 'eclipse_spirit_resonance'
  | 'stellar_spirit_choir';

export interface WeaponVisualDesign {
  silhouette: WeaponSilhouetteId;
  primaryHex: string;
  secondaryHex: string;
  edgeHex: string;
  hiltHex: string;
  pommelGemHex: string;
  guardStyle:
    | 'twin_angled'
    | 'tsuba_flower'
    | 'heavy_winged'
    | 'runic_halo'
    | 'crown_prongs'
    | 'gilded_clasp'
    | 'dragon_flange'
    | 'heraldic_kite'
    | 'recurve_riser'
    | 'seraphic_wing';
  bladeLengthScale: number;
  bladeWidthScale: number;
  emissiveIntensity: number;
  metalness: number;
  roughness: number;
}

export interface WeaponSoundSpec {
  signature: WeaponSoundSignature;
  attackOscType: OscillatorType;
  attackFreqStart: number;
  attackFreqEnd: number;
  attackDuration: number;
  harmonicOscType: OscillatorType;
  harmonicFreq: number;
  harmonicEndFreq: number;
  harmonicGain: number;
  noiseFilterFreq: number;
  noiseQ: number;
  noiseGain: number;
  echoDelaySec?: number;
  echoPitchMult?: number;
  hitOscType: OscillatorType;
  hitFreqStart: number;
  hitFreqEnd: number;
  specialChords: number[];
  specialOscType: OscillatorType;
  specialSubFreq: number;
}

export type WeaponHoldStance =
  | 'twin_ready'
  | 'iaido_low'
  | 'shoulder_heavy'
  | 'ether_orbit'
  | 'staff_upright'
  | 'grimoire_cradle'
  | 'lance_low'
  | 'shield_guard'
  | 'bow_poise'
  | 'spirit_hover';

export type WeaponAttackMotion =
  | 'cross_flurry'
  | 'iaido_arc'
  | 'titan_cleave'
  | 'crescent_wave'
  | 'arcane_cast'
  | 'grimoire_sigil_cast'
  | 'piercing_thrust'
  | 'shield_bash_slash'
  | 'bow_draw'
  | 'seraph_weave';

export interface WeaponBehaviorSpec {
  holdStance: WeaponHoldStance;
  attackMotion: WeaponAttackMotion;
  slashColor: number;
  slashSecondaryColor: number;
  specialPrimaryHex: string;
  specialSecondaryHex: string;
  projectileTint: number;
  reachBonus: number;
  arcSpreadRad: number;
  lungePx: number;
  trailWidth: number;
  walkMoveMult: number;
  animTimeScale: number;
  recoilPx: number;
  comboStepLunges: [number, number, number];
  comboStepStyles: [string, string, string];
}

export interface WeaponDesignSpec {
  id: string;
  category: WeaponCategory;
  design: WeaponVisualDesign;
  sound: WeaponSoundSpec;
  behavior: WeaponBehaviorSpec;
}

const SPECS_BY_ID: Record<string, WeaponDesignSpec> = {
  wpn_espada_aprendiz: {
    id: 'wpn_espada_aprendiz',
    category: 'Espadas Duplas',
    design: {
      silhouette: 'twin_edge',
      primaryHex: '#94a3b8',
      secondaryHex: '#cbd5e1',
      edgeHex: '#f1f5f9',
      hiltHex: '#475569',
      pommelGemHex: '#38bdf8',
      guardStyle: 'twin_angled',
      bladeLengthScale: 0.9,
      bladeWidthScale: 0.85,
      emissiveIntensity: 0.12,
      metalness: 0.82,
      roughness: 0.34,
    },
    sound: {
      signature: 'dual_iron_starter',
      attackOscType: 'triangle',
      attackFreqStart: 695,
      attackFreqEnd: 230,
      attackDuration: 0.1,
      harmonicOscType: 'sine',
      harmonicFreq: 1180,
      harmonicEndFreq: 760,
      harmonicGain: 0.045,
      noiseFilterFreq: 1900,
      noiseQ: 2.0,
      noiseGain: 0.075,
      echoDelaySec: 0.045,
      echoPitchMult: 1.18,
      hitOscType: 'triangle',
      hitFreqStart: 250,
      hitFreqEnd: 74,
      specialChords: [440, 554.37, 659.25, 880],
      specialOscType: 'triangle',
      specialSubFreq: 150,
    },
    behavior: {
      holdStance: 'twin_ready',
      attackMotion: 'cross_flurry',
      slashColor: 0xcbd5e1,
      slashSecondaryColor: 0x38bdf8,
      specialPrimaryHex: '#cbd5e1',
      specialSecondaryHex: '#38bdf8',
      projectileTint: 0xcbd5e1,
      reachBonus: 4,
      arcSpreadRad: 1.85,
      lungePx: 12,
      trailWidth: 0.88,
      walkMoveMult: 1.04,
      animTimeScale: 1.18,
      recoilPx: 0,
      comboStepLunges: [8, 10, 16],
      comboStepStyles: ['slash_right', 'slash_left', 'cross_x'],
    },
  },
  wpn_dual_ruptura: {
    id: 'wpn_dual_ruptura',
    category: 'Espadas Duplas',
    design: {
      silhouette: 'twin_edge',
      primaryHex: '#38bdf8',
      secondaryHex: '#c084fc',
      edgeHex: '#e0f2fe',
      hiltHex: '#1e293b',
      pommelGemHex: '#e879f9',
      guardStyle: 'twin_angled',
      bladeLengthScale: 1.0,
      bladeWidthScale: 0.92,
      emissiveIntensity: 0.72,
      metalness: 0.88,
      roughness: 0.2,
    },
    sound: {
      signature: 'dual_twin_slice',
      attackOscType: 'triangle',
      attackFreqStart: 640,
      attackFreqEnd: 210,
      attackDuration: 0.11,
      harmonicOscType: 'sine',
      harmonicFreq: 1320,
      harmonicEndFreq: 880,
      harmonicGain: 0.06,
      noiseFilterFreq: 2100,
      noiseQ: 2.2,
      noiseGain: 0.08,
      echoDelaySec: 0.048,
      echoPitchMult: 1.24,
      hitOscType: 'sawtooth',
      hitFreqStart: 270,
      hitFreqEnd: 78,
      specialChords: [587.33, 739.99, 880, 1174.66],
      specialOscType: 'triangle',
      specialSubFreq: 165,
    },
    behavior: {
      holdStance: 'twin_ready',
      attackMotion: 'cross_flurry',
      slashColor: 0x38bdf8,
      slashSecondaryColor: 0xc084fc,
      specialPrimaryHex: '#38bdf8',
      specialSecondaryHex: '#c084fc',
      projectileTint: 0x38bdf8,
      reachBonus: 8,
      arcSpreadRad: 1.95,
      lungePx: 14,
      trailWidth: 1.0,
      walkMoveMult: 1.06,
      animTimeScale: 1.24,
      recoilPx: 0,
      comboStepLunges: [10, 12, 20],
      comboStepStyles: ['slash_right', 'slash_left', 'cross_x'],
    },
  },
  wpn_katana_prata: {
    id: 'wpn_katana_prata',
    category: 'Katana',
    design: {
      silhouette: 'katana_curve',
      primaryHex: '#f1f5f9',
      secondaryHex: '#38bdf8',
      edgeHex: '#ffffff',
      hiltHex: '#0f172a',
      pommelGemHex: '#38bdf8',
      guardStyle: 'tsuba_flower',
      bladeLengthScale: 1.18,
      bladeWidthScale: 0.62,
      emissiveIntensity: 0.38,
      metalness: 0.95,
      roughness: 0.14,
    },
    sound: {
      signature: 'katana_iaido_shing',
      attackOscType: 'sine',
      attackFreqStart: 1480,
      attackFreqEnd: 460,
      attackDuration: 0.13,
      harmonicOscType: 'triangle',
      harmonicFreq: 2860,
      harmonicEndFreq: 3420,
      harmonicGain: 0.085,
      noiseFilterFreq: 3600,
      noiseQ: 4.5,
      noiseGain: 0.09,
      hitOscType: 'triangle',
      hitFreqStart: 620,
      hitFreqEnd: 180,
      specialChords: [1046.5, 1318.5, 1567.98, 2093.0],
      specialOscType: 'sine',
      specialSubFreq: 220,
    },
    behavior: {
      holdStance: 'iaido_low',
      attackMotion: 'iaido_arc',
      slashColor: 0xf8fafc,
      slashSecondaryColor: 0x38bdf8,
      specialPrimaryHex: '#f8fafc',
      specialSecondaryHex: '#38bdf8',
      projectileTint: 0xbae6fd,
      reachBonus: 16,
      arcSpreadRad: 2.15,
      lungePx: 20,
      trailWidth: 0.82,
      walkMoveMult: 1.07,
      animTimeScale: 1.32,
      recoilPx: 0,
      comboStepLunges: [14, 18, 42],
      comboStepStyles: ['iaido_flash', 'rising_draw', 'iaido_dash'],
    },
  },
  wpn_greatsword_tita: {
    id: 'wpn_greatsword_tita',
    category: 'Espadão',
    design: {
      silhouette: 'titan_greatsword',
      primaryHex: '#94a3b8',
      secondaryHex: '#f59e0b',
      edgeHex: '#fef3c7',
      hiltHex: '#451a03',
      pommelGemHex: '#f97316',
      guardStyle: 'heavy_winged',
      bladeLengthScale: 1.32,
      bladeWidthScale: 1.65,
      emissiveIntensity: 0.55,
      metalness: 0.86,
      roughness: 0.28,
    },
    sound: {
      signature: 'titan_anvil_cleave',
      attackOscType: 'sawtooth',
      attackFreqStart: 165,
      attackFreqEnd: 44,
      attackDuration: 0.24,
      harmonicOscType: 'square',
      harmonicFreq: 220,
      harmonicEndFreq: 72,
      harmonicGain: 0.09,
      noiseFilterFreq: 520,
      noiseQ: 1.1,
      noiseGain: 0.15,
      hitOscType: 'sawtooth',
      hitFreqStart: 125,
      hitFreqEnd: 36,
      specialChords: [110, 146.83, 164.81, 220],
      specialOscType: 'sawtooth',
      specialSubFreq: 55,
    },
    behavior: {
      holdStance: 'shoulder_heavy',
      attackMotion: 'titan_cleave',
      slashColor: 0xf59e0b,
      slashSecondaryColor: 0xfef3c7,
      specialPrimaryHex: '#f59e0b',
      specialSecondaryHex: '#fef3c7',
      projectileTint: 0xf59e0b,
      reachBonus: 22,
      arcSpreadRad: 2.55,
      lungePx: 9,
      trailWidth: 1.55,
      walkMoveMult: 0.9,
      animTimeScale: 0.78,
      recoilPx: 0,
      comboStepLunges: [4, 6, 16],
      comboStepStyles: ['heavy_sweep', 'reverse_cleave', 'ground_slam'],
    },
  },
  wpn_magic_blade_eter: {
    id: 'wpn_magic_blade_eter',
    category: 'Lâminas Mágicas',
    design: {
      silhouette: 'ether_crescents',
      primaryHex: '#a855f7',
      secondaryHex: '#38bdf8',
      edgeHex: '#f5d0fe',
      hiltHex: '#312e81',
      pommelGemHex: '#c084fc',
      guardStyle: 'runic_halo',
      bladeLengthScale: 1.05,
      bladeWidthScale: 1.05,
      emissiveIntensity: 0.9,
      metalness: 0.65,
      roughness: 0.16,
    },
    sound: {
      signature: 'ether_arcane_chime',
      attackOscType: 'sine',
      attackFreqStart: 780,
      attackFreqEnd: 1120,
      attackDuration: 0.15,
      harmonicOscType: 'triangle',
      harmonicFreq: 1170,
      harmonicEndFreq: 1680,
      harmonicGain: 0.08,
      noiseFilterFreq: 2400,
      noiseQ: 3.4,
      noiseGain: 0.06,
      echoDelaySec: 0.06,
      echoPitchMult: 1.33,
      hitOscType: 'sine',
      hitFreqStart: 480,
      hitFreqEnd: 240,
      specialChords: [493.88, 659.25, 987.77, 1318.5],
      specialOscType: 'sine',
      specialSubFreq: 185,
    },
    behavior: {
      holdStance: 'ether_orbit',
      attackMotion: 'crescent_wave',
      slashColor: 0xa855f7,
      slashSecondaryColor: 0x38bdf8,
      specialPrimaryHex: '#a855f7',
      specialSecondaryHex: '#38bdf8',
      projectileTint: 0xc084fc,
      reachBonus: 16,
      arcSpreadRad: 2.1,
      lungePx: 12,
      trailWidth: 1.15,
      walkMoveMult: 1.03,
      animTimeScale: 1.18,
      recoilPx: 0,
      comboStepLunges: [8, 12, 16],
      comboStepStyles: ['orbit_flick', 'crescent_pair', 'arcane_vortex'],
    },
  },
  wpn_staff_eldoria: {
    id: 'wpn_staff_eldoria',
    category: 'Cajado Arcano',
    design: {
      silhouette: 'arcane_staff',
      primaryHex: '#78350f',
      secondaryHex: '#38bdf8',
      edgeHex: '#e0f2fe',
      hiltHex: '#facc15',
      pommelGemHex: '#0ea5e9',
      guardStyle: 'crown_prongs',
      bladeLengthScale: 1.24,
      bladeWidthScale: 0.8,
      emissiveIntensity: 0.95,
      metalness: 0.72,
      roughness: 0.24,
    },
    sound: {
      signature: 'eldoria_staff_pulse',
      attackOscType: 'sine',
      attackFreqStart: 420,
      attackFreqEnd: 880,
      attackDuration: 0.18,
      harmonicOscType: 'sine',
      harmonicFreq: 630,
      harmonicEndFreq: 1260,
      harmonicGain: 0.09,
      noiseFilterFreq: 1650,
      noiseQ: 5.0,
      noiseGain: 0.04,
      hitOscType: 'triangle',
      hitFreqStart: 540,
      hitFreqEnd: 210,
      specialChords: [392.0, 523.25, 659.25, 783.99, 1046.5],
      specialOscType: 'sine',
      specialSubFreq: 196,
    },
    behavior: {
      holdStance: 'staff_upright',
      attackMotion: 'arcane_cast',
      slashColor: 0x0ea5e9,
      slashSecondaryColor: 0xe0f2fe,
      specialPrimaryHex: '#0ea5e9',
      specialSecondaryHex: '#e0f2fe',
      projectileTint: 0x38bdf8,
      reachBonus: 14,
      arcSpreadRad: 1.6,
      lungePx: 0,
      trailWidth: 1.1,
      walkMoveMult: 0.98,
      animTimeScale: 1.04,
      recoilPx: 3,
      comboStepLunges: [0, 0, 0],
      comboStepStyles: ['staff_pulse', 'orb_spiral', 'primordial_slam'],
    },
  },
  wpn_grimorio_nucleos: {
    id: 'wpn_grimorio_nucleos',
    category: 'Grimório',
    design: {
      silhouette: 'arcane_grimoire',
      primaryHex: '#7f1d1d',
      secondaryHex: '#fef3c7',
      edgeHex: '#818cf8',
      hiltHex: '#facc15',
      pommelGemHex: '#38bdf8',
      guardStyle: 'gilded_clasp',
      bladeLengthScale: 1.0,
      bladeWidthScale: 1.0,
      emissiveIntensity: 0.85,
      metalness: 0.52,
      roughness: 0.42,
    },
    sound: {
      signature: 'grimoire_arcane_pages',
      attackOscType: 'sine',
      attackFreqStart: 510,
      attackFreqEnd: 1020,
      attackDuration: 0.16,
      harmonicOscType: 'triangle',
      harmonicFreq: 765,
      harmonicEndFreq: 1530,
      harmonicGain: 0.08,
      noiseFilterFreq: 2400,
      noiseQ: 2.8,
      noiseGain: 0.06,
      hitOscType: 'sine',
      hitFreqStart: 620,
      hitFreqEnd: 290,
      specialChords: [440, 554.37, 659.25, 880, 1108.73],
      specialOscType: 'sine',
      specialSubFreq: 220,
    },
    behavior: {
      holdStance: 'grimoire_cradle',
      attackMotion: 'grimoire_sigil_cast',
      slashColor: 0x818cf8,
      slashSecondaryColor: 0xfacc15,
      specialPrimaryHex: '#818cf8',
      specialSecondaryHex: '#facc15',
      projectileTint: 0xa5b4fc,
      reachBonus: 16,
      arcSpreadRad: 1.75,
      lungePx: 0,
      trailWidth: 1.1,
      walkMoveMult: 1.0,
      animTimeScale: 1.08,
      recoilPx: 2,
      comboStepLunges: [0, 0, 0],
      comboStepStyles: ['page_flick', 'twin_sigil', 'eternal_tome_seal'],
    },
  },
  wpn_spear_dragao: {
    id: 'wpn_spear_dragao',
    category: 'Lança',
    design: {
      silhouette: 'dragon_spear',
      primaryHex: '#ef4444',
      secondaryHex: '#facc15',
      edgeHex: '#fef08a',
      hiltHex: '#7c2d12',
      pommelGemHex: '#fb923c',
      guardStyle: 'dragon_flange',
      bladeLengthScale: 1.42,
      bladeWidthScale: 0.82,
      emissiveIntensity: 0.65,
      metalness: 0.85,
      roughness: 0.22,
    },
    sound: {
      signature: 'dragon_spear_zip',
      attackOscType: 'triangle',
      attackFreqStart: 920,
      attackFreqEnd: 190,
      attackDuration: 0.14,
      harmonicOscType: 'sawtooth',
      harmonicFreq: 460,
      harmonicEndFreq: 130,
      harmonicGain: 0.065,
      noiseFilterFreq: 2800,
      noiseQ: 2.8,
      noiseGain: 0.11,
      hitOscType: 'sawtooth',
      hitFreqStart: 320,
      hitFreqEnd: 68,
      specialChords: [293.66, 440.0, 587.33, 880.0],
      specialOscType: 'sawtooth',
      specialSubFreq: 110,
    },
    behavior: {
      holdStance: 'lance_low',
      attackMotion: 'piercing_thrust',
      slashColor: 0xef4444,
      slashSecondaryColor: 0xfacc15,
      specialPrimaryHex: '#ef4444',
      specialSecondaryHex: '#facc15',
      projectileTint: 0xf97316,
      reachBonus: 28,
      arcSpreadRad: 1.18,
      lungePx: 24,
      trailWidth: 0.92,
      walkMoveMult: 1.02,
      animTimeScale: 1.22,
      recoilPx: 0,
      comboStepLunges: [18, 22, 34],
      comboStepStyles: ['spear_thrust', 'triple_jab', 'comet_pierce'],
    },
  },
  wpn_shield_valdora: {
    id: 'wpn_shield_valdora',
    category: 'Espada e Escudo',
    design: {
      silhouette: 'sword_shield',
      primaryHex: '#cbd5e1',
      secondaryHex: '#2563eb',
      edgeHex: '#f8fafc',
      hiltHex: '#b45309',
      pommelGemHex: '#facc15',
      guardStyle: 'heraldic_kite',
      bladeLengthScale: 0.94,
      bladeWidthScale: 1.1,
      emissiveIntensity: 0.28,
      metalness: 0.92,
      roughness: 0.22,
    },
    sound: {
      signature: 'valdora_steel_clang',
      attackOscType: 'square',
      attackFreqStart: 380,
      attackFreqEnd: 145,
      attackDuration: 0.14,
      harmonicOscType: 'triangle',
      harmonicFreq: 760,
      harmonicEndFreq: 520,
      harmonicGain: 0.08,
      noiseFilterFreq: 1200,
      noiseQ: 1.8,
      noiseGain: 0.09,
      hitOscType: 'square',
      hitFreqStart: 240,
      hitFreqEnd: 85,
      specialChords: [261.63, 329.63, 392.0, 523.25],
      specialOscType: 'square',
      specialSubFreq: 98,
    },
    behavior: {
      holdStance: 'shield_guard',
      attackMotion: 'shield_bash_slash',
      slashColor: 0x60a5fa,
      slashSecondaryColor: 0xfacc15,
      specialPrimaryHex: '#60a5fa',
      specialSecondaryHex: '#facc15',
      projectileTint: 0x60a5fa,
      reachBonus: 10,
      arcSpreadRad: 1.85,
      lungePx: 11,
      trailWidth: 1.18,
      walkMoveMult: 0.96,
      animTimeScale: 1.06,
      recoilPx: 0,
      comboStepLunges: [10, 20, 14],
      comboStepStyles: ['knight_slash', 'shield_bash', 'aegis_spin'],
    },
  },
  wpn_bow_vento: {
    id: 'wpn_bow_vento',
    category: 'Arco',
    design: {
      silhouette: 'recurve_bow',
      primaryHex: '#22c55e',
      secondaryHex: '#d97706',
      edgeHex: '#bbf7d0',
      hiltHex: '#78350f',
      pommelGemHex: '#4ade80',
      guardStyle: 'recurve_riser',
      bladeLengthScale: 1.08,
      bladeWidthScale: 0.72,
      emissiveIntensity: 0.62,
      metalness: 0.35,
      roughness: 0.45,
    },
    sound: {
      signature: 'wind_bow_twang',
      attackOscType: 'triangle',
      attackFreqStart: 310,
      attackFreqEnd: 145,
      attackDuration: 0.16,
      harmonicOscType: 'sine',
      harmonicFreq: 1950,
      harmonicEndFreq: 1150,
      harmonicGain: 0.065,
      noiseFilterFreq: 3100,
      noiseQ: 6.2,
      noiseGain: 0.075,
      hitOscType: 'triangle',
      hitFreqStart: 410,
      hitFreqEnd: 115,
      specialChords: [523.25, 659.25, 783.99, 987.77, 1318.5],
      specialOscType: 'triangle',
      specialSubFreq: 174,
    },
    behavior: {
      holdStance: 'bow_poise',
      attackMotion: 'bow_draw',
      slashColor: 0x22c55e,
      slashSecondaryColor: 0xbbf7d0,
      specialPrimaryHex: '#22c55e',
      specialSecondaryHex: '#bbf7d0',
      projectileTint: 0x4ade80,
      reachBonus: 18,
      arcSpreadRad: 1.4,
      lungePx: 0,
      trailWidth: 0.85,
      walkMoveMult: 1.04,
      animTimeScale: 1.16,
      recoilPx: 6,
      comboStepLunges: [0, 0, 0],
      comboStepStyles: ['quick_draw', 'rapid_double', 'wind_volley'],
    },
  },
  wpn_spirit_dual: {
    id: 'wpn_spirit_dual',
    category: 'Armas Espirituais',
    design: {
      silhouette: 'spirit_wings',
      primaryHex: '#facc15',
      secondaryHex: '#a855f7',
      edgeHex: '#ffffff',
      hiltHex: '#fde047',
      pommelGemHex: '#c084fc',
      guardStyle: 'seraphic_wing',
      bladeLengthScale: 1.12,
      bladeWidthScale: 1.0,
      emissiveIntensity: 1.0,
      metalness: 0.8,
      roughness: 0.14,
    },
    sound: {
      signature: 'aurora_spirit_choir',
      attackOscType: 'sine',
      attackFreqStart: 880,
      attackFreqEnd: 1320,
      attackDuration: 0.17,
      harmonicOscType: 'sine',
      harmonicFreq: 1760,
      harmonicEndFreq: 2640,
      harmonicGain: 0.075,
      noiseFilterFreq: 2600,
      noiseQ: 3.8,
      noiseGain: 0.05,
      echoDelaySec: 0.055,
      echoPitchMult: 1.5,
      hitOscType: 'sine',
      hitFreqStart: 740,
      hitFreqEnd: 370,
      specialChords: [523.25, 659.25, 783.99, 1046.5, 1567.98],
      specialOscType: 'sine',
      specialSubFreq: 261.63,
    },
    behavior: {
      holdStance: 'spirit_hover',
      attackMotion: 'seraph_weave',
      slashColor: 0xfacc15,
      slashSecondaryColor: 0xa855f7,
      specialPrimaryHex: '#facc15',
      specialSecondaryHex: '#a855f7',
      projectileTint: 0xfde047,
      reachBonus: 18,
      arcSpreadRad: 2.25,
      lungePx: 15,
      trailWidth: 1.25,
      walkMoveMult: 1.05,
      animTimeScale: 1.26,
      recoilPx: 0,
      comboStepLunges: [12, 14, 18],
      comboStepStyles: ['seraph_arc', 'wing_sweep', 'aurora_converge'],
    },
  },
  wpn_dual_abismo: {
    id: 'wpn_dual_abismo',
    category: 'Espadas Duplas',
    design: {
      silhouette: 'twin_edge',
      primaryHex: '#f43f5e',
      secondaryHex: '#9333ea',
      edgeHex: '#fecdd3',
      hiltHex: '#18181b',
      pommelGemHex: '#f43f5e',
      guardStyle: 'twin_angled',
      bladeLengthScale: 1.05,
      bladeWidthScale: 0.96,
      emissiveIntensity: 0.85,
      metalness: 0.9,
      roughness: 0.18,
    },
    sound: {
      signature: 'dual_abyss_rend',
      attackOscType: 'sawtooth',
      attackFreqStart: 590,
      attackFreqEnd: 175,
      attackDuration: 0.115,
      harmonicOscType: 'triangle',
      harmonicFreq: 1180,
      harmonicEndFreq: 740,
      harmonicGain: 0.065,
      noiseFilterFreq: 1950,
      noiseQ: 2.4,
      noiseGain: 0.085,
      echoDelaySec: 0.044,
      echoPitchMult: 1.28,
      hitOscType: 'sawtooth',
      hitFreqStart: 250,
      hitFreqEnd: 68,
      specialChords: [493.88, 622.25, 739.99, 987.77],
      specialOscType: 'sawtooth',
      specialSubFreq: 148,
    },
    behavior: {
      holdStance: 'twin_ready',
      attackMotion: 'cross_flurry',
      slashColor: 0xf43f5e,
      slashSecondaryColor: 0x9333ea,
      specialPrimaryHex: '#f43f5e',
      specialSecondaryHex: '#9333ea',
      projectileTint: 0xf43f5e,
      reachBonus: 11,
      arcSpreadRad: 2.05,
      lungePx: 16,
      trailWidth: 1.08,
      walkMoveMult: 1.08,
      animTimeScale: 1.28,
      recoilPx: 0,
      comboStepLunges: [12, 14, 22],
      comboStepStyles: ['slash_right', 'slash_left', 'cross_x'],
    },
  },
  wpn_katana_sakura: {
    id: 'wpn_katana_sakura',
    category: 'Katana',
    design: {
      silhouette: 'katana_curve',
      primaryHex: '#fb7185',
      secondaryHex: '#fde047',
      edgeHex: '#fff1f2',
      hiltHex: '#4c0519',
      pommelGemHex: '#fb7185',
      guardStyle: 'tsuba_flower',
      bladeLengthScale: 1.22,
      bladeWidthScale: 0.64,
      emissiveIntensity: 0.62,
      metalness: 0.92,
      roughness: 0.14,
    },
    sound: {
      signature: 'katana_sakura_flash',
      attackOscType: 'sine',
      attackFreqStart: 1580,
      attackFreqEnd: 520,
      attackDuration: 0.12,
      harmonicOscType: 'sine',
      harmonicFreq: 2980,
      harmonicEndFreq: 3560,
      harmonicGain: 0.08,
      noiseFilterFreq: 3800,
      noiseQ: 4.8,
      noiseGain: 0.085,
      hitOscType: 'triangle',
      hitFreqStart: 660,
      hitFreqEnd: 200,
      specialChords: [880, 1108.73, 1318.5, 1760],
      specialOscType: 'sine',
      specialSubFreq: 245,
    },
    behavior: {
      holdStance: 'iaido_low',
      attackMotion: 'iaido_arc',
      slashColor: 0xfb7185,
      slashSecondaryColor: 0xfde047,
      specialPrimaryHex: '#fb7185',
      specialSecondaryHex: '#fde047',
      projectileTint: 0xfda4af,
      reachBonus: 19,
      arcSpreadRad: 2.22,
      lungePx: 23,
      trailWidth: 0.88,
      walkMoveMult: 1.09,
      animTimeScale: 1.36,
      recoilPx: 0,
      comboStepLunges: [16, 20, 46],
      comboStepStyles: ['iaido_flash', 'rising_draw', 'iaido_dash'],
    },
  },
  wpn_katana_trovoada: {
    id: 'wpn_katana_trovoada',
    category: 'Katana',
    design: {
      silhouette: 'katana_curve',
      primaryHex: '#38bdf8',
      secondaryHex: '#facc15',
      edgeHex: '#e0f2fe',
      hiltHex: '#172554',
      pommelGemHex: '#facc15',
      guardStyle: 'tsuba_flower',
      bladeLengthScale: 1.24,
      bladeWidthScale: 0.65,
      emissiveIntensity: 0.78,
      metalness: 0.94,
      roughness: 0.12,
    },
    sound: {
      signature: 'katana_thunder_snap',
      attackOscType: 'triangle',
      attackFreqStart: 1690,
      attackFreqEnd: 580,
      attackDuration: 0.115,
      harmonicOscType: 'square',
      harmonicFreq: 3120,
      harmonicEndFreq: 3780,
      harmonicGain: 0.065,
      noiseFilterFreq: 4200,
      noiseQ: 5.2,
      noiseGain: 0.095,
      hitOscType: 'triangle',
      hitFreqStart: 740,
      hitFreqEnd: 220,
      specialChords: [1174.66, 1479.98, 1760, 2349.32],
      specialOscType: 'triangle',
      specialSubFreq: 260,
    },
    behavior: {
      holdStance: 'iaido_low',
      attackMotion: 'iaido_arc',
      slashColor: 0x38bdf8,
      slashSecondaryColor: 0xfacc15,
      specialPrimaryHex: '#38bdf8',
      specialSecondaryHex: '#facc15',
      projectileTint: 0x7dd3fc,
      reachBonus: 21,
      arcSpreadRad: 2.28,
      lungePx: 25,
      trailWidth: 0.92,
      walkMoveMult: 1.11,
      animTimeScale: 1.4,
      recoilPx: 0,
      comboStepLunges: [18, 22, 50],
      comboStepStyles: ['iaido_flash', 'rising_draw', 'iaido_dash'],
    },
  },
  wpn_greatsword_obsidiana: {
    id: 'wpn_greatsword_obsidiana',
    category: 'Espadão',
    design: {
      silhouette: 'titan_greatsword',
      primaryHex: '#334155',
      secondaryHex: '#dc2626',
      edgeHex: '#f43f5e',
      hiltHex: '#18181b',
      pommelGemHex: '#a855f7',
      guardStyle: 'heavy_winged',
      bladeLengthScale: 1.38,
      bladeWidthScale: 1.72,
      emissiveIntensity: 0.78,
      metalness: 0.9,
      roughness: 0.24,
    },
    sound: {
      signature: 'obsidian_void_cleave',
      attackOscType: 'sawtooth',
      attackFreqStart: 142,
      attackFreqEnd: 38,
      attackDuration: 0.26,
      harmonicOscType: 'sawtooth',
      harmonicFreq: 196,
      harmonicEndFreq: 62,
      harmonicGain: 0.095,
      noiseFilterFreq: 480,
      noiseQ: 1.2,
      noiseGain: 0.16,
      hitOscType: 'sawtooth',
      hitFreqStart: 112,
      hitFreqEnd: 32,
      specialChords: [98, 130.81, 146.83, 196],
      specialOscType: 'sawtooth',
      specialSubFreq: 49,
    },
    behavior: {
      holdStance: 'shoulder_heavy',
      attackMotion: 'titan_cleave',
      slashColor: 0xdc2626,
      slashSecondaryColor: 0xa855f7,
      specialPrimaryHex: '#dc2626',
      specialSecondaryHex: '#a855f7',
      projectileTint: 0xef4444,
      reachBonus: 26,
      arcSpreadRad: 2.65,
      lungePx: 11,
      trailWidth: 1.65,
      walkMoveMult: 0.92,
      animTimeScale: 0.82,
      recoilPx: 0,
      comboStepLunges: [5, 7, 18],
      comboStepStyles: ['heavy_sweep', 'reverse_cleave', 'ground_slam'],
    },
  },
  wpn_magic_blade_aurora: {
    id: 'wpn_magic_blade_aurora',
    category: 'Lâminas Mágicas',
    design: {
      silhouette: 'ether_crescents',
      primaryHex: '#22d3ee',
      secondaryHex: '#e0f2fe',
      edgeHex: '#ffffff',
      hiltHex: '#0f172a',
      pommelGemHex: '#38bdf8',
      guardStyle: 'runic_halo',
      bladeLengthScale: 1.09,
      bladeWidthScale: 1.08,
      emissiveIntensity: 0.94,
      metalness: 0.72,
      roughness: 0.14,
    },
    sound: {
      signature: 'prism_frost_chime',
      attackOscType: 'sine',
      attackFreqStart: 830,
      attackFreqEnd: 1210,
      attackDuration: 0.14,
      harmonicOscType: 'sine',
      harmonicFreq: 1245,
      harmonicEndFreq: 1820,
      harmonicGain: 0.085,
      noiseFilterFreq: 2700,
      noiseQ: 3.8,
      noiseGain: 0.06,
      echoDelaySec: 0.055,
      echoPitchMult: 1.38,
      hitOscType: 'sine',
      hitFreqStart: 520,
      hitFreqEnd: 260,
      specialChords: [523.25, 659.25, 987.77, 1567.98],
      specialOscType: 'sine',
      specialSubFreq: 196,
    },
    behavior: {
      holdStance: 'ether_orbit',
      attackMotion: 'crescent_wave',
      slashColor: 0x22d3ee,
      slashSecondaryColor: 0xe0f2fe,
      specialPrimaryHex: '#22d3ee',
      specialSecondaryHex: '#e0f2fe',
      projectileTint: 0x67e8f9,
      reachBonus: 19,
      arcSpreadRad: 2.18,
      lungePx: 14,
      trailWidth: 1.2,
      walkMoveMult: 1.05,
      animTimeScale: 1.22,
      recoilPx: 0,
      comboStepLunges: [9, 13, 18],
      comboStepStyles: ['orbit_flick', 'crescent_pair', 'arcane_vortex'],
    },
  },
  wpn_staff_tempestade: {
    id: 'wpn_staff_tempestade',
    category: 'Cajado Arcano',
    design: {
      silhouette: 'arcane_staff',
      primaryHex: '#1e1b4b',
      secondaryHex: '#eab308',
      edgeHex: '#7dd3fc',
      hiltHex: '#facc15',
      pommelGemHex: '#38bdf8',
      guardStyle: 'crown_prongs',
      bladeLengthScale: 1.28,
      bladeWidthScale: 0.84,
      emissiveIntensity: 0.98,
      metalness: 0.78,
      roughness: 0.2,
    },
    sound: {
      signature: 'tempest_staff_crack',
      attackOscType: 'triangle',
      attackFreqStart: 465,
      attackFreqEnd: 960,
      attackDuration: 0.17,
      harmonicOscType: 'sine',
      harmonicFreq: 700,
      harmonicEndFreq: 1420,
      harmonicGain: 0.09,
      noiseFilterFreq: 2100,
      noiseQ: 4.5,
      noiseGain: 0.055,
      hitOscType: 'triangle',
      hitFreqStart: 590,
      hitFreqEnd: 230,
      specialChords: [440, 587.33, 739.99, 880, 1174.66],
      specialOscType: 'triangle',
      specialSubFreq: 220,
    },
    behavior: {
      holdStance: 'staff_upright',
      attackMotion: 'arcane_cast',
      slashColor: 0xeab308,
      slashSecondaryColor: 0x38bdf8,
      specialPrimaryHex: '#eab308',
      specialSecondaryHex: '#38bdf8',
      projectileTint: 0xfde047,
      reachBonus: 18,
      arcSpreadRad: 1.7,
      lungePx: 0,
      trailWidth: 1.15,
      walkMoveMult: 1.0,
      animTimeScale: 1.08,
      recoilPx: 3,
      comboStepLunges: [0, 0, 0],
      comboStepStyles: ['staff_pulse', 'orb_spiral', 'primordial_slam'],
    },
  },
  wpn_grimorio_cronos: {
    id: 'wpn_grimorio_cronos',
    category: 'Grimório',
    design: {
      silhouette: 'arcane_grimoire',
      primaryHex: '#0f766e',
      secondaryHex: '#fef3c7',
      edgeHex: '#facc15',
      hiltHex: '#facc15',
      pommelGemHex: '#2dd4bf',
      guardStyle: 'gilded_clasp',
      bladeLengthScale: 1.04,
      bladeWidthScale: 1.04,
      emissiveIntensity: 0.92,
      metalness: 0.58,
      roughness: 0.36,
    },
    sound: {
      signature: 'cronos_tome_chime',
      attackOscType: 'sine',
      attackFreqStart: 550,
      attackFreqEnd: 1120,
      attackDuration: 0.16,
      harmonicOscType: 'sine',
      harmonicFreq: 825,
      harmonicEndFreq: 1650,
      harmonicGain: 0.085,
      noiseFilterFreq: 2600,
      noiseQ: 3.2,
      noiseGain: 0.055,
      hitOscType: 'sine',
      hitFreqStart: 660,
      hitFreqEnd: 310,
      specialChords: [493.88, 622.25, 739.99, 987.77, 1244.51],
      specialOscType: 'sine',
      specialSubFreq: 247,
    },
    behavior: {
      holdStance: 'grimoire_cradle',
      attackMotion: 'grimoire_sigil_cast',
      slashColor: 0xfacc15,
      slashSecondaryColor: 0x2dd4bf,
      specialPrimaryHex: '#facc15',
      specialSecondaryHex: '#2dd4bf',
      projectileTint: 0x2dd4bf,
      reachBonus: 20,
      arcSpreadRad: 1.85,
      lungePx: 0,
      trailWidth: 1.15,
      walkMoveMult: 1.02,
      animTimeScale: 1.12,
      recoilPx: 2,
      comboStepLunges: [0, 0, 0],
      comboStepStyles: ['page_flick', 'twin_sigil', 'eternal_tome_seal'],
    },
  },
  wpn_spear_glacial: {
    id: 'wpn_spear_glacial',
    category: 'Lança',
    design: {
      silhouette: 'dragon_spear',
      primaryHex: '#38bdf8',
      secondaryHex: '#e0f2fe',
      edgeHex: '#ffffff',
      hiltHex: '#1e3a8a',
      pommelGemHex: '#22d3ee',
      guardStyle: 'dragon_flange',
      bladeLengthScale: 1.46,
      bladeWidthScale: 0.84,
      emissiveIntensity: 0.78,
      metalness: 0.88,
      roughness: 0.18,
    },
    sound: {
      signature: 'glacial_spear_pierce',
      attackOscType: 'triangle',
      attackFreqStart: 990,
      attackFreqEnd: 230,
      attackDuration: 0.13,
      harmonicOscType: 'sine',
      harmonicFreq: 520,
      harmonicEndFreq: 170,
      harmonicGain: 0.07,
      noiseFilterFreq: 3100,
      noiseQ: 3.1,
      noiseGain: 0.1,
      hitOscType: 'triangle',
      hitFreqStart: 360,
      hitFreqEnd: 88,
      specialChords: [329.63, 493.88, 659.25, 987.77],
      specialOscType: 'triangle',
      specialSubFreq: 130,
    },
    behavior: {
      holdStance: 'lance_low',
      attackMotion: 'piercing_thrust',
      slashColor: 0x38bdf8,
      slashSecondaryColor: 0xe0f2fe,
      specialPrimaryHex: '#38bdf8',
      specialSecondaryHex: '#e0f2fe',
      projectileTint: 0x7dd3fc,
      reachBonus: 32,
      arcSpreadRad: 1.24,
      lungePx: 26,
      trailWidth: 0.96,
      walkMoveMult: 1.04,
      animTimeScale: 1.26,
      recoilPx: 0,
      comboStepLunges: [20, 24, 38],
      comboStepStyles: ['spear_thrust', 'triple_jab', 'comet_pierce'],
    },
  },
  wpn_shield_solar: {
    id: 'wpn_shield_solar',
    category: 'Espada e Escudo',
    design: {
      silhouette: 'sword_shield',
      primaryHex: '#fef08a',
      secondaryHex: '#f97316',
      edgeHex: '#ffffff',
      hiltHex: '#9a3412',
      pommelGemHex: '#facc15',
      guardStyle: 'heraldic_kite',
      bladeLengthScale: 0.98,
      bladeWidthScale: 1.15,
      emissiveIntensity: 0.56,
      metalness: 0.94,
      roughness: 0.18,
    },
    sound: {
      signature: 'solar_aegis_clang',
      attackOscType: 'square',
      attackFreqStart: 410,
      attackFreqEnd: 165,
      attackDuration: 0.14,
      harmonicOscType: 'triangle',
      harmonicFreq: 820,
      harmonicEndFreq: 580,
      harmonicGain: 0.085,
      noiseFilterFreq: 1350,
      noiseQ: 2.0,
      noiseGain: 0.09,
      hitOscType: 'square',
      hitFreqStart: 270,
      hitFreqEnd: 95,
      specialChords: [293.66, 369.99, 440.0, 587.33],
      specialOscType: 'triangle',
      specialSubFreq: 110,
    },
    behavior: {
      holdStance: 'shield_guard',
      attackMotion: 'shield_bash_slash',
      slashColor: 0xf97316,
      slashSecondaryColor: 0xfde047,
      specialPrimaryHex: '#f97316',
      specialSecondaryHex: '#fde047',
      projectileTint: 0xfb923c,
      reachBonus: 12,
      arcSpreadRad: 1.92,
      lungePx: 13,
      trailWidth: 1.24,
      walkMoveMult: 0.98,
      animTimeScale: 1.1,
      recoilPx: 0,
      comboStepLunges: [12, 22, 16],
      comboStepStyles: ['knight_slash', 'shield_bash', 'aegis_spin'],
    },
  },
  wpn_bow_jade: {
    id: 'wpn_bow_jade',
    category: 'Arco',
    design: {
      silhouette: 'recurve_bow',
      primaryHex: '#10b981',
      secondaryHex: '#34d399',
      edgeHex: '#a7f3d0',
      hiltHex: '#064e3b',
      pommelGemHex: '#6ee7b7',
      guardStyle: 'recurve_riser',
      bladeLengthScale: 1.12,
      bladeWidthScale: 0.75,
      emissiveIntensity: 0.72,
      metalness: 0.42,
      roughness: 0.38,
    },
    sound: {
      signature: 'jade_bow_whisper',
      attackOscType: 'triangle',
      attackFreqStart: 335,
      attackFreqEnd: 160,
      attackDuration: 0.15,
      harmonicOscType: 'sine',
      harmonicFreq: 2100,
      harmonicEndFreq: 1250,
      harmonicGain: 0.07,
      noiseFilterFreq: 3300,
      noiseQ: 6.4,
      noiseGain: 0.07,
      hitOscType: 'triangle',
      hitFreqStart: 440,
      hitFreqEnd: 130,
      specialChords: [587.33, 739.99, 880, 1174.66, 1479.98],
      specialOscType: 'triangle',
      specialSubFreq: 185,
    },
    behavior: {
      holdStance: 'bow_poise',
      attackMotion: 'bow_draw',
      slashColor: 0x10b981,
      slashSecondaryColor: 0xa7f3d0,
      specialPrimaryHex: '#10b981',
      specialSecondaryHex: '#a7f3d0',
      projectileTint: 0x34d399,
      reachBonus: 22,
      arcSpreadRad: 1.45,
      lungePx: 0,
      trailWidth: 0.9,
      walkMoveMult: 1.06,
      animTimeScale: 1.22,
      recoilPx: 5,
      comboStepLunges: [0, 0, 0],
      comboStepStyles: ['quick_draw', 'rapid_double', 'wind_volley'],
    },
  },
  wpn_bow_celestial: {
    id: 'wpn_bow_celestial',
    category: 'Arco',
    design: {
      silhouette: 'recurve_bow',
      primaryHex: '#fb923c',
      secondaryHex: '#fef08a',
      edgeHex: '#ffffff',
      hiltHex: '#9a3412',
      pommelGemHex: '#facc15',
      guardStyle: 'recurve_riser',
      bladeLengthScale: 1.15,
      bladeWidthScale: 0.78,
      emissiveIntensity: 0.88,
      metalness: 0.65,
      roughness: 0.28,
    },
    sound: {
      signature: 'astral_bow_flare',
      attackOscType: 'triangle',
      attackFreqStart: 360,
      attackFreqEnd: 180,
      attackDuration: 0.15,
      harmonicOscType: 'sine',
      harmonicFreq: 2280,
      harmonicEndFreq: 1380,
      harmonicGain: 0.075,
      noiseFilterFreq: 3500,
      noiseQ: 6.6,
      noiseGain: 0.075,
      hitOscType: 'triangle',
      hitFreqStart: 480,
      hitFreqEnd: 145,
      specialChords: [659.25, 830.61, 987.77, 1318.51, 1661.22],
      specialOscType: 'sine',
      specialSubFreq: 205,
    },
    behavior: {
      holdStance: 'bow_poise',
      attackMotion: 'bow_draw',
      slashColor: 0xfb923c,
      slashSecondaryColor: 0xfef08a,
      specialPrimaryHex: '#fb923c',
      specialSecondaryHex: '#fef08a',
      projectileTint: 0xfde047,
      reachBonus: 26,
      arcSpreadRad: 1.5,
      lungePx: 0,
      trailWidth: 0.94,
      walkMoveMult: 1.07,
      animTimeScale: 1.26,
      recoilPx: 5,
      comboStepLunges: [0, 0, 0],
      comboStepStyles: ['quick_draw', 'rapid_double', 'wind_volley'],
    },
  },
  wpn_spirit_eclipse: {
    id: 'wpn_spirit_eclipse',
    category: 'Armas Espirituais',
    design: {
      silhouette: 'spirit_wings',
      primaryHex: '#f43f5e',
      secondaryHex: '#c084fc',
      edgeHex: '#fecdd3',
      hiltHex: '#1e1b4b',
      pommelGemHex: '#f43f5e',
      guardStyle: 'seraphic_wing',
      bladeLengthScale: 1.18,
      bladeWidthScale: 1.06,
      emissiveIntensity: 1.0,
      metalness: 0.85,
      roughness: 0.12,
    },
    sound: {
      signature: 'eclipse_spirit_resonance',
      attackOscType: 'sine',
      attackFreqStart: 940,
      attackFreqEnd: 1420,
      attackDuration: 0.17,
      harmonicOscType: 'sine',
      harmonicFreq: 1880,
      harmonicEndFreq: 2820,
      harmonicGain: 0.08,
      noiseFilterFreq: 2800,
      noiseQ: 4.0,
      noiseGain: 0.055,
      echoDelaySec: 0.052,
      echoPitchMult: 1.52,
      hitOscType: 'sine',
      hitFreqStart: 780,
      hitFreqEnd: 390,
      specialChords: [587.33, 739.99, 880, 1174.66, 1760],
      specialOscType: 'sine',
      specialSubFreq: 293.66,
    },
    behavior: {
      holdStance: 'spirit_hover',
      attackMotion: 'seraph_weave',
      slashColor: 0xf43f5e,
      slashSecondaryColor: 0xc084fc,
      specialPrimaryHex: '#f43f5e',
      specialSecondaryHex: '#c084fc',
      projectileTint: 0xfb7185,
      reachBonus: 22,
      arcSpreadRad: 2.35,
      lungePx: 17,
      trailWidth: 1.32,
      walkMoveMult: 1.07,
      animTimeScale: 1.32,
      recoilPx: 0,
      comboStepLunges: [14, 16, 22],
      comboStepStyles: ['seraph_arc', 'wing_sweep', 'aurora_converge'],
    },
  },
  wpn_dual_serafim: {
    id: 'wpn_dual_serafim',
    category: 'Espadas Duplas',
    design: {
      silhouette: 'twin_edge',
      primaryHex: '#fbbf24',
      secondaryHex: '#f8fafc',
      edgeHex: '#fef9c3',
      hiltHex: '#78350f',
      pommelGemHex: '#f97316',
      guardStyle: 'twin_angled',
      bladeLengthScale: 1.08,
      bladeWidthScale: 0.96,
      emissiveIntensity: 0.85,
      metalness: 0.92,
      roughness: 0.16,
    },
    sound: {
      signature: 'dual_seraph_flurry',
      attackOscType: 'triangle',
      attackFreqStart: 740,
      attackFreqEnd: 240,
      attackDuration: 0.11,
      harmonicOscType: 'sine',
      harmonicFreq: 1480,
      harmonicEndFreq: 960,
      harmonicGain: 0.07,
      noiseFilterFreq: 2400,
      noiseQ: 2.5,
      noiseGain: 0.085,
      echoDelaySec: 0.045,
      echoPitchMult: 1.28,
      hitOscType: 'triangle',
      hitFreqStart: 320,
      hitFreqEnd: 92,
      specialChords: [659.25, 830.61, 987.77, 1318.51],
      specialOscType: 'triangle',
      specialSubFreq: 185,
    },
    behavior: {
      holdStance: 'twin_ready',
      attackMotion: 'cross_flurry',
      slashColor: 0xfbbf24,
      slashSecondaryColor: 0xf8fafc,
      specialPrimaryHex: '#fbbf24',
      specialSecondaryHex: '#f8fafc',
      projectileTint: 0xfde047,
      reachBonus: 12,
      arcSpreadRad: 2.1,
      lungePx: 16,
      trailWidth: 1.08,
      walkMoveMult: 1.07,
      animTimeScale: 1.28,
      recoilPx: 0,
      comboStepLunges: [12, 14, 22],
      comboStepStyles: ['slash_right', 'slash_left', 'cross_x'],
    },
  },
  wpn_greatsword_celeste: {
    id: 'wpn_greatsword_celeste',
    category: 'Espadão',
    design: {
      silhouette: 'titan_greatsword',
      primaryHex: '#38bdf8',
      secondaryHex: '#fde047',
      edgeHex: '#e0f2fe',
      hiltHex: '#1e3a8a',
      pommelGemHex: '#38bdf8',
      guardStyle: 'heavy_winged',
      bladeLengthScale: 1.34,
      bladeWidthScale: 1.6,
      emissiveIntensity: 0.72,
      metalness: 0.9,
      roughness: 0.2,
    },
    sound: {
      signature: 'celestial_cleave',
      attackOscType: 'sawtooth',
      attackFreqStart: 185,
      attackFreqEnd: 52,
      attackDuration: 0.22,
      harmonicOscType: 'triangle',
      harmonicFreq: 310,
      harmonicEndFreq: 110,
      harmonicGain: 0.085,
      noiseFilterFreq: 680,
      noiseQ: 1.25,
      noiseGain: 0.14,
      hitOscType: 'sawtooth',
      hitFreqStart: 145,
      hitFreqEnd: 44,
      specialChords: [130.81, 164.81, 196.0, 261.63],
      specialOscType: 'sawtooth',
      specialSubFreq: 65,
    },
    behavior: {
      holdStance: 'shoulder_heavy',
      attackMotion: 'titan_cleave',
      slashColor: 0x38bdf8,
      slashSecondaryColor: 0xfde047,
      specialPrimaryHex: '#38bdf8',
      specialSecondaryHex: '#fde047',
      projectileTint: 0x38bdf8,
      reachBonus: 24,
      arcSpreadRad: 2.6,
      lungePx: 10,
      trailWidth: 1.58,
      walkMoveMult: 0.92,
      animTimeScale: 0.82,
      recoilPx: 0,
      comboStepLunges: [5, 8, 18],
      comboStepStyles: ['heavy_sweep', 'reverse_cleave', 'ground_slam'],
    },
  },
  wpn_magic_blade_rubi: {
    id: 'wpn_magic_blade_rubi',
    category: 'Lâminas Mágicas',
    design: {
      silhouette: 'ether_crescents',
      primaryHex: '#f43f5e',
      secondaryHex: '#fb923c',
      edgeHex: '#ffe4e6',
      hiltHex: '#4c0519',
      pommelGemHex: '#f97316',
      guardStyle: 'runic_halo',
      bladeLengthScale: 1.08,
      bladeWidthScale: 0.96,
      emissiveIntensity: 0.88,
      metalness: 0.82,
      roughness: 0.18,
    },
    sound: {
      signature: 'ruby_ether_chime',
      attackOscType: 'triangle',
      attackFreqStart: 860,
      attackFreqEnd: 420,
      attackDuration: 0.13,
      harmonicOscType: 'sine',
      harmonicFreq: 1760,
      harmonicEndFreq: 2100,
      harmonicGain: 0.08,
      noiseFilterFreq: 2600,
      noiseQ: 3.1,
      noiseGain: 0.075,
      hitOscType: 'sine',
      hitFreqStart: 620,
      hitFreqEnd: 240,
      specialChords: [523.25, 659.25, 783.99, 1046.5],
      specialOscType: 'triangle',
      specialSubFreq: 190,
    },
    behavior: {
      holdStance: 'ether_orbit',
      attackMotion: 'crescent_wave',
      slashColor: 0xf43f5e,
      slashSecondaryColor: 0xfb923c,
      specialPrimaryHex: '#f43f5e',
      specialSecondaryHex: '#fb923c',
      projectileTint: 0xfb7185,
      reachBonus: 14,
      arcSpreadRad: 2.0,
      lungePx: 12,
      trailWidth: 1.15,
      walkMoveMult: 1.04,
      animTimeScale: 1.18,
      recoilPx: 0,
      comboStepLunges: [8, 10, 14],
      comboStepStyles: ['crescent_right', 'crescent_left', 'ether_nova'],
    },
  },
  wpn_staff_carmesim: {
    id: 'wpn_staff_carmesim',
    category: 'Cajado Arcano',
    design: {
      silhouette: 'arcane_staff',
      primaryHex: '#ef4444',
      secondaryHex: '#fde047',
      edgeHex: '#fef2f2',
      hiltHex: '#450a0a',
      pommelGemHex: '#f97316',
      guardStyle: 'crown_prongs',
      bladeLengthScale: 1.24,
      bladeWidthScale: 0.72,
      emissiveIntensity: 0.94,
      metalness: 0.74,
      roughness: 0.22,
    },
    sound: {
      signature: 'crimson_staff_flare',
      attackOscType: 'sine',
      attackFreqStart: 615,
      attackFreqEnd: 1120,
      attackDuration: 0.16,
      harmonicOscType: 'triangle',
      harmonicFreq: 1320,
      harmonicEndFreq: 1980,
      harmonicGain: 0.085,
      noiseFilterFreq: 1850,
      noiseQ: 2.6,
      noiseGain: 0.06,
      hitOscType: 'sine',
      hitFreqStart: 540,
      hitFreqEnd: 190,
      specialChords: [440, 554.37, 659.25, 880],
      specialOscType: 'sine',
      specialSubFreq: 165,
    },
    behavior: {
      holdStance: 'staff_upright',
      attackMotion: 'arcane_cast',
      slashColor: 0xef4444,
      slashSecondaryColor: 0xfde047,
      specialPrimaryHex: '#ef4444',
      specialSecondaryHex: '#fde047',
      projectileTint: 0xf97316,
      reachBonus: 20,
      arcSpreadRad: 1.65,
      lungePx: 0,
      trailWidth: 1.05,
      walkMoveMult: 1.02,
      animTimeScale: 1.12,
      recoilPx: 6,
      comboStepLunges: [0, 0, 0],
      comboStepStyles: ['arcane_orb', 'dual_bolts', 'star_burst'],
    },
  },
  wpn_grimorio_abismo: {
    id: 'wpn_grimorio_abismo',
    category: 'Grimório',
    design: {
      silhouette: 'arcane_grimoire',
      primaryHex: '#9333ea',
      secondaryHex: '#f43f5e',
      edgeHex: '#f3e8ff',
      hiltHex: '#1e1b4b',
      pommelGemHex: '#f43f5e',
      guardStyle: 'gilded_clasp',
      bladeLengthScale: 1.02,
      bladeWidthScale: 1.04,
      emissiveIntensity: 0.88,
      metalness: 0.62,
      roughness: 0.3,
    },
    sound: {
      signature: 'abyss_tome_whisper',
      attackOscType: 'sine',
      attackFreqStart: 525,
      attackFreqEnd: 940,
      attackDuration: 0.15,
      harmonicOscType: 'triangle',
      harmonicFreq: 1240,
      harmonicEndFreq: 1680,
      harmonicGain: 0.08,
      noiseFilterFreq: 2100,
      noiseQ: 3.0,
      noiseGain: 0.06,
      hitOscType: 'sine',
      hitFreqStart: 500,
      hitFreqEnd: 210,
      specialChords: [392.0, 493.88, 587.33, 783.99],
      specialOscType: 'sine',
      specialSubFreq: 146.83,
    },
    behavior: {
      holdStance: 'grimoire_cradle',
      attackMotion: 'grimoire_sigil_cast',
      slashColor: 0x9333ea,
      slashSecondaryColor: 0xf43f5e,
      specialPrimaryHex: '#9333ea',
      specialSecondaryHex: '#f43f5e',
      projectileTint: 0xc084fc,
      reachBonus: 18,
      arcSpreadRad: 1.75,
      lungePx: 0,
      trailWidth: 1.02,
      walkMoveMult: 1.03,
      animTimeScale: 1.15,
      recoilPx: 4,
      comboStepLunges: [0, 0, 0],
      comboStepStyles: ['rune_bolt', 'page_scatter', 'sigil_detonate'],
    },
  },
  wpn_spear_relampago: {
    id: 'wpn_spear_relampago',
    category: 'Lança',
    design: {
      silhouette: 'dragon_spear',
      primaryHex: '#fde047',
      secondaryHex: '#38bdf8',
      edgeHex: '#fefce8',
      hiltHex: '#1e293b',
      pommelGemHex: '#38bdf8',
      guardStyle: 'dragon_flange',
      bladeLengthScale: 1.32,
      bladeWidthScale: 0.72,
      emissiveIntensity: 0.86,
      metalness: 0.9,
      roughness: 0.16,
    },
    sound: {
      signature: 'thunder_spear_thrust',
      attackOscType: 'triangle',
      attackFreqStart: 1050,
      attackFreqEnd: 310,
      attackDuration: 0.13,
      harmonicOscType: 'sine',
      harmonicFreq: 1920,
      harmonicEndFreq: 980,
      harmonicGain: 0.08,
      noiseFilterFreq: 3400,
      noiseQ: 3.4,
      noiseGain: 0.095,
      hitOscType: 'triangle',
      hitFreqStart: 460,
      hitFreqEnd: 130,
      specialChords: [587.33, 739.99, 880, 1174.66],
      specialOscType: 'triangle',
      specialSubFreq: 165,
    },
    behavior: {
      holdStance: 'lance_low',
      attackMotion: 'piercing_thrust',
      slashColor: 0xfde047,
      slashSecondaryColor: 0x38bdf8,
      specialPrimaryHex: '#fde047',
      specialSecondaryHex: '#38bdf8',
      projectileTint: 0xfde047,
      reachBonus: 28,
      arcSpreadRad: 1.25,
      lungePx: 26,
      trailWidth: 0.92,
      walkMoveMult: 1.03,
      animTimeScale: 1.24,
      recoilPx: 0,
      comboStepLunges: [18, 22, 34],
      comboStepStyles: ['quick_jab', 'double_skewer', 'meteor_lance'],
    },
  },
  wpn_shield_abissal: {
    id: 'wpn_shield_abissal',
    category: 'Espada e Escudo',
    design: {
      silhouette: 'sword_shield',
      primaryHex: '#a855f7',
      secondaryHex: '#e2e8f0',
      edgeHex: '#f5d0fe',
      hiltHex: '#0f172a',
      pommelGemHex: '#a855f7',
      guardStyle: 'heraldic_kite',
      bladeLengthScale: 0.96,
      bladeWidthScale: 0.98,
      emissiveIntensity: 0.65,
      metalness: 0.88,
      roughness: 0.22,
    },
    sound: {
      signature: 'abyssal_aegis_clang',
      attackOscType: 'triangle',
      attackFreqStart: 445,
      attackFreqEnd: 155,
      attackDuration: 0.14,
      harmonicOscType: 'sine',
      harmonicFreq: 1180,
      harmonicEndFreq: 690,
      harmonicGain: 0.07,
      noiseFilterFreq: 1750,
      noiseQ: 2.0,
      noiseGain: 0.1,
      hitOscType: 'square',
      hitFreqStart: 320,
      hitFreqEnd: 110,
      specialChords: [329.63, 440, 523.25, 659.25],
      specialOscType: 'triangle',
      specialSubFreq: 130,
    },
    behavior: {
      holdStance: 'shield_guard',
      attackMotion: 'shield_bash_slash',
      slashColor: 0xa855f7,
      slashSecondaryColor: 0xe2e8f0,
      specialPrimaryHex: '#a855f7',
      specialSecondaryHex: '#e2e8f0',
      projectileTint: 0xc084fc,
      reachBonus: 6,
      arcSpreadRad: 1.85,
      lungePx: 14,
      trailWidth: 1.05,
      walkMoveMult: 0.98,
      animTimeScale: 1.12,
      recoilPx: 0,
      comboStepLunges: [10, 12, 20],
      comboStepStyles: ['shield_jab', 'sword_sweep', 'aegis_charge'],
    },
  },
  wpn_spirit_serafim: {
    id: 'wpn_spirit_serafim',
    category: 'Armas Espirituais',
    design: {
      silhouette: 'spirit_wings',
      primaryHex: '#38bdf8',
      secondaryHex: '#f8fafc',
      edgeHex: '#e0f2fe',
      hiltHex: '#0c4a6e',
      pommelGemHex: '#38bdf8',
      guardStyle: 'seraphic_wing',
      bladeLengthScale: 1.14,
      bladeWidthScale: 1.0,
      emissiveIntensity: 0.96,
      metalness: 0.82,
      roughness: 0.14,
    },
    sound: {
      signature: 'stellar_spirit_choir',
      attackOscType: 'sine',
      attackFreqStart: 1020,
      attackFreqEnd: 1580,
      attackDuration: 0.16,
      harmonicOscType: 'sine',
      harmonicFreq: 2040,
      harmonicEndFreq: 2980,
      harmonicGain: 0.08,
      noiseFilterFreq: 3100,
      noiseQ: 4.2,
      noiseGain: 0.05,
      echoDelaySec: 0.05,
      echoPitchMult: 1.5,
      hitOscType: 'sine',
      hitFreqStart: 840,
      hitFreqEnd: 410,
      specialChords: [659.25, 830.61, 987.77, 1318.51, 1975.53],
      specialOscType: 'sine',
      specialSubFreq: 329.63,
    },
    behavior: {
      holdStance: 'spirit_hover',
      attackMotion: 'seraph_weave',
      slashColor: 0x38bdf8,
      slashSecondaryColor: 0xf8fafc,
      specialPrimaryHex: '#38bdf8',
      specialSecondaryHex: '#f8fafc',
      projectileTint: 0x7dd3fc,
      reachBonus: 20,
      arcSpreadRad: 2.3,
      lungePx: 16,
      trailWidth: 1.26,
      walkMoveMult: 1.07,
      animTimeScale: 1.3,
      recoilPx: 0,
      comboStepLunges: [14, 16, 22],
      comboStepStyles: ['seraph_arc', 'wing_sweep', 'aurora_converge'],
    },
  },
};

const CATEGORY_DEFAULT_ID: Record<WeaponCategory, string> = {
  'Espadas Duplas': 'wpn_dual_ruptura',
  Katana: 'wpn_katana_prata',
  Espadão: 'wpn_greatsword_tita',
  'Lâminas Mágicas': 'wpn_magic_blade_eter',
  'Cajado Arcano': 'wpn_staff_eldoria',
  Grimório: 'wpn_grimorio_nucleos',
  Lança: 'wpn_spear_dragao',
  'Espada e Escudo': 'wpn_shield_valdora',
  Arco: 'wpn_bow_vento',
  'Armas Espirituais': 'wpn_spirit_dual',
};

export function getWeaponDesignSpec(
  weaponId?: string | null,
  category: WeaponCategory = 'Espadas Duplas'
): WeaponDesignSpec {
  const normalizedId = weaponId ? weaponId.split('__')[0] : null;
  if (normalizedId && SPECS_BY_ID[normalizedId]) {
    return SPECS_BY_ID[normalizedId];
  }
  const fallbackId = CATEGORY_DEFAULT_ID[category] ?? 'wpn_dual_ruptura';
  return SPECS_BY_ID[fallbackId];
}

export function getAllWeaponDesignSpecs(): WeaponDesignSpec[] {
  return Object.values(SPECS_BY_ID);
}

export interface WeaponHandKinematicsInput {
  weaponId?: string;
  category: WeaponCategory;
  state: 'idle' | 'walk' | 'run' | 'atk1' | 'atk2' | 'atk3' | 'cast' | 'other';
  phase: number; // 0..3 for idle/atk/cast, 0..5 for walk/run
  stride: number;
  facingUp: boolean;
  facingLeft: boolean;
  isSide: boolean;
  hSign: number;
  tx: number;
  cy: number;
}

export interface WeaponHandPose {
  handLX: number;
  handLY: number;
  handRX: number;
  handRY: number;
  weaponLX: number;
  weaponLY: number;
  weaponRX: number;
  weaponRY: number;
  leftAngle: number;
  rightAngle: number;
  leftSlashBoost: boolean;
  rightSlashBoost: boolean;
  isTwoHandedGrip: boolean;
  shieldInFront: boolean;
}

/**
 * Pure kinematic solver that gives every weapon category a physically distinct
 * stance, gait sway, two-handed grip / floating hover / bow draw, and 3-hit
 * combo choreography in Deoor's hands across all 8 directions.
 */
export function resolveWeaponHandKinematics(input: WeaponHandKinematicsInput): WeaponHandPose {
  const { category, weaponId, state, phase, stride, facingUp, facingLeft, isSide, hSign, tx, cy } = input;
  const { behavior } = getWeaponDesignSpec(weaponId, category);

  const isIdle = state === 'idle';
  const isWalk = state === 'walk';
  const isRun = state === 'run';
  const isAtk1 = state === 'atk1';
  const isAtk2 = state === 'atk2';
  const isAtk3 = state === 'atk3';
  const isCast = state === 'cast';
  const isAtk = isAtk1 || isAtk2 || isAtk3;

  const pIdx = Math.max(0, Math.min(3, phase));
  const idleReadyY = isIdle ? [-1.4, -2.5, -2.0, -1.0][pIdx] : 0;
  const idleBreath = isIdle ? [0, 0.08, 0.14, 0.05][pIdx] : 0;
  const gaitBob = isWalk ? Math.sin((phase / 6) * Math.PI * 2) * 1.4 : isRun ? Math.sin((phase / 6) * Math.PI * 2) * 2.4 : 0;
  const armSwing = isWalk || isRun ? stride * 0.56 : 0;
  const sign = facingLeft ? -1 : 1;

  // Defaults (Dual Swords style)
  let handLX = tx - 14.5;
  let handLY = cy + 6.0 + idleReadyY - armSwing;
  let handRX = tx + 14.5;
  let handRY = cy + 6.0 + idleReadyY + armSwing;
  let weaponLX = handLX - 1;
  let weaponLY = handLY + 1;
  let weaponRX = handRX + 1;
  let weaponRY = handRY + 1;
  let leftAngle = (facingUp ? 2.24 : 2.22) - idleBreath;
  let rightAngle = (facingUp ? 0.9 : 0.92) + idleBreath;
  let leftSlashBoost = false;
  let rightSlashBoost = false;
  let isTwoHandedGrip = false;
  let shieldInFront = false;

  if (isSide) {
    handRX = tx + sign * 6.5;
    handRY = cy + 5.5 + idleReadyY + armSwing * 0.45;
    handLX = tx - sign * 6.5;
    handLY = cy + 5.2 + idleReadyY - armSwing * 0.45;
    weaponRX = handRX + sign * 1;
    weaponRY = handRY + 1;
    weaponLX = handLX - sign * 1;
    weaponLY = handLY + 1;
    rightAngle = facingLeft ? 2.55 : 0.58;
    leftAngle = facingLeft ? 0.55 : 2.58;
  }

  // ── 1. IDLE / WALK / RUN / OTHER STANCES ──────────────────────────────────
  if (!isAtk && !isCast) {
    switch (behavior.holdStance) {
      case 'shoulder_heavy': {
        // Massive two-handed claymore angled clearly out & up over shoulder so full broad blade stands out!
        isTwoHandedGrip = true;
        if (isSide) {
          handRX = tx + sign * (isRun ? 4 : 6);
          handRY = cy + (isRun ? 3.5 : 0.5) + gaitBob * 0.55;
          handLX = handRX - sign * 7.5;
          handLY = handRY + 3.2;
          rightAngle = isRun
            ? (facingLeft ? -0.42 : -2.72)
            : facingLeft
            ? -0.78
            : -2.36;
        } else {
          handRX = tx + (isRun ? 13.5 : 15.0);
          handRY = cy + (isRun ? 3.2 : 0.2) + idleReadyY * 0.5 + gaitBob * 0.45;
          handLX = handRX - 9.0;
          handLY = handRY + 4.4;
          rightAngle = isRun
            ? (facingUp ? -1.1 : -0.68)
            : (facingUp ? -1.15 : -0.82) + idleBreath * 0.28;
        }
        weaponRX = handRX;
        weaponRY = handRY;
        break;
      }
      case 'iaido_low': {
        // Coiled samurai hip stance: left hand steadies scabbard side, right hand holds sleek curved Katana outward
        if (isSide) {
          handRX = tx + sign * 3.0;
          handRY = cy + 6.5 + gaitBob * 0.4;
          handLX = tx - sign * 4.5;
          handLY = cy + 4.8 + gaitBob * 0.4;
          rightAngle = facingLeft ? 2.58 : 0.56;
        } else {
          handRX = tx + 14.5;
          handRY = cy + 6.5 + idleReadyY * 0.4 + armSwing * 0.2;
          handLX = tx - 13.2;
          handLY = cy + 4.5 + idleReadyY * 0.5 - armSwing * 0.25;
          rightAngle = (isRun ? 0.56 : 0.76) - idleBreath * 0.2;
        }
        weaponRX = handRX + 1;
        weaponRY = handRY + 1;
        break;
      }
      case 'staff_upright': {
        // Tall sage staff planted prominently at hero's side so shaft + glowing crystal crown stand clear of body
        if (isSide) {
          handRX = tx + sign * 10.5;
          handRY = cy + 0.5 + gaitBob * 0.45;
          handLX = tx + sign * 3.5;
          handLY = cy + 5.0 - gaitBob * 0.3;
          rightAngle = facingLeft ? -1.78 : -1.36;
        } else {
          handRX = tx + 16.5;
          handRY = cy + 1.0 + idleReadyY * 0.5 + gaitBob * 0.35;
          handLX = tx - 13.2;
          handLY = cy + 3.5 + idleReadyY * 0.7 - armSwing * 0.25;
          rightAngle = -1.42 + (isRun ? hSign * 0.16 : idleBreath * 0.22);
        }
        weaponRX = handRX;
        weaponRY = handRY;
        break;
      }
      case 'grimoire_cradle': {
        // Open spellbook cradled visibly in left palm, right hand channeling glowing runes beside pages
        if (isSide) {
          handLX = tx + sign * 10.5;
          handLY = cy + 1.5 + gaitBob * 0.35;
          handRX = tx + sign * 4.0;
          handRY = cy + 5.0 + armSwing * 0.3;
          leftAngle = 0;
          rightAngle = facingLeft ? -2.2 : -0.9;
        } else {
          handLX = tx - 14.5;
          handLY = cy + 2.0 + idleReadyY * 0.6 - armSwing * 0.18;
          handRX = tx + 14.2;
          handRY = cy - 1.5 + idleReadyY * 0.7 + armSwing * 0.22;
          leftAngle = 0;
          rightAngle = -0.65 + idleBreath * 0.4;
        }
        weaponLX = handLX;
        weaponLY = handLY;
        weaponRX = handRX;
        weaponRY = handRY;
        break;
      }
      case 'lance_low': {
        // Two-handed diagonal dragon spear grip across hip, spearhead kept cleanly inside 128px frame
        isTwoHandedGrip = true;
        if (isSide) {
          handRX = tx + sign * 4.5;
          handRY = cy + 4.2 + gaitBob * 0.4;
          handLX = tx - sign * 6.5;
          handLY = cy + 3.2 + gaitBob * 0.35;
          rightAngle = facingLeft ? 2.86 : 0.28;
        } else {
          handRX = tx + 10.5;
          handRY = cy + 5.2 + gaitBob * 0.4;
          handLX = tx - 2.0;
          handLY = cy + 6.8 + gaitBob * 0.4;
          rightAngle = (facingUp ? -1.35 : 0.52) + idleBreath * 0.22;
        }
        weaponRX = handRX;
        weaponRY = handRY;
        break;
      }
      case 'shield_guard': {
        // Knight guard: shield raised forward across chest/flank in ALL 8 directions!
        shieldInFront = true;
        if (isSide) {
          handLX = tx + sign * 8.2;
          handLY = cy + 1.5 + gaitBob * 0.35;
          handRX = tx - sign * 2.5;
          handRY = cy + 5.8 + armSwing * 0.4;
          leftAngle = 0;
          rightAngle = facingLeft ? 2.45 : 0.68;
        } else {
          handLX = tx - 8.6;
          handLY = cy + 1.8 + idleReadyY * 0.6 - armSwing * 0.2;
          handRX = tx + 15.0;
          handRY = cy + 6.0 + idleReadyY * 0.7 + armSwing * 0.4;
          leftAngle = 0;
          rightAngle = (facingUp ? 0.85 : 0.96) + idleBreath * 0.4;
        }
        weaponLX = handLX;
        weaponLY = handLY;
        weaponRX = handRX + (isSide ? sign * 1 : 1);
        weaponRY = handRY + 1;
        break;
      }
      case 'bow_poise': {
        // Archer poise: large recurve bow held clearly outward in left hand, spare arrow poised in right hand
        if (isSide) {
          handLX = tx + sign * 13.5;
          handLY = cy + 0.5 + gaitBob * 0.3;
          handRX = tx + sign * 2.5;
          handRY = cy + 1.5 + gaitBob * 0.3;
          leftAngle = facingLeft ? Math.PI : 0;
          rightAngle = facingLeft ? Math.PI : 0;
        } else {
          handLX = tx - 17.0;
          handLY = cy + 1.5 + idleReadyY * 0.4 - armSwing * 0.18;
          handRX = tx + 13.5;
          handRY = cy + 5.5 + idleReadyY * 0.4 + armSwing * 0.25;
          leftAngle = facingUp ? -1.35 : hSign > 0 ? 0.32 : Math.PI - 0.36;
          rightAngle = facingUp ? -1.35 : 0.76;
        }
        weaponLX = handLX;
        weaponLY = handLY;
        weaponRX = handRX;
        weaponRY = handRY;
        break;
      }
      case 'ether_orbit': {
        // Floating orbiting arcane daggers: detached from hands with rhythmic phase orbit
        const orb = (isIdle ? pIdx * 1.57 : phase * 1.05);
        const bobX = Math.cos(orb) * 3.5;
        const bobY = Math.sin(orb) * 3.2;
        if (isSide) {
          handLX = tx + sign * 4;
          handLY = cy + 4;
          handRX = tx + sign * 8;
          handRY = cy + 3;
          weaponLX = handLX - sign * 8 + bobX;
          weaponLY = handLY - 8 + bobY;
          weaponRX = handRX + sign * 7 - bobX;
          weaponRY = handRY - 7 - bobY;
          leftAngle = orb * 0.35 + (facingLeft ? 2.6 : 0.5);
          rightAngle = -orb * 0.35 + (facingLeft ? 2.4 : 0.7);
        } else {
          handLX = tx - 15.0;
          handLY = cy + 3.5 + idleReadyY;
          handRX = tx + 15.0;
          handRY = cy + 3.5 + idleReadyY;
          weaponLX = handLX - 4.5 + bobX;
          weaponLY = handLY - 7.5 + bobY;
          weaponRX = handRX + 4.5 - bobX;
          weaponRY = handRY - 7.5 - bobY;
          leftAngle = 2.45 + Math.sin(orb) * 0.35;
          rightAngle = 0.68 - Math.sin(orb) * 0.35;
        }
        break;
      }
      case 'spirit_hover': {
        // Seraphic wing-hover: golden/violet blades float majestically behind/beside shoulders like wings
        const hover = isIdle ? [-2, -4.5, -3, -1][pIdx] : -2.5 + gaitBob * 0.8;
        if (isSide) {
          handLX = tx + sign * 4.5;
          handLY = cy + 4.5;
          handRX = tx + sign * 9.5;
          handRY = cy + 3.5;
          weaponLX = tx - sign * 11;
          weaponLY = cy - 9 + hover;
          weaponRX = tx + sign * 13;
          weaponRY = cy - 6 + hover * 0.7;
          leftAngle = facingLeft ? -0.6 : -2.55;
          rightAngle = facingLeft ? 2.85 : 0.28;
        } else {
          handLX = tx - 14.5;
          handLY = cy + 4.2 + idleReadyY * 0.8;
          handRX = tx + 14.5;
          handRY = cy + 4.2 + idleReadyY * 0.8;
          weaponLX = tx - 21.5;
          weaponLY = cy - 6.0 + hover;
          weaponRX = tx + 21.5;
          weaponRY = cy - 6.0 + hover;
          leftAngle = -2.35 + idleBreath * 0.6;
          rightAngle = -0.78 - idleBreath * 0.6;
        }
        break;
      }
      case 'twin_ready':
      default: {
        if (!isSide) {
          handLX = tx - 14.8;
          handRX = tx + 14.8;
          handLY = cy + 6.2 + idleReadyY - armSwing;
          handRY = cy + 6.2 + idleReadyY + armSwing;
          weaponLX = handLX - 1;
          weaponLY = handLY + 1;
          weaponRX = handRX + 1;
          weaponRY = handRY + 1;
          leftAngle = (facingUp ? 2.26 : 2.38) - idleBreath;
          rightAngle = (facingUp ? 0.88 : 0.76) + idleBreath;
        }
        break;
      }
    }

    return {
      handLX,
      handLY,
      handRX,
      handRY,
      weaponLX,
      weaponLY,
      weaponRX,
      weaponRY,
      leftAngle,
      rightAngle,
      leftSlashBoost,
      rightSlashBoost,
      isTwoHandedGrip,
      shieldInFront,
    };
  }

  // ── 2. CASTING POSE ───────────────────────────────────────────────────────
  if (isCast) {
    const lift = [-1, -7, -12, -5][pIdx];
    if (isSide) {
      handRX = tx + sign * 12.5;
      handRY = cy + lift;
      handLX = tx + sign * 4.5;
      handLY = cy + lift * 0.7 + 2;
      rightAngle = facingLeft ? [-2.2, -1.7, -1.45, -2.0][pIdx] : [-0.8, -1.35, -1.65, -1.0][pIdx];
      leftAngle = facingLeft ? 2.6 : 0.5;
    } else {
      handLX = tx - (pIdx === 2 ? 17.5 : 15.0);
      handRX = tx + (pIdx === 2 ? 17.5 : 15.0);
      handLY = cy + 5.0 + lift;
      handRY = cy + 5.0 + lift;
      rightAngle = [0.6, -0.4, -1.05, -0.25][pIdx];
      leftAngle = [2.5, -2.7, -2.1, -2.85][pIdx];
    }
    weaponLX = handLX + (behavior.holdStance === 'spirit_hover' ? -5 : -2);
    weaponLY = handLY - 1;
    weaponRX = handRX + (behavior.holdStance === 'spirit_hover' ? 5 : 2);
    weaponRY = handRY - 1;
    rightSlashBoost = pIdx === 2;
    leftSlashBoost = pIdx === 2;
    return {
      handLX,
      handLY,
      handRX,
      handRY,
      weaponLX,
      weaponLY,
      weaponRX,
      weaponRY,
      leftAngle,
      rightAngle,
      leftSlashBoost,
      rightSlashBoost,
      isTwoHandedGrip,
      shieldInFront: behavior.holdStance === 'shield_guard',
    };
  }

  // ── 3. ATTACK CHOREOGRAPHY (atk1 / atk2 / atk3) ───────────────────────────
  const boostActive = pIdx === 1 || pIdx === 2;
  switch (behavior.attackMotion) {
    case 'titan_cleave': {
      // Heavy two-handed greatsword: atk1 wide cleave, atk2 reverse sweep, atk3 overhead crushing slam
      isTwoHandedGrip = true;
      if (isAtk1) {
        const swingY = [-10.0, 2.0, 9.5, 6.0][pIdx];
        handRX = isSide ? tx + sign * [4, 17, 15, 10][pIdx] : tx + [10, 17, 15, 12][pIdx];
        handRY = cy + swingY;
        handLX = handRX - (isSide ? sign * 5.5 : 7.0);
        handLY = handRY + 3.0;
        rightAngle = isSide
          ? facingLeft
            ? [-0.75, -2.85, 2.35, 2.7][pIdx]
            : [-2.4, -0.3, 0.85, 0.45][pIdx]
          : facingUp
          ? [-2.75, -1.6, -0.65, -1.1][pIdx]
          : [-2.35, 0.15, 1.35, 0.95][pIdx];
      } else if (isAtk2) {
        const swingY = [9.0, 0.0, -9.0, -4.0][pIdx];
        handRX = isSide ? tx + sign * [6, 17, 13, 9][pIdx] : tx + [-10, 8, 16, 12][pIdx];
        handRY = cy + swingY;
        handLX = handRX - (isSide ? sign * 5.0 : 6.5);
        handLY = handRY + 2.5;
        rightAngle = isSide
          ? facingLeft
            ? [2.3, 3.0, -2.0, -1.4][pIdx]
            : [0.85, 0.0, -1.1, -1.65][pIdx]
          : [1.3, -0.25, -1.9, -1.1][pIdx];
      } else {
        // atk3: Two-handed overhead ground slam!
        const slamY = [-14.0, -2.0, 11.5, 9.0][pIdx];
        handRX = isSide ? tx + sign * [2, 15, 18, 14][pIdx] : tx + [4, 10, 12, 9][pIdx];
        handRY = cy + slamY;
        handLX = handRX - (isSide ? sign * 4.5 : 6.0);
        handLY = handRY + 1.5;
        rightAngle = isSide
          ? facingLeft
            ? [-1.45, 2.8, 2.0, 2.25][pIdx]
            : [-1.65, 0.35, 1.15, 0.9][pIdx]
          : [-1.65, 0.7, 1.48, 1.25][pIdx];
      }
      weaponRX = handRX;
      weaponRY = handRY;
      rightSlashBoost = boostActive;
      break;
    }

    case 'iaido_arc': {
      // Katana: atk1 flash horizontal draw, atk2 rising reverse cut, atk3 forward iai-dash finish
      if (isAtk1) {
        handLX = tx - (isSide ? sign * 4 : 13);
        handLY = cy + 4.5;
        handRX = isSide ? tx + sign * [0, 18, 19, 12][pIdx] : tx + [10, 18, 17, 13][pIdx];
        handRY = cy + [7.0, 1.0, 2.5, 5.0][pIdx];
        rightAngle = isSide
          ? facingLeft
            ? [0.65, 2.95, 3.45, 2.9][pIdx]
            : [2.45, -0.25, 0.55, 0.3][pIdx]
          : facingUp
          ? [-2.6, -1.25, -0.1, -0.5][pIdx]
          : [2.4, -0.45, 0.95, 1.25][pIdx];
      } else if (isAtk2) {
        handLX = tx - (isSide ? sign * 3 : 12);
        handLY = cy + 3.5;
        handRX = isSide ? tx + sign * [4, 16, 14, 10][pIdx] : tx + [-6, 12, 16, 12][pIdx];
        handRY = cy + [7.5, -2.5, -7.5, -2.0][pIdx];
        rightAngle = isSide
          ? facingLeft
            ? [2.6, -2.4, -1.8, -2.1][pIdx]
            : [0.55, -0.6, -1.25, -0.9][pIdx]
          : [1.55, 0.15, -1.1, -0.6][pIdx];
      } else {
        // atk3: Lightning forward iaijutsu draw-dash
        handLX = tx - (isSide ? sign * 7 : 15);
        handLY = cy + 5.5;
        handRX = isSide ? tx + sign * [-2, 22, 20, 13][pIdx] : tx + [6, 20, 18, 12][pIdx];
        handRY = cy + [6.5, 0.5, 1.5, 4.5][pIdx];
        rightAngle = isSide
          ? facingLeft
            ? [0.5, Math.PI, 3.35, 2.85][pIdx]
            : [2.5, 0, 0.45, 0.25][pIdx]
          : [2.55, -0.65, 0.95, 1.4][pIdx];
      }
      weaponRX = handRX + (isSide ? sign * 2 : 2);
      weaponRY = handRY;
      rightSlashBoost = boostActive;
      break;
    }

    case 'piercing_thrust': {
      // Two-handed Dragon Spear across all 3 hits: atk1 single thrust, atk2 double rapid jab, atk3 comet pierce
      isTwoHandedGrip = true;
      const thrustExtend = isAtk2
        ? [2, 13, 6, 14][pIdx]
        : isAtk3
        ? [-4, 15, 17, 7][pIdx]
        : [0, 11, 13, 5][pIdx];
      if (isSide) {
        handRX = tx + sign * (4 + thrustExtend);
        handRY = cy + 2.5 + (isAtk2 && pIdx === 2 ? -2.5 : 0);
        handLX = handRX - sign * 11.5;
        handLY = handRY + 1.5;
        rightAngle = facingLeft ? Math.PI : 0;
      } else {
        handRX = tx + (facingUp ? 10 : 14) + hSign * thrustExtend * 0.65;
        handRY = cy + (facingUp ? -thrustExtend * 0.95 : 2.5 + (hSign === 0 ? thrustExtend * 0.72 : 0));
        handLX = handRX - 9.5;
        handLY = handRY + (facingUp ? 4.5 : -2.5);
        const baseAng = facingUp ? -1.55 : hSign < 0 ? 3.02 : hSign > 0 ? 0.12 : 1.5;
        rightAngle = baseAng + (isAtk2 ? [-0.12, 0.04, -0.06, 0.08][pIdx] : [-0.22, 0, 0.04, 0.14][pIdx]);
      }
      weaponRX = handRX;
      weaponRY = handRY;
      rightSlashBoost = boostActive;
      break;
    }

    case 'shield_bash_slash': {
      // Sword + Shield: atk1 sword cut, atk2 SHIELD BASH forward, atk3 wide guard sweep
      shieldInFront = true;
      if (isAtk2) {
        // Shield slams forward!
        if (isSide) {
          handLX = tx + sign * [5, 18, 17, 10][pIdx];
          handLY = cy + [-1, -2, 0, 2][pIdx];
          handRX = tx - sign * [3, 6, 4, 2][pIdx];
          handRY = cy + 5;
          leftAngle = 0;
          rightAngle = facingLeft ? 2.4 : 0.75;
        } else {
          handLX = tx - 4 + hSign * [1, 8, 7, 3][pIdx];
          handLY = cy + [2, -2, 0, 3][pIdx];
          handRX = tx + 14;
          handRY = cy + 5;
          leftAngle = 0;
          rightAngle = [-0.7, -0.2, 0.5, 0.4][pIdx];
        }
        leftSlashBoost = boostActive;
      } else {
        if (isSide) {
          handLX = tx + sign * 8;
          handLY = cy + 1.5;
          handRX = tx + sign * [3, 15, 14, 9][pIdx];
          handRY = cy + [-4, 2, 5, 4][pIdx];
          leftAngle = 0;
          rightAngle = facingLeft ? [1.7, 3.2, 3.6, 2.8][pIdx] : [-1.1, 0.1, 0.65, 0.4][pIdx];
        } else {
          handLX = tx - 8.5;
          handLY = cy + 1.5;
          handRX = tx + [12, 17, 16, 14][pIdx];
          handRY = cy + [-3, 3, 6, 4][pIdx];
          leftAngle = 0;
          rightAngle = isAtk3
            ? [1.1, 2.4, 2.8, 1.8][pIdx]
            : facingUp
            ? [-2.0, -0.8, -0.3, -0.7][pIdx]
            : [-1.1, 0.35, 0.9, 0.6][pIdx];
        }
        rightSlashBoost = boostActive;
      }
      weaponLX = handLX;
      weaponLY = handLY;
      weaponRX = handRX + (isSide ? sign * 1 : 2);
      weaponRY = handRY + 1;
      break;
    }

    case 'bow_draw': {
      // Recurve Bow: handLX aims bow outward, handRX pulls arrow & bowstring back at pIdx 0 then releases at 1!
      const pullDist = [9.5, 2.0, 0.5, 4.0][pIdx];
      if (isSide) {
        handLX = tx + sign * 14.0;
        handLY = cy + (isAtk3 ? -1.5 : 0.5);
        handRX = tx + sign * (10.0 - pullDist);
        handRY = cy + 0.8;
        leftAngle = facingLeft ? Math.PI : 0;
        rightAngle = facingLeft ? Math.PI : 0;
      } else {
        handLX = tx - 17.0;
        handLY = cy + (isAtk3 ? -1.5 : 0.5);
        handRX = tx + 6.0 + pullDist * 0.55;
        handRY = cy + 1.2;
        leftAngle = facingUp ? -1.45 : hSign < 0 ? Math.PI : 0;
        rightAngle = leftAngle;
      }
      weaponLX = handLX;
      weaponLY = handLY;
      weaponRX = handRX;
      weaponRY = handRY;
      leftSlashBoost = pIdx === 0; // visibly bends bowstring during draw frame!
      rightSlashBoost = pIdx === 1 || pIdx === 2;
      break;
    }

    case 'arcane_cast': {
      // Arcane Staff: upright casting channels, atk2 swirls orb horizontally, atk3 raises high & slams rune
      const liftC = isAtk3 ? [-4, -12, -4, 1][pIdx] : isAtk2 ? [-2, -6, -8, -3][pIdx] : [-2, -7, -9, -4][pIdx];
      if (isSide) {
        handRX = tx + sign * [7, 14, 15, 10][pIdx];
        handRY = cy + liftC;
        handLX = tx + sign * 4;
        handLY = cy + 3;
        rightAngle = facingLeft ? [-1.9, -1.55, -1.35, -1.7][pIdx] : [-1.2, -1.55, -1.75, -1.4][pIdx];
        leftAngle = facingLeft ? 2.4 : 0.7;
      } else {
        handRX = tx + 16.0;
        handRY = cy + liftC;
        handLX = tx - 14.0;
        handLY = cy + [4, -1, -3, 3][pIdx];
        rightAngle = isAtk2 ? [-1.5, -1.1, -0.7, -1.3][pIdx] : [-1.45, -1.25, -1.6, -1.45][pIdx];
        leftAngle = 2.4;
      }
      weaponRX = handRX;
      weaponRY = handRY;
      rightSlashBoost = boostActive;
      break;
    }

    case 'grimoire_sigil_cast': {
      // Grimoire: left hand lifts open illuminated tome forward while right hand inscribes luminous sigils!
      const bookLift = isAtk3 ? [-2, -7, -9, -3][pIdx] : [0, -3, -4, -1][pIdx];
      const castReach = [4, 15, 18, 9][pIdx];
      if (isSide) {
        handLX = tx + sign * [9, 13, 14, 10][pIdx];
        handLY = cy + 1 + bookLift * 0.5;
        handRX = tx + sign * (4 + castReach * 0.65);
        handRY = cy - 4 + bookLift;
        leftAngle = 0;
        rightAngle = facingLeft ? Math.PI : 0;
      } else {
        handLX = tx - 14.5;
        handLY = cy + 1.5 + bookLift * 0.6;
        handRX = tx + [12, 18, 19, 14][pIdx];
        handRY = cy + [-1, -7, -9, -2][pIdx];
        leftAngle = 0;
        rightAngle = isAtk2 ? -0.9 : -0.35;
      }
      weaponLX = handLX;
      weaponLY = handLY;
      weaponRX = handRX;
      weaponRY = handRY;
      leftSlashBoost = boostActive;
      rightSlashBoost = boostActive;
      break;
    }

    case 'crescent_wave': {
      // Floating / Orbiting Magic Kris blades sweep outward in tight horizontal figure-8 crescents
      const sweepRadius = [12, 24, 26, 17][pIdx];
      const thetaR = isAtk1 ? [-1.2, 0.1, 0.9, 0.6][pIdx] : isAtk2 ? [1.2, -0.2, -1.1, -0.5][pIdx] : [0.3, 1.7, 2.8, 1.2][pIdx];
      const thetaL = isAtk1 ? [2.2, 2.6, 2.9, 2.4][pIdx] : isAtk2 ? [1.2, 2.6, 3.2, 2.3][pIdx] : [2.8, 1.4, 0.3, 1.9][pIdx];
      if (isSide) {
        handRX = tx + sign * 11;
        handRY = cy + 1;
        handLX = tx + sign * 5;
        handLY = cy + 3;
        weaponRX = tx + sign * (12 + Math.cos(thetaR) * 11);
        weaponRY = cy - 3 + Math.sin(thetaR) * 11;
        weaponLX = tx - sign * 6 + Math.cos(thetaL) * 8;
        weaponLY = cy - 6 + Math.sin(thetaL) * 9;
        rightAngle = (facingLeft ? Math.PI : 0) + thetaR * 0.55;
        leftAngle = (facingLeft ? 0 : Math.PI) + thetaL * 0.45;
      } else {
        handRX = tx + 15.5;
        handRY = cy + [2, -1, 1, 3][pIdx];
        handLX = tx - 15.5;
        handLY = cy + [2, -1, 1, 3][pIdx];
        weaponRX = tx + Math.cos(thetaR) * sweepRadius;
        weaponRY = cy - 3 + Math.sin(thetaR) * (sweepRadius * 0.65);
        weaponLX = tx + Math.cos(thetaL) * sweepRadius;
        weaponLY = cy - 3 + Math.sin(thetaL) * (sweepRadius * 0.65);
        rightAngle = thetaR;
        leftAngle = thetaL;
      }
      rightSlashBoost = boostActive;
      leftSlashBoost = boostActive;
      break;
    }

    case 'seraph_weave': {
      // Spirit Wing-Blades flare overhead like seraphic wings then converge forward as twin spirit lances
      const wingSpread = [18, 28, 30, 20][pIdx];
      const wingLift = isAtk1 ? [-12, -4, 4, -2][pIdx] : isAtk2 ? [-14, -10, -2, -8][pIdx] : [-16, -6, 6, -4][pIdx];
      if (isSide) {
        handRX = tx + sign * 9;
        handRY = cy + 2;
        handLX = tx + sign * 3;
        handLY = cy + 4;
        weaponRX = tx + sign * (14 + (boostActive ? 10 : 2));
        weaponRY = cy + wingLift - 4;
        weaponLX = tx - sign * 8;
        weaponLY = cy + wingLift - 9;
        rightAngle = facingLeft ? Math.PI - 0.18 : 0.18;
        leftAngle = facingLeft ? Math.PI + 0.35 : -0.35;
      } else {
        handRX = tx + 14.5;
        handRY = cy + [3, -2, 0, 3][pIdx];
        handLX = tx - 14.5;
        handLY = cy + [3, -2, 0, 3][pIdx];
        weaponRX = tx + wingSpread;
        weaponRY = cy + wingLift;
        weaponLX = tx - wingSpread;
        weaponLY = cy + wingLift;
        rightAngle = isAtk3 ? 1.55 : isAtk2 ? -0.35 : 0.45;
        leftAngle = isAtk3 ? 1.59 : isAtk2 ? -2.78 : 2.68;
      }
      rightSlashBoost = boostActive;
      leftSlashBoost = boostActive;
      break;
    }

    case 'cross_flurry':
    default: {
      if (isSide) {
        handRX = tx + sign * (pIdx === 0 ? 4 : 16);
        handRY = cy + [0, 2, 4, 3][pIdx];
        handLX = tx - sign * (isAtk2 ? -8 : 7);
        handLY = cy + [2, 3, 1, 4][pIdx];
        rightAngle = facingLeft
          ? [1.8, Math.PI + 0.12, Math.PI + 0.55, 2.7][pIdx]
          : [-1.1, -0.12, 0.48, 0.25][pIdx];
        leftAngle = facingLeft ? 0.55 : 2.58;
      } else if (isAtk1) {
        handRX = tx + 16.5;
        handLX = tx - 14.5;
        handRY = cy + 6.0;
        handLY = cy + 6.0;
        rightAngle = facingUp ? [-2.1, -0.9, -0.35, -0.7][pIdx] : [-1.15, 0.35, 0.85, 0.65][pIdx];
        leftAngle = facingUp ? -2.2 : 2.15;
        rightSlashBoost = boostActive;
      } else if (isAtk2) {
        handRX = tx + 14.5;
        handLX = tx - 16.5;
        handRY = cy + 6.0;
        handLY = cy + 5.5;
        rightAngle = facingUp ? [-0.9, -0.5, -0.2, -0.6][pIdx] : [-0.4, 0.25, 0.6, 0.5][pIdx];
        leftAngle = facingUp ? [-1.6, -2.5, -2.9, -2.3][pIdx] : [1.4, 2.65, 3.1, 2.4][pIdx];
        leftSlashBoost = boostActive;
      } else {
        handRX = tx + 16.5 - (pIdx === 1 ? 3 : 0);
        handLX = tx - 16.5 + (pIdx === 1 ? 3 : 0);
        handRY = cy + 5.5;
        handLY = cy + 5.5;
        rightAngle = [1.0, 2.35, 2.75, 1.8][pIdx];
        leftAngle = [2.1, 0.78, 0.38, 1.3][pIdx];
        rightSlashBoost = boostActive;
        leftSlashBoost = boostActive;
      }
      weaponRX = handRX + (isSide ? sign * 2 : 2);
      weaponRY = handRY + 1;
      weaponLX = handLX - (isSide ? sign * 2 : 2);
      weaponLY = handLY + 1;
      break;
    }
  }

  return {
    handLX,
    handLY,
    handRX,
    handRY,
    weaponLX,
    weaponLY,
    weaponRX,
    weaponRY,
    leftAngle,
    rightAngle,
    leftSlashBoost,
    rightSlashBoost,
    isTwoHandedGrip,
    shieldInFront,
  };
}
