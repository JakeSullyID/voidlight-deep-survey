// VOIDLIGHT — Deep Survey
// audio.js — one job: synthesized WebAudio.
// Every sound is an oscillator shaped in code: thrust hum, scan ping,
// discovery chime, storm alarm, win and lose stingers. No audio files,
// no network, and everything no-ops silently until the first user gesture
// creates the audio context (browsers require it).

const AudioEngine = {
  ctx: null,
  muted: false,
  humOsc: null,
  humGain: null,

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        try {
          this.ctx.resume();
        } catch (e) {
          /* audio is decoration, never a crash */
        }
      }
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch (e) {
      this.ctx = null;
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.humGain) this.humGain.gain.value = 0;
    return this.muted;
  },

  // A low sawtooth hum that follows thrusting: on while burning, off otherwise.
  setThrust(on) {
    if (this.muted) on = false;
    if (!this.ctx) return;
    try {
      if (on && !this.humOsc) {
        this.humOsc = this.ctx.createOscillator();
        this.humOsc.type = 'sawtooth';
        this.humOsc.frequency.value = 52;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        this.humGain = this.ctx.createGain();
        this.humGain.gain.value = 0.045;
        this.humOsc.connect(filter);
        filter.connect(this.humGain);
        this.humGain.connect(this.ctx.destination);
        this.humOsc.start();
      } else if (!on && this.humOsc) {
        try {
          this.humOsc.stop();
        } catch (e) {
          /* already stopped */
        }
        this.humOsc = null;
        this.humGain = null;
      }
    } catch (e) {
      this.humOsc = null;
      this.humGain = null;
    }
  },

  // One short tone, shaped with an exponential decay.
  tone(freq, seconds, type, volume, when) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + (when || 0);
      const osc = this.ctx.createOscillator();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume || 0.12, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.05);
    } catch (e) {
      /* audio is decoration, never a crash */
    }
  },

  // The scan answers: a bright ping that falls away.
  ping() {
    this.ensure();
    this.tone(880, 0.5, 'sine', 0.14);
    this.tone(440, 0.7, 'sine', 0.07, 0.08);
  },

  // A waypoint is set: one short confirming blip.
  waypoint() {
    this.ensure();
    this.tone(660, 0.18, 'sine', 0.09);
  },

  // A discovery lands: a four-note chime, rising.
  chime() {
    this.ensure();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone(f, 0.6, 'triangle', 0.12, i * 0.09));
  },

  // The storm is close: two low warning pulses.
  alarm() {
    this.ensure();
    this.tone(196, 0.35, 'square', 0.06);
    this.tone(196, 0.35, 'square', 0.06, 0.4);
  },

  // Survey complete: a short rising fanfare.
  winJingle() {
    this.ensure();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => this.tone(f, 0.7, 'triangle', 0.11, i * 0.1));
  },

  // Run over: a low falling line.
  loseJingle() {
    this.ensure();
    const notes = [392, 311.13, 233.08];
    notes.forEach((f, i) => this.tone(f, 0.8, 'sine', 0.1, i * 0.18));
  },
};
