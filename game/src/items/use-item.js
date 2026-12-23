// Sends an item on its way and keeps every loose one moving until it is spent.
import { throwRoller, stepRoller } from './roller.js';
import { throwBramble, stepBramble } from './bramble.js';
import { sendBees, stepBees } from './bees.js';
import { sendRain, stepRain } from './rain-cloud.js';
import { foldOutDeck } from './wide-deck.js';
import { stepBale } from './dropped-bale.js';

const LET_GO = { roller: throwRoller, bramble: throwBramble, bees: sendBees, rain: sendRain, deck: foldOutDeck };
const MOVE = { roller: stepRoller, bramble: stepBramble, bees: stepBees, rain: stepRain, bale: stepBale };

export function useItem(kart, back, race) {
  const kind = kart.item;
  if (!kind || kart.spin.busy) return false;
  kart.item = null;
  const thing = LET_GO[kind](kart, back, race);
  if (thing) {
    thing.id = race.nextThing++;
    race.things.push(thing);
  }
  kart.events.push({ kind: 'use', item: kind, back });
  return true;
}

export function stepItems(race, dt) {
  race.things = race.things.filter((thing) => MOVE[thing.type](thing, race, dt));
}
