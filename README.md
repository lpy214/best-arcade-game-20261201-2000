# NOVA SALVAGE

[![Make the best arcade game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/lpy214/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/lpy214/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

NOVA SALVAGE is an original top-down arcade game: fly a salvage skiff through
a debris field, blast splitting rocks, grab glowing salvage pods to chain a
combo multiplier, and survive escalating waves with three lives. It runs
entirely from static files in `game/`, with keyboard and mouse controls,
synthesized sound effects, and no network requests.

## Play

Open `game/index.html` in a desktop browser (or serve the `game/` folder with
any static server). WASD or arrow keys fly the ship, the mouse aims, and
click or Space fires. P pauses, M mutes, R restarts instantly.

## Run locally

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

## Layout

- `game/` — the playable game: `index.html` plus `src/` (config, seeded
  random, synthesized audio, input, world rules, rendering, screenshot scenes)
- `screenshots/` — real renders of the game: title, play, combo chain, game over
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` and
  writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Built with

Built for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000)
bounty on [make.fun](https://make.fun). Try make.fun yourself with my referral
link: https://make.fun/r/g0cnq9c3
