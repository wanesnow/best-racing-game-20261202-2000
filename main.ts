import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repositoryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDirectory = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
if (outputDirectory === resolve(repositoryRoot)) throw new Error('The output directory must not be the repository root.');
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDirectory, { recursive: true });
for (const directory of ['game', 'screenshots']) {
  const destination = join(outputDirectory, directory);
  rmSync(destination, { recursive: true, force: true });
  cpSync(join(repositoryRoot, directory), destination, { recursive: true });
}
writeFileSync(join(outputDirectory, 'dossier.json'), buildDossier(outputDirectory, caps));
