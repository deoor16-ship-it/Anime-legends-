/**
 * Armas do herói: cada id tem silhueta própria (lâmina, guarda, pomo e detalhes).
 * Convenção: punho na origem, arma apontando para +Y, medidas em metros.
 * Nova arma = nova linha em DESIGNS.
 */
import * as THREE from 'three';
import type { Rarity, WeaponCategory } from '../../types/game';
import { getWeaponDesignSpec } from '../weapons/WeaponDesignSystem';

type Blade = 'straight' | 'leaf' | 'saber' | 'flame' | 'serrated' | 'cleaver' | 'crystal' | 'fang' | 'split' | 'wing';
type Guard = 'bar' | 'wing' | 'crescent' | 'disc' | 'spikes' | 'ring' | 'claw' | 'none';
interface Design { blade?: Blade; guard?: Guard; len?: number; width?: number; head?: number }

const d = (blade: Blade, guard: Guard, len: number, width: number, head = 0): Design => ({ blade, guard, len, width, head });
const DESIGNS: Record<string, Design> = {
  wpn_espada_aprendiz: d('straight', 'bar', 0.72, 0.075),
  wpn_dual_ruptura: d('serrated', 'spikes', 0.74, 0.085),
  wpn_dual_abismo: d('fang', 'claw', 0.76, 0.1),
  wpn_dual_serafim: d('wing', 'wing', 0.82, 0.095),
  wpn_katana_prata: d('saber', 'disc', 0.98, 0.052),
  wpn_katana_sakura: d('saber', 'ring', 0.94, 0.058),
  wpn_katana_trovoada: d('split', 'disc', 1.02, 0.064),
  wpn_greatsword_tita: d('cleaver', 'bar', 1.2, 0.2),
  wpn_greatsword_obsidiana: d('serrated', 'spikes', 1.28, 0.17),
  wpn_greatsword_celeste: d('wing', 'wing', 1.32, 0.18),
  wpn_magic_blade_eter: d('crystal', 'crescent', 0.9, 0.1),
  wpn_magic_blade_aurora: d('leaf', 'ring', 0.94, 0.12),
  wpn_magic_blade_rubi: d('flame', 'claw', 0.92, 0.09),
  wpn_shield_valdora: d('straight', 'bar', 0.8, 0.09, 0),
  wpn_shield_solar: d('leaf', 'wing', 0.82, 0.1, 1),
  wpn_shield_abissal: d('fang', 'claw', 0.84, 0.11, 2),
  wpn_spear_dragao: d('fang', 'claw', 0.42, 0.13),
  wpn_spear_glacial: d('crystal', 'crescent', 0.44, 0.12),
  wpn_spear_relampago: d('split', 'spikes', 0.48, 0.13),
  wpn_staff_eldoria: { head: 0 }, wpn_staff_tempestade: { head: 1 }, wpn_staff_carmesim: { head: 2 },
  wpn_grimorio_nucleos: { head: 0 }, wpn_grimorio_cronos: { head: 1 }, wpn_grimorio_abismo: { head: 2 },
  wpn_bow_vento: { head: 0 }, wpn_bow_jade: { head: 1 }, wpn_bow_celestial: { head: 2 },
  wpn_spirit_dual: d('leaf', 'none', 0.62, 0.09),
  wpn_spirit_eclipse: d('crystal', 'none', 0.66, 0.11),
  wpn_spirit_serafim: d('wing', 'none', 0.7, 0.1),
};

