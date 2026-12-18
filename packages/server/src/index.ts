#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { AirRuntime, MockAdapter } from "@air-universal/core";
import type { DesktopOperation } from "@air-universal/protocol";

const server = new McpServer({ name: "air-universal-mcp", version: "0.1.0" });
const runtime = new AirRuntime(new MockAdapter());

server.tool(
  "air_get_capabilities",
  "Discover the platform adapter and the desktop operations it actually supports.",
  {},
  async () => ({
    content: [{ type: "text", text: JSON.stringify(await runtime.getCapabilities(), null, 2) }]
  })
);

server.tool(
  "air_execute",
  "Validate and execute one desktop operation. Dry-run is the default; this bootstrap currently uses a mock adapter and performs no real desktop actions.",
  {
    operation: z.enum([
      "screen.capture", "ui.inspect", "pointer.move", "pointer.click", "pointer.scroll",
      "keyboard.type", "keyboard.press", "window.list", "window.focus", "app.launch"
    ]),
    payload: z.record(z.unknown()).default({}),
    dryRun: z.boolean().default(true)
  },
  async ({ operation, payload, dryRun }) => {
    const candidate = { kind: operation, ...payload } as DesktopOperation;
    const result = await runtime.execute(candidate, { dryRun });
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      isError: !result.ok
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
