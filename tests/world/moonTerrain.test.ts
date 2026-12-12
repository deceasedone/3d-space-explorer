import { describe, expect, it } from 'vitest';
import { SHADOW_CRATER, heightAt, inShadowCrater } from '../../src/world/moonTerrain';

describe('moon terrain', () => {
  it('flattens the landing site to 0', () => expect(Math.abs(heightAt(0, 0))).toBeLessThan(0.05));
  it('has a shadowed crater floor well below its rim', () => {
    const floor = heightAt(SHADOW_CRATER.x, SHADOW_CRATER.z);
    const rim = heightAt(SHADOW_CRATER.x + SHADOW_CRATER.r, SHADOW_CRATER.z);
    expect(rim - floor).toBeGreaterThan(5);
  });
  it('flags the crater floor as permanent shadow, and the landing site as not', () => {
    expect(inShadowCrater(SHADOW_CRATER.x, SHADOW_CRATER.z)).toBe(true);
    expect(inShadowCrater(0, 0)).toBe(false);
    expect(inShadowCrater(SHADOW_CRATER.x + SHADOW_CRATER.r * 1.2, SHADOW_CRATER.z)).toBe(false);
  });
});
