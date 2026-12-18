# Connecting an MCP client

The project will use MCP over stdio so a local AI client can start the server as a child process. Once the server package is implemented and released, a client configuration will resemble:

```json
{
  "mcpServers": {
    "air-universal": {
      "command": "npx",
      "args": ["--yes", "@air-universal/mcp-server"]
    }
  }
}
```

The package name above is a proposed release name; it is not published yet. During local development, point `command` and `args` at the built server entry point.

After connecting, the client should call the capability-discovery tool first. It must not assume screen capture, pointer, keyboard, or window control is available merely because the server connected.

## Client requirements

- Support MCP stdio transport.
- Keep the user's desktop permission decision outside model-generated content.
- Display structured errors and consent prompts.
- Do not automatically retry a denied or state-changing operation.
