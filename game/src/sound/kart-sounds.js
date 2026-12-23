// What the race sounds like from the player's seat: a one-cylinder engine, the reel biting into
// standing growth, tyres in a drift, and a note for everything that needs to be heard coming.
import { driftStep } from '../growth/hay-rack.js';

const STEP_NOTES = [0, 523, 659, 988];

export class KartSounds {
  constructor(ears) {
    this.ears = ears;
    this.voices = null;
    this.step = 0;
    this.buzz = 0;
  }

  /** Loops that run all race long and only change in strength and pitch. */
  start() {
    const { ears } = this;
    if (!ears.context || this.voices) return;
    const c = ears.context;
    const engine = (shape, cut) => {
      const osc = c.createOscillator();
      osc.type = shape;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cut;
      const gain = c.createGain();
      gain.gain.value = 0;
      osc.connect(filter).connect(gain).connect(ears.race);
      osc.start();
      return { osc, filter, gain };
    };
    const breath = (kind, freq, q) => {
      const source = ears.hiss();
      const filter = c.createBiquadFilter();
      filter.type = kind;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = c.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(ears.race);
      return { source, filter, gain };
    };
    // The putter: a slow square wave opens and shuts the engine's throat.
    const low = engine('sawtooth', 420);
    const high = engine('square', 900);
    const putter = c.createOscillator();
    putter.type = 'square';
    const depth = c.createGain();
    depth.gain.value = 0;
    putter.connect(depth);
    depth.connect(low.gain.gain);
    putter.start();
    this.voices = { low, high, putter, depth, reel: breath('bandpass', 2600, 1.1), rattle: breath('highpass', 5200, 0.7), tyres: breath('bandpass', 1500, 5), fire: breath('lowpass', 700, 0.8), wind: breath('bandpass', 700, 0.6) };
  }

  stop() {
    if (!this.voices) return;
    const { low, high, putter, ...rest } = this.voices;
    for (const v of [low.osc, high.osc, putter, rest.reel.source, rest.rattle.source, rest.tyres.source, rest.fire.source, rest.wind.source]) v.stop();
    this.voices = null;
  }

  quiet() {
    if (!this.voices) return;
    const now = this.ears.context.currentTime;
    for (const v of Object.values(this.voices)) v.gain?.gain?.setTargetAtTime?.(0, now, 0.05);
    this.voices.depth.gain.setTargetAtTime(0, now, 0.05);
  }

  /** Once a frame, from the state of the kart we sit in. */
  follow(kart, racing) {
    if (!this.voices) return;
    const now = this.ears.context.currentTime;
    const set = (param, value, lag = 0.05) => param.setTargetAtTime(value, now, lag);
    const v = this.voices;
    const speed = Math.abs(kart.speed);
    const load = kart.thick > 0.2 ? 0.9 : 1; // growth drags the note down
    const pitch = (46 + speed * 3.3) * load * (kart.rack.burning > 0 ? 1.22 : 1) * (kart.air ? 1.12 : 1);
    set(v.low.osc.frequency, pitch);
    set(v.high.osc.frequency, pitch * 2.01);
    set(v.low.filter.frequency, 320 + speed * 26);
    set(v.low.gain.gain, 0.085);
    set(v.high.gain.gain, 0.014 + speed * 0.0006);
    set(v.putter.frequency, 11 + speed * 1.1);
    set(v.depth.gain, 0.05);
    set(v.reel.gain.gain, kart.mowing * 0.34, 0.03);
    set(v.reel.filter.frequency, 1900 + speed * 45 - kart.thick * 700);
    set(v.rattle.gain.gain, 0.012 + Math.min(0.03, speed * 0.0011) + (kart.kerb ? 0.11 : 0));
    set(v.tyres.gain.gain, kart.drift && !kart.air ? 0.13 : kart.spin.busy ? 0.2 : 0, 0.03);
    set(v.tyres.filter.frequency, 1150 + Math.min(3, kart.driftTime) * 420);
    set(v.fire.gain.gain, kart.rack.burning > 0 ? 0.5 : 0, 0.06);
    set(v.wind.gain.gain, Math.min(0.09, (speed / 40) ** 2 * 0.12));
    if (!racing) return;
    const step = kart.drift ? driftStep(kart.driftTime) : 0;
    if (step > this.step) {
      const note = STEP_NOTES[step];
      this.ears.slide({ from: note, to: note * 1.5, seconds: 0.16, loud: 0.13, shape: 'triangle' });
    }
    this.step = step;
  }

