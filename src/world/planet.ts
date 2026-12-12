import * as THREE from 'three';
import { fbm3, mulberry32 } from './noise';

export interface PlanetOptions {
  radius: number;
  color: string;
  seed: number;
  atmosphere?: string;
  bands?: boolean;
  rings?: boolean;
  /** Texture width in pixels (height is half). */
  detail?: number;
  /** Mars-style polar caps and dark regions. */
  mars?: boolean;
  /** Moon-style dark maria and crater rings. */
  craters?: boolean;
  /** Atmosphere shell radius relative to the planet. */
  atmosphereScale?: number;
}

/** Equirectangular texture sampled from 3D noise on the sphere, so there is no seam. */
function planetTexture(o: PlanetOptions): THREE.CanvasTexture {
  const w = o.detail ?? 256, h = w / 2;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const base = new THREE.Color(o.color);
  const dark = base.clone().multiplyScalar(0.55);
  const light = base.clone().lerp(new THREE.Color(o.mars ? '#e8a060' : '#fff4e0'), o.mars ? 0.3 : 0.35);
  const tmp = new THREE.Color();
  const out = { r: 0, g: 0, b: 0 };
  for (let y = 0; y < h; y++) {
    const lat = (y / h) * Math.PI;
    const sy = Math.cos(lat), r = Math.sin(lat);
    for (let x = 0; x < w; x++) {
      const lon = (x / w) * Math.PI * 2;
      const sx = r * Math.cos(lon), sz = r * Math.sin(lon);
      let t: number;
      if (o.bands) {
        const warp = fbm3(sx * 2, sy * 2, sz * 2, o.seed, 4);
        t = 0.5 + 0.5 * Math.sin(sy * 22 + warp * 5) * 0.6 + (warp - 0.5) * 0.5;
      } else {
        t = fbm3(sx * 2.2 + 5, sy * 2.2, sz * 2.2, o.seed, 6);
      }
      tmp.copy(dark).lerp(light, Math.min(1, Math.max(0, (t - 0.25) * 1.6)));
      if (o.mars) {
        const region = fbm3(sx * 1.4, sy * 1.4, sz * 1.4, o.seed + 99, 4);
        if (region < 0.42) tmp.lerp(new THREE.Color('#4a2a1d'), (0.42 - region) * 3);
        const cap = Math.abs(sy) - 0.88 - (fbm3(sx * 6, sy * 6, sz * 6, o.seed + 7, 3) - 0.5) * 0.08;
        if (cap > 0) tmp.lerp(new THREE.Color('#f4efe9'), Math.min(1, cap * 25));
      }
      if (o.craters) {
        const maria = fbm3(sx * 1.6 + 9, sy * 1.6, sz * 1.6, o.seed + 50, 4);
        if (maria < 0.43) tmp.lerp(new THREE.Color('#3c3c3e'), Math.min(1, (0.43 - maria) * 6));
      }
      // Colours are mixed in linear space; the canvas wants sRGB bytes.
      tmp.getRGB(out, THREE.SRGBColorSpace);
      const i = (y * w + x) * 4;
      img.data[i] = out.r * 255; img.data[i + 1] = out.g * 255; img.data[i + 2] = out.b * 255; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  if (o.craters) {
    const rand = mulberry32(o.seed + 3);
    for (let i = 0; i < 260; i++) {
      const x = rand() * w, y = h * 0.08 + rand() * h * 0.84, r = 1 + Math.pow(rand(), 3) * w * 0.03;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(40,40,40,0.18)';
      ctx.fill();
      ctx.lineWidth = Math.max(1, r * 0.25);
      ctx.strokeStyle = 'rgba(235,235,230,0.22)';
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** A glow around the edge of the planet (fresnel rim, additive). */
/** Seen from outside: the back faces of a slightly larger sphere glow around the limb only. */
export function atmosphereShell(radius: number, color: string, strength = 1, scale = 1.1): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } },
    vertexShader: /* glsl */ `
      varying vec3 vNormal; varying vec3 vView;
      void main() {
        vec4 wp = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-wp.xyz);
        gl_Position = projectionMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uStrength;
      varying vec3 vNormal; varying vec3 vView;
      void main() {
        float a = pow(abs(dot(vNormal, vView)), 1.6) * uStrength * 1.8;
        gl_FragColor = vec4(uColor * a, a);
      }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius * scale, 48, 32), mat);
}

function ringTexture(seed: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 4;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(seed);
  for (let x = 0; x < 512; x++) {
    const gap = x > 300 && x < 318; // a Cassini-style gap
    const a = gap ? 0.05 : 0.25 + rand() * 0.6;
    const c = 200 + rand() * 40;
    ctx.fillStyle = `rgba(${c},${c * 0.92},${c * 0.78},${a})`;
    ctx.fillRect(x, 0, 1, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makePlanet(o: PlanetOptions): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(o.radius, 64, 40),
    new THREE.MeshStandardMaterial({ map: planetTexture(o), roughness: 0.95, metalness: 0 }),
  );
  body.name = 'body';
  group.add(body);
  if (o.atmosphere) group.add(atmosphereShell(o.radius, o.atmosphere, 1, o.atmosphereScale));
  if (o.rings) {
    const geo = new THREE.RingGeometry(o.radius * 1.35, o.radius * 2.3, 96, 1);
    // Map u across the ring width so the strip texture becomes concentric bands.
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      uv.setXY(i, (v.length() - o.radius * 1.35) / (o.radius * 0.95), 0.5);
    }
    const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: ringTexture(o.seed), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2 + 0.45;
    group.add(ring);
  }
  return group;
}
