# Windows adapter integration

The Windows adapter is a separate Rust process. This boundary keeps native Windows APIs out of the shared MCP server and makes it possible to test the protocol with a mock adapter.

## Current operation flow

1. The MCP client connects to the Node.js server over stdio.
2. The server validates the operation and applies the shared safety policy.
3. The Windows adapter receives one JSON operation on stdin.
4. It returns one JSON result on stdout.
5. Diagnostic output belongs on stderr only.

## Build and run manually

```powershell
cd adapters/windows
cargo build --release
.`targeteleaseair-windows-adapter.exe` --info
```

For an operation, send one JSON object to stdin, for example:

```json
{"kind":"window.list"}
```

## Capability limitations

The adapter does not currently capture the screen or expose the Windows UI Automation tree. Those capabilities must not be advertised until their implementations and tests are merged. Window handles are session-local identifiers; clients should refresh the window list before requesting focus.
