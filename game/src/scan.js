// RUSTFALL — scan, survey, drill, deposit, missions.
// One clear job: everything the rover LEARNS and HAULS, and the 3 contracts.

function createScanState() {
  return {
    pulse: null,        // { r, max } while a scan pulse expands
    cooldown: 0,
    pulseHit: {},       // site ids the current pulse already passed
  };
}

function scanMax(game) { return scanRadius(game.rover); }

// Fire a scan pulse (Space). Costs battery, expands, reveals, then surveys.
function fireScan(game) {
  const s = game.scan;
  if (game.state !== 'driving') return;
  if (s.cooldown > 0 || s.pulse) return;
  if (game.rover.battery <= CFG.DRAIN_SCAN) {
    logAdd(game, 'Not enough battery to scan.', 'bad');
    return;
  }
  game.rover.battery -= CFG.DRAIN_SCAN;
  s.pulse = { r: 12, max: scanMax(game) };
  s.pulseHit = {};
  game.audio.ping();
}

// One scan step: expand the pulse, reveal sites it passes, survey on close.
function updateScan(game, dt) {
  const s = game.scan;
  s.cooldown = Math.max(0, s.cooldown - dt);
  if (!s.pulse) return;
  const p = s.pulse;
  p.r += CFG.SCAN_SPEED * dt;
  const r = game.rover;
  for (const site of game.world.sites) {
    const d = Math.hypot(site.x - r.x, site.y - r.y);
    if (d <= p.r && !s.pulseHit[site.id]) {
      s.pulseHit[site.id] = true;
      if (!site.revealed) {
        site.revealed = true;
        site.flash = 1.2;
        logAdd(game, 'Revealed: ' + site.name + ' (' + site.kind.toUpperCase() + ').', 'find');
        game.audio.chime();
      }
    }
  }
  if (p.r >= p.max) {
    // The pulse answers: survey the nearest revealed, unsurveyed site in range.
    let best = null, bestD = Infinity;
    for (const site of game.world.sites) {
      if (site.kind === 'base' || site.surveyed) continue;
      const d = Math.hypot(site.x - r.x, site.y - r.y);
      if (d <= p.max && d < bestD) { bestD = d; best = site; }
    }
    if (best) surveySite(game, best);
    else logAdd(game, 'Scan complete — nothing new in range.', 'info');
    s.pulse = null;
    s.cooldown = CFG.SCAN_COOLDOWN;
  }
}

function surveySite(game, site) {
  site.surveyed = true;
  site.flash = 1.6;
  game.credits += CFG.SURVEY_CREDITS;
  game.surveyedCount++;
  game.score += CFG.SCORE_SURVEY;
  logAdd(game, 'Surveyed ' + site.name + ' +' + CFG.SURVEY_CREDITS + ' cr.', 'find');
  game.banner = { text: 'SURVEYED: ' + site.name, t: 2.2 };
  game.audio.chime();
  checkMissions(game);
}

// Start drilling at the nearest drillable site (E). Rover must be near-still.
function tryDrill(game) {
  const r = game.rover;
  if (game.state !== 'driving') return;
  if (r.drilling) return;
  if (r.speed > CFG.DRILL_MAX_SPEED) {
    logAdd(game, 'Stop the rover to drill.', 'bad');
    return;
  }
  const near = nearestSite(game.world, r.x, r.y);
  if (!near.site || near.dist > CFG.DRILL_RANGE) {
    logAdd(game, 'No site in drill range — drive closer.', 'info');
    return;
  }
  const site = near.site;
  if (site.kind === 'base') {
    logAdd(game, 'Nothing to drill at HOME BASE.', 'info');
    return;
  }
  if (site.drilled) {
    logAdd(game, site.name + ' already drilled dry.', 'info');
    return;
  }
  // Ice sites hold 2 veins; every other site holds 1 sample.
  const maxDrills = site.kind === 'ice' ? 2 : 1;
  if ((site.drills || 0) >= maxDrills) {
    logAdd(game, site.name + ' already drilled dry.', 'info');
    return;
  }
  if (site.kind !== 'probe' && r.cargo.length >= cargoMax(r)) {
    logAdd(game, 'Cargo full (' + r.cargo.length + '/' + cargoMax(r) + ') — haul back to base.', 'bad');
    return;
  }
  r.drilling = { site: site, t: 0, dur: drillDuration(r) };
  r.waypoint = null;
  game.audio.drillStart();
  logAdd(game, 'Drilling ' + site.name + '...', 'info');
}

// One drill step: progress, dust burst, then the sample (or the probe).
function updateDrill(game, dt) {
  const r = game.rover;
  if (!r.drilling) return;
  const d = r.drilling;
  d.t += dt;
  // Anchor the rover while the bit bites: dust devils can't shove it off
  // the sample mid-drill.
  r.vx *= Math.exp(-8 * dt);
  r.vy *= Math.exp(-8 * dt);
  r.speed = Math.hypot(r.vx, r.vy);
  // Dust burst while the bit bites.
  if (Math.random() < 0.5) {
    game.particles.push({
      kind: 'dust', x: r.x + (Math.random() - 0.5) * 30, y: r.y + (Math.random() - 0.5) * 30,
      vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 30,
      life: 0.7, max: 0.7, size: 4 + Math.random() * 6,
    });
  }
  if (d.t >= d.dur) finishDrill(game);
}

