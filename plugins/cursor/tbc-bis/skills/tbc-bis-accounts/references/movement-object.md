# Movement object reference

Returned in `transactions[]` of `GET /bab/v1/accounts/movements` and in `transaction` of `GET /bab/v1/accounts/movements/{id}`.

| Field | Type | Description |
| --- | --- | --- |
| `movementId` | string | Unique transaction identifier (upsert key) |
| `paymentId` | string / null | Set only for transactions created through the API integration (match ERP-initiated transfers). Always null before Feb 2024 |
| `externalPaymentId` | string / null | ID of the payment order when assigned by a non-digital channel (POS, PAYBOX, ATM, cash) |
| `amount` | number | Amount (use decimal) |
| `currency` | string | ISO currency |
| `purpose` | string / null | Purpose / description |
| `isDebit` | boolean | `true` = outgoing, `false` = incoming |
| `customerAccountInfo` | object | `{ accountName, accountIban }` of the client's account |
| `documentDate` | date-time / null | Document date |
| `exchangeRate` | string / null | e.g. `"1 EUR = 3.175 GEL"` for conversions, else null |
| `additionalInformation` | string / null | Additional info |
| `opCode` | string / null | Operation code (e.g. `GIB`) |
| `partnerAccountInfo` | object | See below |
| `intermediaryBankCode` | string / null | Intermediary bank code |
| `intermediaryBankName` | string / null | Intermediary bank name |
| `statusCode` | integer | Authorization status - see below |
| `date` | date-time / null | Transaction (value) date |
| `parentExternalPaymentId` | integer | Links commission rows to the main transaction (0 if none) |
| `transactionReference` | string / null | Transaction reference |
| `additionalDescription` | string / null | Additional description |
| `documentNumber` | string / null | Document number |
| `chargeDetail` | string / null | SWIFT charges: `SHA` or `OUR` |
| `taxpayerCode` | string / null | Taxpayer code (treasury) |
| `taxpayerName` | string / null | Taxpayer name (treasury) |
| `transactionType` | integer | Type - see below |

## partnerAccountInfo

| Field | Type | Description |
| --- | --- | --- |
| `accountIban` | string / null | Counterparty IBAN |
| `bankCode` | string / null | Counterparty bank code (BIC/SWIFT) |
| `bankName` | string / null | Counterparty bank name |
| `treasuryCode` | string / null | Treasury code for budget payments |
| `partnerName` | string / null | Counterparty name |
| `docTypeId` | integer / string / null | ID document type for cash operations (see table) |
| `personalNumber` | string / null | Personal number (cash operations) |
| `documentNumber` | string / null | ID document number (cash operations) |
| `taxCode` | string / null | Counterparty identification / tax code |

## transactionType

| Code | Meaning |
| --- | --- |
| 1 | Transfer between own accounts |
| 5 | Currency conversion |
| 20 | Credit / income |
| 30 | Outgoing transfer or cash withdrawal |
| 31 | Utility payment, mobile top-up, fine or similar |
| 32 | Budget (treasury) transfer |
| 33 | Other expense, including commission |

## statusCode

| Code | Meaning |
| --- | --- |
| 0 | Authorized |
| 1 | Waiting for second authorization |
| 2 | Waiting for authorization |

## docTypeId (identification document types)

| Code | Document |
| --- | --- |
| 0 | Without passport |
| 1 | Georgian citizen ID |
| 2 | Georgian citizen passport |
| 3 | Other countries citizen passport |
| 4 | Permanent residence permit ID |
| 5 | Soviet Union passport |
| 6 | Birth certificate |
| 8 | Refugee ID |
| 9 | IDP temporary document |
| 10 | Temporary ID for citizen of Georgia |
| 11 | ID card |
| 12 | ID card - residence permit ID |
| 13 | Georgian living abroad ID |
| 14 | Diplomatic card |
| 15 | Neutral ID |
| 16 | Neutral travel document |
| 17 | Travel document |
| 18 | Diplomatic passport for Georgian citizen |
| 19 | Job passport for Georgian citizen |
| 20 | Temporary ID card |
| 21 | Unidentified |
| 22 | ID card - temporary residence permit electronic ID |

## Example

```json
{
  "movementId": "018745219864.1",
  "paymentId": null,
  "externalPaymentId": "18745219864",
  "amount": 1280.75,
  "currency": "GEL",
  "purpose": "Invoice payment",
  "isDebit": true,
  "customerAccountInfo": { "accountName": "Test Company LLC", "accountIban": "GE29TB1234567890123456" },
  "documentDate": "2026-04-22T00:00:00",
  "exchangeRate": null,
  "additionalInformation": "Test Partner LLC TBCBGE22 GE61TB9876543210987654 Invoice #INV-2026-042",
  "opCode": "GIB",
  "partnerAccountInfo": {
    "accountIban": "GE61TB9876543210987654",
    "bankCode": "TBCBGE22",
    "bankName": "JSC TBC Bank",
    "treasuryCode": null,
    "partnerName": "Test Partner LLC",
    "docTypeId": null,
    "personalNumber": null,
    "documentNumber": null,
    "taxCode": "204567891"
  },
  "intermediaryBankCode": null,
  "intermediaryBankName": null,
  "statusCode": 0,
  "date": "2026-04-22T00:00:00",
  "parentExternalPaymentId": 0,
  "transactionReference": "TRN-2026-874521",
  "additionalDescription": "Invoice #INV-2026-042",
  "documentNumber": "DOC-452198",
  "chargeDetail": null,
  "taxpayerCode": "204123456",
  "taxpayerName": "Test Company LLC",
  "transactionType": 30
}
```
