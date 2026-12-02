// Seasonkeeper — the hand-in program for the best-gardening-game bounty.
//
// The game itself is the static site under game/ (open game/index.html in a
// desktop browser and play; it loads nothing from the network). This
// program's whole job is the hand-in: copy game/ and screenshots/ from
// beside this file into the output directory, then write the dossier the
// judge reads with the kit's own buildDossier, so the dossier in /output is
// byte for byte the one the scorer rebuilds from the same files.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, from the kit's gate: the text cap shapes the dossier's
// bytes, the rest only refuse what the scorer would refuse anyway.
const GATE_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name) {
  const from = join(repoRoot, name);
  if (!existsSync(from)) return 0;
  cpSync(from, join(outDir, name), { recursive: true });
  let count = 0;
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name));
      else count += 1;
    }
  };
  walk(from);
  return count;
}

mkdirSync(outDir, { recursive: true });
const gameFiles = copyTree('game');
const shotFiles = copyTree('screenshots');

const dossier = buildDossier(outDir, GATE_CAPS);
writeFileSync(join(outDir, 'dossier.json'), dossier);

const bytes = statSync(join(outDir, 'dossier.json')).size;
console.log(`seasonkeeper: handed in ${gameFiles} game files and ${shotFiles} screenshots; dossier.json is ${bytes} bytes`);
