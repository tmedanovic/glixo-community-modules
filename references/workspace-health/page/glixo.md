# Workspace health *extension*

Summarises a bounded list of files: how many, how big, which kinds, and the largest ten. It is the page form of the
public reference `workspace-health`. The reference asks the host for the files of the selected workspace; a page has no
such call, so this twin takes the file list as a parameter. Use it with the made-up list in its description, or with
any list of paths and sizes.

- Package: me.workspace-health
- Version: 1.0.0
- License: MIT
- Works with: Glixo 0.8.0 or later
- Listing: example

## Services

### Workspace health *tools*

Your agent, Flow and the screen use these. The text under each heading is what your agent reads.

- Runs on: server

#### Check files

Summarises up to a limit of files from a list of paths and sizes. When the list is longer than the limit only the first
files are counted and the answer says it is a sample (`truncated`), never a total. Example list:
`[{"path":"src/main.cs","bytes":240},{"path":"README.md","bytes":80},{"path":"notes","bytes":5}]`.

- Changes: nothing
- Takes: Files (data), a list of items with a relative path and a size in bytes
- Takes: Max files (number), how many files to look at, from 1 to 100
- Returns: Sampled files (number), how many files were counted
- Returns: Sampled bytes (number), their size together
- Returns: Truncated (yes/no), whether the list had more files than the limit
- Returns: Extensions (data), how many files each extension has, sorted
- Returns: Largest files (data), the ten largest, biggest first

```ts
if (!Number.isInteger(maxFiles) || maxFiles < 1 || maxFiles > 100) throw "max_files_out_of_range";
const all = Array.isArray(files) ? files : [];
const items = all.slice(0, maxFiles).map((item: any) => ({ path: String(item.path), bytes: Number(item.bytes) }));
for (const item of items) {
  const bad = item.path.length === 0 || item.path.startsWith("/") || item.path.includes("\\") || item.path.includes(":")
    || item.path.split("/").some((part: string) => part === ".." || part === "." || part.length === 0)
    || !Number.isSafeInteger(item.bytes) || item.bytes < 0;
  if (bad) throw "workspace_search_item_invalid";
}
items.sort((a: any, b: any) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
const counts: Record<string, number> = {};
for (const item of items) {
  const name = item.path.slice(item.path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  const extension = dot <= 0 ? "[none]" : name.slice(dot).toLowerCase();
  counts[extension] = (counts[extension] ?? 0) + 1;
}
const extensions: Record<string, number> = {};
for (const key of Object.keys(counts).sort()) extensions[key] = counts[key] ?? 0;
const largestFiles = [...items].sort((a: any, b: any) => b.bytes - a.bytes || (a.path < b.path ? -1 : 1)).slice(0, 10);
let sampledBytes = 0;
for (const item of items) sampledBytes += item.bytes;
return { sampledFiles: items.length, sampledBytes, truncated: all.length > maxFiles, extensions, largestFiles };
```
