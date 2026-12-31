import * as THREE from 'three';

export interface SkyDomeUpdateParams {
  zenithColor: THREE.Color;
  horizonColor: THREE.Color;
  sunDir: THREE.Vector3;
  sunColor: THREE.Color;
  timeSec: number;
  nightFactor: number; // 0 = day, 1 = full night
  bloodMoonFactor: number; // 0..1 crimson eclipse intensity
  cloudDensity: number; // 0..1 overcast factor
  centerX: number;
  centerZ: number;
}

/**
 * Procedural GLSL Atmospheric Sky Dome with smooth Rayleigh-inspired vertical gradient,
 * glowing sun/moon disc, twinkling starfield at night, drifting stylized FBM cirrus clouds,
 * and Blood Moon crimson eclipse corona. Zero external assets & works on software WebGL.
 */
export class AtmosphericSkyDome {
  public readonly mesh: THREE.Mesh;
  private readonly geometry: THREE.SphereGeometry;
  private readonly material: THREE.ShaderMaterial;

  constructor(radius = 155) {
    this.geometry = new THREE.SphereGeometry(radius, 32, 20);
    this.material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenith: { value: new THREE.Color(0x1f3b64) },
        uHorizon: { value: new THREE.Color(0x7aa4cf) },
        uSunDir: { value: new THREE.Vector3(0.45, 0.52, -0.72).normalize() },
        uSunColor: { value: new THREE.Color(0xfff1cc) },
        uTime: { value: 0 },
        uNight: { value: 0 },
        uBloodMoon: { value: 0 },
        uCloudDensity: { value: 0.45 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vLocalDir;
        void main() {
          vLocalDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uTime;
        uniform float uNight;
        uniform float uBloodMoon;
        uniform float uCloudDensity;
        varying vec3 vLocalDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float amp = 0.5;
          for (int i = 0; i < 4; i++) {
            v += amp * noise2(p);
            p = p * 2.04 + vec2(1.7, 9.2);
            amp *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 d = normalize(vLocalDir);
          float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
          float skyGrad = pow(clamp(d.y, 0.0, 1.0), 0.55);
          vec3 col = mix(uHorizon, uZenith, skyGrad);

          // Soft lower hemisphere ground bounce blend
          if (d.y < 0.0) {
            col = mix(uHorizon, uZenith * 0.45, clamp(-d.y * 2.5, 0.0, 1.0));
          }

          // Sun / Moon atmospheric scattering halo + crisp disc
          float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
          float mieHalo = pow(sunDot, 10.0) * 0.35 + pow(sunDot, 64.0) * 0.45;
          float disc = smoothstep(0.9962, 0.9982, sunDot);
          vec3 discCol = mix(uSunColor, vec3(1.0, 0.14, 0.2), uBloodMoon);
          col += discCol * mieHalo * (1.0 - uCloudDensity * 0.45);
          col = mix(col, discCol * 1.6, disc * (1.0 - uCloudDensity * 0.35));

          // Blood moon crimson eclipse corona ring
          if (uBloodMoon > 0.01) {
            float eclipseRing = smoothstep(0.991, 0.996, sunDot) * (1.0 - smoothstep(0.996, 0.9986, sunDot));
            col += vec3(0.95, 0.12, 0.18) * eclipseRing * uBloodMoon * 1.35;
          }

          // Painterly stylized anime cumulus clouds (sunlit cream crowns + cool periwinkle undersides)
          if (d.y > 0.025) {
            vec2 cuv = d.xz / (d.y + 0.24) * 1.45 + vec2(uTime * 0.009, uTime * 0.004);
            float baseN = fbm(cuv * 1.65);
            float detailN = fbm(cuv * 3.4 + vec2(4.2, -1.8));
            float shape = baseN * 0.78 + detailN * 0.22;
            float threshold = mix(0.58, 0.34, uCloudDensity);
            float cloud = smoothstep(threshold, threshold + 0.14, shape) * smoothstep(0.025, 0.18, d.y);
            // Offset density sample toward sun for luminous sunlit crown & lavender underside
            vec2 sunStep = normalize(uSunDir.xz + vec2(0.001)) * 0.09;
            float shadeSample = fbm((cuv + sunStep) * 1.65);
            float litFactor = clamp(0.55 + (shape - shadeSample) * 3.8 + pow(sunDot, 3.0) * 0.35, 0.0, 1.0);
            vec3 cloudCrown = mix(vec3(1.0, 0.99, 0.96), uSunColor * 1.18, 0.32 + pow(sunDot, 4.0) * 0.35);
            vec3 cloudBelly = mix(uHorizon, vec3(0.56, 0.62, 0.86), 0.42);
            vec3 cloudCol = mix(cloudBelly, cloudCrown, mix(litFactor, 0.28, uNight));
            col = mix(col, cloudCol, cloud * (0.64 + uCloudDensity * 0.28));
          }

          // Crisp twinkling starfield at night & blood moon
          if (uNight > 0.05 && d.y > 0.08) {
            vec2 suv = floor(d.xz / max(0.12, d.y) * 180.0);
            float st = hash21(suv);
            if (st > 0.994) {
              float tw = 0.55 + 0.45 * sin(uTime * 2.8 + st * 95.0);
              col += vec3(0.85, 0.92, 1.0) * tw * uNight * smoothstep(0.08, 0.35, d.y) * (1.0 - uCloudDensity * 0.7);
            }
          }

          // Horizon mist lift to seamlessly blend with FogExp2
          float horizonBand = exp(-abs(d.y) * 8.5);
          col = mix(col, uHorizon, horizonBand * 0.42 * (0.5 + 0.5 * h));

          // Montanhas no horizonte: duas cadeias desenhadas por direção, sem geometria
          if (d.y < 0.3) {
            vec2 around = normalize(d.xz + vec2(1e-5));
            float day = 1.0 - uNight * 0.75;
            for (int layer = 0; layer < 2; layer++) {
              float near = float(layer);
              float n = fbm(around * (3.2 + near * 2.4) + vec2(11.0 + near * 7.0, 3.0));
              float ridge = mix(0.015, 0.004, near) + pow(n, 1.6) * mix(0.34, 0.17, near)
                + (fbm(around * 21.0 + near * 5.0) - 0.45) * 0.022;
              float inside = 1.0 - smoothstep(ridge - 0.003, ridge + 0.003, d.y);
              vec3 rock = mix(vec3(0.20, 0.27, 0.42), vec3(0.11, 0.21, 0.13), near) * day;
              float snow = (1.0 - near) * smoothstep(0.115, 0.14, d.y + (fbm(around * 40.0) - 0.5) * 0.04);
              rock = mix(rock, vec3(0.82, 0.86, 0.94) * day, snow);
              // neblina: quanto mais longe e mais baixo, mais perto da cor do horizonte
              float haze = mix(0.45, 0.18, near) + 0.35 * (1.0 - smoothstep(0.0, 0.07, d.y));
              rock = mix(rock, uHorizon, clamp(haze + uCloudDensity * 0.2, 0.0, 0.85));
              col = mix(col, rock, inside * step(-0.05, d.y));
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
  }

  public update(params: SkyDomeUpdateParams): void {
    const u = this.material.uniforms;
    u.uZenith.value.copy(params.zenithColor);
    u.uHorizon.value.copy(params.horizonColor);
    u.uSunDir.value.copy(params.sunDir).normalize();
    u.uSunColor.value.copy(params.sunColor);
    u.uTime.value = params.timeSec;
    u.uNight.value = params.nightFactor;
    u.uBloodMoon.value = params.bloodMoonFactor;
    u.uCloudDensity.value = params.cloudDensity;
    this.mesh.position.set(params.centerX, 0, params.centerZ);
  }

  public dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
