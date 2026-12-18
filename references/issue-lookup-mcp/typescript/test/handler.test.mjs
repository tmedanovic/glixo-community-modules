import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { lookUpIssue } from "../dist/js/handler.js";

// next to the module in a scaffolded project (shared/), in the public repository at references/_shared/
const here = dirname(fileURLToPath(import.meta.url));
const sharedRoot = [resolve(here, "../../../_shared"), resolve(here, "../shared")].find(existsSync);

const golden = JSON.parse(readFileSync(resolve(sharedRoot, "goldens/issue-lookup-mcp/stateless-streamable-http.json"), "utf8"));
const server = (reply) => {
  const calls = [];
  return { calls, post: async (path, body) => (calls.push({ path, body }), reply) };
};
const answer = (text) => ({ jsonrpc: "2.0", id: 1, result: { content: [{ type: "text", text }] } });

test("asks the tool server once and returns its text", async () => {
  const api = server(answer("DEMO-17 is open"));
  assert.deepEqual(await lookUpIssue({ issueKey: "DEMO-17" }, api), { issueKey: "DEMO-17", summary: "DEMO-17 is open" });
  assert.equal(api.calls.length, 1);
  assert.equal(api.calls[0].path, "/mcp");
  assert.equal(api.calls[0].body.method, "tools/call");
  assert.deepEqual(api.calls[0].body.params, { name: "issues.lookup", arguments: { issueKey: "DEMO-17" } });
});

test("the shared golden answer is read the same way", async () => {
  const api = server(golden.expectedResponse.body);
  const found = await lookUpIssue({ issueKey: golden.request.body.params.arguments.issueKey }, api);
  assert.equal(found.summary, golden.expectedResponse.body.result.content[0].text);
});

test("refuses malformed issue keys before any request", async () => {
  const api = server(answer("x"));
  for (const key of ["DEMO-0", "demo-17", "DEMO-17\n", "DEMO"]) await assert.rejects(lookUpIssue({ issueKey: key }, api), (error) => error === "issue_key_invalid");
  assert.equal(api.calls.length, 0);
});

test("rejects a refusal, a missing result and more than one part", async () => {
  await assert.rejects(lookUpIssue({ issueKey: "DEMO-1" }, server({ jsonrpc: "2.0", id: 1, error: { code: -1 } })), (error) => error === "mcp_call_failed");
  await assert.rejects(lookUpIssue({ issueKey: "DEMO-1" }, server({ jsonrpc: "2.0", id: 2, result: { content: [] } })), (error) => error === "mcp_call_failed");
  await assert.rejects(lookUpIssue({ issueKey: "DEMO-1" }, server({ jsonrpc: "2.0", id: 1, result: {} })), (error) => error === "mcp_result_content_missing");
  await assert.rejects(lookUpIssue({ issueKey: "DEMO-1" }, server({ jsonrpc: "2.0", id: 1, result: { content: [{ type: "text", text: "a" }, { type: "text", text: "b" }] } })), (error) => error === "mcp_result_content_invalid");
});
