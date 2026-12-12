import * as THREE from 'three';
import { fbm3, mulberry32 } from './noise';
import { buildRocks, buildTerrain } from './terrain';

const SEED = 41;

/** The crater whose floor never sees the Sun (the landing site is near the south pole). */
export const SHADOW_CRATER = { x: 58, z: -72, r: 28, depth: 12 };

interface Crater { x: number; z: number; r: number; depth: number }

const CRATERS: Crater[] = (() => {
  const rand = mulberry32(SEED);
  const list: Crater[] = [SHADOW_CRATER];
  for (let tries = 0; list.length < 140 && tries < 2000; tries++) {
    const a = rand() * Math.PI * 2, d = 25 + Math.pow(rand(), 0.7) * 1500;
    const r = 2 + Math.pow(rand(), 3) * 60;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.hypot(x, z) < r + 25) continue; // keep the landing site clear
    if (Math.hypot(x - SHADOW_CRATER.x, z - SHADOW_CRATER.z) < r + SHADOW_CRATER.r * 1.4) continue;
    list.push({ x, z, r, depth: r * (0.18 + rand() * 0.1) });
  }
  return list;
})();

/** Bowl plus raised rim. */
function craterShape(dist: number, c: Crater): number {
  const t = dist / c.r;
  if (t > 2.2) return 0;
  const bowl = t < 1 ? c.depth * (t * t - 1) : 0;
  const rim = c.depth * 0.3 * Math.exp(-Math.pow((t - 1) / 0.28, 2));
  return bowl + rim;
}

function rawHeight(x: number, z: number): number {
  let h = (fbm3(x / 420, 0.5, z / 420, SEED, 5) - 0.5) * 40;
  h += (fbm3(x / 7, 3.3, z / 7, SEED + 1, 3) - 0.5) * 0.35;
  for (const c of CRATERS) {
    const dx = x - c.x, dz = z - c.z;
    if (Math.abs(dx) > c.r * 2.2 || Math.abs(dz) > c.r * 2.2) continue;
    h += craterShape(Math.hypot(dx, dz), c);
  }
  return h;
}

const H0 = rawHeight(0, 0);

/** Ground height in metres. The landing site at (0, 0) is flattened to 0. */
export function heightAt(x: number, z: number): number {
  const k = THREE.MathUtils.smoothstep(Math.hypot(x, z), 12, 50);
  return (rawHeight(x, z) - H0) * (0.1 + 0.9 * k);
}

/** On the floor of the permanently shadowed crater. */
export function inShadowCrater(x: number, z: number): boolean {
  return Math.hypot(x - SHADOW_CRATER.x, z - SHADOW_CRATER.z) < SHADOW_CRATER.r * 0.8;
}

const grey = new THREE.Color('#8b8a86'), light = new THREE.Color('#b3b1ab'), dark = new THREE.Color('#4a4946'), black = new THREE.Color('#141414');

export function createMoonTerrain(size: number, segments: number): THREE.Mesh {
  return buildTerrain(size, segments, heightAt, (x, z, slope, c) => {
    const n = fbm3(x / 18, 1.1, z / 18, SEED + 7, 4);
    c.copy(grey).lerp(light, THREE.MathUtils.clamp((n - 0.5) * 3, 0, 1));
    c.lerp(dark, THREE.MathUtils.clamp(slope * 3 + (0.45 - n), 0, 0.7));
    const d = Math.hypot(x - SHADOW_CRATER.x, z - SHADOW_CRATER.z) / SHADOW_CRATER.r;
    if (d < 1.05) c.lerp(black, THREE.MathUtils.smoothstep(1.05 - d, 0, 0.35) * 0.9);
  }, 1);
}

export function createMoonRocks(count: number, radius: number, seed: number, clear: { x: number; z: number; r: number }[] = []): THREE.InstancedMesh {
  return buildRocks(count, radius, seed, heightAt, '#6f6e6a', clear);
}
