# SOAP `GetAccountMovements` -> REST Account Movements mapping

Applies only to the transaction history service. Use it to remap fields when migrating an existing SOAP integration to `GET /bab/v1/accounts/movements`.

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
| intermediaryBank | intermediaryBankName |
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

Bold rows changed name or moved into a nested object.

Migration checklist:

1. Replace the SOAP auth with OAuth 2.0 Client Credentials (`tbc-bis-authentication`), scope `bab_accounts`.
2. Map `debitCredit` to `isDebit` explicitly (do not assume the old enum/string values).
3. Flatten `customerAccountInfo` / `partnerAccountInfo` back into the existing ERP columns using the table.
4. Switch to `PageIndex` / `PageSize` (max 700) paging and loop until `total` is reached.
5. Keep `movementId` as the de-duplication key so historical SOAP-imported rows are not duplicated.
6. Run old and new imports in parallel for a period and diff the results before cut-over.