/** Contorno da lâmina: lado direito (+x) de baixo para cima, depois o esquerdo descendo. */
function bladeShape(kind: Blade, L: number, w: number): THREE.Shape {
  const h = w / 2;
  const s = new THREE.Shape();
  const pts = (list: Array<[number, number]>) => list.forEach(([x, y]) => s.lineTo(x * h, y * L));
  s.moveTo(-h * 0.8, 0);
  s.lineTo(h * 0.8, 0);
  switch (kind) {
    case 'straight': pts([[1, 0.05], [0.85, 0.82], [0, 1], [-0.85, 0.82], [-1, 0.05]]); break;
    case 'leaf': pts([[0.65, 0.2], [1.35, 0.66], [0, 1], [-1.35, 0.66], [-0.65, 0.2]]); break;
    case 'saber': pts([[0.9, 0.1], [1.15, 0.45], [2.1, 0.8], [3.4, 1], [1.2, 0.86], [-0.3, 0.55], [-0.9, 0.2]]); break;
    case 'flame': pts([[1.3, 0.14], [0.55, 0.27], [1.3, 0.4], [0.55, 0.53], [1.3, 0.66], [0.5, 0.8], [0, 1],
      [-0.5, 0.8], [-1.3, 0.72], [-0.55, 0.59], [-1.3, 0.46], [-0.55, 0.33], [-1.3, 0.2]]); break;
    case 'serrated': pts([[1, 0.1], [1, 0.8], [0, 1], [-0.7, 0.86], [-1.35, 0.72], [-0.7, 0.7], [-1.35, 0.55],
      [-0.7, 0.53], [-1.35, 0.38], [-0.7, 0.36], [-1.2, 0.2]]); break;
    case 'cleaver': pts([[0.85, 0.12], [1.1, 0.74], [1.25, 0.9], [0.35, 1], [-1.15, 0.87], [-0.8, 0.7], [-1, 0.14]]); break;
    case 'crystal': pts([[1.25, 0.18], [0.6, 0.34], [1.1, 0.6], [0.45, 0.72], [0.1, 1], [-0.75, 0.74], [-0.45, 0.6], [-1.2, 0.34]]); break;
    case 'fang': pts([[1.1, 0.12], [0.7, 0.45], [1.25, 0.7], [1.9, 1], [0.1, 0.82], [-0.9, 0.55], [-0.7, 0.4], [-1.6, 0.3], [-0.8, 0.2]]); break;
    case 'split': pts([[1.1, 0.12], [1.15, 0.8], [0.65, 1], [0.18, 0.68], [0, 0.5], [-0.18, 0.68], [-0.65, 0.9], [-1.15, 0.72], [-1.1, 0.12]]); break;
    case 'wing': pts([[1.6, 0.1], [0.8, 0.2], [1.45, 0.34], [0.75, 0.44], [0.9, 0.8], [0, 1], [-0.9, 0.8], [-0.75, 0.44], [-1.45, 0.34], [-0.8, 0.2], [-1.6, 0.1]]); break;
  }
  s.closePath();
  return s;
}

export interface HeroWeapon { root: THREE.Group; tip: number; dispose(): void }

