import * as THREE from 'three';
import { Rarity, WeaponCategory } from '../../types/game';
import { getWeaponDesignSpec } from '../weapons/WeaponDesignSystem';
import { getHeroWeaponEnergyColors } from '../world/VisualAtmosphereTuning';

export interface BuiltWeapon3D {
  root: THREE.Group;
  swingPivot: THREE.Group;
  orbitAccents: THREE.Object3D[];
  slashArcMesh: THREE.Mesh;
  dispose: () => void;
}

const RARITY_3D_BOOST: Record<Rarity, { emissive: number; accentColor: number; haloRings: number }> = {
  Comum: { emissive: 0.12, accentColor: 0x94a3b8, haloRings: 0 },
  Incomum: { emissive: 0.25, accentColor: 0x22c55e, haloRings: 0 },
  Rara: { emissive: 0.42, accentColor: 0x38bdf8, haloRings: 1 },
  Épica: { emissive: 0.65, accentColor: 0xc084fc, haloRings: 1 },
  Lendária: { emissive: 0.9, accentColor: 0xfacc15, haloRings: 2 },
  Mítica: { emissive: 1.05, accentColor: 0xfb7185, haloRings: 2 },
  Ancestral: { emissive: 1.15, accentColor: 0x2dd4bf, haloRings: 2 },
};

