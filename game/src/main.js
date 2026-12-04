// VOIDLIGHT — Deep Survey
// main.js — one job: the loop, the state machine, the input, and the
// deterministic ?shot= states the screenshots are taken from.
// Phases: title → flying → won / lost. A shot param freezes the game into a
// fixed, seeded frame so every screenshot is a real, reproducible render.

// ---------------------------------------------------------------- state

function createGame() {
  const world = generateSector(VL_CONFIG.seed);
  return {
    phase: 'title', // title | flying | won | lost
    world,
    ship: createShip(world.home.x, world.home.y),
    scan: createScan(),
    log: createLog(),
    input: { up: false, down: false, left: false, right: false },
    waypoint: null,
    selectedSite: null,
    elapsed: 0,
    animTime: 0,
    credits: 0,
    surveyedCount: 0,
    surveyDone: false,
    artifacts: { beacon: false, jumpCore: false, fuelScoop: false },
    flash: 0,
    shake: 0,
    banner: null,
    score: 0,
    loseReason: '',
    shotMode: false,
    shot: 0,
    _refuelLogged: false,
    _alarmPlayed: false,
  };
}

let game = createGame();

// Final score: discoveries + survey credits + fuel left + time left.
function computeScore(g) {
  const timeLeft = Math.max(0, Math.ceil(VL_CONFIG.stormSeconds - g.elapsed));
  return (
    g.surveyedCount * VL_CONFIG.discoveryScore +
    g.credits +
    Math.ceil(g.ship.fuel) * VL_CONFIG.winFuelBonus +
    timeLeft * VL_CONFIG.winTimeBonus
  );
}

function endGame(g, won, loseReason) {
  if (g.phase === 'won' || g.phase === 'lost') return;
  g.phase = won ? 'won' : 'lost';
  g.loseReason = loseReason || '';
  g.score = computeScore(g);
  g.waypoint = null;
  AudioEngine.setThrust(false);
  if (won) {
    logAdd(g, 'JUMP GATE REACHED — survey delivered. Final score ' + g.score + '.', 'win', true);
    AudioEngine.winJingle();
  } else {
    logAdd(g, loseReason, 'warn', true);
    AudioEngine.loseJingle();
  }
}

function startGame() {
  game = createGame();
  game.phase = 'flying';
  game.shotMode = false;
  logAdd(game, 'VOIDLIGHT launched from HOMESTEAD DOCK.', 'info');
  logAdd(game, 'Survey ' + VL_CONFIG.surveyTargets + ' targets, then reach the JUMP GATE.', 'info');
  logAdd(game, 'Solar storm arrives in T-' + fmtClock(VL_CONFIG.stormSeconds).slice(2) + '. Move.', 'warn');
  AudioEngine.ensure();
}

// ---------------------------------------------------------------- update

function update(g, dt) {
  if (g.phase === 'title' || g.phase === 'won' || g.phase === 'lost') {
    g.animTime += dt;
    if (g.flash > 0) g.flash = Math.max(0, g.flash - dt * 1.6);
    if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 22);
    return;
  }
  g.elapsed += dt;
  g.animTime += dt;
  if (g.flash > 0) g.flash = Math.max(0, g.flash - dt * 1.6);
  if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 22);
  if (g.banner) {
    g.banner.ttl -= dt;
    if (g.banner.ttl <= 0) g.banner = null;
  }

  // The storm arrives: the run is over.
  if (g.elapsed >= VL_CONFIG.stormSeconds) {
    endGame(g, false, 'THE STORM ARRIVED — the sector is gone.');
    return;
  }
  // One alarm as the last minute starts.
  if (
    VL_CONFIG.stormSeconds - g.elapsed <= VL_CONFIG.stormWarningSec &&
    !g._alarmPlayed
  ) {
    g._alarmPlayed = true;
    AudioEngine.alarm();
    logAdd(g, 'WARNING — storm front one minute out. Finish or run.', 'warn', true);
  }

  updateShip(g, dt);
  updateScan(g, dt);
}

// ---------------------------------------------------------------- shots
//
// ?shot=1..4 loads a deterministic state, frozen in time, so the four
// screenshots are real renders of the game's own code and reproducible:
// the same seed, the same numbers, the same frame, on any machine.

function baseShotWorld() {
  const g = createGame();
  g.shotMode = true;
  g.animTime = 0; // frozen: twinkles, pulses and flames never move between runs
  return g;
}

