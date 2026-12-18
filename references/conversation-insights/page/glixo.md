# Conversation insights *extension*

Counts what a chat holds, without reading a word of it: how many messages, tool calls and attachments, and how long the
model took. It is the page form of the public reference `conversation-insights`: the same counting rules, written as two
tools that a Flow and your agent can call. It uses no service and asks for no permission.

- Package: me.conversation-insights
- Version: 1.0.0
- License: MIT
- Works with: Glixo 0.8.0 or later
- Listing: example

## Services

### Conversation insights *tools*

Your agent, Flow and the screen use these. The text under each heading is what your agent reads.

- Runs on: server

A count that is missing, negative or not a whole number is read as 0. The tools take counts and sizes only, never the
text of a message, so they cannot copy what was said.

#### Count a message

Counts what one committed message holds, from its role and its counts. A user message adds one user message, an
assistant message one assistant message, any other role neither.

- Changes: nothing
- Takes: Role (text), the role of the message, like user or assistant
- Takes: Tool call count (number), how many tool calls the message holds
- Takes: Tool result count (number), how many tool results the message holds
- Takes: Attachment count (number), how many attachments the message holds
- Returns: Message count (number), always 1
- Returns: User message count (number), 1 for a user message, else 0
- Returns: Assistant message count (number), 1 for an assistant message, else 0
- Returns: Tool call count (number), the tool calls
- Returns: Tool result count (number), the tool results
- Returns: Attachment count (number), the attachments

```ts
const whole = (value: unknown): number => (typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : 0);
return {
  messageCount: 1,
  userMessageCount: role === "user" ? 1 : 0,
  assistantMessageCount: role === "assistant" ? 1 : 0,
  toolCallCount: whole(toolCallCount),
  toolResultCount: whole(toolResultCount),
  attachmentCount: whole(attachmentCount),
};
```

#### Count a completion

Counts one finished model answer: how long it took, how many messages went in, and what the provider says it used. The
provider's own token counts are kept apart from the character sizes, which are estimates.

- Changes: nothing
- Takes: Latency milliseconds (number), how long the answer took
- Takes: User message count (number), the user messages sent
- Takes: Assistant message count (number), the assistant messages sent
- Takes: Tool call count (number), the tool calls in the exchange
- Takes: Tool result count (number), the tool results in the exchange
- Takes: Attachment count (number), the attachments sent
- Takes: Actual usage (data), the token counts the provider reported, or nothing when it reported none
- Takes: Estimated input characters (number), the estimated size of what was sent
- Takes: Estimated output characters (number), the estimated size of the answer
- Returns: Latency milliseconds (number), as given
- Returns: User message count (number), as given
- Returns: Assistant message count (number), as given
- Returns: Tool call count (number), as given
- Returns: Tool result count (number), as given
- Returns: Attachment count (number), as given
- Returns: Actual usage available (yes/no), whether the provider reported token counts
- Returns: Actual usage (data), input, output, cached, reasoning and total tokens, each a count or null
- Returns: Estimated input characters (number), as given
- Returns: Estimated output characters (number), as given
- Returns: Text statistics are estimates (yes/no), always yes

```ts
const whole = (value: unknown): number => (typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : 0);
const usage = actualUsage !== null && typeof actualUsage === "object" && !Array.isArray(actualUsage) ? (actualUsage as Record<string, unknown>) : undefined;
const reported = (key: string): number | null => (usage !== undefined && typeof usage[key] === "number" && Number.isSafeInteger(usage[key]) && (usage[key] as number) >= 0 ? (usage[key] as number) : null);
const actualUsageAvailable = usage !== undefined;
const textStatisticsAreEstimates = true;
actualUsage = usage === undefined ? null : {
  inputTokens: reported("inputTokens"),
  outputTokens: reported("outputTokens"),
  cachedTokens: reported("cachedTokens"),
  reasoningTokens: reported("reasoningTokens"),
  totalTokens: reported("totalTokens"),
};
latencyMilliseconds = whole(latencyMilliseconds);
userMessageCount = whole(userMessageCount);
assistantMessageCount = whole(assistantMessageCount);
toolCallCount = whole(toolCallCount);
toolResultCount = whole(toolResultCount);
attachmentCount = whole(attachmentCount);
estimatedInputCharacters = whole(estimatedInputCharacters);
estimatedOutputCharacters = whole(estimatedOutputCharacters);
return {
  latencyMilliseconds,
  userMessageCount,
  assistantMessageCount,
  toolCallCount,
  toolResultCount,
  attachmentCount,
  actualUsageAvailable,
  actualUsage,
  estimatedInputCharacters,
  estimatedOutputCharacters,
  textStatisticsAreEstimates,
};
```
