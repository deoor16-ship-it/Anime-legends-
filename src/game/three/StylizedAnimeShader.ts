import * as THREE from 'three';

/**
 * ANIME LEGENDS — Visual Evolution 4.0
 * Unified Premium Stylized Anime Shading & Outline System.
 *
 * Inspired by the visual finish of modern stylized 3D anime RPGs
 * (Granblue Fantasy: Relink, Genshin Impact, Wuthering Waves) — pure
 * zero-dependency Three.js GLSL compatible with WebGL2, software SwiftShader,
 * and strict Three.js r187+ rendering pipelines.
 */

export interface StylizedAnimeOptions {
  /** Rim highlight color (hex). */
  rimColor?: number;
  /** Rim highlight strength (0..1.5). */
  rimStrength?: number;
  /** Cool lavender-indigo shadow tint blended into darker tones (hex). */
  shadowTint?: number;
  /** Shadow shift strength (0..0.45). */
  shadowShift?: number;
  /** Anisotropic hair angel-ring sheen intensity (0 for non-hair). */
  hairSheen?: number;
  /** Color of the hair sheen band (hex). */
  hairSheenColor?: number;
  /** Soft quantized cel-shading blend (0 = pure PBR, 1 = crisp anime steps). */
  celBlend?: number;
}

export interface AnimeOutlineOptions {
  /** World-space contour thickness (typical character: 0.011–0.016, boss: 0.022). */
  thickness?: number;
  /** Warm deep-indigo ink color (never harsh pure black). */
  color?: number;
  /** Minimum bounding radius/size threshold so tiny eyes/buttons are skipped. */
  minSize?: number;
  /** Opacity of the ink outline (0..1). */
  opacity?: number;
}

const DEFAULT_INK_COLOR = 0x181c30; // Deep warm-indigo ink (signature stylized anime look)
const DEFAULT_SHADOW_TINT = 0x262f59; // Cool indigo-lavender shadow shift
const DEFAULT_RIM_COLOR = 0xbbe8ff; // Crisp airy anime rim highlight

let cachedRampTex: THREE.DataTexture | null = null;

/**
 * Cached 4-stop smooth-knee cel gradient ramp texture for stylized toon shading.
 * Subtle micro-transitions prevent jagged 1-bit banding while keeping crisp anime planes.
 */
