// Runs the TypeScript of every function of a page example against its cases.
//   node scripts/run-page-cases.mjs [example id ...]      (every references/<id>/page/cases.json when no id is given)
// A cases file is a list of { fn?, name, args, mock?, expect | throws, expectCall? }:
//   fn          the heading of the function (the first function of the page when left out)
//   args        what the function takes, by id ("Tool call count" is toolCallCount)
//   mock        the answer of each api of the page, by id ("Issue server" is issueServerApi); get and post return it
//   expect      what the function must return; throws: what it must throw
//   expectCall  the first request the code made: { path, body } for a post, { path, query } for a get
// A case { source, items, arrives? } is not run here: it is what a source's service answers in the page's demo.
// good(message) and bad(message), Glixo's answers of a health check, are stood in as { good, message }.
// good(message) and bad(message), Glixo's answers of a health check, are stood in as { good, message }.
// The code is the text of the page: the ts block under the function heading, run with its Takes lines as parameters.
import { mkdtempSync, readFileSync, readdirSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'references');
const camel = (name) => name.replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).map((word, at) => (at ? word[0].toUpperCase() + word.slice(1) : word[0].toLowerCase() + word.slice(1))).join('');

/** { apis: [id], functions: [{ heading, params: [id], body }] } read from the page text. */
export function readPage(text) {
  const apis = [...text.matchAll(/^### (.+?) \*api\*\s*$/gm)].map((match) => `${camel(match[1])}Api`);
  const functions = [];
  const heads = [...text.matchAll(/^#### (.+?)\s*$/gm)];
  heads.forEach((head, at) => {
    const section = text.slice(head.index + head[0].length, at + 1 < heads.length ? heads[at + 1].index : text.length);
    const code = /```ts\n([\s\S]*?)\n```/.exec(section);
    if (!code) return;
    const params = [...section.matchAll(/^- Takes: (.+?) \(/gm)].map((match) => camel(match[1]));
    functions.push({ heading: head[1], params, body: code[1] });
  });
  return { apis, functions };
}

export async function runCases(id) {
  const folder = join(root, id, 'page');
  const page = readPage(readFileSync(join(folder, 'glixo.md'), 'utf8'));
  // A case with `source` gives the records a demo's table shows; no function runs for it.
  const cases = JSON.parse(readFileSync(join(folder, 'cases.json'), 'utf8')).filter((item) => item.source === undefined);
  const scratch = mkdtempSync(join(tmpdir(), 'page-cases-'));
  let failed = 0;
  try {
    for (const [index, item] of cases.entries()) {
      const fn = page.functions.find((candidate) => !item.fn || candidate.heading === item.fn);
      if (!fn) throw new Error(`${id}: no function "${item.fn}"`);
      const file = join(scratch, `f${index}.ts`);
      const apis = page.apis.map((api) => `const ${api} = { get: async (p: string, q: any) => { mock.calls.push({ path: p, query: q }); return mock.${api}; }, post: async (p: string, b: any) => { mock.calls.push({ path: p, body: b }); return mock.${api}; } };`).join('\n');
      writeFileSync(file, `export async function f({ ${fn.params.join(', ')} }: any, mock: any): Promise<any> {\n${apis}\nconst good = (message: string) => ({ good: true, message });\nconst bad = (message: string) => ({ good: false, message });\n${fn.body}\n}\n`);
      const { f } = await import(`${pathToFileURL(file).href}`);
      const mock = { ...(item.mock ?? {}), calls: [] };
      let got;
      try { got = { ok: await f(item.args, mock) }; } catch (error) { got = { throws: String(error) }; }
      let pass = item.throws !== undefined ? got.throws === item.throws : isDeepStrictEqual(got.ok, item.expect);
      if (item.expectCall) pass = pass && isDeepStrictEqual(mock.calls[0], item.expectCall);
      if (!pass) { failed += 1; console.log(`FAIL ${id}: ${item.name ?? index} got ${JSON.stringify(got)} calls ${JSON.stringify(mock.calls)}`); }
    }
  } finally { rmSync(scratch, { recursive: true, force: true }); }
  console.log(`${failed ? 'FAILED' : 'ok'}   ${id}: ${cases.length - failed}/${cases.length} cases`);
  return failed;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2).length ? process.argv.slice(2)
    : readdirSync(root).filter((name) => existsSync(join(root, name, 'page', 'cases.json')));
  let failed = 0;
  for (const id of ids) failed += await runCases(id);
  process.exit(failed ? 1 : 0);
}
