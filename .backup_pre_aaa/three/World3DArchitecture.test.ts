import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { World3DMaterialBank } from './World3DArchitecture';

function withMockCanvas(fn: () => void): void {
  const prevDoc = (globalThis as Record<string, unknown>).document;
  (globalThis as Record<string, unknown>).document = {
    createElement: () => ({
      width: 128,
      height: 128,
      getContext: () => ({
        imageSmoothingEnabled: true,
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        font: '',
        textAlign: 'center',
        textBaseline: 'middle',
        fillRect() {},
        beginPath() {},
        arc() {},
        roundRect() {},
        fill() {},
        stroke() {},
        strokeText() {},
        fillText() {},
        measureText: () => ({ width: 40 }),
        createLinearGradient: () => ({ addColorStop() {} }),
      }),
    }),
  };
  try {
    fn();
  } finally {
    if (prevDoc === undefined) {
      delete (globalThis as Record<string, unknown>).document;
    } else {
      (globalThis as Record<string, unknown>).document = prevDoc;
    }
  }
}

test('World3DMaterialBank builds pure 3D architecture for houses, tavern, forge, windmill, stalls, tents, and arches', () => {
  withMockCanvas(() => {
    const bank = new World3DMaterialBank(new THREE.CanvasTexture());
    try {
      const kinds = [
        'house',
        'house_red',
        'tavern',
        'fishing_cabin',
        'windmill',
        'watchtower',
        'fortress_wall_h',
        'fortress_wall_v',
        'fortress_tower',
        'fortress_gate_h',
        'fortress_gate_v',
        'ruin_tower',
        'forge',
        'stall_red',
        'stall_blue',
        'tent_camp',
        'tent_desert',
        'ruin_arch',
        'cave_mouth',
        'portal_dungeon',
        'pagoda',
      ] as const;

      for (const kind of kinds) {
        const grp = new THREE.Group();
        const pure = bank.attachArchitecturalVolume(grp, kind, 3.2, 3.0);
        assert.equal(pure, true, `${kind} should produce pure 3D geometry`);
        let meshCount = 0;
        grp.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            const geo = (o as THREE.Mesh).geometry;
            assert.ok(geo.attributes.position.count > 0, `${kind} mesh has vertices`);
            assert.ok(geo.attributes.normal, `${kind} mesh has normals`);
            meshCount++;
          }
        });
        assert.ok(meshCount >= 2, `${kind} should consist of multi-part 3D architecture`);
      }
    } finally {
      bank.dispose();
    }
  });
});

test('World3DMaterialBank builds pure 3D organic trees, rocks, crystals, fountain, windmill rotor, and chests', () => {
  withMockCanvas(() => {
    const bank = new World3DMaterialBank(new THREE.CanvasTexture());
    try {
      const organicProps = [
        'tree',
        'tree_sakura',
        'pine',
        'tree_void',
        'palm',
        'bush',
        'mushroom',
        'cactus',
        'lantern',
        'fence_h',
        'fence_v',
        'signpost',
        'rowboat',
        'hay',
        'bamboo_stalk',
        'giant_mushroom',
      ] as const;

      for (const kind of organicProps) {
        const grp = new THREE.Group();
        const pure = bank.attachOrganicPropVolume(grp, kind, 17, 2.2, 2.8);
        assert.equal(pure, true, `${kind} should produce pure 3D organic geometry`);
        assert.ok(grp.children.length >= 2, `${kind} should have multi-part organic meshes`);
      }

      for (const rockKind of [
        'rock',
        'crystal_violet',
        'frost_crystal',
        'crystal_amber',
        'coral_reef',
        'obsidian_spire',
        'pillar',
        'bridge_pier',
      ] as const) {
        const grp = new THREE.Group();
        const pure = bank.attachRockOrCrystalVolume(grp, rockKind, 11, 1.4, 2.0);
        assert.equal(pure, true, `${rockKind} should produce pure 3D sculpted volume`);
      }

      const fountainGrp = new THREE.Group();
      const spin = bank.buildFountain3D(fountainGrp, 3.4);
      assert.ok(fountainGrp.children.length >= 4, '3D Angel fountain has basin, water, pedestal, and statue');
      assert.equal(spin.length, 1);

      const blades = bank.buildWindmillBlades3D();
      assert.equal(blades.children.length, 5, 'Windmill rotor has hub + 4 pitched sail arms');

      const closedChest = bank.buildChest3D(false, false);
      assert.equal(closedChest.lidPivot.rotation.x, 0);
      const openGoldChest = bank.buildChest3D(true, true);
      assert.ok(openGoldChest.lidPivot.rotation.x < -0.5, 'Open chest tilts lid back');
    } finally {
      bank.dispose();
    }
  });
});