function applyShot(n) {
  const g = baseShotWorld();
  g.shot = n;

  if (n === 1) {
    // 1-start.jpg — the cover: title over the full star map, ship at home,
    // HUD with fuel, credits and log all visible.
    g.phase = 'title';
    g.animTime = 1.6;
    g.elapsed = 0;
    g.ship.fuel = VL_CONFIG.fuelMax;
    g.ship.angle = -Math.PI / 2;
    logAdd(g, 'VOIDLIGHT launched from HOMESTEAD DOCK.', 'info');
    logAdd(g, 'Survey 8 targets, then reach the JUMP GATE.', 'info');
    logAdd(g, 'Solar storm arrives in T-05:00. Move.', 'warn');
  } else if (n === 2) {
    // 2-play.jpg — mid-flight: thrusting toward THALASSA, scan pulse
    // expanding, fuel dropping, log with discoveries already in it.
    g.phase = 'flying';
    g.animTime = 3.2;
    g.elapsed = 96;
    const th = siteByName(g.world, 'THALASSA');
    th.revealed = true;
    const veskar = siteByName(g.world, 'VESKAR');
    veskar.revealed = true;
    veskar.surveyed = true;
    const azure = siteByName(g.world, 'AZURE DEEP');
    azure.revealed = true;
    azure.surveyed = true;
    g.surveyedCount = 2;
    g.credits = 360;
    g.ship.x = 330;
    g.ship.y = 200;
    g.ship.vx = 120;
    g.ship.vy = -60;
    g.ship.angle = Math.atan2(-60, 120);
    g.ship.fuel = 62;
    g.ship.thrusting = true;
    g.waypoint = { x: th.x, y: th.y };
    g.selectedSite = th;
    for (let i = 0; i < 14; i++) {
      g.ship.particles.push({
        x: 330 - i * 7,
        y: 200 + i * 3.5,
        vx: -90,
        vy: 45,
        life: 0.45 - i * 0.02,
        maxLife: 0.45,
        size: 2.5,
      });
    }
    g.scan.active = true;
    g.scan.x = g.ship.x;
    g.scan.y = g.ship.y;
    g.scan.radius = 150;
    g.scan.cooldown = 0.4;
    logAdd(g, 'VOIDLIGHT launched from HOMESTEAD DOCK.', 'info');
    logAdd(g, 'DISCOVERY — VESKAR (BARREN WORLD)  +120 cr', 'discovery', false);
    logAdd(g, 'DISCOVERY — AZURE DEEP (OCEAN WORLD)  +240 cr', 'discovery', false);
    logAdd(g, 'SCAN — THALASSA: OCEAN WORLD  [SURVEY TARGET]', 'scan');
  } else if (n === 3) {
    // 3-discovery.jpg — the moment of a discovery: the artifact revealed,
    // fanfare flash, banner, highlighted log entry.
    g.phase = 'flying';
    g.animTime = 6.5;
    g.elapsed = 161;
    const beacon = siteByName(g.world, 'ANCIENT BEACON');
    beacon.revealed = true;
    beacon.surveyed = true;
    for (const s of g.world.sites) s.revealed = true;
    const veskar = siteByName(g.world, 'VESKAR');
    veskar.surveyed = true;
    const th = siteByName(g.world, 'THALASSA');
    th.surveyed = true;
    const hollow = siteByName(g.world, 'THE HOLLOW');
    hollow.surveyed = true;
    g.surveyedCount = 4;
    g.credits = 960;
    g.artifacts.beacon = true;
    g.ship.x = beacon.x - 62;
    g.ship.y = beacon.y + 48;
    g.ship.vx = 0;
    g.ship.vy = 0;
    g.ship.angle = Math.atan2(beacon.y - g.ship.y, beacon.x - g.ship.x);
    g.ship.fuel = 71;
    g.selectedSite = beacon;
    g.flash = 0.55;
    g.banner = {
      lines: ['ARTIFACT DISCOVERED', 'ANCIENT BEACON — all sites revealed'],
      accent: '#b06fd6',
      ttl: 999,
    };
    logAdd(g, 'DISCOVERY — VESKAR (BARREN WORLD)  +120 cr', 'discovery', false);
    logAdd(g, 'DISCOVERY — THALASSA (OCEAN WORLD)  +240 cr', 'discovery', false);
    logAdd(g, 'DISCOVERY — THE HOLLOW (RUIN FIELD)  +240 cr', 'discovery', false);
    logAdd(g, 'DISCOVERY — ANCIENT BEACON (ARTIFACT)  +480 cr', 'discovery', true);
    logAdd(g, 'ARTIFACT — ANCIENT BEACON: Reveals every site in the sector at once.', 'discovery', true);
    logAdd(g, 'The Beacon lights the whole sector — every site revealed.', 'info');
  } else if (n === 4) {
    // 4-end.jpg — the end screen: survey complete, gate reached, final score
    // and the discovery summary.
    g.phase = 'won';
    g.animTime = 9.0;
    g.elapsed = 231;
    for (const s of g.world.sites) {
      s.revealed = true;
      if (s.target) s.surveyed = true;
    }
    g.surveyedCount = 8;
    g.credits = 2040;
    g.surveyDone = true;
    g.world.gate.active = true;
    g.artifacts.beacon = true;
    g.artifacts.jumpCore = true;
    g.ship.x = g.world.gate.x - 6;
    g.ship.y = g.world.gate.y + 8;
    g.ship.vx = 0;
    g.ship.vy = 0;
    g.ship.angle = -Math.PI / 4;
    g.ship.fuel = 41;
    g.score = computeScore(g);
    logAdd(g, 'DISCOVERY — ANCIENT BEACON (ARTIFACT)  +480 cr', 'discovery', false);
    logAdd(g, 'DISCOVERY — WHISPER ANOMALY (ANOMALY)  +360 cr', 'discovery', false);
    logAdd(g, 'SURVEY COMPLETE — 8 targets mapped. REACH THE JUMP GATE.', 'win', true);
    logAdd(g, 'JUMP GATE REACHED — survey delivered. Final score ' + g.score + '.', 'win', true);
  }
  return g;
}

