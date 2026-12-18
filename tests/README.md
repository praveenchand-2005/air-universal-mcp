# Test plan

The first automated test suite will cover:

- Capability discovery and unsupported operations.
- Dry-run returns a plan and never invokes native desktop APIs.
- Live operations are rejected while trusted policy disables them.
- Consent is mandatory when live control is enabled.
- Text length, workflow operation count, and execution time limits.
- Cancellation and timeout propagation.
- Adapter contract conformance for mock, Windows, macOS, and Linux.

Until these tests are implemented and CI is green, this repository is an architecture/code bootstrap, not a tested desktop automation release.
