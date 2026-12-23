// Your best time trial on a field, written down ten times a second and driven again beside you.
const KEY = 'hayburners-ghosts';
const TICKS = 6; // from one note to the next
const NOTE = TICKS / 60; // the same in seconds
const FINE = 100; // centimetres, and hundredths of a radian

/** Follows a kart from the green light on and notes where it was. */
export class GhostPen {
  constructor(kart) {
    this.kart = kart;
    this.notes = [];
    this.ticks = 0;
  }

  note() {
    const { x, z, facing } = this.kart;
    if (this.ticks++ % TICKS === 0) this.notes.push(Math.round(x * FINE), Math.round(z * FINE), Math.round(facing * FINE));
  }

  /** The race as it is kept: who drove it, the clock at the end of each lap, and the notes. */
  done() {
    let clock = 0;
    return { crow: this.kart.driver.id, laps: this.kart.laps.times.map((t) => (clock += t)), notes: this.notes };
  }
}

export class Ghost {
  constructor({ crow, laps, notes }) {
    Object.assign(this, { crow, laps, notes });
  }

  get time() {
    return this.laps.at(-1);
  }

  /** Where it was at this second of its race. */
  at(clock) {
    const last = this.notes.length / 3 - 1;
    // The last note was taken a few ticks short of the line, so it rolls on for one more.
    const t = Math.min(last + 1, Math.max(0, clock / NOTE));
    const i = Math.min(last - 1, Math.floor(t));
    const of = (part) => {
      const a = this.notes[i * 3 + part];
      return (a + (this.notes[(i + 1) * 3 + part] - a) * (t - i)) / FINE;
    };
    return { x: of(0), z: of(1), facing: of(2) };
  }

  /** Seconds in hand over the ghost for whoever ends this lap at this second; less than nothing when behind. */
  lead(lap, clock) {
    return this.laps[lap - 1] - clock;
  }
}

/** One ghost for each field, kept in the browser between visits. */
export class GhostShelf {
  constructor() {
    try {
      this.all = JSON.parse(localStorage.getItem(KEY)) ?? {};
    } catch {
      this.all = {};
    }
  }

  of(trackId) {
    return this.all[trackId] ? new Ghost(this.all[trackId]) : null;
  }

  /** Keeps a race if it is the fastest yet, and says whether it was. */
  keep(trackId, race) {
    const old = this.of(trackId);
    if (old && old.time <= race.laps.at(-1)) return false;
    this.all[trackId] = race;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.all));
    } catch {
      // A browser that keeps nothing still has a ghost until the page is closed.
    }
    return true;
  }
}
