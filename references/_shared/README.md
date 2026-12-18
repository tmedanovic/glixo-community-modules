# Shared reference assets

Golden inputs and expected outputs, protocol examples and schemas that the TypeScript tests of the examples read. A module
can read them; it must not copy or fork their meaning.

Golden outputs are test oracles only. Extension examples must compute their response from their input and the answers of
the services they call.

The workspace search used by the workspace examples matches a case-insensitive substring against slash-separated relative
paths; an empty query returns a bounded listing, not file contents. Search limits are clamped to 1–100, and a truncated
listing represents only the returned sample. Code sorts results before presenting them.

Workspace storage examples use the explicit `workspace-storage/test/` namespace. The MCP example uses the current stateless
Streamable HTTP exchange with per-request version and routing headers; it does not start an initialize handshake or depend
on a session id. The Ollama example's `tags.json` is copied from Ollama's published API documentation. None of these
fixtures qualifies an external host, endpoint or account.

The workflow-text-stats tool uses a frozen White_Space set and counts Unicode scalar values.
