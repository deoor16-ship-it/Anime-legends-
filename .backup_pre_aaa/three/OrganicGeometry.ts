import * as THREE from 'three';

function ensureValidNormals(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  if (pos && norm) {
    for (let i = 0; i < norm.count; i++) {
      const nx = norm.getX(i);
      const ny = norm.getY(i);
      const nz = norm.getZ(i);
      const len = Math.hypot(nx, ny, nz);
      if (!Number.isFinite(len) || len < 1e-4) {
        const px = pos.getX(i);
        const py = pos.getY(i);
        const pz = pos.getZ(i);
        const plen = Math.hypot(px, py, pz);
        if (plen > 1e-4) {
          norm.setXYZ(i, px / plen, py / plen, pz / plen);
        } else {
          norm.setXYZ(i, 0, 1, 0);
        }
      }
    }
    norm.needsUpdate = true;
  }
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Creates a smooth organic lathed silhouette with optional elliptical squash (e.g., wider chest/forearm)
 * and subtle longitudinal muscle contour so limbs and torsos never look like faceted cylinders or boxes.
 */
export function createOrganicLatheGeometry(
  profile: Array<[number, number]>,
  radialSegs = 16,
  opts?: {
    scaleX?: number;
    scaleZ?: number;
    taperFrontZ?: number;
    pinchBackZ?: number;
  }
): THREE.BufferGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y));
  const geo = new THREE.LatheGeometry(pts, radialSegs);

  const sx = opts?.scaleX ?? 1;
  const sz = opts?.scaleZ ?? 1;
  const frontZ = opts?.taperFrontZ ?? 0;
  const backZ = opts?.pinchBackZ ?? 0;

  if (sx !== 1 || sz !== 1 || frontZ !== 0 || backZ !== 0) {
    const pos = geo.attributes.position;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    const spanY = Math.max(0.001, maxY - minY);
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) * sx;
      const y = pos.getY(i);
      let z = pos.getZ(i) * sz;
      const ny = (y - minY) / spanY;
      // Add pectoral/chest forward fullness around upper torso and slight dorsal S-curve
      if (frontZ !== 0 && z > 0) {
        z += frontZ * Math.sin(Math.pow(ny, 0.85) * Math.PI);
      }
      if (backZ !== 0 && z < 0) {
        z -= backZ * Math.sin(ny * Math.PI);
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
  }

  return ensureValidNormals(geo);
}

/**
 * Builds a seamless anatomical humanoid torso from waist (y = 0) up to clavicle/neck base (y = 1),
 * with broad chest/lats, sculpted waist taper, rounded shoulder junctions, and natural depth.
 */
export function createAnatomicalTorsoGeometry(
  waistW = 0.32,
  chestW = 0.44,
  depth = 0.25,
  height = 0.48,
  radialSegs = 20
): THREE.BufferGeometry {
  const rWaist = waistW * 0.5;
  const rChest = chestW * 0.5;
  const profile: Array<[number, number]> = [
    [0.001, 0.0],
    [rWaist * 0.94, height * 0.03],
    [rWaist, height * 0.18],
    [rWaist * 1.08, height * 0.38],
    [rChest * 0.92, height * 0.62],
    [rChest, height * 0.78],
    [rChest * 0.88, height * 0.91],
    [rChest * 0.42, height * 0.98],
    [0.001, height],
  ];
  const zRatio = depth / Math.max(0.01, chestW);
  return createOrganicLatheGeometry(profile, radialSegs, {
    scaleX: 1,
    scaleZ: zRatio,
    taperFrontZ: depth * 0.09,
    pinchBackZ: depth * 0.04,
  });
}

/**
 * Builds a sculpted organic anime/humanoid head with rounded cranium, subtle brow ridge,
 * cheekbone contour, and tapered jawline/chin (eliminating square box jawlines).
 */
export function createOrganicHeadGeometry(
  radius = 0.24,
  jawTaper = 0.72,
  chinForward = 0.04,
  widthSegs = 20,
  heightSegs = 16
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, widthSegs, heightSegs);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / Math.max(0.001, radius); // -1 (chin) .. +1 (crown)
    // Lower half narrows cleanly into an anime jawline and pointed-yet-rounded chin
    if (ny < 0.08) {
      const t = Math.min(1, (0.08 - ny) / 1.08);
      const ease = t * t * (3 - 2 * t);
      x *= 1 - (1 - jawTaper) * ease;
      if (z > 0) {
        z *= 1 - 0.14 * ease;
        z += chinForward * radius * Math.sin(ease * Math.PI * 0.85);
      } else {
        // Taper nape of neck inward
        z *= 1 - 0.25 * ease;
      }
      y -= radius * 0.12 * ease;
    } else {
      // Subtle cranium fullness at temples and slight crown dome lift
      x *= 0.98 + Math.sin(ny * Math.PI * 0.6) * 0.03;
      y *= 1.04;
    }

    // Gentle cheekbone & brow modeling on front hemisphere
    if (z > 0) {
      const frontWeight = z / Math.max(0.001, radius);
      if (ny > -0.18 && ny < 0.15) {
        const eyeDist = Math.abs(x / Math.max(0.001, radius));
        if (eyeDist > 0.16 && eyeDist < 0.56) {
          // Slight eye-socket recess so 3D eyes nestle cleanly
          z -= radius * 0.045 * frontWeight;
        } else if (eyeDist >= 0.56) {
          // Subtle cheekbone plane
          z += radius * 0.035 * frontWeight;
        }
      }
      if (ny >= 0.15 && ny < 0.36) {
        // Gentle brow ridge
        z += radius * 0.032 * frontWeight;
      }
    }

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  return ensureValidNormals(geo);
}

