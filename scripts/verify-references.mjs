// Checks the layout of the public examples: every example is one folder with a glixo.md page, its Flow file and cases,
// and a plain TypeScript module. Run it from the repository root: node scripts/verify-references.mjs
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';

const root = process.cwd();
const index = JSON.parse(readFileSync(join(root, 'references', 'reference-index.json'), 'utf8'));
const errors = [];
const seen = new Set();

if (index.schemaVersion !== 2 || !Array.isArray(index.references)) errors.push('unsupported or malformed reference index (schemaVersion 2 expected)');
const need = (id, path) => { if (!existsSync(join(root, path))) errors.push(`${id}: ${path} is missing`); };
const safe = (id, path) => typeof path === 'string' && path.startsWith('references/') && !path.split('/').includes('..') ? true : (errors.push(`${id}: unsafe path ${path}`), false);
const json = (id, path) => { try { return JSON.parse(readFileSync(join(root, path), 'utf8')); } catch (error) { errors.push(`${id}: ${path} is not JSON (${error.message})`); return undefined; } };

for (const item of index.references ?? []) {
  const id = item.id;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id ?? '')) errors.push(`invalid reference id: ${id}`);
  if (seen.has(id)) errors.push(`duplicate reference id: ${id}`);
  seen.add(id);
  if (!['example', 'checklist'].includes(item.kind)) errors.push(`${id}: invalid kind ${item.kind}`);
  if (!['supported', 'preview', 'planned'].includes(item.status)) errors.push(`${id}: invalid status ${item.status}`);
  if (item.kind !== 'example') { need(id, `references/${id}`); continue; }
  const paths = ['pagePath', 'flowPath', 'casesPath', 'typescriptPath', 'handlerPath'];
  for (const key of paths) if (safe(id, item[key])) need(id, item[key]);
  for (const path of item.sharedPaths ?? []) { if (safe(id, path.sourcePath)) need(id, path.sourcePath); if (!path.destination || path.destination.startsWith('/') || path.destination.split('/').includes('..')) errors.push(`${id}: unsafe shared destination ${path.destination}`); }
  if (item.pagePath !== `references/${id}/page/glixo.md`) errors.push(`${id}: the page must be references/${id}/page/glixo.md`);
  if (item.typescriptPath !== `references/${id}/typescript`) errors.push(`${id}: the module must be references/${id}/typescript`);
  if (existsSync(join(root, item.pagePath ?? ''))) {
    const page = readFileSync(join(root, item.pagePath), 'utf8');
    if (!/^- Listing: example$/m.test(page)) errors.push(`${id}: the page must say "Listing: example"`);
    if (!/^- Package: me\.[a-z0-9.-]+$/m.test(page)) errors.push(`${id}: the page has no Package line`);
  }
  if (existsSync(join(root, item.flowPath ?? ''))) { const flow = json(id, item.flowPath); if (flow && !Array.isArray(flow.nodes)) errors.push(`${id}: the Flow file has no nodes`); }
  if (existsSync(join(root, item.casesPath ?? ''))) { const cases = json(id, item.casesPath); if (cases && (!Array.isArray(cases) || !cases.length)) errors.push(`${id}: cases.json must list cases`); }
  for (const name of ['package.json', 'tsconfig.json', 'README.md']) need(id, `${item.typescriptPath}/${name}`);
  if (!existsSync(join(root, item.typescriptPath ?? '', 'test'))) errors.push(`${id}: the TypeScript module has no test folder`);
}

// Kept in place, not in the catalogue: the owner decides what happens to these (glixo.md has no theme type yet).
const heldBack = new Set(['accessible-theme', 'prompt-redactor']);
// Nothing else may be in an example folder: one format only.
const forbiddenFolders = new Set(['csharp', 'go', 'rust', 'wit']);
const forbiddenFiles = new Set(['glixo.extension.json', 'glixo.project.json', 'glixo.module.json', 'reference.json', 'adapter.cjs']);
function walk(directory) {
  for (const name of readdirSync(directory)) {
    if (['.git', 'node_modules', 'dist'].includes(name)) continue;
    const path = join(directory, name);
    const info = lstatSync(path);
    if (info.isSymbolicLink()) { errors.push(`symbolic link: ${relative(root, path)}`); continue; }
    if (info.isDirectory()) { if (forbiddenFolders.has(name)) errors.push(`other format in an example: ${relative(root, path)}/`); else walk(path); continue; }
    if (forbiddenFiles.has(name) || /\.(wasm|zip)$/i.test(name)) errors.push(`other format in an example: ${relative(root, path)}`);
  }
}
for (const name of readdirSync(join(root, 'references'))) {
  if (heldBack.has(name) || !lstatSync(join(root, 'references', name)).isDirectory()) continue;
  walk(join(root, 'references', name));
}
for (const name of readdirSync(join(root, 'references'))) {
  if (name.startsWith('_') || heldBack.has(name) || !lstatSync(join(root, 'references', name)).isDirectory()) continue;
  if (!seen.has(name)) errors.push(`references/${name} is not in reference-index.json`);
}
if (!existsSync(join(root, 'references', '_shared', 'README.md'))) errors.push('references/_shared/README.md is missing');

if (errors.length) {
  console.error(`Reference verification failed (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exitCode = 1;
} else console.log(`Verified ${seen.size} reference entries.`);
