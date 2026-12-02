---
name: bis-sandbox-tests
description: Generate integration tests for this project's TBC Bank BIS client against the mocked sandbox scenarios (test-api.tbcbank.ge)
argument-hint: "[accounts|transfers|both]"
---

Generate sandbox integration tests for the TBC Bank BIS client in this repository.

User input: {{ARGS}}

Steps:

1. Load the `tbc-bis-sandbox-testing` skill (and `tbc-bis-transfers/references/payload-examples.md` for transfer bodies).
2. Locate the BIS client and the project's test framework and conventions.
3. Create tests for the requested area (default: both) covering the documented scenarios (A1-A12, S1-S2, B1-B3, T1-T12) plus the listed negative tests. Assert structure, types and invariants; use exact counts/values only where the scenario documents them.
4. Gate the tests behind `TBC_BIS_SANDBOX_TESTS=1` and skip when `TBC_BIS_CLIENT_ID` / `TBC_BIS_CLIENT_SECRET` are missing.
5. Add a guard that fails immediately if the base URL is the production host `api.tbcbank.ge`.
6. Reuse one access token for the whole run and print `traceId` on failures.
7. Explain how to run the suite locally and in CI with secrets.
