# Glixo extensions

Glixo extensions maintained by [Tomislav Medanovic](https://github.com/tmedanovic). This is the home for extensions we select to ship with Glixo, and for examples other developers can use to build their own.

There is **one format** for an extension: a Markdown page, `glixo.md`, and the TypeScript in it. Each example here is that
format, shown three ways: the TypeScript you write, the `glixo.md` page it is packed into, and the Flow the same function
makes. Being in this repository does not mean an extension is bundled with a Glixo release.

## Choose an example

| Example | What it does |
| --- | --- |
| [Ask a local model](references/ollama-provider) | Lists the models of an Ollama server and asks one a question. |
| [Workspace health](references/workspace-health) | Checks a workspace and reports problems. |
| [Document search](references/document-index) | Searches project files and returns matching excerpts. |
| [Extension storage](references/workspace-storage) | Saves and reads extension data. |
| [Issue lookup](references/issue-lookup-mcp) | Looks up issues through an MCP server. |
| [Mail watcher](references/mail-watch) | Watches an inbox and keeps who sent each new message and when. |
| [Conversation insights](references/conversation-insights) | Counts messages and tool usage without reading prompt text. |
| [Workflow text stats](references/workflow-text-stats) | Counts words and characters as a workflow step. |

There is also a [review checklist](references/review-checklist) for checking an extension before sharing it.

Every example is a folder `references/<example>/`:

- `typescript/`: the TypeScript as you write it (`src/handler.ts`), with its tests. `npm install && npm test`.
- `page/glixo.md`: the same code as one page, the form you publish. `page/*.flow.json` is its Flow, `page/cases.json` the cases its code must pass.

All services are made up (`*.example.test`); no real service is involved.

## Check an example

Use Node.js 22 or newer.

```sh
npm run verify        # the layout of every example
npm run test:pages    # the TypeScript of every page against its cases
npm run test:modules  # npm install and npm test in every TypeScript module
```

Start a project of your own from an example with [`glxdev`](https://www.npmjs.com/package/@glixo/glxdev):
`glxdev new --kind reference --reference workflow-text-stats --package-id org.example.text-stats --name "Text statistics" --publisher org.example`.
See the [developer docs](https://docs.glixo.dev/) for the page format and the commands.

## License

[MIT](LICENSE), unless a directory includes a separate third-party notice.
