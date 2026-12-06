// RUSTFALL — the rover: physics, battery, hull, cargo, docking, upgrades.
// One clear job: how the 6-wheel survey rover moves and wears down.

function createRover(world) {
  const base = world.sites[0]; // HOME BASE
  return {
    x: base.x + 52, y: base.y + 18,
    vx: 0, vy: 0, heading: -0.4,
    speed: 0,
    battery: CFG.BATTERY_MAX,
    batteryMax: CFG.BATTERY_MAX,
    hull: CFG.HULL_MAX,
    cargo: [],              // samples: { type: 'ice'|'rock'|'anomaly', value, site }
    upgrades: { battery: false, hull: false, scanner: false, drill: false },
    docked: false,
    drilling: null,         // { site, t, dur } while a drill runs
    waypoint: null,         // { x, y } from a mouse click on empty ground
    devilCooldown: 0,
    strandedTimer: 0,
    stuckTimer: 0,          // anti-stuck: time the waypoint stopped getting closer
    escape: 0,              // seconds left of the back-up-and-turn escape move
    lastWd: 0,              // distance to the waypoint on the previous step
    bob: 0,                 // suspension bob phase, drawn by render.js
    trailTimer: 0,
  };
}

function cargoMax(r) {
  return r.upgrades.drill ? CFG.CARGO_TURBO_MAX : CFG.CARGO_MAX;
}

function scanRadius(r) {
  return r.upgrades.scanner ? CFG.SCAN_RADIUS_LONG : CFG.SCAN_RADIUS;
}

function drillDuration(r) {
  return r.upgrades.drill ? CFG.DRILL_TIME_TURBO : CFG.DRILL_TIME;
}

// Buy an upgrade while docked at base. Returns a message for the log.
function buyUpgrade(game, index) {
  const r = game.rover;
  const up = CFG.UPGRADES[index];
  if (!up) return null;
  if (!r.docked) return 'Upgrades are sold at HOME BASE — dock first.';
  const key = ['battery', 'hull', 'scanner', 'drill'][index];
  if (r.upgrades[key]) return up.name + ' already installed.';
  if (game.credits < up.cost) {
    return 'Not enough credits for ' + up.name + ' (' + up.cost + ' cr).';
  }
  game.credits -= up.cost;
  r.upgrades[key] = true;
  if (key === 'battery') {
    r.batteryMax = CFG.BATTERY_BIG_MAX;
    r.battery = Math.min(r.battery + 40, r.batteryMax);
  }
  return 'Installed: ' + up.name + ' (-' + up.cost + ' cr).';
}

