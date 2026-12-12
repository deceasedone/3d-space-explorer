import type { WorldData } from '../data/worlds';
import { density } from './atmosphere';

export interface DescentConfig {
  mass: number;        // kg
  bodyCdA: number;     // m², drag area of the capsule
  chuteCdA: number;    // m², extra drag area with the parachute open
  maxThrust: number;   // N
  fuelSeconds: number; // seconds of full thrust
}

/** A crewed lander: 1500 kg, heat-shield capsule, a 21.5 m parachute, rockets at 3× Mars weight. */
export const MARS_LANDER: DescentConfig = {
  mass: 1500,
  bodyCdA: 27,
  chuteCdA: 218,
  maxThrust: 1500 * 3.71 * 3,
  fuelSeconds: 30,
};

export interface DescentState {
  alt: number;   // m above ground
  v: number;     // m/s, positive = falling
  chute: 'stowed' | 'open' | 'cut';
  fuel: number;  // seconds of thrust left
  rocketsUsed: boolean;
  landed: boolean;
}

export interface DescentInput {
  deployChute: boolean;
  thrust: boolean;
}

const MAX_DT = 0.1;
const SUB_DT = 1 / 120;

export function terminalVelocity(w: WorldData, alt: number, mass: number, cdA: number): number {
  const rho = density(w, alt);
  if (rho === 0) return Infinity;
  return Math.sqrt((2 * mass * w.gravity) / (rho * cdA));
}

export function stepDescent(s: DescentState, i: DescentInput, dt: number, w: WorldData, c: DescentConfig): DescentState {
  if (s.landed) return s;
  const next = { ...s };
  if (i.deployChute && next.chute === 'stowed') next.chute = 'open';
  const total = Math.min(Math.max(dt, 0), MAX_DT);
  const steps = Math.max(1, Math.ceil(total / SUB_DT));
  const h = total / steps;
  for (let k = 0; k < steps; k++) {
    const firing = i.thrust && next.fuel > 0;
    if (firing) {
      next.rocketsUsed = true;
      if (next.chute === 'open') next.chute = 'cut';
    }
    const cdA = c.bodyCdA + (next.chute === 'open' ? c.chuteCdA : 0);
    const drag = 0.5 * density(w, next.alt) * next.v * Math.abs(next.v) * cdA;
    const burn = firing ? Math.min(h, next.fuel) : 0;
    const thrustImpulse = (c.maxThrust * burn) / c.mass;
    next.v += (w.gravity - drag / c.mass) * h - thrustImpulse;
    next.fuel = next.fuel - burn < 1e-9 ? 0 : next.fuel - burn;
    next.alt -= next.v * h;
    if (next.alt <= 0) {
      next.alt = 0;
      next.landed = true;
      break;
    }
  }
  return next;
}
