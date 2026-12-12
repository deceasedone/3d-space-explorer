import { describe, expect, it } from 'vitest';
import { FATES, getFate } from '../../src/data/fates';
import { WORLDS } from '../../src/data/worlds';

const PHASE1_IDS = [
  'entry-too-steep', 'entry-too-shallow', 'entry-suit-only',
  'mars-chute-only', 'mars-cutoff-early', 'mars-touchdown', 'mars-helmet-off',
  'mars-dust-storm', 'mars-blue-sunset', 'mars-toxic-garden', 'mars-slow-dose',
];
const PHASE2_IDS = [
  'moon-one-small-step', 'moon-parachute', 'moon-crash', 'moon-jump', 'moon-dust', 'moon-shadow-crater', 'moon-helmet-off',
  'space-suit-tear', 'space-saved-90s', 'space-drift',
];

describe('fate data', () => {
  it('has unique ids', () => {
    const ids = FATES.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('contains every Phase 1 and Phase 2 fate (21 in total)', () => {
    for (const id of [...PHASE1_IDS, ...PHASE2_IDS]) expect(FATES.some((f) => f.id === id), id).toBe(true);
    expect(FATES.length).toBe(21);
  });

  it('keeps survivals and discoveries that continue the run non-terminal', () => {
    for (const id of ['moon-one-small-step', 'moon-jump', 'moon-dust', 'space-saved-90s']) expect(getFate(id).terminal, id).toBe(false);
  });

  it('gives every fate a timeline, facts, https sources and a hint', () => {
    for (const f of FATES) {
      expect(f.timeline.length, f.id).toBeGreaterThanOrEqual(f.terminal ? 3 : 1);
      expect(f.facts.length, f.id).toBeGreaterThanOrEqual(1);
      expect(f.sources.length, f.id).toBeGreaterThanOrEqual(1);
      for (const s of f.sources) expect(s.url.startsWith('https://'), `${f.id} ${s.url}`).toBe(true);
      expect(f.hint.trim().length, f.id).toBeGreaterThan(0);
    }
  });

  it('marks deaths terminal and the four Mars survivals/discoveries non-terminal', () => {
    for (const f of FATES) if (f.kind === 'death') expect(f.terminal, f.id).toBe(true);
    for (const id of ['mars-touchdown', 'mars-blue-sunset', 'mars-slow-dose', 'mars-toxic-garden']) {
      expect(getFate(id).terminal, id).toBe(false);
    }
  });

  it('throws on an unknown fate id', () => {
    expect(() => getFate('nope')).toThrow();
  });
});

describe('world data', () => {
  it('uses real Moon numbers', () => {
    expect(WORLDS.moon.gravity).toBe(1.62);
    expect(WORLDS.moon.surfaceDensity).toBe(0);
  });

  it('uses real Mars numbers; Mars and the Moon are playable', () => {
    expect(WORLDS.mars.gravity).toBe(3.71);
    expect(WORLDS.mars.surfaceDensity).toBe(0.02);
    expect(WORLDS.mars.scaleHeight).toBe(11100);
    expect(WORLDS.mars.surfacePressureBar).toBe(0.006);
    const playable = Object.values(WORLDS).filter((w) => w.playable).map((w) => w.id);
    expect(playable.sort()).toEqual(['mars', 'moon']);
  });
});
