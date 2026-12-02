# Seasonkeeper

A cozy-but-tense gardening game for the make.fun bounty
[Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200).

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Robekk/makefun-best-gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Robekk/makefun-best-gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

## The game

You keep a cottage garden of 24 soil beds through Spring, Summer and Autumn —
12 days each, about 35 seconds a day. Plant seeds from the pouch
(**Sproutleaf**, fast and cheap; **Sunmelon**, slow and golden; **Frostberry**,
rich but frost kills it bare), water them with the can (refill at the well),
and click a ripe crop to harvest it into the basket for coins.

The twist is the **forecast ribbon**: it honestly shows today, tomorrow and
the day after. Rain waters every bed free. Frost kills ripe crops left bare —
unless you spend 8 coins stretching a row cover over the bed first. Aphid
clouds drift in from the east hedge and eat crops unless you flick them away.

**Goal:** raise 300 coins before Autumn ends. Win and *the valley is fed* —
or winter comes hungry.

## Play it

Open `game/index.html` in a desktop browser (or serve `game/` with any static
file server). Mouse-first; keys `1` `2` `3` pick seeds, `W` the watering can,
`C` the row cover, `E` ends the day.

## Layout

- `game/index.html` + `game/style.css` — the page and its frame
- `game/js/layout.js` — where everything sits on the field
- `game/js/crops.js` — the three crops: costs, growth, prices, stages
- `game/js/weather.js` — seeded weather and the honest forecast queue
- `game/js/seasons.js` — the calendar: three seasons, twelve days each
- `game/js/beds.js` — soil, moisture, growth, rain and frost
- `game/js/pests.js` — the aphid clouds
- `game/js/audio.js` — WebAudio sounds, no audio files
- `game/js/render.js` — all canvas drawing: garden, panels, screens
- `game/js/main.js` — state, input, the day cycle
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with the kit's `buildDossier`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
