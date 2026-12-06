// RUSTFALL — seeded RNG. Same seed => the same sector every run.
// One clear job: deterministic randomness for the world and the shots.
function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Uniform float in [lo, hi).
function rngRange(rng, lo, hi) { return lo + rng() * (hi - lo); }

// Uniform integer in [lo, hi] inclusive.
function rngInt(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }

// One element of an array.
function rngPick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

// Fisher-Yates shuffle, returns a new array.
function rngShuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = out[i]; out[i] = out[j]; out[j] = t;
  }
  return out;
}

// Small deterministic jitter so hand-placed sites are never perfectly grid-aligned.
function jitter(rng, amount) { return rngRange(rng, -amount, amount); }
