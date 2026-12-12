import { getFate } from '../data/fates';
import type { WorldId } from '../data/worlds';

export type DescentMethod = 'capsule' | 'suit';

/** One attempt by one clone. Guards against the same fate, or a second ending, firing twice. */
export class Run {
  terminalFate: string | null = null;
  found: string[] = [];

  constructor(public world: WorldId, public method: DescentMethod) {}

  trigger(fateId: string): boolean {
    if (this.terminalFate !== null || this.found.includes(fateId)) return false;
    this.found.push(fateId);
    if (getFate(fateId).terminal) this.terminalFate = fateId;
    return true;
  }
}
