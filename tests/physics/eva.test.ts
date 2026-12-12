import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { applyTether, isAdrift, TETHER_LENGTH, DRIFT_DISTANCE } from '../../src/physics/eva';

const v = (x: number, y = 0, z = 0) => new THREE.Vector3(x, y, z);

describe('tether', () => {
  it('leaves you alone inside its length', () => {
    const pos = v(5), vel = v(1);
    applyTether(pos, vel, v(0), TETHER_LENGTH);
    expect(pos.x).toBe(5);
    expect(vel.x).toBe(1);
  });

  it('stops you at its length and removes outward speed', () => {
    const pos = v(TETHER_LENGTH + 3, 0, 0), vel = v(2, 0, 1);
    applyTether(pos, vel, v(0), TETHER_LENGTH);
    expect(pos.length()).toBeCloseTo(TETHER_LENGTH, 6);
    expect(vel.x).toBeLessThanOrEqual(0);
    expect(vel.z).toBe(1);
  });

  it('keeps inward speed at full length', () => {
    const pos = v(TETHER_LENGTH), vel = v(-1);
    applyTether(pos, vel, v(0), TETHER_LENGTH);
    expect(vel.x).toBe(-1);
  });
});

describe('adrift', () => {
  const far = DRIFT_DISTANCE + 5;
  it('is adrift when untethered, out of fuel, far away and moving away', () => {
    expect(isAdrift(v(far), v(0.5), v(0), 0, false)).toBe(true);
  });
  it('is not adrift with fuel left', () => expect(isAdrift(v(far), v(0.5), v(0), 0.2, false)).toBe(false));
  it('is not adrift when tethered', () => expect(isAdrift(v(far), v(0.5), v(0), 0, true)).toBe(false));
  it('is not adrift while drifting back towards the ship', () => expect(isAdrift(v(far), v(-0.5), v(0), 0, false)).toBe(false));
  it('is not adrift close to the ship', () => expect(isAdrift(v(5), v(0.5), v(0), 0, false)).toBe(false));
});
