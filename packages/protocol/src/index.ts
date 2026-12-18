export type Platform = "windows" | "macos" | "linux" | "mock";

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
  platform: Platform;
  version: string;
  capabilities: Capability[];
  liveControlEnabled: boolean;
}

export interface ExecutionContext {
  executionId: string;
  dryRun: boolean;
  deadline: number;
  signal: AbortSignal;
}

export type DesktopOperation =
  | { kind: "screen.capture"; display?: number }
  | { kind: "ui.inspect"; windowId?: string }
  | { kind: "pointer.move"; x: number; y: number }
  | { kind: "pointer.click"; x: number; y: number; button?: "left" | "right" | "middle"; clicks?: number }
  | { kind: "pointer.scroll"; deltaX?: number; deltaY: number; x?: number; y?: number }
  | { kind: "keyboard.type"; text: string }
  | { kind: "keyboard.press"; key: string; modifiers?: Array<"CTRL" | "ALT" | "SHIFT" | "META"> }
  | { kind: "window.list" }
  | { kind: "window.focus"; windowId: string }
  | { kind: "app.launch"; app: string; args?: string[] };

export type AirErrorCode =
  | "INVALID_ARGUMENT"
  | "PERMISSION_REQUIRED"
  | "POLICY_DENIED"
  | "NOT_SUPPORTED"
  | "TIMEOUT"
  | "CANCELLED"
  | "ADAPTER_UNAVAILABLE"
  | "INTERNAL_ERROR";

export interface OperationResult<T = unknown> {
  ok: boolean;
  executionId: string;
  dryRun: boolean;
  data?: T;
  error?: { code: AirErrorCode; message: string };
}

export interface DesktopAdapter {
  getInfo(): Promise<AdapterInfo>;
  execute(operation: DesktopOperation, context: ExecutionContext): Promise<OperationResult>;
  cancel?(executionId: string): Promise<void>;
}

export interface PolicyConfig {
  requireConsentForLiveControl: boolean;
  liveControlEnabled: boolean;
  maxExecutionMs: number;
  maxOperationsPerWorkflow: number;
  maxTextLength: number;
}

export const DEFAULT_POLICY: PolicyConfig = {
  requireConsentForLiveControl: true,
  liveControlEnabled: false,
  maxExecutionMs: 15_000,
  maxOperationsPerWorkflow: 20,
  maxTextLength: 4_000
};

export function capabilityFor(operation: DesktopOperation): Capability {
  return operation.kind;
}
