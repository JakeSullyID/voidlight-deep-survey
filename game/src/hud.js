// RUSTFALL — the rover console bar (bottom 160 px of the screen).
// One clear job: battery / hull / credits / cargo / missions / minimap / log.

function drawHud(ctx, game) {
  const y0 = CFG.CONSOLE_Y;
  const r = game.rover;
  const m = missionProgress(game);

  // Console shell: dark glass panels, pale cyan accents on rust.
  ctx.fillStyle = '#171019';
  ctx.fillRect(0, y0, CFG.VIEW_W, CFG.CONSOLE_H);
  ctx.fillStyle = '#2a1a20';
  ctx.fillRect(0, y0, CFG.VIEW_W, 3);
  ctx.strokeStyle = '#3d2430';
  ctx.lineWidth = 1;

  // --- Panel 1: BATTERY + HULL (x 12..300) ---
  panel(ctx, 12, y0 + 10, 288, 140, 'ROVER SYSTEMS');
  bar(ctx, 24, y0 + 42, 264, 20, r.battery / r.batteryMax,
      r.battery > 25 ? '#7fd8c9' : '#e5484d', 'BATTERY',
      Math.round(r.battery) + ' / ' + r.batteryMax);
  bar(ctx, 24, y0 + 76, 264, 20, r.hull / CFG.HULL_MAX,
      r.hull > 30 ? '#e8a34c' : '#e5484d', 'HULL',
      Math.round(r.hull) + ' / 100');
  ctx.fillStyle = '#8a7a80';
  ctx.font = '11px monospace';
  ctx.fillText('WASD drive - Space scan - E drill', 24, y0 + 118);
  if (r.docked) {
    ctx.fillStyle = '#7fd8c9';
    ctx.fillText('DOCKED: recharge + repair', 24, y0 + 136);
  } else {
    ctx.fillStyle = '#8a7a80';
    ctx.fillText('Click ground = waypoint', 24, y0 + 136);
  }

  // --- Panel 2: CREDITS + CARGO (x 312..520) ---
  panel(ctx, 312, y0 + 10, 208, 140, 'CARGO & CREDITS');
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(game.credits + ' cr', 326, y0 + 52);
  ctx.fillStyle = '#cfe8e2';
  ctx.font = '13px monospace';
  ctx.fillText('CARGO ' + r.cargo.length + ' / ' + cargoMax(r), 326, y0 + 80);
  // Cargo pips: ice = cyan, rock = ochre, anomaly = violet.
  for (let i = 0; i < cargoMax(r); i++) {
    const s = r.cargo[i];
    ctx.fillStyle = s ? (s.type === 'ice' ? '#7fd8ff' : (s.type === 'anomaly' ? '#c9a7ff' : '#e8a34c')) : '#3d2430';
    ctx.fillRect(326 + i * 26, y0 + 92, 20, 16);
  }
  ctx.fillStyle = '#8a7a80';
  ctx.font = '11px monospace';
  ctx.fillText('Samples pay only when', 326, y0 + 126);
  ctx.fillText('deposited at base.', 326, y0 + 140);

  // --- Panel 3: MISSIONS + UPGRADES (x 532..800) ---
  panel(ctx, 532, y0 + 10, 268, 140, 'MISSION CONTRACTS');
  ctx.font = '13px monospace';
  missionRow(ctx, 546, y0 + 40, m.ridge >= m.ridgeTotal,
      'RIDGE MAP  ' + m.ridge + '/6');
  missionRow(ctx, 546, y0 + 62, m.ice >= m.iceTotal,
      'ICE HAUL  ' + m.ice + '/4');
  missionRow(ctx, 546, y0 + 84, m.probe, 'LOST PROBE K-7');
  ctx.fillStyle = '#8a7a80';
  ctx.font = '11px monospace';
  ctx.fillText('UPGRADES (docked):', 546, y0 + 110);
  // Two short lines — owned upgrades glow cyan with an x.
  const upLine = function (list, y) {
    let ux = 546;
    list.forEach(function (i) {
      const up = CFG.UPGRADES[i];
      const key = ['battery', 'hull', 'scanner', 'drill'][i];
      const owned = r.upgrades[key];
      const label = '[' + up.key + '] ' + up.name.split(' ')[0] + ' ' + up.cost + (owned ? 'x' : '');
      ctx.fillStyle = owned ? '#7fd8c9' : (r.docked ? '#cfe8e2' : '#5c4a52');
      ctx.fillText(label, ux, y);
      ux += ctx.measureText(label).width + 14;
    });
  };
  upLine([0, 1], y0 + 126);
  upLine([2, 3], y0 + 140);

  // --- Panel 4: MINIMAP (x 812..1010) ---
  panel(ctx, 812, y0 + 10, 198, 140, 'SECTOR MAP');
  const mw = 174, mh = 76, mx = 824, my = y0 + 34;
  ctx.fillStyle = '#241119';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = '#3d2430';
  ctx.strokeRect(mx, my, mw, mh);
  // Storm front line on the minimap.
  const fx = mx + (stormFrontX(game.stormElapsed) / CFG.MAP_W) * mw;
  ctx.fillStyle = 'rgba(214,120,60,0.35)';
  ctx.fillRect(Math.max(mx, fx), my, mw - Math.max(0, fx - mx), mh);
  for (const s of game.world.sites) {
    const sx = mx + (s.x / CFG.MAP_W) * mw;
    const sy = my + (s.y / CFG.MAP_H) * mh;
    if (!s.revealed) { ctx.fillStyle = '#5c4a52'; ctx.fillRect(sx - 1, sy - 1, 2, 2); continue; }
    ctx.fillStyle = s.kind === 'base' ? '#7fd8c9' : (s.kind === 'ice' ? '#7fd8ff' : (s.kind === 'probe' ? '#ffd166' : (s.kind === 'anomaly' ? '#c9a7ff' : '#e8a34c')));
    ctx.beginPath(); ctx.arc(sx, sy, s.kind === 'base' ? 4 : 2.5, 0, Math.PI * 2); ctx.fill();
    if (s.surveyed) { ctx.strokeStyle = '#7fd8c9'; ctx.stroke(); }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + (r.x / CFG.MAP_W) * mw, my + (r.y / CFG.MAP_H) * mh, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a7a80';
  ctx.font = '11px monospace';
  ctx.fillText('Storm T-' + Math.max(0, Math.ceil(CFG.STORM_SECONDS - game.stormElapsed)) + 's',
      mx, y0 + 128);

  // --- Panel 5: LOG (x 1022..1268) ---
  panel(ctx, 1022, y0 + 10, 246, 140, 'EXPEDITION LOG');
  const tail = logTail(game, 5);
  ctx.font = '11px monospace';
  tail.forEach(function (e, i) {
    const ly = y0 + 40 + i * 20;
    ctx.fillStyle = e.kind === 'find' ? '#ffd166' : (e.kind === 'bad' ? '#e5484d' : '#8a7a80');
    ctx.fillText(e.t, 1034, ly);
    ctx.fillStyle = e.kind === 'find' ? '#ffe9b0' : (e.kind === 'bad' ? '#f3a3a3' : '#c9b8bd');
    ctx.fillText(truncate(e.text, 24), 1086, ly);
  });
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = '#221419';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#3d2430';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#7fd8c9';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(title, x + 12, y + 16);
}

function bar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = '#120a0e';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = '#3d2430';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  // Label left, value right — they never overlap.
  ctx.fillStyle = '#0f090c';
  ctx.font = 'bold 10px monospace';
  ctx.fillText(label, x + 6, y + h - 5);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  const vw = ctx.measureText(value).width;
  ctx.fillText(value, x + w - vw - 6, y + h - 4);
}

function missionRow(ctx, x, y, done, text) {
  ctx.fillStyle = done ? '#7fd8c9' : '#5c4a52';
  ctx.fillText(done ? '[✓]' : '[ ]', x, y);
  ctx.fillStyle = done ? '#7fd8c9' : '#cfe8e2';
  ctx.fillText(text, x + 30, y);
}

function truncate(s, n) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}
