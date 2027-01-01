/** Especiais: círculo rúnico, coluna de luz, estilhaços subindo e onda que varre o chão. */
import * as THREE from 'three';

const VERTEX = /* glsl */ `
varying vec2 vUv2;
void main() {
  vUv2 = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const PILLAR = /* glsl */ `
uniform vec3 uColor, uAccent;
uniform float uTime, uFade;
varying vec2 vUv2;
void main() {
  float a = vUv2.x * 6.28318;
  float streak = 0.5 + 0.5 * sin(a * 7.0 + vUv2.y * 9.0 - uTime * 14.0);
  streak *= 0.6 + 0.4 * sin(a * 13.0 - vUv2.y * 23.0 + uTime * 9.0);
  float up = pow(1.0 - vUv2.y, 1.6);
  vec3 color = mix(uColor, uAccent, streak) * (1.0 + streak);
  gl_FragColor = vec4(color, up * (0.16 + streak * 0.55) * uFade);
}`;

const RUNES = /* glsl */ `
uniform vec3 uColor, uAccent;
uniform float uTime, uFade;
varying vec2 vUv2;
void main() {
  vec2 p = vUv2 * 2.0 - 1.0;
  float r = length(p);
  float a = atan(p.y, p.x);
  float ring = smoothstep(0.035, 0.0, abs(r - 0.96)) + smoothstep(0.025, 0.0, abs(r - 0.74)) + smoothstep(0.02, 0.0, abs(r - 0.4));
  float marks = step(0.55, sin((a + uTime * 1.6) * 18.0) * sin(r * 40.0)) * step(0.76, r) * step(r, 0.94);
  float star = smoothstep(0.03, 0.0, abs(r * cos(mod(a - uTime, 1.0472) - 0.5236) - 0.52)) * step(r, 0.74);
  float glow = (1.0 - smoothstep(0.0, 1.0, r)) * 0.25;
  float v = ring + marks + star;
  gl_FragColor = vec4(mix(uColor, uAccent, marks + star) * 1.5, clamp(v + glow, 0.0, 1.0) * uFade);
}`;

const SHARDS = 26;
const dummy = new THREE.Object3D();

export class UltimateFx {
  readonly root = new THREE.Group();
  private uniforms = {
    uColor: { value: new THREE.Color() },
    uAccent: { value: new THREE.Color() },
    uTime: { value: 0 },
    uFade: { value: 0 },
  };
  private pillar: THREE.Mesh;
  private runes: THREE.Mesh;
  private wave: THREE.Mesh;
  private waveMat: THREE.MeshBasicMaterial;
  private shards: THREE.InstancedMesh;
  private shardMat: THREE.MeshBasicMaterial;

  constructor() {
    const shader = (fragmentShader: string) =>
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: VERTEX,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
    const pillar = new THREE.CylinderGeometry(0.55, 0.8, 1, 32, 1, true);
    pillar.translate(0, 0.5, 0);
    this.pillar = new THREE.Mesh(pillar, shader(PILLAR));
    const runes = new THREE.PlaneGeometry(2, 2);
    runes.rotateX(-Math.PI / 2);
    this.runes = new THREE.Mesh(runes, shader(RUNES));
    const wave = new THREE.TorusGeometry(1, 0.05, 8, 48);
    wave.rotateX(Math.PI / 2);
    this.waveMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.wave = new THREE.Mesh(wave, this.waveMat);
    this.shardMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), this.shardMat, SHARDS);
    this.shards.frustumCulled = false;
    this.root.add(this.pillar, this.runes, this.wave, this.shards);
    this.root.visible = false;
  }

  /** `prog` 0..1 ao longo do efeito; `radius` em unidades do mundo. */
  show(x: number, y: number, z: number, radius: number, color: number, accent: number, prog: number): void {
    const grow = 1 - Math.pow(1 - Math.min(1, prog * 3), 3);
    const fade = Math.min(1, prog * 8) * Math.min(1, (1 - prog) * 2.4);
    this.root.visible = true;
    this.root.position.set(x, y, z);
    this.uniforms.uColor.value.setHex(color);
    this.uniforms.uAccent.value.setHex(accent);
    this.uniforms.uTime.value = performance.now() * 0.001;
    this.uniforms.uFade.value = fade;
    this.runes.position.y = 0.07;
    this.runes.scale.setScalar(radius * (0.4 + 0.6 * grow));
    const width = radius * 0.34 * (0.3 + 0.7 * grow) * (1 - Math.max(0, prog - 0.7) * 2);
    this.pillar.scale.set(width, 7.5 * grow, width);
    this.waveMat.color.setHex(accent);
    this.waveMat.opacity = 0.9 * Math.max(0, 1 - prog * 1.4);
    this.wave.position.y = 0.25;
    const sweep = 0.2 + radius * 1.5 * Math.min(1, prog * 1.6);
    this.wave.scale.set(sweep, 1 + prog * 5, sweep);
    this.shardMat.color.setHex(color).lerp(new THREE.Color(accent), 0.5);
    this.shardMat.opacity = fade;
    for (let i = 0; i < SHARDS; i++) {
      const k = (prog * 1.5 + i * 0.137) % 1;
      const a = i * 2.39996 + prog * 4;
      const r = radius * (0.25 + ((i * 0.618) % 1) * 0.7) * (1 - k * 0.3);
      dummy.position.set(Math.cos(a) * r, k * 3.4, Math.sin(a) * r);
      dummy.rotation.set(a, a * 0.7, 0);
      const s = 0.1 * Math.sin(k * Math.PI) * grow;
      dummy.scale.set(s * 0.5, s * 2.2, s * 0.5);
      dummy.updateMatrix();
      this.shards.setMatrixAt(i, dummy.matrix);
    }
    this.shards.instanceMatrix.needsUpdate = true;
  }

  hide(): void {
    this.root.visible = false;
  }

  dispose(): void {
    for (const mesh of [this.pillar, this.runes, this.wave, this.shards]) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    this.root.removeFromParent();
  }
}
