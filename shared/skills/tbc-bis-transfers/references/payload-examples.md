# Transfer payload examples

All examples use the **sandbox** test accounts `GE29TB7777777777777777` / `GE29TB9999999999999999` (GEL/USD/EUR) where possible. Replace accounts, amounts and IDs for real use.

## TransferToOwnAccount

```json
{
  "singleTransferOrders": [
    {
      "transferType": "TransferToOwnAccount",
      "transferExternalId": "ERP-PAY-000101",
      "documentNumber": 10001,
      "position": 1,
      "debitAccount": { "accountNumber": "GE29TB7777777777777777", "accountCurrencyCode": "GEL" },
      "creditAccount": { "accountNumber": "GE29TB9999999999999999", "accountCurrencyCode": "GEL" },
      "amount": { "amount": 3.45, "currency": "GEL" },
      "description": "Own account transfer",
      "additionalDescription": "Test transfer"
    }
  ]
}
```

## TransferWithinBank (to another TBC account)

```json
{
  "singleTransferOrders": [
    {
      "transferType": "TransferWithinBank",
      "transferExternalId": "ERP-PAY-000102",
      "documentNumber": 10002,
      "position": 1,
      "debitAccount": { "accountNumber": "GE29TB7777777777777777", "accountCurrencyCode": "GEL" },
      "creditAccount": { "accountNumber": "GE29TB9999999999999999", "accountCurrencyCode": "GEL" },
      "amount": { "amount": 125.50, "currency": "GEL" },
      "description": "Invoice payment",
      "additionalDescription": "INV-2026-042",
      "beneficiaryName": "Test Company LLC",
      "beneficiaryTaxCode": "204567891"
    }
  ]
}
```

## TransferToOtherBankNationalCurrency (GEL to another Georgian bank)

```json
{
  "singleTransferOrders": [
    {
      "transferType": "TransferToOtherBankNationalCurrency",
      "transferExternalId": "ERP-PAY-000103",
      "documentNumber": 10003,
      "position": 1,
      "debitAccount": { "accountNumber": "GE29TB7777777777777777", "accountCurrencyCode": "GEL" },
      "creditAccount": { "accountNumber": "GE90BG0000000589021505", "accountCurrencyCode": "GEL" },
      "amount": { "amount": 100, "currency": "GEL" },
      "description": "National currency transfer",
      "additionalDescription": "Test transfer to other bank",
      "beneficiaryName": "Test Beneficiary",
      "beneficiaryTaxCode": "12345678901"
    }
  ]
}
```

## TransferToOtherBankForeignCurrency (SWIFT)

```json
{
  "singleTransferOrders": [
    {
      "transferType": "TransferToOtherBankForeignCurrency",
      "transferExternalId": "ERP-PAY-000104",
      "documentNumber": 10004,
      "position": 1,
      "debitAccount": { "accountNumber": "GE29TB7777777777777777", "accountCurrencyCode": "EUR" },
      "creditAccount": { "accountNumber": "CZ6508000000192000145399", "accountCurrencyCode": "EUR" },
      "amount": { "amount": 1, "currency": "EUR" },
      "description": "Test transfer",
      "additionalDescription": "Invoice 2026/77",
      "beneficiaryName": "Beneficiary Name",
      "beneficiaryAddress": "Beneficiary Address",
      "beneficiaryBankCode": "0800",
      "beneficiaryBankName": "Czech Bank",
      "chargeDetails": "SHA"
    }
  ]
}
```

`chargeDetails`: `SHA` (shared fees) or `OUR` (sender pays all fees). Add `intermediaryBankCode` / `intermediaryBankName` only when a correspondent bank is required.

## TreasuryTransfer (budget payment, GEL only)

```json
{
  "singleTransferOrders": [
    {
      "transferType": "TreasuryTransfer",
      "transferExternalId": "ERP-TAX-000105",
      "documentNumber": 10005,
      "position": 1,
      "debitAccount": { "accountNumber": "GE29TB7777777777777777", "accountCurrencyCode": "GEL" },
      "amount": { "amount": 1, "currency": "GEL" },
      "description": "Treasury payment",
      "additionalDescription": "Test treasury transfer",
      "treasuryCode": "101001000"
    }
  ]
}
```

## TreasuryTransfer on behalf of a third person

