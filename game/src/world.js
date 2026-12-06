// RUSTFALL — the sector: ridge bands, rock fields, sites, dust devils.
// One clear job: build KESTREL-4's surface from the fixed seed and answer
// terrain questions (elevation, roughness, storm front) for the other files.

// Hand-placed sites, small seeded jitter applied at build time.
// 6 ridge survey targets, 3 ice sample sites, 1 lost probe, 1 anomaly, 1 base.
const SITE_DEFS = [
  { id: 'base',    name: 'HOME BASE',       kind: 'base',    x: 110,  y: 300, value: 0 },
  { id: 'ridge1',  name: 'COPPER SPINE',    kind: 'ridge',   x: 330,  y: 140, value: 25 },
  { id: 'ridge2',  name: 'EMBER MESA',      kind: 'ridge',   x: 520,  y: 420, value: 25 },
  { id: 'ridge3',  name: 'VERMILION BUTTE', kind: 'ridge',   x: 700,  y: 150, value: 25 },
  { id: 'ridge4',  name: 'OCHRE CREST',     kind: 'ridge',   x: 880,  y: 380, value: 25 },
  { id: 'ridge5',  name: 'RUSTFALL RIDGE',  kind: 'ridge',   x: 1040, y: 170, value: 25 },
  { id: 'ridge6',  name: 'SABLE TOR',       kind: 'ridge',   x: 1150, y: 430, value: 25 },
  { id: 'ice1',    name: 'FROST HOLLOW',    kind: 'ice',     x: 430,  y: 250, value: 60 },
  { id: 'ice2',    name: 'GLACIER CUT',     kind: 'ice',     x: 820,  y: 250, value: 60 },
  { id: 'ice3',    name: 'PALE BASIN',      kind: 'ice',     x: 1010, y: 300, value: 60 },
  { id: 'probe',   name: 'LOST PROBE K-7',  kind: 'probe',   x: 1180, y: 110, value: 0 },
  { id: 'anomaly', name: 'WHISPER VENT',    kind: 'anomaly', x: 640,  y: 500, value: 100 },
];

// Ridge bands: layered silhouettes that also drive slope drain.
// Each band is a wavy horizontal line; elevation peaks on the band.
const RIDGE_BANDS = [
  { y0: 110, amp: 26, freq: 0.0042, phase: 0.7, width: 60, height: 1.0 },
  { y0: 240, amp: 34, freq: 0.0031, phase: 2.1, width: 74, height: 0.8 },
  { y0: 390, amp: 30, freq: 0.0037, phase: 4.4, width: 66, height: 0.9 },
  { y0: 500, amp: 22, freq: 0.0050, phase: 1.2, width: 52, height: 0.7 },
];

function buildWorld(rng) {
  const sites = SITE_DEFS.map(function (d) {
    return {
      id: d.id, name: d.name, kind: d.kind, value: d.value,
      x: d.x + (d.kind === 'base' ? 0 : jitter(rng, 14)),
      y: d.y + (d.kind === 'base' ? 0 : jitter(rng, 12)),
      revealed: d.kind === 'base',
      surveyed: false,
      drilled: false,
      drills: 0, // ice sites hold 2 veins; every other site holds 1
      flash: 0, // discovery flash timer, drawn by render.js
    };
  });

  // Rock fields: collision circles, kept clear of sites and base.
  const rocks = [];
  let guard = 0;
  while (rocks.length < CFG.ROCK_COUNT && guard++ < 800) {
    const x = rngRange(rng, 40, CFG.MAP_W - 40);
    const y = rngRange(rng, 40, CFG.MAP_H - 40);
    let clear = true;
    for (const s of sites) {
      if (Math.hypot(x - s.x, y - s.y) < 78) { clear = false; break; }
    }
    if (clear) rocks.push({ x: x, y: y, r: rngRange(rng, 9, 19) });
  }

  // Dust devils: drifting hazards that push the rover and hurt its hull.
  const devils = [];
  // Kept well clear of every site (esp. the probe) so no drill spot is
  // camped by a devil shoving the rover while it tries to work.
  const devilStarts = [[340, 470], [560, 80], [1000, 480]];
  for (let i = 0; i < CFG.DEVIL_COUNT; i++) {
    const a = rngRange(rng, 0, Math.PI * 2);
    devils.push({
      x: devilStarts[i][0], y: devilStarts[i][1],
      vx: Math.cos(a) * CFG.DEVIL_SPEED,
      vy: Math.sin(a) * CFG.DEVIL_SPEED,
      spin: rngRange(rng, 2, 4) * (rng() < 0.5 ? -1 : 1),
      phase: rngRange(rng, 0, Math.PI * 2),
    });
  }

  return { sites: sites, rocks: rocks, devils: devils, rng: rng };
}

// Elevation at a map point, 0..~1. Peaks on ridge bands, dips in ice basins.
function elevationAt(x, y) {
  let e = 0;
  for (const b of RIDGE_BANDS) {
    const cy = b.y0 + Math.sin(x * b.freq + b.phase) * b.amp;
    const d = (y - cy) / b.width;
    e += b.height * Math.exp(-d * d);
  }
  // Ice basins sit low.
  e -= 0.25 * Math.exp(-(Math.pow(x - 430, 2) + Math.pow(y - 250, 2)) / 9000);
  e -= 0.25 * Math.exp(-(Math.pow(x - 820, 2) + Math.pow(y - 250, 2)) / 9000);
  e -= 0.25 * Math.exp(-(Math.pow(x - 1010, 2) + Math.pow(y - 300, 2)) / 9000);
  return e;
}

// Rough ground: inside a rock field (near any rock) the rover works harder.
function roughAt(world, x, y) {
  for (const r of world.rocks) {
    if (Math.hypot(x - r.x, y - r.y) < r.r + 46) return true;
  }
  return false;
}

// Nearest site to a point, optionally filtered by kind.
function nearestSite(world, x, y, kind) {
  let best = null, bestD = Infinity;
  for (const s of world.sites) {
    if (kind && s.kind !== kind) continue;
    const d = Math.hypot(x - s.x, y - s.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return { site: best, dist: bestD };
}

// Dust-storm front x at a given elapsed time (seconds). Sweeps right to left.
function stormFrontX(elapsed) {
  return CFG.STORM_START_X - (CFG.STORM_START_X / CFG.STORM_SECONDS) * elapsed;
}

// True when a map point is already inside the storm wall.
function inStorm(x, elapsed) { return x > stormFrontX(elapsed); }