  /** One event from the race: near things are loud, far things faint, and each comes from its side. */
  hear(event, race, watched, heading) {
    const { ears } = this;
    if (!ears.context) return;
    const me = race.karts[watched];
    const who = event.kart === undefined ? null : race.karts[event.kart];
    const x = event.x ?? who?.x ?? me.x;
    const z = event.z ?? who?.z ?? me.z;
    const far = Math.hypot(x - me.x, z - me.z);
    const mine = event.kart === watched;
    const near = mine ? 1 : Math.max(0, 1 - far / 42) ** 1.5;
    if (near < 0.03) return;
    const right = ((x - me.x) * -Math.cos(heading) + (z - me.z) * Math.sin(heading)) / Math.max(4, far);
    const pan = mine ? 0 : right * 0.8;
    const say = (more) => ears.slide({ ...more, loud: (more.loud ?? 0.3) * near, pan });
    const gust = (more) => ears.rush({ ...more, loud: (more.loud ?? 0.3) * near, pan });
    const pluck = (midi, wait = 0, loud = 0.5) => ears.play(ears.string(midi, 0.8, 0.8), ears.race, { at: ears.context.currentTime + wait, loud: loud * near, pan });
    switch (event.kind) {
      case 'hop': say({ from: 210, to: 380, seconds: 0.09, loud: 0.1, shape: 'triangle' }); break;
      case 'land': if (event.air > 0.25) gust({ from: 240, to: 70, seconds: 0.2, loud: 0.5 * event.hard + 0.15, kind: 'lowpass' }); break;
      case 'bale': pluck(74, 0, 0.35); pluck(81, 0.05, 0.3); break;
      case 'burn':
        gust({ from: 420, to: 3000, seconds: 0.45 + event.bales * 0.12, loud: 0.5, width: 0.7 });
        say({ from: 90, to: 210, seconds: 0.4, loud: 0.3, shape: 'sawtooth' });
        break;
      case 'singe': gust({ from: 5200, to: 1500, seconds: 0.4, loud: 0.3 }); break;
      case 'cough': say({ from: 160, to: 70, seconds: 0.18, loud: 0.2, shape: 'square' }); break;
      case 'pickup': [79, 83, 86, 91].forEach((n, i) => pluck(n, i * 0.045, 0.4)); break;
      case 'use':
        if (event.item === 'roller') gust({ from: 130, to: 300, seconds: 0.7, loud: 0.6, kind: 'lowpass' });
        else if (event.item === 'bees') say({ from: 250, to: 320, seconds: 0.7, loud: 0.16, shape: 'sawtooth' });
        else if (event.item === 'rain') gust({ from: 6000, to: 2500, seconds: 0.9, loud: 0.2 });
        else if (event.item === 'deck') [60, 67, 72].forEach((n, i) => pluck(n, i * 0.05, 0.6));
        else say({ from: 700, to: 260, seconds: 0.35, loud: 0.16, shape: 'triangle' });
        break;
      case 'sprout': gust({ from: 900, to: 260, seconds: 0.35, loud: 0.5, width: 2 }); break;
      case 'struck':
        say({ from: 950, to: 190, seconds: 0.85, loud: 0.22, shape: 'triangle' });
        gust({ from: 500, to: 120, seconds: 0.25, loud: 0.7, kind: 'lowpass' });
        break;
      case 'drop': gust({ from: 300, to: 90, seconds: 0.16, loud: 0.45, kind: 'lowpass' }); break;
      case 'stumble':
        gust({ from: 340, to: 80, seconds: 0.22, loud: 0.7, kind: 'lowpass' });
        gust({ from: 2400, to: 500, seconds: 0.4, loud: 0.35 });
        break;
      case 'fed': gust({ from: 300, to: 3400, seconds: 0.6, loud: 0.6, width: 0.7 }); break;
      case 'burst': gust({ from: 1400, to: 300, seconds: 0.4, loud: 0.5 }); break;
      case 'knock': gust({ from: 260, to: 110, seconds: 0.12, loud: 0.25 + event.hard * 0.4, kind: 'lowpass' }); break;
      case 'wall': gust({ from: 420, to: 130, seconds: 0.18, loud: 0.3 + event.hard * 0.4, width: 1.5 }); break;
      case 'clang': say({ from: 330, to: 300, seconds: 0.5, loud: 0.2, shape: 'square' }); break;
      case 'baa': say({ from: 340, to: 290, seconds: 0.45, loud: 0.2, shape: 'sawtooth' }); break;
      case 'lap': if (mine) [74, 78, 81].forEach((n, i) => pluck(n, i * 0.09, 0.6)); break;
      case 'finish': if (mine) [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => pluck(n, i * 0.08, 0.7)); break;
      case 'found': if (mine) [76, 79, 83, 88].forEach((n, i) => pluck(n, i * 0.11, 0.55)); break;
      default:
    }
  }

  /** Three knocks on a tin and a bell. */
  countdown(n) {
    if (!this.ears.context) return;
    this.ears.slide({ from: n > 0 ? 440 : 880, seconds: n > 0 ? 0.22 : 0.7, loud: 0.3, shape: 'triangle' });
    this.ears.slide({ from: n > 0 ? 884 : 1768, seconds: n > 0 ? 0.14 : 0.5, loud: 0.12 });
  }

  /** Every nearby bee swarm and roller keeps humming until it has passed. */
  warn(race, watched, dt) {
    if (!this.ears.context) return;
    this.buzz -= dt;
    if (this.buzz > 0) return;
    this.buzz = 0.14;
    const me = race.karts[watched];
    if (race.helper?.kind === 'moorfire') {
      // The heath fire crackles and roars, louder and on the right side as it comes near.
      const off = race.helper.lineAt(me.z) - me.x;
      const loud = Math.max(0, 1 - Math.abs(off) / 48) ** 1.6;
      const pan = Math.max(-1, Math.min(1, off / 20)) * -Math.cos(me.heading) * 0.8;
      if (loud > 0.02) {
        this.ears.rush({ from: 210, to: 150, seconds: 0.2, loud: 0.42 * loud, kind: 'lowpass', pan });
        if (Math.random() < 0.65) this.ears.rush({ from: 3200 + Math.random() * 3000, to: 1500, seconds: 0.03 + Math.random() * 0.03, loud: 0.5 * loud * Math.random(), width: 3, pan });
      }
    }
    for (const thing of race.things) {
      const far = Math.hypot(thing.x - me.x, thing.z - me.z);
      if (far > 34 || thing.owner === me.id) continue;
      const loud = (1 - far / 34) ** 2;
      if (thing.type === 'bees' && thing.prey === me.id) this.ears.slide({ from: 235, to: 262, seconds: 0.16, loud: 0.16 * loud, shape: 'sawtooth' });
      if (thing.type === 'roller') this.ears.rush({ from: 120, to: 90, seconds: 0.18, loud: 0.6 * loud, kind: 'lowpass' });
    }
  }
}
