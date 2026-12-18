// Makes the vendored or in-repo @glixo/extension-sdk usable before `npm run build` or `npm test`.
// npm installs a file: dependency from its packed files only, and the SDK ships only its built dist,
// so the dist has to exist in the source folder at install time. This builds it once and copies it
// into node_modules when the install happened first.
import { cpSync, existsSync, readFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const spec = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).dependencies?.['@glixo/extension-sdk'];
if (typeof spec !== 'string' || !spec.startsWith('file:')) process.exit(0);
const source = resolve(root, spec.slice('file:'.length));
const installed = join(root, 'node_modules', '@glixo', 'extension-sdk');
if (!existsSync(installed)) {
  console.error('Run `npm ci --install-links` first: node_modules/@glixo/extension-sdk is missing.');
  process.exit(1);
}
if (existsSync(join(installed, 'dist', 'index.js'))) process.exit(0);

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const run = (args) => {
  const result = spawnSync(npm, args, { cwd: source, stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status !== 0) process.exit(result.status ?? 1);
};
if (!existsSync(join(source, 'dist', 'index.js'))) {
  if (!existsSync(join(source, 'node_modules', 'typescript'))) run(['ci', '--ignore-scripts', '--no-audit', '--no-fund']);
  run(['run', 'build']);
}
if (realpathSync(installed) !== realpathSync(source)) cpSync(join(source, 'dist'), join(installed, 'dist'), { recursive: true });
console.log('Built the SDK dist for', installed);