```json
{
  "singleTransferOrders": [
    {
      "transferType": "TreasuryTransfer",
      "transferExternalId": "ERP-TAX-000106",
      "documentNumber": 10006,
      "position": 1,
      "debitAccount": { "accountNumber": "GE29TB7777777777777777", "accountCurrencyCode": "GEL" },
      "amount": { "amount": 1, "currency": "GEL" },
      "description": "Treasury payment",
      "additionalDescription": "Test treasury transfer",
      "taxpayerCode": "123456789",
      "taxpayerName": "Name Surname",
      "treasuryCode": "101001000"
    }
  ]
}
```

## Multiple single orders in one request (max 10)

```json
{
  "singleTransferOrders": [
    {
      "transferType": "TransferWithinBank",
      "transferExternalId": "269011",
      "position": 1,
      "debitAccount": { "accountNumber": "GE29TB7777777777777777", "accountCurrencyCode": "GEL" },
      "creditAccount": { "accountNumber": "GE29TB9999999999999999", "accountCurrencyCode": "GEL" },
      "amount": { "amount": 10, "currency": "GEL" },
      "description": "Transfer Within Bank",
      "beneficiaryName": "Test Beneficiary"
    },
    {
      "transferType": "TransferToOwnAccount",
      "transferExternalId": "606905",
      "position": 2,
      "debitAccount": { "accountNumber": "GE29TB7777777777777777", "accountCurrencyCode": "GEL" },
      "creditAccount": { "accountNumber": "GE29TB9999999999999999", "accountCurrencyCode": "GEL" },
      "amount": { "amount": 20, "currency": "GEL" },
      "description": "Transfer To Own Account"
    }
  ]
}
```

Response (`207 Multi-Status`):

```json
{
  "succeeded": [ { "position": 1, "transferId": 19802 }, { "position": 2, "transferId": 19803 } ],
  "failed": []
}
```

## Batch (max 1000 orders, one debit account)

```json
{
  "batchTransferExternalId": "ERP-BATCH-000001",
  "batchName": "Suppliers 2026-06-30",
  "debitAccount": { "accountNumber": "GE29TB7777777777777777", "accountCurrencyCode": "GEL" },
  "transferOrders": [
    {
      "transferType": "TransferWithinBank",
      "documentNumber": 1,
      "position": 1,
      "amount": { "amount": 1, "currency": "GEL" },
      "description": "transfer within bank",
      "beneficiaryName": "Name",
      "creditAccount": { "accountNumber": "GE44TB0600051509630891", "accountCurrencyCode": "GEL" }
    },
    {
      "transferType": "TransferToOwnAccount",
      "documentNumber": 2,
      "position": 2,
      "amount": { "amount": 2, "currency": "GEL" },
      "description": "transfer to own account",
      "creditAccount": { "accountNumber": "GE41TB7849963286076183", "accountCurrencyCode": "GEL" }
    },
    {
      "transferType": "TransferToOtherBankNationalCurrency",
      "documentNumber": 3,
      "position": 3,
      "amount": { "amount": 30, "currency": "GEL" },
      "description": "transfer to other bank",
      "beneficiaryName": "Other Bank Beneficiary",
      "beneficiaryTaxCode": "123456789",
      "creditAccount": { "accountNumber": "GE90BG0000000589021505", "accountCurrencyCode": "GEL" }
    }
  ]
}
```

Response: `{ "batchTransferId": 3364 }`

## Status responses

Single - `GET /bab/v1/transfers/single/19806/status`:

```json
{
  "status": "Finished",
  "singleTransferData": { "position": 1, "transferId": "19806", "transferStatus": "Finished",
    "errorDetailEN": null, "errorDetailGE": null, "failureReasonEn": null, "failureReasonGe": null }
}
```

Batch - `GET /bab/v1/transfers/batch/3364/status`:

```json
{
  "status": "Finished with errors",
  "batchTransferData": [
    { "position": 1, "transferId": "19807", "transferStatus": "Finished" },
    { "position": 2, "transferId": "19808", "transferStatus": "Failed",
      "errorDetailEN": "Insufficient funds", "errorDetailGE": null, "failureReasonEn": null, "failureReasonGe": null }
  ]
}
```

(Status payloads are illustrative; the single-status detail key may be `singleTransferData` or `transferData` - read both.)