/**
 * Builds a sleek curved multi-segment hair lock along a 3D Catmull-Rom arc,
 * tapering from thick rooted crown strand down to a razor-soft anime tip.
 */
export function createCurvedHairStrandGeometry(
  length = 0.28,
  width = 0.048,
  thickness = 0.026,
  curlOutZ = 0.04,
  segments = 8
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ringPts = 6; // hexagonal sleek diamond cross-section (spine ridge + soft bevels)
  for (let s = 0; s <= segments; s++) {
    const t = s / segments;
    const y = -t * length;
    const zCurve = Math.sin(t * Math.PI * 0.85) * curlOutZ + t * t * curlOutZ * 0.35;
    // Root swells softly then tapers smoothly to a fine hair tip
    const taper = Math.sin(Math.min(1, t * 1.15 + 0.15) * Math.PI * 0.5) * Math.pow(1 - t * 0.94, 0.82);
    const hw = Math.max(0.0012, width * 0.5 * taper);
    const ht = Math.max(0.001, thickness * 0.5 * taper);

    for (let r = 0; r < ringPts; r++) {
      const a = (r / ringPts) * Math.PI * 2;
      const rx = Math.cos(a) * hw;
      const rz = Math.sin(a) * ht;
      positions.push(rx, y, zCurve + rz);
      uvs.push(r / ringPts, t);
    }
  }

  for (let s = 0; s < segments; s++) {
    const rowA = s * ringPts;
    const rowB = (s + 1) * ringPts;
    for (let r = 0; r < ringPts; r++) {
      const rn = (r + 1) % ringPts;
      indices.push(rowA + r, rowB + r, rowB + rn);
      indices.push(rowA + r, rowB + rn, rowA + rn);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return ensureValidNormals(geo);
}

/**
 * Builds a draped fabric ribbon/cape/coattail with vertical sinusoidal folds,
 * natural outward flare, and double-sided thickness-friendly normals.
 */
export function createDrapedClothGeometry(
  topWidth = 0.34,
  bottomWidth = 0.5,
  length = 0.52,
  foldAmp = 0.025,
  foldCount = 3,
  flareBack = 0.1,
  cols = 14,
  rows = 10
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const y = -v * length;
    const w = THREE.MathUtils.lerp(topWidth, bottomWidth, Math.pow(v, 0.85));
    const backCurve = Math.sin(v * Math.PI * 0.5) * flareBack + v * v * flareBack * 0.45;
    const foldWeight = Math.sin(v * Math.PI * 0.85);

    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const nx = u - 0.5;
      const x = nx * w;
      const ripple = Math.sin(u * Math.PI * foldCount * 2) * foldAmp * foldWeight;
      const wrapArc = -Math.cos(nx * Math.PI * 0.65) * 0.02 + 0.02;
      const z = -backCurve + ripple + wrapArc;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = cols + 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * stride + c;
      const b = a + 1;
      const d = (r + 1) * stride + c;
      const e = d + 1;
      indices.push(a, d, e);
      indices.push(a, e, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return ensureValidNormals(geo);
}

/**
 * Builds a contoured 3D armored boot (curved sole, heel counter, instep arch, rounded toe box)
 * anchored at the ankle origin (y = 0 at ankle center).
 */
export function createSculptedBootGeometry(
  width = 0.145,
  height = 0.088,
  length = 0.23
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Side profile in XY, extruded along width then rotated to face +Z
  shape.moveTo(-length * 0.34, -height * 0.92);
  shape.lineTo(length * 0.66, -height * 0.92); // flat grounded sole
  shape.quadraticCurveTo(length * 0.76, -height * 0.72, length * 0.68, -height * 0.36); // upturned toe
  shape.quadraticCurveTo(length * 0.4, -height * 0.08, length * 0.14, 0.02); // instep slope
  shape.lineTo(-length * 0.26, 0.04); // ankle collar
  shape.quadraticCurveTo(-length * 0.38, -height * 0.42, -length * 0.34, -height * 0.92);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width * 0.74,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: width * 0.16,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -width * 0.37);
  // Rotate so side profile length runs along +Z forward
  geo.rotateY(-Math.PI * 0.5);
  return ensureValidNormals(geo);
}

/**
 * Builds a sculpted 3D boulder using multi-octave harmonic displacement on a subdivided icosahedron
 * with grounded base flattening so rocks sit solidly in terrain without jagged dodecahedron facets.
 */
export function createSculptedRockGeometry(seed: number, radius = 0.5, detail = 2): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const s1 = seed * 0.73 + 1.3;
  const s2 = seed * 1.37 + 2.9;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1;
    const nx = vx / len;
    const ny = vy / len;
    const nz = vz / len;

    const n1 = Math.sin(nx * 3.1 + s1) * Math.cos(ny * 2.7 - s2) * Math.sin(nz * 3.4 + s1 * 0.5);
    const n2 = Math.cos(nx * 5.8 - s2) * Math.sin(nz * 6.2 + s1) * 0.45;
    const disp = 1 + n1 * 0.22 + n2 * 0.1;

    let rx = vx * disp;
    let ry = vy * disp;
    let rz = vz * disp;

    // Ground the bottom gently so boulders settle naturally into soil
    if (ny < -0.35) {
      ry *= 0.72;
    }
    pos.setXYZ(i, rx, ry, rz);
  }
  pos.needsUpdate = true;
  return ensureValidNormals(geo);
}

