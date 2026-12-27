# Issue lookup over MCP *extension*

Looks up the summary of one issue by its key, by asking a tool server over the Model Context Protocol (MCP). The
tracker is an example service, issues.example.test.

- Package: me.issue-lookup-mcp
- Version: 2.0.0
- License: MIT
- Works with: Glixo 0.8.1 or later
- Listing: example

## Permissions

| Permission | Id | Limits | Why |
|---|---|---|---|
| Web requests | http.client | `issues.example.test` | Asks the issue server for the summary of one issue. |

## Services

### Issue server *api*

The made-up MCP server. It answers one tool call per request and keeps no session.

- Base address: `https://issues.example.test`
- Headers: Accept = `application/json`, MCP-Protocol-Version = `2026-07-28`, Mcp-Method = `tools/call`, Mcp-Name = `issues.lookup`

### Issue lookup *tools*

Your agent, Flow and the screen use these. The text under each heading is what your agent reads.

- Runs on: Default machine

#### Look up issue

Returns the summary of one issue, for example `DEMO-17`.

- Effect: write
- Asks first: yes
- Takes: Issue key (text), the key of the issue, like DEMO-17
- Returns: Issue key (text), the key that was asked for
- Returns: Summary (text), what the server says about it

```ts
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
```

## Interface

### Issues *screen*

- Placement: applications
- Icon: search

#### Look up an issue *button*

- Label: Look up an issue
- On click: Open [Issue dialog](#issue-dialog)

### Issue *dialog*

- Title: Look up an issue
- Submit label: Look up
- On submit: [Look up issue](#look-up-issue), then Set [Summary](#issue-dialog) to the result

| Field | Control | Label | Placeholder | Required |
|---|---|---|---|---|
| Issue key | text-input | Issue key | DEMO-17 | yes |
| Summary | output | Summary | | |
