/** What the code of the page calls: the made-up issue server, answered already read. */
export interface IssueServerApi {
  post(path: string, body: unknown): Promise<unknown>;
}

// docs:snippet-start issue-lookup-mcp:typescript
// Asks a tool server, over the Model Context Protocol (MCP), for the summary of one issue. One request, no session.
export async function lookUpIssue({ issueKey }: { issueKey: string }, issueServerApi: IssueServerApi) {
  if (typeof issueKey !== "string" || !/^[A-Z][A-Z0-9]{0,9}-[1-9][0-9]{0,8}$/.test(issueKey)) throw "issue_key_invalid";
  const rpc: any = await issueServerApi.post("/mcp", {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: "issues.lookup", arguments: { issueKey } },
  });
  if (rpc?.jsonrpc !== "2.0" || rpc.id !== 1 || rpc.error !== undefined) throw "mcp_call_failed";
  const content = rpc.result?.content;
  if (!Array.isArray(content)) throw "mcp_result_content_missing";
  if (content.length !== 1 || content[0]?.type !== "text" || typeof content[0].text !== "string") throw "mcp_result_content_invalid";
  return { issueKey, summary: content[0].text };
}
// docs:snippet-end issue-lookup-mcp:typescript
