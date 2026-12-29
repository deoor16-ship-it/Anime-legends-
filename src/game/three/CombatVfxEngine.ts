import * as THREE from 'three';
import gsap from 'gsap';

interface ShockwaveSlot {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  duration: number;
  maxRadius: number;
}

interface SparkSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  colorHex: number;
  scale: number;
}

/**
 * High-impact combat VFX engine utilizing GSAP for snappy recoil/FOV/chromatic impulses
 * and zero-GC InstancedMesh radial sparks + expanding energy shockwave rings.
 */
export class CombatVfxEngine {
  private readonly shockwaves: ShockwaveSlot[] = [];
  private readonly sparks: SparkSlot[] = [];
  private readonly sparkInstanced: THREE.InstancedMesh;
  private readonly ringGeo: THREE.RingGeometry;
  private readonly sparkGeo: THREE.OctahedronGeometry;
  private readonly sparkMat: THREE.MeshBasicMaterial;
  private readonly tmpDummy = new THREE.Object3D();
  private readonly tmpColor = new THREE.Color();
  private readonly maxSparks = 140;

  // GSAP-animated camera juice values
  public readonly juiceState = {
    shakeStrength: 0,
    fovPunch: 0,
    chromaticPulse: 0,
  };
  private shakeTween: gsap.core.Tween | null = null;
  private fovTween: gsap.core.Tween | null = null;
  private chromaTween: gsap.core.Tween | null = null;

  constructor(scene: THREE.Scene) {
    this.ringGeo = new THREE.RingGeometry(0.62, 1.0, 28);
    this.ringGeo.rotateX(-Math.PI * 0.5);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 6;
      scene.add(mesh);
      this.shockwaves.push({ active: false, mesh, mat, age: 0, duration: 0.35, maxRadius: 2.2 });
    }

    this.sparkGeo = new THREE.OctahedronGeometry(0.085, 0);
    this.sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sparkInstanced = new THREE.InstancedMesh(this.sparkGeo, this.sparkMat, this.maxSparks);
    this.sparkInstanced.frustumCulled = false;
    this.sparkInstanced.count = 0;
    this.sparkInstanced.renderOrder = 7;
    scene.add(this.sparkInstanced);

    for (let i = 0; i < this.maxSparks; i++) {
      this.sparks.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.4,
        colorHex: 0xffffff,
        scale: 1,
      });
    }
  }

  public spawnImpactBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    intensity = 1.0
  ): void {
    // 1. Expanding energy shockwave ring
    for (const sw of this.shockwaves) {
      if (!sw.active) {
        sw.active = true;
        sw.age = 0;
        sw.duration = 0.28 + intensity * 0.14;
        sw.maxRadius = 1.45 + intensity * 1.15;
        sw.mat.color.setHex(colorHex);
        sw.mat.opacity = Math.min(0.9, 0.55 + intensity * 0.28);
        sw.mesh.position.set(x, y + 0.08, z);
        sw.mesh.scale.setScalar(0.2);
        sw.mesh.visible = true;
        break;
      }
    }

    // 2. Explosive spark embers & white-hot core shards
    const count = Math.min(18, Math.round(8 + intensity * 8));
    let spawned = 0;
    for (const sp of this.sparks) {
      if (sp.active) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = (2.4 + Math.random() * 4.5) * (0.75 + intensity * 0.45);
      sp.active = true;
      sp.x = x;
      sp.y = y + 0.65;
      sp.z = z;
      sp.vx = Math.cos(ang) * spd;
      sp.vy = 2.0 + Math.random() * 4.2;
      sp.vz = Math.sin(ang) * spd;
      sp.maxLife = 0.28 + Math.random() * 0.24;
      sp.life = sp.maxLife;
      sp.colorHex = spawned % 3 === 0 ? 0xffffff : colorHex;
      sp.scale = 0.75 + Math.random() * 0.9 * intensity;
      spawned++;
      if (spawned >= count) break;
    }

    // 3. GSAP punchy camera recoil, FOV snap, and chromatic aberration impact pulse
    this.triggerImpactImpulse(0.08 * intensity, 1.35 * intensity, 0.0028 * intensity);
  }

  public triggerImpactImpulse(shake: number, fovAdd: number, chroma: number): void {
    if (shake > this.juiceState.shakeStrength) {
      this.shakeTween?.kill();
      this.juiceState.shakeStrength = Math.min(0.32, shake);
      this.shakeTween = gsap.to(this.juiceState, {
        shakeStrength: 0,
        duration: 0.24,
        ease: 'power3.out',
      });
    }
    if (fovAdd > this.juiceState.fovPunch) {
      this.fovTween?.kill();
      this.juiceState.fovPunch = Math.min(4.2, fovAdd);
      this.fovTween = gsap.to(this.juiceState, {
        fovPunch: 0,
        duration: 0.34,
        ease: 'elastic.out(1, 0.55)',
      });
    }
    if (chroma > this.juiceState.chromaticPulse) {
      this.chromaTween?.kill();
      this.juiceState.chromaticPulse = Math.min(0.006, chroma);
      this.chromaTween = gsap.to(this.juiceState, {
        chromaticPulse: 0,
        duration: 0.2,
        ease: 'power2.out',
      });
    }
  }

  public update(dt: number, nowSec: number): void {
    for (const sw of this.shockwaves) {
      if (!sw.active) continue;
      sw.age += dt;
      const p = Math.min(1, sw.age / Math.max(0.01, sw.duration));
      if (p >= 1) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }
      const easeOut = 1 - Math.pow(1 - p, 3);
      sw.mesh.scale.setScalar(0.25 + easeOut * sw.maxRadius);
      sw.mat.opacity = (1 - p) * 0.78;
    }

    let count = 0;
    for (const sp of this.sparks) {
      if (!sp.active) continue;
      sp.life -= dt;
      if (sp.life <= 0) {
        sp.active = false;
        continue;
      }
      sp.vy -= 11.5 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z += sp.vz * dt;
      const t = sp.life / Math.max(0.01, sp.maxLife);
      this.tmpDummy.position.set(sp.x, sp.y, sp.z);
      const speedLen = Math.hypot(sp.vx, sp.vy, sp.vz);
      this.tmpDummy.scale.set(sp.scale * t * 0.7, sp.scale * t * (0.9 + speedLen * 0.14), sp.scale * t * 0.7);
      this.tmpDummy.rotation.set(nowSec * 8 + count, sp.vx * 0.3, sp.vz * 0.3);
      this.tmpDummy.updateMatrix();
      this.sparkInstanced.setMatrixAt(count, this.tmpDummy.matrix);
      this.tmpColor.setHex(sp.colorHex);
      this.sparkInstanced.setColorAt(count, this.tmpColor);
      count++;
    }
    this.sparkInstanced.count = count;
    if (count > 0) {
      this.sparkInstanced.instanceMatrix.needsUpdate = true;
      if (this.sparkInstanced.instanceColor) {
        this.sparkInstanced.instanceColor.needsUpdate = true;
      }
    }
  }

  public dispose(): void {
    this.shakeTween?.kill();
    this.fovTween?.kill();
    this.chromaTween?.kill();
    this.ringGeo.dispose();
    for (const sw of this.shockwaves) {
      sw.mat.dispose();
    }
    this.sparkGeo.dispose();
    this.sparkMat.dispose();
  }
}