export function buildHeroWeapon(
  weaponId: string,
  category: WeaponCategory,
  rarity: Rarity = 'Comum',
  side: 'left' | 'right' = 'right'
): HeroWeapon {
  const id = weaponId.split('__')[0];
  const { design } = getWeaponDesignSpec(weaponId, category);
  const def = DESIGNS[id] ?? d('straight', 'bar', 0.8, 0.08);
  const glowPower: Record<Rarity, number> = { Comum: 0.15, Incomum: 0.35, Rara: 0.6, 'Épica': 0.9, 'Lendária': 1.3, 'Mítica': 1.6, Ancestral: 1.8 };
  const hex = new THREE.Color(design.primaryHex);
  const geos: THREE.BufferGeometry[] = [];
  const mat = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  const steel = mat({ color: new THREE.Color(0xdfe6f0).lerp(hex, 0.55), metalness: 0.92, roughness: 0.22 });
  const fitting = mat({ color: new THREE.Color(0x8b93a8).lerp(hex, 0.18), metalness: 0.85, roughness: 0.35 });
  const gold = mat({ color: 0xd9a84a, metalness: 0.9, roughness: 0.3 });
  const grip = mat({ color: new THREE.Color(0x17121a).lerp(hex, 0.12), metalness: 0.1, roughness: 0.8 });
  const glow = mat({ color: hex, emissive: hex, emissiveIntensity: glowPower[rarity] ?? 0.4, roughness: 0.3, metalness: 0.2 });
  const root = new THREE.Group();

  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rz = 0, parent: THREE.Object3D = root) => {
    geos.push(geo);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.rotation.z = rz;
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const cyl = (r: number, h: number, sides = 10, r2 = r) => new THREE.CylinderGeometry(r2, r, h, sides);
  const extrude = (shape: THREE.Shape, depth: number) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.7, bevelSize: 0.008, bevelSegments: 1, curveSegments: 8 });
    g.translate(0, 0, -depth / 2);
    return g;
  };
  const gem = (y: number, r: number, z = 0) => add(new THREE.OctahedronGeometry(r), glow, 0, y, z);

  const guard = (kind: Guard, y: number, w: number) => {
    const s = Math.max(w * 2.4, 0.17);
    if (kind === 'bar') {
      add(new THREE.BoxGeometry(s, 0.035, 0.05), gold, 0, y);
      for (const x of [-s / 2, s / 2]) add(new THREE.SphereGeometry(0.026, 8, 6), gold, x, y);
    } else if (kind === 'disc') {
      add(cyl(0.062, 0.016, 20), fitting, 0, y);
    } else if (kind === 'ring') {
      const t = add(new THREE.TorusGeometry(s * 0.34, 0.013, 8, 24), gold, 0, y + 0.01);
      t.rotation.x = Math.PI / 2;
    } else if (kind === 'crescent') {
      add(new THREE.TorusGeometry(s * 0.45, 0.022, 8, 20, Math.PI), gold, 0, y + s * 0.4, 0, Math.PI);
    } else if (kind === 'wing' || kind === 'claw' || kind === 'spikes') {
      for (const dir of [-1, 1]) {
        const sh = new THREE.Shape();
        const up = kind === 'claw' ? 0.13 : kind === 'wing' ? 0.07 : 0.02;
        sh.moveTo(0, -0.025);
        sh.lineTo(dir * s * 0.75, up);
        if (kind === 'wing') { sh.lineTo(dir * s * 0.45, 0.035); sh.lineTo(dir * s * 0.55, 0.09); }
        if (kind === 'spikes') { sh.lineTo(dir * s * 0.3, 0.035); sh.lineTo(dir * s * 0.45, 0.11); }
        sh.lineTo(0, 0.03);
        sh.closePath();
        add(extrude(sh, 0.022), kind === 'claw' ? fitting : gold, 0, y);
      }
    }
    if (kind !== 'none') gem(y, 0.028, 0.032);
  };

  const handle = (from: number, to: number) => {
    add(cyl(0.022, to - from), grip, 0, (from + to) / 2);
    for (let y = from + 0.04; y < to; y += 0.045) add(new THREE.TorusGeometry(0.023, 0.004, 4, 10), fitting, 0, y).rotation.x = Math.PI / 2;
  };
  const blade = (base: number, L: number, w: number, kind: Blade) => {
    add(extrude(bladeShape(kind, L, w), 0.012), steel, 0, base);
    // fio central luminoso, nas duas faces
    add(new THREE.BoxGeometry(Math.min(w * 0.16, 0.022), L * 0.55, 0.036), glow, kind === 'saber' ? w * 0.22 : 0, base + L * 0.34);
  };

  let tip = 0;
  const g = def.guard ?? 'bar';
  const len = def.len ?? 0.8;
  const w = def.width ?? 0.08;

  if (category === 'Lança') {
    handle(-0.12, 0.14);
    add(cyl(0.02, 1.6), fitting, 0, 0.3);
    add(new THREE.ConeGeometry(0.03, 0.12, 8), gold, 0, -0.55).rotation.z = Math.PI;
    guard(g, 1.1, w * 0.9);
    blade(1.12, len, w, def.blade!);
    tip = 1.12 + len;
  } else if (category === 'Cajado Arcano') {
    add(cyl(0.02, 1.45, 10, 0.028), grip, 0, 0.2);
    for (const y of [-0.5, -0.1, 0.5, 0.85]) add(cyl(0.033, 0.035, 12), gold, 0, y);
    const top = 1.06;
    add(new THREE.IcosahedronGeometry(0.085, def.head === 1 ? 0 : 1), glow, 0, top);
    if (def.head === 0) {
      for (const rz of [0, Math.PI / 2]) add(new THREE.TorusGeometry(0.14, 0.012, 8, 32), gold, 0, top).rotation.y = rz;
    } else if (def.head === 1) {
      for (const dir of [-1, 1]) add(new THREE.TorusGeometry(0.14, 0.022, 6, 24, Math.PI * 0.8), fitting, 0, top, 0, dir > 0 ? -Math.PI * 0.4 : Math.PI * 0.6);
      for (const x of [-0.14, 0.14]) add(new THREE.OctahedronGeometry(0.035), glow, x, top + 0.14);
    } else {
      for (let i = 0; i < 4; i++) {
        const prong = new THREE.Group();
        prong.position.y = top;
        prong.rotation.y = (i * Math.PI) / 2;
        root.add(prong);
        add(new THREE.ConeGeometry(0.025, 0.28, 6), fitting, 0.12, 0.03, 0, 0.25, prong);
      }
    }
    tip = top + 0.1;
  } else if (category === 'Grimório') {
    const book = new THREE.Group();
    book.position.y = 0.2;
    root.add(book);
    const cover = mat({ color: hex.clone().multiplyScalar(0.35), roughness: 0.65 });
    add(new THREE.BoxGeometry(0.25, 0.32, 0.075), cover, 0, 0, 0, 0, book);
    add(new THREE.BoxGeometry(0.235, 0.29, 0.085), mat({ color: 0xf1e7c8, roughness: 0.9 }), 0.014, 0, 0, 0, book).scale.z = 0.7;
    for (const x of [-0.11, 0.11]) for (const y of [-0.14, 0.14]) add(new THREE.OctahedronGeometry(0.028), gold, x, y, 0.045, 0, book);
    for (const z of [-0.047, 0.047]) {
      if (def.head === 1) {
        add(new THREE.TorusGeometry(0.075, 0.008, 6, 12), gold, 0, 0, z, 0, book);
        for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.008, 0.06, 0.006), glow, 0, 0, z, i * 2.1, book);
      } else {
        add(new THREE.TorusGeometry(0.065, 0.007, 6, def.head === 2 ? 5 : 28), glow, 0, 0, z, 0, book);
        add(new THREE.OctahedronGeometry(def.head === 2 ? 0.045 : 0.03), glow, 0, 0, z, 0, book);
      }
    }
    tip = 0.4;
  } else if (category === 'Arco') {
    const span = def.head === 2 ? 0.78 : 0.68;
    for (const dir of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3(
        ([[0, 0], [0.11, 0.3], [0.06, 0.72], [def.head === 1 ? 0.14 : -0.04, 1]] as const).map(
          ([x, y]) => new THREE.Vector3(0, dir * y * span, -x)
        )
      );
      add(new THREE.TubeGeometry(curve, 20, def.head === 0 ? 0.018 : 0.024, 8), def.head === 2 ? gold : fitting);
      add(new THREE.OctahedronGeometry(0.04), glow, 0, dir * span, def.head === 1 ? -0.14 : 0.04);
      if (def.head === 2) add(new THREE.ConeGeometry(0.035, 0.26, 4), glow, 0, dir * 0.22, -0.14, dir * 0.4);
    }
    add(cyl(0.028, 0.16), grip);
    add(cyl(0.003, span * 2), glow, 0, 0, def.head === 1 ? -0.14 : 0.04);
    tip = span;
  } else {
    const twoHands = category === 'Espadão' || category === 'Katana';
    if (category !== 'Armas Espirituais') {
      handle(twoHands ? -0.2 : -0.08, 0.08);
      add(new THREE.OctahedronGeometry(0.038), g === 'disc' ? fitting : gold, 0, twoHands ? -0.23 : -0.11);
    } else {
      add(cyl(0.018, 0.14), glow);
    }
    guard(g, 0.1, w);
    blade(category === 'Armas Espirituais' ? 0.16 : 0.115, len, w, def.blade!);
    if (category === 'Lâminas Mágicas') {
      for (let i = 0; i < 3; i++) add(new THREE.OctahedronGeometry(0.022), glow, (i % 2 ? 1 : -1) * (w + 0.04), 0.35 + i * 0.2);
    }
    tip = len + 0.115;
  }

  if (category === 'Espada e Escudo' && side === 'left') {
    root.clear();
    const sh = new THREE.Shape();
    if (def.head === 1) sh.absarc(0, 0, 0.27, 0, Math.PI * 2, false);
    else {
      sh.moveTo(-0.24, 0.26);
      sh.lineTo(0, def.head === 2 ? 0.2 : 0.3);
      sh.lineTo(0.24, def.head === 2 ? 0.34 : 0.26);
      sh.lineTo(0.2, -0.1);
      sh.lineTo(0, -0.36);
      sh.lineTo(-0.2, -0.1);
      if (def.head === 2) sh.lineTo(-0.24, 0.34);
      sh.closePath();
    }
    add(extrude(sh, 0.03), fitting, 0, 0, 0.07);
    add(extrude(sh, 0.014), steel, 0, 0, 0.098).scale.set(0.8, 0.8, 1);
    add(new THREE.TorusGeometry(0.085, 0.014, 8, def.head === 2 ? 4 : 24), gold, 0, 0, 0.115);
    add(new THREE.OctahedronGeometry(0.06), glow, 0, 0, 0.115);
    if (def.head === 1) for (let i = 0; i < 8; i++) add(new THREE.ConeGeometry(0.022, 0.09, 4), gold, Math.cos((i * Math.PI) / 4) * 0.19, Math.sin((i * Math.PI) / 4) * 0.19, 0.11, (i * Math.PI) / 4 - Math.PI / 2);
    tip = 0.3;
  }

  return {
    root,
    tip,
    dispose() {
      geos.forEach((x) => x.dispose());
      root.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | undefined;
        m?.dispose();
      });
    },
  };
}
