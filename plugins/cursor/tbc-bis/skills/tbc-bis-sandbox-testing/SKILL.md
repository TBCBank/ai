---
name: tbc-bis-sandbox-testing
description: Test a TBC Bank Business Integration Services (BIS) integration against the mocked sandbox at test-api.tbcbank.ge - predefined accounts (GE48TB7873440574631292, GE29TB7777777777777777, GE29TB9999999999999999), exact request combinations and their expected results for movements, paging, statements, balances, single/batch transfers, status and external-ID lookups, and error scenarios (403, 500, USER_IS_NOT_ACTIVE). Use when writing integration/contract tests, a Postman collection, or verifying a BIS client before production.
license: MIT
metadata:
  source: https://developers.tbcbank.ge/docs/bis-test-environment.md
---

# BIS sandbox testing

Base URL: `https://test-api.tbcbank.ge`. Credentials: developer-portal app Key/Secret with **BIS - Accounts - Test** and/or **BIS - Transfers - Test** enabled (see `tbc-bis-authentication`).

Sandbox limitations:

- Mocked data - responses are predefined, not real banking data.
- Only the **exact** documented request combinations give defined results; other combinations may return undefined results.
- No real money moves; nothing reaches real banking systems.

Write tests so they assert **structure and invariants** (types, paging math, required fields, status codes) and use the exact values below only for the documented scenarios.

## Accounts scenarios (account `GE48TB7873440574631292`)

| # | Request | Expected |
| --- | --- | --- |
| A1 | `GET /bab/v1/accounts/movements?AccountNumber=GE48TB7873440574631292&AccountCurrencyCode=GEL&PeriodFrom=2026-06-01&PeriodTo=2026-06-30&PageIndex=0&PageSize=100` | 200, 11 GEL transactions |
| A2 | same with `AccountCurrencyCode=USD` | 200, 20 USD transactions |
| A3 | `GET /bab/v1/accounts/movements?PeriodFrom=2026-02-01&PeriodTo=2026-06-30&PageIndex={0,1,2}&PageSize=20` | page 0: 20 rows, page 1: 15 rows, page 2: 0 rows; `total=35` each time |
| A4 | `GET /bab/v1/accounts/movements?PeriodFrom=2026-02-01&PeriodTo=2026-06-30&PageIndex=0&PageSize=100` | 200, 86 transactions, both `isDebit` true and false |
| A5 | `GET /bab/v1/accounts/movements?PageIndex=0&PageSize=100` (no period) | 200, 86 transactions |
| A7 | `GET /bab/v1/accounts/movements/018383341565.1` | 200, single transaction object |
| A8 | `GET /bab/v1/accounts/movements/018716808825.1` and `.../018716808825.2` | 200; `.1` debit, `.2` credit |
| A9 | `GET /bab/v1/accounts/movements?LastMovementTimeStamp=2026-06-09&PageIndex=0&PageSize=100` | 200, 50 transactions (undocumented filter) |
| A10 | `GET /bab/v1/accounts/movements?PeriodFrom=2025-01-01&PeriodTo=2025-01-31&PageIndex=0&PageSize=100` | 200, `{"transactions":[],"pager":[{"pageIndex":0,"pageSize":100}],"total":0}` |
| A11 | `GET /bab/v1/accounts/movements?PeriodFrom=2024-01-01&PeriodTo=2024-01-31&PageIndex=0&PageSize=100` | 403 `NOT_AUTHORIZED` |
| A12 | `GET /bab/v1/accounts/movements?PeriodFrom=2024-02-01&PeriodTo=2024-03-31&PageIndex=0&PageSize=100` | 500 `GENERAL_ERROR` |
| A13 | Token from the dedicated inactive-user sandbox credentials published in the official "Test Scenarios - Accounts" page | 400 `USER_IS_NOT_ACTIVE` |
| S1 | `GET /bab/v1/accounts/statements?AccountNumber=GE48TB7873440574631292&AccountCurrencyCode=GEL&PeriodFrom=2025-01-01&PeriodTo=2025-03-01` | 200, opening/closing balance, creditSum, debitSum, currency, accountNumber |
| S2 | same with `AccountCurrencyCode=USD` | 200, same shape |
| B1 | `GET /bab/v1/accounts/GE48TB7873440574631292/balances/GEL` | 200, current 50000, available 50000, overdraft null |
| B2 | `GET /bab/v1/accounts/GE48TB7873440574631292/balances/USD` | 200, current 40000, available 140000, overdraft 100000 |
| B3 | `GET /bab/v1/accounts/GE48TB7873440574631292/balances/EUR` | 200, current 50000, available 42000, overdraft null (blocked funds) |

