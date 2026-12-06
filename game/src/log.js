// RUSTFALL — the expedition log.
// One clear job: timestamped entries, discoveries highlighted.

function createLog() {
  return { entries: [] }; // { t, text, kind } — kind: info | find | bad
}

// Add an entry stamped with mission time T+mm:ss.
function logAdd(game, text, kind) {
  const t = game.time;
  const mm = String(Math.floor(t / 60)).padStart(2, '0');
  const ss = String(Math.floor(t % 60)).padStart(2, '0');
  game.log.entries.push({ t: 'T+' + mm + ':' + ss, text: text, kind: kind || 'info' });
  if (game.log.entries.length > 40) game.log.entries.shift();
}

// Last n entries, newest last.
function logTail(game, n) {
  return game.log.entries.slice(-n);
}