// ---------------------------------------------------------------- input

function keyName(e) {
  const k = e.key;
  if (k === 'ArrowUp' || k === 'w' || k === 'W') return 'up';
  if (k === 'ArrowDown' || k === 's' || k === 'S') return 'down';
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') return 'left';
  if (k === 'ArrowRight' || k === 'd' || k === 'D') return 'right';
  return null;
}

function canvasPos(canvas, e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  };
}

function wireInput(canvas) {
  window.addEventListener('keydown', (e) => {
    const dir = keyName(e);
    if (dir) {
      game.input[dir] = true;
      e.preventDefault();
      AudioEngine.ensure();
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      AudioEngine.ensure();
      if (game.phase === 'flying') startScan(game);
      return;
    }
    if (e.key === 'Enter') {
      AudioEngine.ensure();
      if (game.phase === 'title') startGame();
      return;
    }
    if (e.key === 'r' || e.key === 'R') {
      if (game.phase === 'won' || game.phase === 'lost') startGame();
      return;
    }
    if (e.key === 'm' || e.key === 'M') {
      AudioEngine.ensure();
      AudioEngine.toggleMute();
    }
  });
  window.addEventListener('keyup', (e) => {
    const dir = keyName(e);
    if (dir) game.input[dir] = false;
  });
  canvas.addEventListener('click', (e) => {
    AudioEngine.ensure();
    if (game.phase === 'title') {
      startGame();
      return;
    }
    if (game.phase !== 'flying') return;
    const p = canvasPos(canvas, e);
    if (p.x > VL_CONFIG.mapWidth) return; // clicks on the HUD panel do nothing
    // Clicking a site inspects it; clicking empty space sets a waypoint.
    let clicked = null;
    for (const site of game.world.sites) {
      if (Math.hypot(p.x - site.x, p.y - site.y) < site.radius + 8) {
        clicked = site;
        break;
      }
    }
    if (clicked) {
      game.selectedSite = clicked;
    } else {
      game.selectedSite = null;
      game.waypoint = { x: p.x, y: p.y };
      AudioEngine.waypoint();
    }
  });
}

// ---------------------------------------------------------------- boot

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  wireInput(canvas);

  const params = new URLSearchParams(window.location.search);
  const shot = Number(params.get('shot') || 0);
  if (shot >= 1 && shot <= 4) {
    game = applyShot(shot);
  } else {
    logAdd(game, 'VOIDLIGHT launched from HOMESTEAD DOCK.', 'info');
    logAdd(game, 'Survey 8 targets, then reach the JUMP GATE.', 'info');
    logAdd(game, 'Solar storm arrives in T-05:00. Move.', 'warn');
  }

  // Debug hook for play-testing: window.__VOIDLIGHT__.game, .update, .drawGame.
  window.__VOIDLIGHT__ = { get game() { return game; }, update, drawGame, applyShot, startGame };

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!game.shotMode) update(game, dt);
    drawGame(ctx, game);
  }
  requestAnimationFrame(frame);
}

boot();
