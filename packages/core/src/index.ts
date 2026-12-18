import {
  capabilityFor,
  DEFAULT_POLICY,
  type AdapterInfo,
  type DesktopAdapter,
  type DesktopOperation,
  type ExecutionContext,
  type OperationResult,
  type PolicyConfig
} from "@air-universal/protocol";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

export interface ExecuteOptions {
  dryRun?: boolean;
  consentGranted?: boolean;
  timeoutMs?: number;
}

export class AirRuntime {
  constructor(
    private readonly adapter: DesktopAdapter,
    private readonly policy: PolicyConfig = DEFAULT_POLICY
  ) {}

  async getCapabilities() {
    const info = await this.adapter.getInfo();
    return {
      ...info,
      liveControlEnabled: info.liveControlEnabled && this.policy.liveControlEnabled
    };
  }

  async execute(operation: DesktopOperation, options: ExecuteOptions = {}): Promise<OperationResult> {
    const executionId = randomUUID();
    const dryRun = options.dryRun ?? true;
    const info = await this.adapter.getInfo();
    const capability = capabilityFor(operation);

    if (!info.capabilities.includes(capability)) {
      return { ok: false, executionId, dryRun, error: { code: "NOT_SUPPORTED", message: `Adapter does not support ${capability}` } };
    }

    if (operation.kind === "keyboard.type" && operation.text.length > this.policy.maxTextLength) {
      return { ok: false, executionId, dryRun, error: { code: "INVALID_ARGUMENT", message: "Text exceeds the configured length limit" } };
    }

    if (dryRun) {
      return { ok: true, executionId, dryRun: true, data: { plannedOperation: operation, note: "No desktop action was performed." } };
    }

    if (!this.policy.liveControlEnabled || !info.liveControlEnabled) {
      return { ok: false, executionId, dryRun: false, error: { code: "POLICY_DENIED", message: "Live control is disabled by trusted local policy." } };
    }

    if (this.policy.requireConsentForLiveControl && !options.consentGranted) {
      return { ok: false, executionId, dryRun: false, error: { code: "PERMISSION_REQUIRED", message: "Explicit local consent is required." } };
    }

    const timeoutMs = Math.min(options.timeoutMs ?? this.policy.maxExecutionMs, this.policy.maxExecutionMs);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const context: ExecutionContext = {
      executionId,
      dryRun: false,
      deadline: Date.now() + timeoutMs,
      signal: controller.signal
    };

    try {
      return await this.adapter.execute(operation, context);
    } catch (error) {
      if (controller.signal.aborted) {
        return { ok: false, executionId, dryRun: false, error: { code: "TIMEOUT", message: "Operation exceeded its time limit." } };
      }
      return { ok: false, executionId, dryRun: false, error: { code: "INTERNAL_ERROR", message: error instanceof Error ? error.message : "Unknown adapter error" } };
    } finally {
      clearTimeout(timer);
    }
  }
}

export class MockAdapter implements DesktopAdapter {
  async getInfo(): Promise<AdapterInfo> {
    return {
      id: "air-mock",
      platform: "mock",
      version: "0.1.0",
      capabilities: ["screen.capture", "ui.inspect", "pointer.move", "pointer.click", "pointer.scroll", "keyboard.type", "keyboard.press", "window.list", "window.focus", "app.launch"],
      liveControlEnabled: false
    };
  }

  async execute(operation: DesktopOperation, context: ExecutionContext): Promise<OperationResult> {
    return {
      ok: true,
      executionId: context.executionId,
      dryRun: context.dryRun,
      data: { adapter: "mock", acceptedOperation: operation, simulated: true }
    };
  }
}

interface AdapterEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export class WindowsProcessAdapter implements DesktopAdapter {
  private readonly executable: string;

  constructor(executable = process.env.AIR_WINDOWS_ADAPTER_PATH ??
    resolve(process.cwd(), "adapters/windows/target/release/air-windows-adapter.exe")) {
    this.executable = executable;
  }

  private run(args: string[], input?: string): string {
    if (!existsSync(this.executable)) {
      throw new Error(`Windows adapter executable not found: ${this.executable}. Build it with cargo build --release in adapters/windows.`);
    }
    return execFileSync(this.executable, args, {
      input,
      encoding: "utf8",
      timeout: 10_000,
      windowsHide: true,
      env: process.env
    }).trim();
  }

  async getInfo(): Promise<AdapterInfo> {
    const envelope = JSON.parse(this.run(["--info"])) as AdapterEnvelope<AdapterInfo>;
    if (!envelope.ok || !envelope.data) throw new Error(envelope.error ?? "Windows adapter did not return capability data");
    return envelope.data;
  }

  async execute(operation: DesktopOperation, context: ExecutionContext): Promise<OperationResult> {
    if (context.signal.aborted) {
      return { ok: false, executionId: context.executionId, dryRun: false, error: { code: "CANCELLED", message: "Execution was cancelled before dispatch." } };
    }
    const envelope = JSON.parse(this.run([], JSON.stringify(operation))) as AdapterEnvelope<unknown>;
    if (!envelope.ok) {
      return { ok: false, executionId: context.executionId, dryRun: false, error: { code: "INTERNAL_ERROR", message: envelope.error ?? "Windows adapter failed" } };
    }
    return { ok: true, executionId: context.executionId, dryRun: false, data: envelope.data };
  }
}

export function createDefaultAdapter(): DesktopAdapter {
  if (process.platform === "win32") {
    const executable = process.env.AIR_WINDOWS_ADAPTER_PATH ??
      resolve(process.cwd(), "adapters/windows/target/release/air-windows-adapter.exe");
    if (existsSync(executable)) return new WindowsProcessAdapter(executable);
  }
  return new MockAdapter();
}

export function createDefaultPolicy(): PolicyConfig {
  return {
    ...DEFAULT_POLICY,
    liveControlEnabled: process.env.AIR_ENABLE_LIVE_CONTROL === "true",
    requireConsentForLiveControl: true
  };
}
