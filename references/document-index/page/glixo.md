# Document index *extension*

Finds documents by a part of their path and shows a short excerpt of each. It is the page form of the public reference
`document-index`. The reference asks the host to search the selected workspace; a page has no such call, so this twin
searches a list of documents you pass in (paths with their text), which stands for the made-up file tree of the demo.

- Package: me.document-index
- Version: 1.0.0
- License: MIT
- Works with: Glixo 0.8.0 or later
- Listing: example

## Services

### Document index *tools*

Your agent, Flow and the screen use these. The text under each heading is what your agent reads.

- Runs on: server

#### Search documents

Finds the documents whose path holds the query (capital letters do not matter), sorted by path, at most the limit.
A document of more than 4096 bytes gets no excerpt; the others get their first bytes, never cut inside a character.
Example documents: `[{"path":"docs/guide.md","text":"# Guide"},{"path":"docs/api.md","text":"# API"}]`.

- Changes: nothing
- Takes: Query (text), the part of a path to look for
- Takes: Documents (data), a list of items with a relative path and their text
- Takes: Limit (number), how many documents at most, from 1 to 20
- Takes: Excerpt bytes (number), the longest excerpt, from 1 to 96
- Returns: Items (data), the documents found with path, size, excerpt and whether it was cut
- Returns: Truncated (yes/no), whether more documents matched than the limit

```ts
if (typeof query !== "string" || query.trim().length === 0 || query.length > 128) throw "query_invalid";
if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw "result_limit_invalid";
if (!Number.isInteger(excerptBytes) || excerptBytes < 1 || excerptBytes > 96) throw "excerpt_limit_invalid";
const size = (s: string): number => unescape(encodeURIComponent(s)).length;
const all: any[] = Array.isArray(documents) ? documents : [];
const matches = all
  .filter((d: any) => String(d.path).toLowerCase().includes(query.toLowerCase()))
  .sort((a: any, b: any) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
const items = matches.slice(0, limit).map((d: any) => {
  const bytes = size(String(d.text));
  if (bytes > 4096) return { path: d.path, bytes, excerpt: null, excerptTruncated: true };
  let excerpt = "";
  let used = 0;
  for (const ch of String(d.text)) {
    const width = size(ch);
    if (used + width > excerptBytes) break;
    excerpt += ch;
    used += width;
  }
  return { path: d.path, bytes, excerpt, excerptTruncated: bytes > excerptBytes };
});
return { items, truncated: matches.length > limit };
```
