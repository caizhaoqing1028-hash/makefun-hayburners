# Hayburners

**Mow your own racing line. Burn the hay.**

[![Best kart racer game](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![Rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/caizhaoqing1028-hash/makefun-hayburners/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![Reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/caizhaoqing1028-hash/makefun-hayburners/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

![First lap on Harvest Mile: Burl, three tenths behind with hay burning out of both pipes, slides through the standing wheat and leaves a lane of his own. Ahead of him Cobb, stung in the lead, goes round his one loop, and Potts draws level](screenshots/1-cover.jpg)

Every summer the valley roads grow over. On race day eight scarecrows roll out karts with a mowing
reel on the nose, and whoever drives somewhere first cuts the road open for everybody else.

## The one rule

**What you cut stays cut.** Standing growth is slow, but it fills your hay rack. Mown ground is
fast, but it gives you nothing.

- **The racing line does not exist on lap one.** The field mows it. After that you choose at every
  bend: ride the lane for speed, or mow the growth beside it for hay.
- **Drift to mow wide, let go to burn.** The longer the drift, the more bales burn, up to three.
  With an empty rack the engine only coughs.
- **The first bale is yours before the start.** Hold the drift key while the lamps count and it
  smoulders; let go on "Mow!" and you leave the line on fire. Too early and it has smoked away.
- **Every bale is a choice: burn it, or drop it.** A bale kicked off the rack lies in the lane behind
  you, ringed in your colour. Whoever runs into it stumbles, but a kart on fire goes straight through
  and burns the longer for it. The same hay is the leader's speed and the leader's wall.
- **The leader pays the drag, the chasers ride the lane.** That is the whole catch-up. No kart has a
  hidden top speed.
- **Shortcuts are overgrown gaps in the hedge.** No sign points at them, but the flowers in
  them (violet in the valley, yellow gorse on the moor) grow nowhere else. The first one through loses time and finds a wide deck hanging inside; from then on
  the gap is open to everybody.
- **A hit throws you round exactly once.** Your reel mows a crop circle while you go, and the hay is yours.

## Drive

| | Keys | Pad |
|---|---|---|
| Drive, brake | W S or up, down | A, B |
| Steer | A D or left, right | stick |
| Hop and drift, let go to burn hay | hold Space or Shift in a bend | shoulders |
| Flame start | hold Space under the lamps, let go on "Mow!" | shoulders |
| Drop a bale behind you | Q | d-pad down |
| Use an item (hold brake: drop it behind you) | E, X or a click | X |
| Look behind | hold C | Y |
| Low or high camera | V | |
| Sound, pause | M, Esc | start |

Runs in a desktop browser with nothing to install and no network:

```
node serve.ts        # then open http://localhost:8080
```

## Four fields, one cup

| Track | Light | What changes the growth by itself | Gaps to find |
|---|---|---|---|
| Long Meadow | late sun | a flock grazes across the road | 2 |
| Harvest Mile | noon | a combine trundles round the lap and leaves a clean road behind it | 2 |
| Lantern Fen | blue hour | sprinklers bring your lane back | 2 |
| Cinder Moor | sundown | one line of heath fire walks across the whole map and leaves bare ash behind it | 2 |

On the moor the fire is also your match: **drive through it and every bale on the rack is lit at once.**
In front of it is the last hay, behind it is only speed, and on the last lap it stands across the last
straight. So the race is decided by who still has hay to burn when they get there.

Each field makes its signs of what grows or lies there: daisied pickets, feed sacks with wheat, paper
lanterns, slate with embers in the cracks. They always hang in the same places and read the same way:
who is where and how many seconds back, what everybody holds, how fast you are, how much hay is left
to burn, and which gaps you have not found yet.

The choice itself is written on the road: on the first lap, and again on the way home, one board hangs
over the cut lane (**+16 km/h**) and one over the growth that still stands (**+ hay**). In a drift the
bales that would burn light up one by one, so you see what letting go is worth. Nothing in the game
points at a shortcut before you have found it; once you are through, the headline counts the places it
won you and the seconds it saves, and those seconds are measured (`tests/gaps.test.js`).

Race one field, all four for the cup, or take a **time trial**: nobody else on the road, so every lane
is your own, and the ghost of your best race drives beside you.

## What you find in the hoops

| Item | You see it coming | The way out |
|---|---|---|
| Roller, a loose round bale | it rumbles down the mown lane | steer into standing growth, which stops it |
| Bramble seed | a ring on the ground for a second | go round it |
| Bees | they hum round you for almost a second | mow something fresh, growth hides you |
| Rain cloud | it hangs in the sky over the leader | leave the lane it is watering |
| Wide deck | the reel folds out to three widths | it opens a road for everyone behind |

## How it is built

Plain ES modules and three.js, no build step. The race itself (`race/`, `karts/`, `growth/`,
`items/`, `rivals/`, `track/`) knows nothing about drawing or sound: it steps sixty times a second
from a seed, so a race can be run again exactly, in the browser or in a test. `scene/`, `hud/`,
`menus/` and `sound/` watch it. All sound is made while you play.

```
node --test tests/*.test.js
```

The tests run whole races on all four tracks, see that everybody gets past the combine, let go of
the first bale too early, on the word and too late, time every gap closed and open against the road,
drive through the heath fire with a full rack and an empty one,
measure both ways through the big bends, turn a struck kart round and check it comes out where it
went in, run karts into dropped bales with and without fire, race a kart against its own ghost, and
drive laps backwards to see that nobody is paid for it.

[DESIGN.md](DESIGN.md) tells how the idea was chosen. [ASSETS.md](ASSETS.md) lists what is in the
game folder: every model is baked by the Blender scripts in `art/`.

Made for the [best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600) bounty
on make.fun. MIT licence.
