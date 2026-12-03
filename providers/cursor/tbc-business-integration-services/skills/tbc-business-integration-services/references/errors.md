# BIS errors

Source: https://developers.tbcbank.ge/docs/bis-errors.md

Errors are returned as `application/problem+json`:

| Field | Type | Description |
| --- | --- | --- |
| `type` | string | Error type URI, for example `/error-codes#ValidationError` |
| `title` | string | Error title |
| `status` | integer | HTTP status |
| `detail` | string/null | Extra description |
| `code` | string | Machine-readable error code. **Branch on this field.** |
| `traceId` | string | Request ID. Log it and give it to TBC support |
| `errors` | object/null | Field-level validation errors (`{ "PageSize": ["..."] }`) |
| `objectType`, `objectId` | string/null | For 400 errors that involve an object |

## Accounts

| HTTP | `code` | `title` | Meaning / action |
| --- | --- | --- | --- |
| 400 | `ValidationError` | `INCORRECT_INPUT_DATA` | Fix the parameters (see `errors`). Don't retry |
| 400 | `DomainError` | `INVALID_ACCOUNT` | Account/currency not found or not available to this integration |
| 400 | `DomainError` | `USER_IS_DELETED` | The linked Internet Banking user is deleted. Re-link it in Business Internet Banking |
| 400 | `DomainError` | `USER_IS_NOT_ACTIVE` | The linked user is inactive |
| 400 | `DomainError` | `USER_IS_BLOCKED` | The linked user is blocked |
| 403 | `ForbiddenError` | `NOT_AUTHORIZED` | The user lacks the permission in Business Internet Banking |
| 500 | `SystemError` | `GENERAL_ERROR` | Retry with backoff. Contact support with `traceId` if it keeps happening |

## Transfers

| HTTP | `code` | Meaning / action |
| --- | --- | --- |
| 400 | `ValidationError` | Body, query, or field invalid. Fix it, don't retry |
| 400 | `DUPLICATED_SINGLE_TRANSFER_REQUEST` | Already received. Look up the existing `transferId` by external ID, **don't** resend |
| 400 | `VALIDATION_ERROR` | Business validation failed |
| 400 | `DomainError` | Domain validation failed |
| 400 | `ObjectNotFound` | Transfer, batch, or external ID not found |
| 401 | `Unauthorized` | Token missing, expired, invalid, or missing the scope. Refresh the token once |
| 500 | `SystemError` / `ApplicationError` | Server-side. For **POST**, don't resend blindly: check by external ID first |

## Retry policy

| Situation | Retry? |
| --- | --- |
| 400 / 403 | No. Fix the request or permissions |
| 401 | Get a new token, then retry **once** |
| 429 / 5xx on **GET** | Yes, with exponential backoff and jitter |
| 5xx / timeout on **POST** transfers | Only after an external-ID lookup confirms the transfer doesn't exist |

## Logging

Log `status`, `code`, `title`, and `traceId`. Don't log request bodies with IBANs, names, or tax codes, and never log tokens or Basic headers.
