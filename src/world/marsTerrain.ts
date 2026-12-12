import * as THREE from 'three';
import { fbm3 } from './noise';
import { buildRocks, buildTerrain } from './terrain';

const SEED = 21;

function rawHeight(x: number, z: number): number {
  const hills = (fbm3(x / 1400, 0.3, z / 1400, SEED, 5) - 0.5) * 220;
  const dunes = (fbm3(x / 90, 1.7, z / 90, SEED + 1, 4) - 0.5) * 9;
  const bumps = (fbm3(x / 9, 4.1, z / 9, SEED + 2, 3) - 0.5) * 0.7;
  return hills + dunes + bumps;
}

const H0 = rawHeight(0, 0);

/** Ground height in metres. The landing site at (0, 0) is flattened to 0. */
export function heightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const k = THREE.MathUtils.smoothstep(r, 18, 90);
  return (rawHeight(x, z) - H0) * (0.15 + 0.85 * k);
}

const rust = new THREE.Color('#9c4a26'), dark = new THREE.Color('#4f2716'), dust = new THREE.Color('#c27a46');

/** A square of Mars terrain centred on the origin, with rust-coloured vertex shading. */
export function createTerrain(size: number, segments: number): THREE.Mesh {
  return buildTerrain(size, segments, heightAt, (x, z, slope, c) => {
    const n = fbm3(x / 25, 2.2, z / 25, SEED + 5, 4);
    c.copy(rust).lerp(dust, THREE.MathUtils.clamp((n - 0.45) * 2.5, 0, 1));
    c.lerp(dark, THREE.MathUtils.clamp(slope * 4 + (0.42 - n) * 1.5, 0, 0.85));
  });
}

export function createRocks(count: number, radius: number, seed: number, clear: { x: number; z: number; r: number }[] = []): THREE.InstancedMesh {
  return buildRocks(count, radius, seed, heightAt, '#6a3520', clear);
}
