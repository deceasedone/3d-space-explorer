import { describe, expect, it } from 'vitest';
import { Run } from '../../src/core/run';

describe('Run', () => {
  it('records a fate the first time it triggers', () => {
    const r = new Run('mars', 'capsule');
    expect(r.trigger('mars-touchdown')).toBe(true);
    expect(r.found).toEqual(['mars-touchdown']);
    expect(r.terminalFate).toBeNull();
  });

  it('ignores the same fate triggering twice', () => {
    const r = new Run('mars', 'capsule');
    r.trigger('mars-blue-sunset');
    expect(r.trigger('mars-blue-sunset')).toBe(false);
    expect(r.found).toEqual(['mars-blue-sunset']);
  });

  it('allows only one terminal fate per run', () => {
    const r = new Run('mars', 'capsule');
    expect(r.trigger('mars-helmet-off')).toBe(true);
    expect(r.terminalFate).toBe('mars-helmet-off');
    expect(r.trigger('mars-dust-storm')).toBe(false);
    expect(r.terminalFate).toBe('mars-helmet-off');
  });

  it('ignores non-terminal fates after the run has ended', () => {
    const r = new Run('mars', 'capsule');
    r.trigger('mars-helmet-off');
    expect(r.trigger('mars-blue-sunset')).toBe(false);
  });
});
