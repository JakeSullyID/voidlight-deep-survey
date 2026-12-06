# RUSTFALL — Ridge Expedition

[![RUSTFALL](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/JakeSullyID/voidlight-deep-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/JakeSullyID/voidlight-deep-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A 2D rover surface-expedition game for the
[best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
($175, 50 paid). Built fresh for v3 — a new game, not a reskin: rust-red
canyon planet KESTREL-4, a 6-wheel survey rover, and a 300-second dust storm
bearing down on the sector.

## The game

Drive the rover across the canyon floor, survey 6 ridge sites, drill ice
samples and haul them back to HOME BASE, and recover the lost probe K-7.
Complete all 3 mission contracts, then dock at base to win — before the
dust-storm front swallows the sector.

New in v3 (v2 had none of these):

- **HULL damage** — rocks hurt at speed, dust devils shove and damage;
  repair at base for credits. Hull 0 = wrecked.
- **SAMPLES / cargo haul-back** — drill a sample (E), carry it home;
  samples are worth nothing until deposited at base.
- **UPGRADES at base** (keys 1–4 while docked) — Big Battery, Reinforced
  Hull, Long-Range Scanner, Turbo Drill.
- **3 mission contracts with checkmarks** — Ridge Map, Ice Haul, Lost Probe
  (recovering K-7 reveals every site at once).

Battery is the route decision: driving, climbing slopes, rough ground,
scanning and drilling all drain it. Recharge docked at base; a slow solar
trickle helps in daylight. Battery 0, barely moving, nowhere to recharge =
stranded.

## Controls

- **WASD / Arrows** — drive (inertia + drift, suspension bob)
- **Space** — scan pulse (reveals sites, surveys the nearest in range)
- **E** — drill / collect at a site (rover must be near-still)
- **Mouse click** — inspect a site, or set a waypoint on empty ground
- **1–4** — buy upgrades while docked at base
- **Enter** — start · **R** — restart after win/lose · **M** — mute

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Plain static files under `game/` — no build step, no network, no external
files. All art is drawn in code, all sound is synthesized with WebAudio.
Screenshots are deterministic renders of the game's own code via
`?shot=1..4`.

## Files

- `game/index.html` — the page, loads the scripts, 1280×720 canvas
- `game/src/config.js` — every tuning number
- `game/src/random.js` — seeded RNG (same seed, same sector every run)
- `game/src/world.js` — terrain, ridge bands, rock fields, sites, devils
- `game/src/rover.js` — rover physics, battery, hull, cargo, docking
- `game/src/scan.js` — scan pulse, survey, drill, deposit, missions
- `game/src/log.js` — expedition log with T+ timestamps
- `game/src/hud.js` — the rover console bar (battery/hull/credits/cargo/
  missions/minimap/log)
- `game/src/render.js` — canvas drawing (terrain, rover, dust, storm wall)
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/main.js` — loop, state machine, input, `?shot=` states,
  `window.__RUSTFALL__` debug hook
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to the
  output dir and writes `dossier.json` via `vendor/makefun-game.ts`

## License

MIT — see `LICENSE`.
