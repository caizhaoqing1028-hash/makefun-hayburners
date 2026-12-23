// Wide deck: both arms fold out for five seconds. Growth cannot slow the kart, brambles are mown,
// and the road it leaves is wide enough for everybody behind.
const SECONDS = 5;

export function foldOutDeck(kart) {
  kart.wideDeck = SECONDS;
  return null;
}
