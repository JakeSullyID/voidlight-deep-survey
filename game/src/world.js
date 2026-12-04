// VOIDLIGHT — Deep Survey
// world.js — one job: build the sector.
// Sites, home station, jump gate, stars and the storm front, all from the
// fixed seed in config.js, so the map you learn is the map you fly.

// Hand-placed anchor positions with a seeded jitter: the map reads well in
// every frame (no two sites on top of each other, no site under the HUD),
// and the layout is identical on every load. The first eight are the
// survey targets; the last four are utility and bonus finds.
const VL_SITE_DEFS = [
  { kind: 'barren', name: 'VESKAR', x: 150, y: 150, target: true },
  { kind: 'ocean', name: 'THALASSA', x: 430, y: 105, target: true },
  { kind: 'ruins', name: 'RUIN OF KETH', x: 665, y: 150, target: true },
  { kind: 'artifact', name: 'ANCIENT BEACON', x: 765, y: 385, target: true },
  { kind: 'ocean', name: 'AZURE DEEP', x: 300, y: 330, target: true },
  { kind: 'barren', name: 'EMBER MOON', x: 135, y: 465, target: true },
  { kind: 'ruins', name: 'THE HOLLOW', x: 520, y: 480, target: true },
  { kind: 'anomaly', name: 'WHISPER ANOMALY', x: 705, y: 600, target: true },
  { kind: 'station', name: 'ORPHEUS STATION', x: 240, y: 625, target: false },
  { kind: 'gas', name: 'GOLIATH', x: 480, y: 645, target: false },
  { kind: 'anomaly', name: 'PALE SIGNAL', x: 825, y: 245, target: false },
  { kind: 'moon', name: 'DUST RING', x: 335, y: 565, target: false },
];

// Which site grants which artifact when surveyed.
const VL_ARTIFACT_SITES = {
  'ANCIENT BEACON': 'beacon',
  'WHISPER ANOMALY': 'jumpCore',
  'PALE SIGNAL': 'fuelScoop',
};

function generateSector(seed) {
  const rng = makeRng(seed);
  const cfg = VL_CONFIG;

  const sites = VL_SITE_DEFS.map((def, i) => {
    const type = VL_SITE_TYPES[def.kind];
    const radius =
      def.kind === 'gas' ? 46 : def.kind === 'station' ? 26 : rngInt(rng, 19, 29);
    // Pre-rolled terrain detail: craters, seas and ridges drawn from this,
    // so each planet keeps the same face in every frame and every screenshot.
    const detail = [];
    const specks = def.kind === 'gas' ? 7 : rngInt(rng, 5, 9);
    for (let s = 0; s < specks; s++) {
      detail.push({
        dx: rngRange(rng, -0.6, 0.6),
        dy: rngRange(rng, -0.6, 0.6),
        r: rngRange(rng, 0.08, 0.28),
        shade: rng(),
      });
    }
    return {
      id: i,
      kind: def.kind,
      name: def.name,
      x: def.x + rngRange(rng, -8, 8),
      y: def.y + rngRange(rng, -8, 8),
      radius,
      value: type.value,
      target: def.target,
      artifact: VL_ARTIFACT_SITES[def.name] || null,
      revealed: false,
      surveyed: false,
      detail,
    };
  });

  // The starfield behind the map: 150 stars, seeded, twinkling on animTime.
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: rngRange(rng, 0, cfg.mapWidth),
      y: rngRange(rng, 0, cfg.mapHeight),
      r: rngRange(rng, 0.5, 1.9),
      tw: rngRange(rng, 0, Math.PI * 2),
      warm: rng() < 0.25,
    });
  }

  // A few soft nebula blobs for depth, seeded so they never move.
  const nebulae = [];
  for (let i = 0; i < 5; i++) {
    nebulae.push({
      x: rngRange(rng, 60, cfg.mapWidth - 60),
      y: rngRange(rng, 60, cfg.mapHeight - 60),
      r: rngRange(rng, 120, 220),
      hue: rngPick(rng, ['46, 80, 160', '90, 50, 140', '30, 90, 110']),
    });
  }

  return {
    sites,
    stars,
    nebulae,
    home: { x: 70, y: 620, name: 'HOMESTEAD DOCK' },
    gate: { x: 832, y: 58, name: 'JUMP GATE', active: false },
  };
}

// Where the storm front sits: it starts off the right edge and sweeps left
// across the map as the countdown runs out. At 0 it has swallowed the sector.
function stormFrontX(elapsedSeconds) {
  const cfg = VL_CONFIG;
  const progress = Math.min(1, Math.max(0, elapsedSeconds / cfg.stormSeconds));
  return cfg.mapWidth * (1 - progress) + 40;
}

function siteByName(world, name) {
  return world.sites.find((s) => s.name === name);
}

// How far along the survey is: targets surveyed / targets total.
function surveyProgress(world) {
  const targets = world.sites.filter((s) => s.target);
  return {
    done: targets.filter((s) => s.surveyed).length,
    total: targets.length,
  };
}
