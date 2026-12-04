// VOIDLIGHT — Deep Survey
// random.js — one job: seeded randomness.
// Same seed, same sector, every time: the screenshot states are reproducible
// because the world they show is generated, never rolled live.

function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Uniform float in [min, max).
function rngRange(rng, min, max) {
  return min + rng() * (max - min);
}

// True with probability p (0..1): a seeded coin flip.
function rngChance(rng, p) {
  return rng() < p;
}

// Whole number in [min, max], both ends included.
function rngInt(rng, min, max) {
  return Math.floor(rngRange(rng, min, max + 1));
}

// One element of an array, uniformly.
function rngPick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// A copy of an array shuffled in place (Fisher-Yates).
function rngShuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
