---
name: tbc-bis-errors
description: Interpret and handle TBC Bank Business Integration Services (BIS) error responses - application/problem+json fields (type, title, status, code, traceId, errors, objectType, objectId), Accounts and Transfers error codes (ValidationError, DomainError, INVALID_ACCOUNT, NOT_AUTHORIZED, USER_IS_NOT_ACTIVE, DUPLICATED_SINGLE_TRANSFER_REQUEST, ObjectNotFound, Unauthorized, SystemError, GENERAL_ERROR, ApplicationError) and safe retry policy. Use when debugging a failing BIS call or designing error handling and logging for a TBC Bank integration.
license: MIT
metadata:
  source: https://developers.tbcbank.ge/docs/bis-errors.md
---

# BIS error handling

All BIS errors use **RFC 7807 `application/problem+json`**:

| Field | Type | Description |
| --- | --- | --- |
| `type` | string | Error type URI, e.g. `/error-codes#ValidationError` |
| `title` | string | Error title (for Accounts this carries the specific reason, e.g. `INVALID_ACCOUNT`) |
| `status` | integer | HTTP status |
| `detail` | string / null | Extra description |
| `code` | string | Error category code |
| `traceId` | string | Request trace ID - **log it** and quote it to TBC support |
| `errors` | object / null | Field validation messages: `{ "PageSize": ["PageSize must be between 0 and 700."] }` |
| `objectType` | string / null | Not-found object type |
| `objectId` | string / null | Not-found object ID |
| `instance` | string / null | Request instance (Accounts OpenAPI) |

## Accounts codes

| HTTP | `code` | `title` | Meaning |
| --- | --- | --- | --- |
| 400 | ValidationError | INCORRECT_INPUT_DATA | Parameters invalid |
| 400 | DomainError | INVALID_ACCOUNT | Account+currency not found or not available |
| 400 | DomainError | USER_IS_DELETED | Linked user missing / deleted |
| 400 | DomainError | USER_IS_NOT_ACTIVE | Linked user inactive |
| 400 | DomainError | USER_IS_BLOCKED | Linked user blocked |
| 403 | ForbiddenError | NOT_AUTHORIZED | Linked user lacks the Internet Banking permission |
| 404 | ObjectNotFound | - | Movement ID not found |
| 500 | SystemError | GENERAL_ERROR | System error |

## Transfers codes

| HTTP | `code` | Meaning |
| --- | --- | --- |
| 400 | ValidationError | Body / query / field invalid |
| 400 | DUPLICATED_SINGLE_TRANSFER_REQUEST | Same single transfer request already registered |
| 400 | VALIDATION_ERROR | Business validation failed |
| 400 | DomainError | Business / domain validation failed |
| 400 (guide) / 404 (OpenAPI) | ObjectNotFound | Transfer, batch or external ID not found |
| 401 | Unauthorized | Token missing, invalid or expired |
| 500 | SystemError | System error |
| 500 | ApplicationError | Application logic error |

Note: Accounts distinguish errors by `title` (code is generic `DomainError`); Transfers distinguish by `code`. Switch on **both** `code` and `title`.

## Examples

```json
{ "type": "/error-codes#ValidationError", "title": "INCORRECT_INPUT_DATA", "status": 400, "code": "ValidationError",
  "traceId": "00-e3ef7ef4921af4ba1ae82a47d858cb91-7c64ae632f372acf-01",
  "errors": { "PageSize": ["PageSize must be between 0 and 700."] } }
```

```json
{ "type": "/error-codes#DUPLICATED_SINGLE_TRANSFER_REQUEST", "title": "Duplicated Single Transfer Request", "status": 400,
  "detail": "Duplicated Single Transfer Request", "code": "DUPLICATED_SINGLE_TRANSFER_REQUEST",
  "traceId": "00-b450c0c290093892957e751e5b4d54c9-dc7dd6bc42abfa20-01" }
```

```json
{ "type": "/error-codes#Unauthorized", "title": "Unauthorized access", "code": "Unauthorized", "status": 401,
  "traceId": "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01" }
```

## Retry policy

| Situation | Retry? |
| --- | --- |
| `401 Unauthorized` | Refresh token once, retry once |
| `400` ValidationError / VALIDATION_ERROR / DomainError / INVALID_ACCOUNT | No - fix the input or account setup |
| `400` USER_IS_* / `403` NOT_AUTHORIZED | No - fix the Internet Banking user/permissions |
| `400` DUPLICATED_SINGLE_TRANSFER_REQUEST | No - look up existing ID by `transferExternalId` |
| `404`/`400` ObjectNotFound on lookups | No (for recovery flow, means "not created") |
| `500` / network error on **GET** | Yes - exponential backoff with jitter (e.g. 1 s, 2 s, 4 s, max ~5 tries) |
| `500` / timeout on **POST transfers** | **Never blind-retry** - run the external-ID recovery lookup first (`tbc-bis-transfers`) |

## Implementation checklist

- Parse `problem+json` into a typed exception carrying `status`, `code`, `title`, `detail`, `traceId`, `errors`, `objectType`, `objectId`.
- If the body is not JSON (e.g. gateway error), keep the raw text and status.
- Log `traceId`, endpoint, status and code - never log tokens, secrets or full request bodies with personal data.
- Surface `errors` field messages to the user/ERP operator next to the offending field.
- For 207 transfer responses, errors are inside `failed[].errors` (per order), not in a problem document.
