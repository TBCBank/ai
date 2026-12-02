---
name: tbc-bis-transfers
description: Implement, validate and troubleshoot TBC Bank BIS Transfers API - importing single transfer orders (up to 10 per request, HTTP 207 Multi-Status partial success), batch transfers (up to 1000 orders, common debit account), transfer types (own account, within TBC, other bank GEL, other bank foreign currency/SWIFT, treasury/budget), transferExternalId idempotency and recovery lookups, and single/batch status polling. Use for ERP payment export, payroll/supplier batch payments, or any /bab/v1/transfers work.
license: MIT
metadata:
  source: https://developers.tbcbank.ge/docs/bis-transfers.md
---

# BIS - Transfers

Scope: `bab_transfers`. Production permission: *Transaction initiation*.

> **Safety:** these endpoints create real payment orders in production. Agents must default to the sandbox (`https://test-api.tbcbank.ge`) and must never send a production transfer request without the user's explicit confirmation of the exact payload. The API only **creates** orders - final execution follows the signing/authorization rules in Business Internet Banking.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/bab/v1/transfers/single` | Import 1-10 independent orders |
| POST | `/bab/v1/transfers/batch` | Import one batch of 1-1000 orders from one debit account |
| GET | `/bab/v1/transfers/single/{transferId}/status` | Status of a single transfer |
| GET | `/bab/v1/transfers/batch/{batchTransferId}/status` | Status of a batch and its orders |
| GET | `/bab/v1/transfers/single/{transferExternalId}` | Recover `transferId` from your external ID |
| GET | `/bab/v1/transfers/batch/{batchTransferExternalId}` | Recover `batchId` from your batch external ID |

## Transfer types and required fields

`transferType` enum: `TransferToOwnAccount`, `TransferWithinBank`, `TransferToOtherBankNationalCurrency`, `TransferToOtherBankForeignCurrency`, `TreasuryTransfer`.
("Treasury transfer on behalf of a third person" is **not** a separate enum value - use `TreasuryTransfer` plus `taxpayerCode` / `taxpayerName`.)

| Field | Own account | Within TBC | Other bank GEL | Other bank FX (SWIFT) | Treasury |
| --- | --- | --- | --- | --- | --- |
| `debitAccount` {accountNumber, accountCurrencyCode} | required (single) / batch top-level | same | same | same | same |
| `amount` {amount > 0, currency} | required | required | required | required | required, **GEL** |
| `description` (<= 140) | required | required | required | required | required |
| `additionalDescription` (<= 210) | optional | optional | optional | optional | optional |
| `creditAccount` {accountNumber, accountCurrencyCode} | required | required | required | required | **not used** |
| `beneficiaryName` | - | required | required | required | - |
| `beneficiaryTaxCode` | - | optional* | optional* | optional | - |
| `beneficiaryAddress` | - | - | - | required | - |
| `beneficiaryBankCode` | - | - | as applicable | required (BIC/SWIFT/local) | - |
| `beneficiaryBankName` | - | - | optional | optional | - |
| `intermediaryBankCode` / `intermediaryBankName` | - | - | - | optional | - |
| `chargeDetails` | - | - | - | required: `SHA` or `OUR` | - |
| `treasuryCode` | - | - | - | - | required, exactly 9 digits |
| `taxpayerCode` / `taxpayerName` | - | - | - | - | when paying on behalf of a third person |

\* If `beneficiaryTaxCode` is provided, the bank checks it against the beneficiary account holder's personal/tax ID (passport for non-residents). On mismatch the order gets status **Errors** in Business Internet Banking. Leave it empty to skip the check.

Common optional fields: `transferExternalId` (single only), `documentNumber` (integer), `position` (integer).

Copy-ready payloads for each type: [references/payload-examples.md](references/payload-examples.md).

## Validation rules (validate client-side before sending)

- `singleTransferOrders`: non-empty, **max 10**. `transferOrders` (batch): non-empty, **max 1000**. Only **one batch per request**.
- `position`: if present on one order it must be present on **all**; unique and **> 0**. Use it to map results back to your records.
- `transferExternalId` / `batchTransferExternalId`: unique within the request; used by the bank for duplicate control.
- `amount.amount > 0`; currencies are ISO codes; IBANs in valid format.
- `description` <= 140 chars, `additionalDescription` <= 210 chars (count Unicode characters - Georgian text is allowed).
- `TreasuryTransfer`: currency must be `GEL`, `treasuryCode` matches `^\d{9}$`, no `creditAccount`.
- `TransferToOtherBankForeignCurrency`: beneficiary name, address, bank code and `chargeDetails` (`SHA` | `OUR`) required.
- JSON keys are exact camelCase: `transferExternalId`, `batchTransferExternalId` (official examples contain typos such as `transferexternalId`, `batchTrasnferExternalId` and curly quotes - do not copy them).

## Import single transfers - `POST /bab/v1/transfers/single`

Request: `{ "singleTransferOrders": [ SingleTransferOrder, ... ] }`

Response **`207 Multi-Status`** - partial success is normal: invalid orders are rejected, valid ones are created.

