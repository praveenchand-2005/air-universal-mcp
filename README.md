# AIR Universal MCP

A cross-platform desktop automation agent exposed through the Model Context Protocol (MCP). It is designed so AI clients can discover capabilities, inspect the desktop, interact with applications, and execute carefully scoped actions through a local, permission-aware runtime.

> **Status:** Architecture and repository bootstrap. Platform adapters are being implemented incrementally. Do not assume real desktop control is available until an adapter reports its capabilities and passes the platform test suite.

## Goals

- One MCP interface for desktop observation and control across operating systems.
- Pluggable platform adapters rather than OS-specific logic inside MCP tools.
- Explicit permission gates, dry-run support, action limits, and audit events.
- Clear capability discovery so an AI client never assumes unsupported operations.
- Downloadable releases and reproducible developer setup.

## Architecture

```text
AI client (Claude Desktop, Cursor, other MCP host)
                 |
                 | MCP over stdio
                 v
       AIR Universal MCP Server
       - tool discovery and schemas
       - policy / consent checks
       - validation and audit events
                 |
                 v
          Adapter interface
          /       |       \
       Windows   macOS    Linux
          |        |        |
       Native OS APIs / accessibility / screen capture
```

The MCP server owns the stable tool contract. Each platform adapter advertises the operations it actually implements. Unsupported methods return a structured `NOT_SUPPORTED` result instead of silently doing nothing.

## Planned capability groups

| Group | Purpose |
|---|---|
| Discovery | Report platform, runtime version, and available capabilities |
| Observation | Capture a screenshot, inspect accessible UI elements |
| Pointer | Move, click, double-click, scroll |
| Keyboard | Type text and send key combinations |
| Window/app | List, focus, launch, and inspect windows/apps |
| Workflow | Execute a bounded sequence with cancellation |
| Safety | Dry-run, consent, policy limits, and audit log |

## Safety model

- Dry-run is the default for any action sequence that can change state.
- The adapter must require explicit permission before live desktop control.
- Every action is schema-validated and bounded by time and operation limits.
- No hidden background capture, credential extraction, or bypass of OS security prompts.
- A stop/cancel path must remain available during automation.
- Sensitive input is never logged; audit events contain action metadata only.
- Tool responses distinguish observed facts, inferred information, and unsupported operations.

## Repository layout

```text
packages/
  protocol/       Shared MCP schemas and result types
  server/         MCP server and policy enforcement
  core/           Adapter contract, scheduler, cancellation, audit
  adapters/
    windows/      Windows native implementation (planned)
    macos/        macOS implementation (planned)
    linux/        Linux implementation (planned)
docs/
  ARCHITECTURE.md
  SECURITY.md
  MCP_CLIENTS.md
  PLATFORM_STATUS.md
examples/
  mcp-client-config.json
```

## Development

The initial implementation targets Node.js 20+ and TypeScript for the cross-platform protocol/server layer. Platform-specific functionality belongs in native adapters (Rust is the preferred choice where native APIs and low-level input handling are needed).

The first milestone is the platform-independent MCP contract and a safe mock adapter. Native adapters will be added behind that contract, with tests and explicit capability reporting.

## Roadmap

- [x] Create independent public repository and project documentation
- [ ] Define versioned adapter and capability contracts
- [ ] Implement MCP server with discovery and mock adapter
- [ ] Add policy engine, consent flow, dry-run, and cancellation
- [ ] Implement and test Windows adapter
- [ ] Implement macOS and Linux adapters
- [ ] Add release builds, signing, checksums, and installation guides
- [ ] Add end-to-end tests against supported desktop environments

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security-sensitive changes must include tests and documentation.

## License

MIT. See [LICENSE](LICENSE).
