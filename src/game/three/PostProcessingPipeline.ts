import * as THREE from 'three';
import {
  BloomEffect,
  ChromaticAberrationEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  SMAAEffect,
  SMAAPreset,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { GraphicsQualityProfile } from './PerformanceLodSystem';

/**
 * Hardware-accelerated post-processing pipeline built on open-source libraries:
 * - pmndrs/postprocessing (Zlib): Bloom, ACES ToneMapping, Vignette, ChromaticAberration & SMAA
 * - N8python/n8ao (CC0-1.0): optional SSAO on high preset when WebGL2 float buffers are supported
 *
 * Includes strict capability checks, framebuffer error guards, and automatic fallback to direct
 * renderer.render() so driver quirks or VRAM pressure never leave a green/blank screen.
 */
export class PostProcessingPipeline {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private n8aoPass: N8AOPostPass | null = null;
  private bloomEffect: BloomEffect | null = null;
  private chromaticEffect: ChromaticAberrationEffect | null = null;
  private vignetteEffect: VignetteEffect | null = null;
  private currentSignature = '';
  private chromaticOffset = new THREE.Vector2(0, 0);
  private width = 1280;
  private height = 720;
  private lastProfile: GraphicsQualityProfile | null = null;
  private fallbackDirect = false;
  private errorStreak = 0;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
  }

  private canUseHalfFloatTarget(): boolean {
    try {
      const gl = this.renderer.getContext();
      if (!gl || gl.isContextLost()) return false;
      const isWebGL2 = this.renderer.capabilities.isWebGL2;
      if (!isWebGL2) return false;
      return Boolean(
        this.renderer.extensions.has('EXT_color_buffer_float') ||
          this.renderer.extensions.has('EXT_color_buffer_half_float')
      );
    } catch {
      return false;
    }
  }

  public configure(profile: GraphicsQualityProfile, width: number, height: number): void {
    this.lastProfile = profile;
    this.width = Math.max(320, width);
    this.height = Math.max(240, height);
    const sig = `${profile.postProcessingEnabled}|${profile.n8aoEnabled}|${profile.bloomEnabled}|${profile.smaaEnabled}|${profile.vignetteEnabled}|${this.fallbackDirect}`;
    if (sig === this.currentSignature) {
      this.resize(this.width, this.height);
      return;
    }

    this.disposeComposer();
    this.currentSignature = sig;

    if (!profile.postProcessingEnabled || this.fallbackDirect) {
      return;
    }

    const gl = this.renderer.getContext();
    if (!gl || gl.isContextLost()) {
      return;
    }

    try {
      const useHalfFloat = this.canUseHalfFloatTarget();
      const composer = new EffectComposer(this.renderer, {
        frameBufferType: useHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
        multisampling: 0,
      });
      composer.addPass(new RenderPass(this.scene, this.camera));

      if (profile.n8aoEnabled && useHalfFloat) {
        try {
          const ao = new N8AOPostPass(this.scene, this.camera, this.width, this.height);
          ao.configuration.aoRadius = 1.65;
          ao.configuration.distanceFalloff = 1.0;
          ao.configuration.intensity = 1.6;
          ao.configuration.halfRes = false;
          ao.configuration.color = new THREE.Color(0x0b1224);
          ao.setQualityMode('Medium');
          composer.addPass(ao);
          this.n8aoPass = ao;
        } catch {
          this.n8aoPass = null;
        }
      }

      const effects = [];
      if (profile.bloomEnabled) {
        const bloom = new BloomEffect({
          mipmapBlur: useHalfFloat,
          luminanceThreshold: 0.92,
          luminanceSmoothing: 0.25,
          intensity: 0.38,
          radius: 0.56,
        });
        this.bloomEffect = bloom;
        effects.push(bloom);
      }

      if (profile.vignetteEnabled) {
        const vignette = new VignetteEffect({
          offset: 0.28,
          darkness: 0.3,
        });
        this.vignetteEffect = vignette;
        effects.push(vignette);
      }

      const chromatic = new ChromaticAberrationEffect({
        offset: this.chromaticOffset,
        radialModulation: true,
        modulationOffset: 0.25,
      });
      this.chromaticEffect = chromatic;
      effects.push(chromatic);

      effects.push(new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }));

      if (effects.length > 0) {
        composer.addPass(new EffectPass(this.camera, ...effects));
      }

      if (profile.smaaEnabled) {
        composer.addPass(new EffectPass(this.camera, new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
      }

      composer.setSize(this.width, this.height);
      const fbStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      if (fbStatus !== gl.FRAMEBUFFER_COMPLETE && fbStatus !== 0) {
        composer.dispose();
        this.renderer.setRenderTarget(null);
        this.fallbackDirect = true;
        return;
      }

      this.composer = composer;
      this.errorStreak = 0;
    } catch {
      this.disposeComposer();
      this.renderer.setRenderTarget(null);
      this.fallbackDirect = true;
    }
  }

  public reset(): void {
    this.fallbackDirect = false;
    this.errorStreak = 0;
    this.currentSignature = '';
    this.disposeComposer();
    if (this.lastProfile) {
      this.configure(this.lastProfile, this.width, this.height);
    }
  }

  public setCombatChromaticPulse(amount: number): void {
    if (!this.chromaticEffect) return;
    const clamped = Math.max(0, Math.min(0.008, amount));
    this.chromaticOffset.set(clamped, clamped * 0.55);
  }

  public setBloomIntensity(intensity: number): void {
    if (this.bloomEffect) {
      this.bloomEffect.intensity = intensity;
    }
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(320, width);
    this.height = Math.max(240, height);
    if (this.composer) {
      try {
        this.composer.setSize(this.width, this.height);
        if (this.n8aoPass) {
          this.n8aoPass.setSize(this.width, this.height);
        }
      } catch {
        this.tripFallback();
      }
    }
  }

  public render(deltaSec: number): void {
    const gl = this.renderer.getContext();
    if (!gl || gl.isContextLost()) {
      return;
    }

    if (this.composer && !this.fallbackDirect) {
      try {
        this.composer.render(deltaSec);
        const err = gl.getError();
        if (err === gl.INVALID_FRAMEBUFFER_OPERATION || err === gl.OUT_OF_MEMORY) {
          this.errorStreak++;
          if (this.errorStreak >= 2) {
            this.tripFallback();
            this.renderer.setRenderTarget(null);
            this.renderer.render(this.scene, this.camera);
          }
          return;
        }
        this.errorStreak = 0;
        return;
      } catch {
        this.tripFallback();
      }
    }

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
  }

  private tripFallback(): void {
    this.fallbackDirect = true;
    this.currentSignature = '';
    this.disposeComposer();
    try {
      this.renderer.setRenderTarget(null);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch {
      // Ignore context errors during fallback reset
    }
  }

  private disposeComposer(): void {
    if (this.composer) {
      try {
        this.composer.dispose();
      } catch {
        // Ignore dispose errors if context already lost
      }
      this.composer = null;
    }
    this.n8aoPass = null;
    this.bloomEffect = null;
    this.chromaticEffect = null;
    this.vignetteEffect = null;
  }

  public dispose(): void {
    this.disposeComposer();
  }
}
