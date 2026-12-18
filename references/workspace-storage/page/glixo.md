# Workspace storage *extension*

Reads and writes small values by key, inside one fixed namespace. It is the page form of the public reference
`workspace-storage`. The reference keeps the values in the extension's own storage; a page's function has no storage
call of its own, so this twin keeps the values in a store you pass in and get back (an in-memory store). Pass the store
from the last answer into the next call to carry values from one call to the next.

- Package: me.workspace-storage
- Version: 1.0.0
- License: MIT
- Works with: Glixo 0.8.0 or later
- Listing: example

## Services

### Workspace storage *tools*

Your agent, Flow and the screen use these. The text under each heading is what your agent reads.

- Runs on: server

#### Run storage operation

Gets, sets, lists or deletes one key of the store. A key is 1 to 64 letters (lower case), digits, dots, dashes or
underscores, and starts with a letter or digit; a key like `../outside` is refused. A value is at most 4096 characters.
Start with an empty store, `{}`.

- Changes: nothing
- Takes: Store (data), the keys and values kept so far
- Takes: Operation (`get` or `set` or `list` or `delete`), what to do
- Takes: Key (text), the key to get, set or delete
- Takes: Value (text), the value to set
- Takes: Prefix (text), for list: only keys that start with it
- Returns: Result (data), what the operation found or did
- Returns: Store (data), the store after the operation

```ts
const keyPattern = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const next: Record<string, string> = { ...(store ?? {}) };
const checked = (k: unknown): string => {
  if (typeof k !== "string" || !keyPattern.test(k)) throw "storage_key_invalid";
  return k;
};
if (operation === "get") {
  const k = checked(key);
  return { result: { operation, key: k, value: k in next ? next[k] : null }, store: next };
}
if (operation === "set") {
  const k = checked(key);
  if (typeof value !== "string") throw "value_string_required";
  if (value.length > 4096) throw "value_too_large";
  next[k] = value;
  return { result: { operation, key: k, stored: true }, store: next };
}
if (operation === "list") {
  const wanted = prefix ?? "";
  if (wanted !== "" && !keyPattern.test(wanted)) throw "key_prefix_invalid";
  const keys = Object.keys(next).filter((k) => k.startsWith(wanted)).sort().slice(0, 100);
  return { result: { operation, prefix: wanted, keys }, store: next };
}
if (operation === "delete") {
  const k = checked(key);
  const deleted = k in next;
  delete next[k];
  return { result: { operation, key: k, deleted }, store: next };
}
throw "storage_operation_invalid";
```
