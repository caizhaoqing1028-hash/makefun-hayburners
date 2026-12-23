// How the race went, drawn as lines: everybody's place on the grid and after every lap.
// The lines run into the rows of the result table; the player's is thick and lies on top, the others are faint.
const WIDE = 176;
const ROW = 20; // one row of the table
const EDGE = 11;

/** Column by column who stood where: the grid, the end of each lap, and last the order as it is now. */
export function placesByLap(race) {
  const columns = [race.karts.map((kart) => kart.id)];
  for (let lap = 1; lap < race.lapsToRun; lap++) {
    const over = (kart) => (kart.laps.times.length < lap ? 1e9 : kart.laps.times.slice(0, lap).reduce((sum, time) => sum + time, 0));
    columns.push([...race.order].sort((a, b) => over(a) - over(b)).map((kart) => kart.id));
  }
  columns.push(race.order.map((kart) => kart.id));
  return columns;
}

export function drawLapChart(race) {
  const columns = placesByLap(race);
  const x = (column) => EDGE + (column * (WIDE - 2 * EDGE)) / (columns.length - 1);
  const y = (column, id) => (columns[column].indexOf(id) + 0.5) * ROW;
  const step = (x(1) - x(0)) / 2;
  const line = (id) => columns.map((_, c) => (c ? `C${x(c) - step} ${y(c - 1, id)} ${x(c) - step} ${y(c, id)} ${x(c)} ${y(c, id)}` : `M${x(0)} ${y(0, id)}`)).join('') + `H${WIDE}`;
  const mine = race.hero;
  const rivals = race.karts.filter((kart) => kart.id !== mine);
  return `<svg class="chart" viewBox="0 0 ${WIDE} ${ROW * race.karts.length}">
    ${columns.map((_, c) => `<path class="post" d="M${x(c)} 4V${ROW * race.karts.length - 4}"/>`).join('')}
    ${rivals.map((kart) => `<path class="rival" d="${line(kart.id)}" stroke="${kart.driver.paint}"/>`).join('')}
    <path class="rim" d="${line(mine)}"/><path class="mine" d="${line(mine)}" stroke="${race.karts[mine].driver.paint}"/>
    ${columns.map((_, c) => `<circle cx="${x(c)}" cy="${y(c, mine)}" r="7.6" fill="${race.karts[mine].driver.paint}"/>`).join('')}
  </svg>`;
}
