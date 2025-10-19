import http from "node:http";
import process from "node:process";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { searchWorks } from "./search.js";

type TransportKind = "http" | "stdio";

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  return undefined;
}

const transportFromArgs = ((): TransportKind | undefined => {
  const t = getArg("--transport");
  if (t === "http" || t === "stdio") return t;
  return undefined;
})();

const transportKind: TransportKind =
  transportFromArgs || (process.env.TRANSPORT as TransportKind) || "http";
const port = Number(getArg("--port") || process.env.PORT || 3000);

async function main(): Promise<void> {
  const mcp = new McpServer(
    { name: "mcp-openlibrary", version: "0.1.0" },
    { capabilities: { tools: {} } }
  );

  mcp.tool(
    "search_works",
    "Search OpenLibrary works by free-text query.",
    { query: z.string(), limit: z.number().int().min(1).max(50).default(10) },
    async (args: { query: string; limit: number }) => {
      const { query, limit } = args;
      const results = await searchWorks(query, limit);
      return { content: [{ type: "text", text: JSON.stringify(results) }] };
    }
  );

  if (transportKind === "stdio") {
    const transport = new StdioServerTransport();
    await mcp.connect(transport);
    return;
  }

  const httpServer = http.createServer(
    (req: http.IncomingMessage, res: http.ServerResponse) => {
      if (!req.url) {
        res.statusCode = 400;
        res.end("Bad Request");
        return;
      }
      if (req.url === "/healthz") {
        res.statusCode = 200;
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ ok: true }));
        return;
      }
      if (req.url.startsWith("/sse") || req.url.startsWith("/mcp")) {
        req.headers["accept"] = "text/event-stream";

        const httpTransport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined,
          enableJsonResponse: false,
        });

        mcp
          .connect(httpTransport)
          .then(() => {
            return httpTransport.handleRequest(req, res);
          })
          .catch((err) => {
            console.error("Transport error:", err);
            res.statusCode = 500;
            res.end(`Transport error: ${err?.message ?? String(err)}`);
          });
        return;
      }
      res.statusCode = 404;
      res.end("Not Found");
    }
  );

  httpServer.listen(port, () => {
    console.log(
      `mcp-openlibrary listening on :${port} (HTTP/SSE at /sse or /mcp)`
    );
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