A13: fetch the credentials from <https://developers.tbcbank.ge/docs/bis-test-scenarios-accounts.md> at test time (keep them out of source control like any other credential).

## Transfers scenarios

Allowed sandbox accounts: `GE29TB7777777777777777` and `GE29TB9999999999999999` (GEL / USD / EUR).

| # | Request | Expected |
| --- | --- | --- |
| T1 | `POST /bab/v1/transfers/single` - `TransferToOwnAccount` 3.45 GEL 7777 -> 9999 | 207, `succeeded[0].position=1`, a `transferId` |
| T2 | `POST /bab/v1/transfers/single` - `TransferWithinBank` 3.45 GEL 7777 -> 9999 | 207, one succeeded |
| T3 | `POST /bab/v1/transfers/single` - `TreasuryTransfer` 1 GEL, `treasuryCode=101001000` | 207, one succeeded |
| T4 | as T3 plus `taxpayerCode=123456789`, `taxpayerName` | 207, one succeeded |
| T5 | `POST /bab/v1/transfers/single` - `TransferToOtherBankNationalCurrency` 100 GEL to `GE90BG0000000589021505`, beneficiary name + tax code | 207, one succeeded |
| T6 | `POST /bab/v1/transfers/single` - `TransferToOtherBankForeignCurrency` 1 EUR to `CZ6508000000192000145399`, name, address, bank code `0800`, `chargeDetails=SHA` | 207, one succeeded |
| T7 | `POST /bab/v1/transfers/single` - 3 mixed orders, positions 1-3 | 207, all succeeded |
| T8 | `POST /bab/v1/transfers/batch` - `batchTransferExternalId=12345`, 3 orders from 7777 | 2xx, `{"batchTransferId": <id>}` |
| T9 | `GET /bab/v1/transfers/single/{transferId}/status` (e.g. 19806) | 200, overall status + single transfer data |
| T10 | `GET /bab/v1/transfers/batch/{batchTransferId}/status` (e.g. 3364) | 200, overall status + `batchTransferData` |
| T11 | `GET /bab/v1/transfers/single/12345` | 200, `{"transferId": ...}` |
| T12 | `GET /bab/v1/transfers/batch/12345` | 200, `{"batchId": ...}` |

Full request bodies: `tbc-bis-transfers/references/payload-examples.md`.

Mocked IDs are illustrative - assert types and presence, not exact numbers (the sandbox may return extra `succeeded` items in mocked responses, e.g. 4 results for 3 orders in T7).

## Negative tests to add yourself

- 11 single orders -> client-side rejection before sending (max 10).
- `description` of 141 chars / `additionalDescription` of 211 chars -> validation failure.
- `TreasuryTransfer` in USD or with 8-digit `treasuryCode` -> validation failure.
- `TransferToOtherBankForeignCurrency` without `chargeDetails` -> validation failure.
- `position` present on some orders only -> validation failure.
- `AccountNumber` without `AccountCurrencyCode` on movements -> `400 ValidationError`.
- `PageSize=701` -> `400 INCORRECT_INPUT_DATA` with `errors.PageSize`.
- Expired/garbage bearer token -> `401`.

## Test harness tips

- Gate live sandbox tests behind an env flag (e.g. `TBC_BIS_SANDBOX_TESTS=1`) and skip when credentials are absent so CI without secrets still passes.
- Hard-fail the test suite if `TBC_BIS_BASE_URL` points at `https://api.tbcbank.ge` while transfer tests are enabled.
- Reuse one token for the whole suite (token valid 1 h).
- Record traceIds of failures in test output.
