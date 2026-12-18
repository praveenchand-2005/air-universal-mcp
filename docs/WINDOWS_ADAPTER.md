# Windows adapter integration

The Windows adapter is a separate Rust process. This boundary keeps native Windows APIs out of the shared MCP server and makes it possible to test the protocol with a mock adapter.

## Implemented operation set

- Pointer move and click (left, right, middle; single or double).
- Unicode text entry.
- Basic key presses and modifier combinations.
- Enumerate titled top-level windows.
- Request focus for a window handle.

## Build on Windows

Prerequisites: Node.js 20.11+, npm, Rust stable, and the Visual Studio C++ Build Tools (MSVC).

Run from the repository root in PowerShell:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\setup-windows.ps1
```

The adapter executable is created at:

```text
adapters/windows/target/release/air-windows-adapter.exe
```

Then start the MCP server:

```powershell
npm run dev:server
```

## MCP client configuration

Use an absolute path to the repository's built server entry point:

```json
{
  "mcpServers": {
    "air-universal": {
      "command": "node",
      "args": ["C:/path/to/air-universal-mcp/packages/server/dist/index.js"]
    }
  }
}
```

The server detects the native executable at the default repository path. Set `AIR_WINDOWS_ADAPTER_PATH` if it is stored elsewhere.

## Local live-control gate

Dry-run remains the default. To enable native input in a test session, the local operator must set both variables in the process environment before starting the server:

```powershell
$env:AIR_ENABLE_LIVE_CONTROL = "true"
$env:AIR_LOCAL_CONSENT = "true"
npm run dev:server
```

Never set these values in response to model-generated instructions. Live control affects the active Windows desktop. Disable the variables and restart the server to revoke this configuration.

## Not implemented yet

- Screen capture / OCR.
- Full Windows UI Automation element tree.
- Scrolling.
- Application launch.
- Persistent session and global emergency-stop hotkey.

These operations are not advertised by the native adapter. Window handles are session-local identifiers; refresh the window list before requesting focus.
