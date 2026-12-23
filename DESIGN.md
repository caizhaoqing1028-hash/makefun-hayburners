# Hayburners — design

**Mow your own racing line. Burn the hay.**

Every summer the valley roads grow over. On race day eight scarecrows roll out karts with a
spinning reel on the nose, and whoever drives there first cuts the road open for everyone.

## The one rule

> **What you cut stays cut.** Uncut growth is slow but fills your hay rack. Cut ground is fast but gives nothing.

Everything else hangs off that rule:

| Part of the race | What the rule does to it |
|---|---|
| Racing line | The good line does not exist on lap 1. The field mows it. On lap 2 you may ride it (fast, no hay) or mow beside it (slower, hay). |
| Drift | A sideways kart mows a wider swath, so a drift through fresh growth is the quickest way to load hay. Letting go burns bales as boost. No hay, no boost. |
| Hay | Every bale is a choice. Burn it for speed, or kick it off the rack into the lane, where it trips whoever follows. A kart on fire goes straight through and burns the longer, so the answer to a wall of hay is hay. |
| Leading | The leader opens the road, so the leader pays the drag. The chasers ride the lane. That is the catch-up, and it is honest: no hidden speed for anybody. |
| Items | They act on the growth: a roller follows the cut lane, bees lose you in tall growth, a rain cloud regrows the lane, a wide deck opens a road. |
| Shortcuts | They are overgrown gaps, and only there do violet flowers grow. The first kart through loses time; after that the gap is open to all, on this lap and every later one. Every gap passes one row of hoops by and has a wide deck hanging inside, so the short way also chooses your item for you. |

## Five directions, one kept

1. **Mown road (kept).** Karts cut the road they race on. Cover: a drifting kart peels a bright
   stripe out of deep grass while rivals run in the stripes behind it. Greens, straw gold, enamel karts.
2. **Travelling shade.** Solar karts, the sun moves each lap, light is speed. Dropped: on a still
   picture shade reads as weather, not as a rule.
3. **Breaking ice.** Every pass cracks a plate, the third pass sinks it. Dropped: the road gets
   worse all race, so the last lap is about surviving instead of flying; crumbling floors are familiar.
4. **Post and rope.** Karts hook posts to swing round bends. Strong single picture, but the laps
   are all alike once you know the posts, and nothing ties it to shortcuts.
5. **Tide road.** The sea drops each lap and bares new sand. Dropped: the clock changes the track,
   not the drivers.

Why 1: take every word off the cover and it still says "they are mowing the track". Every lap
differs because eight drivers changed it. And it is the one I want another lap of: lap 3 on a lane
you cut yourself is the reward.

## Feel targets

- Throttle to 95 % of top speed in about 3 s; a lap is about 33 to 50 s; a race is 3 laps.
- The start is the first drift key of the race: stoked under the lamps and let go on "Mow!", the bale
  on the rack burns for 0.7 s. Let go early and it is lost, late and it stays for the first bend.
- Mown ground 1.00 of top speed, growth on the road 0.84, wild growth in a gap 0.44.
- Drift: hop on press, body angle held by the stick, three charge steps that show in the colour of
  the sparks at the rear wheels, release burns up to that many bales.
- A hit is one small loop, once, back to where it began, and then a short shield.

## What the player reads

The picture belongs to the race, so everything written stands at the edge and has one question to answer:

| Sign | Question |
|---|---|
| the order, with heads | who is in front, by how many seconds, and what may come flying from whom |
| the dial | how fast is the ground I am on: wild growth, standing growth, cut lane, burning hay |
| the rack | how many bales can I burn or drop |
| the map | which lanes are cut by now, and how many shortcuts are still a question mark |

Places and reading never change from field to field. What the signs are made of does: a picket fence
with daisies in the meadow, tied feed sacks and wheat at Harvest Mile, lit paper lanterns in the fen,
slate with heath fire in its cracks on the moor. The ring round the item is a wreath of the same things,
and an empty hand shows the key that will use the next one. `hud/land-signs.js` paints them all, no
picture files.

The rule has to be seen on the ground as well. Standing growth reaches the axles, the reel leaves short
stubble combed the way it went, and a warning on the ground stands up as a low fence of light, because
from a driver's seat a flat ring is only a line.

## Drivers

Scarecrows whose heads are things found in a shed. Each has a coachwork to match, so a kart is known
by its outline before its colour:

