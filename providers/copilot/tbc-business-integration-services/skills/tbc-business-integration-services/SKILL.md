---
name: tbc-business-integration-services
description: >-
  Guides integrations with TBC Bank Business Integration Services (BIS) REST
  APIs: OAuth 2.0 client-credentials authentication (bab_accounts and
  bab_transfers scopes), account movements (transaction history), movement by
  ID, account statements, account balances, single and batch transfer import,
  transfer status, lookup by external ID, BIS error handling, sandbox test
  scenarios, production onboarding through Business Internet Banking, and
  migration from the legacy SOAP GetAccountMovements service. Use when building,
  reviewing, testing, or debugging an ERP, accounting, or treasury integration
  with TBC Bank BIS.
---

# TBC Bank – Business Integration Services (BIS)

BIS lets business clients connect ERP, accounting, or other business software to TBC Bank to read account data and initiate transfers.

Documentation index: https://developers.tbcbank.ge/llms.txt. To get any docs page as Markdown, add `.md` to its URL, for example https://developers.tbcbank.ge/docs/bis-overview.md.

## Environments

| Environment | Base URL | Token endpoint | Credentials from |
| --- | --- | --- | --- |
| Test / Sandbox | `https://test-api.tbcbank.ge` | `https://test-api.tbcbank.ge/oauth/token` | Developer portal app (enable **BIS - Accounts - Test** and/or **BIS - Transfers - Test**) |
| Production | `https://api.tbcbank.ge` | `https://api.tbcbank.ge/oauth/token` | Business Internet Banking → API Integration (admin user) |

Test and production credentials are different and can't be swapped. Make the base URL configurable and never hardcode it per environment.

## Integration routing

| Task | Endpoint | Scope | Reference |
| --- | --- | --- | --- |
| Get access token | `POST /oauth/token` | – | [references/authentication.md](references/authentication.md) |
| Transaction history (paged) | `GET /bab/v1/accounts/movements` | `bab_accounts` | [references/accounts.md](references/accounts.md) |
| One transaction | `GET /bab/v1/accounts/movements/{id}` | `bab_accounts` | [references/accounts.md](references/accounts.md) |
| Statement summary | `GET /bab/v1/accounts/statements` | `bab_accounts` | [references/accounts.md](references/accounts.md) |
| Balance | `GET /bab/v1/accounts/{iban}/balances/{currency}` | `bab_accounts` | [references/accounts.md](references/accounts.md) |
| Import up to 10 single transfers | `POST /bab/v1/transfers/single` | `bab_transfers` | [references/transfers.md](references/transfers.md) |
| Import one batch (up to 1000 orders) | `POST /bab/v1/transfers/batch` | `bab_transfers` | [references/transfers.md](references/transfers.md) |
| Single transfer status | `GET /bab/v1/transfers/single/{transferId}/status` | `bab_transfers` | [references/transfers.md](references/transfers.md) |
| Batch status | `GET /bab/v1/transfers/batch/{batchId}/status` | `bab_transfers` | [references/transfers.md](references/transfers.md) |
| Recover transferId by external ID | `GET /bab/v1/transfers/single/{transferExternalId}` | `bab_transfers` | [references/transfers.md](references/transfers.md) |
| Recover batchId by external ID | `GET /bab/v1/transfers/batch/{batchTransferExternalId}` | `bab_transfers` | [references/transfers.md](references/transfers.md) |
| Errors (`application/problem+json`) | – | – | [references/errors.md](references/errors.md) |
| Sandbox scenarios and going live | – | – | [references/testing-and-go-live.md](references/testing-and-go-live.md) |
| Migrating from the SOAP service | – | – | [references/soap-migration.md](references/soap-migration.md) |

Read the relevant reference file before you write code. Reference paths are relative to this skill's directory.

## Critical rules

1. **Server-side only.** BIS calls use a `client_id`/`client_secret` that can move money. Never call BIS from a browser, mobile app, or other public client.
2. **No hardcoded secrets.** Load `client_id`, `client_secret`, and the base URL from environment variables or a secret manager, for example `TBC_BIS_CLIENT_ID`, `TBC_BIS_CLIENT_SECRET`, and `TBC_BIS_BASE_URL`. Never commit them, log them, or put them in examples. In generated code, sample values must be placeholders like `<CLIENT_ID>`.
3. **Least privilege.** Request only the scopes you need (`bab_accounts`, `bab_transfers`, or both, separated by spaces). In production, enable only the API permissions you need.
4. **Cache and refresh tokens.** Tokens last about 1 hour (`expires_in` is in seconds). Reuse a token until shortly before it expires. On `401`, refresh once and retry once.
5. **Make transfers idempotent.** Always send a unique `transferExternalId` (single) or `batchTransferExternalId` (batch), and save it before you send. If a timeout or network error leaves the result unknown, **don't resend blindly**. Recover the bank ID with the lookup-by-external-ID endpoints. A duplicate returns `DUPLICATED_SINGLE_TRANSFER_REQUEST`.
6. **Handle partial success.** `POST /transfers/single` returns `207 Multi-Status` with `succeeded[]` and `failed[]` lists. Process every position.
7. **Creating a transfer isn't executing it.** Execution depends on the signing and authorization rules in Business Internet Banking. Poll the status endpoints and treat `Finished`, `Failed`, `Cancelled`, and `Error` as terminal.
8. **Protect customer data.** Responses contain IBANs, names, tax codes, and personal-document numbers. Don't log full payloads, mask identifiers in logs, and don't paste real account data into AI tools.
9. **Test in the sandbox first.** It's mocked and only answers documented requests (see [references/testing-and-go-live.md](references/testing-and-go-live.md)).
10. **Don't guess.** If a field, code, or rule isn't in these references, fetch the matching `.md` page from developers.tbcbank.ge. Where the docs disagree with each other, write tolerant parsing code and say so.

## Data format notes

- Requests and responses are JSON in UTF-8. Text can contain Georgian Unicode.
- Missing values can be `null`. When `exchangeRate` applies, it's a string such as `"1 EUR = 3.175 GEL"`.
- Dates use ISO 8601 (`2026-04-22T00:00:00`). Only the date part of `PeriodFrom`/`PeriodTo` is used for filtering.
- Use a decimal type (not binary floating point) for amounts.

## SDK

For .NET, prefer the official NuGet package `TBC.OpenAPI.SDK.BusinessIntegrationServices`. In other languages, use a standard HTTP client as shown in the references.
