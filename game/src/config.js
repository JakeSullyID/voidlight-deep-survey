// RUSTFALL — Ridge Expedition: every tuning number lives here.
// One clear job: the game's balance, so a retune never touches logic.
const CFG = {
  // Canvas and layout
  VIEW_W: 1280,
  VIEW_H: 720,
  MAP_W: 1280,
  MAP_H: 560,
  CONSOLE_Y: 560,
  CONSOLE_H: 160,

  // World
  SEED: 20261206,
  STORM_SECONDS: 300,          // dust-storm front swallows the sector
  STORM_START_X: 1700,         // front starts off-screen right, sweeps left
  DEVIL_COUNT: 3,
  ROCK_COUNT: 26,

  // Rover
  ROVER_RADIUS: 14,
  ACCEL: 300,                  // px/s^2 forward thrust
  REVERSE_ACCEL: 170,
  MAX_SPEED: 155,
  MAX_REVERSE: 62,
  DRAG: 0.55,                  // per-second velocity damping
  TURN_RATE: 2.6,              // rad/s at full speed, scaled by speed
  DOCK_RADIUS: 74,             // distance to base that counts as docked

  // Battery (0-100) — the route decision
  BATTERY_MAX: 100,
  BATTERY_BIG_MAX: 140,        // with Big Battery upgrade
  DRAIN_DRIVE: 0.30,           // per second while moving
  DRAIN_SLOPE_MAX: 0.34,       // extra per second climbing hard
  DRAIN_ROUGH: 0.22,           // extra per second in rock fields
  DRAIN_IDLE: 0.02,
  DRAIN_SCAN: 2,               // flat cost per scan pulse
  DRAIN_DRILL: 0.6,            // per second while drilling
  SOLAR_TRICKLE: 0.08,         // per second in daylight, battery > 0
  STORM_DRAIN_MULT: 2,         // battery drain doubles inside the storm
  RECHARGE_RATE: 12,           // per second while docked at base
  STRANDED_GRACE: 4,           // seconds at 0 battery, barely moving, undocked

  // Hull (0-100) — new in v3, v2 had nothing like it
  HULL_MAX: 100,
  ROCK_HIT_BASE: 3,            // hull lost on a hard rock hit
  ROCK_HIT_SPEED: 70,          // speed above this hurts on impact
  ROCK_HIT_COOLDOWN: 1.5,      // seconds before the same rock can hurt again
  DEVIL_HIT: 5,                // hull lost on dust-devil contact
  DEVIL_HIT_COOLDOWN: 2.0,     // seconds between devil hits
  REPAIR_RATE: 5,              // hull per second while docked
  REPAIR_COST_PER_HULL: 0.5,   // credits per hull point repaired

  // Cargo and samples — the haul-back loop v2 lacked
  CARGO_MAX: 6,
  CARGO_TURBO_MAX: 7,          // with Turbo Drill upgrade
  DRILL_TIME: 2.0,             // seconds to drill a sample
  DRILL_TIME_TURBO: 1.0,
  DRILL_RANGE: 54,             // must be this close to a site to drill
  DRILL_MAX_SPEED: 10,         // must be near-still to drill
  SAMPLE_VALUE_ICE: 60,
  SAMPLE_VALUE_ROCK: 25,
  SAMPLE_VALUE_ANOMALY: 100,

  // Scan — the pulse that answers
  SCAN_RADIUS: 260,
  SCAN_RADIUS_LONG: 380,       // with Long-Range Scanner upgrade
  SCAN_SPEED: 540,             // px/s the pulse expands
  SCAN_COOLDOWN: 1.2,          // seconds between pulses
  SURVEY_CREDITS: 15,          // credits for surveying a site

  // Missions — the 3 contracts
  ICE_NEEDED: 4,               // ice samples to deposit for contract 2
  RIDGE_TOTAL: 6,

  // Upgrades (keys 1-4 while docked at base)
  UPGRADES: [
    { key: '1', name: 'BIG BATTERY', desc: '+40 max battery', cost: 80 },
    { key: '2', name: 'REINFORCED HULL', desc: 'damage halved', cost: 100 },
    { key: '3', name: 'LONG-RANGE SCANNER', desc: '+120 scan radius', cost: 90 },
    { key: '4', name: 'TURBO DRILL', desc: 'drill 2x faster, +1 cargo', cost: 70 },
  ],

  // Score
  SCORE_SURVEY: 100,           // per surveyed site
  SCORE_BATTERY: 2,            // per battery point left at the win
  SCORE_STORM_SECOND: 1,       // per second of storm left at the win
  SCORE_DEPOSIT: 50,           // per deposited sample

  // Dust devils
  DEVIL_RADIUS: 30,
  DEVIL_SPEED: 26,
  DEVIL_PUSH: 60,              // px/s^2 shove on the rover
};
