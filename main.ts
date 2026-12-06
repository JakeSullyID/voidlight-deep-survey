// RUSTFALL — Ridge Expedition: the hand-in program.
// Node 22 stdlib only. Copies game/ and screenshots/ from this repository
// into the output dir and writes /output/dossier.json with buildDossier
// from ./vendor/makefun-game.ts.
//
// MOUNT-SAFE (hard rule): the output dir itself is NEVER removed. On the
// house grader /output is a mount point — removing it throws EBUSY and
// kills the entry at startup (v1 died exactly this way in ~159 ms).
// We only empty the dir's CONTENTS (readdir + rmSync each child).
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Caps from the bounty (RULES.txt): dossier text at most 160 KiB.
const CAPS = { text_max_bytes: 163840 };

// Empty a directory's CONTENTS only — never the directory itself.
function emptyDirContents(dir) {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

// Count files + bytes under a directory (for the console report).
function countTree(dir) {
  let files = 0, bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const d = stack.pop();
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      const st = statSync(p);
      if (st.isDirectory()) stack.push(p);
      else { files++; bytes += st.size; }
    }
  }
  return { files, bytes };
}

const gameDir = join(REPO_ROOT, 'game');
const shotsDir = join(REPO_ROOT, 'screenshots');

if (!existsSync(join(gameDir, 'index.html'))) {
  throw new Error('game/index.html not found under ' + REPO_ROOT);
}
if (!existsSync(shotsDir)) {
  throw new Error('screenshots/ not found under ' + REPO_ROOT);
}

// 1. Prepare the output dir: create it, empty only its contents.
emptyDirContents(OUT_DIR);

// 2. Copy the game and the screenshots in.
cpSync(gameDir, join(OUT_DIR, 'game'), { recursive: true });
cpSync(shotsDir, join(OUT_DIR, 'screenshots'), { recursive: true });

// 3. Build the dossier from the output tree and write it.
// buildDossier(root, caps) reads root/game and root/screenshots and
// returns the dossier bytes (a Uint8Array).
const dossier = await buildDossier(OUT_DIR, CAPS);
if (dossier.length > 1572864) {
  throw new Error('dossier.json over the 1.5 MiB cap: ' + dossier.length + ' bytes');
}
writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);

// 4. Report what was handed in.
const g = countTree(join(OUT_DIR, 'game'));
const s = countTree(join(OUT_DIR, 'screenshots'));
console.log('RUSTFALL — Ridge Expedition handed in to ' + OUT_DIR);
console.log('game/: ' + g.files + ' files, ' + g.bytes + ' bytes');
console.log('screenshots/: ' + s.files + ' files, ' + s.bytes + ' bytes');
console.log('dossier.json: ' + dossier.length + ' bytes (cap 1572864)');
console.log('output top level: dossier.json, game, screenshots');

