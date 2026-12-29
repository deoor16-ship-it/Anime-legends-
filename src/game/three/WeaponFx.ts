/**
 * Efeitos dos golpes e poderes, um jeito por tipo de arma: meia-lua de corte, onda de choque com
 * pedras, estocada, orbe elemental que viaja e explode, círculo mágico e flecha de luz.
 */
import * as THREE from 'three';
import type { WeaponCategory } from '../../types/game';

/** Momento do golpe (fração do tempo do jogo) em que o efeito nasce. */
export const HIT_AT: Partial<Record<WeaponCategory, number>> = {
  'Espadão': 0.6, Katana: 0.4, 'Lança': 0.42, 'Cajado Arcano': 0.55, 'Grimório': 0.5,
};

type Element = 'arcane' | 'fire' | 'ice' | 'lightning';
export function elementOf(weaponId: string): Element {
  if (/carmesim|rubi|dragao|solar/.test(weaponId)) return 'fire';
  if (/glacial|jade|prata/.test(weaponId)) return 'ice';
  if (/tempestade|relampago|trovoada/.test(weaponId)) return 'lightning';
  return 'arcane';
}
const COLORS: Record<Element, number> = { arcane: 0x9d7bff, fire: 0xff6a1a, ice: 0x6fe3ff, lightning: 0xffe45c };

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const radial = (g: CanvasRenderingContext2D, s: number, stops: Array<[number, number]>) => {
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  for (const [at, a] of stops) grad.addColorStop(at, `rgba(255,255,255,${a})`);
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
};

interface Live {
  obj: THREE.Object3D;
  age: number;
  life: number;
  step: (t: number, dt: number) => void;
  done?: () => void;
}

