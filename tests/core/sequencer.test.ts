import { describe, expect, it } from 'vitest';
import { Sequencer } from '../../src/core/sequencer';

const tick = () => new Promise((r) => setTimeout(r, 5));

describe('Sequencer', () => {
  it('runs a task requested while another is still running, instead of dropping it', async () => {
    const seq = new Sequencer();
    const log: string[] = [];
    const a = seq.run(async () => { log.push('a:start'); await tick(); log.push('a:end'); });
    const b = seq.run(async () => { log.push('b'); });
    await Promise.all([a, b]);
    expect(log).toEqual(['a:start', 'a:end', 'b']);
  });

  it('reports busy while a task runs', async () => {
    const seq = new Sequencer();
    const p = seq.run(tick);
    expect(seq.busy).toBe(true);
    await p;
    expect(seq.busy).toBe(false);
  });

  it('keeps going after a task throws', async () => {
    const seq = new Sequencer();
    const log: string[] = [];
    const a = seq.run(async () => { throw new Error('boom'); });
    const b = seq.run(async () => { log.push('b'); });
    await expect(a).rejects.toThrow('boom');
    await b;
    expect(log).toEqual(['b']);
  });
});
