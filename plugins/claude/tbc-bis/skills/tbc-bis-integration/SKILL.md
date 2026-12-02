---
name: tbc-bis-integration
description: Entry point for TBC Bank Business Integration Services (BIS) - the REST API that connects ERP, accounting and business software to TBC Bank for account movements, statements, balances and transfer initiation. Use when the user mentions TBC Bank, TBC BIS, Business Integration Services, "bab/v1", test-api.tbcbank.ge / api.tbcbank.ge, or wants to plan, scaffold or review a TBC Bank business API integration. Routes to the authentication, accounts, transfers, errors and sandbox-testing skills.
license: MIT
metadata:
  source: https://developers.tbcbank.ge/llms.txt
  section: "Documentation: Business Integration Services"
---

# TBC Bank Business Integration Services (BIS)

BIS lets **business clients** connect ERP/accounting software to TBC Bank to:

- read account transaction history (movements),
- read account statement summaries,
- read current account balances,
- initiate transfer orders (single or batch) - when the "Transaction initiation" permission is granted.

It is a machine-to-machine JSON REST API secured with OAuth 2.0 Client Credentials.

## Environments

| Environment | Base URL | Token endpoint | Credentials come from |
| --- | --- | --- | --- |
| Test / Sandbox | `https://test-api.tbcbank.ge` | `https://test-api.tbcbank.ge/oauth/token` | Developer portal app (Key = client_id, Secret = client_secret) with products **BIS - Accounts - Test** and/or **BIS - Transfers - Test** enabled |
| Production | `https://api.tbcbank.ge` | `https://api.tbcbank.ge/oauth/token` | **API Integration** section of TBC Business Internet Banking (created by an admin user, confirmed by SMS) |

Full URL = base URL + endpoint path, e.g. `https://api.tbcbank.ge/bab/v1/accounts/movements`.
Test credentials work **only** in sandbox; production credentials work **only** in production. Never mix them.

## Endpoint map

| Area | Method | Path | Scope | Skill |
| --- | --- | --- | --- | --- |
| Auth | POST | `/oauth/token` | - | `tbc-bis-authentication` |
| Accounts | GET | `/bab/v1/accounts/movements` | `bab_accounts` | `tbc-bis-accounts` |
| Accounts | GET | `/bab/v1/accounts/movements/{id}` | `bab_accounts` | `tbc-bis-accounts` |
| Accounts | GET | `/bab/v1/accounts/statements` | `bab_accounts` | `tbc-bis-accounts` |
| Accounts | GET | `/bab/v1/accounts/{iban}/balances/{currency}` | `bab_accounts` | `tbc-bis-accounts` |
| Transfers | POST | `/bab/v1/transfers/single` | `bab_transfers` | `tbc-bis-transfers` |
| Transfers | POST | `/bab/v1/transfers/batch` | `bab_transfers` | `tbc-bis-transfers` |
| Transfers | GET | `/bab/v1/transfers/single/{transferId}/status` | `bab_transfers` | `tbc-bis-transfers` |
| Transfers | GET | `/bab/v1/transfers/batch/{batchTransferId}/status` | `bab_transfers` | `tbc-bis-transfers` |
| Transfers | GET | `/bab/v1/transfers/single/{transferExternalId}` | `bab_transfers` | `tbc-bis-transfers` |
| Transfers | GET | `/bab/v1/transfers/batch/{batchTransferExternalId}` | `bab_transfers` | `tbc-bis-transfers` |

Errors for all endpoints: `application/problem+json` - see `tbc-bis-errors`.
Sandbox fixtures and expected results - see `tbc-bis-sandbox-testing`.

## Permissions (production)

When the API integration is registered in Business Internet Banking, the admin enables one or both:

- **Viewing transaction history and account statements** -> account movements, statements **and balances** (`bab_accounts`).
- **Transaction initiation** -> transfer services (`bab_transfers`).

The credentials are linked to an **active Business Internet Banking user**, and that user must also hold the matching action permission in Internet Banking; otherwise calls fail with `403 NOT_AUTHORIZED` (accounts) or domain errors such as `USER_IS_NOT_ACTIVE` / `USER_IS_BLOCKED`.

The API only **creates** transfer orders. Execution still follows the authorization / signing / confirmation rules configured in Business Internet Banking.

## Data format rules

- JSON, UTF-8 for every request and response. Text may contain Georgian Unicode.
- Missing / not-applicable values are returned as `null` - model every optional field as nullable.
- `exchangeRate` is a **string** such as `"1 EUR = 3.175 GEL"` or `null` - never parse it as a number blindly.
- Dates are ISO 8601 (e.g. `2026-04-22T00:00:00`, sometimes with offset `+04:00`). For period filters only the **date** part is used.
- Amounts are JSON numbers - use a decimal type (`decimal`, `BigDecimal`, `Decimal`) in client code, not binary floats, for money.

## How to approach an integration task

1. Confirm the target environment (default to **sandbox**) and which services are needed (accounts, transfers, or both) -> decides scopes.
2. Load credentials from environment variables / a secret store (`TBC_BIS_CLIENT_ID`, `TBC_BIS_CLIENT_SECRET`, `TBC_BIS_BASE_URL`). Never hardcode or log them.
3. Implement token acquisition + caching (`tbc-bis-authentication`).
4. Implement the needed endpoints with typed models (`tbc-bis-accounts`, `tbc-bis-transfers`).
5. Implement uniform `problem+json` error handling and safe retries (`tbc-bis-errors`).
6. Write tests against the sandbox scenarios (`tbc-bis-sandbox-testing`).
7. For transfers: idempotent external IDs, recovery lookups, and status polling are mandatory.

## Safety rules for agents

- **Never** call production transfer endpoints (`POST /bab/v1/transfers/*` on `api.tbcbank.ge`) on your own initiative. Moving money requires an explicit, unambiguous confirmation from the user for that exact payload.
- Default every example, script and test to the sandbox base URL.
- Never print, commit or echo `client_secret` or access tokens. Redact them in logs.
- Treat IBANs, amounts and counterparties as sensitive business data.

## References

- [references/client-examples.md](references/client-examples.md) - minimal clients in curl, Python, TypeScript and C#.
- [references/doc-sources.md](references/doc-sources.md) - links to every official BIS documentation page, for fetching the latest details.