function finishDrill(game) {
  const r = game.rover;
  const site = r.drilling.site;
  r.drilling = null;
  game.audio.drillStop();
  site.drills = (site.drills || 0) + 1;
  const maxDrills = site.kind === 'ice' ? 2 : 1;
  site.drilled = site.drills >= maxDrills;
  site.flash = 1.6;
  if (site.kind === 'probe') {
    game.missions.probe = true;
    game.probeUplink = true;
    for (const s of game.world.sites) s.revealed = true;
    logAdd(game, 'PROBE K-7 RECOVERED — PROBE UPLINK: every site revealed!', 'find');
    game.banner = { text: 'PROBE UPLINK ONLINE — ALL SITES REVEALED', t: 2.6 };
    game.audio.chime();
    checkMissions(game);
    return;
  }
  const type = site.kind === 'ice' ? 'ice' : (site.kind === 'anomaly' ? 'anomaly' : 'rock');
  r.cargo.push({ type: type, value: site.value, site: site.name });
  logAdd(game, 'Sample secured: ' + site.name + ' (' + type.toUpperCase() + ', worth ' + site.value + ' cr at base).', 'find');
  game.banner = { text: 'SAMPLE SECURED — ' + site.name.toUpperCase(), t: 2.0 };
  game.audio.chime();
}

// Deposit every sample at base: samples are worth nothing until hauled home.
function depositCargo(game) {
  const r = game.rover;
  if (r.cargo.length === 0) return;
  let gained = 0, ice = 0;
  for (const s of r.cargo) {
    gained += s.value;
    game.score += CFG.SCORE_DEPOSIT;
    if (s.type === 'ice') { ice++; game.depositedIce++; }
    game.depositedCount++;
  }
  game.credits += gained;
  logAdd(game, 'Deposited ' + r.cargo.length + ' samples +' + gained + ' cr' +
    (ice > 0 ? ' (' + ice + ' ice).' : '.'), 'find');
  r.cargo = [];
  game.audio.deposit();
  checkMissions(game);
}

// Mission progress + the win check (all 3 contracts, then docked at base).
function missionProgress(game) {
  const ridge = game.world.sites.filter(function (s) {
    return s.kind === 'ridge' && s.surveyed;
  }).length;
  return {
    ridge: ridge, ridgeTotal: CFG.RIDGE_TOTAL,
    ice: game.depositedIce, iceTotal: CFG.ICE_NEEDED,
    probe: game.missions.probe,
  };
}

function missionsComplete(game) {
  const m = missionProgress(game);
  return m.ridge >= m.ridgeTotal && m.ice >= m.iceTotal && m.probe;
}

function checkMissions(game) {
  const m = missionProgress(game);
  if (m.ridge >= m.ridgeTotal && !game.missions.ridge) {
    game.missions.ridge = true;
    logAdd(game, 'CONTRACT COMPLETE: RIDGE MAP — all 6 ridge sites surveyed.', 'find');
    game.banner = { text: 'CONTRACT COMPLETE: RIDGE MAP', t: 2.4 };
  }
  if (m.ice >= m.iceTotal && !game.missions.ice) {
    game.missions.ice = true;
    logAdd(game, 'CONTRACT COMPLETE: ICE HAUL — ' + m.iceTotal + ' ice samples delivered.', 'find');
    game.banner = { text: 'CONTRACT COMPLETE: ICE HAUL', t: 2.4 };
  }
  if (missionsComplete(game) && !game.missions.allDone) {
    game.missions.allDone = true;
    logAdd(game, 'ALL CONTRACTS COMPLETE — return to HOME BASE and dock to win!', 'find');
    game.banner = { text: 'ALL CONTRACTS COMPLETE — RETURN TO BASE', t: 3.0 };
    game.audio.chime();
  }
  if (missionsComplete(game) && game.rover.docked) winGame(game);
}

// Final score: surveys + credits + battery left + storm left + deposits.
function computeScore(game) {
  const stormLeft = Math.max(0, CFG.STORM_SECONDS - game.stormElapsed);
  return Math.round(
    game.surveyedCount * CFG.SCORE_SURVEY +
    game.credits +
    game.rover.battery * CFG.SCORE_BATTERY +
    stormLeft * CFG.SCORE_STORM_SECOND +
    game.depositedCount * CFG.SCORE_DEPOSIT
  );
}

function winGame(game) {
  if (game.state !== 'driving') return;
  game.state = 'won';
  game.finalScore = computeScore(game);
  game.audio.win();
  logAdd(game, 'EXPEDITION COMPLETE — final score ' + game.finalScore + '.', 'find');
}

function endGame(game, state, reason) {
  if (game.state !== 'driving') return;
  game.state = state;
  game.loseReason = reason;
  game.finalScore = computeScore(game);
  game.audio.lose();
  logAdd(game, reason, 'bad');
}

