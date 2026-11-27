# Turkey Trot — The Great Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/vivid-raven-88/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/vivid-raven-88/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

Entry for [turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01) — make the best turkey escape game.

Thanksgiving is coming, and the farmer is coming faster. Run the turkey from
the farmyard, through the barn and the kitchen, to the forest gate. Dodge the
glowing ovens and the sweeping carving knives, eat corn for points, and hide
behind hay bales to break the farmer's line of sight. He patrols, he chases,
he searches the last place he saw you — and he gets faster in every stage.

## Play

Open `game/index.html` in a desktop browser (served over HTTP, e.g.
`npx serve game`), or run the game from this repository's root:

- **WASD / arrow keys** — run
- **Space or mouse click** — dash (short cooldown)
- **R** — run again after being caught or escaping

HUD shows lives (3 hearts), score, distance in metres, the current stage,
and the dash cooldown. Three lives: the farmer, an oven, or a knife costs
one each.

## Layout

- `game/index.html` — the page: one 1280×720 canvas, no network requests
- `game/src/main.js` — bootstrap, game loop, input, camera, collisions, scenes
- `game/src/world.js` — the farm: stages, obstacles, ovens, knives, corn, gate
- `game/src/turkey.js` — the runaway turkey: run, dash, lives, score
- `game/src/farmer.js` — the farmer: patrol, chase, search, corner
- `game/src/ui.js` — HUD, title screen, escaped / caught screens
- `game/src/audio.js` — WebAudio bleeps (no audio files)
- `game/src/rng.js` — seeded random numbers for the world
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged

## License

MIT — see `LICENSE`.
