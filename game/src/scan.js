// VOIDLIGHT — Deep Survey
// scan.js — one job: the scan pulse — reveal sites, survey them, resolve discoveries.
// A scan answers: the pulse expands, sites inside it light up with their true
// kind, and the nearest site in range is surveyed and written to the log.

function createScan() {
  return { active: false, x: 0, y: 0, radius: 0, cooldown: 0 };
}

function scanReach(game) {
  return VL_CONFIG.scanRadius + (game.artifacts.jumpCore ? 120 : 0);
}

function startScan(game) {
  const scan = game.scan;
  if (game.phase !== 'flying') return false;
  if (scan.cooldown > 0) return false;
  if (game.ship.fuel < VL_CONFIG.scanFuelCost) {
    logAdd(game, 'SCAN FAILED — not enough fuel for a pulse.', 'warn');
    return false;
  }
  game.ship.fuel -= VL_CONFIG.scanFuelCost;
  scan.active = true;
  scan.x = game.ship.x;
  scan.y = game.ship.y;
  scan.radius = 0;
  scan.cooldown = VL_CONFIG.scanCooldownSec;
  AudioEngine.ping();
  surveyNearest(game);
  return true;
}

function updateScan(game, dt) {
  const scan = game.scan;
  if (scan.cooldown > 0) scan.cooldown -= dt;
  // Close approach reveals a site without a scan: flying up to a planet
  // and looking at it is its own reward.
  for (const site of game.world.sites) {
    if (site.revealed) continue;
    const d = Math.hypot(site.x - game.ship.x, site.y - game.ship.y);
    if (d <= site.radius + 58) {
      site.revealed = true;
      const type = VL_SITE_TYPES[site.kind];
      logAdd(
        game,
        'CLOSE APPROACH — ' + site.name + ': ' + type.label + (site.target ? '  [SURVEY TARGET]' : ''),
        'scan',
      );
    }
  }
  if (!scan.active) return;
  scan.radius += VL_CONFIG.scanPulseSpeed * dt;
  // Reveal every site the ring has passed: a scan answers, visibly.
  for (const site of game.world.sites) {
    if (site.revealed) continue;
    const d = Math.hypot(site.x - scan.x, site.y - scan.y);
    if (d <= scan.radius + site.radius) {
      site.revealed = true;
      const type = VL_SITE_TYPES[site.kind];
      logAdd(
        game,
        'SCAN — ' + site.name + ': ' + type.label + (site.target ? '  [SURVEY TARGET]' : ''),
        'scan',
      );
    }
  }
  if (scan.radius >= scanReach(game)) scan.active = false;
}

// The nearest surveyable site inside survey range gets surveyed by the scan.
// Stations and gas giants are for fuel, not for the survey.
function surveyNearest(game) {
  let best = null;
  let bestD = Infinity;
  for (const site of game.world.sites) {
    if (site.surveyed) continue;
    if (site.kind === 'station' || site.kind === 'gas') continue;
    const d = Math.hypot(site.x - game.ship.x, site.y - game.ship.y);
    if (d < VL_CONFIG.surveyRange && d < bestD) {
      best = site;
      bestD = d;
    }
  }
  if (best) resolveSurvey(game, best);
}

function resolveSurvey(game, site) {
  site.surveyed = true;
  site.revealed = true;
  const tier = VL_SITE_TYPES[site.kind].value;
  const credits = VL_CONFIG.creditsPerSurvey * tier;
  game.credits += credits;
  game.surveyedCount += 1;
  game.flash = 1;
  game.shake = 9;
  AudioEngine.chime();
  logAdd(
    game,
    'DISCOVERY — ' + site.name + ' (' + VL_SITE_TYPES[site.kind].label + ')  +' + credits + ' cr',
    'discovery',
    true,
  );

  // Artifacts change the plan: each one grants an ability that re-routes you.
  if (site.artifact) {
    const key = site.artifact;
    game.artifacts[key] = true;
    const art = VL_ARTIFACTS[key];
    logAdd(game, 'ARTIFACT — ' + art.name + ': ' + art.effect, 'discovery', true);
    if (key === 'beacon') {
      for (const s of game.world.sites) s.revealed = true;
      logAdd(game, 'The Beacon lights the whole sector — every site revealed.', 'info');
    }
  }

  if (game.surveyedCount >= VL_CONFIG.surveyTargets && !game.surveyDone) {
    game.surveyDone = true;
    game.world.gate.active = true;
    AudioEngine.winJingle();
    logAdd(game, 'SURVEY COMPLETE — ' + game.surveyedCount + ' targets mapped. REACH THE JUMP GATE.', 'win', true);
  }
}
