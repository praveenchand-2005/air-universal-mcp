# Architecture

## Design boundaries

AIR is split into four layers:

1. **MCP server** — exposes stable tools and JSON schemas to AI clients.
2. **Policy engine** — validates requests, enforces consent, rate limits and safety rules.
3. **Core runtime** — coordinates operations, cancellation, timeouts and audit events.
4. **Platform adapter** — performs native OS operations and reports its capabilities.

The MCP server must not call platform APIs directly. It calls the adapter interface through the core runtime.

## Adapter contract

An adapter should implement a typed contract equivalent to:

```ts
export type Capability =
  | "screen.capture"
  | "ui.inspect"
  | "pointer.move"
  | "pointer.click"
  | "pointer.scroll"
  | "keyboard.type"
  | "keyboard.press"
  | "window.list"
  | "window.focus"
  | "app.launch";

export interface AdapterInfo {
  id: string;
  platform: "windows" | "macos" | "linux" | "mock";
  version: string;
  capabilities: Capability[];
  liveControlEnabled: boolean;
}

export interface DesktopAdapter {
  getInfo(): Promise<AdapterInfo>;
  execute(
    operation: DesktopOperation,
    context: ExecutionContext
  ): Promise<OperationResult>;
  cancel?(executionId: string): Promise<void>;
}
```

This is a design contract, not yet a published compiled API. Implementations must validate every operation again at the adapter boundary.

## Execution lifecycle

```text
MCP request
   |
Parse + schema validation
   |
Policy evaluation ---- denied ---> structured error
   |
Consent check -------- required -> request consent
   |
Dry-run? -------------- yes -----> return planned operations
   |
Adapter capability check
   |
Execute with deadline + cancellation token
   |
Audit metadata + structured result
```

## Error model

Use stable error codes: `INVALID_ARGUMENT`, `PERMISSION_REQUIRED`, `POLICY_DENIED`, `NOT_SUPPORTED`, `TIMEOUT`, `CANCELLED`, `ADAPTER_UNAVAILABLE`, and `INTERNAL_ERROR`.

Errors must not leak stack traces, tokens, passwords, or private screen content to model-facing responses.
