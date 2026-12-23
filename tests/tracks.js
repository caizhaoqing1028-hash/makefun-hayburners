// The four tracks as the game builds them, made once for each test file.
import { TrackShape } from '../game/src/track/track-shape.js';
import { longMeadow } from '../game/src/track/long-meadow.js';
import { harvestMile } from '../game/src/track/harvest-mile.js';
import { lanternFen } from '../game/src/track/lantern-fen.js';
import { cinderMoor } from '../game/src/track/cinder-moor.js';

export const TRACKS = [longMeadow, harvestMile, lanternFen, cinderMoor].map((plan) => new TrackShape(plan));
