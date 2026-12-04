// VOIDLIGHT — Deep Survey: the hand-in program.
//
// main.ts copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts (the kit's copy, unchanged).
//
// Run it outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Inside the grader the driver SETS MAKEFUN_OUTPUT_DIR to the /output
// mount, so /output is used either way.
// Node 22 standard library only — no dependencies, no network.
//
// The output is deterministic: the same repository always writes the same
// bytes, so the grader's two runs match byte for byte.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// The caps the bounty sets: dossier text at most 160 KiB, at most 4
// screenshots of at most 256 KiB each, game/ within the file and size caps.
const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

function fail(message: string): never {
  throw new Error(`main.ts: ${message}`);
}

function requireDir(path: string, label: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    fail(`${label} is missing — expected a directory at ${path}`);
  }
}

function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    n += entry.isDirectory() ? countFiles(p) : 1;
  }
  return n;
}

// Start from a clean output directory so a stale file can never leak in.
// Empty its CONTENTS, never the directory itself: on the grader /output is
// a mount point and removing it fails with "Device or resource busy".
mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
requireDir(gameDir, 'game/');
requireDir(shotsDir, 'screenshots/');

cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);

// Verify the hand-in before reporting it: the dossier must be within the
// 1.5 MiB cap the bounty sets, and the output must hold exactly the three
// things the grader expects — game/, screenshots/ and dossier.json.
const DOSSIER_LIMIT_BYTES = 1536 * 1024;
if (dossier.byteLength > DOSSIER_LIMIT_BYTES) {
  fail(`dossier.json is ${dossier.byteLength} bytes, over the ${DOSSIER_LIMIT_BYTES} byte cap`);
}
const topLevel = readdirSync(outputDir).sort();
const expected = ['dossier.json', 'game', 'screenshots'];
if (JSON.stringify(topLevel) !== JSON.stringify(expected)) {
  fail(`output holds ${topLevel.join(', ')}, expected ${expected.join(', ')}`);
}

// Report what was handed in, so a human running this sees the shape of it.
const gameFiles = countFiles(join(outputDir, 'game'));
const shotFiles = readdirSync(join(outputDir, 'screenshots'))
  .filter((name) => !name.startsWith('.'))
  .sort();
console.log(`VOIDLIGHT hand-in written to ${outputDir}`);
console.log(`  game/: ${gameFiles} files`);
console.log(`  screenshots/: ${shotFiles.join(', ')}`);
console.log(`  dossier.json: ${dossier.byteLength} bytes`);
