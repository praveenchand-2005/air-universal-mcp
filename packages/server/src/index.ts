#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { AirRuntime, createDefaultAdapter, createDefaultPolicy } from "@air-universal/core";
import type { DesktopOperation } from "@air-universal/protocol";

const server = new McpServer({ name: "air-universal-mcp", version: "0.1.0" });
const runtime = new AirRuntime(createDefaultAdapter(), createDefaultPolicy());

server.tool(
  "air_get_capabilities",
  "Discover the active desktop adapter and only the operations it currently implements.",
  {},
  async () => ({
    content: [{ type: "text", text: JSON.stringify(await runtime.getCapabilities(), null, 2) }]
  })
);

server.tool(
  "air_execute",
  "Execute one supported desktop operation. Dry-run defaults to true. Live control additionally requires local policy and local consent configuration.",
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
    const localConsent = process.env.AIR_LOCAL_CONSENT === "true";
    const result = await runtime.execute(candidate, { dryRun, consentGranted: localConsent });
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      isError: !result.ok
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
