// Runs scripts/heroStorybookCli.ts: bundles it with esbuild (already a
// dev dependency through Vite) into a temp file, then runs it with the
// same arguments. Usage: node scripts/hero-storybook.mjs 
//   --photo <file> --name <Name> [--gender boy|girl] [--age 7]
//   [--mission flood|thunderstorm|fire|earthquake|blizzard|tornado|volcano]
//   [--suit <superhero id>] [--out <folder>] [--scale 2] [--plan-only]
//   [--look "short wavy black hair"] [--describe]  (photo-only by default)
import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outfile = path.join(os.tmpdir(), `hero-storybook-cli-${process.pid}.mjs`);
await build({
  // --theme <id>: themed book with 2 pictures per page; otherwise the rescue-mission book.
  entryPoints: [path.join(here, process.argv.includes('--theme') ? 'heroThemeCli.ts' : 'heroStorybookCli.ts')],
  bundle: true, platform: 'node', format: 'esm', target: 'node20', outfile, logLevel: 'warning',
  define: { 'import.meta.env': '{}' },
});
const r = spawnSync(process.execPath, [outfile, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, HERO_SCRIPTS_DIR: here },
});
process.exit(r.status ?? 1);
