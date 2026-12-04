// VOIDLIGHT — Deep Survey
// render.js — one job: draw everything on the canvas.
// All art is drawn in code: starfield, planets with seeded terrain, the ship
// silhouette, particles, the storm front. No images, no external files.

function drawBackground(ctx, game) {
  const cfg = VL_CONFIG;
  const g = ctx.createLinearGradient(0, 0, 0, cfg.mapHeight);
  g.addColorStop(0, '#050914');
  g.addColorStop(0.55, '#0a1124');
  g.addColorStop(1, '#0d0a1e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cfg.mapWidth, cfg.mapHeight);

  for (const n of game.world.nebulae) {
    const ng = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    ng.addColorStop(0, 'rgba(' + n.hue + ',0.16)');
    ng.addColorStop(1, 'rgba(' + n.hue + ',0)');
    ctx.fillStyle = ng;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }

  for (const s of game.world.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(game.animTime * 0.9 + s.tw));
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.warm ? '#ffe9c4' : '#cfe0ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStormFront(ctx, game) {
  const cfg = VL_CONFIG;
  const fx = stormFrontX(game.elapsed);
  if (fx >= cfg.mapWidth) return; // still off-screen: the storm has not arrived yet
  const g = ctx.createLinearGradient(fx, 0, cfg.mapWidth, 0);
  g.addColorStop(0, 'rgba(255,60,40,0)');
  g.addColorStop(0.5, 'rgba(255,60,40,0.28)');
  g.addColorStop(1, 'rgba(255,40,20,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(fx, 0, cfg.mapWidth - fx, cfg.mapHeight);
  ctx.strokeStyle = 'rgba(255,110,80,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fx, 0);
  ctx.lineTo(fx, cfg.mapHeight);
  ctx.stroke();
  ctx.fillStyle = '#ffb3a3';
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('SOLAR STORM →', Math.min(fx + 8, cfg.mapWidth - 110), 12);
}

function drawSite(ctx, game, site) {
  const type = VL_SITE_TYPES[site.kind];
  const t = game.animTime;

  if (!site.revealed) {
    // Unscanned: a dim grey disc and a question mark. The map rewards going closer.
    ctx.strokeStyle = 'rgba(160,170,190,0.55)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(160,170,190,0.25)';
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#aab4c4';
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', site.x, site.y);
    ctx.font = '10px "Courier New", monospace';
    ctx.fillStyle = 'rgba(170,180,196,0.8)';
    ctx.fillText('UNSCANNED', site.x, site.y + site.radius + 12);
    return;
  }

  // Artifact glow: a breathing gold ring so the prize reads at a glance.
  if (site.kind === 'artifact' && !site.surveyed) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    ctx.strokeStyle = 'rgba(216,164,255,' + (0.35 + 0.4 * pulse) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 8 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The planet itself: radial shade + seeded terrain specks + terminator.
  const g = ctx.createRadialGradient(
    site.x - site.radius * 0.35, site.y - site.radius * 0.35, site.radius * 0.1,
    site.x, site.y, site.radius,
  );
  g.addColorStop(0, type.color);
  g.addColorStop(0.75, type.color);
  g.addColorStop(1, type.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
  ctx.clip();
  for (const d of site.detail) {
    ctx.fillStyle = d.shade < 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(site.x + d.dx * site.radius, site.y + d.dy * site.radius, d.r * site.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  // Night side.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.arc(site.x + site.radius * 0.55, site.y + site.radius * 0.4, site.radius * 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gas giants wear a ring; stations wear docking arms instead of terrain.
  if (site.kind === 'gas') {
    ctx.strokeStyle = 'rgba(232,205,150,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(site.x, site.y, site.radius * 1.55, site.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (site.kind === 'station') {
    ctx.strokeStyle = '#e8b64c';
    ctx.lineWidth = 2;
    ctx.strokeRect(site.x - 8, site.y - 8, 16, 16);
    ctx.beginPath();
    ctx.moveTo(site.x - site.radius, site.y);
    ctx.lineTo(site.x - 8, site.y);
    ctx.moveTo(site.x + 8, site.y);
    ctx.lineTo(site.x + site.radius, site.y);
    ctx.stroke();
  }

  // Ring for survey targets not yet surveyed, so the goal is always visible.
  if (site.target && !site.surveyed) {
    ctx.strokeStyle = 'rgba(232,182,76,0.6)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Label + value + surveyed tick.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillStyle = site.surveyed ? '#8dff9e' : '#e8ecf2';
  const label = site.name + (site.surveyed ? '  ✓' : '');
  ctx.fillText(label, site.x, site.y + site.radius + 8);
  ctx.font = '10px "Courier New", monospace';
  ctx.fillStyle = '#ffd98a';
  if (!site.surveyed && site.value > 0) {
    ctx.fillText('◆ ' + (VL_CONFIG.creditsPerSurvey * site.value) + ' cr', site.x, site.y + site.radius + 22);
  } else if (!site.surveyed) {
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText(site.kind === 'station' ? 'DOCK TO REFUEL' : 'SCOOP FUEL — SLOW', site.x, site.y + site.radius + 22);
  }
}

function drawHomeAndGate(ctx, game) {
  const home = game.world.home;
  const gate = game.world.gate;

  // Home dock: a small station with a blinking beacon.
  ctx.strokeStyle = '#e8b64c';
  ctx.lineWidth = 2;
  ctx.strokeRect(home.x - 10, home.y - 10, 20, 20);
  ctx.beginPath();
  ctx.moveTo(home.x - 18, home.y);
  ctx.lineTo(home.x + 18, home.y);
  ctx.moveTo(home.x, home.y - 18);
  ctx.lineTo(home.x, home.y + 18);
  ctx.stroke();
  const blink = 0.5 + 0.5 * Math.sin(game.animTime * 3);
  ctx.fillStyle = 'rgba(232,182,76,' + (0.4 + 0.6 * blink) + ')';
  ctx.beginPath();
  ctx.arc(home.x, home.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8ecf2';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('HOMESTEAD DOCK', home.x, home.y + 24);

  // The jump gate: a portal ring, dim until the survey is done.
  ctx.save();
  ctx.translate(gate.x, gate.y);
  const active = gate.active;
  const spin = game.animTime * (active ? 1.2 : 0.25);
  ctx.strokeStyle = active ? '#8dff9e' : 'rgba(140,150,170,0.7)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = active ? 'rgba(141,255,158,0.8)' : 'rgba(140,150,170,0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 26, Math.sin(a) * 26, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (active) {
    const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, 24);
    gg.addColorStop(0, 'rgba(141,255,158,0.5)');
    gg.addColorStop(1, 'rgba(141,255,158,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = active ? '#8dff9e' : '#aab4c4';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(active ? 'JUMP GATE — OPEN' : 'JUMP GATE — LOCKED', gate.x, gate.y + 34);
}

function drawWaypoint(ctx, game) {
  if (!game.waypoint) return;
  const w = game.waypoint;
  const pulse = 0.5 + 0.5 * Math.sin(game.animTime * 4);
  ctx.strokeStyle = 'rgba(159,216,255,' + (0.5 + 0.5 * pulse) + ')';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(w.x, w.y, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w.x - 12, w.y);
  ctx.lineTo(w.x + 12, w.y);
  ctx.moveTo(w.x, w.y - 12);
  ctx.lineTo(w.x, w.y + 12);
  ctx.stroke();
}

function drawShip(ctx, game) {
  const ship = game.ship;
  const cfg = VL_CONFIG;

  // Survey-range ring: a faint dashed circle around the ship while the scan
  // is ready, so the player can see exactly how close they must fly.
  if (game.phase === 'flying' && game.scan.cooldown <= 0) {
    ctx.strokeStyle = 'rgba(159,216,255,0.18)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, VL_CONFIG.surveyRange, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Exhaust particles first (behind the ship).
  for (const p of ship.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = a > 0.5 ? '#ffd98a' : '#ff7a3c';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2); // art is drawn nose-up; rotate to heading

  // Twin thruster flames while burning.
  if (ship.thrusting) {
    const flick = 0.7 + 0.3 * Math.sin(game.animTime * 31);
    ctx.fillStyle = 'rgba(255,150,60,0.9)';
    for (const sx of [-6, 6]) {
      ctx.beginPath();
      ctx.moveTo(sx - 3, 10);
      ctx.lineTo(sx, 10 + 16 * flick);
      ctx.lineTo(sx + 3, 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  // The silhouette: an arrow-dart with twin thrusters and a glass cockpit.
  ctx.fillStyle = '#dfe7f2';
  ctx.strokeStyle = '#8fa3bf';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(10, 10);
  ctx.lineTo(4, 7);
  ctx.lineTo(0, 10);
  ctx.lineTo(-4, 7);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2fa8a0';
  ctx.beginPath();
  ctx.arc(0, -4, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // A soft engine glow under the ship so it reads against dark space.
  const glow = ctx.createRadialGradient(ship.x, ship.y, 0, ship.x, ship.y, 26);
  glow.addColorStop(0, 'rgba(159,216,255,0.10)');
  glow.addColorStop(1, 'rgba(159,216,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, 26, 0, Math.PI * 2);
  ctx.fill();
  void cfg;
}

function drawScanPulse(ctx, game) {
  const scan = game.scan;
  if (!scan.active) return;
  const reach = scanReach(game);
  const frac = scan.radius / reach;
  ctx.strokeStyle = 'rgba(159,216,255,' + (0.9 * (1 - frac) + 0.1) + ')';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(scan.x, scan.y, scan.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(159,216,255,0.06)';
  ctx.beginPath();
  ctx.arc(scan.x, scan.y, scan.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('SCAN ' + Math.round(scan.radius) + ' / ' + reach, scan.x, scan.y - scan.radius - 6);
}

function drawFlash(ctx, game) {
  if (game.flash <= 0) return;
  ctx.fillStyle = 'rgba(255,217,138,' + (game.flash * 0.22) + ')';
  ctx.fillRect(0, 0, VL_CONFIG.mapWidth, VL_CONFIG.mapHeight);
}

function drawBanner(ctx, game, lines, accent) {
  const cfg = VL_CONFIG;
  const w = 560;
  const h = 34 + lines.length * 24;
  const x = (cfg.mapWidth - w) / 2;
  const y = 118;
  ctx.fillStyle = 'rgba(8,12,22,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  lines.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? accent : '#e8ecf2';
    ctx.font = (i === 0 ? 'bold 20px' : '13px') + ' "Courier New", monospace';
    ctx.fillText(line, cfg.mapWidth / 2, y + 14 + i * 24);
  });
}

function drawTitleScreen(ctx, game) {
  const cfg = VL_CONFIG;
  ctx.fillStyle = 'rgba(4,7,14,0.62)';
  ctx.fillRect(0, 0, cfg.mapWidth, cfg.mapHeight);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 64px "Courier New", monospace';
  ctx.fillText('VOIDLIGHT', cfg.mapWidth / 2, 150);
  ctx.fillStyle = '#e8ecf2';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillText('— DEEP SURVEY —', cfg.mapWidth / 2, 226);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '15px "Courier New", monospace';
  ctx.fillText('Map the sector before the solar storm arrives.', cfg.mapWidth / 2, 268);
  ctx.fillStyle = '#c9d4e2';
  ctx.font = '14px "Courier New", monospace';
  ctx.fillText('Survey 8 targets. Fuel is the route. The storm is the clock.', cfg.mapWidth / 2, 292);
  ctx.fillText('Artifacts change the plan. The jump gate is the way home.', cfg.mapWidth / 2, 314);

  const blink = 0.55 + 0.45 * Math.sin(game.animTime * 3);
  ctx.fillStyle = 'rgba(255,217,138,' + blink + ')';
  ctx.font = 'bold 18px "Courier New", monospace';
  ctx.fillText('PRESS ENTER TO LAUNCH', cfg.mapWidth / 2, 372);

  ctx.fillStyle = '#8fa3bf';
  ctx.font = '13px "Courier New", monospace';
  ctx.fillText('WASD / arrows — thrust    SPACE — scan    CLICK — waypoint / inspect', cfg.mapWidth / 2, 420);
  ctx.fillText('A complete space exploration game: ship · planets · fuel · discovery log.', cfg.mapWidth / 2, 444);
}

function drawEndScreen(ctx, game) {
  const cfg = VL_CONFIG;
  const won = game.phase === 'won';
  ctx.fillStyle = 'rgba(4,7,14,0.72)';
  ctx.fillRect(0, 0, cfg.mapWidth, cfg.mapHeight);

  const w = 620;
  const h = 470;
  const x = (cfg.mapWidth - w) / 2;
  const y = 100;
  ctx.fillStyle = 'rgba(8,12,22,0.95)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = won ? '#8dff9e' : '#ff6b5e';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = won ? '#8dff9e' : '#ff6b5e';
  ctx.font = 'bold 34px "Courier New", monospace';
  ctx.fillText(won ? 'SURVEY COMPLETE' : game.loseReason || 'MISSION LOST', cfg.mapWidth / 2, y + 22);
  ctx.fillStyle = '#e8ecf2';
  ctx.font = '15px "Courier New", monospace';
  ctx.fillText(
    won ? 'VOIDLIGHT reached the jump gate with the sector mapped.' : 'The sector keeps its secrets — this time.',
    cfg.mapWidth / 2, y + 66,
  );

  // Score breakdown: discoveries + credits + fuel left + time left.
  const lines = [
    ['Discoveries', game.surveyedCount + ' × 100', game.surveyedCount * VL_CONFIG.discoveryScore],
    ['Survey credits', '', game.credits],
    ['Fuel left', Math.ceil(game.ship.fuel) + ' × 2', Math.ceil(game.ship.fuel) * VL_CONFIG.winFuelBonus],
    ['Storm time left', Math.ceil(Math.max(0, VL_CONFIG.stormSeconds - game.elapsed)) + ' × 1', Math.ceil(Math.max(0, VL_CONFIG.stormSeconds - game.elapsed)) * VL_CONFIG.winTimeBonus],
  ];
  ctx.textAlign = 'left';
  ctx.font = '14px "Courier New", monospace';
  let ly = y + 108;
  for (const [label, detail, value] of lines) {
    ctx.fillStyle = '#c9d4e2';
    ctx.fillText(label, x + 40, ly);
    ctx.fillStyle = '#8fa3bf';
    ctx.fillText(detail, x + 300, ly);
    ctx.fillStyle = '#ffd98a';
    ctx.textAlign = 'right';
    ctx.fillText(String(value), x + w - 40, ly);
    ctx.textAlign = 'left';
    ly += 24;
  }
  ctx.fillStyle = 'rgba(232,182,76,0.4)';
  ctx.fillRect(x + 40, ly + 4, w - 80, 1);
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillText('FINAL SCORE', x + 40, ly + 16);
  ctx.textAlign = 'right';
  ctx.fillText(String(game.score), x + w - 40, ly + 16);
  ctx.textAlign = 'left';

  // Discovery summary: the sites this run actually mapped.
  ctx.fillStyle = '#8fa3bf';
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.fillText('DISCOVERIES THIS RUN', x + 40, ly + 58);
  ctx.font = '12px "Courier New", monospace';
  const found = game.world.sites.filter((s) => s.surveyed);
  if (found.length === 0) {
    ctx.fillStyle = '#8fa3bf';
    ctx.fillText('— none surveyed —', x + 40, ly + 78);
  } else {
    found.forEach((s, i) => {
      ctx.fillStyle = '#ffd98a';
      ctx.fillText('✓ ' + s.name + ' — ' + VL_SITE_TYPES[s.kind].label, x + 40, ly + 78 + i * 18);
    });
  }

  const blink = 0.55 + 0.45 * Math.sin(game.animTime * 3);
  ctx.fillStyle = 'rgba(255,217,138,' + blink + ')';
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS R TO FLY AGAIN', cfg.mapWidth / 2, y + h - 34);
}

// The one draw call main.js makes each frame.
function drawGame(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    const s = game.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, game);
  drawStormFront(ctx, game);
  drawHomeAndGate(ctx, game);
  for (const site of game.world.sites) drawSite(ctx, game, site);
  drawWaypoint(ctx, game);
  drawShip(ctx, game);
  drawScanPulse(ctx, game);
  drawFlash(ctx, game);
  if (game.banner) {
    drawBanner(ctx, game, game.banner.lines, game.banner.accent);
  }
  ctx.restore();

  drawHud(ctx, game);

  if (game.phase === 'title') drawTitleScreen(ctx, game);
  if (game.phase === 'won' || game.phase === 'lost') drawEndScreen(ctx, game);
}
