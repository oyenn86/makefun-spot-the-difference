// Double Dusk — a spot the difference game for make.fun's "Make the best
// spot the difference game" bounty (Node 22, standard library only).
//
// The game itself is the static site under game/: two near-identical
// painted scenes side by side (a night market, a harbour at dawn, a temple
// garden), eight differences hiding in each, markers on the ones found, a
// counter of how many remain, hints, a magnifier, streak scoring and a
// clock. It plays offline in a desktop browser with keyboard and mouse and
// makes no network request.
//
// This program hands the entry in: it copies game/ and screenshots/ from
// beside this file to /output and writes /output/dossier.json with the
// vendored make.fun library, under the scorer's caps. Outside the grader's
// container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally with `node serve.ts`, then open the printed URL.
// Screenshots are staged deterministically with ?shot=play|harbor|garden|
// complete (see shots.json) and rendered in a real browser.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: dossier text budget, at most 4 screenshots of at
// most 256 KiB, and the game tree limits the dossier enforces.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
