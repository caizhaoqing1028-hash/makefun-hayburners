// Plays a race to a chosen second and holds it still, so a moment can be photographed again.
// The race is the real one: same rules, same rivals, repeatable from its seed.
import { TICK } from './kart-race.js';
import { SCARECROWS } from '../rivals/scarecrows.js';

export async function photoFromAddress({ day, loop, tracks }) {
  const ask = new URLSearchParams(window.location.search);
  if (!ask.has('at')) return false;
  const number = (key, otherwise) => (ask.has(key) ? Number(ask.get(key)) : otherwise);
  const plan = tracks.find((t) => t.id === ask.get('track')) ?? tracks[0];
  const hero = number('hero', 0);
  const lead = SCARECROWS.find((d) => d.id === ask.get('crow')) ?? SCARECROWS[0];
  const drivers = SCARECROWS.filter((d) => d !== lead);
  drivers.splice(hero, 0, lead);
  document.body.classList.toggle('photo', ask.get('hud') === 'plain');
  await document.fonts.load('40px Fair');
  Object.assign(day.choice, { track: plan.id, crow: lead.id, rivals: number('rivals', 2) });
  loop.stand = ask.get('view') ?? 'low';
  day.raceFrom(plan.id, drivers, number('seed', 1));
  const { race, scene } = loop;
  race.selfDriven = true; // the player's kart is driven by its own mind while the photo is set up
  const until = number('at', 5);
  const settle = 1.4; // seconds shown tick by tick, so smoke, clippings and the camera are in place
  while (race.clock < until - settle) {
    race.step();
    // The signs watch the whole race, so what they say is what a player reads at that second.
    for (const event of race.events) loop.hud?.hear(event);
    loop.hud?.draw(TICK);
  }
  scene.chase.snap();
  const roll = (seconds) => {
    for (let t = 0; t < seconds; t += TICK) {
      loop.tick();
      scene.draw(TICK, 1);
      loop.hud?.draw(TICK);
      day.step([], TICK);
    }
  };
  roll(settle);
  window.hayburners = { day, loop, roll };
  window.ready = true;
  return true;
}
