import { describe, expect, it } from 'vitest';
import { Save, type StorageLike } from '../../src/core/save';

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
}

describe('Save', () => {
  it('starts empty with clone #1', () => {
    const s = new Save(new MemoryStorage());
    expect(s.found.size).toBe(0);
    expect(s.clone).toBe(1);
  });

  it('works with no storage at all', () => {
    const s = new Save(null);
    expect(s.discover('mars-touchdown')).toBe(true);
    expect(s.nextClone()).toBe(2);
  });

  it('starts empty when the stored data is corrupt', () => {
    const m = new MemoryStorage();
    m.setItem('planet-fates:v1', '{not json');
    expect(new Save(m).found.size).toBe(0);
    m.setItem('planet-fates:v1', JSON.stringify({ found: 'oops', clone: -3 }));
    const s = new Save(m);
    expect(s.found.size).toBe(0);
    expect(s.clone).toBe(1);
  });

  it('survives storage that throws on read and write', () => {
    const broken: StorageLike = {
      getItem() { throw new Error('denied'); },
      setItem() { throw new Error('quota'); },
    };
    const s = new Save(broken);
    expect(() => s.discover('mars-touchdown')).not.toThrow();
    expect(() => s.nextClone()).not.toThrow();
  });

  it('dedupes discoveries and reports whether a fate is new', () => {
    const s = new Save(new MemoryStorage());
    expect(s.discover('mars-helmet-off')).toBe(true);
    expect(s.discover('mars-helmet-off')).toBe(false);
    expect(s.found.size).toBe(1);
  });

  it('persists found fates and the clone counter between sessions', () => {
    const m = new MemoryStorage();
    const a = new Save(m);
    a.discover('mars-helmet-off');
    expect(a.nextClone()).toBe(2);
    const b = new Save(m);
    expect([...b.found]).toEqual(['mars-helmet-off']);
    expect(b.clone).toBe(2);
  });
});
