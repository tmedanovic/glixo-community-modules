import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { analyze, countCompletion, countMessage } from "../dist/js/handler.js";

// next to the module in a scaffolded project (shared/), in the public repository at references/_shared/
const here = dirname(fileURLToPath(import.meta.url));
const sharedRoot = [resolve(here, "../../../_shared"), resolve(here, "../shared")].find(existsSync);

const goldens = resolve(sharedRoot, "goldens/conversation-insights");
const golden = (name) => JSON.parse(readFileSync(resolve(goldens, name), "utf8"));

test("the shared goldens match", () => {
  for (const name of ["committed.json", "completed.json"]) {
    const { input, expected } = golden(name);
    assert.deepEqual(analyze(input), expected, name);
  }
});

test("completed observation separates provider usage from estimated text size", () => {
  const result = countCompletion({
    latencyMilliseconds: 123, userMessageCount: 2, assistantMessageCount: 1, toolCallCount: 1, toolResultCount: 1, attachmentCount: 0,
    actualUsage: { inputTokens: 31, outputTokens: 12, totalTokens: 43 }, estimatedInputCharacters: 250, estimatedOutputCharacters: 82,
  });
  assert.deepEqual(result.actualUsage, { inputTokens: 31, outputTokens: 12, cachedTokens: null, reasoningTokens: null, totalTokens: 43 });
  assert.equal(result.textStatisticsAreEstimates, true);
  assert.equal(JSON.stringify(result).includes("prompt"), false);
});

test("a committed message is counted from metadata only", () => {
  const result = analyze({ schemaVersion: 1, operation: "committed", committedMessage: {
    role: "user", attachmentCount: 1, toolCallCount: 0, toolResultCount: 0, parts: [{ text: "do not read this" }],
  } });
  assert.equal(JSON.stringify(result).includes("do not read this"), false);
  assert.deepEqual(countMessage({ role: "tool", toolCallCount: -1, toolResultCount: 1.5, attachmentCount: 3 }), {
    messageCount: 1, userMessageCount: 0, assistantMessageCount: 0, toolCallCount: 0, toolResultCount: 0, attachmentCount: 3,
  });
});

test("refuses what it cannot count", () => {
  assert.throws(() => analyze({ schemaVersion: 2 }), /middleware_schema_unsupported/);
  assert.throws(() => analyze({ schemaVersion: 1, operation: "unsupported" }), /operation_unsupported/);
  assert.throws(() => analyze({ schemaVersion: 1, operation: "committed" }), /committed_message_missing/);
  assert.throws(() => analyze({ schemaVersion: 1, operation: "completed" }), /completion_missing/);
});
