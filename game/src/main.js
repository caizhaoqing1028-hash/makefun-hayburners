// Starts the engine: loads the models, opens the gate and hands every frame to the race.
import { RaceLoop } from './race/race-loop.js';
import { longMeadow } from './track/long-meadow.js';
import { harvestMile } from './track/harvest-mile.js';
import { lanternFen } from './track/lantern-fen.js';
import { cinderMoor } from './track/cinder-moor.js';
import { SCARECROWS } from './rivals/scarecrows.js';
import { RaceDay } from './race/race-day.js';
import { Hands } from './race/hands.js';
import { Ears } from './sound/ears.js';
import { KartSounds } from './sound/kart-sounds.js';
import { FairMusic } from './sound/fair-music.js';
import { Stage } from './scene/stage.js';
import { ShedMaterials } from './scene/shed-materials.js';
import { partsOf } from './scene/kart-model.js';
import { photoFromAddress } from './race/photo-moments.js';
import { GLTFLoader } from '../vendor/three.min.js';

const TRACKS = [longMeadow, harvestMile, lanternFen, cinderMoor];

async function start() {
  const loader = new GLTFLoader();
  const [karts, valley, landmarks, moor] = await Promise.all(['karts', 'valley', 'landmarks', 'moor'].map((name) => loader.loadAsync(`assets/${name}.glb`)));
  const models = { karts: partsOf(karts), valley: { ...partsOf(valley), ...partsOf(landmarks), ...partsOf(moor) }, materials: new ShedMaterials() };
  const stage = new Stage(document.getElementById('race'));
  const hands = new Hands();
  const ears = new Ears();
  const loop = new RaceLoop({ stage, models, hands, sounds: new KartSounds(ears), music: new FairMusic(ears), hudRoot: document.getElementById('hud') });
  const day = new RaceDay({ loop, tracks: TRACKS, drivers: SCARECROWS, menuRoot: document.getElementById('menus'), ears });
  if (await photoFromAddress({ day, loop, tracks: TRACKS })) return;
  day.openGate();
  let last = performance.now();
  const frame = (now) => {
    day.step(hands.taps(), (now - last) / 1000);
    last = now;
    loop.frame(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.hayburners = { day, loop };
}

start();
