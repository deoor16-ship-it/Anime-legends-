/** Fita luminosa que segue o caminho real da lâmina, com faíscas soltas na ponta. */
import * as THREE from 'three';

const SAMPLES = 18;
const SPARKS = 60;

export class BladeTrail {
  private readonly tips: THREE.Vector3[] = [];
  private readonly mids: THREE.Vector3[] = [];
  private readonly ribbon: THREE.Mesh;
  private readonly sparks: THREE.Points;
  private readonly velocity = new Float32Array(SPARKS * 3);
  private readonly life = new Float32Array(SPARKS);
  private next = 0;

  constructor(private readonly scene: THREE.Scene, color: number) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SAMPLES * 6), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SAMPLES * 6), 3));
    const index: number[] = [];
    for (let i = 0; i < SAMPLES - 1; i++) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(index);
    const additive = { vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
    this.ribbon = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ ...additive, side: THREE.DoubleSide }));
    const points = new THREE.BufferGeometry();
    points.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3).fill(-999), 3));
    points.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
    this.sparks = new THREE.Points(points, new THREE.PointsMaterial({ ...additive, size: 0.09 }));
    this.ribbon.frustumCulled = this.sparks.frustumCulled = false;
    this.color.setHex(color);
    scene.add(this.ribbon, this.sparks);
  }

  private readonly color = new THREE.Color();

  update(tip: THREE.Vector3, mid: THREE.Vector3, swinging: boolean, dt: number): void {
    if (swinging) {
      this.tips.unshift(tip.clone());
      this.mids.unshift(mid.clone());
      this.spawn(tip);
    } else {
      // fora do golpe a fita encolhe em vez de sumir de uma vez
      this.tips.pop();
      this.mids.pop();
    }
    this.tips.length = Math.min(this.tips.length, SAMPLES);
    this.mids.length = this.tips.length;

    const pos = this.ribbon.geometry.getAttribute('position') as THREE.BufferAttribute;
    const col = this.ribbon.geometry.getAttribute('color') as THREE.BufferAttribute;
    for (let i = 0; i < this.tips.length; i++) {
      const fade = (1 - i / SAMPLES) ** 2;
      const t = this.tips[i];
      const m = this.mids[i];
      pos.setXYZ(i * 2, t.x, t.y, t.z);
      pos.setXYZ(i * 2 + 1, m.x, m.y, m.z);
      col.setXYZ(i * 2, this.color.r * fade * 1.8, this.color.g * fade * 1.8, this.color.b * fade * 1.8);
      col.setXYZ(i * 2 + 1, this.color.r * fade * 0.3, this.color.g * fade * 0.3, this.color.b * fade * 0.3);
    }
    pos.needsUpdate = col.needsUpdate = true;
    this.ribbon.geometry.setDrawRange(0, Math.max(0, this.tips.length - 1) * 6);

    const p = this.sparks.geometry.getAttribute('position') as THREE.BufferAttribute;
    const c = this.sparks.geometry.getAttribute('color') as THREE.BufferAttribute;
    for (let i = 0; i < SPARKS; i++) {
      this.life[i] = Math.max(0, this.life[i] - dt * 2.6);
      const k = this.life[i];
      this.velocity[i * 3 + 1] -= 5 * dt;
      if (k > 0)
        p.setXYZ(i, p.getX(i) + this.velocity[i * 3] * dt, p.getY(i) + this.velocity[i * 3 + 1] * dt, p.getZ(i) + this.velocity[i * 3 + 2] * dt);
      c.setXYZ(i, this.color.r * k * 1.6, this.color.g * k * 1.6, this.color.b * k * 1.6);
    }
    p.needsUpdate = c.needsUpdate = true;
  }

  private spawn(at: THREE.Vector3): void {
    for (let n = 0; n < 2; n++) {
      const i = this.next++ % SPARKS;
      this.life[i] = 1;
      this.velocity.set([(Math.random() - 0.5) * 2, Math.random() * 1.6, (Math.random() - 0.5) * 2], i * 3);
      (this.sparks.geometry.getAttribute('position') as THREE.BufferAttribute).setXYZ(i, at.x, at.y, at.z);
    }
  }

  dispose(): void {
    this.scene.remove(this.ribbon, this.sparks);
    for (const o of [this.ribbon, this.sparks]) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  }
}
