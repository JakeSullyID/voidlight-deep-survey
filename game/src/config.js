// VOIDLIGHT — Deep Survey
// config.js — one job: every tuning number the game runs on.
// Change a number here and the whole game retunes; no other file holds magic numbers.

const VL_CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  mapWidth: 880, // the star map on the left; the HUD panel owns the rest
  mapHeight: 720,
  hudX: 880,
  hudWidth: 400,
  seed: 20261204, // one fixed seed: the same sector on every machine, every run

  fuelMax: 100,
  thrustAccel: 150, // px per second squared
  thrustFuelPerSec: 7, // fuel is the route decision: every burn costs
  scanFuelCost: 2,
  scanCooldownSec: 1.2,
  scanRadius: 250, // how far one scan pulse reaches
  scanPulseSpeed: 320,
  surveyRange: 120, // must be this close to a site to survey it with a scan

  dragPerSec: 0.55, // velocity keeps exp(-drag * dt) of itself per second: real drift
  maxSpeed: 280,
  shipRadius: 13,

  stormSeconds: 300, // the solar storm sweeps the sector on this countdown
  stormWarningSec: 60,
  refuelRate: 26, // per second, docked at a station
  scoopRate: 9, // per second, skimming a gas giant (slow, and the storm hurries)
  scoopStormMultiplier: 2, // storm ticks this fast while scooping: the risk

  surveyTargets: 8, // high-value sites to survey before the gate opens
  siteCount: 12,
  creditsPerSurvey: 120, // base; multiplied by the site's value tier

  winFuelBonus: 2, // score: +2 per fuel left
  winTimeBonus: 1, // score: +1 per second of storm left
  discoveryScore: 100, // score: +100 per surveyed site
};

// Site kinds: palette + fiction + value tier. render.js draws from these;
// world.js places them; scan.js prices them. One table, one truth.
const VL_SITE_TYPES = {
  barren: {
    label: 'BARREN WORLD',
    color: '#c65a3c',
    dark: '#7a2f1d',
    value: 1,
    blurb: 'Crimson desert. Thin air, old craters, no water.',
  },
  ocean: {
    label: 'OCEAN WORLD',
    color: '#2fa8a0',
    dark: '#14534e',
    value: 2,
    blurb: 'Teal seas under thin cloud. Life signs, faint but real.',
  },
  ruins: {
    label: 'RUIN FIELD',
    color: '#9a938a',
    dark: '#55504a',
    value: 2,
    blurb: 'Ash-grey structures. Somebody built here once.',
  },
  artifact: {
    label: 'ARTIFACT',
    color: '#b06fd6',
    dark: '#5d2f7d',
    value: 4,
    blurb: 'It hums. It is older than the sector.',
  },
  anomaly: {
    label: 'ANOMALY',
    color: '#7d6ff0',
    dark: '#3d3480',
    value: 3,
    blurb: 'Readings refuse to sit still. Something is here.',
  },
  gas: {
    label: 'GAS GIANT',
    color: '#d8a35a',
    dark: '#8a5f24',
    value: 0,
    blurb: 'Scoop fuel from the upper clouds. Slow. Risky.',
  },
  station: {
    label: 'FUEL STATION',
    color: '#e8b64c',
    dark: '#8a6a1d',
    value: 0,
    blurb: 'Dock slow and refuel. The only safe harbour.',
  },
  moon: {
    label: 'MOON',
    color: '#b9c4cc',
    dark: '#6a7680',
    value: 1,
    blurb: 'Dust, silence, and a view of everything.',
  },
};

// Artifacts: what a discovery grants, and how it re-routes the plan.
const VL_ARTIFACTS = {
  beacon: {
    name: 'ANCIENT BEACON',
    effect: 'Reveals every site in the sector at once.',
  },
  jumpCore: {
    name: 'JUMP CORE',
    effect: 'Scan reach +120, engines run hotter (+60 top speed).',
  },
  fuelScoop: {
    name: 'FUEL SCOOP',
    effect: 'Gas-giant scooping runs twice as fast.',
  },
};

// The words the game says about itself: title, objective, win and lose lines.
const VL_TEXT = {
  title: 'VOIDLIGHT',
  subtitle: 'DEEP SURVEY',
  objective: 'Survey 8 targets, then reach the JUMP GATE.',
  launchHint: 'PRESS ENTER TO LAUNCH',
  stormWarning: 'WARNING — storm front one minute out. Finish or run.',
};
