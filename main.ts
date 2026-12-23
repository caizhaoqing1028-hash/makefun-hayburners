// Hands Hayburners in: copies the game and its pictures to the output folder and writes the dossier.
// Try it here with: MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const MIB = 1024 * 1024;
const home = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
for (const folder of ['game', 'screenshots']) cpSync(join(home, folder), join(out, folder), { recursive: true });

try {
  const dossier = buildDossier(out, {
    text_max_bytes: 160 * 1024,
    screenshots: { max: 4, max_bytes: MIB / 4 },
    game_max_files: 993,
    game_max_bytes: 48 * MIB,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
} catch (problem) {
  if (!(problem instanceof DossierError)) throw problem;
  console.error(`Not handed in: ${problem.message}`);
  process.exitCode = 1;
}
