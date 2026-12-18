# Ask a local model *extension*

Lists the models of a local Ollama server and asks one of them a question. It is the page form of the public reference
`ollama-provider`, as two tools that a Flow and your agent can call. The server is a made-up one,
`ollama.example.test`: no real server is involved.

- Package: me.ollama-local-model
- Version: 1.0.0
- License: MIT
- Works with: Glixo 0.8.0 or later
- Listing: example

## Permissions

| Permission | Id | Limits | Why |
|---|---|---|---|
| Web requests | http.client | `ollama.example.test` | Lists the models of the local server and sends it one question. |

## Services

### Local model server *api*

The made-up Ollama server. Every call is one request and one answer.

- Base address: `https://ollama.example.test`
- Headers: Accept = `application/json`

### Local model *tools*

Your agent, Flow and the screen use these. The text under each heading is what your agent reads.

- Runs on: server

#### List models

Lists the names of the models the local server has.

- Changes: nothing
- Returns: Models (list of text), the names of the models

```ts
const answer: any = await localModelServerApi.get("/api/tags", {});
if (!answer || typeof answer !== "object" || !Array.isArray(answer.models)) throw "ollama_tags_invalid";
const models = answer.models
  .map((item: any) => (typeof item?.name === "string" ? item.name : item?.model))
  .filter((name: unknown) => typeof name === "string" && name.length > 0);
return models;
```

#### Ask a local model

Sends one question to one model and returns its answer. The context window is always sent, so the server's own default
cannot silently choose a larger one. A model that answers with a tool call finishes with `tool`.

- Changes: nothing
- Asks first: yes
- Takes: Model (text), the name of the model, like llama3.2
- Takes: Question (text), what to ask
- Takes: Context window tokens (number), the context window to ask for, from 1 to 32768
- Takes: Maximum answer tokens (number), the longest answer to ask for, or 0 for no limit
- Returns: Answer (text), what the model said
- Returns: Finish (`stop` or `length` or `tool` or `unknown`), why the model stopped
- Returns: Input tokens (number), the tokens the server counted in the question
- Returns: Output tokens (number), the tokens the server counted in the answer

```ts
if (typeof model !== "string" || model.trim().length === 0) throw "model_required";
if (!Number.isSafeInteger(contextWindowTokens) || contextWindowTokens < 1 || contextWindowTokens > 32768) throw "context_window_tokens_must_be_between_1_and_32768";
const options: Record<string, number> = { num_ctx: contextWindowTokens };
if (Number.isSafeInteger(maximumAnswerTokens) && maximumAnswerTokens > 0) options.num_predict = maximumAnswerTokens;
const reply: any = await localModelServerApi.post("/api/chat", {
  model,
  messages: [{ role: "user", content: question }],
  stream: false,
  options,
});
if (typeof reply?.message?.content !== "string") throw "ollama_reply_invalid";
const toolCalls = Array.isArray(reply.message.tool_calls) && reply.message.tool_calls.length > 0;
const reason = reply.done_reason;
const finish = toolCalls || reason === "tool" || reason === "tool_calls" ? "tool" : reason === "length" ? "length" : reason === "stop" || !reason ? "stop" : "unknown";
return {
  answer: reply.message.content,
  finish,
  inputTokens: Number.isSafeInteger(reply.prompt_eval_count) ? reply.prompt_eval_count : 0,
  outputTokens: Number.isSafeInteger(reply.eval_count) ? reply.eval_count : 0,
};
```
