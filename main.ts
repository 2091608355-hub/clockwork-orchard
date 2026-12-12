// The Clockwork Orchard - entry builder for make.fun.
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with the vendored make.fun game library. Running it twice
// produces byte-identical output: files are copied in sorted order and the
// dossier builder is deterministic.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

/* Fail fast with a clear message instead of producing a broken entry:
   the game entry page must exist, screenshots must be 3-4 images within
   the byte cap, and neither tree may contain symbolic links. */
function assertNoSymlinks(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isSymbolicLink() || lstatSync(path).isSymbolicLink()) {
      throw new Error('symbolic link is not allowed in the entry: ' + path);
    }
    if (entry.isDirectory()) assertNoSymlinks(path);
  }
}
function validateEntry(): void {
  const indexHtml = join(here, 'game', 'index.html');
  if (!existsSync(indexHtml)) {
    throw new Error('game/index.html is missing - the game has no entry page');
  }
  const shots = readdirSync(join(here, 'screenshots'))
    .filter((name) => /\.(png|jpe?g)$/i.test(name))
    .sort();
  if (shots.length < 3 || shots.length > 4) {
    throw new Error('screenshots/ must hold 3 or 4 images, found ' + shots.length);
  }
  for (const name of shots) {
    const bytes = lstatSync(join(here, 'screenshots', name)).size;
    if (bytes > 262144) {
      throw new Error('screenshot ' + name + ' is ' + bytes + ' bytes, over the 262144 byte cap');
    }
  }
  assertNoSymlinks(join(here, 'game'));
  assertNoSymlinks(join(here, 'screenshots'));
}
validateEntry();

mkdirSync(outputDir, { recursive: true });
cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log('dossier.json written to ' + join(outputDir, 'dossier.json') + ' (' + dossier.length + ' bytes)');
