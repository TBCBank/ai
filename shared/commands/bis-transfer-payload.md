---
name: bis-transfer-payload
description: Build and validate a TBC Bank BIS single or batch transfer JSON payload from a plain-language description, without sending it
argument-hint: "[describe the payment(s), e.g. 'pay 150 GEL to GE90BG... Test LLC invoice 42']"
---

Build a TBC Bank BIS transfer request body. **Do not send it to any API.**

User input: {{ARGS}}

Steps:

1. Load the `tbc-bis-transfers` skill and its `references/payload-examples.md`.
2. Decide single (`POST /bab/v1/transfers/single`, max 10 orders) vs batch (`POST /bab/v1/transfers/batch`, one debit account, max 1000 orders).
3. Determine each order's `transferType`:
   - same owner -> `TransferToOwnAccount`;
   - TBC IBAN (`GE..TB..`) of another owner -> `TransferWithinBank`;
   - other Georgian bank in GEL -> `TransferToOtherBankNationalCurrency`;
   - foreign currency to another bank -> `TransferToOtherBankForeignCurrency`;
   - budget/tax payment with a 9-digit treasury code -> `TreasuryTransfer`.
4. Ask for any missing required field (debit account, beneficiary name, address, bank code, `chargeDetails`, treasury code...) instead of inventing values.
5. Add a unique `transferExternalId` per order (or `batchTransferExternalId`) and sequential `position` values starting at 1.
6. Validate every rule from the skill (lengths 140/210, amount > 0, GEL + 9 digits for treasury, SHA/OUR, position consistency, max counts) and list any violations.
7. Output: the endpoint, the final JSON, a validation checklist, and the external IDs to persist for recovery. Remind the user that production submission needs their explicit confirmation and that orders still require signing in Business Internet Banking.
