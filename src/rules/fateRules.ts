import type { DescentMethod } from '../core/run';
import type { WorldId } from '../data/worlds';
import type { DescentState } from '../physics/descent';
import type { EntryOutcome } from '../physics/entry';

export const SAFE_LANDING_SPEED = 5; // m/s

export function entryFate(o: EntryOutcome, method: DescentMethod): string | null {
  if (o === 'burnup') return method === 'suit' ? 'entry-suit-only' : 'entry-too-steep';
  if (o === 'skip') return 'entry-too-shallow';
  return null;
}

/** Which fate a landing gives, by world. Throws for worlds whose landing rules are not built yet. */
export function landingFate(s: DescentState, world: WorldId): string {
  const soft = s.v <= SAFE_LANDING_SPEED;
  switch (world) {
    case 'mars':
      if (soft) return 'mars-touchdown';
      return s.rocketsUsed ? 'mars-cutoff-early' : 'mars-chute-only';
    case 'moon':
      if (soft) return 'moon-one-small-step';
      return s.chute !== 'stowed' ? 'moon-parachute' : 'moon-crash';
    default:
      throw new Error(`No landing rules for ${world} yet`);
  }
}
