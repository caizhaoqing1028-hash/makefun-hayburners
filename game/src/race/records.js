// Best laps, best races and the gaps a player has found, kept in the browser between visits.
const KEY = 'hayburners-records';

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}

export class Records {
  constructor() {
    this.all = read();
  }

  of(trackId) {
    return { lap: 0, race: 0, wins: 0, found: [], ...this.all[trackId] };
  }

  /** Keeps what was better than before; says which of the two it was. */
  keep(trackId, { lap, race, place, found }) {
    const old = this.of(trackId);
    const news = { lap: old.lap === 0 || lap < old.lap, race: old.race === 0 || race < old.race };
    this.all[trackId] = {
      lap: news.lap ? lap : old.lap,
      race: news.race ? race : old.race,
      wins: old.wins + (place === 1 ? 1 : 0),
      found: found.map((f, i) => f || old.found[i] === true),
    };
    try {
      localStorage.setItem(KEY, JSON.stringify(this.all));
    } catch {
      // A browser that keeps nothing still races.
    }
    return news;
  }
}