export function getAnimeCelRampTexture(): THREE.DataTexture {
  if (cachedRampTex) return cachedRampTex;
  // 16-texel RGBA ramp with 3 soft-stepped anime bands: shadow -> midtone -> sunlit highlight
  const stops = [
    86, 88, 92, 108,
    150, 162, 166, 174,
    218, 224, 232, 240,
    252, 255, 255, 255,
  ];
  const data = new Uint8Array(stops.length * 4);
  for (let i = 0; i < stops.length; i++) {
    const v = stops[i];
    data[i * 4 + 0] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, stops.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cachedRampTex = tex;
  return tex;
}

/**
 * Creates a world-space extruded inverted-hull ink outline ShaderMaterial.
 * World-space extrusion guarantees uniform, artifact-free contour thickness
 * regardless of non-uniform parent/mesh scales, and attenuates cleanly with distance.
 */
export function createAnimeInkOutlineMaterial(opts?: AnimeOutlineOptions): THREE.ShaderMaterial {
  const thickness = opts?.thickness ?? 0.013;
  const color = new THREE.Color(opts?.color ?? DEFAULT_INK_COLOR);
  const opacity = opts?.opacity ?? 0.94;

  const mat = new THREE.ShaderMaterial({
    name: 'AnimeInkOutline',
    side: THREE.BackSide,
    depthWrite: true,
    transparent: opacity < 0.99,
    fog: false,
    uniforms: {
      uInkColor: { value: color },
      uThickness: { value: thickness },
      uOpacity: { value: opacity },
      uFogColor: { value: new THREE.Color(0x2d4366) },
      uFogDensity: { value: 0.008 },
    },
    vertexShader: /* glsl */ `
      uniform float uThickness;
      varying float vCamDist;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        // Safe world-space normal transform handling non-uniform scaling
        mat3 normMat = mat3(modelMatrix);
        vec3 n = normMat * normal;
        float nLen = length(n);
        vec3 worldNorm = nLen > 1e-5 ? n / nLen : vec3(0.0, 1.0, 0.0);

        vCamDist = length(cameraPosition - worldPos.xyz);
        // Distance-scaled subtle thickness: never invisible far away, never bloated up close
        float distFactor = clamp(vCamDist * 0.11, 0.72, 1.85);
        worldPos.xyz += worldNorm * (uThickness * distFactor);

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uInkColor;
      uniform float uOpacity;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying float vCamDist;

      void main() {
        // Gentle atmospheric aerial fade so distant outlines melt naturally into horizon mist
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vCamDist * vCamDist * 1.15);
        vec3 col = mix(uInkColor, uFogColor, clamp(fogFactor * 0.85, 0.0, 0.82));
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
  return mat;
}

/**
 * Safely enhances a MeshStandardMaterial / MeshPhysicalMaterial with:
 * - Soft cool lavender-indigo shadow shift (eliminating muddy gray shadows)
 * - View-dependent Fresnel anime rim lighting
 * - Optional anisotropic hair angel-ring highlight band
 * - Optional gentle cel-shading luminance curve
 *
 * Uses strict chunk guards so it stays forward-compatible across Three.js minor versions
 * and never breaks compilation on software WebGL (SwiftShader) or hardware GPUs.
 */
export function enhanceMaterialStylizedAnime<T extends THREE.MeshStandardMaterial>(
  mat: T,
  opts?: StylizedAnimeOptions
): T {
  const rimColor = new THREE.Color(opts?.rimColor ?? DEFAULT_RIM_COLOR);
  const rimStrength = opts?.rimStrength ?? 0.34;
  const shadowTint = new THREE.Color(opts?.shadowTint ?? DEFAULT_SHADOW_TINT);
  const shadowShift = opts?.shadowShift ?? 0.18;
  const hairSheen = opts?.hairSheen ?? 0.0;
  const hairSheenColor = new THREE.Color(opts?.hairSheenColor ?? 0xf8fbff);
  const celBlend = opts?.celBlend ?? 0.28;

  // Share one compiled GLSL program across all stylized anime materials;
  // per-material colors & strengths are supplied cleanly via uniforms for fast startup.
  const programKey = hairSheen > 0.001 ? 'anime4_stylized_hair_v1' : 'anime4_stylized_v1';
  mat.customProgramCacheKey = () => programKey;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uAnimeRimColor = { value: rimColor };
    shader.uniforms.uAnimeRimStrength = { value: rimStrength };
    shader.uniforms.uAnimeShadowTint = { value: shadowTint };
    shader.uniforms.uAnimeShadowShift = { value: shadowShift };
    shader.uniforms.uAnimeHairSheen = { value: hairSheen };
    shader.uniforms.uAnimeHairSheenColor = { value: hairSheenColor };
    shader.uniforms.uAnimeCelBlend = { value: celBlend };

    // Inject lightweight uniforms at top of fragment shader
    if (shader.fragmentShader.includes('void main() {')) {
      shader.fragmentShader = shader.fragmentShader.replace(
        'void main() {',
        /* glsl */ `
        uniform vec3 uAnimeRimColor;
        uniform float uAnimeRimStrength;
        uniform vec3 uAnimeShadowTint;
        uniform float uAnimeShadowShift;
        uniform float uAnimeHairSheen;
        uniform vec3 uAnimeHairSheenColor;
        uniform float uAnimeCelBlend;
        void main() {`
      );
    }

    // Apply cool-shadow color shift, smooth cel-band contrast, Fresnel rim & hair angel-ring
    const anchor = '#include <dithering_fragment>';
    if (shader.fragmentShader.includes(anchor)) {
      shader.fragmentShader = shader.fragmentShader.replace(
        anchor,
        /* glsl */ `
        {
          // Perceptual luminance for soft anime shading planes
          float lum = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));

          // 1. Subtle 3-band stylized anime luminance lift (crisp planes, zero muddy midtones)
          if (uAnimeCelBlend > 0.001) {
            float band = smoothstep(0.08, 0.14, lum) * 0.34
                       + smoothstep(0.28, 0.36, lum) * 0.36
                       + smoothstep(0.62, 0.74, lum) * 0.30;
            float targetLum = mix(lum, max(lum, 0.04) * (0.58 + band * 0.62), uAnimeCelBlend);
            gl_FragColor.rgb *= clamp(targetLum / max(lum, 0.0001), 0.78, 1.24);
          }

          // 2. Cool lavender-indigo shadow tint (classic Granblue/Genshin shadow harmony)
          if (uAnimeShadowShift > 0.001) {
            float shadowMask = 1.0 - smoothstep(0.12, 0.44, lum);
            vec3 tinted = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.65 + uAnimeShadowTint * 0.42, shadowMask * uAnimeShadowShift);
            gl_FragColor.rgb = tinted;
          }

          // 3. View-dependent Fresnel Anime Rim Light & optional Hair Angel-Ring
          #ifdef FLAT_SHADED
          #else
            vec3 aNorm = normalize(normal);
            vec3 aViewDir = normalize(vViewPosition);
            float ndotv = clamp(dot(aNorm, aViewDir), 0.0, 1.0);
            float fresnel = pow(1.0 - ndotv, 2.75);
            // Bias rim toward upper/side light for crisp illustrated silhouette pop
            float topMask = smoothstep(-0.35, 0.55, aNorm.y);
            float rimMask = smoothstep(0.32, 0.82, fresnel) * (0.45 + 0.55 * topMask);
            gl_FragColor.rgb += uAnimeRimColor * rimMask * uAnimeRimStrength;

            // Hair Angel-Ring specular ribbon across curved strands
            if (uAnimeHairSheen > 0.001) {
              float ring = exp(-pow((aNorm.y - 0.36) * 5.2, 2.0)) * smoothstep(0.15, 0.65, ndotv);
              gl_FragColor.rgb += uAnimeHairSheenColor * ring * uAnimeHairSheen;
            }
          #endif
        }
        #include <dithering_fragment>`
      );
    }
  };
  mat.needsUpdate = true;
  return mat;
}

