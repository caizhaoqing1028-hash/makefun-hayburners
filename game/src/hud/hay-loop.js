// The whole game in three words, at the foot of the screen: mow, hay, boost. The one you are at is lit.
import { RACK_SIZE } from '../growth/hay-rack.js';

const STEPS = ['mow', 'hay', 'boost'];

export class HayLoop {
  constructor(root) {
    this.steps = STEPS.map((step, i) => {
      if (i > 0) root.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 28"><path d="M4 4l16 10-16 10z"/></svg>');
      const word = document.createElement('b');
      word.textContent = step;
      word.className = `to-${step}`;
      root.append(word);
      return word;
    });
  }

  draw(kart) {
    const { rack } = kart;
    const now = rack.burning > 0 ? 'boost' : kart.mowing > 0.3 && rack.bales < RACK_SIZE ? 'mow' : rack.bales === RACK_SIZE ? 'hay' : '';
    if (now === this.now) return;
    this.now = now;
    this.steps.forEach((word, i) => word.classList.toggle('on', STEPS[i] === now));
  }
}