```json
{
  "succeeded": [ { "position": 1, "transferId": 412 }, { "position": 2, "transferId": 413 } ],
  "failed":    [ { "position": 3, "errors": ["Description max length is 140"] } ]
}
```

Handle it per order:

- Map each result back via `position` and store the bank `transferId` with the ERP payment.
- Mark failed orders with their `errors[]`; fix and resubmit only those. Rejected orders were not created, so their external IDs can be reused.
- A whole-request failure (`400` validation of the envelope, `DUPLICATED_SINGLE_TRANSFER_REQUEST`, `401`, `5xx`) returns `problem+json` instead.

## Import batch - `POST /bab/v1/transfers/batch`

```json
{
  "batchTransferExternalId": "ERP-BATCH-2026-06-30-001",
  "batchName": "Payroll June 2026",
  "debitAccount": { "accountNumber": "GE29TB7777777777777777", "accountCurrencyCode": "GEL" },
  "transferOrders": [ { "transferType": "TransferWithinBank", "position": 1, "amount": { "amount": 1, "currency": "GEL" }, "description": "Salary", "beneficiaryName": "Name", "creditAccount": { "accountNumber": "GE44TB0600051509630891", "accountCurrencyCode": "GEL" } } ]
}
```

- `debitAccount` is at the **top level** (shared by all orders); orders do not carry `debitAccount` or `transferExternalId`.
- Optional `validateReceiverIdentifier` (string) exists in the OpenAPI definition for receiver identifier validation.
- Success response: `{ "batchTransferId": 184729 }` (HTTP `200` per OpenAPI, `201` in sandbox examples - accept any 2xx).

## Idempotency and recovery (mandatory)

Network timeouts on a POST leave you unsure whether the order was created. Never just re-POST.

1. Before sending, generate a stable unique `transferExternalId` per order (e.g. ERP payment ID) / `batchTransferExternalId` per batch and persist it **before** the call.
2. If the POST times out or the response is lost:
   - Single: `GET /bab/v1/transfers/single/{transferExternalId}` -> `{ "transferId": 502341 }`.
   - Batch: `GET /bab/v1/transfers/batch/{batchTransferExternalId}` -> `{ "batchId": 184729 }`.
3. Found -> record the ID and continue with status polling. Not found (`ObjectNotFound`, 400/404) -> safe to resend with the **same** external ID.
4. `DUPLICATED_SINGLE_TRANSFER_REQUEST` means the bank already registered it -> look up the ID instead of retrying.

## Status - `GET .../single/{transferId}/status` and `GET .../batch/{batchTransferId}/status`

Response fields: `status` (overall), `singleTransferData` / `transferData` (single), `batchTransferData[]` (batch). Each detail: `position`, `transferId` (string), `transferStatus`, `errorDetailEN`, `errorDetailGE`, `failureReasonEn`, `failureReasonGe`.

| Single statuses | Batch statuses |
| --- | --- |
| Initial state, Draft, Registered, Waiting for certification, In progress | Uploading, Registered, Waiting for certification, In progress |
| **Final:** Finished, Failed, Cancelled, Error, Deleted | **Final:** Finished, Finished with errors, Failed, Cancelled, Error |

Polling guidance: poll with backoff (e.g. 30 s -> 1 m -> 5 m, capped) only while non-final; "Waiting for certification" can last until a user signs in Internet Banking, so do not poll aggressively. Show `errorDetail*` / `failureReason*` to users (EN or GE). Treat unknown status strings (e.g. `Completed` appears in an example) as non-final-but-logged rather than crashing. Cross-check final results with account movements (`paymentId` links API-created payments).

## Errors (transfers)

| HTTP | `code` | Meaning / action |
| --- | --- | --- |
| 400 | ValidationError | Envelope/field validation - see `errors` map; fix input, don't retry |
| 400 | DUPLICATED_SINGLE_TRANSFER_REQUEST | Already registered - look up by external ID |
| 400 | VALIDATION_ERROR | Business validation failed |
| 400 | DomainError | Domain rule failed (account, user, permission state) |
| 400/404 | ObjectNotFound | Transfer / batch / external ID not found (`objectType`, `objectId`) |
| 401 | Unauthorized | Token missing/expired - refresh once |
| 500 | SystemError / ApplicationError | Server problem - for GETs retry with backoff; for POSTs use the recovery flow |

## Known documentation inconsistencies (code defensively)

| Topic | Guide says | OpenAPI says | Do this |
| --- | --- | --- | --- |
| Single import success item ID | `transferId` | `id` | read `transferId ?? id` |
| Single import top-level key | table: `succeed`; examples: `succeeded` | `succeeded` | read `succeeded` (fallback `succeed`) |
| Single status detail key | `singleTransferData` | `transferData` | read either |
| Batch status path param | `{batchId}` | `{batchTransferId}` | same value: the `batchTransferId` from import |
| Batch import success code | `201` (sandbox) | `200` | accept any 2xx |
| ObjectNotFound status | 400 | 404 | handle both |
| Treasury `taxpayerCode/Name` | only for third-party treasury | "required for TreasuryTransfer" | send when paying on behalf of a taxpayer; verify own-company treasury payments in sandbox |
| `TransferWithinBank` `beneficiaryName` | omitted in some examples | required | always send it |