/**
 * Checks whether a mesh should receive a stylized inverted-hull ink outline.
 * Excludes transparent, additive, strongly emissive (eyes/glints/gems), and tiny facial details.
 */
export function shouldMeshReceiveAnimeOutline(
  mesh: THREE.Mesh,
  minSize = 0.09
): boolean {
  if (!mesh || !mesh.isMesh || mesh.userData?.isOutline || mesh.userData?.noOutline) {
    return false;
  }
  const geo = mesh.geometry;
  if (!geo || !geo.attributes?.position || !geo.attributes?.normal) {
    return false;
  }
  const mat = mesh.material;
  if (!mat || Array.isArray(mat)) {
    return false;
  }
  if (mat.transparent && (mat.opacity ?? 1) < 0.88) {
    return false;
  }
  if (mat.side === THREE.DoubleSide) {
    // Double-sided flat drapes/wings/capes can z-fight with BackSide hulls
    return false;
  }
  const std = mat as THREE.MeshStandardMaterial;
  const hasBrightEmissive =
    Boolean(std.emissive && (std.emissive.r > 0.02 || std.emissive.g > 0.02 || std.emissive.b > 0.02)) &&
    (std.emissiveIntensity ?? 1) > 0.65;
  if (hasBrightEmissive) {
    return false;
  }
  // Estimate world-ish extent from local bounding sphere * max scale component
  if (!geo.boundingSphere) {
    geo.computeBoundingSphere();
  }
  const baseRadius = geo.boundingSphere?.radius ?? 0;
  const maxScale = Math.max(
    Math.abs(mesh.scale.x),
    Math.abs(mesh.scale.y),
    Math.abs(mesh.scale.z)
  );
  return baseRadius * maxScale >= minSize;
}

/**
 * Attaches tasteful inverted-hull anime ink outlines to primary silhouette meshes of a rig.
 * Reuses a single shared ShaderMaterial and each mesh's existing BufferGeometry (zero extra geometry RAM!).
 * Returns the number of outline shells attached.
 */
export function applyStylizedAnimeOutlines(
  root: THREE.Object3D,
  matsToDispose: THREE.Material[],
  opts?: AnimeOutlineOptions
): number {
  const outlineMat = createAnimeInkOutlineMaterial(opts);
  matsToDispose.push(outlineMat);
  const minSize = opts?.minSize ?? 0.095;

  const targets: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (shouldMeshReceiveAnimeOutline(m, minSize)) {
      // Skip if already outlined
      const hasOutline = m.children.some((c) => c.userData?.isOutline);
      if (!hasOutline) {
        targets.push(m);
      }
    }
  });

  let attached = 0;
  for (const mesh of targets) {
    const shell = new THREE.Mesh(mesh.geometry, outlineMat);
    shell.userData.isOutline = true;
    shell.castShadow = false;
    shell.receiveShadow = false;
    shell.frustumCulled = false;
    shell.renderOrder = -1;
    // Inherit parent transforms cleanly; world-space vertex shader handles uniform extrusion!
    mesh.add(shell);
    attached++;
  }
  return attached;
}

/**
 * Updates fog color/density on all AnimeInkOutline materials inside a scene/container
 * so distant silhouettes blend naturally with the current biome/time-of-day sky.
 */
export function syncAnimeOutlineFog(
  root: THREE.Object3D,
  fogColor: THREE.Color,
  fogDensity: number
): void {
  root.traverse((obj) => {
    if (!obj.userData?.isOutline) return;
    const mesh = obj as THREE.Mesh;
    const mat = mesh.material as THREE.ShaderMaterial | undefined;
    if (mat?.uniforms?.uFogColor && mat?.uniforms?.uFogDensity) {
      mat.uniforms.uFogColor.value.copy(fogColor);
      mat.uniforms.uFogDensity.value = fogDensity;
    }
  });
}
