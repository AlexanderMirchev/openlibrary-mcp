## MCP OpenLibrary Server

Model Context Protocol server exposing OpenLibrary APIs as tools.

### Tools

- `search_works(query, limit=10)`

### Local development

1. Install Node 20+.
2. Install deps: `npm install`
3. Build: `npm run build`
4. Run HTTP transport: `npm run start:http` (SSE at `/sse`, health at `/healthz`)
5. Or run stdio transport: `npm run start:stdio`

### Docker

Build and run via compose:

```bash
docker compose up --build
```

Server listens on `http://localhost:3000` with SSE at `/sse`.

### Using with an MCP client

Configure your MCP-compatible client to connect via SSE:

```
transport: http
url: http://localhost:3000/sse
```
