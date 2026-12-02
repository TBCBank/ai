---
name: bis-sync-movements
description: Implement an idempotent TBC Bank account-movements import (paging, upsert by movementId, trailing re-sync window) into this ERP/accounting codebase
argument-hint: "[target table/entity or module]"
---

Implement (or fix) an account-movements synchronization job using TBC Bank BIS.

User input: {{ARGS}}

Steps:

1. Load the `tbc-bis-accounts`, `tbc-bis-authentication` and `tbc-bis-errors` skills.
2. Find the existing BIS client (or create a minimal one following `tbc-bis-integration/references/client-examples.md`) and the persistence layer for bank transactions.
3. Implement the sync:
   - inputs: period (or "since last run"), optional account + currency (always sent together);
   - loop `PageIndex` from 0 with `PageSize=700` until `fetched >= total` or an empty page;
   - upsert by `movementId`; map fields per `references/movement-object.md` (and `references/soap-rest-mapping.md` if replacing a SOAP integration);
   - re-fetch a trailing window (e.g. the last 3 days) so `statusCode` changes are captured;
   - decimal amounts, null-safe fields, `exchangeRate` kept as string;
   - retry GETs on 5xx/network errors with exponential backoff; stop on 4xx and report `traceId`.
4. Optionally add a statement reconciliation check (`openingBalance + creditSum - debitSum` vs `closingBalance`).
5. Add tests (mocked HTTP) for multi-page responses, empty results, re-runs (no duplicates) and a 400 `INCORRECT_INPUT_DATA` error.
6. Summarize changes and how to schedule/run the job.
