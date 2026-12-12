export type WorldId =
  | 'mercury' | 'venus' | 'earth' | 'moon' | 'mars' | 'jupiter'
  | 'saturn' | 'titan' | 'europa' | 'uranus' | 'neptune';

export interface OrbitDisplay {
  /** Orbit radius in scene units (squashed, not to scale). */
  radius: number;
  /** Sphere radius in scene units (squashed, not to scale). */
  size: number;
  color: string;
  /** Seconds for one orbit in the ship view. */
  period: number;
  /** Moons orbit their planet instead of the Sun. */
  parent?: WorldId;
  rings?: boolean;
  bands?: boolean;
}

export interface WorldData {
  id: WorldId;
  name: string;
  /** Surface gravity, m/s². Gas giants: at the 1-bar level. */
  gravity: number;
  /** Air density at the surface (or 1-bar level), kg/m³. 0 = no real atmosphere. */
  surfaceDensity: number;
  /** Atmospheric scale height, m. 0 = no atmosphere. */
  scaleHeight: number;
  /** Surface pressure in bar. 0 = practically none; null = no surface. */
  surfacePressureBar: number | null;
  meanTempC: number | null;
  atmosphere: string;
  hasSurface: boolean;
  playable: boolean;
  /** 1 (gentle) to 5 (instantly lethal), shown on the briefing card. */
  danger: number;
  tagline: string;
  orbit: OrbitDisplay;
}

// Mars values are checked (NSSDC Mars fact sheet, see docs/fates.md).
// Other worlds are display data for the ship view; they get checked when their phase is built.
export const WORLDS: Record<WorldId, WorldData> = {
  mercury: {
    id: 'mercury', name: 'Mercury', gravity: 3.7, surfaceDensity: 0, scaleHeight: 0, surfacePressureBar: 0,
    meanTempC: 167, atmosphere: 'Almost none', hasSurface: true, playable: false, danger: 5,
    tagline: 'Scorching days, freezing nights, no air at all.',
    orbit: { radius: 6, size: 0.35, color: '#9a8f86', period: 24 },
  },
  venus: {
    id: 'venus', name: 'Venus', gravity: 8.87, surfaceDensity: 65, scaleHeight: 15900, surfacePressureBar: 92,
    meanTempC: 464, atmosphere: '96% carbon dioxide', hasSurface: true, playable: false, danger: 5,
    tagline: 'Hot enough to melt lead, under air as heavy as the deep sea.',
    orbit: { radius: 8.5, size: 0.55, color: '#e6c27a', period: 40 },
  },
  earth: {
    id: 'earth', name: 'Earth', gravity: 9.81, surfaceDensity: 1.225, scaleHeight: 8500, surfacePressureBar: 1.014,
    meanTempC: 15, atmosphere: '78% nitrogen, 21% oxygen', hasSurface: true, playable: false, danger: 1,
    tagline: 'Home.',
    orbit: { radius: 11, size: 0.58, color: '#4f86d9', period: 60 },
  },
  moon: {
    id: 'moon', name: 'The Moon', gravity: 1.62, surfaceDensity: 0, scaleHeight: 0, surfacePressureBar: 0,
    meanTempC: null, atmosphere: 'Almost none', hasSurface: true, playable: true, danger: 3,
    tagline: 'Where humans have actually walked. No air, so no wind, no sound and no parachutes.',
    orbit: { radius: 1.25, size: 0.16, color: '#bdbab4', period: 8, parent: 'earth' },
  },
  mars: {
    id: 'mars', name: 'Mars', gravity: 3.71, surfaceDensity: 0.02, scaleHeight: 11100, surfacePressureBar: 0.006,
    meanTempC: -59, atmosphere: '95% carbon dioxide', hasSurface: true, playable: true, danger: 4,
    tagline: 'Looks like a desert on Earth. It is not.',
    orbit: { radius: 14, size: 0.45, color: '#c1440e', period: 90 },
  },
  jupiter: {
    id: 'jupiter', name: 'Jupiter', gravity: 24.79, surfaceDensity: 0.16, scaleHeight: 27000, surfacePressureBar: null,
    meanTempC: -108, atmosphere: '90% hydrogen, 10% helium', hasSurface: false, playable: false, danger: 5,
    tagline: 'No ground. Just deeper and deeper sky.',
    orbit: { radius: 20, size: 1.6, color: '#c9a27a', period: 150, bands: true },
  },
  europa: {
    id: 'europa', name: 'Europa', gravity: 1.31, surfaceDensity: 0, scaleHeight: 0, surfacePressureBar: 0,
    meanTempC: -160, atmosphere: 'Almost none', hasSurface: true, playable: false, danger: 5,
    tagline: 'An ocean under the ice, and radiation on top.',
    orbit: { radius: 2.5, size: 0.18, color: '#d9cdb8', period: 10, parent: 'jupiter' },
  },
  saturn: {
    id: 'saturn', name: 'Saturn', gravity: 10.44, surfaceDensity: 0.19, scaleHeight: 59500, surfacePressureBar: null,
    meanTempC: -139, atmosphere: '96% hydrogen, 3% helium', hasSurface: false, playable: false, danger: 5,
    tagline: 'Rings of ice, and nowhere to land.',
    orbit: { radius: 27, size: 1.35, color: '#e3cf9c', period: 210, rings: true, bands: true },
  },
  titan: {
    id: 'titan', name: 'Titan', gravity: 1.35, surfaceDensity: 5.4, scaleHeight: 21000, surfacePressureBar: 1.5,
    meanTempC: -179, atmosphere: 'About 95% nitrogen, some methane', hasSurface: true, playable: false, danger: 3,
    tagline: 'Thick air, low gravity, lakes of methane.',
    orbit: { radius: 2.6, size: 0.24, color: '#d99a3c', period: 12, parent: 'saturn' },
  },
  uranus: {
    id: 'uranus', name: 'Uranus', gravity: 8.87, surfaceDensity: 0.42, scaleHeight: 27700, surfacePressureBar: null,
    meanTempC: -197, atmosphere: 'Hydrogen, helium, methane', hasSurface: false, playable: false, danger: 5,
    tagline: 'Tipped on its side, and the coldest air of any planet.',
    orbit: { radius: 33, size: 1.0, color: '#9fd8de', period: 280 },
  },
  neptune: {
    id: 'neptune', name: 'Neptune', gravity: 11.15, surfaceDensity: 0.45, scaleHeight: 19700, surfacePressureBar: null,
    meanTempC: -201, atmosphere: 'Hydrogen, helium, methane', hasSurface: false, playable: false, danger: 5,
    tagline: 'The fastest winds in the solar system.',
    orbit: { radius: 38, size: 1.0, color: '#3f63d6', period: 340 },
  },
};
