/**
 * Entry corridor: a game version of the real thing. The player steers the flight-path angle.
 * Too steep → heat load (and g) climbs too fast → burn-up. Too shallow → skip off into space.
 */
export interface EntryParams {
  corridor: [number, number]; // degrees, [steep edge, shallow edge]
  duration: number;           // seconds of play
  heatShield: boolean;
}

export const MARS_ENTRY: EntryParams = { corridor: [-17, -12], duration: 22, heatShield: true };

export interface EntryState {
  t: number;
  angle: number; // degrees below horizontal (negative)
  heat: number;  // heat-shield load, 1 = destroyed
  skip: number;  // 1 = bounced off
  g: number;     // braking force shown on the HUD
}

export type EntryOutcome = 'ongoing' | 'burnup' | 'skip' | 'survived';

const PITCH_RATE = 6;           // deg/s
const CENTRE_HEAT_TOTAL = 0.6;  // heat after holding the corridor centre the whole way
const HEAT_EXPONENT = 2.5;
const NO_SHIELD_RATE = 0.3;     // per second
const SKIP_RATE = 0.25;         // per second when ≥4° too shallow
const SKIP_RECOVERY = 0.1;      // per second back inside the corridor
const SUB_DT = 1 / 60;

const centreOf = (p: EntryParams) => -(p.corridor[0] + p.corridor[1]) / 2;

export function newEntryState(p: EntryParams = MARS_ENTRY): EntryState {
  return { t: 0, angle: -centreOf(p), heat: 0, skip: 0, g: 0 };
}

/** Heating peaks mid-entry; the profile averages 1 over the duration. */
function profile(t: number, p: EntryParams): number {
  return (Math.PI / 2) * Math.sin(Math.PI * Math.min(Math.max(t / p.duration, 0), 1));
}

export function stepEntry(s: EntryState, pitch: -1 | 0 | 1, drift: number, dt: number, p: EntryParams): EntryState {
  const next = { ...s };
  const total = Math.min(Math.max(dt, 0), 1);
  const steps = Math.max(1, Math.ceil(total / SUB_DT));
  const h = total / steps;
  const centre = centreOf(p);
  for (let k = 0; k < steps; k++) {
    next.angle = Math.min(0, Math.max(-35, next.angle + (pitch * PITCH_RATE + drift) * h));
    const steepness = Math.max(0, -next.angle) / centre;
    const shape = profile(next.t + h / 2, p);
    next.heat += p.heatShield
      ? (CENTRE_HEAT_TOTAL / p.duration) * Math.pow(steepness, HEAT_EXPONENT) * shape * h
      : NO_SHIELD_RATE * h;
    const tooShallow = next.angle - p.corridor[1];
    next.skip = tooShallow > 0
      ? next.skip + SKIP_RATE * Math.min(tooShallow / 4, 1) * h
      : Math.max(0, next.skip - SKIP_RECOVERY * h);
    next.g = 10 * Math.pow(steepness, 1.5) * shape;
    next.t += h;
  }
  return next;
}

export function entryOutcome(s: EntryState, p: EntryParams): EntryOutcome {
  if (s.heat >= 1) return 'burnup';
  if (s.skip >= 1) return 'skip';
  if (s.t >= p.duration) return 'survived';
  return 'ongoing';
}
