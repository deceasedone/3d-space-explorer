export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

const KEY = 'planet-fates:v1';

/** Found fates and the clone counter, kept in the browser. Never throws: private mode just means no saving. */
export class Save {
  found = new Set<string>();
  clone = 1;

  constructor(private storage: StorageLike | null) {
    try {
      const raw = storage?.getItem(KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as { found?: unknown; clone?: unknown };
      if (Array.isArray(data.found) && data.found.every((x) => typeof x === 'string')) {
        this.found = new Set(data.found as string[]);
      }
      if (typeof data.clone === 'number' && Number.isInteger(data.clone) && data.clone >= 1) this.clone = data.clone;
    } catch {
      // Corrupt or unreadable: start fresh.
    }
  }

  discover(id: string): boolean {
    if (this.found.has(id)) return false;
    this.found.add(id);
    this.persist();
    return true;
  }

  nextClone(): number {
    this.clone += 1;
    this.persist();
    return this.clone;
  }

  persist(): void {
    try {
      this.storage?.setItem(KEY, JSON.stringify({ found: [...this.found], clone: this.clone }));
    } catch {
      // Storage full or blocked: keep playing without saving.
    }
  }
}
