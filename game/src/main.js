// RUSTFALL — Ridge Expedition: game loop, state machine, input, shots.
// One clear job: own the game object, run it, and expose the debug hook.

// RUSTFALL — Ridge Expedition: a 2D rover surface-expedition game.
// Drive the 6-wheel survey rover across rust-red KESTREL-4, map 6 ridge
// sites, drill ice samples and haul them home, recover the lost probe —
// and finish all 3 contracts before the 300 s dust storm takes the sector.
// Battery is the route decision. Hull is your life. Samples pay only at base.

// ASCII-safe canvas text: the headless font has no glyphs for the em dash,
// middle dot, checkmark or ellipsis, so they render as mojibake. Draw the
// plain-ASCII twin of every string instead (measureText matches fillText).
// Written with \u escapes so the mapping survives any file encoding.
(function () {
  const TWIN = {};
  TWIN['\u2014'] = '-'; TWIN['\u2013'] = '-'; TWIN['\u00B7'] = '|';
  TWIN['\u2713'] = 'x'; TWIN['\u2026'] = '...';
  TWIN['\u2019'] = "'"; TWIN['\u2018'] = "'";
  const RE = new RegExp('[' + Object.keys(TWIN).join('') + ']', 'g');
  const clean = function (s) {
    return String(s).replace(RE, function (c) { return TWIN[c]; });
  };
  const proto = CanvasRenderingContext2D.prototype;
  const fill = proto.fillText;
  proto.fillText = function (text, x, y, maxWidth) {
    return fill.call(this, clean(text), x, y, maxWidth);
  };
  const measure = proto.measureText;
  proto.measureText = function (text) {
    return measure.call(this, clean(text));
  };
})();

function createGame() {
  const rng = makeRng(CFG.SEED);
  const world = buildWorld(rng);
  const floorRng = makeRng(CFG.SEED + 7);
  const patches = [];
  for (let i = 0; i < 90; i++) {
    patches.push({
      x: floorRng() * CFG.MAP_W, y: 470 + floorRng() * (CFG.MAP_H - 470),
      rx: 14 + floorRng() * 40, ry: 4 + floorRng() * 8,
      light: floorRng() < 0.5,
    });
  }
  const game = {
    state: 'title',           // title | driving | won | lost
    time: 0,
    stormElapsed: 0,
    world: world,
    rover: createRover(world),
    scan: createScanState(),
    log: createLog(),
    audio: createAudio(),
    credits: 40,
    surveyedCount: 0,
    depositedIce: 0,
    depositedCount: 0,
    score: 0,
    missions: { ridge: false, ice: false, probe: false, allDone: false },
    probeUplink: false,
    particles: [],
    banner: null,
    shake: 0,
    finalScore: 0,
    loseReason: '',
    floorPatches: patches,
  };
  logAdd(game, 'Expedition RUSTFALL launched — KESTREL-4 sector.', 'info');
  logAdd(game, 'Contracts: survey 6 ridges, haul 4 ice, recover probe K-7.', 'info');
  logAdd(game, 'Dust storm front arrives in 5:00. Drive safe.', 'info');
  return game;
}

let game = createGame();
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const keys = {};

// --- input: keyboard ---
window.addEventListener('keydown', function (e) {
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  if (e.code === 'Enter' && game.state === 'title') startGame();
  if (e.code === 'KeyR' && (game.state === 'won' || game.state === 'lost')) restartGame();
  if (e.code === 'KeyM') {
    game.audio.setMuted(!game.audio.muted);
    logAdd(game, game.audio.muted ? 'Audio muted.' : 'Audio on.', 'info');
  }
  if (game.state !== 'driving') return;
  if (e.code === 'Space') fireScan(game);
  if (e.code === 'KeyE') tryDrill(game);
  if (e.code === 'Digit1') logAdd(game, buyUpgrade(game, 0) || '', 'info');
  if (e.code === 'Digit2') logAdd(game, buyUpgrade(game, 1) || '', 'info');
  if (e.code === 'Digit3') logAdd(game, buyUpgrade(game, 2) || '', 'info');
  if (e.code === 'Digit4') logAdd(game, buyUpgrade(game, 3) || '', 'info');
});
window.addEventListener('keyup', function (e) { keys[e.code] = false; });

// --- input: mouse (click a site to inspect, empty ground = waypoint) ---
canvas.addEventListener('click', function (e) {
  if (game.state !== 'driving') return;
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (CFG.VIEW_W / rect.width);
  const y = (e.clientY - rect.top) * (CFG.VIEW_H / rect.height);
  if (y >= CFG.MAP_H) return;
  const near = nearestSite(game.world, x, y);
  if (near.site && near.dist < 34) {
    const s = near.site;
    if (!s.revealed) logAdd(game, 'Uncharted marker — scan to identify it.', 'info');
    else logAdd(game, s.name + ' — ' + s.kind.toUpperCase() +
      (s.surveyed ? ' (surveyed ✓)' : ' (unsurveyed)') +
      (s.drilled ? ' (drilled)' : ''), 'info');
    return;
  }
  game.rover.waypoint = { x: x, y: y };
});

