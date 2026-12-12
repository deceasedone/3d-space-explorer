import { describe, expect, it } from 'vitest';
import { WORLDS } from '../../src/data/worlds';
import { density } from '../../src/physics/atmosphere';
import { MARS_LANDER, stepDescent, terminalVelocity, type DescentState } from '../../src/physics/descent';

const MARS = WORLDS.mars;
const EARTH = WORLDS.earth;
const start = (alt: number, v: number): DescentState => ({ alt, v, chute: 'stowed', fuel: MARS_LANDER.fuelSeconds, rocketsUsed: false, landed: false });

function simulate(s: DescentState, pilot: (s: DescentState) => { deployChute: boolean; thrust: boolean }, maxT = 1200) {
  for (let t = 0; t < maxT && !s.landed; t += 0.05) s = stepDescent(s, pilot(s), 0.05, MARS, MARS_LANDER);
  return s;
}

describe('atmosphere', () => {
  it('has surface density at altitude 0', () => {
    expect(density(MARS, 0)).toBe(0.02);
  });
  it('falls by a factor of e over one scale height', () => {
    expect(density(MARS, 11100)).toBeCloseTo(0.02 / Math.E, 6);
  });
  it('is zero for worlds without air', () => {
    expect(density(WORLDS.moon, 0)).toBe(0);
  });
});

describe('descent', () => {
  it('a big parachute still leaves you falling 40-60 m/s at the Martian surface', () => {
    const v = terminalVelocity(MARS, 0, MARS_LANDER.mass, MARS_LANDER.chuteCdA);
    expect(v).toBeGreaterThan(40);
    expect(v).toBeLessThan(60);
  });

  it('the same parachute on Earth is under a quarter of the Mars speed', () => {
    const mars = terminalVelocity(MARS, 0, MARS_LANDER.mass, MARS_LANDER.chuteCdA);
    const earth = terminalVelocity(EARTH, 0, MARS_LANDER.mass, MARS_LANDER.chuteCdA);
    expect(earth).toBeLessThan(mars / 4);
  });

  it('parachute only, no rockets: you hit the ground faster than 30 m/s', () => {
    const end = simulate(start(11000, 400), () => ({ deployChute: true, thrust: false }));
    expect(end.landed).toBe(true);
    expect(end.rocketsUsed).toBe(false);
    expect(end.v).toBeGreaterThan(30);
  });

  it('a well-timed rocket burn lands at 5 m/s or less with fuel to spare', () => {
    const brake = MARS_LANDER.maxThrust / MARS_LANDER.mass - MARS.gravity;
    const end = simulate(start(11000, 400), (s) => ({
      deployChute: true,
      thrust: s.v > 1.5 && (s.v * s.v) / (2 * brake) >= s.alt - 20,
    }));
    expect(end.landed).toBe(true);
    expect(end.v).toBeLessThanOrEqual(5);
    expect(end.fuel).toBeGreaterThan(0);
    expect(end.rocketsUsed).toBe(true);
  });

  it('firing the rockets cuts the parachute away', () => {
    let s = stepDescent(start(5000, 80), { deployChute: true, thrust: false }, 0.05, MARS, MARS_LANDER);
    expect(s.chute).toBe('open');
    s = stepDescent(s, { deployChute: false, thrust: true }, 0.05, MARS, MARS_LANDER);
    expect(s.chute).toBe('cut');
  });

  it('rockets stop working when the fuel runs out', () => {
    let s: DescentState = { ...start(3000, 50), fuel: 0.1 };
    s = stepDescent(s, { deployChute: false, thrust: true }, 0.1, MARS, MARS_LANDER);
    expect(s.fuel).toBe(0);
    const v0 = s.v;
    s = stepDescent(s, { deployChute: false, thrust: true }, 0.1, MARS, MARS_LANDER);
    expect(s.v).toBeGreaterThan(v0);
  });

  it('a 5 s frame spike only advances 0.1 s of simulation', () => {
    const s = stepDescent(start(5000, 60), { deployChute: false, thrust: false }, 5, MARS, MARS_LANDER);
    expect(5000 - s.alt).toBeLessThan(60 * 0.1 + 1);
  });

  it('a frame spike near the ground lands at altitude 0 without tunnelling', () => {
    const s = stepDescent(start(3, 60), { deployChute: false, thrust: false }, 5, MARS, MARS_LANDER);
    expect(s.landed).toBe(true);
    expect(s.alt).toBe(0);
    expect(s.v).toBeGreaterThan(55);
  });

  it('does nothing once landed', () => {
    const landed: DescentState = { ...start(0, 4), landed: true };
    expect(stepDescent(landed, { deployChute: true, thrust: true }, 0.1, MARS, MARS_LANDER)).toEqual(landed);
  });
});

describe('descent on the Moon', () => {
  it('a parachute makes no difference with no air', () => {
    const MOON = WORLDS.moon;
    const s0: DescentState = { alt: 2000, v: 50, chute: 'stowed', fuel: 0, rocketsUsed: false, landed: false };
    let a = s0, b = s0;
    for (let i = 0; i < 100; i++) {
      a = stepDescent(a, { deployChute: false, thrust: false }, 0.1, MOON, MARS_LANDER);
      b = stepDescent(b, { deployChute: true, thrust: false }, 0.1, MOON, MARS_LANDER);
    }
    expect(b.chute).toBe('open');
    expect(b.v).toBeCloseTo(a.v, 9);
  });
});
