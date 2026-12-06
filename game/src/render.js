// RUSTFALL — canvas drawing: terrain, ridges, sites, rover, dust, storm.
// One clear job: everything the player SEES on the 1280x560 map.

function drawGame(ctx, game) {
  ctx.save();
  // Screen shake on hull damage.
  if (game.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawTerrain(ctx, game);
  drawSites(ctx, game);
  drawDevils(ctx, game);
  drawParticles(ctx, game);
  drawRover(ctx, game);
  drawScanPulse(ctx, game);
  drawStorm(ctx, game);
  drawTopBar(ctx, game);
  ctx.restore();

  // Banner announcements (survey / contract / discovery).
  if (game.banner && game.banner.t > 0) {
    const a = Math.min(1, game.banner.t);
    ctx.globalAlpha = a;
    ctx.font = 'bold 17px monospace';
    const w = ctx.measureText(game.banner.text).width + 44;
    ctx.fillStyle = 'rgba(15,9,12,0.82)';
    ctx.fillRect((CFG.VIEW_W - w) / 2, 84, w, 40);
    ctx.strokeStyle = '#ffd166';
    ctx.strokeRect((CFG.VIEW_W - w) / 2 + 0.5, 84.5, w, 40);
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'center';
    ctx.fillText(game.banner.text, CFG.VIEW_W / 2, 110);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  if (game.state === 'title') drawTitle(ctx, game);
  if (game.state === 'won') drawEnd(ctx, game, true);
  if (game.state === 'lost') drawEnd(ctx, game, false);
}

function drawTerrain(ctx, game) {
  // Sky: deep violet dusk over a rust world.
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.MAP_H);
  sky.addColorStop(0, '#2b1530');
  sky.addColorStop(0.45, '#57262a');
  sky.addColorStop(1, '#7a3a26');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CFG.MAP_W, CFG.MAP_H);

  // Pale sun low over the canyon.
  ctx.fillStyle = 'rgba(255,214,150,0.9)';
  ctx.beginPath(); ctx.arc(1080, 74, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,150,0.16)';
  ctx.beginPath(); ctx.arc(1080, 74, 52, 0, Math.PI * 2); ctx.fill();

  // Layered ridge silhouettes, far to near — depth in one frame.
  const layers = [
    { y0: 150, amp: 30, freq: 0.0038, phase: 0.9, color: '#4a2333', h: 120 },
    { y0: 260, amp: 40, freq: 0.0029, phase: 2.4, color: '#5e2b2b', h: 150 },
    { y0: 380, amp: 34, freq: 0.0034, phase: 4.1, color: '#74352a', h: 180 },
    { y0: 490, amp: 26, freq: 0.0046, phase: 1.5, color: '#8a4527', h: 120 },
  ];
  for (const L of layers) {
    ctx.fillStyle = L.color;
    ctx.beginPath();
    ctx.moveTo(0, CFG.MAP_H);
    for (let x = 0; x <= CFG.MAP_W; x += 16) {
      const y = L.y0 + Math.sin(x * L.freq + L.phase) * L.amp
        + Math.sin(x * L.freq * 2.7 + L.phase * 2) * 8;
      ctx.lineTo(x, y + L.h * 0.35);
    }
    ctx.lineTo(CFG.MAP_W, CFG.MAP_H);
    ctx.closePath(); ctx.fill();
  }

  // Canyon floor: terracotta with ochre patches (precomputed in createGame).
  ctx.fillStyle = '#9c5a33';
  ctx.fillRect(0, 470, CFG.MAP_W, CFG.MAP_H - 470);
  for (const p of game.floorPatches) {
    ctx.fillStyle = p.light ? 'rgba(214,140,70,0.25)' : 'rgba(90,40,30,0.25)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Craters near the ice basins, shaded so each site reads as a place.
  for (const c of [{ x: 430, y: 250 }, { x: 820, y: 250 }, { x: 1010, y: 300 }]) {
    ctx.fillStyle = 'rgba(60,25,20,0.5)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 46, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(190,220,235,0.35)';
    ctx.beginPath(); ctx.ellipse(c.x - 8, c.y - 4, 34, 12, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Rocks.
  for (const rock of game.world.rocks) {
    ctx.fillStyle = '#5e3325';
    ctx.beginPath(); ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5238';
    ctx.beginPath(); ctx.arc(rock.x - rock.r * 0.25, rock.y - rock.r * 0.3, rock.r * 0.6, 0, Math.PI * 2); ctx.fill();
  }
}

function siteColor(site) {
  if (site.kind === 'base') return '#7fd8c9';
  if (site.kind === 'ice') return '#7fd8ff';
  if (site.kind === 'ridge') return '#e8a34c';
  if (site.kind === 'probe') return '#ffd166';
  return '#c9a7ff'; // anomaly
}

function drawSites(ctx, game) {
  for (const site of game.world.sites) {
    const x = site.x, y = site.y;
    if (!site.revealed) {
      // Unrevealed: a faint pulsing "?" — the map rewards going further.
      const pulse = 0.5 + 0.3 * Math.sin(game.time * 2 + x);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#c9b8bd';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('?', x, y + 6);
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
      continue;
    }
    const col = siteColor(site);
    // Discovery flash ring.
    if (site.flash > 0) {
      ctx.globalAlpha = Math.min(1, site.flash);
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 30 + (1.6 - site.flash) * 26, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1;
    }
    // Marker: base = landing pad, ice = crater ring, ridge = spire, probe = beacon, anomaly = vent.
    if (site.kind === 'base') {
      ctx.fillStyle = '#1d2b2a';
      ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center';
      ctx.fillText('H', x, y + 7);
      ctx.textAlign = 'left'; ctx.lineWidth = 1;
    } else if (site.kind === 'ice') {
      ctx.fillStyle = 'rgba(127,216,255,0.25)';
      ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x + 8, y + 6); ctx.lineTo(x - 8, y + 6); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 1;
    } else if (site.kind === 'ridge') {
      ctx.fillStyle = '#6e3a24';
      ctx.beginPath(); ctx.moveTo(x - 16, y + 12); ctx.lineTo(x, y - 22); ctx.lineTo(x + 16, y + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(x - 7, y + 2); ctx.lineTo(x, y - 22); ctx.lineTo(x + 7, y + 2); ctx.closePath(); ctx.fill();
    } else if (site.kind === 'probe') {
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(game.time * 4);
      ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineWidth = 1;
    } else { // anomaly vent
      ctx.fillStyle = 'rgba(201,167,255,0.3)';
      ctx.beginPath(); ctx.ellipse(x, y, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, 20, 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1;
    }
    // Name label + survey checkmark.
    ctx.font = 'bold 11px monospace';
    const w = ctx.measureText(site.name).width + (site.surveyed ? 16 : 0);
    ctx.fillStyle = 'rgba(15,9,12,0.72)';
    ctx.fillRect(x - w / 2 - 4, y - 44, w + 8, 16);
    ctx.fillStyle = site.surveyed ? '#7fd8c9' : '#f3e6da';
    ctx.textAlign = 'center';
    ctx.fillText(site.name + (site.surveyed ? ' ✓' : ''), x, y - 32);
    ctx.textAlign = 'left';
    if (site.drilled) {
      ctx.fillStyle = '#8a7a80';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('drilled', x, y + 34);
      ctx.textAlign = 'left';
    }
  }
}

function drawDevils(ctx, game) {
  for (const d of game.world.devils) {
    // Swirl: concentric arcs + dust, reads as a moving hazard at a glance.
    for (let i = 0; i < 3; i++) {
      const rr = 10 + i * 9;
      const a0 = game.time * d.spin + i * 2.1 + d.phase;
      ctx.strokeStyle = 'rgba(214,150,90,' + (0.55 - i * 0.14) + ')';
      ctx.lineWidth = 5 - i;
      ctx.beginPath();
      ctx.arc(d.x, d.y, rr, a0, a0 + Math.PI * 1.2);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(214,150,90,0.5)';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DUST DEVIL', d.x, d.y - 36);
    ctx.textAlign = 'left';
  }
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    const a = Math.max(0, p.life / p.max);
    ctx.fillStyle = 'rgba(214,164,110,' + (a * 0.55) + ')';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1.6 - a * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRover(ctx, game) {
  const r = game.rover;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.heading);
  const bob = Math.sin(r.bob) * (r.speed > 6 ? 1.5 : 0.4);
  // Shadow.
  ctx.fillStyle = 'rgba(20,8,8,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 8, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
  // Chunky 6-wheel rover silhouette: body, mast, dish, six wheels.
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(-24, -11 + bob, 48, 22);            // chassis
  ctx.fillStyle = '#c96a2e';
  ctx.fillRect(-14, -8 + bob, 26, 16);             // rust-orange body
  ctx.fillStyle = '#f3e6da';
  ctx.fillRect(8, -6 + bob, 12, 12);               // cab window
  ctx.fillStyle = '#2b2f38';
  ctx.fillRect(-20, -4 + bob, 6, 8);               // rear module
  ctx.strokeStyle = '#cfe8e2'; ctx.lineWidth = 2;  // mast + dish
  ctx.beginPath(); ctx.moveTo(-2, -8 + bob); ctx.lineTo(-2, -20 + bob); ctx.stroke();
  ctx.fillStyle = '#7fd8c9';
  ctx.beginPath(); ctx.arc(-2, -22 + bob, 4, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 1;
  // Six wheels.
  ctx.fillStyle = '#14100e';
  for (const wx of [-18, 0, 18]) {
    ctx.beginPath(); ctx.arc(wx, -13 + bob, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(wx, 13 + bob, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#5c4a52';
  for (const wx of [-18, 0, 18]) {
    ctx.beginPath(); ctx.arc(wx, -13 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(wx, 13 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // Drill arm, lowered while drilling.
  if (r.drilling) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    const prog = r.drilling.t / r.drilling.dur;
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(30, 10 + prog * 6); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(30, 12 + prog * 6, 3, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1;
    // Drill progress ring.
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 30, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
  }
  ctx.restore();
  // Waypoint marker.
  if (r.waypoint) {
    ctx.strokeStyle = '#7fd8c9';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(r.waypoint.x, r.waypoint.y, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#7fd8c9';
    ctx.beginPath(); ctx.arc(r.waypoint.x, r.waypoint.y, 2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawScanPulse(ctx, game) {
  const p = game.scan.pulse;
  if (!p) return;
  const r = game.rover;
  ctx.strokeStyle = 'rgba(127,216,201,' + Math.max(0.15, 1 - p.r / p.max) + ')';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(r.x, r.y, p.r, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = 'rgba(127,216,201,0.08)';
  ctx.beginPath(); ctx.arc(r.x, r.y, p.r, 0, Math.PI * 2); ctx.fill();
}

function drawStorm(ctx, game) {
  const fx = stormFrontX(game.stormElapsed);
  if (fx >= CFG.MAP_W) return;
  // The wall of dust itself, sweeping in from the right.
  const grad = ctx.createLinearGradient(fx, 0, CFG.MAP_W, 0);
  grad.addColorStop(0, 'rgba(160,90,50,0)');
  grad.addColorStop(0.12, 'rgba(160,90,50,0.55)');
  grad.addColorStop(1, 'rgba(120,60,35,0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(Math.max(0, fx), 0, CFG.MAP_W - Math.max(0, fx), CFG.MAP_H);
  // Ragged leading edge.
  ctx.fillStyle = 'rgba(214,150,90,0.8)';
  for (let y = 0; y < CFG.MAP_H; y += 26) {
    const wob = Math.sin(y * 0.05 + game.time * 1.5) * 14;
    ctx.beginPath(); ctx.arc(Math.max(0, fx) + wob, y, 12, 0, Math.PI * 2); ctx.fill();
  }
  // Dim the rover's view while inside the storm.
  if (inStorm(game.rover.x, game.stormElapsed)) {
    ctx.fillStyle = 'rgba(120,60,35,0.18)';
    ctx.fillRect(0, 0, CFG.MAP_W, CFG.MAP_H);
  }
}

function drawTopBar(ctx, game) {
  // Objective line + storm countdown across the top of the map.
  ctx.fillStyle = 'rgba(15,9,12,0.78)';
  ctx.fillRect(0, 0, CFG.MAP_W, 30);
  ctx.fillStyle = '#f3e6da';
  ctx.font = 'bold 13px monospace';
  const m = missionProgress(game);
  let obj;
  if (game.state === 'won') obj = 'EXPEDITION COMPLETE';
  else if (missionsComplete(game)) obj = 'ALL CONTRACTS DONE — DOCK AT HOME BASE TO WIN';
  else if (!m.probe) obj = 'Survey 6 ridges · Haul 4 ice · Recover probe K-7 — then dock at base';
  else obj = 'Survey 6 ridges · Haul 4 ice — then dock at base';
  ctx.fillText('RUSTFALL — RIDGE EXPEDITION   ·   ' + obj, 12, 20);
  const left = Math.max(0, CFG.STORM_SECONDS - game.stormElapsed);
  const mm = String(Math.floor(left / 60)).padStart(1, '0');
  const ss = String(Math.floor(left % 60)).padStart(2, '0');
  ctx.fillStyle = left < 60 ? '#e5484d' : '#ffd166';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('DUST STORM T-' + mm + ':' + ss, CFG.MAP_W - 190, 20);
  // Storm progress bar.
  ctx.fillStyle = '#3d2430';
  ctx.fillRect(CFG.MAP_W - 190, 24, 178, 4);
  ctx.fillStyle = '#d6783c';
  ctx.fillRect(CFG.MAP_W - 190, 24, 178 * (left / CFG.STORM_SECONDS), 4);
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(15,9,12,0.62)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.MAP_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px monospace';
  ctx.fillText('RUSTFALL', CFG.VIEW_W / 2, 150);
  ctx.fillStyle = '#f3e6da';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('— RIDGE EXPEDITION · KESTREL-4 —', CFG.VIEW_W / 2, 188);
  ctx.font = '15px monospace';
  ctx.fillStyle = '#cfe8e2';
  ctx.fillText('Drive the survey rover across the rust canyons. Map 6 ridges, drill ice,', CFG.VIEW_W / 2, 232);
  ctx.fillText('haul samples home, recover the lost probe — before the dust storm', CFG.VIEW_W / 2, 254);
  ctx.fillText('swallows the sector in 5 minutes. Battery is your route. Hull is your life.', CFG.VIEW_W / 2, 276);
  ctx.fillStyle = '#7fd8c9';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('WASD / ARROWS drive · SPACE scan · E drill · CLICK ground = waypoint · 1-4 upgrades at base', CFG.VIEW_W / 2, 318);
  ctx.fillText('M mute · R restart', CFG.VIEW_W / 2, 340);
  const blink = 0.6 + 0.4 * Math.sin(game.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('PRESS ENTER TO LAUNCH THE ROVER', CFG.VIEW_W / 2, 400);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawEnd(ctx, game, won) {
  ctx.fillStyle = won ? 'rgba(10,30,24,0.72)' : 'rgba(40,10,10,0.72)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.MAP_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7fd8c9' : '#e5484d';
  ctx.font = 'bold 44px monospace';
  ctx.fillText(won ? 'EXPEDITION COMPLETE' : 'EXPEDITION LOST', CFG.VIEW_W / 2, 140);
  if (!won) {
    ctx.fillStyle = '#f3e6da';
    ctx.font = '16px monospace';
    ctx.fillText(game.loseReason || '', CFG.VIEW_W / 2, 176);
  }
  const m = missionProgress(game);
  ctx.fillStyle = '#f3e6da';
  ctx.font = 'bold 17px monospace';
  const lines = [
    'RIDGE MAP: ' + m.ridge + '/' + m.ridgeTotal + ' surveyed' + (m.ridge >= m.ridgeTotal ? '  ✓' : ''),
    'ICE HAUL: ' + m.ice + '/' + m.iceTotal + ' ice deposited' + (m.ice >= m.iceTotal ? '  ✓' : ''),
    'LOST PROBE: ' + (m.probe ? 'recovered  ✓' : 'not recovered'),
    'SAMPLES DEPOSITED: ' + game.depositedCount + '   ·   SITES SURVEYED: ' + game.surveyedCount,
    'BATTERY LEFT: ' + Math.round(game.rover.battery) + '   ·   STORM LEFT: ' +
      Math.max(0, Math.ceil(CFG.STORM_SECONDS - game.stormElapsed)) + 's',
  ];
  lines.forEach(function (line, i) {
    ctx.fillText(line, CFG.VIEW_W / 2, 220 + i * 30);
  });
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 30px monospace';
  ctx.fillText('FINAL SCORE: ' + game.finalScore, CFG.VIEW_W / 2, 420);
  ctx.fillStyle = '#7fd8c9';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('PRESS R TO RUN IT AGAIN', CFG.VIEW_W / 2, 470);
  ctx.textAlign = 'left';
}