| Driver | Head | Kart |
|---|---|---|
| Burl, red | sack and straw hat | old tractor |
| Potts, blue | flowerpot | window box |
| Gourdon, purple | pumpkin | pumpkin patch |
| Pail, white | bucket | milk churns |
| Nip, pink | turnip | a turnip with its leaves on |
| Skep, yellow | beehive | hives and honey |
| Rosie, teal | watering can | watering can with a spout |
| Cobb, orange | corn cob | husks |

## What you find in the hoops

Every pickup shows the thing itself, never a mystery box.

| Item | Sign before it lands | Answer |
|---|---|---|
| Roller: a big round bale that rolls down the mown lane | rumble, its size, it keeps to the lane | steer into standing growth |
| Bramble seed: a thicket jumps up across the lane | a ring on the ground for a second | go round |
| Bees: chase the kart ahead | hum, then they hang round the kart | mow something fresh for a second and a half |
| Rain cloud: hangs over the leader and grows the lane back | the cloud itself, seen from everywhere | leave the lane it waters |
| Wide deck: three widths of reel, no drag | the arms fold out | it opens a road for everyone behind |

Nobody is dealt better things for being behind: a hoop shows what it holds and anybody may take it.
What helps the chasers is what the things do. Rain falls on the leader, bees fly to the kart ahead,
a roller runs down the lane in front. Each one is a chance and not a win, because leaving the lane
answers most of them.

## Tracks: each has one thing that changes the growth by itself

1. **Long Meadow**, late sun: a flock of sheep crosses and grazes. Gaps: Rabbit Run, Old Gate.
2. **Harvest Mile**, noon in the wheat: a combine rolls round the lap and leaves a road as wide as
   its header. Gaps: Miller's Cut, Goldfinch Row.
3. **Lantern Fen**, blue hour: sprinklers swing over the road and grow the lane back. Gaps: The Eel
   Path, Heron Steps.

4. **Cinder Moor**, sundown in the heather: one line of heath fire walks across the whole map, once a race,
   as fast as the leader drives. In front of it is hay, behind it bare ash: quick, and nothing to mow.
   Whoever drives through it has every bale on the rack lit at once, so the bend before the fire is
   for filling the rack and not for burning it. On the last lap it stands across the last straight.
   Gaps: Adder Gill, The Peat Cut.

A **time trial** takes the seven others off the road. Lap 1 mows the line, laps 2 and 3 are driven on it,
and the ghost of the best race so far runs alongside: one more lap, and I can be faster.

Measured by `tests/gaps.test.js`, in seconds against the same stretch of road already mown:

| Gap | First one through | Once open |
|---|---|---|
| Rabbit Run | +0.8 | -1.6 |
| Old Gate | +1.0 | -1.4 |
| Miller's Cut | +1.3 | -1.0 |
| Goldfinch Row | +0.4 | -1.0 |
| The Eel Path | +0.6 | -1.3 |
| Heron Steps | +0.8 | -0.8 |
| Adder Gill | +0.5 | -1.3 |
| The Peat Cut | +0.7 | -1.6 |

## Where each criterion is proved

| Named in the criteria | Where to see it |
|---|---|
| track, items, lap counter | picture 1: the wheat with the first two lanes in it, bees, a wide deck and a rain cloud hanging in their hoops, bees in hand, LAP 1/3 |
| karts on a grid | picture 2: eight karts in chalked boxes behind the chequered line, none hidden by another, all eight by name, the count at 3 and the race in seven words under it, the dial and the empty hand faded out |
| a finish you can cross first | picture 4: Burl over the chequers first at 2:10.87, Pail still on them, 0.06 s behind |
| lines worth learning, comebacks | picture 1: the leader's lane and the one Burl is cutting beside it, 0.2 s apart, with what that is worth on the next lap in one short sentence; picture 3: from 8th to 1st through one gap; picture 4: the chart of the race, from 8th on the grid to 1st |
| shortcuts you find by trying | picture 3: Burl out of the gap in the hedge that he has just cut open, 8th to 1st, the others beside him on the long way round, and the seconds it saves; one gap found under the map, one still a question mark; pictures 1 and 2: two question marks under the map, for what has not been found; picture 4: one found, by name, and the clue to the other |
| drift, boost | picture 1: Burl broadside with a bale burning out of both pipes; picture 3: the sparks of a drift that is worth one bale so far; picture 4: hay burning as he crosses the line |
| hits spin exactly once | in play, not in these four: the kart goes round once, its reel mows the circle, and nothing can touch it for a while after (`karts/spin-once.js`, `tests/one-loop.test.js`) |
| clear edges, karts by colour, items read before they hit | all four |
| source split by job | `race/`, `karts/`, `growth/`, `items/`, `rivals/`, `track/` first |
