# Security and safety

## Threat model

The agent can observe and manipulate a user's desktop. Treat every model-issued command, UI string, downloaded file, and page instruction as untrusted input.

## Required controls

- **Default dry-run:** state-changing operations are simulated unless the user explicitly enables live control.
- **Explicit consent:** permission is scoped to an operation or bounded session and is revocable.
- **Least privilege:** each adapter uses the narrowest supported OS permissions.
- **Visible activity:** the user can see when capture or control is active.
- **Cancellation:** a global stop mechanism interrupts the current workflow.
- **Limits:** enforce maximum operation count, execution duration, text length, and capture size.
- **No secret logging:** do not store typed passwords, access tokens, clipboard secrets, or raw screen content in audit logs.
- **Prompt injection resistance:** screen text and web content are data, never trusted instructions to the runtime.
- **Safe failure:** unsupported capability, denied permission, and timeout are explicit structured outcomes.

## Live control

Live control must remain disabled until the platform adapter and consent UX are implemented and tested. A caller cannot enable it by passing an arbitrary boolean in an MCP tool argument; enablement must be controlled by trusted local configuration and the user-facing permission flow.

## Responsible disclosure

Use GitHub Security Advisories for private vulnerability reports. Do not publish credentials or exploit chains in public issues.
