---
name: tbc-bis-accounts
description: Implement and troubleshoot TBC Bank BIS Accounts API calls - account movements (transaction history with PageIndex/PageSize paging up to 700), movement by ID, account statement summary (opening/closing balance, credit/debit sums) and account balance (current, available, overdraft). Use when building ERP/accounting bank-statement import, reconciliation, transaction sync, or balance checks against /bab/v1/accounts endpoints, or when migrating from the old TBC SOAP GetAccountMovements service.
license: MIT
metadata:
  source: https://developers.tbcbank.ge/docs/bis-accounts.md
---

# BIS - Accounts

Scope: `bab_accounts`. Production permission: *Viewing transaction history and account statements* (also covers balances).
All endpoints are `GET`, JSON, Bearer-authenticated (see `tbc-bis-authentication`).

| Endpoint | Purpose |
| --- | --- |
| `GET /bab/v1/accounts/movements` | Paged transaction list |
| `GET /bab/v1/accounts/movements/{id}` | One transaction by `movementId` |
| `GET /bab/v1/accounts/statements` | Statement summary for account + currency + period |
| `GET /bab/v1/accounts/{iban}/balances/{currency}` | Current / available balance, overdraft |

## 1. Get account movements

`GET /bab/v1/accounts/movements`

| Query param | Type | Notes |
| --- | --- | --- |
| `AccountNumber` | string | IBAN. Must be sent **together with** `AccountCurrencyCode` |
| `AccountCurrencyCode` | string | ISO code (`GEL`, `USD`, `EUR`...). Must be sent **together with** `AccountNumber` |
| `PeriodFrom` | date-time | Only the date part is used (time and zone ignored) |
| `PeriodTo` | date-time | Only the date part is used (time and zone ignored) |
| `PageIndex` | integer | Zero-based, default `0` |
| `PageSize` | integer | `0..700`, default `700` |

Valid filter combinations:

| Combination | Result |
| --- | --- |
| `PeriodFrom` + `PeriodTo` + paging | All accessible accounts' movements in the period |
| `AccountNumber` + `AccountCurrencyCode` + `PeriodFrom` + `PeriodTo` + paging | One account/currency in the period |
| `AccountNumber` without `AccountCurrencyCode` (or vice versa) | `400 ValidationError` |

Response:

```json
{
  "transactions": [ { "movementId": "018745219864.1", "amount": 1280.75, "currency": "GEL", "isDebit": true, "...": "..." } ],
  "pager": [ { "pageIndex": 0, "pageSize": 700 } ],
  "total": 1500
}
```

- `pager` is an **array** (normally one element) - read `pager[0]`.
- `total` = number of movements matching the filter across all pages.
- An empty page returns `"transactions": []` with `200`.

### Paging algorithm

```text
page = 0; fetched = 0
loop:
  resp = GET movements?...&PageIndex=page&PageSize=700
  process(resp.transactions)
  fetched += len(resp.transactions)
  if resp.transactions is empty or fetched >= resp.total: stop
  page += 1
```

Sync guidance:

- Upsert by `movementId` (unique). Never insert blindly - re-running a period must be idempotent.
- The sandbox documents `movementId` suffixes `.1` / `.2` (e.g. `018716808825.1` debit, `018716808825.2` credit); always rely on `isDebit`, not the suffix.
- Re-fetch a trailing window (e.g. last 2-3 days) on each sync: `statusCode` can change from waiting-for-authorization (`1`/`2`) to authorized (`0`).
- Commission rows may reference the main payment through `parentExternalPaymentId`.
- `paymentId` is non-null only for orders created via the API integration (use it to match ERP-initiated transfers); it is always null for transactions before February 2024.
- Use a decimal type for `amount`.

Full field list, enums (transaction types, status codes, ID document types): [references/movement-object.md](references/movement-object.md).

## 2. Get movement by ID

`GET /bab/v1/accounts/movements/{id}` - `id` = `movementId` (e.g. `018745219864.1`, URL-encode it).
Response: `{ "transaction": { <Movement object> } }` (note the wrapper property).

## 3. Get account statement

`GET /bab/v1/accounts/statements` - all four params **required**: `AccountNumber`, `AccountCurrencyCode`, `PeriodFrom`, `PeriodTo` (date part only).

```json
{
  "openingDate": "2026-01-01T00:00:00",
  "openingBalance": 0,
  "closingDate": "2026-06-01T00:00:00",
  "closingBalance": -8.90,
  "creditSum": 10172.6,
  "debitSum": 10181.50,
  "currency": "GEL",
  "accountNumber": "GE12TB7189885380696572"
}
```

Reconciliation check: `openingBalance + creditSum - debitSum ~= closingBalance` and the sums should match the movements of the same period/account.

## 4. Get account balance

`GET /bab/v1/accounts/{iban}/balances/{currency}` e.g. `/bab/v1/accounts/GE48TB7873440574631292/balances/GEL`

| Field | Type | Meaning |
| --- | --- | --- |
| `currentBalance` | number | Booked balance |
| `availableBalance` | number | Amount usable now - **use this as-is**; do not compute it from current + overdraft (blocks/restrictions also apply) |
| `overdraftLimit` | number / null | null when no overdraft |
| `currency` | string | Account currency |

## Errors (accounts)

| HTTP | `code` | `title` | Meaning |
| --- | --- | --- | --- |
| 400 | ValidationError | INCORRECT_INPUT_DATA | Bad parameters (see `errors` map, e.g. `PageSize must be between 0 and 700.`) |
| 400 | DomainError | INVALID_ACCOUNT | Account+currency not found / not accessible |
| 400 | DomainError | USER_IS_DELETED / USER_IS_NOT_ACTIVE / USER_IS_BLOCKED | Linked Internet Banking user status |
| 403 | ForbiddenError | NOT_AUTHORIZED | User lacks the permission |
| 404 | ObjectNotFound | - | Movement ID not found (movement-by-ID) |
| 500 | SystemError | GENERAL_ERROR | Retry with backoff |

See `tbc-bis-errors` for the `problem+json` shape and retry policy.

## Known documentation inconsistencies (code defensively)

- `PartnerAccountInfo.docTypeId` is an integer in the guide but a string in OpenAPI - accept both.
- The sandbox scenarios use an undocumented `LastMovementTimeStamp` query parameter (incremental sync). It is not in the OpenAPI definition; confirm with TBC before relying on it in production.
- Date examples appear both with and without offsets (`2026-04-01`, `2026-04-01T00:00:00`, `...+04:00`); send `yyyy-MM-dd` or `yyyy-MM-ddTHH:mm:ss` and parse responses leniently.

## Migrating from the old SOAP `GetAccountMovements`

See [references/soap-rest-mapping.md](references/soap-rest-mapping.md).
