// VOIDLIGHT — Deep Survey
// ship.js — one job: the survey ship — thrust, drift, fuel, docking, scooping.
// The ship has inertia: thrust changes velocity, velocity carries the ship,
// drag bleeds it off. Fuel is the route decision, so every burn is counted.

function createShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose up: the ship leaves home heading into the sector
    fuel: VL_CONFIG.fuelMax,
    thrusting: false,
    docked: false,
    scooping: false,
    particles: [], // thrust exhaust, drawn by render.js
  };
}

function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

function spawnThrustParticles(ship, dt) {
  // Two or three sparks a frame, spat out behind the nose, fading fast.
  const count = 2 + (Math.random() < 0.5 ? 1 : 0);
  const backX = Math.cos(ship.angle);
  const backY = Math.sin(ship.angle);
  for (let i = 0; i < count; i++) {
    const spread = (Math.random() - 0.5) * 0.6;
    ship.particles.push({
      x: ship.x - backX * 14 + (Math.random() - 0.5) * 6,
      y: ship.y - backY * 14 + (Math.random() - 0.5) * 6,
      vx: -backX * 90 + Math.cos(ship.angle + Math.PI / 2 + spread) * 40,
      vy: -backY * 90 + Math.sin(ship.angle + Math.PI / 2 + spread) * 40,
      life: 0.45,
      maxLife: 0.45,
      size: 2 + Math.random() * 2.5,
    });
  }
  if (ship.particles.length > 120) ship.particles.splice(0, ship.particles.length - 120);
}

function updateShipParticles(ship, dt) {
  for (const p of ship.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  ship.particles = ship.particles.filter((p) => p.life > 0);
}

// Docking: slow and close to a station or home dock refuels the ship.
// Scooping: close to the gas giant trickles fuel in — but the storm hurries
// while you skim, so it is a trade, not a free lunch.
function updateShipServices(game, dt) {
  const ship = game.ship;
  const station = siteByName(game.world, 'ORPHEUS STATION');
  const giant = siteByName(game.world, 'GOLIATH');
  const speed = shipSpeed(ship);

  const nearStation =
    station &&
    Math.hypot(ship.x - station.x, ship.y - station.y) < station.radius + 26;
  const nearHome =
    Math.hypot(ship.x - game.world.home.x, ship.y - game.world.home.y) < 44;
  const nearGiant =
    giant && Math.hypot(ship.x - giant.x, ship.y - giant.y) < giant.radius + 22;

  if ((nearStation || nearHome) && speed < 70) {
    ship.docked = true;
    ship.fuel = Math.min(VL_CONFIG.fuelMax, ship.fuel + VL_CONFIG.refuelRate * dt);
    if (ship.fuel >= VL_CONFIG.fuelMax && !game._refuelLogged) {
      game._refuelLogged = true;
      logAdd(game, 'TANK FULL — ' + (nearHome ? 'HOMESTEAD DOCK' : 'ORPHEUS STATION'), 'info');
    }
  } else {
    game._refuelLogged = false;
  }

  if (nearGiant && !ship.docked) {
    ship.scooping = true;
    const rate = VL_CONFIG.scoopRate * (game.artifacts.fuelScoop ? 2 : 1);
    ship.fuel = Math.min(VL_CONFIG.fuelMax, ship.fuel + rate * dt);
    // The storm does not wait while you skim: it ticks faster.
    game.elapsed += dt * (VL_CONFIG.scoopStormMultiplier - 1);
  }
}

function updateShip(game, dt) {
  const ship = game.ship;
  const cfg = VL_CONFIG;
  const input = game.input;
  ship.thrusting = false;
  ship.docked = false;
  ship.scooping = false;
  if (game.phase !== 'flying') {
    updateShipParticles(ship, dt);
    return;
  }

  // Keyboard thrust first; a mouse waypoint steers only when no key is held.
  // Near the waypoint the ship stops burning and lets drag brake it, so it
  // arrives instead of orbiting the point forever.
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (ax === 0 && ay === 0 && game.waypoint) {
    const dx = game.waypoint.x - ship.x;
    const dy = game.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 16) {
      if (d < 70) {
        // Arrival braking: kill velocity, don't add more.
        ship.vx *= Math.exp(-2.2 * dt);
        ship.vy *= Math.exp(-2.2 * dt);
      } else {
        ax = dx / d;
        ay = dy / d;
      }
    } else {
      game.waypoint = null;
    }
  }

  const mag = Math.hypot(ax, ay);
  if (mag > 0 && ship.fuel > 0) {
    ship.vx += (ax / mag) * cfg.thrustAccel * dt;
    ship.vy += (ay / mag) * cfg.thrustAccel * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.fuel = Math.max(0, ship.fuel - cfg.thrustFuelPerSec * dt);
    ship.thrusting = true;
    spawnThrustParticles(ship, dt);
    AudioEngine.setThrust(true);
  } else {
    AudioEngine.setThrust(false);
  }

  // Drift: drag bleeds speed, then clamp to top speed and move.
  const drag = Math.exp(-cfg.dragPerSec * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = shipSpeed(ship);
  const top = cfg.maxSpeed + (game.artifacts.jumpCore ? 60 : 0);
  if (speed > top) {
    ship.vx *= top / speed;
    ship.vy *= top / speed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Soft bounce off the map edges: the sector has walls, the ship has sense.
  const r = cfg.shipRadius;
  if (ship.x < r) {
    ship.x = r;
    ship.vx = Math.abs(ship.vx) * 0.5;
  }
  if (ship.x > cfg.mapWidth - r) {
    ship.x = cfg.mapWidth - r;
    ship.vx = -Math.abs(ship.vx) * 0.5;
  }
  if (ship.y < r) {
    ship.y = r;
    ship.vy = Math.abs(ship.vy) * 0.5;
  }
  if (ship.y > cfg.mapHeight - r) {
    ship.y = cfg.mapHeight - r;
    ship.vy = -Math.abs(ship.vy) * 0.5;
  }

  updateShipServices(game, dt);
  updateShipParticles(ship, dt);

  // Stranded: out of fuel and barely moving, nowhere to refuel.
  if (ship.fuel <= 0 && shipSpeed(ship) < 8 && !ship.docked && !ship.scooping) {
    endGame(game, false, 'STRANDED — fuel ran dry, adrift in the dark.');
  }

  // The jump gate only takes you home once the survey is done.
  if (game.surveyDone) {
    const gate = game.world.gate;
    if (Math.hypot(ship.x - gate.x, ship.y - gate.y) < 42) {
      endGame(game, true, '');
    }
  }
}