/**
 * Builds a soft undulating organic slime dome with natural basal flare.
 */
export function createOrganicSlimeGeometry(radius = 0.48, height = 0.72): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 22, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const ny = y / Math.max(0.001, radius); // -1..+1
    if (ny < 0) {
      // Softly flatten base into a gelatinous puddle skirt
      const skirt = 1 + Math.abs(ny) * 0.28;
      x *= skirt;
      z *= skirt;
      y *= 0.28;
    } else {
      const lobe = 1 + Math.sin(Math.atan2(z, x) * 3) * 0.045 * (1 - ny);
      x *= lobe * (1 - ny * 0.16);
      z *= lobe * (1 - ny * 0.16);
      y *= height / Math.max(0.01, radius);
    }
    // Shift base cleanly to y = 0
    pos.setXYZ(i, x, y + radius * 0.28, z);
  }
  pos.needsUpdate = true;
  return ensureValidNormals(geo);
}

/**
 * Builds a sculpted 3D gabled roof with overhanging eaves, pitched rafters, and ridge bevels.
 */
export function createOverhangingRoofGeometry(
  width: number,
  height: number,
  depth: number,
  eaveDrop = 0.08
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw - 0.08, -eaveDrop);
  shape.lineTo(-hw + 0.06, -eaveDrop + 0.07);
  shape.lineTo(0, height);
  shape.lineTo(hw - 0.06, -eaveDrop + 0.07);
  shape.lineTo(hw + 0.08, -eaveDrop);
  shape.lineTo(0, height + 0.11);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    uv.setXY(i, px / Math.max(0.01, width) + 0.5, py / Math.max(0.01, height) * 0.55 + (pz / Math.max(0.01, depth) + 0.5) * 0.45);
  }
  uv.needsUpdate = true;
  return ensureValidNormals(geo);
}

/**
 * Builds a curved organic tree trunk with buttress root flare and subtle organic sway bend.
 */
export function createOrganicTrunkGeometry(
  baseRadius = 0.24,
  topRadius = 0.11,
  height = 1.65,
  bendX = 0.08,
  bendZ = 0.05
): THREE.BufferGeometry {
  const radialSegs = 12;
  const heightSegs = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let h = 0; h <= heightSegs; h++) {
    const t = h / heightSegs;
    const y = t * height;
    const rootFlare = t < 0.22 ? 1 + Math.pow(1 - t / 0.22, 1.8) * 0.52 : 1;
    const rBase = THREE.MathUtils.lerp(baseRadius, topRadius, Math.pow(t, 0.8)) * rootFlare;
    const cx = Math.sin(t * Math.PI * 0.85) * bendX;
    const cz = Math.sin(t * Math.PI * 1.1) * bendZ;

    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const a = u * Math.PI * 2;
      const rootFlute = t < 0.28 ? 1 + Math.cos(a * 5) * 0.16 * (1 - t / 0.28) : 1 + Math.sin(a * 3 + t * 4) * 0.04;
      const r = rBase * rootFlute;
      positions.push(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r);
      uvs.push(u * 2, t * 3);
    }
  }

  const stride = radialSegs + 1;
  for (let h = 0; h < heightSegs; h++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = h * stride + s;
      const b = a + 1;
      const d = (h + 1) * stride + s;
      const e = d + 1;
      indices.push(a, b, e);
      indices.push(a, e, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return ensureValidNormals(geo);
}

/**
 * Builds an organic undulating foliage crown cluster (softly ruffled icosahedron).
 */
export function createFoliageCanopyClusterGeometry(seed = 1, radius = 0.72): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1;
    const nx = vx / len;
    const ny = vy / len;
    const nz = vz / len;
    const ruff = 1 + Math.sin(nx * 4.5 + seed) * Math.cos(nz * 4.2 - seed * 0.7) * 0.14 + Math.cos(ny * 5.0 + seed) * 0.07;
    pos.setXYZ(i, vx * ruff, vy * (ny < 0 ? 0.72 : 0.88) * ruff, vz * ruff);
  }
  pos.needsUpdate = true;
  return ensureValidNormals(geo);
}
