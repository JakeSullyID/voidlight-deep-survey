# VOIDLIGHT — Deep Survey

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/JakeSullyID/voidlight-deep-survey/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/JakeSullyID/voidlight-deep-survey/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

An original 2D top-down space exploration game, entered in the
[best space exploration game bounty](https://make.fun/c/best-space-exploration-game-20261204-1200)
on make.fun. You are the survey ship VOIDLIGHT, mapping a procedurally
generated sector before a solar storm arrives.

## How to play

- **Survey 8 targets, then reach the jump gate.** Scanning reveals a site's
  true kind; a close scan surveys it, banks credits, and writes the discovery
  to the log.
- **Fuel is the route decision.** Every thrust burns fuel. Refuel by docking
  slow at ORPHEUS STATION or your home dock — or skim GOLIATH the gas giant,
  slowly, while the storm hurries.
- **The storm is the clock.** A solar storm sweeps the sector on a 5-minute
  countdown. Finish the survey and reach the gate before it arrives.
- **Discoveries change the plan.** Artifacts grant abilities: the Ancient
  Beacon reveals every site, the Jump Core extends scan reach and speed,
  the Fuel Scoop doubles gas-giant scooping.
- **Lose** by running dry and adrift, or by letting the storm arrive first.

## Controls

| Input | Does |
| --- | --- |
| WASD / arrow keys | Thrust (burns fuel, ship drifts with inertia) |
| SPACE | Scan pulse — reveals sites, surveys the nearest in range |
| Mouse click on a site | Inspect it in the HUD |
| Mouse click on empty space | Set a waypoint — the ship steers there |
| ENTER | Launch from the title screen |
| R | Fly again after a win or a loss |
| M | Mute / unmute |

## Scoring

Final score when you reach the gate: **100 per surveyed site + survey
credits + 2 per fuel left + 1 per second of storm left.** A fast, thrifty
survey beats a slow, wasteful one.

## Run it

No build step, no dependencies, no network. All art is drawn in code on a
canvas and all sound is synthesized with WebAudio.

```sh
node serve.ts
# open http://localhost:8080 in a desktop browser
```

Deterministic screenshot states (real renders of the game's own code, seeded):

- `http://localhost:8080/?shot=1` — title over the full star map, ship at home
- `http://localhost:8080/?shot=2` — mid-flight, thrusting, scan pulse expanding
- `http://localhost:8080/?shot=3` — the artifact discovery moment
- `http://localhost:8080/?shot=4` — survey complete, jump gate reached, final score

## Source layout

One clear job per file, named for what it does:

```
game/
  index.html        the page: canvas + HUD shell, loads the scripts
  src/
    config.js       tuning constants (fuel burn, storm timer, site counts)
    random.js       seeded RNG — deterministic sectors + screenshot states
    world.js        sector generation (sites, types, positions, storm front)
    ship.js         ship physics (thrust, drift, fuel burn, docking)
    scan.js         scan pulse, site reveal, discovery resolution
    log.js          discovery log (entries, timestamps, rendering)
    hud.js          HUD (fuel gauge, credits, timer, log panel, artifacts)
    render.js       canvas drawing (starfield, planets, ship, particles)
    audio.js        synthesized WebAudio (thrust hum, scan ping, chime)
    main.js         game loop, state machine, input, ?shot= states
main.ts             hand-in program: copies game/ + screenshots/ to /output,
                    writes /output/dossier.json via vendor/makefun-game.ts
vendor/
  makefun-game.ts   the kit's copy, unchanged
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Runs twice byte-identical. Screenshots live in `screenshots/` (1280×720).

## License

MIT — see [LICENSE](LICENSE).
