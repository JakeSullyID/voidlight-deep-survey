// VOIDLIGHT — Deep Survey
// hud.js — one job: draw the ship-console HUD.
// Dark glass panels, amber accents, monospace readouts: the interface fits
// the fiction of a survey ship's console, and it carries the four things the
// game must show at a glance — the ship, the sites, a resource figure, the log.

function hudPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10, 16, 28, 0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(232, 182, 76, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function hudBar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.10)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function drawHud(ctx, game) {
  const cfg = VL_CONFIG;
  const X = cfg.hudX;
  const W = cfg.hudWidth;
  const mono = (size, weight) => (weight || '') + ' ' + size + 'px "Courier New", monospace';

  // The whole right column is one console.
  ctx.fillStyle = '#0a101c';
  ctx.fillRect(X, 0, W, cfg.canvasHeight);
  ctx.fillStyle = 'rgba(232,182,76,0.14)';
  ctx.fillRect(X, 0, 2, cfg.canvasHeight);

  // Header: ship name + sector.
  ctx.fillStyle = '#e8b64c';
  ctx.font = mono(26, 'bold');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('VOIDLIGHT', X + 18, 14);
  ctx.fillStyle = '#8fa3bf';
  ctx.font = mono(12);
  ctx.fillText('DEEP SURVEY  //  SECTOR 7G', X + 18, 46);
  ctx.fillStyle = 'rgba(232,182,76,0.35)';
  ctx.fillRect(X + 18, 66, W - 36, 1);

  // Objective: what to do next, always visible.
  ctx.fillStyle = '#ffd98a';
  ctx.font = mono(13, 'bold');
  const objective = game.surveyDone
    ? '>> SURVEY COMPLETE — REACH THE JUMP GATE'
    : '>> SURVEY ' + game.surveyedCount + ' / ' + cfg.surveyTargets + ' TARGETS, THEN THE GATE';
  ctx.fillText(objective, X + 18, 78, W - 36);

  // FUEL — the resource figure. The route decision, made visible.
  let y = 112;
  ctx.fillStyle = '#8fa3bf';
  ctx.font = mono(12, 'bold');
  ctx.fillText('FUEL', X + 18, y);
  ctx.fillStyle = game.ship.fuel < 25 ? '#ff6b5e' : '#ffd98a';
  ctx.font = mono(16, 'bold');
  ctx.textAlign = 'right';
  ctx.fillText(Math.ceil(game.ship.fuel) + ' / ' + cfg.fuelMax, X + W - 18, y - 2);
  ctx.textAlign = 'left';
  hudBar(ctx, X + 18, y + 20, W - 36, 14, game.ship.fuel / cfg.fuelMax,
    game.ship.fuel < 25 ? '#ff6b5e' : '#e8b64c');
  ctx.fillStyle = '#8fa3bf';
  ctx.font = mono(11);
  ctx.fillText(
    game.ship.docked ? 'DOCKED — REFUELLING' : game.ship.scooping ? 'SCOOPING — STORM HURRIES' : 'THRUST BURNS 7 / s  ·  SCAN 2',
    X + 18, y + 42,
  );
  ctx.fillStyle = 'rgba(143,163,191,0.85)';
  ctx.fillText('VELOCITY ' + Math.round(shipSpeed(game.ship)) + ' px/s' + (game.waypoint ? '  ·  AUTOPILOT: WAYPOINT SET' : ''), X + 18, y + 58);

  // CREDITS + SURVEY pips.
  y = 196;
  ctx.fillStyle = '#8fa3bf';
  ctx.font = mono(12, 'bold');
  ctx.fillText('CREDITS', X + 18, y);
  ctx.fillStyle = '#ffd98a';
  ctx.font = mono(20, 'bold');
  ctx.fillText('◈ ' + game.credits + ' cr', X + 18, y + 18);
  ctx.fillStyle = '#8fa3bf';
  ctx.font = mono(12, 'bold');
  ctx.fillText('SURVEY', X + 210, y);
  for (let i = 0; i < cfg.surveyTargets; i++) {
    const px = X + 210 + i * 20;
    ctx.fillStyle = i < game.surveyedCount ? '#e8b64c' : 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.arc(px + 6, y + 28, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // STORM — the time decision, counting down where you cannot miss it.
  y = 256;
  const stormLeft = Math.max(0, cfg.stormSeconds - game.elapsed);
  const stormFrac = stormLeft / cfg.stormSeconds;
  const urgent = stormLeft <= cfg.stormWarningSec;
  ctx.fillStyle = '#8fa3bf';
  ctx.font = mono(12, 'bold');
  ctx.fillText('SOLAR STORM', X + 18, y);
  ctx.fillStyle = urgent ? '#ff6b5e' : '#ff9d7a';
  ctx.font = mono(20, 'bold');
  ctx.textAlign = 'right';
  ctx.fillText('T-' + fmtClock(stormLeft).slice(2), X + W - 18, y - 2);
  ctx.textAlign = 'left';
  hudBar(ctx, X + 18, y + 22, W - 36, 12, stormFrac, urgent ? '#ff6b5e' : '#ff7a5c');

  // ARTIFACTS — what your discoveries granted.
  y = 316;
  ctx.fillStyle = '#8fa3bf';
  ctx.font = mono(12, 'bold');
  ctx.fillText('ARTIFACTS', X + 18, y);
  const owned = Object.keys(game.artifacts).filter((k) => game.artifacts[k]);
  ctx.font = mono(12);
  if (owned.length === 0) {
    ctx.fillStyle = 'rgba(143,163,191,0.6)';
    ctx.fillText('— none yet. Survey the violet sites. —', X + 18, y + 20);
  } else {
    owned.forEach((key, i) => {
      const art = VL_ARTIFACTS[key];
      ctx.fillStyle = '#b06fd6';
      ctx.fillRect(X + 18, y + 18 + i * 20, 8, 8);
      ctx.fillStyle = '#e8d5f5';
      ctx.fillText(art.name + ' — ' + art.effect, X + 32, y + 17 + i * 20, W - 50);
    });
  }

  // Selected site: what you clicked on.
  const sel = game.selectedSite;
  y = 392;
  hudPanel(ctx, X + 14, y, W - 28, 74);
  ctx.fillStyle = '#8fa3bf';
  ctx.font = mono(11, 'bold');
  ctx.fillText('SELECTED SITE', X + 24, y + 8);
  if (sel) {
    const type = VL_SITE_TYPES[sel.kind];
    ctx.fillStyle = type.color;
    ctx.font = mono(14, 'bold');
    ctx.fillText(sel.name, X + 24, y + 26);
    ctx.fillStyle = '#d7e0ec';
    ctx.font = mono(11);
    const state = sel.surveyed ? '✓ SURVEYED' : sel.revealed ? type.label + ' — value ◆ ' + (VL_CONFIG.creditsPerSurvey * sel.value) + ' cr' : '??? — unscanned. Fly close and press SPACE.';
    ctx.fillText(state, X + 24, y + 46, W - 48);
  } else {
    ctx.fillStyle = 'rgba(215,224,236,0.7)';
    ctx.font = mono(11);
    ctx.fillText('Click a planet on the map to inspect it.', X + 24, y + 30);
    ctx.fillText('Click empty space to set a waypoint.', X + 24, y + 48);
  }

  // DISCOVERY LOG — the record of the run.
  y = 482;
  ctx.fillStyle = '#8fa3bf';
  ctx.font = mono(12, 'bold');
  ctx.fillText('DISCOVERY LOG', X + 18, y);
  ctx.fillStyle = 'rgba(232,182,76,0.35)';
  ctx.fillRect(X + 18, y + 16, W - 36, 1);
  const entries = logVisibleEntries(game, 7);
  ctx.font = mono(11);
  entries.forEach((e, i) => {
    const ey = y + 30 + i * 19;
    if (e.highlight) {
      ctx.fillStyle = 'rgba(232,182,76,0.16)';
      ctx.fillRect(X + 14, ey - 3, W - 28, 17);
    }
    ctx.fillStyle =
      e.kind === 'discovery' ? '#ffd98a' : e.kind === 'win' ? '#8dff9e' : e.kind === 'warn' ? '#ff6b5e' : e.kind === 'scan' ? '#9fd8ff' : '#c9d4e2';
    ctx.fillText(e.text, X + 18, ey, W - 36);
  });

  // Controls footer.
  ctx.fillStyle = 'rgba(143,163,191,0.75)';
  ctx.font = mono(11);
  ctx.fillText('WASD / ARROWS thrust  ·  SPACE scan', X + 18, 688);
  ctx.fillText('CLICK waypoint / site  ·  ENTER launch  ·  R retry  ·  M mute', X + 18, 704);
}
