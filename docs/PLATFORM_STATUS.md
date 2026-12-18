# Platform support status

This file is the source of truth for implemented platform support.

| Platform | Adapter status | Notes |
|---|---|---|
| Mock | Planned | Used for protocol tests and dry-run development |
| Windows | Planned | Native implementation to be evaluated against Windows Graphics Capture, UI Automation, and Win32 input APIs |
| macOS | Planned | Accessibility and screen-recording permissions required |
| Linux | Planned | Desktop session and compositor determine available capture/input APIs |

No native adapter is declared production-ready at repository bootstrap. Update this table only after implementation and tests on the target platform. Distinguish compile tests from real desktop integration tests.