function startGame() {
  game.audio.init();
  game.state = 'driving';
  logAdd(game, 'Rover rolling — good hunting, surveyor.', 'info');
}

function restartGame() {
  game = createGame();
  window.__RUSTFALL__.game = game;
  startGame();
}

function readInput() {
  return {
    fwd: !!(keys['KeyW'] || keys['ArrowUp']),
    back: !!(keys['KeyS'] || keys['ArrowDown']),
    left: !!(keys['KeyA'] || keys['ArrowLeft']),
    right: !!(keys['KeyD'] || keys['ArrowRight']),
  };
}

// --- the loop ---
let lastT = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;
  update(dt);
  drawGame(ctx, game);
  drawHud(ctx, game);
  requestAnimationFrame(frame);
}

function update(dt) {
  if (game.state === 'title') { game.time += dt; return; }
  if (game.state === 'won' || game.state === 'lost') {
    game.time += dt;
    game.audio.engine(0, false);
    return;
  }
  // Driving.
  game.time += dt;
  game.stormElapsed += dt;
  if (game.stormElapsed >= CFG.STORM_SECONDS) {
    endGame(game, 'lost', 'The dust storm swallowed the sector.');
    return;
  }
  updateRover(game, readInput(), dt);
  updateScan(game, dt);
  updateDrill(game, dt);
  updateDevils(game, dt);
  updateParticles(game, dt);
  for (const s of game.world.sites) s.flash = Math.max(0, s.flash - dt);
  if (game.banner) {
    game.banner.t -= dt;
    if (game.banner.t <= 0) game.banner = null;
  }
  game.shake = Math.max(0, game.shake - dt * 22);
  game.audio.engine(game.rover.speed, true);
  // Win check: all contracts done + docked at base.
  if (missionsComplete(game) && game.rover.docked) winGame(game);
}

function updateDevils(game, dt) {
  for (const d of game.world.devils) {
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    // Slow wander + bounce off the map edges.
    d.vx += Math.sin(game.time * 0.4 + d.phase) * 6 * dt;
    d.vy += Math.cos(game.time * 0.3 + d.phase) * 6 * dt;
    const sp = Math.hypot(d.vx, d.vy) || 1;
    d.vx = d.vx / sp * CFG.DEVIL_SPEED;
    d.vy = d.vy / sp * CFG.DEVIL_SPEED;
    if (d.x < 30 || d.x > CFG.MAP_W - 30) d.vx *= -1;
    if (d.y < 30 || d.y > CFG.MAP_H - 30) d.vy *= -1;
    d.x = Math.max(30, Math.min(CFG.MAP_W - 30, d.x));
    d.y = Math.max(30, Math.min(CFG.MAP_H - 30, d.y));
  }
}

function updateParticles(game, dt) {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) game.particles.splice(i, 1);
  }
}

