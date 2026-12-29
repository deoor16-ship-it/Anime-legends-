import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = true;
    return true;
  }
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!gl) {
    cachedSoftwareGl = true;
    return true;
  }
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) ?? '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  return cachedSoftwareGl;
}

export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return envTex;
}

export function createBrushedMetalBumpTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y++) {
    const shade = 112 + Math.floor(Math.sin(y * 1.9) * 18 + (Math.random() - 0.5) * 24);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 128, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

export function createSurfaceBumpTextures(maxAnisotropy = 4): {
  woodBump: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  clothBump: THREE.CanvasTexture;
  foliageBump: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
  skinBump: THREE.CanvasTexture;
  dispose: () => void;
} {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));
  const makeBump = (draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, repX = 1, repY = 1) => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    draw(ctx, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    tex.anisotropy = aniso;
    return tex;
  };

  // Organic wood bark & timber grain
  const woodBump = makeBump((ctx, w, h) => {
    ctx.fillStyle = '#7e7e7e';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) {
      for (let y = 0; y < h; y += 4) {
        const wave = Math.sin(x * 0.24 + Math.sin(y * 0.08) * 1.6) * 26 + ((x * 13 + y * 29) % 19) - 9;
        const v = Math.max(40, Math.min(220, Math.round(128 + wave)));
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 4);
      }
    }
  }, 2, 2);

  const makeRng = (seed: number) => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Chiseled granite & stone relief
  const stoneBump = makeBump((ctx, w, h) => {
    const rng = makeRng(0x51a7c3);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 480; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const r = 2 + rng() * 6;
      const lum = Math.round(92 + rng() * 82);
      ctx.fillStyle = `rgba(${lum},${lum},${lum},0.36)`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 2);

  // Soft woven linen/wool cloth weave
  const clothBump = makeBump((ctx, w, h) => {
    ctx.fillStyle = '#787878';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(175,175,175,0.45)' : 'rgba(92,92,92,0.45)';
      ctx.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(165,165,165,0.4)' : 'rgba(96,96,96,0.4)';
      ctx.fillRect(x, 0, 1, h);
    }
  }, 3, 3);

  // Leaf cluster micro-bump for trees & bushes (organic non-repeating scatter)
  const foliageBump = makeBump((ctx, w, h) => {
    const rng = makeRng(0x9e3779);
    ctx.fillStyle = '#7c7c7c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 380; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const v = Math.round(92 + rng() * 110);
      ctx.fillStyle = `rgba(${v},${v},${v},0.4)`;
      ctx.beginPath();
      ctx.ellipse(x, y, 2.5 + rng() * 4.5, 1.8 + rng() * 3, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 2);

  // Smooth water ripple normal-bump
  const waterBump = makeBump((ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const wv =
          Math.sin((x / w) * Math.PI * 6 + Math.cos((y / h) * Math.PI * 4)) * 28 +
          Math.cos((y / h) * Math.PI * 8 - (x / w) * Math.PI * 2) * 18;
        const v = Math.max(40, Math.min(220, Math.round(128 + wv)));
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }, 4, 4);

  // Fine organic skin softness micro-grain
  const skinBump = makeBump((ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      const x = (i * 53) % w;
      const y = (i * 71) % h;
      const v = 120 + (i % 17);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }, 2, 2);

  return {
    woodBump,
    stoneBump,
    clothBump,
    foliageBump,
    waterBump,
    skinBump,
    dispose: () => {
      woodBump.dispose();
      stoneBump.dispose();
      clothBump.dispose();
      foliageBump.dispose();
      waterBump.dispose();
      skinBump.dispose();
    },
  };
}

export function createRunicPedestalAlbedoTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(0.65, '#0f172a');
  grad.addColorStop(1, '#070b14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 128, 82, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(56,189,248,0.5)' : 'rgba(250,204,21,0.45)';
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 84, 128 + Math.sin(a) * 84);
    ctx.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(3, 5, 14, 0.72)');
  grad.addColorStop(0.55, 'rgba(3, 5, 14, 0.28)');
  grad.addColorStop(1, 'rgba(3, 5, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Stylized anime pixel-art water albedo with seamless flowing wave bands, caustic ribbons,
 * and subtle crescent foam highlights (replaces repeating blocky grid dots).
 */
export function createPixelWaterAlbedoTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c6b9c';
  ctx.fillRect(0, 0, size, size);

  // Seamless flowing horizontal anime river currents (periodic over 2π, zero bubble rings)
  for (let y = 0; y < size; y += 2) {
    const v = (y / size) * Math.PI * 2;
    for (let x = 0; x < size; x += 2) {
      const u = (x / size) * Math.PI * 2;
      const flowA = Math.sin(v * 3 + Math.sin(u * 2) * 0.55);
      const flowB = Math.sin(v * 6 - u * 2 + Math.cos(u * 3) * 0.35);
      const tone = flowA * 0.62 + flowB * 0.38;
      if (tone > 0.72) {
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(x, y, 2, 2);
      } else if (tone > 0.28) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x, y, 2, 2);
      } else if (tone > -0.18) {
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(x, y, 2, 2);
      } else if (tone < -0.68) {
        ctx.fillStyle = '#07486d';
        ctx.fillRect(x, y, 2, 2);
      } else {
        ctx.fillStyle = '#0b5e8a';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Crisp anime specular wave glint streaks (horizontal flowing strokes)
  for (let i = 0; i < 24; i++) {
    const sx = (i * 31 + (i % 5) * 7) % size;
    const sy = (i * 19 + (i % 3) * 11) % size;
    const len = 6 + (i % 4) * 5;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(224,242,254,0.72)' : 'rgba(186,230,253,0.44)';
    ctx.fillRect(sx, sy, len, 2);
    if (sx + len > size) {
      ctx.fillRect(0, sy, sx + len - size, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft tapered volumetric god-ray shaft texture for sunlight / moonlight beams crossing trees and ruins.
 */
export function createVolumetricShaftTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  const gradY = ctx.createLinearGradient(0, 0, 0, 192);
  gradY.addColorStop(0, 'rgba(255,255,255,0)');
  gradY.addColorStop(0.22, 'rgba(255,255,255,0.65)');
  gradY.addColorStop(0.65, 'rgba(255,255,255,0.28)');
  gradY.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradY;
  ctx.fillRect(0, 0, 64, 192);

  ctx.globalCompositeOperation = 'destination-in';
  const gradX = ctx.createLinearGradient(0, 0, 64, 0);
  gradX.addColorStop(0, 'rgba(255,255,255,0)');
  gradX.addColorStop(0.32, 'rgba(255,255,255,0.95)');
  gradX.addColorStop(0.5, 'rgba(255,255,255,1)');
  gradX.addColorStop(0.68, 'rgba(255,255,255,0.95)');
  gradX.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradX;
  ctx.fillRect(0, 0, 64, 192);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crisp glowing particle mote texture (pollen, spores, sakura petals, embers, frost motes).
 */
export function createAmbientMoteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.8)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function afterSoftwareDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  registerTimer: (id: number) => void
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (!gl || typeof gl.fenceSync !== 'function') {
    registerTimer(window.setTimeout(cb, 80));
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
    if (state === gl.UNSIGNALED) {
      registerTimer(window.setTimeout(poll, 5));
    } else {
      if (sync) gl.deleteSync(sync);
      registerTimer(window.setTimeout(cb, 80));
    }
  };
  registerTimer(window.setTimeout(poll, 5));
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m.dispose());
    } else if (mat) {
      mat.dispose();
    }
  });
}
