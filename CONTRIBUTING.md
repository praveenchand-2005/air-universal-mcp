# Contributing

Thanks for helping build AIR Universal MCP.

## Principles

1. Keep the MCP protocol independent from operating-system APIs.
2. Add functionality through the adapter contract; never hard-code platform assumptions into shared tools.
3. Report capabilities truthfully. An adapter must not advertise an operation it cannot perform.
4. Preserve dry-run defaults and policy enforcement.
5. Add automated tests for validation, failure handling, cancellation, and permissions.

## Development workflow

1. Open an issue describing the capability or defect.
2. Keep changes focused and document platform-specific behavior.
3. Run formatting, type checks, unit tests, and adapter tests.
4. Include test environment details for native functionality.
5. Never include credentials, personal data, screenshots containing private information, or machine-specific paths in commits.

## Pull requests

A pull request should explain the behavior change, platforms affected, test commands and results, and any security or permission implications. Changes that enable live control must document the consent mechanism and stop path.

## Reporting security issues

Do not publish exploit details or secrets in an issue. Contact the repository maintainer privately through GitHub's security advisory workflow.