// --- deterministic screenshot states (?shot=1..4) ---
function applyShot(n) {
  const g = game;
  if (n === 1) {
    // COVER: title banner up, rover at base, full map revealed, console alive.
    g.state = 'driving';
    g.time = 42; g.stormElapsed = 42;
    for (const s of g.world.sites) s.revealed = true;
    const ridge = g.world.sites.filter(function (s) { return s.kind === 'ridge'; });
    ridge[0].surveyed = true; ridge[1].surveyed = true; ridge[2].surveyed = true;
    g.surveyedCount = 3;
    g.credits = 120;
    g.rover.cargo = [
      { type: 'ice', value: 60, site: 'FROST HOLLOW' },
      { type: 'rock', value: 25, site: 'COPPER SPINE' },
    ];
    g.rover.battery = 92; g.rover.hull = 100;
    g.banner = { text: 'SURVEYED: EMBER MESA', t: 99 };
    logAdd(g, 'Surveyed EMBER MESA +15 cr.', 'find');
    logAdd(g, 'Sample secured: FROST HOLLOW (ICE, worth 60 cr at base).', 'find');
    logAdd(g, 'Revealed: RUSTFALL RIDGE (RIDGE).', 'find');
    return;
  }
  if (n === 2) {
    // MID-DRIVE: rover rolling with dust trail, scan pulse expanding.
    g.state = 'driving';
    g.time = 128; g.stormElapsed = 128;
    for (const s of g.world.sites) s.revealed = true;
    g.world.sites.filter(function (s) { return s.kind === 'ridge'; }).slice(0, 4)
      .forEach(function (s) { s.surveyed = true; });
    g.surveyedCount = 4;
    g.credits = 145;
    g.rover.x = 620; g.rover.y = 300; g.rover.heading = 0.15;
    g.rover.vx = 120; g.rover.vy = 18; g.rover.speed = 121;
    g.rover.battery = 61; g.rover.hull = 88;
    g.scan.pulse = { r: 150, max: scanMax(g) };
    for (let i = 0; i < 14; i++) {
      g.particles.push({
        kind: 'dust', x: 620 - i * 9, y: 300 - i * 1.4 + (i % 3) * 4 - 4,
        vx: -20, vy: 0, life: 0.9 - i * 0.05, max: 0.9, size: 5 + (i % 4),
      });
    }
    logAdd(g, 'Surveyed VERMILION BUTTE +15 cr.', 'find');
    logAdd(g, 'Surveyed OCHRE CREST +15 cr.', 'find');
    logAdd(g, 'Scan complete — nothing new in range.', 'info');
    return;
  }
  if (n === 3) {
    // THE DRILL: rover drilling an ice sample, dust burst, devil nearby.
    g.state = 'driving';
    g.time = 186; g.stormElapsed = 186;
    for (const s of g.world.sites) s.revealed = true;
    g.world.sites.filter(function (s) { return s.kind === 'ridge'; }).slice(0, 5)
      .forEach(function (s) { s.surveyed = true; });
    g.surveyedCount = 5;
    g.depositedIce = 2; g.depositedCount = 3;
    g.credits = 210;
    const ice = g.world.sites.find(function (s) { return s.id === 'ice2'; });
    g.rover.x = ice.x + 30; g.rover.y = ice.y + 12;
    g.rover.vx = 0; g.rover.vy = 0; g.rover.speed = 0; g.rover.heading = -2.6;
    g.rover.drilling = { site: ice, t: 1.2, dur: 2.0 };
    g.rover.battery = 54; g.rover.hull = 76;
    g.rover.cargo = [
      { type: 'ice', value: 60, site: 'FROST HOLLOW' },
      { type: 'ice', value: 60, site: 'PALE BASIN' },
      { type: 'rock', value: 25, site: 'COPPER SPINE' },
    ];
    g.world.devils[0].x = 900; g.world.devils[0].y = 300;
    for (let i = 0; i < 12; i++) {
      g.particles.push({
        kind: 'dust', x: g.rover.x + 20 + (i % 4) * 8 - 12, y: g.rover.y + 10 + (i % 3) * 6 - 6,
        vx: (i % 5) * 8 - 16, vy: -14 - (i % 4) * 6,
        life: 0.7, max: 0.7, size: 5 + (i % 4),
      });
    }
    g.banner = { text: 'DRILLING — GLACIER CUT', t: 99 };
    logAdd(g, 'Drilling GLACIER CUT...', 'info');
    logAdd(g, 'Deposited 3 samples +145 cr (2 ice).', 'find');
    logAdd(g, 'Hull hit — dust devil (-5).', 'bad');
    return;
  }
  if (n === 4) {
    // THE WIN: all 3 contracts done, rover docked at base, final score.
    g.state = 'driving';
    g.time = 212; g.stormElapsed = 212;
    for (const s of g.world.sites) { s.revealed = true; if (s.kind !== 'base') s.surveyed = true; }
    g.surveyedCount = 11;
    g.depositedIce = 4; g.depositedCount = 7;
    g.missions = { ridge: true, ice: true, probe: true, allDone: true };
    g.probeUplink = true;
    g.credits = 480;
    g.rover.x = g.world.sites[0].x + 40; g.rover.y = g.world.sites[0].y + 10;
    g.rover.vx = 0; g.rover.vy = 0; g.rover.speed = 0;
    g.rover.battery = 63; g.rover.hull = 91; g.rover.docked = true;
    g.rover.upgrades = { battery: true, hull: false, scanner: true, drill: true };
    logAdd(g, 'CONTRACT COMPLETE: RIDGE MAP — all 6 ridge sites surveyed.', 'find');
    logAdd(g, 'CONTRACT COMPLETE: ICE HAUL — 4 ice samples delivered.', 'find');
    logAdd(g, 'PROBE K-7 RECOVERED — PROBE UPLINK: every site revealed!', 'find');
    logAdd(g, 'ALL CONTRACTS COMPLETE — return to HOME BASE and dock to win!', 'find');
    winGame(g);
    return;
  }
}

// --- debug hook: play-tests and screenshots drive the game through this ---
window.__RUSTFALL__ = {
  get game() { return game; },
  update: update,
  drawGame: function () { drawGame(ctx, game); drawHud(ctx, game); },
  applyShot: applyShot,
  startGame: startGame,
  restartGame: restartGame,
  driveTo: function (x, y) { game.rover.waypoint = { x: x, y: y }; },
  teleport: function (x, y) {
    game.rover.x = x; game.rover.y = y;
    game.rover.vx = 0; game.rover.vy = 0; game.rover.speed = 0;
    game.rover.waypoint = null;
  },
  scanNow: function () { fireScan(game); },
  drillNow: function () { tryDrill(game); },
  buy: function (i) { return buyUpgrade(game, i); },
};

// Boot: read ?shot=N, then run the loop.
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) {
  game.audio.muted = true;
  startGame();
  applyShot(parseInt(shotParam, 10) || 1);
  // Freeze the frame: render once, no rAF drift, so the shot is reproducible.
  drawGame(ctx, game);
  drawHud(ctx, game);
} else {
  requestAnimationFrame(frame);
}
