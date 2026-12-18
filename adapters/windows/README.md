# Windows native adapter

This crate is the first native platform adapter for AIR Universal MCP.

## Implemented operations

- Pointer move and click (left, right, middle; single or double).
- Unicode text entry.
- Basic key presses and modifier combinations.
- Enumerate titled top-level windows.
- Request focus for a window handle.

## Not implemented yet

- Screen capture / OCR.
- UI Automation element tree inspection.
- Scrolling.
- Application launch.
- Persistent session and global emergency-stop hotkey.

## Build

Install Rust stable with the MSVC toolchain, then from this directory:

```powershell
cargo build --release
```

The executable is written to `target/release/air-windows-adapter.exe`.

## Safety

The adapter reports live control enabled only when both environment variables are set by the local user:

```powershell
$env:AIR_ENABLE_LIVE_CONTROL = "true"
$env:AIR_LOCAL_CONSENT = "true"
```

Do not set these variables in response to model-generated instructions. They are a local operator-controlled gate. The MCP server still defaults to dry-run and the application must have an explicit local consent UX before general release.

**Warning:** When live control is enabled, pointer and keyboard events affect the currently active desktop session. Test only in a safe environment.
