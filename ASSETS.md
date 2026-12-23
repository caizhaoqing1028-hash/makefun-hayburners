# What is in game/ and where it comes from

| Thing | Where | Origin | Licence |
|---|---|---|---|
| Karts, drivers, reels, bales | `game/assets/karts.glb` | modelled for this game by `art/karts.py` and `art/kart_shells.py` in Blender | MIT, as the rest of this repository |
| Trees, fences, gantry, sheep, crows, combine, items | `game/assets/valley.glb` | modelled for this game by `art/valley.py` in Blender | MIT |
| Barn, mills, elevator, stands, boats, the giant straw cock, heron and hare | `game/assets/landmarks.glb` | modelled for this game by `art/landmarks.py` in Blender | MIT |
| Viaduct, standing stones, round tower, crags, pines, the giant scarecrow | `game/assets/moor.glb` | modelled for this game by `art/moor.py` in Blender | MIT |
| Ground, grass, fire, sky, water, enamel, straw | drawn in the browser by `game/src/scene/` | written for this game | MIT |
| Music and every sound | made in the browser by `game/src/sound/` | the four tunes were written for this game | MIT |
| three.js r188 | `game/vendor/three.min.js` | https://threejs.org | MIT, Copyright 2010-2026 three.js authors |
| Alfa Slab One | `game/assets/alfa-slab-one.woff2` | https://fonts.google.com/specimen/Alfa+Slab+One | SIL Open Font License 1.1, `licenses/alfa-slab-one-OFL.txt` |
| Zilla Slab | `game/assets/zilla-slab-600.woff2` | https://fonts.google.com/specimen/Zilla+Slab | SIL Open Font License 1.1, `licenses/zilla-slab-OFL.txt` |

No other pictures, models, sounds or recordings are used.

To bake a model again: `blender -b --factory-startup -P art/karts.py -- <absolute path to game/assets/karts.glb>` (the same for `valley.py`, `landmarks.py` and `moor.py`).
