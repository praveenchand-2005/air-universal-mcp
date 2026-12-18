import {
  capabilityFor,
  DEFAULT_POLICY,
  type DesktopAdapter,
  type DesktopOperation,
  type ExecutionContext,
  type OperationResult,
  type PolicyConfig
} from "@air-universal/protocol";
import { randomUUID } from "node:crypto";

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
      return { ok: false, executionId, dryRun: false, error: { code: "PERMISSION_REQUIRED", message: "Explicit local user consent is required." } };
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
  async getInfo() {
    return {
      id: "air-mock",
      platform: "mock" as const,
      version: "0.1.0",
      capabilities: ["screen.capture", "ui.inspect", "pointer.move", "pointer.click", "pointer.scroll", "keyboard.type", "keyboard.press", "window.list", "window.focus", "app.launch"] as const,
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
