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
  const until = number('at', 5);
  // The player's kart is driven by its own mind while the photo is set up. The last seconds can be played
  // from written down keys: keys=0.7LD-0.1L-0.6RD holds left and drift, lets go of drift, then drifts right;
  // keys=0.0333U-1.5S lets the item go and gives the wheel back to the kart's own mind (S).
  const keys = [...(ask.get('keys') ?? '').matchAll(/([\d.]+)([LRDBUQS]*)/g)].map(([, seconds, held]) => ({ seconds: Number(seconds), held }));
  const played = until - keys.reduce((sum, key) => sum + key.seconds, 0);
  const stick = () => {
    let left = race.clock - played;
    const { held } = keys.find((key) => (left -= key.seconds) < 0) ?? keys.at(-1) ?? { held: 'S' };
    const has = (key) => held.includes(key);
    race.selfDriven = race.clock < played || has('S');
    return { steer: has('R') - has('L'), gas: has('B') ? 0 : 1, brake: Number(has('B')), drift: has('D'), use: has('U'), back: false, drop: has('Q') };
  };
  const settle = Math.min(1.4, until - race.clock); // seconds shown tick by tick, so smoke, clippings and the camera are in place
  while (race.clock < until - settle) {
    race.step(stick());
    // The signs watch the whole race, so what they say is what a player reads at that second.
    for (const event of race.events) loop.hud?.hear(event);
    loop.hud?.draw(TICK);
  }
  scene.chase.snap();
  const roll = (seconds) => {
    for (let t = 0; t < seconds; t += TICK) {
      loop.tick(stick());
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
