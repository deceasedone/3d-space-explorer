import { describe, expect, it } from 'vitest';
import { SAFE_LANDING_SPEED, entryFate, landingFate } from '../../src/rules/fateRules';
import type { DescentState } from '../../src/physics/descent';

const landed = (v: number, rocketsUsed: boolean): DescentState => ({ alt: 0, v, chute: 'open', fuel: 0, rocketsUsed, landed: true });

describe('entryFate', () => {
  it('burning up in a capsule is a shooting star', () => expect(entryFate('burnup', 'capsule')).toBe('entry-too-steep'));
  it('burning up in just a suit is the no-heat-shield fate', () => expect(entryFate('burnup', 'suit')).toBe('entry-suit-only'));
  it('skipping off is the skipping stone', () => expect(entryFate('skip', 'capsule')).toBe('entry-too-shallow'));
  it('surviving or ongoing is no fate', () => {
    expect(entryFate('survived', 'capsule')).toBeNull();
    expect(entryFate('ongoing', 'capsule')).toBeNull();
  });
});

describe('landingFate on Mars', () => {
  it('safe speed is 5 m/s', () => expect(SAFE_LANDING_SPEED).toBe(5));
  it('exactly 5 m/s counts as touchdown', () => expect(landingFate(landed(5, true), 'mars')).toBe('mars-touchdown'));
  it('a slow landing is touchdown even without rockets', () => expect(landingFate(landed(3, false), 'mars')).toBe('mars-touchdown'));
  it('too fast without rockets is seven minutes of terror', () => expect(landingFate(landed(50, false), 'mars')).toBe('mars-chute-only'));
  it('too fast after using rockets is cut off too soon', () => expect(landingFate(landed(30, true), 'mars')).toBe('mars-cutoff-early'));
});

describe('landingFate on the Moon', () => {
  const moon = (v: number, chute: DescentState['chute'], rocketsUsed: boolean): DescentState => ({ ...landed(v, rocketsUsed), chute });
  it('a soft landing is one small step', () => expect(landingFate(moon(4, 'stowed', true), 'moon')).toBe('moon-one-small-step'));
  it('a soft landing still counts even after trying the parachute', () => expect(landingFate(moon(2, 'cut', true), 'moon')).toBe('moon-one-small-step'));
  it('crashing after trying the parachute is parachute to nowhere', () => expect(landingFate(moon(40, 'open', false), 'moon')).toBe('moon-parachute'));
  it('crashing after the parachute was dropped still blames the parachute', () => expect(landingFate(moon(40, 'cut', true), 'moon')).toBe('moon-parachute'));
  it('crashing without ever trying the parachute is a hard landing', () => expect(landingFate(moon(40, 'stowed', true), 'moon')).toBe('moon-crash'));
  it('throws for a world with no landing rules yet', () => expect(() => landingFate(moon(2, 'stowed', true), 'venus')).toThrow());
});
