type JsonObject = Record<string, unknown>;

// docs:snippet-start conversation-insights-handler:typescript
// Counts only: a message's role and counts, never its text. A count that is missing, negative or not a whole number is 0.
export function countMessage({ role, toolCallCount, toolResultCount, attachmentCount }: {
  role: string; toolCallCount: number; toolResultCount: number; attachmentCount: number;
}) {
  const whole = (value: unknown): number => (typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : 0);
  return {
    messageCount: 1,
    userMessageCount: role === "user" ? 1 : 0,
    assistantMessageCount: role === "assistant" ? 1 : 0,
    toolCallCount: whole(toolCallCount),
    toolResultCount: whole(toolResultCount),
    attachmentCount: whole(attachmentCount),
  };
}

// The provider's own token counts stay apart from the character sizes, which are estimates.
export function countCompletion({
  latencyMilliseconds, userMessageCount, assistantMessageCount, toolCallCount, toolResultCount, attachmentCount,
  actualUsage, estimatedInputCharacters, estimatedOutputCharacters,
}: {
  latencyMilliseconds: number; userMessageCount: number; assistantMessageCount: number; toolCallCount: number;
  toolResultCount: number; attachmentCount: number; actualUsage: unknown;
  estimatedInputCharacters: number; estimatedOutputCharacters: number;
}) {
  const whole = (value: unknown): number => (typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : 0);
  const usage = actualUsage !== null && typeof actualUsage === "object" && !Array.isArray(actualUsage) ? (actualUsage as Record<string, unknown>) : undefined;
  const reported = (key: string): number | null => (usage !== undefined && typeof usage[key] === "number" && Number.isSafeInteger(usage[key]) && (usage[key] as number) >= 0 ? (usage[key] as number) : null);
  return {
    latencyMilliseconds: whole(latencyMilliseconds),
    userMessageCount: whole(userMessageCount),
    assistantMessageCount: whole(assistantMessageCount),
    toolCallCount: whole(toolCallCount),
    toolResultCount: whole(toolResultCount),
    attachmentCount: whole(attachmentCount),
    actualUsageAvailable: usage !== undefined,
    actualUsage: usage === undefined ? null : {
      inputTokens: reported("inputTokens"),
      outputTokens: reported("outputTokens"),
      cachedTokens: reported("cachedTokens"),
      reasoningTokens: reported("reasoningTokens"),
      totalTokens: reported("totalTokens"),
    },
    estimatedInputCharacters: whole(estimatedInputCharacters),
    estimatedOutputCharacters: whole(estimatedOutputCharacters),
    textStatisticsAreEstimates: true,
  };
}
// docs:snippet-end conversation-insights-handler:typescript

function object(value: unknown): JsonObject | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as JsonObject) : undefined;
}

/** What the host sends a message observer: a committed message or a completed model call (the shape of the shared goldens). */
export function analyze(inputValue: unknown): JsonObject {
  const input = object(inputValue);
  if (input?.schemaVersion !== 1) throw new Error("middleware_schema_unsupported");
  if (input.operation === "committed") {
    const message = object(input.committedMessage);
    if (!message) throw new Error("committed_message_missing");
    return {
      observation: { schemaVersion: 1, ...countMessage({
        role: String(message.role), toolCallCount: message.toolCallCount as number,
        toolResultCount: message.toolResultCount as number, attachmentCount: message.attachmentCount as number,
      }) },
      auditDescription: "insights-recorded",
    };
  }
  if (input.operation === "completed") {
    const completion = object(input.completion);
    if (!completion) throw new Error("completion_missing");
    return {
      observation: { schemaVersion: 1, ...countCompletion({
        latencyMilliseconds: completion.latencyMilliseconds as number,
        userMessageCount: completion.userMessageCount as number,
        assistantMessageCount: completion.assistantMessageCount as number,
        toolCallCount: completion.toolCallCount as number,
        toolResultCount: completion.toolResultCount as number,
        attachmentCount: completion.attachmentCount as number,
        actualUsage: completion.actualUsage,
        estimatedInputCharacters: completion.estimatedInputCharacters as number,
        estimatedOutputCharacters: completion.estimatedOutputCharacters as number,
      }) },
      auditDescription: "analysis-complete",
    };
  }
  throw new Error("operation_unsupported");
}
