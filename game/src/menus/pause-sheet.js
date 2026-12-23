// Esc or P stops the race where it stands.
import { hangSign } from '../hud/land-signs.js';

export class PauseSheet {
  constructor(root) {
    this.root = root;
    this.up = false;
  }

  open({ land, muted, onBack, onAgain, onLeave, onMute }) {
    this.up = true;
    this.root.innerHTML = `
      <section class="sheet">
        <h2>Engine off</h2>
        <button class="back">Back to it</button>
        <button class="again">Start over</button>
        <button class="mute">${muted ? 'Sound on' : 'Sound off'}</button>
        <button class="leave">Leave the race</button>
        <p><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows drive. Hold <kbd>Space</kbd> in a bend to drift, let go to burn hay. <kbd>Q</kbd> drops a bale behind you instead. <kbd>E</kbd> uses an item, <kbd>S</kbd>+<kbd>E</kbd> throws it behind. Hold <kbd>C</kbd> to look back, <kbd>V</kbd> changes the view.</p>
      </section>`;
    hangSign(this.root.querySelector('.sheet'), land, 2);
    const act = { back: onBack, again: onAgain, leave: onLeave };
    this.root.onclick = (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.classList.contains('mute')) button.textContent = onMute() ? 'Sound on' : 'Sound off';
      else act[button.className]();
    };
  }

  close() {
    this.up = false;
    this.root.onclick = null;
    this.root.innerHTML = '';
  }
}
