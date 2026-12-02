---
name: bis-review
description: Review this repository's TBC Bank BIS integration code for correctness, security and resilience issues
argument-hint: "[path or module to review]"
---

Review the TBC Bank Business Integration Services integration in this repository. Report findings; do not modify files unless the user asks.

User input: {{ARGS}}

Load the `tbc-bis-integration`, `tbc-bis-authentication`, `tbc-bis-accounts`, `tbc-bis-transfers` and `tbc-bis-errors` skills, locate the BIS-related code, then check:

- **Secrets:** no hardcoded/committed `client_id`/`client_secret`/tokens; secrets not logged; `Authorization` redacted.
- **Environments:** sandbox/production base URL and credentials switched together; nothing defaults to production.
- **Auth:** token cached and reused until expiry, single-flight refresh, one retry on 401, correct Basic + form-urlencoded token request, correct scopes.
- **Accounts:** account number and currency always sent together; `PageSize <= 700`; paging loop terminates correctly using `total`; upsert by `movementId`; nullable fields; decimal money; `pager` treated as array.
- **Transfers:** client-side validation (10 / 1000 limits, 140 / 210 lengths, position rules, treasury GEL + 9 digits, FX `chargeDetails`); 207 per-order handling via `position`; unique persisted `transferExternalId`; no blind POST retries - recovery lookup by external ID; status polling with backoff and final-state detection; tolerant of `transferId`/`id` and `singleTransferData`/`transferData`.
- **Errors:** `problem+json` parsed, `traceId` logged, retries only for 5xx/network on GET.

Output a table: severity (High/Medium/Low), file:line, issue, recommended fix. Lead with anything that could cause duplicate payments, leaked credentials or production calls from tests.