export class WeaponFx {
  private live: Live[] = [];
  private glow = canvasTexture(64, (g, s) => radial(g, s, [[0, 1], [0.25, 0.75], [1, 0]]));
  private ring = canvasTexture(128, (g, s) => radial(g, s, [[0, 0], [0.6, 0], [0.86, 1], [1, 0]]));
  private circle = canvasTexture(256, (g, s) => {
    g.translate(s / 2, s / 2);
    g.strokeStyle = '#fff';
    g.shadowColor = '#fff';
    g.shadowBlur = 6;
    for (const [r, w] of [[120, 4], [104, 2], [62, 3]]) {
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.stroke();
    }
    for (const turn of [0, Math.PI]) {
      g.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = turn + (i * Math.PI * 2) / 3 - Math.PI / 2;
        g.lineTo(Math.cos(a) * 104, Math.sin(a) * 104);
      }
      g.stroke();
    }
    // runas
    for (let i = 0; i < 24; i++) {
      g.rotate(Math.PI / 12);
      g.fillRect(-2, -117, 4, 9);
      if (i % 3 === 0) g.fillRect(-6, -114, 12, 2);
    }
  });
  private rock = new THREE.DodecahedronGeometry(0.09, 0);
  private rockMat = new THREE.MeshStandardMaterial({ color: 0x6b5f52, roughness: 1, flatShading: true });

  constructor(private scene: THREE.Object3D) {}

  private add(obj: THREE.Object3D, life: number, step: Live['step'], done?: () => void): void {
    this.scene.add(obj);
    step(0, 0);
    this.live.push({ obj, age: 0, life, step, done });
  }

  private material(map: THREE.Texture | null, color: number, extra: THREE.MeshBasicMaterialParameters = {}) {
    return new THREE.MeshBasicMaterial({
      map, color, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...extra,
    });
  }

  /** Meia-lua com núcleo branco que abre e some. */
  private crescent(at: THREE.Vector3, yaw: number, color: number, radius: number, width: number, tilt: number, arc = 2.6) {
    const geo = new THREE.RingGeometry(radius - width, radius, 40, 1, -arc / 2, arc);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const tint = new THREE.Color(color);
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getY(i), pos.getX(i));
      const along = 1 - Math.abs(a) / (arc / 2);
      const outer = Math.hypot(pos.getX(i), pos.getY(i)) > radius - width / 2;
      const c = outer ? tint.clone().lerp(new THREE.Color(0xffffff), 0.65) : tint.clone().multiplyScalar(0.25);
      c.multiplyScalar(Math.pow(Math.max(0, along), 0.7));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mesh = new THREE.Mesh(geo, this.material(null, 0xffffff, { vertexColors: true }));
    mesh.position.copy(at);
    mesh.rotation.set(-Math.PI / 2, 0, 0);
    const holder = new THREE.Group();
    holder.position.copy(at);
    mesh.position.set(0, 0, 0);
    mesh.rotation.z = -Math.PI / 2;
    holder.rotation.set(0, yaw, tilt, 'YXZ');
    holder.add(mesh);
    this.add(holder, 0.24, (t) => {
      holder.scale.setScalar(0.75 + t * 0.45);
      mesh.rotation.z = -Math.PI / 2 + (t - 0.5) * 0.9;
      mesh.material.opacity = 1 - t * t;
    }, () => { geo.dispose(); mesh.material.dispose(); });
  }

  private flat(map: THREE.Texture, at: THREE.Vector3, color: number, from: number, to: number, life: number, spin = 0) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.material(map, color));
    mesh.position.copy(at);
    mesh.rotation.x = -Math.PI / 2;
    this.add(mesh, life, (t) => {
      mesh.scale.setScalar(from + (to - from) * (1 - (1 - t) ** 3));
      mesh.rotation.z = t * spin;
      mesh.material.opacity = Math.min(1, (1 - t) * 1.6);
    }, () => { mesh.geometry.dispose(); mesh.material.dispose(); });
  }

  private flash(at: THREE.Vector3, color: number, size: number, life = 0.2) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.position.copy(at);
    this.add(s, life, (t) => {
      s.scale.setScalar(size * (0.6 + t * 0.7));
      s.material.opacity = 1 - t;
    }, () => s.material.dispose());
  }

  private sparks(at: THREE.Vector3, color: number, count: number, speed: number, gravity: number, size = 0.09, dir?: THREE.Vector3) {
    const geo = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    const v: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) {
      at.toArray(p, i * 3);
      const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize();
      if (dir) d.multiplyScalar(0.45).add(dir);
      v.push(d.multiplyScalar(speed * (0.4 + Math.random() * 0.8)));
    }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const mat = new THREE.PointsMaterial({ map: this.glow, color, size, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    this.add(points, 0.55, (t, dt) => {
      for (let i = 0; i < count; i++) {
        v[i].y -= gravity * dt;
        p[i * 3] += v[i].x * dt;
        p[i * 3 + 1] += v[i].y * dt;
        p[i * 3 + 2] += v[i].z * dt;
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = 1 - t;
    }, () => { geo.dispose(); mat.dispose(); });
  }

  private rocks(at: THREE.Vector3, count: number) {
    const group = new THREE.Group();
    const bits = Array.from({ length: count }, (_, i) => {
      const m = new THREE.Mesh(this.rock, this.rockMat);
      const a = (i / count) * Math.PI * 2 + Math.random();
      m.position.set(at.x, at.y, at.z);
      m.scale.setScalar(0.5 + Math.random());
      group.add(m);
      return { m, v: new THREE.Vector3(Math.cos(a) * 2.2, 2 + Math.random() * 2.4, Math.sin(a) * 2.2) };
    });
    this.add(group, 0.7, (_t, dt) => {
      for (const b of bits) {
        b.v.y -= 11 * dt;
        b.m.position.addScaledVector(b.v, dt);
        b.m.rotation.x += dt * 9;
        b.m.position.y = Math.max(at.y, b.m.position.y);
      }
    });
  }

  private lightning(from: THREE.Vector3, to: THREE.Vector3, color: number) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 9; i++) {
      const p = from.clone().lerp(to, i / 9);
      if (i > 0 && i < 9) p.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.4));
      pts.push(p);
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 36, 0.028, 5);
    const mesh = new THREE.Mesh(geo, this.material(null, color));
    this.add(mesh, 0.2, (t) => (mesh.material.opacity = Math.random() < 0.3 ? 0.3 : 1 - t), () => { geo.dispose(); mesh.material.dispose(); });
  }

  /** Orbe (ou flecha) que viaja deixando rastro e explode no fim. */
  private bolt(from: THREE.Vector3, dir: THREE.Vector3, element: Element, distance: number, speed: number, size: number) {
    const color = COLORS[element];
    const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color, blending: THREE.AdditiveBlending, depthWrite: false }));
    head.scale.setScalar(size);
    head.position.copy(from);
    let trail = 0;
    this.add(head, distance / speed, (t, dt) => {
      head.position.copy(from).addScaledVector(dir, distance * t);
      head.scale.setScalar(size * (0.85 + Math.random() * 0.3));
      trail += dt;
      if (trail > 0.035) {
        trail = 0;
        this.sparks(head.position, color, element === 'fire' ? 7 : 4, 0.7, element === 'fire' ? -2.5 : element === 'ice' ? 3 : 0, size * 0.28);
      }
    }, () => {
      head.material.dispose();
      this.explode(head.position.clone(), element, size * 2);
    });
  }

  private explode(at: THREE.Vector3, element: Element, size: number) {
    const color = COLORS[element];
    this.flash(at, 0xffffff, size, 0.14);
    this.flash(at, color, size * 2.2, 0.32);
    this.sparks(at, color, 36, 4.5, element === 'fire' ? -1 : 6, 0.12);
    this.flat(this.ring, at.clone().setY(at.y - 0.6), color, 0.3, size * 3.2, 0.4);
    if (element === 'lightning')
      for (let i = 0; i < 4; i++) this.lightning(at, at.clone().add(new THREE.Vector3(Math.random() * 2 - 1, -0.8, Math.random() * 2 - 1)), color);
  }

  /** `feet` é a posição dos pés no mundo, `yaw` a direção do herói, `scale` o tamanho dele. */
  strike(category: WeaponCategory, weaponId: string, move: string, step: number, feet: THREE.Vector3, yaw: number, scale: number): void {
    const element = elementOf(weaponId);
    const color = COLORS[element];
    const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const chest = feet.clone().setY(feet.y + 1.15 * scale).addScaledVector(dir, 0.25);
    const front = chest.clone().addScaledVector(dir, 0.8);
    const ground = feet.clone().setY(feet.y + 0.06);
    const impact = ground.clone().addScaledVector(dir, 1.1);
    const steel = element === 'arcane' ? 0xbfd8ff : color;

    if (move === 'cast') {
      this.flat(this.circle, ground, color, 0.6, 3.4, 0.7, 2.4);
      this.sparks(chest, color, 30, 2, -3, 0.11);
      this.flash(front, color, 1.4, 0.3);
      if (category !== 'Cajado Arcano' && category !== 'Grimório') return;
    }
    if (move === 'atk_plunge') {
      this.flat(this.ring, ground, 0xffe2b0, 0.4, 4.2, 0.5);
      this.rocks(ground, 14);
      return;
    }

    switch (category) {
      case 'Espadão':
        this.crescent(chest, yaw, steel, 1.75, 0.55, step === 2 ? Math.PI / 2 : step === 1 ? -0.25 : 0.25);
        this.flat(this.ring, impact, 0xffd9a0, 0.3, 2.8, 0.45);
        this.rocks(impact, step === 2 ? 12 : 6);
        this.sparks(impact, 0xc9b18a, 24, 3, 7, 0.14);
        break;
      case 'Katana':
        this.crescent(chest, yaw, step === 2 ? color : 0xdcefff, 1.7, 0.22, [0.15, -0.5, Math.PI / 2][step] ?? 0, 3.1);
        this.sparks(front, 0xffffff, 10, 3.5, 4, 0.06, dir);
        break;
      case 'Lança':
        this.flash(front.clone().addScaledVector(dir, 0.6), color, 0.7);
        this.sparks(front, color, 26, 6, 0, 0.08, dir);
        this.crescent(front.clone().addScaledVector(dir, 0.5), yaw, color, 0.55, 0.1, Math.PI / 2, 5.6);
        break;
      case 'Cajado Arcano':
        this.flash(front, color, 0.9);
        this.bolt(front.clone().setY(chest.y + 0.15), dir, element, 5.5, 13, 0.85);
        if (element === 'lightning') this.lightning(front.clone().setY(chest.y + 2.4), impact.clone().addScaledVector(dir, 1.5), color);
        break;
      case 'Grimório':
        this.flat(this.circle, ground, color, 0.5, 2.2, 0.6, -2);
        for (let i = -1; i <= 1; i++) this.bolt(front.clone().setY(chest.y + 0.25), dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), i * 0.28), element, 4, 10, 0.5);
        break;
      case 'Arco':
        this.bolt(front, dir, element, 7, 26, 0.3);
        break;
      case 'Espada e Escudo':
        if (step === 1) {
          this.flash(front, 0xbfdcff, 1.3);
          this.flat(this.ring, impact, 0x9fc4ff, 0.3, 2, 0.35);
        } else this.crescent(chest, yaw, steel, 1.25, 0.24, step === 2 ? Math.PI / 2 : 0.3);
        break;
      default: // lâminas leves
        this.crescent(chest, yaw, steel, 1.3, 0.42, step === 1 ? -0.55 : 0.55);
        if (step === 2) this.crescent(chest, yaw, steel, 1.4, 0.42, -0.55);
        this.sparks(front, steel, 9, 3, 6, 0.07);
    }
  }

  update(dt: number): void {
    // efeitos criados durante o passo (rastros, explosões) entram na própria lista
    for (let i = this.live.length - 1; i >= 0; i--) {
      const fx = this.live[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.live.splice(i, 1);
        fx.obj.removeFromParent();
        fx.done?.();
      } else fx.step(fx.age / fx.life, dt);
    }
  }

  dispose(): void {
    for (const fx of this.live.splice(0)) fx.obj.removeFromParent();
    this.glow.dispose();
    this.ring.dispose();
    this.circle.dispose();
    this.rock.dispose();
    this.rockMat.dispose();
  }
}
