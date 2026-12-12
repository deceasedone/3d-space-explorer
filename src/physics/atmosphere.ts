import type { WorldData } from '../data/worlds';

/** Air density (kg/m³) at an altitude, using a simple exponential atmosphere. */
export function density(w: WorldData, altitude: number): number {
  if (w.surfaceDensity === 0 || w.scaleHeight === 0) return 0;
  return w.surfaceDensity * Math.exp(-Math.max(0, altitude) / w.scaleHeight);
}