// One physics + wear step. input: { fwd, back, left, right } booleans.
function updateRover(game, input, dt) {
  const r = game.rover;
  const world = game.world;
  const storm = inStorm(r.x, game.stormElapsed);

  // --- steering toward a mouse waypoint (autopilot assist) ---
  if (r.waypoint) {
    const dx = r.waypoint.x - r.x, dy = r.waypoint.y - r.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 26) { r.waypoint = null; }
    else {
      let want = Math.atan2(dy, dx);
      // Steer around a rock dead ahead: sidestep it instead of ramming it.
      for (const rock of world.rocks) {
        const rx = rock.x - r.x, ry = rock.y - r.y;
        const rd = Math.hypot(rx, ry);
        if (rd < 95 && rd > 1) {
          const ahead = (rx * Math.cos(r.heading) + ry * Math.sin(r.heading)) / rd;
          if (ahead > 0.7) {
            const side = (rx * -Math.sin(r.heading) + ry * Math.cos(r.heading)) > 0 ? 1 : -1;
            want += side * 1.1;
            break;
          }
        }
      }
      let diff = want - r.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      input = { fwd: Math.abs(diff) < 1.1, back: false,
                left: diff < -0.08, right: diff > 0.08 };
      if (dist < 60) input.fwd = Math.abs(diff) < 0.6;
    }
  }

  const driving = !r.drilling;
  const canThrust = r.battery > 0 && driving;

  // --- anti-stuck: waypoint not getting closer? Back up and turn away. ---
  if (r.waypoint) {
    const wd = Math.hypot(r.waypoint.x - r.x, r.waypoint.y - r.y);
    if (wd < r.lastWd - 2) r.stuckTimer = 0;
    else r.stuckTimer += dt;
    r.lastWd = wd;
    if (r.stuckTimer > 2.5) { r.escape = 0.9; r.stuckTimer = 0; }
  } else {
    r.stuckTimer = 0;
  }
  if (r.escape > 0) {
    r.escape -= dt;
    input = { fwd: false, back: true, left: true, right: false };
  }

  // --- thrust / steering ---
  if (canThrust && input.fwd) {
    r.vx += Math.cos(r.heading) * CFG.ACCEL * dt;
    r.vy += Math.sin(r.heading) * CFG.ACCEL * dt;
  }
  if (canThrust && input.back) {
    r.vx -= Math.cos(r.heading) * CFG.REVERSE_ACCEL * dt;
    r.vy -= Math.sin(r.heading) * CFG.REVERSE_ACCEL * dt;
  }
  r.speed = Math.hypot(r.vx, r.vy);
  // Turn rate scales with speed; the waypoint autopilot may pivot slowly
  // even near-still, or it could deadlock facing away from its target.
  let turn = CFG.TURN_RATE * Math.min(1, r.speed / 60);
  if (r.waypoint && r.speed < 20) turn = Math.max(turn, 1.4);
  if (input.left) r.heading -= turn * dt;
  if (input.right) r.heading += turn * dt;
  // Drag + speed cap.
  const damp = Math.exp(-CFG.DRAG * dt);
  r.vx *= damp; r.vy *= damp;
  r.speed = Math.hypot(r.vx, r.vy);
  if (r.speed > CFG.MAX_SPEED) {
    r.vx *= CFG.MAX_SPEED / r.speed;
    r.vy *= CFG.MAX_SPEED / r.speed;
    r.speed = CFG.MAX_SPEED;
  }
  // Arrive gently: cap speed near the waypoint so the rover settles on it
  // instead of orbiting it at full speed forever.
  if (r.waypoint) {
    const wd = Math.hypot(r.waypoint.x - r.x, r.waypoint.y - r.y);
    let cap = wd < 45 ? 22 : wd < 130 ? 60 : CFG.MAX_SPEED;
    // In rock fields the autopilot creeps: below the damage threshold,
    // so a long haul home doesn't grind the hull to zero.
    if (roughAt(world, r.x, r.y)) cap = Math.min(cap, 68);
    if (r.speed > cap) {
      r.vx *= cap / r.speed;
      r.vy *= cap / r.speed;
      r.speed = cap;
    }
  }
  if (r.speed > 0 && r.speed < 0.4 && !input.fwd && !input.back) {
    r.vx = 0; r.vy = 0; r.speed = 0;
  }

  // --- integrate ---
  const px = r.x, py = r.y;
  r.x += r.vx * dt;
  r.y += r.vy * dt;
  r.x = Math.max(20, Math.min(CFG.MAP_W - 20, r.x));
  r.y = Math.max(20, Math.min(CFG.MAP_H - 20, r.y));

  // --- slope: climbing costs battery ---
  const e0 = elevationAt(px, py);
  const e1 = elevationAt(r.x, r.y);
  const climb = Math.max(0, (e1 - e0) / Math.max(dt, 0.001)) / 60;
  const rough = roughAt(world, r.x, r.y);
  const moving = r.speed > 6;

  // --- battery ---
  let drain = CFG.DRAIN_IDLE;
  if (moving) {
    drain = CFG.DRAIN_DRIVE + Math.min(CFG.DRAIN_SLOPE_MAX, climb * 0.5);
    if (rough) drain += CFG.DRAIN_ROUGH;
  }
  if (r.drilling) drain += CFG.DRAIN_DRILL;
  if (storm) drain *= CFG.STORM_DRAIN_MULT;
  r.battery -= drain * dt;
  if (r.battery > 0 && !storm) r.battery += CFG.SOLAR_TRICKLE * dt;
  r.battery = Math.max(0, Math.min(r.batteryMax, r.battery));

  // --- dust devils: push + hull damage on contact ---
  r.devilCooldown = Math.max(0, r.devilCooldown - dt);
  for (const d of world.devils) {
    const dd = Math.hypot(r.x - d.x, r.y - d.y);
    if (dd < CFG.DEVIL_RADIUS + 26) {
      const push = CFG.DEVIL_PUSH * (1 - dd / (CFG.DEVIL_RADIUS + 26));
      r.vx += ((r.x - d.x) / Math.max(dd, 1)) * push * dt;
      r.vy += ((r.y - d.y) / Math.max(dd, 1)) * push * dt;
      if (dd < CFG.DEVIL_RADIUS + CFG.ROVER_RADIUS && r.devilCooldown <= 0) {
        damageHull(game, CFG.DEVIL_HIT, 'dust devil');
        r.devilCooldown = CFG.DEVIL_HIT_COOLDOWN;
      }
    }
  }

  // --- rocks: slide along them; only a hard hit hurts, once per rock ---
  for (const rock of world.rocks) {
    rock.cd = Math.max(0, (rock.cd || 0) - dt);
    const dx = r.x - rock.x, dy = r.y - rock.y;
    const dd = Math.hypot(dx, dy);
    const min = rock.r + CFG.ROVER_RADIUS;
    if (dd < min && dd > 0.01) {
      const nx = dx / dd, ny = dy / dd;
      r.x = rock.x + nx * min;
      r.y = rock.y + ny * min;
      const into = r.vx * nx + r.vy * ny;
      if (into < 0) {
        if (r.speed > CFG.ROCK_HIT_SPEED && rock.cd <= 0) {
          damageHull(game, CFG.ROCK_HIT_BASE + (r.speed - CFG.ROCK_HIT_SPEED) / 25, 'rock');
          rock.cd = CFG.ROCK_HIT_COOLDOWN;
        }
        // Slide: kill only the into-rock velocity, keep the tangential part.
        r.vx -= into * nx;
        r.vy -= into * ny;
      }
    }
  }

  // --- docking at base: recharge, repair, auto-deposit ---
  const base = world.sites[0];
  const baseDist = Math.hypot(r.x - base.x, r.y - base.y);
  const wasDocked = r.docked;
  r.docked = baseDist < CFG.DOCK_RADIUS;
  if (r.docked) {
    r.battery = Math.min(r.batteryMax, r.battery + CFG.RECHARGE_RATE * dt);
    if (r.hull < CFG.HULL_MAX && game.credits > 0) {
      const fix = Math.min(CFG.REPAIR_RATE * dt, CFG.HULL_MAX - r.hull);
      const cost = fix * CFG.REPAIR_COST_PER_HULL;
      const afford = Math.min(cost, game.credits);
      const realFix = afford / CFG.REPAIR_COST_PER_HULL;
      r.hull += realFix;
      game.credits -= afford;
    }
    if (!wasDocked) {
      logAdd(game, 'Docked at HOME BASE — recharging, repairing.', 'info');
      game.audio.dock();
    }
    if (r.cargo.length > 0) depositCargo(game);
  } else if (wasDocked) {
    logAdd(game, 'Undocked — the ridge waits.', 'info');
  }

  // --- stranded check: 0 battery, barely moving, nowhere to recharge ---
  if (r.battery <= 0 && r.speed < 2 && !r.docked) {
    r.strandedTimer += dt;
    if (r.strandedTimer > CFG.STRANDED_GRACE) {
      endGame(game, 'lost', 'STRANDED — battery dead in the open dust.');
    }
  } else {
    r.strandedTimer = 0;
  }

  // --- suspension bob + dust trail ---
  r.bob += dt * (4 + r.speed * 0.06);
  r.trailTimer -= dt;
  if (moving && r.trailTimer <= 0) {
    r.trailTimer = 0.05;
    game.particles.push({
      kind: 'dust', x: r.x - Math.cos(r.heading) * 16, y: r.y - Math.sin(r.heading) * 16,
      vx: -r.vx * 0.1 + (Math.random() - 0.5) * 12,
      vy: -r.vy * 0.1 + (Math.random() - 0.5) * 12,
      life: 0.9, max: 0.9, size: 5 + Math.random() * 5,
    });
  }
}

// Hull damage: halved with Reinforced Hull; shake + log + wreck check.
function damageHull(game, amount, cause) {
  const r = game.rover;
  if (r.upgrades.hull) amount *= 0.5;
  r.hull = Math.max(0, r.hull - amount);
  game.shake = Math.min(14, game.shake + 7);
  game.audio.thud();
  logAdd(game, 'Hull hit — ' + cause + ' (-' + Math.round(amount) + ').', 'bad');
  if (r.hull <= 0) endGame(game, 'lost', 'WRECKED — the rover came apart on the ridge.');
}

