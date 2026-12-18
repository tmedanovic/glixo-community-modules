/** What the code of the page calls: the made-up Ollama server of the page, answered already read. */
export interface LocalModelServerApi {
  get(path: string, query: Record<string, unknown>): Promise<unknown>;
  post(path: string, body: unknown): Promise<unknown>;
}

// docs:snippet-start provider-discovery:typescript
// Asks the server which models it has: GET /api/tags.
export async function listModels(localModelServerApi: LocalModelServerApi): Promise<string[]> {
  const answer: any = await localModelServerApi.get("/api/tags", {});
  if (!answer || typeof answer !== "object" || !Array.isArray(answer.models)) throw "ollama_tags_invalid";
  const models = answer.models
    .map((item: any) => (typeof item?.name === "string" ? item.name : item?.model))
    .filter((name: unknown) => typeof name === "string" && name.length > 0);
  return models;
}
// docs:snippet-end provider-discovery:typescript

// docs:snippet-start provider-request:typescript
// Sends one question to one model: POST /api/chat, answered at once. The context window is always sent, so the
// server's own default cannot silently choose a larger one.
export async function askLocalModel(
  { model, question, contextWindowTokens, maximumAnswerTokens }:
    { model: string; question: string; contextWindowTokens: number; maximumAnswerTokens: number },
  localModelServerApi: LocalModelServerApi,
) {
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
}
// docs:snippet-end provider-request:typescript
