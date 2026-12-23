// The one thing on each track that changes the growth by itself.
import { Sheep } from './sheep.js';
import { Combine } from './combine.js';
import { Sprinklers } from './sprinklers.js';
import { MoorFire } from './moor-fire.js';

const KINDS = { sheep: Sheep, combine: Combine, sprinklers: Sprinklers, moorfire: MoorFire };

export function makeHelper(track, dice) {
  const Helper = KINDS[track.plan.helper?.kind];
  return Helper ? new Helper(track, track.plan.helper, dice) : null;
}
