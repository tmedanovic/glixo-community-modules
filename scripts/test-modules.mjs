// Runs `npm install` and `npm test` in the TypeScript module of every example: node scripts/test-modules.mjs [example id ...]
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = join(process.cwd(), 'references');
const ids = process.argv.slice(2).length ? process.argv.slice(2)
  : readdirSync(root).filter((name) => existsSync(join(root, name, 'typescript', 'package.json')));
let failed = 0;
for (const id of ids) {
  const cwd = join(root, id, 'typescript');
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  let broken = false;
  for (const args of [['install', '--no-audit', '--no-fund', '--silent'], ['test', '--silent']]) {
    const run = spawnSync(npm, args, { cwd, encoding: 'utf8', shell: process.platform === 'win32' });
    if (run.status !== 0) { failed += 1; broken = true; console.error(`FAILED ${id}: npm ${args[0]}\n${run.stdout}${run.stderr}`); break; }
  }
  if (!broken) console.log(`ok   ${id}`);
}
process.exit(failed ? 1 : 0);
