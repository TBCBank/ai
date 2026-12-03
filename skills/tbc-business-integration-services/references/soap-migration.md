# Migrating from the SOAP GetAccountMovements service

Source: https://developers.tbcbank.ge/docs/bis-account-movements-soap-rest-map.md

This mapping covers **transaction history (Account Movements) only**. The REST equivalent is `GET /bab/v1/accounts/movements`.

| SOAP field | REST field |
| --- | --- |
| movementId | movementId |
| paymentId | paymentId |
| externalPaymentId | externalPaymentId |
| **debitCredit** | **isDebit** (boolean) |
| **valueDate** | **date** |
| **description** | **purpose** |
| **amount.amount** | **amount** |
| **amount.currency** | **currency** |
| **accountNumber** | **customerAccountInfo.accountIban** |
| **accountName** | **customerAccountInfo.accountName** |
| additionalInformation | additionalInformation |
| documentDate | documentDate |
| documentNumber | documentNumber |
| **partnerAccountNumber** | **partnerAccountInfo.accountIban** |
| **partnerName** | **partnerAccountInfo.partnerName** |
| **partnerTaxCode** | **partnerAccountInfo.taxCode** |
| **partnerBankCode** | **partnerAccountInfo.bankCode** |
| **partnerBank** | **partnerAccountInfo.bankName** |
| intermediaryBankCode | intermediaryBankCode |
| **intermediaryBank** | **intermediaryBankName** |
| chargeDetail | chargeDetail |
| taxpayerCode | taxpayerCode |
| taxpayerName | taxpayerName |
| **treasuryCode** | **partnerAccountInfo.treasuryCode** |
| **operationCode** | **opCode** |
| additionalDescription | additionalDescription |
| exchangeRate | exchangeRate |
| **partnerPersonalNumber** | **partnerAccountInfo.personalNumber** |
| **partnerDocumentType** | **partnerAccountInfo.docTypeId** |
| **partnerDocumentNumber** | **partnerAccountInfo.documentNumber** |
| parentExternalPaymentId | parentExternalPaymentId |
| statusCode | statusCode |
| transactionType | transactionType |

## Migration checklist

- [ ] Replace SOAP auth (username, password, OTP, digipass) with OAuth 2.0 client credentials (see `authentication.md`)
- [ ] Replace XML parsing with JSON. Remember `pager` is an array and nullable fields can be `null`
- [ ] Convert `debitCredit` to the boolean `isDebit`
- [ ] Re-test paging with `PageSize` ≤ 700
- [ ] Map SOAP fault codes to REST `code` values (see `errors.md`)
- [ ] Turn off the legacy credentials once the REST integration is live
