import { describe, expect, it } from 'vitest';
import { MARS_ENTRY, entryOutcome, newEntryState, stepEntry, type EntryParams, type EntryState } from '../../src/physics/entry';

function hold(angle: number, p: EntryParams = MARS_ENTRY, dt = 0.05) {
  let s: EntryState = { ...newEntryState(), angle };
  while (entryOutcome(s, p) === 'ongoing') s = stepEntry(s, 0, 0, dt, p);
  return s;
}

describe('entry corridor', () => {
  it('starts in the middle of the corridor', () => {
    const [lo, hi] = MARS_ENTRY.corridor;
    expect(newEntryState().angle).toBeCloseTo((lo + hi) / 2, 6);
  });

  it('holding the centre of the corridor survives with heat to spare', () => {
    const s = hold(-14.5);
    expect(entryOutcome(s, MARS_ENTRY)).toBe('survived');
    expect(s.heat).toBeLessThan(0.9);
  });

  it('holding the steep edge of the corridor still survives', () => {
    expect(entryOutcome(hold(-17), MARS_ENTRY)).toBe('survived');
  });

  it('holding far too steep burns up before the end', () => {
    const s = hold(-24);
    expect(entryOutcome(s, MARS_ENTRY)).toBe('burnup');
    expect(s.t).toBeLessThan(MARS_ENTRY.duration);
  });

  it('holding far too shallow skips off', () => {
    expect(entryOutcome(hold(-6), MARS_ENTRY)).toBe('skip');
  });

  it('without a heat shield you burn up within 4 seconds at any angle', () => {
    const p = { ...MARS_ENTRY, heatShield: false };
    for (const a of [-6, -14.5, -24]) {
      const s = hold(a, p);
      expect(entryOutcome(s, p)).toBe('burnup');
      expect(s.t).toBeLessThan(4);
    }
  });

  it('pitch input changes the angle at 6 degrees per second', () => {
    const s = stepEntry(newEntryState(), 1, 0, 0.5, MARS_ENTRY);
    expect(s.angle).toBeCloseTo(-14.5 + 3, 6);
  });

  it('one 1 s step matches ten 0.1 s steps', () => {
    let a = { ...newEntryState(), angle: -20 };
    let b = { ...a };
    for (let k = 0; k < 5; k++) {
      a = stepEntry(a, 0, 0.4, 1, MARS_ENTRY);
      for (let j = 0; j < 10; j++) b = stepEntry(b, 0, 0.4, 0.1, MARS_ENTRY);
    }
    expect(Math.abs(a.heat - b.heat) / b.heat).toBeLessThan(0.02);
    expect(a.angle).toBeCloseTo(b.angle, 6);
  });

  it('reports g-force that rises with steepness', () => {
    const mid = { ...newEntryState(), t: MARS_ENTRY.duration / 2 };
    const shallow = stepEntry({ ...mid, angle: -10 }, 0, 0, 0.01, MARS_ENTRY);
    const steep = stepEntry({ ...mid, angle: -20 }, 0, 0, 0.01, MARS_ENTRY);
    expect(steep.g).toBeGreaterThan(shallow.g);
  });
});
