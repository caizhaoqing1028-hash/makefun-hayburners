// Four tunes for four fields, written for this game: a jig, a reel, a slow waltz and a march in the
// minor, played on plucked strings with a stamped foot. The last lap is played faster.
const TUNES = {
  meadow: {
    beat: 0.19, // seconds a step
    bar: 6,
    stamp: [0, 3],
    lead: 'D4 F4# A4 D5 A4 F4# | G4 B4 D5 B4 G4 E4 | F4# A4 D5 F5# D5 A4 | E4 A4 G4 E4 C4# A3 | D4 F4# A4 D5 E5 F5# | G5 F5# E5 D5 B4 G4 | A4 B4 A4 G4 E4 C4# | D4 F4# E4 D4 - - | F5# - F5# F5# E5 D5 | G5 - G5 G5 F5# E5 | F5# D5 A4 B4 D5 B4 | A4 F4# D4 E4 - - | F5# G5 A5 F5# D5 A4 | B4 D5 G5 F5# E5 D5 | C5# A4 B4 C5# D5 E5 | D5 - A4 D5 - -',
    roots: 'D3 G2 D3 A2 D3 G2 A2 D3 D3 G2 D3 A2 D3 G2 A2 D3',
    minor: [],
  },
  harvest: {
    beat: 0.15,
    bar: 8,
    stamp: [0, 4],
    lead: 'A4 - C5# E5 A5 - E5 C5# | D5 - F5# A5 F5# D5 A4 F4# | E4 - A4 C5# E5 C5# B4 A4 | B4 G4# E4 G4# B4 - - - | A4 - C5# E5 A5 B5 A5 E5 | F5# A5 F5# D5 E5 C5# A4 C5# | D5 B4 G4# B4 E5 D5 C5# B4 | A4 E4 A4 B4 A4 - - - | E5 E5 F5# E5 C5# A4 C5# E5 | F5# F5# A5 F5# D5 - D5 F5# | E5 C5# A4 C5# E5 - F5# E5 | D5 C5# B4 A4 G4# E4 F4# G4# | A4 C5# E5 A5 G5 E5 C5# A4 | F5# D5 A4 D5 F5# - A5 F5# | E5 D5 C5# B4 G4# B4 E5 D5 | C5# A4 B4 G4# A4 - - -',
    roots: 'A2 D3 A2 E3 A2 D3 E3 A2 A2 D3 A2 E3 A2 D3 E3 A2',
    minor: [],
  },
  fen: {
    beat: 0.25,
    bar: 6,
    stamp: [0],
    lead: 'E4 - G4 B4 - E5 | D5 - B4 G4 - - | A4 - C5 E5 - D5 | B4 - - - - - | G4 - B4 D5 - G5 | F5# - D5 A4 - - | C5 - B4 A4 - G4 | F4# - - B3 - - | E5 - B4 G4 - B4 | C5 - E5 G5 - E5 | D5 - B4 G4 - A4 | B4 - - F4# - - | E4 G4 B4 E5 - G5 | F5# - E5 D5 - B4 | C5 B4 A4 F4# - D4# | E4 - - - - -',
    roots: 'E2 G2 A2 B2 G2 D3 A2 B2 E2 C3 G2 B2 E2 D3 A2 E2',
    minor: ['E2', 'A2', 'B2'],
  },
  moor: {
    beat: 0.158,
    bar: 8,
    stamp: [0, 3, 6],
    lead: 'A4 - E5 E5 D5 E5 C5 B4 | A4 B4 C5 A4 G4 E4 G4 - | A4 - E5 E5 G5 E5 D5 C5 | B4 D5 G4 B4 E4 - - - | A4 A4 C5 E5 A5 - G5 E5 | F5# - D5 F5# E5 C5 A4 - | G4 B4 D5 G5 F5# D5 B4 G4 | A4 E4 G4 B4 A4 - - - | A5 - A5 G5 E5 - G5 E5 | D5 E5 G5 E5 D5 B4 G4 - | C5 - E5 G5 C5 E5 D5 C5 | B4 G4 E4 G4 B4 - D5 - | A5 - A5 B5 A5 G5 E5 D5 | F5# D5 A4 D5 F5# - E5 D5 | G5 E5 D5 B4 G4 B4 D5 B4 | A4 C5 B4 G4 A4 - - -',
    roots: 'A2 G2 A2 E2 A2 D3 G2 A2 A2 G2 C3 E2 A2 D3 G2 A2',
    minor: ['A2', 'E2'],
  },
};
const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midiOf = (word) => 12 * (Number(word[1]) + 1) + STEPS[word[0]] + (word[2] === '#' ? 1 : 0);

export class FairMusic {
  constructor(ears) {
    this.ears = ears;
    this.tune = null;
  }

  play(name) {
    const tune = TUNES[name];
    this.tune = { ...tune, bars: tune.lead.split('|').map((bar) => bar.trim().split(/\s+/)), low: tune.roots.split(' ') };
    this.at = 0;
    this.when = 0;
    this.pace = 1;
  }

  hush() {
    this.tune = null;
  }

  /** Books the next few notes just ahead of time; call every frame. */
  keepUp() {
    const { ears, tune } = this;
    if (!tune || !ears.context) return;
    const now = ears.context.currentTime;
    if (this.when < now - 0.4) this.when = now + 0.08;
    while (this.when < now + 0.16) {
      const step = this.at % tune.bar;
      const bar = Math.floor(this.at / tune.bar) % tune.bars.length;
      const word = tune.bars[bar][step];
      const at = this.when;
      if (word && word !== '-') {
        const note = midiOf(word);
        ears.play(ears.string(note, 0.86, 1.0), ears.music, { at, loud: step === 0 ? 0.62 : 0.46, pan: 0.18 });
        if (bar % 4 === 3 || bar > 7) ears.play(ears.string(note - 12, 0.5, 1.0), ears.music, { at: at + 0.012, loud: 0.2, pan: -0.3 });
      }
      const root = midiOf(tune.low[bar]);
      const third = tune.minor.includes(tune.low[bar]) ? 3 : 4;
      if (tune.stamp.includes(step)) ears.play(ears.string(step === 0 ? root : root + 7, 0.25, 1.3), ears.music, { at, loud: 0.85 });
      else if (step % 2 === (tune.bar === 6 ? 0 : 0) || tune.bar === 8) {
        for (const up of [12, 12 + third, 19]) ears.play(ears.string(root + up, 0.6, 0.5), ears.music, { at: at + up * 0.0007, loud: 0.13, pan: -0.25 });
      }
      this.at += 1;
      this.when += tune.beat / this.pace;
    }
  }
}
