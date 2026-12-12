import type * as THREE from 'three';

export const TETHER_LENGTH = 25;   // m
export const DRIFT_DISTANCE = 35;  // m: beyond this, with no fuel and moving away, you are lost

/** A tether is a rope: it stops you at its length and cancels outward speed, nothing else. Mutates pos and vel. */
export function applyTether(pos: THREE.Vector3, vel: THREE.Vector3, anchor: THREE.Vector3, length: number): void {
  const dx = pos.x - anchor.x, dy = pos.y - anchor.y, dz = pos.z - anchor.z;
  const d = Math.hypot(dx, dy, dz);
  if (d <= length || d === 0) return;
  const nx = dx / d, ny = dy / d, nz = dz / d;
  pos.set(anchor.x + nx * length, anchor.y + ny * length, anchor.z + nz * length);
  const outward = vel.x * nx + vel.y * ny + vel.z * nz;
  if (outward > 0) vel.set(vel.x - outward * nx, vel.y - outward * ny, vel.z - outward * nz);
}

/** Untethered, out of fuel, far from the ship and still moving away: nothing can bring you back. */
export function isAdrift(pos: THREE.Vector3, vel: THREE.Vector3, anchor: THREE.Vector3, fuel: number, tethered: boolean): boolean {
  if (tethered || fuel > 0) return false;
  const dx = pos.x - anchor.x, dy = pos.y - anchor.y, dz = pos.z - anchor.z;
  const d = Math.hypot(dx, dy, dz);
  return d > DRIFT_DISTANCE && dx * vel.x + dy * vel.y + dz * vel.z > 0;
}
