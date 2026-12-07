# Best Soccer Game

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Bungsuu11jore7/best-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Bungsuu11jore7/best-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete, original 2D soccer game that plays offline in a desktop browser
from static files — an entry for the
[make.fun "Make the best soccer game" bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

## The game

Two teams on a marked pitch, a ball with real physics, a scoreboard and a
match clock, and a match that ends with a full-time result screen. You play
the red team against a blue AI team: pass, press, shoot, manage stamina,
and beat the clock.

- **Pitch:** striped grass, touchlines, halfway line, centre circle, penalty
  boxes, corner arcs, and two goals.
- **Depth:** passing to the best teammate, pressing and tackling, aimed
  shooting (shots rise), and a stamina bar — sprinting drains it, and tired
  players run slower.
- **Feel:** passes travel, shots rise with a shrinking shadow, and the crowd
  jumps and cheers with a "GOAL!" banner whenever someone scores.
- **Controls:** WASD or arrow keys to move, J or Space to pass, K or Shift to
  shoot, mouse click to pass or shoot toward the click. R restarts after
  full time.

## Run

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network, just static
files under `game/`.

## Structure

- `game/index.html` — page shell and canvas
- `game/src/config.js` — pitch, teams, and tuning constants
- `game/src/random.js` — seeded RNG for reproducible scenes
- `game/src/input.js` — keyboard and mouse input
- `game/src/physics.js` — ball movement, friction, and goal detection
- `game/src/ai.js` — opponent AI and teammate positioning
- `game/src/render.js` — pitch, players, ball, crowd, and HUD drawing
- `game/src/shots.js` — deterministic staged scenes (`?shot=start|play|goal|end&seed=N`)
- `game/src/main.js` — game loop and match state machine
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`
- `vendor/makefun-game.ts` — the make.fun library, copied from the kit unchanged

Referral code: 6wtj6288

## License

MIT — see [LICENSE](LICENSE).
