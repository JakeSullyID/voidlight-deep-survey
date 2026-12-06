// RUSTFALL — synthesized sound, WebAudio only, zero audio files.
// One clear job: engine hum, scan ping, drill buzz, chimes, thuds, jingles.

function createAudio() {
  const a = {
    ctx: null, muted: false, engineOsc: null, engineGain: null, drillOsc: null,
    init: function () {
      if (a.ctx) { if (a.ctx.state === 'suspended') a.ctx.resume(); return; }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        a.ctx = new AC();
        a.engineOsc = a.ctx.createOscillator();
        a.engineOsc.type = 'sawtooth';
        a.engineOsc.frequency.value = 42;
        a.engineGain = a.ctx.createGain();
        a.engineGain.gain.value = 0;
        const filt = a.ctx.createBiquadFilter();
        filt.type = 'lowpass'; filt.frequency.value = 220;
        a.engineOsc.connect(filt);
        filt.connect(a.engineGain);
        a.engineGain.connect(a.ctx.destination);
        a.engineOsc.start();
      } catch (e) { a.ctx = null; }
    },
    setMuted: function (m) { a.muted = m; if (a.engineGain) a.engineGain.gain.value = 0; },
    // Engine hum follows rover speed; silent on title/end screens.
    engine: function (speed, driving) {
      if (!a.ctx || a.muted || !a.engineOsc) return;
      const target = driving ? 0.02 + Math.min(0.05, speed * 0.00035) : 0;
      a.engineGain.gain.setTargetAtTime(target, a.ctx.currentTime, 0.1);
      a.engineOsc.frequency.setTargetAtTime(42 + speed * 0.35, a.ctx.currentTime, 0.1);
    },
    tone: function (freq, dur, type, vol, when) {
      if (!a.ctx || a.muted) return;
      const t0 = a.ctx.currentTime + (when || 0);
      const o = a.ctx.createOscillator();
      const g = a.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(a.ctx.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    },
    ping: function () { a.tone(880, 0.5, 'sine', 0.14); a.tone(1320, 0.4, 'sine', 0.07, 0.06); },
    chime: function () { a.tone(660, 0.25, 'sine', 0.12); a.tone(990, 0.35, 'sine', 0.12, 0.09); },
    thud: function () { a.tone(70, 0.22, 'sine', 0.2); a.tone(50, 0.3, 'triangle', 0.14, 0.02); },
    dock: function () { a.tone(520, 0.2, 'sine', 0.1); a.tone(780, 0.3, 'sine', 0.1, 0.1); },
    deposit: function () { a.tone(740, 0.15, 'sine', 0.12); a.tone(1108, 0.3, 'sine', 0.12, 0.08); },
    drillStart: function () {
      if (!a.ctx || a.muted) return;
      try {
        a.drillOsc = a.ctx.createOscillator();
        a.drillOsc.type = 'square';
        a.drillOsc.frequency.value = 95;
        const g = a.ctx.createGain();
        g.gain.value = 0.05;
        a.drillOsc.connect(g); g.connect(a.ctx.destination);
        a.drillOsc.start();
        a.drillGain = g;
      } catch (e) { a.drillOsc = null; }
    },
    drillStop: function () {
      if (a.drillOsc) { try { a.drillOsc.stop(); } catch (e) {} a.drillOsc = null; }
    },
    win: function () {
      [523, 659, 784, 1047].forEach(function (f, i) { a.tone(f, 0.4, 'sine', 0.14, i * 0.13); });
    },
    lose: function () {
      [330, 262, 196].forEach(function (f, i) { a.tone(f, 0.5, 'triangle', 0.14, i * 0.18); });
    },
  };
  return a;
}