function makeExtrudedBlade(
  shape: THREE.Shape,
  depth: number,
  bevelThickness = 0.028,
  bevelSize = 0.022
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

function makeLathedHilt(points: Array<[number, number]>, segments = 18): THREE.LatheGeometry {
  const vecs = points.map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(vecs, segments);
  geo.computeVertexNormals();
  return geo;
}

export function buildWeapon3DModel(
  weaponId: string,
  category: WeaponCategory,
  bumpMap?: THREE.Texture,
  handMode: 'shrine' | 'held_right' | 'held_left' = 'shrine',
  rarity: Rarity = 'Comum'
): BuiltWeapon3D {
  const spec = getWeaponDesignSpec(weaponId, category);
  const { design } = spec;
  const rarityBoost = RARITY_3D_BOOST[rarity] ?? RARITY_3D_BOOST.Comum;

  const root = new THREE.Group();
  const swingPivot = new THREE.Group();
  root.add(swingPivot);

  const orbitAccents: THREE.Object3D[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const bladeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(design.primaryHex),
      metalness: Math.min(1, design.metalness + (rarityBoost.haloRings > 0 ? 0.08 : 0)),
      roughness: Math.max(0.08, design.roughness - rarityBoost.haloRings * 0.03),
      clearcoat: 0.75 + rarityBoost.haloRings * 0.1,
      clearcoatRoughness: 0.14,
      anisotropy: 0.75,
      bumpMap: bumpMap ?? null,
      bumpScale: 0.008,
      emissive: new THREE.Color(rarityBoost.haloRings >= 2 ? rarityBoost.accentColor : design.primaryHex),
      emissiveIntensity: design.emissiveIntensity * (0.24 + rarityBoost.emissive * 0.55),
    })
  );

  const secondaryBladeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(design.secondaryHex),
      metalness: 0.84,
      roughness: 0.16,
      clearcoat: 0.85,
      emissive: new THREE.Color(design.secondaryHex),
      emissiveIntensity: design.emissiveIntensity * (0.35 + rarityBoost.emissive * 0.5),
    })
  );

  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: rarityBoost.haloRings >= 2 ? rarityBoost.accentColor : 0xfacc15,
      metalness: 0.94,
      roughness: 0.16,
      bumpMap: bumpMap ?? null,
      bumpScale: 0.005,
      emissive: new THREE.Color(rarityBoost.accentColor),
      emissiveIntensity: rarityBoost.haloRings > 0 ? 0.25 : 0.04,
    })
  );

  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.88,
      roughness: 0.32,
    })
  );

  const gripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(design.hiltHex),
      metalness: 0.08,
      roughness: 0.84,
    })
  );

  const gemMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(rarityBoost.haloRings > 0 ? rarityBoost.accentColor : design.pommelGemHex),
      metalness: 0.1,
      roughness: 0.08,
      clearcoat: 1.0,
      emissive: new THREE.Color(rarityBoost.haloRings > 0 ? rarityBoost.accentColor : design.pommelGemHex),
      emissiveIntensity: 0.75 + rarityBoost.emissive * 0.65,
    })
  );

  const heroEnergy = getHeroWeaponEnergyColors(category, handMode);
  const effectiveEdgeHex =
    rarityBoost.haloRings >= 2
      ? rarityBoost.accentColor
      : heroEnergy?.primaryHex ?? design.edgeHex;
  const effectiveEdgeEmissive = Math.max(
    0.85 + rarityBoost.emissive * 0.5,
    heroEnergy?.emissiveBoost ?? 0
  );

  const edgeGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(effectiveEdgeHex),
      metalness: 0.38,
      roughness: 0.1,
      emissive: new THREE.Color(effectiveEdgeHex),
      emissiveIntensity: effectiveEdgeEmissive,
    })
  );

  const bladeAuraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(heroEnergy?.secondaryHex ?? effectiveEdgeHex),
      transparent: true,
      opacity: heroEnergy || rarityBoost.haloRings > 0 ? 0.28 : 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const addSwordAssembly = (
    parent: THREE.Group,
    opts: {
      bladeLen: number;
      bladeWidth: number;
      curveOffset?: number;
      isSecondary?: boolean;
      heavyFuller?: boolean;
      guardWidth?: number;
    }
  ) => {
    const asm = new THREE.Group();
    const mat = opts.isSecondary ? secondaryBladeMat : bladeMat;
    const len = opts.bladeLen;
    const w = opts.bladeWidth;
    const curve = opts.curveOffset ?? 0;

    // 1. Sculpted beveled blade
    const s = new THREE.Shape();
    s.moveTo(-w * 0.5, 0);
    s.quadraticCurveTo(-w * 0.45 + curve * 0.5, len * 0.65, curve, len);
    s.quadraticCurveTo(w * 0.45 + curve * 0.5, len * 0.68, w * 0.5, 0);
    s.closePath();
    const blade = new THREE.Mesh(trackGeo(makeExtrudedBlade(s, 0.04, 0.02, 0.016)), mat);
    blade.position.y = 0.22;
    blade.castShadow = true;
    asm.add(blade);

    // 2. Luminous edge / fuller core + anime energy aura sheath
    if (opts.heavyFuller) {
      const fuller = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w * 0.26, len * 0.68, 0.095)),
        secondaryBladeMat
      );
      fuller.position.set(curve * 0.28, 0.24 + len * 0.38, 0);
      asm.add(fuller);
    } else {
      const edgeLine = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w * 0.22, len * 0.82, 0.086)),
        edgeGlowMat
      );
      edgeLine.position.set(curve * 0.35, 0.24 + len * 0.41, 0);
      asm.add(edgeLine);
    }
    if (heroEnergy || rarityBoost.haloRings > 0) {
      const aura = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(w * 1.48, len * 0.96)),
        bladeAuraMat
      );
      aura.position.set(curve * 0.42, 0.22 + len * 0.48, 0);
      asm.add(aura);
    }

    // 3. Crossguard
    const gw = opts.guardWidth ?? w * 2.4;
    const gShape = new THREE.Shape();
    gShape.moveTo(-gw * 0.5, -0.05);
    gShape.lineTo(-gw * 0.22, 0.04);
    gShape.lineTo(gw * 0.22, 0.04);
    gShape.lineTo(gw * 0.5, -0.05);
    gShape.lineTo(gw * 0.36, -0.11);
    gShape.lineTo(-gw * 0.36, -0.11);
    gShape.closePath();
    const guard = new THREE.Mesh(trackGeo(makeExtrudedBlade(gShape, 0.14, 0.015, 0.015)), goldTrimMat);
    guard.position.y = 0.22;
    asm.add(guard);

    // 4. Lathed leather grip
    const grip = new THREE.Mesh(
      trackGeo(
        makeLathedHilt([
          [0.042, 0],
          [0.052, 0.14],
          [0.044, 0.28],
          [0.054, 0.42],
          [0.048, 0.52],
        ])
      ),
      gripMat
    );
    grip.position.y = -0.34;
    asm.add(grip);

    // 5. Pommel + glowing crystal gem
    const pommel = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.085, 0)), goldTrimMat);
    pommel.position.y = -0.38;
    asm.add(pommel);

    const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.055, 0)), gemMat);
    gem.position.set(0, 0.19, 0.075);
    asm.add(gem);

    parent.add(asm);
    return asm;
  };

  if (design.silhouette === 'twin_edge') {
    if (handMode === 'shrine') {
      const leftBlade = addSwordAssembly(swingPivot, { bladeLen: 1.55, bladeWidth: 0.16, curveOffset: 0.06, isSecondary: false });
      leftBlade.position.set(-0.34, -0.5, 0.06);
      leftBlade.rotation.z = 0.24;

      const rightBlade = addSwordAssembly(swingPivot, { bladeLen: 1.55, bladeWidth: 0.16, curveOffset: -0.06, isSecondary: true });
      rightBlade.position.set(0.34, -0.5, -0.06);
      rightBlade.rotation.z = -0.24;
    } else {
      const isLeft = handMode === 'held_left';
      const blade = addSwordAssembly(swingPivot, {
        bladeLen: 1.45,
        bladeWidth: 0.16,
        curveOffset: isLeft ? -0.05 : 0.05,
        isSecondary: isLeft,
      });
      blade.position.set(0, 0.34, 0);
    }
  } else if (design.silhouette === 'katana_curve') {
    const katana = new THREE.Group();
    const s = new THREE.Shape();
    s.moveTo(-0.05, 0);
    s.quadraticCurveTo(0.04, 1.0, 0.2, 2.05);
    s.lineTo(0.11, 1.98);
    s.quadraticCurveTo(-0.02, 0.95, -0.1, 0);
    s.closePath();
    const blade = new THREE.Mesh(trackGeo(makeExtrudedBlade(s, 0.025, 0.012, 0.01)), bladeMat);
    blade.position.y = 0.1;
    katana.add(blade);

    const hamon = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.01, 0.15, 0), new THREE.Vector3(0.05, 1.05, 0), new THREE.Vector3(0.17, 1.96, 0)]), 24, 0.014, 6, false)),
      secondaryBladeMat
    );
    katana.add(hamon);

    const habaki = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.07, 0.08, 12)), goldTrimMat);
    habaki.position.y = 0.11;
    katana.add(habaki);

    const tsuba = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.035, 16)), goldTrimMat);
    tsuba.position.y = 0.06;
    katana.add(tsuba);

    const tsuka = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.048, 0.62, 12)), gripMat);
    tsuka.position.y = -0.26;
    katana.add(tsuka);

    const kashira = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.04, 0.07, 12)), goldTrimMat);
    kashira.position.y = -0.58;
    katana.add(kashira);

    if (handMode === 'shrine') {
      katana.position.set(0, -0.55, 0);
      katana.rotation.z = -0.12;
    } else {
      katana.position.set(0, 0.24, 0);
    }
    swingPivot.add(katana);
  } else if (design.silhouette === 'titan_greatsword') {
    const gs = addSwordAssembly(swingPivot, {
      bladeLen: 2.15,
      bladeWidth: 0.34,
      heavyFuller: true,
      guardWidth: 0.85,
    });
    gs.position.set(0, handMode === 'shrine' ? -0.78 : 0.36, 0);
    // Side wing teeth
    for (const side of [-1, 1]) {
      const fang = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.07, 0.22, 6)), goldTrimMat);
      fang.position.set(side * 0.22, 0.58, 0);
      fang.rotation.z = side * -0.9;
      gs.add(fang);
    }
  } else if (design.silhouette === 'ether_crescents') {
    if (handMode === 'shrine') {
      for (const side of [-1, 1]) {
        const bladeGrp = addSwordAssembly(swingPivot, {
          bladeLen: 1.52,
          bladeWidth: 0.17,
          curveOffset: side * -0.18,
          isSecondary: side === 1,
          guardWidth: 0.42,
        });
        bladeGrp.position.set(side * 0.38, -0.46, side * 0.05);
        bladeGrp.rotation.z = side * -0.22;

        const runeRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.018, 10, 28)), gemMat);
        runeRing.position.set(side * 0.38, -0.18, side * 0.05);
        runeRing.rotation.x = Math.PI * 0.38;
        swingPivot.add(runeRing);
        orbitAccents.push(runeRing);
      }
    } else {
      const isLeft = handMode === 'held_left';
      const bladeGrp = addSwordAssembly(swingPivot, {
        bladeLen: 1.45,
        bladeWidth: 0.17,
        curveOffset: isLeft ? -0.16 : 0.16,
        isSecondary: isLeft,
        guardWidth: 0.42,
      });
      bladeGrp.position.set(0, 0.34, 0);
      const runeRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.018, 10, 24)), gemMat);
      runeRing.position.set(0, 0.55, 0);
      runeRing.rotation.x = Math.PI * 0.38;
      swingPivot.add(runeRing);
      orbitAccents.push(runeRing);
    }
  } else if (design.silhouette === 'arcane_staff') {
    const shaft = new THREE.Mesh(
      trackGeo(
        makeLathedHilt([
          [0.035, -1.1],
          [0.052, -0.3],
          [0.042, 0.45],
          [0.068, 0.88],
          [0.048, 0.98],
        ])
      ),
      gripMat
    );
    swingPivot.add(shaft);

    const goldCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.075, 0.14, 12)), goldTrimMat);
    goldCollar.position.y = 0.96;
    swingPivot.add(goldCollar);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const prong = new THREE.Mesh(
        trackGeo(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([
              new THREE.Vector3(Math.cos(a) * 0.09, 1.0, Math.sin(a) * 0.09),
              new THREE.Vector3(Math.cos(a) * 0.24, 1.24, Math.sin(a) * 0.24),
              new THREE.Vector3(Math.cos(a) * 0.14, 1.46, Math.sin(a) * 0.14),
            ]),
            12,
            0.024,
            6,
            false
          )
        ),
        goldTrimMat
      );
      swingPivot.add(prong);
    }

    const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.19, 0)), gemMat);
    orb.position.y = 1.28;
    swingPivot.add(orb);
    orbitAccents.push(orb);

    const ring1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.018, 10, 32)), secondaryBladeMat);
    ring1.position.y = 1.28;
    ring1.rotation.x = 0.9;
    swingPivot.add(ring1);
    orbitAccents.push(ring1);
    if (handMode !== 'shrine') {
      swingPivot.position.y = 0.32;
    }
  } else if (design.silhouette === 'dragon_spear') {
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 2.05, 12)), gripMat);
    shaft.position.y = -0.18;
    swingPivot.add(shaft);

    const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.06, 0.14, 12)), goldTrimMat);
    collar.position.y = 0.82;
    swingPivot.add(collar);

    for (const side of [-1, 1]) {
      const flange = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.26, 6)), goldTrimMat);
      flange.position.set(side * 0.14, 0.9, 0);
      flange.rotation.z = side * -0.75;
      swingPivot.add(flange);
    }

    const tipShape = new THREE.Shape();
    tipShape.moveTo(-0.14, 0);
    tipShape.quadraticCurveTo(-0.18, 0.24, 0, 0.72);
    tipShape.quadraticCurveTo(0.18, 0.24, 0.14, 0);
    tipShape.closePath();
    const spearTip = new THREE.Mesh(trackGeo(makeExtrudedBlade(tipShape, 0.045, 0.02, 0.018)), bladeMat);
    spearTip.position.y = 0.86;
    swingPivot.add(spearTip);

    const ribbon = new THREE.Mesh(
      trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.06, 0.78, 0),
            new THREE.Vector3(0.28, 0.52, 0.12),
            new THREE.Vector3(0.18, 0.18, -0.08),
          ]),
          16,
          0.025,
          6,
          false
        )
      ),
      secondaryBladeMat
    );
    swingPivot.add(ribbon);
    orbitAccents.push(ribbon);
    if (handMode !== 'shrine') {
      swingPivot.position.y = 0.42;
    }
  } else if (design.silhouette === 'sword_shield') {
    const sword = addSwordAssembly(swingPivot, { bladeLen: 1.38, bladeWidth: 0.16, guardWidth: 0.44 });
    if (handMode === 'held_right') {
      sword.position.set(0, 0.34, 0);
    } else {
      sword.position.set(0.46, -0.45, 0.08);
      sword.rotation.z = -0.14;

      const shieldGrp = new THREE.Group();
      const shShape = new THREE.Shape();
      shShape.moveTo(-0.42, 0.48);
      shShape.quadraticCurveTo(0, 0.58, 0.42, 0.48);
      shShape.quadraticCurveTo(0.48, -0.1, 0, -0.62);
      shShape.quadraticCurveTo(-0.48, -0.1, -0.42, 0.48);
      shShape.closePath();

      const shieldBody = new THREE.Mesh(trackGeo(makeExtrudedBlade(shShape, 0.07, 0.024, 0.02)), secondaryBladeMat);
      shieldGrp.add(shieldBody);

      const rim = new THREE.Mesh(trackGeo(makeExtrudedBlade(shShape, 0.04, 0.04, 0.038)), goldTrimMat);
      rim.scale.set(1.04, 1.04, 0.65);
      shieldGrp.add(rim);

      const boss = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 16, 12)), goldTrimMat);
      boss.scale.set(1, 1, 0.55);
      boss.position.z = 0.05;
      shieldGrp.add(boss);

      const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.07, 0)), gemMat);
      gem.position.z = 0.095;
      shieldGrp.add(gem);

      shieldGrp.position.set(-0.36, 0.02, 0.05);
      shieldGrp.rotation.y = 0.25;
      swingPivot.add(shieldGrp);
    }
  } else if (design.silhouette === 'recurve_bow') {
    const bowGrp = new THREE.Group();
    const bowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 1.08, 0),
      new THREE.Vector3(0.08, 0.72, 0),
      new THREE.Vector3(-0.08, 0.0, 0),
      new THREE.Vector3(0.08, -0.72, 0),
      new THREE.Vector3(-0.34, -1.08, 0),
    ]);
    const limbs = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(bowCurve, 36, 0.045, 10, false)), gripMat);
    bowGrp.add(limbs);

    const riser = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.34, 12)), goldTrimMat);
    riser.position.set(-0.07, 0, 0);
    bowGrp.add(riser);

    const stringGeo = new THREE.CylinderGeometry(0.01, 0.01, 2.14, 6);
    const bowString = new THREE.Mesh(trackGeo(stringGeo), edgeGlowMat);
    bowString.position.set(-0.33, 0, 0);
    bowGrp.add(bowString);

    const arrowShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.38, 8)), goldTrimMat);
    arrowShaft.rotation.z = -Math.PI / 2;
    arrowShaft.position.set(0.18, 0, 0);
    bowGrp.add(arrowShaft);

    const arrowHead = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.18, 4)), bladeMat);
    arrowHead.rotation.z = -Math.PI / 2;
    arrowHead.position.set(0.9, 0, 0);
    bowGrp.add(arrowHead);

    bowGrp.position.set(-0.08, 0, 0);
    swingPivot.add(bowGrp);
  } else if (design.silhouette === 'arcane_grimoire') {
    const tomeGrp = new THREE.Group();
    const parchmentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        metalness: 0.04,
        roughness: 0.78,
      })
    );
    const spine = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.38, 12)), goldTrimMat);
    spine.position.set(0, 0, -0.05);
    tomeGrp.add(spine);

    const coverShape = new THREE.Shape();
    coverShape.moveTo(-0.34, -0.64);
    coverShape.lineTo(0.32, -0.64);
    coverShape.quadraticCurveTo(0.37, -0.64, 0.37, -0.58);
    coverShape.lineTo(0.37, 0.58);
    coverShape.quadraticCurveTo(0.37, 0.64, 0.32, 0.64);
    coverShape.lineTo(-0.34, 0.64);
    coverShape.closePath();
    const coverGeo = trackGeo(makeExtrudedBlade(coverShape, 0.045, 0.015, 0.014));
    const pagesGeo = trackGeo(makeExtrudedBlade(coverShape, 0.065, 0.01, 0.008));

    for (const side of [-1, 1]) {
      const cover = new THREE.Mesh(coverGeo, gripMat);
      cover.position.set(side * 0.37, 0, 0.02);
      cover.rotation.y = side * -0.32;
      if (side < 0) cover.scale.x = -1;
      tomeGrp.add(cover);

      const pages = new THREE.Mesh(pagesGeo, parchmentMat);
      pages.scale.set(side < 0 ? -0.88 : 0.88, 0.92, 1.0);
      pages.position.set(side * 0.34, 0, 0.09);
      pages.rotation.y = side * -0.32;
      tomeGrp.add(pages);

      const corner = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.095, 0)), goldTrimMat);
      corner.scale.set(1.0, 1.0, 0.55);
      corner.position.set(side * 0.64, 0.56, 0.13);
      corner.rotation.y = side * -0.32;
      tomeGrp.add(corner);
    }

    const centerSeal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), gemMat);
    centerSeal.position.set(0, 0.12, 0.36);
    tomeGrp.add(centerSeal);
    orbitAccents.push(centerSeal);

    const runeCircle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.02, 10, 32)), edgeGlowMat);
    runeCircle.position.set(0, 0.12, 0.36);
    tomeGrp.add(runeCircle);
    orbitAccents.push(runeCircle);

    tomeGrp.rotation.x = -0.24;
    swingPivot.add(tomeGrp);
  } else {
    // spirit_wings
    if (handMode === 'shrine') {
      for (const side of [-1, 1]) {
        const bladeGrp = addSwordAssembly(swingPivot, {
          bladeLen: 1.62,
          bladeWidth: 0.18,
          curveOffset: side * -0.1,
          isSecondary: side === 1,
          guardWidth: 0.48,
        });
        bladeGrp.position.set(side * 0.35, -0.45, 0);
        bladeGrp.rotation.z = side * -0.18;

        const wingFeather = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.42, 5)), gemMat);
        wingFeather.position.set(side * 0.56, -0.05, 0);
        wingFeather.rotation.z = side * -0.85;
        swingPivot.add(wingFeather);
      }

      const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.46, 0.022, 10, 36)), goldTrimMat);
      halo.position.set(0, 0.55, -0.12);
      swingPivot.add(halo);
      orbitAccents.push(halo);
    } else {
      const isLeft = handMode === 'held_left';
      const bladeGrp = addSwordAssembly(swingPivot, {
        bladeLen: 1.5,
        bladeWidth: 0.17,
        curveOffset: isLeft ? -0.1 : 0.1,
        isSecondary: isLeft,
        guardWidth: 0.46,
      });
      bladeGrp.position.set(0, 0.34, 0);
      const wingFeather = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.07, 0.34, 5)), gemMat);
      wingFeather.position.set(isLeft ? -0.16 : 0.16, 0.36, -0.05);
      wingFeather.rotation.z = isLeft ? 0.65 : -0.65;
      swingPivot.add(wingFeather);
    }
  }

  if (rarityBoost.haloRings > 0 && handMode === 'shrine') {
    const haloA = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.18, 0.018, 10, 44)),
      edgeGlowMat
    );
    haloA.rotation.x = Math.PI * 0.44;
    haloA.rotation.y = 0.3;
    root.add(haloA);
    orbitAccents.push(haloA);
    if (rarityBoost.haloRings >= 2) {
      const haloB = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.36, 0.014, 10, 48)),
        goldTrimMat
      );
      haloB.rotation.x = -Math.PI * 0.36;
      haloB.rotation.z = 0.5;
      root.add(haloB);
      orbitAccents.push(haloB);
    }
  }

  // Dynamic 3D Slash Energy Arc (attached for showcase shrine; world overlay renders weapon trail ribbons separately)
  const slashGeo = trackGeo(new THREE.TorusGeometry(1.42, 0.065, 8, 28, Math.PI * 0.82));
  const slashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(design.edgeHex),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const slashArcMesh = new THREE.Mesh(slashGeo, slashMat);
  slashArcMesh.rotation.x = Math.PI * 0.48;
  slashArcMesh.rotation.z = -0.5;
  slashArcMesh.visible = false;
  if (handMode === 'shrine') {
    root.add(slashArcMesh);
  }

  // Subtle dark steel ferrule ring at bottom for cohesive silhouette weight
  void darkSteelMat;

  return {
    root,
    swingPivot,
    orbitAccents,
    slashArcMesh,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
