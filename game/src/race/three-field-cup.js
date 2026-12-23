// Three fields, one table of points. Each next grid is the last result turned upside down.
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

export class ThreeFieldCup {
  constructor(tracks, drivers) {
    this.tracks = tracks;
    this.at = 0;
    this.points = new Map(drivers.map((d) => [d.id, 0]));
    this.grid = drivers;
  }

  get track() {
    return this.tracks[this.at];
  }

  get last() {
    return this.at === this.tracks.length - 1;
  }

  score(order) {
    order.forEach((driver, i) => this.points.set(driver.id, this.points.get(driver.id) + POINTS[i]));
    this.grid = [...order].reverse();
  }

  next() {
    this.at += 1;
  }

  table() {
    const names = [...this.points.keys()];
    return names.sort((a, b) => this.points.get(b) - this.points.get(a)).map((id) => ({ id, points: this.points.get(id) }));
  }
}
