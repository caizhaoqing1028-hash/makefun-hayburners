// The one audio context: buses for the race and the music, noise to shape, and plucked strings
// made by ringing a burst of noise round a short loop.
export class Ears {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  /** Browsers only allow sound after a key or a click. */
  wake() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    const c = new Context();
    this.context = c;
    this.out = c.createGain();
    this.out.gain.value = this.muted ? 0 : 0.8;
    const press = c.createDynamicsCompressor();
    press.threshold.value = -16;
    press.ratio.value = 5;
    this.out.connect(press).connect(c.destination);
    this.race = c.createGain();
    this.music = c.createGain();
    this.music.gain.value = 0.34;
    this.race.connect(this.out);
    this.music.connect(this.out);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.strings = new Map();
  }

  mute(on) {
    this.muted = on;
    if (this.context) this.out.gain.setTargetAtTime(on ? 0 : 0.8, this.context.currentTime, 0.05);
  }

  hiss() {
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    source.start(0, Math.random() * 1.5);
    return source;
  }

  /** A string of this pitch, plucked once and kept for the next time. */
  string(midi, bright = 0.5, seconds = 1.1) {
    const key = `${midi}|${bright}|${seconds}`;
    if (this.strings.has(key)) return this.strings.get(key);
    const rate = this.context.sampleRate;
    const loop = rate / (440 * 2 ** ((midi - 69) / 12));
    const n = Math.floor(loop);
    const frac = loop - n;
    const buffer = this.context.createBuffer(1, Math.floor(rate * seconds), rate);
    const out = buffer.getChannelData(0);
    const ring = new Float32Array(n + 1);
    let soft = 0;
    for (let i = 0; i <= n; i++) {
      soft += (Math.random() * 2 - 1 - soft) * (0.25 + bright * 0.7);
      ring[i] = soft;
    }
    let at = 0;
    let last = 0;
    for (let i = 0; i < out.length; i++) {
      const next = (at + 1) % (n + 1);
      const now = ring[at] * (1 - frac) + ring[next] * frac;
      out[i] = now * Math.min(1, i / 40) * Math.min(1, (out.length - i) / 2000);
      ring[at] = (now * (0.5 + bright * 0.38) + last * (0.5 - bright * 0.38)) * 0.996;
      last = now;
      at = next;
    }
    this.strings.set(key, buffer);
    return buffer;
  }

  play(buffer, bus, { at = 0, loud = 1, pan = 0, rate = 1 } = {}) {
    const c = this.context;
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const gain = c.createGain();
    gain.gain.value = loud;
    const side = c.createStereoPanner();
    side.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(gain).connect(side).connect(bus);
    source.start(at || c.currentTime);
    return source;
  }

  /** A tone that slides from one pitch to another and dies away. */
  slide({ from, to = from, seconds, loud = 0.3, shape = 'sine', pan = 0, at = 0, attack = 0.006 }) {
    const c = this.context;
    const start = at || c.currentTime;
    const osc = c.createOscillator();
    osc.type = shape;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + seconds);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(loud, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    const side = c.createStereoPanner();
    side.pan.value = Math.max(-1, Math.min(1, pan));
    osc.connect(gain).connect(side).connect(this.race);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  /** A rush of noise through a moving filter: cuts, whooshes, thumps, rain. */
  rush({ from, to = from, seconds, loud = 0.3, width = 1, pan = 0, kind = 'bandpass', at = 0 }) {
    const c = this.context;
    const start = at || c.currentTime;
    const source = this.hiss();
    const filter = c.createBiquadFilter();
    filter.type = kind;
    filter.Q.value = width;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + seconds);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(loud, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    const side = c.createStereoPanner();
    side.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(filter).connect(gain).connect(side).connect(this.race);
    source.stop(start + seconds + 0.02);
  }
}
