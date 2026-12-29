declare module 'n8ao' {
  import type * as THREE from 'three';
  import type { Pass } from 'postprocessing';

  export interface N8AOConfiguration {
    aoRadius: number;
    distanceFalloff: number;
    intensity: number;
    halfRes: boolean;
    color: THREE.Color;
    aoSamples?: number;
    denoiseSamples?: number;
    denoiseRadius?: number;
    screenSpaceRadius?: boolean;
  }

  export class N8AOPostPass extends Pass {
    public configuration: N8AOConfiguration;
    constructor(
      scene: THREE.Scene,
      camera: THREE.Camera,
      width?: number,
      height?: number
    );
    public setQualityMode(
      mode: 'Performance' | 'Low' | 'Medium' | 'High' | 'Ultra'
    ): void;
    public setSize(width: number, height: number): void;
  }
}
