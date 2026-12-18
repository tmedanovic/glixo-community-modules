import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { askLocalModel, listModels } from "../dist/js/handler.js";

// next to the module in a scaffolded project (shared/), in the public repository at references/_shared/
const here = dirname(fileURLToPath(import.meta.url));
const sharedRoot = [resolve(here, "../../../_shared"), resolve(here, "../shared")].find(existsSync);

const vectors = resolve(sharedRoot, "test-vectors/ollama");
const server = (reply) => {
  const calls = [];
  return { calls, get: async (path, query) => (calls.push({ path, query }), reply), post: async (path, body) => (calls.push({ path, body }), reply) };
};
const ask = { model: "llama3.2", question: "Why is the sky blue?", contextWindowTokens: 8192, maximumAnswerTokens: 0 };

test("lists the models of the published /api/tags example", async () => {
  const api = server(JSON.parse(readFileSync(resolve(vectors, "tags.json"), "utf8")));
  assert.deepEqual(await listModels(api), ["deepseek-r1:latest"]);
  assert.deepEqual(api.calls, [{ path: "/api/tags", query: {} }]);
  await assert.rejects(listModels(server({ error: "x" })), (error) => error === "ollama_tags_invalid");
});

test("always sends the context window, and the answer limit when there is one", async () => {
  const api = server({ message: { role: "assistant", content: "Rayleigh scattering." }, done: true, done_reason: "stop", prompt_eval_count: 26, eval_count: 282 });
  assert.deepEqual(await askLocalModel(ask, api), { answer: "Rayleigh scattering.", finish: "stop", inputTokens: 26, outputTokens: 282 });
  assert.deepEqual(api.calls[0].body.options, { num_ctx: 8192 });
  assert.equal(api.calls[0].body.stream, false);
  const limited = server({ message: { role: "assistant", content: "Once" }, done_reason: "length" });
  assert.equal((await askLocalModel({ ...ask, maximumAnswerTokens: 16 }, limited)).finish, "length");
  assert.deepEqual(limited.calls[0].body.options, { num_ctx: 8192, num_predict: 16 });
});

test("a tool-call turn finishes as a tool handoff although the server says stop", async () => {
  const api = server({ message: { role: "assistant", content: "", tool_calls: [{ function: { name: "get_weather", arguments: {} } }] }, done: true, done_reason: "stop" });
  assert.equal((await askLocalModel(ask, api)).finish, "tool");
  assert.equal((await askLocalModel(ask, server({ message: { content: "y" }, done_reason: "load" }))).finish, "unknown");
});

test("refuses a bad model or context window before any request", async () => {
  const api = server({});
  await assert.rejects(askLocalModel({ ...ask, model: " " }, api), (error) => error === "model_required");
  await assert.rejects(askLocalModel({ ...ask, contextWindowTokens: 32769 }, api), (error) => error === "context_window_tokens_must_be_between_1_and_32768");
  await assert.rejects(askLocalModel({ ...ask, contextWindowTokens: 0 }, api), (error) => error === "context_window_tokens_must_be_between_1_and_32768");
  assert.equal(api.calls.length, 0);
  await assert.rejects(askLocalModel(ask, server({ done: true })), (error) => error === "ollama_reply_invalid");
});
