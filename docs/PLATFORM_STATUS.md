# Platform support status

This file is the source of truth for implemented platform support.

| Platform | Adapter status | Implemented capabilities |
|---|---|---|
| Mock | Available | Protocol simulation and dry-run testing |
| Windows | Early implementation; CI compile check added | Pointer move/click, Unicode typing, key presses, top-level window listing and focus |
| macOS | Planned | Not implemented |
| Linux | Planned | Not implemented |

## Windows limitations

Windows adapter currently lacks screenshot capture, OCR, full UI Automation inspection, scrolling, app launch, and a global emergency stop. The adapter has a CI compile check, but real desktop integration testing on a user's Windows session has not yet been completed.

Do not mark an adapter production-ready based only on a successful compile. Require integration tests on the target operating system and document the exact OS versions tested.
