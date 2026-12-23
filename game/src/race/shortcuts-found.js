// The shortcuts the player has found. No sign points at one: it counts from the moment he drives into it.
export class ShortcutsFound {
  constructor(track) {
    this.seen = track.gaps.map(() => false);
  }

  /** Lets the race know when this kart is in a gap it had not found before. */
  look(kart) {
    if (kart.gap < 0 || this.seen[kart.gap]) return;
    this.seen[kart.gap] = true;
    kart.events.push({ kind: 'found', gap: kart.gap });
  }
}
